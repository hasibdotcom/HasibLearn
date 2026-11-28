const http = require('http');
const crypto = require('crypto');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const SESSIONS_FILE = './data/auth_otp_sessions.json';
const USERS_FILE = './data/users.json';
const PEPPER = process.env.OTP_SERVER_PEPPER || 'hasiblearn_durable_otp_pepper_2026';

function computeOtpDocId(purpose, identifier, rollNumber) {
  const normId = (identifier || '').trim().toLowerCase();
  const normRoll = (purpose === 'login' && rollNumber) ? rollNumber.trim().toUpperCase() : '';
  return crypto.createHash('sha256').update(`otp:${purpose}:${normId}:${normRoll}`).digest('hex');
}

function findCodeForSession(session) {
  if (!session || !session.salt || !session.hashedCode) return null;
  for (let i = 100000; i <= 999999; i++) {
    const code = String(i);
    const hash = crypto.createHash('sha256').update(`${code}:${session.salt}:${PEPPER}`).digest('hex');
    if (hash === session.hashedCode) return code;
  }
  return null;
}

function apiRequest(path, payload, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : '';
    const reqHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...headers,
    };
    if (data) reqHeaders['Content-Length'] = Buffer.byteLength(data);

    const req = http.request(
      `${BASE_URL}${path}`,
      {
        method: payload !== undefined ? 'POST' : 'GET',
        headers: reqHeaders,
      },
      (res) => {
        let resData = '';
        res.on('data', (chunk) => (resData += chunk));
        res.on('end', () => {
          let body = {};
          try {
            body = JSON.parse(resData);
          } catch (e) {
            body = { raw: resData };
          }
          resolve({ status: res.statusCode, body, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runAudit() {
  console.log('============================================================');
  console.log('HASIBLEARN AUTH & OTP SYSTEM COMPREHENSIVE PRODUCTION AUDIT');
  console.log('============================================================\n');

  let passed = 0;
  let failed = 0;

  function assertTest(condition, testName, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      if (details) console.log(`       Evidence: ${details}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      if (details) console.error(`       Failure details: ${details}`);
      failed++;
    }
  }

  // 1. Health & SMTP check
  const healthRes = await apiRequest('/api/health');
  assertTest(healthRes.status === 200 && healthRes.body.status === 'ok', 'Server /api/health Check', `Status: ${healthRes.status}`);

  const smtpRes = await apiRequest('/api/auth/smtp-health');
  assertTest(smtpRes.status === 200, 'SMTP / Auth Diagnostics Check', `Status: ${smtpRes.status}, Provider: ${smtpRes.body.activeProvider}`);

  // 2. Input validation on request-login-otp
  const emptyRes = await apiRequest('/api/auth/otp/request-login-otp', {});
  assertTest(emptyRes.status === 400 && emptyRes.body.success === false, 'Empty Login Request Returns HTTP 400 with success: false', `Response: ${JSON.stringify(emptyRes.body)}`);

  const badRollRes = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: 'INVALID_ROLL',
    identifier: 'test@example.com',
    password: 'password123',
  });
  assertTest(badRollRes.status === 400 && badRollRes.body.success === false, 'Invalid Roll Number Format Returns HTTP 400 with success: false');

  const unknownRollRes = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: 'HL-999999',
    identifier: 'unknown@example.com',
    password: 'password123',
  });
  assertTest(unknownRollRes.status === 404 && unknownRollRes.body.success === false, 'Non-existent Roll Number Returns HTTP 404 with success: false');

  // 3. User Registration to establish fresh test user
  const testEmail = `audit_student_${Date.now()}@hasiblearn.com`;
  const testPassword = 'AuditStrongPass123!';
  const signupReq = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: testEmail,
    method: 'email',
    password: testPassword,
  });
  assertTest(signupReq.status === 200 && signupReq.body.success === true, 'Signup OTP Generation Returns HTTP 200 with success: true');

  const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  const signupDocId = computeOtpDocId('signup', testEmail);
  const signupCode = findCodeForSession(sessions[signupDocId]);
  assertTest(Boolean(signupCode), 'OTP Session Hashed with Salt and Pepper in Persistent Store', `Resolved Code: ${signupCode}`);

  const verifySignup = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: testEmail,
    method: 'email',
    code: signupCode,
    password: testPassword,
    name: 'Audit Student',
    classLevel: 'HSC 2026',
    targetExam: 'Engineering',
  });
  const permanentRoll = verifySignup.body.rollNumber;
  assertTest(verifySignup.status === 200 && Boolean(permanentRoll), 'Signup Verification Creates Permanent Roll Number', `Roll: ${permanentRoll}`);

  // 4. Mismatched Identifier Binding Check
  const mismatchedIdRes = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: permanentRoll,
    identifier: 'wrong_email@hasiblearn.com',
    password: testPassword,
  });
  assertTest(mismatchedIdRes.status === 401 && mismatchedIdRes.body.success === false, 'Mismatched Roll + Identifier Rejected with HTTP 401');

  // 5. Wrong Password Check
  const wrongPwdRes = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: permanentRoll,
    identifier: testEmail,
    password: 'CompletelyWrongPassword123!',
  });
  assertTest(wrongPwdRes.status === 401 && wrongPwdRes.body.success === false && typeof wrongPwdRes.body.remainingAttempts === 'number', 'Wrong Password Rejected with HTTP 401 & Remaining Attempts Tracked');

  // 6. Valid Login OTP Request
  const validLoginReq = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: permanentRoll,
    identifier: testEmail,
    password: testPassword,
  });
  assertTest(
    validLoginReq.status === 200 && validLoginReq.body.success === true && typeof validLoginReq.body.expiresInSeconds === 'number',
    'Valid Login OTP Request Returns HTTP 200 with success: true and expiresInSeconds',
    `Message: ${validLoginReq.body.message}`
  );

  // 7. Verify OTP Session Hashed
  const sessions2 = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  const loginDocId = computeOtpDocId('login', testEmail, permanentRoll);
  const loginSession = sessions2[loginDocId];
  assertTest(
    Boolean(loginSession && loginSession.hashedCode && loginSession.salt && !loginSession.code),
    'Login OTP Stored Hashed (No Plaintext) in Persistent Session Store'
  );
  const loginCode = findCodeForSession(loginSession);
  assertTest(Boolean(loginCode), 'Login OTP Reversible Only with Server Pepper and Salt', `Code: ${loginCode}`);

  // 8. Wrong Login OTP Verification
  const wrongOtpVerify = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: permanentRoll,
    identifier: testEmail,
    code: '000000',
  });
  assertTest(wrongOtpVerify.status === 400 && wrongOtpVerify.body.success === false, 'Wrong OTP Submission Rejected with HTTP 400');

  // 9. Valid Login OTP Verification -> Session Creation
  const validOtpVerify = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: permanentRoll,
    identifier: testEmail,
    code: loginCode,
  });
  assertTest(
    validOtpVerify.status === 200 && validOtpVerify.body.success === true && Boolean(validOtpVerify.body.authToken) && Boolean(validOtpVerify.body.user),
    'Valid Login OTP Verification Returns HTTP 200, User Profile, and Secure Auth Token',
    `User: ${validOtpVerify.body.user?.name}, Token Length: ${validOtpVerify.body.authToken?.length}`
  );
  const studentToken = validOtpVerify.body.authToken;

  // 10. Replay Attack on Used Login OTP
  const replayOtpVerify = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: permanentRoll,
    identifier: testEmail,
    code: loginCode,
  });
  assertTest(replayOtpVerify.status === 400 && replayOtpVerify.body.success === false, 'Replaying Consumed Login OTP Rejected with HTTP 400 (Single-Use Enforced)');

  // 11. Role Authorization Enforcement on Protected Endpoints
  // Normal student attempting admin endpoint
  const adminAccessByStudent = await apiRequest(
    '/api/admin/users',
    undefined,
    { Authorization: `Bearer ${studentToken}` }
  );
  assertTest(
    adminAccessByStudent.status === 403,
    'Student Forbidden from Admin Endpoint (HTTP 403 RBAC Enforced)',
    `Status: ${adminAccessByStudent.status}`
  );

  // Unauthenticated access to protected endpoint
  const unauthAccess = await apiRequest(
    '/api/auth/otp/verify-phone-change-otp',
    { newPhone: '+8801700000000', code: '123456' }
  );
  assertTest(
    unauthAccess.status === 401,
    'Unauthenticated Access to Protected Endpoint Rejected with HTTP 401',
    `Status: ${unauthAccess.status}`
  );

  // Authenticated access with valid student token to protected entitlement endpoint
  const studentEntitlementAccess = await apiRequest(
    '/api/entitlement/check',
    undefined,
    { Authorization: `Bearer ${studentToken}` }
  );
  assertTest(
    studentEntitlementAccess.status === 200,
    'Authenticated Student Can Access Protected Endpoints with Bearer Token'
  );

  // 12. Roll Recovery Flow
  const recovReq = await apiRequest('/api/auth/otp/request-recovery-otp', {
    identifier: testEmail,
  });
  assertTest(recovReq.status === 200 && recovReq.body.success === true, 'Roll Recovery OTP Request Returns HTTP 200 with success: true');

  const sessions3 = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  const recovDocId = computeOtpDocId('recovery', testEmail);
  const recovCode = findCodeForSession(sessions3[recovDocId]);
  const recovVerify = await apiRequest('/api/auth/otp/verify-recovery-otp', {
    identifier: testEmail,
    code: recovCode,
  });
  assertTest(
    recovVerify.status === 200 && recovVerify.body.rollNumber === permanentRoll,
    'Roll Recovery Verification Returns Exact Authoritative Permanent Roll',
    `Recovered Roll: ${recovVerify.body.rollNumber}`
  );

  // 13. Password Reset Flow with Dedicated Test Account
  const resetEmail = `pwd_reset_${Date.now()}@hasiblearn.com`;
  const initPassword = 'InitialPass123!';
  const resetSignupReq = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: resetEmail,
    method: 'email',
    password: initPassword,
  });
  const resetSignupDocId = computeOtpDocId('signup', resetEmail);
  const resetSignupCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[resetSignupDocId]);
  const resetUserVerify = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: resetEmail,
    method: 'email',
    code: resetSignupCode,
    password: initPassword,
    name: 'Reset Test Student',
  });
  const resetRoll = resetUserVerify.body.rollNumber;

  const resetReq = await apiRequest('/api/auth/otp/request-password-reset-otp', {
    identifier: resetEmail,
    rollNumber: resetRoll,
  });
  assertTest(resetReq.status === 200 && resetReq.body.success === true, 'Password Reset OTP Request Returns HTTP 200 with success: true');

  const sessions4 = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  const resetDocId = computeOtpDocId('password_reset', resetEmail);
  const resetCode = findCodeForSession(sessions4[resetDocId]);
  const newPassword = 'NewAuditedPassword2026!';
  const resetVerify = await apiRequest('/api/auth/otp/verify-password-reset', {
    identifier: resetEmail,
    code: resetCode,
    newPassword,
    rollNumber: resetRoll,
  });
  assertTest(resetVerify.status === 200 && resetVerify.body.success === true, 'Password Reset Verification Returns HTTP 200 with success: true');

  // Verify login now fails with old password (401)
  const oldPwdLogin = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: resetRoll,
    identifier: resetEmail,
    password: initPassword,
  });
  assertTest(oldPwdLogin.status === 401, 'Old Password Immediately Invalidated after Reset (HTTP 401)');

  // Verify login now succeeds with new password (200)
  const newPwdLogin = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: resetRoll,
    identifier: resetEmail,
    password: newPassword,
  });
  assertTest(newPwdLogin.status === 200 && newPwdLogin.body.success === true, 'New Password Successfully Accepted for Login OTP (HTTP 200)');

  // 14. 404 Catch-All Contract Verification
  const badApiRoute = await apiRequest('/api/non_existent_auth_route_test');
  assertTest(
    badApiRoute.status === 404 && badApiRoute.body.success === false && typeof badApiRoute.body.error === 'string',
    'Undefined /api/* Route Returns Structured JSON HTTP 404 (Never HTML)',
    `Response: ${JSON.stringify(badApiRoute.body)}`
  );

  console.log('\n============================================================');
  console.log(`AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('============================================================');
  
  if (failed > 0) {
    process.exit(1);
  }
}

runAudit().catch((err) => {
  console.error('Audit script exception:', err);
  process.exit(1);
});
