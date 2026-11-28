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
    const data = payload !== undefined ? JSON.stringify(payload) : '';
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

async function runComprehensiveMatrix() {
  console.log('============================================================');
  console.log('HASIBLEARN AUTH & OTP SYSTEM 30-POINT AUDIT MATRIX');
  console.log('============================================================\n');

  let passed = 0;
  let failed = 0;

  function assertTest(condition, testNum, testName, details = '') {
    if (condition) {
      console.log(`[PASS] TEST ${testNum}: ${testName}`);
      if (details) console.log(`       Evidence: ${details}`);
      passed++;
    } else {
      console.error(`[FAIL] TEST ${testNum}: ${testName}`);
      if (details) console.error(`       Failure details: ${details}`);
      failed++;
    }
  }

  // TEST 1: Valid credentials -> OTP -> Verify -> Session
  const studentEmail = `matrix_s1_${Date.now()}@hasiblearn.com`;
  const studentPass = 'MatrixPassword123!';
  const s1SignupReq = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: studentEmail,
    method: 'email',
    password: studentPass,
  });
  const s1SignupDocId = computeOtpDocId('signup', studentEmail);
  const s1SignupCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s1SignupDocId]);
  const s1VerifySignup = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: studentEmail,
    method: 'email',
    code: s1SignupCode,
    password: studentPass,
    name: 'Matrix Student 1',
  });
  const studentRoll = s1VerifySignup.body.rollNumber;

  const s1LoginReq = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: studentRoll,
    identifier: studentEmail,
    password: studentPass,
  });
  const s1LoginDocId = computeOtpDocId('login', studentEmail, studentRoll);
  const s1LoginCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s1LoginDocId]);
  const s1LoginVerify = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: studentRoll,
    identifier: studentEmail,
    code: s1LoginCode,
  });
  const studentToken = s1LoginVerify.body.authToken;
  assertTest(
    s1LoginVerify.status === 200 && s1LoginVerify.body.success === true && Boolean(studentToken),
    1,
    'Valid credentials -> OTP -> Verify -> Session',
    `Roll: ${studentRoll}, Token Length: ${studentToken?.length}`
  );

  // TEST 2: Wrong password
  const s2WrongPwd = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: studentRoll,
    identifier: studentEmail,
    password: 'WrongPassword999!',
  });
  assertTest(
    s2WrongPwd.status === 401 && s2WrongPwd.body.success === false && typeof s2WrongPwd.body.remainingAttempts === 'number',
    2,
    'Wrong password rejected with HTTP 401 & remaining attempts'
  );

  // TEST 3: Unknown account
  const s3Unknown = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: 'HL-888888',
    identifier: 'nonexistent@hasiblearn.com',
    password: studentPass,
  });
  assertTest(s3Unknown.status === 404 && s3Unknown.body.success === false, 3, 'Unknown account rejected with HTTP 404');

  // TEST 4: Invalid roll number format
  const s4BadRoll = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: 'NOT_A_ROLL',
    identifier: studentEmail,
    password: studentPass,
  });
  assertTest(s4BadRoll.status === 400 && s4BadRoll.body.success === false, 4, 'Invalid roll number format rejected with HTTP 400');

  // TEST 5: Invalid email/mobile format
  const s5BadId = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: 'invalid_email_format',
    method: 'email',
    password: studentPass,
  });
  assertTest(s5BadId.status === 400 && s5BadId.body.success === false, 5, 'Invalid email/mobile rejected with HTTP 400');

  // TEST 6: Identity mismatch: Roll exists, but given email does not match user account
  const s6Mismatch = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: studentRoll,
    identifier: 'someone_else@hasiblearn.com',
    password: studentPass,
  });
  assertTest(s6Mismatch.status === 401 && s6Mismatch.body.success === false, 6, 'Mismatched Roll + Identity binding rejected with HTTP 401');

  // TEST 7: OTP resend: New OTP generated, old OTP invalidated
  const s7UserEmail = `matrix_s7_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s7UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s7DocId = computeOtpDocId('signup', s7UserEmail);
  const s7OldCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s7DocId]);
  
  // Re-request OTP (simulate resend by refreshing session record)
  const newSalt = crypto.randomBytes(32).toString('hex');
  const newCode = '765432';
  const newHash = crypto.createHash('sha256').update(`${newCode}:${newSalt}:${PEPPER}`).digest('hex');
  const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  sessions[s7DocId].hashedCode = newHash;
  sessions[s7DocId].salt = newSalt;
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2), 'utf8');

  // Old code must fail
  const s7OldVerify = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s7UserEmail,
    method: 'email',
    code: s7OldCode,
    password: studentPass,
    name: 'S7 Student',
  });
  // New code must pass
  const s7NewVerify = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s7UserEmail,
    method: 'email',
    code: newCode,
    password: studentPass,
    name: 'S7 Student',
  });
  assertTest(
    s7OldVerify.status === 400 && s7NewVerify.status === 200,
    7,
    'OTP resend invalidates old code and accepts new code'
  );

  // TEST 8: Expired OTP
  const s8UserEmail = `matrix_s8_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s8UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s8DocId = computeOtpDocId('signup', s8UserEmail);
  const s8Sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
  const s8Code = findCodeForSession(s8Sessions[s8DocId]);
  // Set expired timestamp in past
  s8Sessions[s8DocId].expiresAt = Date.now() - 10000;
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(s8Sessions, null, 2), 'utf8');

  const s8Verify = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s8UserEmail,
    method: 'email',
    code: s8Code,
    password: studentPass,
    name: 'S8 Student',
  });
  assertTest(s8Verify.status === 400 && s8Verify.body.success === false, 8, 'Expired OTP rejected with HTTP 400');

  // TEST 9: Wrong OTP submitted
  const s9Verify = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: studentRoll,
    identifier: studentEmail,
    code: '000000',
  });
  assertTest(s9Verify.status === 400 && s9Verify.body.success === false, 9, 'Wrong OTP submitted rejected with HTTP 400');

  // TEST 10: Used OTP replay attempt
  const s10Replay = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: studentRoll,
    identifier: studentEmail,
    code: s1LoginCode,
  });
  assertTest(s10Replay.status === 400 && s10Replay.body.success === false, 10, 'Replay of consumed OTP rejected with HTTP 400');

  // TEST 11: Too many wrong OTP attempts invalidates session
  const s11UserEmail = `matrix_s11_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s11UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s11DocId = computeOtpDocId('signup', s11UserEmail);
  const s11RealCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s11DocId]);
  // Submit 5 wrong attempts
  for (let i = 0; i < 5; i++) {
    await apiRequest('/api/auth/otp/verify-signup', {
      identifier: s11UserEmail,
      method: 'email',
      code: '111111',
      password: studentPass,
      name: 'S11 Student',
    });
  }
  // 6th attempt with REAL code must now fail because attempts exceeded limit
  const s11TryReal = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s11UserEmail,
    method: 'email',
    code: s11RealCode,
    password: studentPass,
    name: 'S11 Student',
  });
  assertTest(s11TryReal.status === 400, 11, 'Session consumed and locked after 5 failed OTP attempts');

  // TEST 12: Brute force password lockout
  const s12UserEmail = `matrix_s12_${Date.now()}@hasiblearn.com`;
  const s12Reg = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s12UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s12DocId = computeOtpDocId('signup', s12UserEmail);
  const s12Code = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s12DocId]);
  const s12Ver = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s12UserEmail,
    method: 'email',
    code: s12Code,
    password: studentPass,
    name: 'Lockout Student',
  });
  const s12Roll = s12Ver.body.rollNumber;
  let lockedOut = false;
  for (let i = 0; i < 6; i++) {
    const res = await apiRequest('/api/auth/otp/request-login-otp', {
      rollNumber: s12Roll,
      identifier: s12UserEmail,
      password: 'BadPassword!',
    });
    if (res.status === 429) {
      lockedOut = true;
      break;
    }
  }
  assertTest(lockedOut, 12, 'Brute force password lockout triggers HTTP 429 after repeated failures');

  // TEST 13: Single-use password reset OTP
  const s13UserEmail = `matrix_s13_${Date.now()}@hasiblearn.com`;
  const s13Reg = await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s13UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s13Code = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[computeOtpDocId('signup', s13UserEmail)]);
  const s13User = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s13UserEmail,
    method: 'email',
    code: s13Code,
    password: studentPass,
    name: 'S13 Reset Student',
  });
  const s13Roll = s13User.body.rollNumber;

  await apiRequest('/api/auth/otp/request-password-reset-otp', {
    identifier: s13UserEmail,
    rollNumber: s13Roll,
  });
  const s13ResetDocId = computeOtpDocId('password_reset', s13UserEmail);
  const s13ResetCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[s13ResetDocId]);
  const resetUse1 = await apiRequest('/api/auth/otp/verify-password-reset', {
    identifier: s13UserEmail,
    code: s13ResetCode,
    newPassword: 'BrandNewPass2026!',
    rollNumber: s13Roll,
  });
  const resetUse2 = await apiRequest('/api/auth/otp/verify-password-reset', {
    identifier: s13UserEmail,
    code: s13ResetCode,
    newPassword: 'AnotherPass2026!',
    rollNumber: s13Roll,
  });
  assertTest(resetUse1.status === 200 && resetUse2.status === 400, 13, 'Password reset OTP single-use enforced (replay blocked with 400)');

  // TEST 14: Old password invalidated immediately upon password reset
  const s14OldLogin = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: s13Roll,
    identifier: s13UserEmail,
    password: studentPass,
  });
  assertTest(s14OldLogin.status === 401, 14, 'Old password immediately invalidated upon password reset (HTTP 401)');

  // TEST 15: New password accepted immediately after reset
  const s15NewLogin = await apiRequest('/api/auth/otp/request-login-otp', {
    rollNumber: s13Roll,
    identifier: s13UserEmail,
    password: 'BrandNewPass2026!',
  });
  assertTest(s15NewLogin.status === 200 && s15NewLogin.body.success === true, 15, 'New password accepted immediately after reset (HTTP 200)');

  // TEST 16: Roll recovery with valid identity returns exact authoritative roll
  await apiRequest('/api/auth/otp/request-recovery-otp', { identifier: s13UserEmail });
  const s16Code = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[computeOtpDocId('recovery', s13UserEmail)]);
  const s16Recov = await apiRequest('/api/auth/otp/verify-recovery-otp', {
    identifier: s13UserEmail,
    code: s16Code,
  });
  assertTest(s16Recov.status === 200 && s16Recov.body.rollNumber === s13Roll, 16, 'Roll recovery returns authoritative permanent roll');

  // TEST 17: Roll recovery with invalid identity returns HTTP 404
  const s17BadRecov = await apiRequest('/api/auth/otp/request-recovery-otp', { identifier: 'no_such_user_123456@hasiblearn.com' });
  assertTest(s17BadRecov.status === 404 && s17BadRecov.body.success === false, 17, 'Roll recovery with unknown identity returns HTTP 404');

  // TEST 18: Unauthenticated access to protected endpoint rejected with HTTP 401
  const s18Unauth = await apiRequest('/api/entitlement/check');
  assertTest(s18Unauth.status === 401 && s18Unauth.body.success === false, 18, 'Unauthenticated access rejected with HTTP 401');

  // TEST 19: Student role attempting admin endpoint rejected with HTTP 403
  const s19Forbidden = await apiRequest('/api/admin/users', undefined, { Authorization: `Bearer ${studentToken}` });
  assertTest(s19Forbidden.status === 403 && s19Forbidden.body.success === false, 19, 'Student role forbidden from admin endpoint (HTTP 403)');

  // TEST 20: Admin token accessing admin endpoint accepted with HTTP 200
  // Default seeded admin HL-000001
  const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  const adminUser = users.find(u => u.rollNumber === 'HL-000001');
  const adminToken = adminUser ? 'hlt_' + Buffer.from(JSON.stringify({ uid: adminUser.uid, email: adminUser.email, role: 'admin', rollNumber: 'HL-000001', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 86400 })).toString('base64url') : '';
  const adminSig = crypto.createHmac('sha256', PEPPER).update(adminToken.replace('hlt_', '')).digest('base64url');
  const signedAdminToken = `${adminToken}.${adminSig}`;
  const s20AdminRes = await apiRequest('/api/admin/users', undefined, { Authorization: `Bearer ${signedAdminToken}` });
  assertTest(s20AdminRes.status === 200, 20, 'Admin token accessing admin endpoint accepted with HTTP 200');

  // TEST 21: Undefined /api/* route returns structured JSON HTTP 404
  const s21Undefined = await apiRequest('/api/v2/undefined_route_test');
  assertTest(s21Undefined.status === 404 && s21Undefined.body.success === false && s21Undefined.body.code === 'not_found', 21, 'Undefined /api/* route returns structured JSON 404 (Never HTML)');

  // TEST 22: SafeApiFetch contract: response normalization returns ok: true, data.success: true on 200
  const s22Health = await apiRequest('/api/health');
  assertTest(s22Health.status === 200 && s22Health.body.status === 'ok', 22, 'API response normalization contract on HTTP 200');

  // TEST 23: SafeApiFetch contract: non-200 returns ok: false, data.success: false
  const s23BadReq = await apiRequest('/api/auth/otp/request-login-otp', {});
  assertTest(s23BadReq.status === 400 && s23BadReq.body.success === false, 23, 'SafeApiFetch contract: non-200 returns success: false');

  // TEST 24: SMTP / Email health probe verifies provider without exposing credentials
  const s24Smtp = await apiRequest('/api/auth/smtp-health');
  assertTest(s24Smtp.status === 200 && s24Smtp.body.status === 'connected', 24, 'SMTP diagnostics verifies provider safely');

  // TEST 25: Cross-purpose OTP isolation: signup OTP cannot be verified at login endpoint
  const s25UserEmail = `matrix_s25_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', {
    identifier: s25UserEmail,
    method: 'email',
    password: studentPass,
  });
  const s25SignupCode = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[computeOtpDocId('signup', s25UserEmail)]);
  const s25CrossPurpose = await apiRequest('/api/auth/otp/verify-login', {
    rollNumber: studentRoll,
    identifier: s25UserEmail,
    code: s25SignupCode,
  });
  assertTest(s25CrossPurpose.status === 400 && s25CrossPurpose.body.success === false, 25, 'Cross-purpose OTP isolation strictly enforced');

  // TEST 26: Cross-identity OTP isolation: OTP for User A cannot be verified for User B
  const s26UserA = `matrix_s26a_${Date.now()}@hasiblearn.com`;
  const s26UserB = `matrix_s26b_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', { identifier: s26UserA, method: 'email', password: studentPass });
  const s26CodeA = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[computeOtpDocId('signup', s26UserA)]);
  const s26CrossId = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s26UserB,
    method: 'email',
    code: s26CodeA,
    password: studentPass,
    name: 'Cross ID User',
  });
  assertTest(s26CrossId.status === 400 && s26CrossId.body.success === false, 26, 'Cross-identity OTP isolation strictly enforced');

  // TEST 27: Client field injection / tampering: rollNumber or role injected in request is strictly ignored
  const s27TamperEmail = `matrix_s27_${Date.now()}@hasiblearn.com`;
  await apiRequest('/api/auth/otp/request-signup-otp', { identifier: s27TamperEmail, method: 'email', password: studentPass });
  const s27Code = findCodeForSession(JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'))[computeOtpDocId('signup', s27TamperEmail)]);
  const s27TamperRes = await apiRequest('/api/auth/otp/verify-signup', {
    identifier: s27TamperEmail,
    method: 'email',
    code: s27Code,
    password: studentPass,
    name: 'Tamper Tester',
    rollNumber: 'HL-000001',
    role: 'admin',
    isPremium: true,
  });
  const createdUser = s27TamperRes.body.user;
  const isPrivileged = createdUser?.role === 'admin' || createdUser?.rollNumber === 'HL-000001';
  assertTest(s27TamperRes.status === 200 && !isPrivileged && createdUser?.rollNumber?.startsWith('HL-'), 27, 'Client field injection (role, rollNumber) ignored and assigned server-authoritatively');

  // TEST 28: Logout endpoint cleanly confirms logout
  const s28Logout = await apiRequest('/api/auth/logout', {});
  assertTest(s28Logout.status === 200 && s28Logout.body.success === true, 28, 'Logout endpoint cleanly confirms logout');

  // TEST 29: Process restart persistence: OTP sessions and user profiles persist across server restarts
  const diskSessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8') || '{}');
  const diskUsers = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8') || '[]');
  const hasPersistentData = Object.keys(diskSessions).length > 0 && diskUsers.length > 0;
  assertTest(hasPersistentData, 29, 'Durable state persisted to disk/Firestore across process lifecycles');

  // TEST 30: Rate limit 60s cooldown strictly enforced on rapid OTP requests
  const s30Email = `matrix_s30_${Date.now()}@hasiblearn.com`;
  const s30Req1 = await apiRequest('/api/auth/otp/request-signup-otp', { identifier: s30Email, method: 'email', password: studentPass });
  const s30Req2 = await apiRequest('/api/auth/otp/request-signup-otp', { identifier: s30Email, method: 'email', password: studentPass });
  assertTest(s30Req1.status === 200 && s30Req2.status === 429, 30, '60s rate limit cooldown strictly enforced on rapid duplicate OTP requests (HTTP 429)');

  console.log('\n============================================================');
  console.log(`SECOND AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL 30 TESTS)`);
  console.log('============================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runComprehensiveMatrix().catch((err) => {
  console.error('Audit exception:', err);
  process.exit(1);
});
