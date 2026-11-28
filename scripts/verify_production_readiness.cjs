/**
 * HasibLearn - Complete Production Readiness Verification Suite
 * Tests all 8 security, reliability, and authorization pillars against live server.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE_URL = 'http://127.0.0.1:3000';
const SUPER_ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
const SUPER_ADMIN_EMAIL = 'hasibdotcom2025@gmail.com';
const OTP_SERVER_PEPPER = process.env.OTP_SERVER_PEPPER || 'hasiblearn_durable_otp_pepper_2026';

function generateTestToken(uid, email, role, rollNumber) {
  const payload = {
    uid,
    email: email || '',
    role: role || 'student',
    rollNumber: rollNumber || 'HL-100001',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const b64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(b64Payload).digest('base64url');
  return `hlt_${b64Payload}.${signature}`;
}

const superAdminToken = generateTestToken(SUPER_ADMIN_UID, SUPER_ADMIN_EMAIL, 'admin', 'HL-000001');
const regularAdminToken = generateTestToken('usr_regular_admin_test', 'regular.admin@hasiblearn.com', 'admin', 'HL-ADMIN-REG');
const studentToken = generateTestToken('usr_test_hl_001', 'test.student@hasiblearn.com', 'student', 'HL-TEST-001');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const postData = options.body ? JSON.stringify(options.body) : null;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (postData) {
      headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] Test ${totalTests}: ${testName}`);
  } else {
    console.error(`  [FAIL] Test ${totalTests}: ${testName}`);
    if (details) console.error(`         Details: ${details}`);
  }
}

async function runTests() {
  console.log('\n=============================================================');
  console.log(' HASIBLEARN - PRODUCTION READINESS & SECURITY HARDENING SUITE');
  console.log('=============================================================\n');

  const runSuffix = Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex');

  // 1. Health check
  const health = await request('/api/health');
  assert(health.status === 200 && health.body.status === 'ok', 'Server is healthy and online');

  // -------------------------------------------------------------------------
  // PILLAR 1: Exam Timer Server-Authoritative Validation
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 1: Server-Authoritative Exam Timer & Attempt Session ---');
  const examId = `exam_math_${runSuffix}`;
  const startAttemptRes = await request('/api/exams/start-attempt', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      examId,
      durationMinutes: 15,
      titleBn: 'গণিত মডেল টেস্ট',
    },
  });

  assert(
    startAttemptRes.status === 200 && startAttemptRes.body.attemptId && startAttemptRes.body.startedAt,
    'POST /api/exams/start-attempt returns server-authoritative startedAt and attemptId',
    JSON.stringify(startAttemptRes.body)
  );

  const attemptId = startAttemptRes.body.attemptId;

  // Simulate client tampering: client sends fake timeSpentSeconds: 50000
  const submitExamRes = await request('/api/exams/submit', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      attemptId,
      exam: {
        id: examId,
        titleBn: 'গণিত মডেল টেস্ট',
        durationMinutes: 15,
        questions: [
          { id: 'q1', textBn: '২ + ২ কত?', options: ['৩', '৪', '৫'], correctAnswer: 1 },
        ],
      },
      answers: { q1: 1 },
      timeSpentSeconds: 50000, // Client tries to spoof time
    },
  });

  assert(
    submitExamRes.status === 200 && submitExamRes.body.success === true,
    'POST /api/exams/submit succeeds on first valid attempt',
    JSON.stringify(submitExamRes.body)
  );

  const submittedTime = submitExamRes.body?.submission?.timeSpentSeconds;
  assert(
    typeof submittedTime === 'number' && submittedTime < 60 && submitExamRes.body.submission.authoritativeTimer === true,
    'Client tampered timeSpentSeconds (50000s) was completely rejected and replaced by server elapsed time (<60s)',
    `Server computed time: ${submittedTime}s`
  );

  // -------------------------------------------------------------------------
  // PILLAR 2: Exam Submission Idempotency & Replay Protection
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 2: Exam Submission Idempotency & Replay Protection ---');
  const duplicateSubmitRes = await request('/api/exams/submit', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      attemptId,
      exam: { id: examId },
      answers: { q1: 1 },
    },
  });

  assert(
    duplicateSubmitRes.status === 409 && duplicateSubmitRes.body.code === 'attempt_already_submitted',
    'Duplicate submission of same attemptId is rejected with 409 attempt_already_submitted',
    JSON.stringify(duplicateSubmitRes.body)
  );

  // -------------------------------------------------------------------------
  // PILLAR 3: Concurrent Exam Submission Race Condition Defense
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 3: Concurrent Exam Submissions In-Flight Defense ---');
  const concurrentExamId = `exam_bangla_${runSuffix}`;
  const freshAttemptRes = await request('/api/exams/start-attempt', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { examId: concurrentExamId, durationMinutes: 10 },
  });
  const concurrentAttemptId = freshAttemptRes.body.attemptId;

  const [res1, res2] = await Promise.all([
    request('/api/exams/submit', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        attemptId: concurrentAttemptId,
        exam: { id: concurrentExamId, questions: [] },
      },
    }),
    request('/api/exams/submit', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        attemptId: concurrentAttemptId,
        exam: { id: concurrentExamId, questions: [] },
      },
    }),
  ]);

  const statuses = [res1.status, res2.status].sort();
  assert(
    statuses[0] === 200 && statuses[1] === 409,
    'Concurrent submissions handled race-free: exactly 1 succeeded (200) and 1 rejected (409)',
    `Statuses: ${res1.status}, ${res2.status}`
  );

  // -------------------------------------------------------------------------
  // PILLAR 4: Payment Verification Security & Validation
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 4: Payment Verification Parameter Validation & Security ---');
  const uniquePaymentId = `TX_BKASH_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  // 4.1 Invalid currency rejected
  const badCurrencyRes = await request('/api/payment/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      paymentId: `${uniquePaymentId}_BADCURR`,
      amount: 500,
      currency: 'USD',
      provider: 'bkash',
      userId: 'usr_test_hl_001',
    },
  });
  assert(badCurrencyRes.status === 400, 'Payment verification rejects non-BDT currency (USD) with 400');

  // 4.2 Negative amount rejected
  const badAmountRes = await request('/api/payment/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      paymentId: `${uniquePaymentId}_BADAMT`,
      amount: -100,
      currency: 'BDT',
      provider: 'bkash',
      userId: 'usr_test_hl_001',
    },
  });
  assert(badAmountRes.status === 400, 'Payment verification rejects negative amount with 400');

  // 4.3 Invalid provider rejected
  const badProviderRes = await request('/api/payment/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      paymentId: `${uniquePaymentId}_BADPROV`,
      amount: 500,
      currency: 'BDT',
      provider: 'unsupported_provider',
      userId: 'usr_test_hl_001',
    },
  });
  assert(badProviderRes.status === 400, 'Payment verification rejects invalid provider with 400');

  // 4.4 Valid payment verification succeeds
  const validPaymentRes = await request('/api/payment/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      paymentId: uniquePaymentId,
      amount: 1200,
      currency: 'BDT',
      provider: 'bkash',
      userId: 'usr_test_hl_001',
      planId: 'plan_pro_monthly',
      durationDays: 30,
    },
  });
  assert(
    validPaymentRes.status === 200 && validPaymentRes.body.status === 'success',
    'Valid payment verification succeeds and creates entitlement'
  );

  // 4.5 Replay protection rejects duplicate payment
  const duplicatePaymentRes = await request('/api/payment/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      paymentId: uniquePaymentId,
      amount: 1200,
      currency: 'BDT',
      provider: 'bkash',
      userId: 'usr_test_hl_001',
    },
  });
  assert(
    duplicatePaymentRes.status === 409 && duplicatePaymentRes.body.code === 'duplicate_transaction',
    'Duplicate payment verification rejected with 409 duplicate_transaction'
  );

  // 4.6 Concurrent payment verification defense
  const concurrentPayId = `TX_NAGAD_CONCURRENT_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const [payRes1, payRes2] = await Promise.all([
    request('/api/payment/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
      body: {
        paymentId: concurrentPayId,
        amount: 500,
        currency: 'BDT',
        provider: 'nagad',
        userId: 'usr_test_hl_001',
      },
    }),
    request('/api/payment/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${superAdminToken}` },
      body: {
        paymentId: concurrentPayId,
        amount: 500,
        currency: 'BDT',
        provider: 'nagad',
        userId: 'usr_test_hl_001',
      },
    }),
  ]);

  const payStatuses = [payRes1.status, payRes2.status].sort();
  assert(
    payStatuses[0] === 200 && payStatuses[1] === 409,
    'Concurrent payment verification handled race-free: exactly 1 succeeded (200) and 1 rejected (409)',
    `Statuses: ${payRes1.status}, ${payRes2.status}`
  );

  // -------------------------------------------------------------------------
  // PILLAR 5: Persistent Idempotency Across Server Restarts Simulation
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 5: Persistent Idempotency Storage Verification ---');
  const idempotencyFilePath = path.join(__dirname, '..', 'data', 'idempotency_records.json');
  assert(fs.existsSync(idempotencyFilePath), 'idempotency_records.json exists on disk');

  const fileRecords = JSON.parse(fs.readFileSync(idempotencyFilePath, 'utf8'));
  const foundExamRecord = fileRecords.some((r) => r.type === 'exam_submission' && r.key.includes(attemptId));
  const foundPaymentRecord = fileRecords.some((r) => r.type === 'payment_verification' && r.key === uniquePaymentId);

  assert(
    foundExamRecord && foundPaymentRecord,
    'Both exam submission and payment verification are persisted to disk to survive server restarts',
    `Total records on disk: ${fileRecords.length}`
  );

  // -------------------------------------------------------------------------
  // PILLAR 6: Super Admin UID & Role Escalation Defense
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 6: Super Admin UID & Role Escalation Defense ---');

  // 6.1 Regular admin attempts to assign 'admin' role -> MUST FAIL 403
  const regularAdminAssignAdminRes = await request('/api/admin/roles/assign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${regularAdminToken}` },
    body: {
      targetUid: 'usr_1790007361909_20251ede',
      newRole: 'admin',
    },
  });
  assert(
    regularAdminAssignAdminRes.status === 403 && regularAdminAssignAdminRes.body.code === 'forbidden_super_admin_required',
    'Regular admin cannot create or assign admin role (blocked with 403 forbidden_super_admin_required)',
    JSON.stringify(regularAdminAssignAdminRes.body)
  );

  // 6.2 Regular admin attempts self-escalation -> MUST FAIL 403
  const regularAdminSelfEscalateRes = await request('/api/admin/roles/assign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${regularAdminToken}` },
    body: {
      targetUid: 'usr_regular_admin_test',
      newRole: 'admin',
    },
  });
  assert(
    regularAdminSelfEscalateRes.status === 403,
    'Regular admin cannot self-escalate role (blocked with 403)'
  );

  // 6.3 Attempt to alter Super Admin UID -> MUST FAIL 403
  const alterSuperAdminRes = await request('/api/admin/roles/assign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${regularAdminToken}` },
    body: {
      targetUid: SUPER_ADMIN_UID,
      newRole: 'student',
    },
  });
  assert(
    alterSuperAdminRes.status === 403,
    'Attempt by non-super-admin to demote or alter Super Admin UID blocked with 403'
  );

  // 6.4 Super Admin CAN assign teacher role
  const superAdminAssignTeacherRes = await request('/api/admin/roles/assign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      targetUid: 'usr_test_hl_001',
      newRole: 'teacher',
    },
  });
  assert(
    superAdminAssignTeacherRes.status === 200 && superAdminAssignTeacherRes.body.success === true,
    'Genuine Super Admin UID can assign roles successfully'
  );

  // -------------------------------------------------------------------------
  // PILLAR 7: OTP Secrecy in Responses, Headers, and Logs
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 7: OTP Secrecy in API Responses and Headers ---');
  const signupOtpRes = await request('/api/auth/otp/request-signup-otp', {
    method: 'POST',
    body: {
      identifier: `verification_test_${Date.now()}@hasiblearn.com`,
      method: 'email',
      password: 'SecurePassword2026!',
    },
  });

  const bodyStr = JSON.stringify(signupOtpRes.body);
  const leaksOtpCode = /\b\d{6}\b/.test(bodyStr) || (bodyStr.includes('code') && signupOtpRes.body.code !== undefined);
  assert(
    signupOtpRes.status === 200 && !leaksOtpCode && signupOtpRes.body.expiresInSeconds === 300,
    'Signup OTP endpoint returns success and expiresInSeconds without leaking raw 6-digit OTP code in response',
    bodyStr
  );

  // -------------------------------------------------------------------------
  // PILLAR 8: Soft Delete Preservation
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 8: Audited Soft-Delete & Roll Registry Preservation ---');
  const softDeleteRes = await request('/api/admin/users/usr_test_hl_001/soft-delete', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
  });

  assert(
    softDeleteRes.status === 200 && softDeleteRes.body.permanentRollPreserved === 'HL-TEST-001',
    'Soft-delete succeeds and explicitly confirms permanent roll preservation',
    JSON.stringify(softDeleteRes.body)
  );

  // Verify that roll number is still present in users DB
  const users = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'users.json'), 'utf8'));
  const softDeletedUser = users.find((u) => u.uid === 'usr_test_hl_001' || u.id === 'usr_test_hl_001');
  assert(
    softDeletedUser && softDeletedUser.rollNumber === 'HL-TEST-001' && softDeletedUser.isDeleted === true,
    'Soft-deleted user preserved rollNumber HL-TEST-001 intact in persistent storage'
  );

  // -------------------------------------------------------------------------
  // PILLAR 9: Anti-Timer Reset & Anti-Retake Verification
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 9: Anti-Timer Reset & Retake Prevention ---');
  // 9.1 Attempting to restart an already completed exam must be rejected with 409
  const restartCompletedExamRes = await request('/api/exams/start-attempt', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { examId, durationMinutes: 15 },
  });
  assert(
    restartCompletedExamRes.status === 409 && restartCompletedExamRes.body.code === 'exam_already_completed',
    'Starting an already-submitted exam is rejected with 409 exam_already_completed (retake prevented)',
    JSON.stringify(restartCompletedExamRes.body)
  );

  // 9.2 Starting an ongoing exam returns existing attempt (no timer reset)
  const ongoingExamId = `exam_ongoing_${runSuffix}`;
  const start1 = await request('/api/exams/start-attempt', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { examId: ongoingExamId, durationMinutes: 20 },
  });
  const start2 = await request('/api/exams/start-attempt', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { examId: ongoingExamId, durationMinutes: 20 },
  });
  assert(
    start1.status === 200 && start2.status === 200 && start1.body.attemptId === start2.body.attemptId && start2.body.resumed === true,
    'Calling start-attempt again on an active unexpired exam resumes existing session without resetting timer',
    `Attempt IDs: ${start1.body?.attemptId} vs ${start2.body?.attemptId}`
  );

  // -------------------------------------------------------------------------
  // PILLAR 10: Soft-Deleted User Login Block & Restore Workflow
  // -------------------------------------------------------------------------
  console.log('\n--- Pillar 10: Soft-Deleted User Defense & Restore Workflow ---');
  // 10.1 Soft-deleted user attempts to request login OTP -> MUST FAIL 403
  const softDeletedLoginRes = await request('/api/auth/otp/request-login-otp', {
    method: 'POST',
    body: {
      rollNumber: 'HL-TEST-001',
      identifier: 'test.student@hasiblearn.com',
    },
  });
  assert(
    softDeletedLoginRes.status === 403 && softDeletedLoginRes.body.code === 'account_suspended',
    'Soft-deleted user is blocked from requesting login OTP (403 account_suspended)',
    JSON.stringify(softDeletedLoginRes.body)
  );

  // 10.2 Regular admin attempts to hard delete another user -> MUST FAIL 403
  const regularAdminHardDeleteRes = await request('/api/user/usr_test_hl_001', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${regularAdminToken}` },
  });
  assert(
    regularAdminHardDeleteRes.status === 403 && regularAdminHardDeleteRes.body.code === 'forbidden_super_admin_required',
    'Regular admin cannot hard delete user accounts (blocked with 403 forbidden_super_admin_required)'
  );

  // 10.3 Admin restores soft-deleted user -> SUCceeds and preserves permanent roll
  const restoreRes = await request('/api/admin/users/usr_test_hl_001/restore', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
  });
  assert(
    restoreRes.status === 200 && restoreRes.body.rollNumber === 'HL-TEST-001',
    'Audited restore re-activates account and preserves permanent roll number HL-TEST-001',
    JSON.stringify(restoreRes.body)
  );

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n=============================================================');
  console.log(` RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${((passedTests/totalTests)*100).toFixed(0)}%)`);
  console.log('=============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
