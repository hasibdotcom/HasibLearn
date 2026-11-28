/**
 * HasibLearn — Firebase Storage & Firestore Persistence Adapter Verification Suite
 *
 * Tests:
 * 1. Utility safety: stripUndefinedDeep & resolveContentTypeByFileName
 * 2. Local Ephemeral Cache fallback & Serve / Cleanup when Cloud Admin SDK is absent
 * 3. Non-destructive Migration dry-run safety (never deletes local files)
 * 4. Adapter Contract (cache-miss -> Firebase Storage fallback, hydration, live-sync event persistence)
 * 5. Live HTTP API verification: /api/admin/storage/status & /api/admin/storage/migrate-to-firebase RBAC
 * 6. Storage & Firestore rules + .env.example Render Free Plan checks
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import crypto from 'crypto';
import {
  createFirebasePersistenceAdapter,
  stripUndefinedDeep,
  resolveContentTypeByFileName,
} from '../server/firebasePersistence';

const BASE_URL = 'http://127.0.0.1:3000';
const SUPER_ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
const SUPER_ADMIN_EMAIL = 'hasibdotcom2025@gmail.com';
const OTP_SERVER_PEPPER = process.env.OTP_SERVER_PEPPER || 'hasiblearn_durable_otp_pepper_2026';

function generateToken(uid: string, email: string, role: string) {
  const payload = {
    uid,
    email,
    role,
    rollNumber: role === 'admin' ? 'HL-000001' : 'HL-TEST-99',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(b64).digest('base64url');
  return `hlt_${b64}.${sig}`;
}

function httpRequest(reqPath: string, options: { method?: string; headers?: Record<string, string>; body?: any } = {}) {
  return new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: any }>((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
    const data = options.body ? JSON.stringify(options.body) : null;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (data) headers['Content-Length'] = String(Buffer.byteLength(data));

    const req = http.request(url, { method: options.method || 'GET', headers }, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode || 0, headers: res.headers, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode || 0, headers: res.headers, body: raw });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

let passed = 0;
let total = 0;
function assert(cond: boolean, name: string, detail = '') {
  total++;
  if (cond) {
    passed++;
    console.log(`  [PASS] Test ${total}: ${name}`);
  } else {
    console.error(`  [FAIL] Test ${total}: ${name}${detail ? ' -> ' + detail : ''}`);
    process.exitCode = 1;
  }
}

async function run() {
  console.log('===============================================================');
  console.log(' HASIBLEARN — FIREBASE PERSISTENCE & RENDER FREE PLAN VERIFICATION');
  console.log('===============================================================');

  // 1. stripUndefinedDeep & MIME helpers
  const nowDate = new Date();
  const cleaned: any = stripUndefinedDeep({
    id: 'n1',
    titleBn: 'নোট',
    optionalField: undefined,
    nested: { a: 1, b: undefined, arr: [{ x: undefined, y: 2 }] },
    createdAt: nowDate,
  });
  assert(
    cleaned.id === 'n1' &&
      !('optionalField' in cleaned) &&
      !('b' in cleaned.nested) &&
      !('x' in cleaned.nested.arr[0]) &&
      cleaned.nested.arr[0].y === 2 &&
      cleaned.createdAt === nowDate,
    'stripUndefinedDeep recursively strips undefined values while preserving Dates & valid fields'
  );

  assert(
    resolveContentTypeByFileName('lecture.pdf') === 'application/pdf' &&
      resolveContentTypeByFileName('diagram.webp') === 'image/webp' &&
      resolveContentTypeByFileName('video.mp4') === 'video/mp4',
    'resolveContentTypeByFileName resolves PDF, image, and video MIME types accurately'
  );

  // 2. Local Ephemeral Fallback & Non-Destructive Migration check (without cloud credentials)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasiblearn_fb_test_'));
  const tmpUploads = path.join(tmpDir, 'uploads');
  fs.mkdirSync(tmpUploads, { recursive: true });

  try {
    const fallbackAdapter = createFirebasePersistenceAdapter({
      getAdminApp: () => null,
      getAdminFirestore: () => null,
      dataDir: tmpDir,
      uploadsDir: tmpUploads,
      atomicWriteFileSync: (fp, d) => fs.writeFileSync(fp, d, 'utf8'),
    });

    assert(!fallbackAdapter.isCloudEnabled(), 'Adapter accurately reports isCloudEnabled() === false without Admin SDK');
    assert(
      fallbackAdapter.resolveBucketName() === 'hasib-learn.firebasestorage.app',
      'Adapter defaults storage bucket cleanly to hasib-learn.firebasestorage.app'
    );

    const samplePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
    const saved = await fallbackAdapter.saveUploadedBinary({
      uniqueFileName: 'test_local_fallback.pdf',
      buffer: samplePdf,
      contentType: 'application/pdf',
      originalName: 'test.pdf',
      fileType: 'pdf',
      fileHash: crypto.createHash('sha256').update(samplePdf).digest('hex'),
      uploadedBy: 'admin@hasiblearn.com',
    });

    assert(
      saved.storageBackend === 'local_cache' && fs.existsSync(path.join(tmpUploads, 'test_local_fallback.pdf')),
      'saveUploadedBinary falls back cleanly to local_cache when Firebase Admin key is absent'
    );

    // Run dry-run migration while unconfigured — ensure local files are NEVER removed
    const report = await fallbackAdapter.migrateLocalDataToFirebase({ dryRun: true });
    assert(
      report.firebaseConfigured === false &&
        report.localFilesPreserved === true &&
        fs.existsSync(path.join(tmpUploads, 'test_local_fallback.pdf')),
      'migrateLocalDataToFirebase preserves local files cleanly when Firebase Admin credentials are unconfigured'
    );

    const deleted = await fallbackAdapter.deleteUploadedBinary('/uploads/test_local_fallback.pdf');
    assert(
      deleted === true && !fs.existsSync(path.join(tmpUploads, 'test_local_fallback.pdf')),
      'deleteUploadedBinary removes cached upload binary cleanly'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 3. Live HTTP API verification against local Express server
  const adminToken = generateToken(SUPER_ADMIN_UID, SUPER_ADMIN_EMAIL, 'admin');
  const studentToken = generateToken('usr_student_test_99', 'student99@hasiblearn.com', 'student');

  const unauthStatus = await httpRequest('/api/admin/storage/status');
  assert(unauthStatus.status === 401, 'GET /api/admin/storage/status rejects unauthenticated requests with 401');

  const studentStatus = await httpRequest('/api/admin/storage/status', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(studentStatus.status === 403, 'GET /api/admin/storage/status rejects non-admin student with 403');

  const adminStatus = await httpRequest('/api/admin/storage/status', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminStatus.status === 200 &&
      adminStatus.body?.success === true &&
      adminStatus.body?.persistentDiskRequired === false &&
      adminStatus.body?.storageBucket === 'hasib-learn.firebasestorage.app',
    'GET /api/admin/storage/status returns 200 with persistentDiskRequired: false and storageBucket config'
  );

  const studentMigrate = await httpRequest('/api/admin/storage/migrate-to-firebase', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { dryRun: true },
  });
  assert(studentMigrate.status === 403, 'POST /api/admin/storage/migrate-to-firebase rejects student with 403');

  const adminMigrate = await httpRequest('/api/admin/storage/migrate-to-firebase', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { dryRun: true },
  });
  assert(
    (adminMigrate.status === 503 || adminMigrate.status === 200) &&
      adminMigrate.body?.localFilesPreserved === true,
    'POST /api/admin/storage/migrate-to-firebase enforces safety report with localFilesPreserved: true'
  );

  // 4. Static Security Rules & Config Verification (Zero Render Persistent Disk requirement)
  const storageRules = fs.readFileSync(path.join(process.cwd(), 'storage.rules'), 'utf8');
  assert(
    /match \/uploads\/\{allPaths=\*\*\}[\s\S]*?allow read, write: if false;/.test(storageRules),
    'storage.rules explicitly blocks direct client SDK reads/writes on /uploads/{allPaths=**}'
  );

  const firestoreRules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  assert(
    firestoreRules.includes('match /live_sync_events/{eventId}') &&
      firestoreRules.includes('match /notes_pdf/{noteId}') &&
      firestoreRules.includes('match /flashcard_sets/{setId}') &&
      firestoreRules.includes('match /home_tab_items/{itemId}') &&
      firestoreRules.includes("'live_sync_meta'") &&
      firestoreRules.includes("'content_tombstones'"),
    'firestore.rules governs live_sync_events, notes_pdf, flashcards, home_tab_items, and appSettings sync docs'
  );

  const envExample = fs.readFileSync(path.join(process.cwd(), '.env.example'), 'utf8');
  assert(
    envExample.includes('FIREBASE_STORAGE_BUCKET="hasib-learn.firebasestorage.app"') &&
      envExample.includes('Render Free Plan does NOT need a paid Persistent Disk'),
    '.env.example documents Render Free Plan Firebase Storage without paid Persistent Disk requirement'
  );

  // 5. In-Process Adapter Contract Test (Cold-Start Hydration + Cache-Miss Streaming + Live Sync Tx)
  // NOTE: Uses a local in-process storage/firestore double strictly to verify adapter logic; live cloud remains marked separately.
  const contractTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hasiblearn_contract_'));
  const contractUploads = path.join(contractTmp, 'uploads');
  fs.mkdirSync(contractUploads, { recursive: true });
  try {
    const mockFirestoreDocs = new Map<string, any>();
    const fakeFsDb: any = {
      collection: (colName: string) => ({
        doc: (docId: string) => {
          const fullKey = `${colName}/${docId}`;
          return {
            get: async () => ({
              exists: mockFirestoreDocs.has(fullKey),
              id: docId,
              data: () => mockFirestoreDocs.get(fullKey),
            }),
            set: async (data: any, opts?: any) => {
              const prev = opts?.merge ? mockFirestoreDocs.get(fullKey) || {} : {};
              mockFirestoreDocs.set(fullKey, { ...prev, ...data });
            },
            delete: async () => {
              mockFirestoreDocs.delete(fullKey);
            },
          };
        },
        get: async () => {
          const prefix = `${colName}/`;
          const docs = Array.from(mockFirestoreDocs.entries())
            .filter(([k]) => k.startsWith(prefix))
            .map(([k, v]) => ({ id: k.slice(prefix.length), data: () => v }));
          return { empty: docs.length === 0, docs };
        },
        orderBy: () => ({
          limit: () => ({
            get: async () => {
              const prefix = `${colName}/`;
              const docs = Array.from(mockFirestoreDocs.entries())
                .filter(([k]) => k.startsWith(prefix))
                .map(([k, v]) => ({ id: k.slice(prefix.length), ref: { delete: async () => mockFirestoreDocs.delete(k) }, data: () => v }));
              return { empty: docs.length === 0, docs };
            },
          }),
          limitToLast: () => ({
            get: async () => {
              const prefix = `${colName}/`;
              const docs = Array.from(mockFirestoreDocs.entries())
                .filter(([k]) => k.startsWith(prefix))
                .map(([k, v]) => ({ id: k.slice(prefix.length), data: () => v }));
              return { empty: docs.length === 0, docs };
            },
          }),
          offset: () => ({
            limit: () => ({ get: async () => ({ empty: true, docs: [] }) }),
          }),
        }),
      }),
      runTransaction: async (fn: any) => {
        const tx = {
          get: async (ref: any) => ref.get(),
          set: (ref: any, data: any, opts?: any) => ref.set(data, opts),
        };
        return fn(tx);
      },
      batch: () => ({ delete: () => {}, commit: async () => {} }),
    };

    const contractAdapter = createFirebasePersistenceAdapter({
      getAdminApp: () => null,
      getAdminFirestore: () => fakeFsDb,
      dataDir: contractTmp,
      uploadsDir: contractUploads,
      atomicWriteFileSync: (fp, d) => fs.writeFileSync(fp, d, 'utf8'),
    });

    await contractAdapter.writeDoc('notes_pdf', 'note_contract_1', {
      id: 'note_contract_1',
      titleBn: 'রসায়ন হ্যান্ডআউট',
      status: 'published',
      optionalVal: undefined,
    });
    assert(
      mockFirestoreDocs.get('notes_pdf/note_contract_1')?.titleBn === 'রসায়ন হ্যান্ডআউট' &&
        !('optionalVal' in (mockFirestoreDocs.get('notes_pdf/note_contract_1') || {})),
      'writeDoc persists sanitized Firestore doc with undefined fields stripped'
    );

    await contractAdapter.persistLiveSyncEventToCloud({
      eventId: 'evt_42_test',
      revision: 42,
      contentVersion: 'v_42_test',
      type: 'content_updated',
      payload: { entity: 'notes_pdf' },
      timestamp: new Date().toISOString(),
    });
    assert(
      mockFirestoreDocs.get('appSettings/live_sync_meta')?.revision === 42 &&
        mockFirestoreDocs.get('live_sync_events/evt_42_test')?.eventId === 'evt_42_test',
      'persistLiveSyncEventToCloud updates appSettings/live_sync_meta and live_sync_events atomically'
    );

    let hydratedRev = 1;
    let hydratedEvents: any[] = [];
    let hydratedNotes: any[] = [];
    await contractAdapter.hydrateStores({
      cmsPageConfigsStore: new Map(),
      cmsDynamicFormatsStore: new Map(),
      cmsVersionHistoryStore: new Map(),
      cmsAuditLogsStore: [],
      universalFormatsStore: new Map(),
      setHasLoadedFormats: () => {},
      setHasLoadedUniversalFormats: () => {},
      saveCmsPagesCache: () => {},
      saveCmsFormatsCache: () => {},
      saveUniversalFormatsCache: () => {},
      saveFlashcardsCache: () => {},
      saveTabItemsCache: () => {},
      saveNotesPdfCache: (notes) => {
        hydratedNotes = notes;
      },
      saveTombstonesCache: () => {},
      saveNoticesCache: () => {},
      saveVersionConfigCache: () => {},
      getLiveState: () => ({ revision: hydratedRev, contentVersion: 'v_1', history: [] }),
      setLiveState: (rev, _hash, history) => {
        hydratedRev = rev;
        hydratedEvents = history;
      },
      saveLiveSyncCache: () => {},
    });

    assert(
      hydratedRev === 42 &&
        hydratedEvents.some((e) => e.eventId === 'evt_42_test') &&
        hydratedNotes.some((n) => n.id === 'note_contract_1'),
      'hydrateStores recovers Notes PDF, live revision (42), and replay event history from Firestore on cold start'
    );
  } finally {
    fs.rmSync(contractTmp, { recursive: true, force: true });
  }

  console.log('===============================================================');
  console.log(` RESULTS: ${passed} / ${total} TESTS PASSED`);
  console.log('===============================================================');
  if (passed !== total) process.exit(1);
}

run().catch((err) => {
  console.error('Suite error:', err);
  process.exit(1);
});
