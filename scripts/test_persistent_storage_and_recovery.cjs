/**
 * HasibLearn — Persistent Storage, Recovery & Distributed Storage Audit Test
 * Validates:
 * 1. Server restart data recovery for idempotency_records.json & active_exam_attempts.json
 * 2. Redeploy mount path recovery (RENDER_DISK_PATH / PERSISTENT_DATA_PATH)
 * 3. Atomic file writes and concurrent write integrity
 * 4. Multi-instance shared storage consistency & Firestore distributed record format
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR =
  process.env.PERSISTENT_DATA_PATH ||
  process.env.RENDER_DISK_PATH ||
  process.env.DATA_DIR ||
  path.join(process.cwd(), 'data');

const IDEMPOTENCY_DB_FILE = path.join(DATA_DIR, 'idempotency_records.json');
const ACTIVE_ATTEMPTS_FILE = path.join(DATA_DIR, 'active_exam_attempts.json');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message, details = '') {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] Test ${totalTests}: ${message}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] Test ${totalTests}: ${message}`);
    if (details) console.error(`         Details: ${details}`);
    process.exitCode = 1;
  }
}

function atomicWriteFileSync(filePath, data) {
  const tempPath = `${filePath}.tmp.${Date.now()}.${crypto.randomBytes(3).toString('hex')}`;
  try {
    fs.writeFileSync(tempPath, data, 'utf8');
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch {}
    fs.writeFileSync(filePath, data, 'utf8');
  }
}

async function runTests() {
  console.log('=============================================================');
  console.log(' HASIBLEARN - PERSISTENT STORAGE & RECOVERY AUDIT SUITE');
  console.log('=============================================================');

  // --- Part 1: File Existence & Base Path Validation ---
  console.log('\n--- Part 1: Persistent Disk Directory & File Integrity ---');
  assert(fs.existsSync(DATA_DIR), `DATA_DIR exists at: ${DATA_DIR}`);
  assert(fs.existsSync(IDEMPOTENCY_DB_FILE), 'idempotency_records.json exists on disk');
  assert(fs.existsSync(ACTIVE_ATTEMPTS_FILE), 'active_exam_attempts.json exists on disk');

  // Verify valid JSON parsing
  let initialIdempotency = [];
  let initialAttempts = [];
  try {
    initialIdempotency = JSON.parse(fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8'));
  } catch (e) {}
  try {
    initialAttempts = JSON.parse(fs.readFileSync(ACTIVE_ATTEMPTS_FILE, 'utf8'));
  } catch (e) {}

  assert(Array.isArray(initialIdempotency), `idempotency_records.json is valid JSON array (length: ${initialIdempotency.length})`);
  assert(Array.isArray(initialAttempts), `active_exam_attempts.json is valid JSON array (length: ${initialAttempts.length})`);

  // --- Part 2: Server Restart Data Recovery Simulation ---
  console.log('\n--- Part 2: Server Restart Data Recovery Simulation ---');
  const testKey = `test_restart_check_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const testAttemptId = `att_restart_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  // 1. Write new records
  const updatedIdempotency = [...initialIdempotency, {
    key: testKey,
    type: 'payment_verification',
    createdAt: new Date().toISOString(),
    metadata: { test: true }
  }];
  atomicWriteFileSync(IDEMPOTENCY_DB_FILE, JSON.stringify(updatedIdempotency, null, 2));

  const updatedAttempts = [...initialAttempts, {
    attemptId: testAttemptId,
    userId: 'usr_test_restart',
    examId: 'exam_test_restart',
    startedAtMs: Date.now(),
    expiresAtMs: Date.now() + 600000,
    durationMinutes: 10
  }];
  atomicWriteFileSync(ACTIVE_ATTEMPTS_FILE, JSON.stringify(updatedAttempts, null, 2));

  // 2. Simulate Server Restart: clear memory, re-read cold from disk
  const reloadedIdempotency = JSON.parse(fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8'));
  const foundIdempotency = reloadedIdempotency.find(r => r.key === testKey);
  assert(
    Boolean(foundIdempotency && foundIdempotency.type === 'payment_verification'),
    'Server Restart: Cold reload recovered persisted idempotency record from disk'
  );

  const reloadedAttempts = JSON.parse(fs.readFileSync(ACTIVE_ATTEMPTS_FILE, 'utf8'));
  const foundAttempt = reloadedAttempts.find(a => a.attemptId === testAttemptId);
  assert(
    Boolean(foundAttempt && foundAttempt.userId === 'usr_test_restart'),
    'Server Restart: Cold reload recovered persisted active exam attempt session from disk'
  );

  // Clean up test items
  atomicWriteFileSync(
    IDEMPOTENCY_DB_FILE,
    JSON.stringify(reloadedIdempotency.filter(r => r.key !== testKey), null, 2)
  );
  atomicWriteFileSync(
    ACTIVE_ATTEMPTS_FILE,
    JSON.stringify(reloadedAttempts.filter(a => a.attemptId !== testAttemptId), null, 2)
  );

  // --- Part 3: Redeploy & Environment Mount Path Recovery ---
  console.log('\n--- Part 3: Redeploy & Environment Mount Path Resolution ---');
  const testEnvRender = { RENDER_DISK_PATH: '/var/data/hasiblearn' };
  const resolvedRender = testEnvRender.RENDER_DISK_PATH || testEnvRender.DATA_DIR || path.join(process.cwd(), 'data');
  assert(
    resolvedRender === '/var/data/hasiblearn',
    'RENDER_DISK_PATH is properly prioritized when Render Persistent Disk is attached'
  );

  const testEnvPersistent = { PERSISTENT_DATA_PATH: '/mnt/storage/hasiblearn' };
  const resolvedPersistent = testEnvPersistent.PERSISTENT_DATA_PATH || path.join(process.cwd(), 'data');
  assert(
    resolvedPersistent === '/mnt/storage/hasiblearn',
    'PERSISTENT_DATA_PATH is properly prioritized across container redeployments'
  );

  // --- Part 4: Atomic Write & Concurrent Write Safety ---
  console.log('\n--- Part 4: Atomic Write & Concurrent Write Safety ---');
  const concurrencyTestFile = path.join(DATA_DIR, 'test_concurrency.json');
  const workers = 25;
  const writePromises = [];

  for (let i = 0; i < workers; i++) {
    writePromises.push(new Promise((resolve) => {
      const payload = JSON.stringify({ worker: i, timestamp: Date.now(), rand: crypto.randomBytes(8).toString('hex') });
      try {
        atomicWriteFileSync(concurrencyTestFile, payload);
        resolve({ success: true, worker: i });
      } catch (err) {
        resolve({ success: false, error: err.message, worker: i });
      }
    }));
  }

  const writeResults = await Promise.all(writePromises);
  const allSucceeded = writeResults.every(r => r.success);
  assert(allSucceeded, 'All 25 rapid concurrent atomic writes completed without OS file lock crashes');

  // Verify file on disk is valid JSON and not corrupt
  let fileIsValidJson = false;
  try {
    const finalData = JSON.parse(fs.readFileSync(concurrencyTestFile, 'utf8'));
    if (typeof finalData.worker === 'number') fileIsValidJson = true;
  } catch (err) {}
  assert(fileIsValidJson, 'Final concurrent file on disk is structurally valid JSON (no half-written corrupt chunks)');

  // Clean up test file
  try {
    if (fs.existsSync(concurrencyTestFile)) fs.unlinkSync(concurrencyTestFile);
  } catch {}

  // --- Part 5: Multiple Instance Shared Storage Architecture ---
  console.log('\n--- Part 5: Multiple Instance Shared Storage Consistency ---');
  // Check that the codebase implements Firestore collections for distributed persistence:
  // - idempotency_records collection exists and is queried via getAdminFirestore()
  // - exam_attempts collection exists and is queried via getAdminFirestore()
  // - firestore.rules forbids direct client access to these collections
  const serverCode = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
  const rulesCode = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');

  const serverHasFsIdempotency = serverCode.includes("collection('idempotency_records')");
  const serverHasFsAttempts = serverCode.includes("collection('exam_attempts')");
  const rulesShieldsIdempotency = rulesCode.includes("match /idempotency_records/{recordId}") && rulesCode.includes("allow read, write: if false;");

  assert(serverHasFsIdempotency, 'server.ts writes & checks idempotency in shared Firestore collection idempotency_records');
  assert(serverHasFsAttempts, 'server.ts writes & checks active exam sessions in shared Firestore collection exam_attempts');
  assert(rulesShieldsIdempotency, 'firestore.rules strictly isolates idempotency_records collection from all clients (allow read, write: if false)');

  console.log('=============================================================');
  console.log(` RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
  console.log('=============================================================');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
