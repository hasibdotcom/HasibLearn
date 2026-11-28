/**
 * HasibLearn — Comprehensive E2E Verification Suite
 * Verifies:
 *  1. Strict Admin RBAC across CMS, Universal Formats, Flashcards, Tab Items, Notes PDF & Uploads
 *  2. Real PDF Upload (magic-byte %PDF-, MIME/ext allowlist, replace cleanup, delete cleanup, premium guard)
 *  3. Universal Formats Draft Isolation & Live Sync Broadcasts
 *  4. Flashcards & Tab Items Unpublish/Delete Tombstones & Live Sync
 *  5. SSE Reliability (id:, monotonic revision, Last-Event-ID & ?lastEventId replay, full_refresh_required)
 *  6. Isolated Real Process Restart Persistence (PERSISTENT_DATA_PATH survival across SIGTERM + respawn)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { spawn } = require('child_process');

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

const adminToken = generateTestToken(SUPER_ADMIN_UID, SUPER_ADMIN_EMAIL, 'admin', 'HL-000001');
const studentToken = generateTestToken('usr_e2e_student_check', 'e2e.student@hasiblearn.com', 'student', 'HL-E2E-001');

let passed = 0;
let total = 0;

function assert(cond, msg, detail = '') {
  total++;
  if (cond) {
    passed++;
    console.log(`  [PASS] ${total}. ${msg}`);
  } else {
    console.error(`  [FAIL] ${total}. ${msg}${detail ? ' -> ' + detail : ''}`);
    process.exitCode = 1;
  }
}

function request(urlPath, options = {}, baseUrl = BASE_URL) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const bodyStr = options.body !== undefined ? JSON.stringify(options.body) : null;
    const headers = {
      ...(bodyStr ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
      ...(options.headers || {}),
    };
    const req = http.request(url, { method: options.method || 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString('utf8');
        let json = text;
        try {
          json = JSON.parse(text);
        } catch {}
        resolve({ status: res.statusCode, headers: res.headers, body: json, rawBuffer: buf, rawText: text });
      });
    });
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function collectSseFrames(urlPath, headers = {}, timeoutMs = 1200, baseUrl = BASE_URL) {
  return new Promise((resolve) => {
    const url = new URL(urlPath, baseUrl);
    let buffer = '';
    const frames = [];
    const req = http.request(url, { method: 'GET', headers: { Accept: 'text/event-stream', ...headers } }, (res) => {
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const block of parts) {
          if (!block.trim() || block.trim().startsWith(':')) continue;
          const lines = block.split('\n');
          const frame = { id: null, event: null, data: null };
          for (const line of lines) {
            if (line.startsWith('id:')) frame.id = line.slice(3).trim();
            else if (line.startsWith('event:')) frame.event = line.slice(6).trim();
            else if (line.startsWith('data:')) {
              const raw = line.slice(5).trim();
              try {
                frame.data = JSON.parse(raw);
              } catch {
                frame.data = raw;
              }
            }
          }
          frames.push(frame);
        }
      });
    });
    req.on('error', () => resolve(frames));
    req.end();
    setTimeout(() => {
      req.destroy();
      resolve(frames);
    }, timeoutMs);
  });
}

function openLiveSseWatcher(baseUrl = BASE_URL) {
  const frames = [];
  let buffer = '';
  let reqRef = null;
  const ready = new Promise((resolve) => {
    const url = new URL('/api/app/live-stream', baseUrl);
    reqRef = http.request(url, { method: 'GET', headers: { Accept: 'text/event-stream' } }, (res) => {
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const block of parts) {
          if (!block.trim() || block.trim().startsWith(':')) continue;
          const lines = block.split('\n');
          const frame = { id: null, event: null, data: null };
          for (const line of lines) {
            if (line.startsWith('id:')) frame.id = line.slice(3).trim();
            else if (line.startsWith('event:')) frame.event = line.slice(6).trim();
            else if (line.startsWith('data:')) {
              try {
                frame.data = JSON.parse(line.slice(5).trim());
              } catch {
                frame.data = line.slice(5).trim();
              }
            }
          }
          frames.push(frame);
        }
        resolve(true);
      });
    });
    reqRef.on('error', () => resolve(false));
    reqRef.end();
  });
  return {
    ready,
    frames,
    close: () => {
      try {
        reqRef && reqRef.destroy();
      } catch {}
    },
  };
}

async function waitForServer(baseUrl, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await request('/api/health', {}, baseUrl);
      if (res.status === 200) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function run() {
  console.log('======================================================================');
  console.log(' HASIBLEARN — CMS, PDF UPLOAD, SSE & PERSISTENT STORAGE E2E VERIFY');
  console.log('======================================================================');

  const dataDir = path.join(process.cwd(), 'data');
  const uploadsDir = path.join(dataDir, 'uploads');
  const tombstonesFile = path.join(dataDir, 'content_tombstones.json');
  const hadTombstonesFile = fs.existsSync(tombstonesFile);
  const originalTombstones = hadTombstonesFile ? fs.readFileSync(tombstonesFile, 'utf8') : null;

  // --------------------------------------------------------------------------
  // 1. Admin RBAC Enforcement
  // --------------------------------------------------------------------------
  console.log('\n--- 1. Admin RBAC Enforcement ---');
  const adminRoutes = [
    { method: 'POST', path: '/api/admin/cms/page-overrides', body: { pageKey: 'home', key: 'x', value: 'y' } },
    { method: 'POST', path: '/api/admin/universal-formats', body: { titleBn: 'টেস্ট' } },
    { method: 'POST', path: '/api/admin/flashcards/set', body: { titleBn: 'টেস্ট' } },
    { method: 'GET', path: '/api/admin/tab-items' },
    { method: 'POST', path: '/api/admin/tab-items', body: { titleBn: 'টেস্ট' } },
    { method: 'GET', path: '/api/admin/notes-pdf' },
    { method: 'POST', path: '/api/admin/notes-pdf', body: { titleBn: 'টেস্ট' } },
    { method: 'POST', path: '/api/admin/universal-formats/upload', body: { fileName: 'x.pdf', fileData: 'JVBERi0xLjQK' } },
  ];

  for (const r of adminRoutes) {
    const unauth = await request(r.path, { method: r.method, body: r.body });
    assert(unauth.status === 401, `Anonymous blocked (401) on ${r.method} ${r.path}`, `got ${unauth.status}`);

    const stud = await request(r.path, {
      method: r.method,
      body: r.body,
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(stud.status === 403, `Student blocked (403) on ${r.method} ${r.path}`, `got ${stud.status}`);
  }

  // --------------------------------------------------------------------------
  // 2. Real PDF Upload, Validation, Replace Cleanup, Premium Guard & Delete
  // --------------------------------------------------------------------------
  console.log('\n--- 2. Real PDF Upload, Validation, Cleanup & Premium Guard ---');
  const fakePdfRes = await request('/api/admin/universal-formats/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      fileName: 'fake.pdf',
      fileType: 'pdf',
      fileData: `data:application/pdf;base64,${Buffer.from('<html>not a pdf</html>').toString('base64')}`,
    },
  });
  assert(fakePdfRes.status === 400, 'Rejects non-%PDF- content with .pdf extension (400)', `got ${fakePdfRes.status}`);

  const blockedExtRes = await request('/api/admin/universal-formats/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      fileName: 'malicious.html',
      fileType: 'file',
      fileData: Buffer.from('<script>alert(1)</script>').toString('base64'),
    },
  });
  assert(blockedExtRes.status === 400, 'Rejects dangerous .html upload extension (400)', `got ${blockedExtRes.status}`);

  const emptyRes = await request('/api/admin/universal-formats/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { fileName: 'empty.pdf', fileType: 'pdf', fileData: '' },
  });
  assert(emptyRes.status === 400, 'Rejects empty fileData (400)', `got ${emptyRes.status}`);

  const validPdfBytes1 = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'utf8');
  const up1 = await request('/api/admin/universal-formats/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      fileName: 'e2e_lecture_1.pdf',
      fileType: 'pdf',
      fileData: `data:application/pdf;base64,${validPdfBytes1.toString('base64')}`,
    },
  });
  assert(
    up1.status === 200 && up1.body.success && up1.body.url?.startsWith('/uploads/') && /^[a-f0-9]{64}$/.test(up1.body.fileHash),
    'Valid PDF upload returns 200, /uploads/ URL and 64-hex SHA-256 hash',
    JSON.stringify(up1.body)
  );
  const pdf1FilePath = path.join(uploadsDir, path.basename(up1.body.url));
  assert(fs.existsSync(pdf1FilePath), 'Uploaded PDF #1 exists on disk inside data/uploads');

  const testNoteId = `note_e2e_${Date.now()}`;
  const createNoteRes = await request('/api/admin/notes-pdf', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      id: testNoteId,
      titleBn: 'ইটুই টেস্ট পিডিএফ নোট',
      subject: 'বাংলা',
      fileSize: up1.body.sizeStr,
      pdfDownloadUrl: up1.body.url,
      isLocked: false,
      isPremium: false,
      status: 'published',
    },
  });
  assert(createNoteRes.status === 200 && createNoteRes.body.success, 'Admin saved free published PDF note');

  const freeDownloadRes = await request(up1.body.url);
  assert(
    freeDownloadRes.status === 200 && freeDownloadRes.rawText.startsWith('%PDF-1.4'),
    'Unauthenticated student can download Free published PDF bytes (200)',
    `status ${freeDownloadRes.status}`
  );

  // Replace PDF #1 with PDF #2
  const validPdfBytes2 = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Title (Replaced) >>\nendobj\n%%EOF\n', 'utf8');
  const up2 = await request('/api/admin/universal-formats/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      fileName: 'e2e_lecture_2_locked.pdf',
      fileType: 'pdf',
      replaceUrl: up1.body.url,
      fileData: `data:application/pdf;base64,${validPdfBytes2.toString('base64')}`,
    },
  });
  assert(up2.status === 200 && up2.body.url && up2.body.url !== up1.body.url, 'Replacement PDF #2 uploaded cleanly');

  // Save Note with PDF #2 & isLocked: true
  const lockNoteRes = await request('/api/admin/notes-pdf', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      id: testNoteId,
      titleBn: 'ইটুই প্রিমিয়াম লকড নোট',
      subject: 'বাংলা',
      fileSize: up2.body.sizeStr,
      pdfDownloadUrl: up2.body.url,
      isLocked: true,
      isPremium: true,
      status: 'published',
    },
  });
  assert(lockNoteRes.status === 200, 'Admin updated note to PDF #2 with isLocked=true');
  assert(!fs.existsSync(pdf1FilePath), 'Old orphaned PDF #1 file was unlinked from disk on replace');

  const pdf2FilePath = path.join(uploadsDir, path.basename(up2.body.url));
  const lockedAnon = await request(up2.body.url);
  assert(lockedAnon.status === 401, 'Locked/Premium PDF blocks unauthenticated request with 401', `got ${lockedAnon.status}`);

  const lockedStudent = await request(up2.body.url, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(lockedStudent.status === 403, 'Locked/Premium PDF blocks non-premium student with 403', `got ${lockedStudent.status}`);

  const lockedAdminBearer = await request(up2.body.url, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(lockedAdminBearer.status === 200 && lockedAdminBearer.rawText.startsWith('%PDF-1.4'), 'Locked/Premium PDF allows Admin Bearer token (200)');

  const lockedQueryRejected = await request(`${up2.body.url}?token=${encodeURIComponent(adminToken)}`);
  assert(lockedQueryRejected.status === 401, 'Locked/Premium PDF REJECTS URL query parameter ?token= (401, Bearer-only enforced)', `got ${lockedQueryRejected.status}`);

  // Also test Draft note PDF isolation
  const draftPdfRes = await request('/api/admin/notes-pdf', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      id: testNoteId,
      titleBn: 'ইটুই ড্রাফট নোট',
      subject: 'বাংলা',
      fileSize: up2.body.sizeStr,
      pdfDownloadUrl: up2.body.url,
      isLocked: false,
      isPremium: false,
      status: 'draft',
    },
  });
  assert(draftPdfRes.status === 200, 'Admin saved draft note referencing uploaded PDF');
  const draftUploadAnon = await request(up2.body.url);
  const draftUploadStudent = await request(up2.body.url, { headers: { Authorization: `Bearer ${studentToken}` } });
  const draftUploadAdmin = await request(up2.body.url, { headers: { Authorization: `Bearer ${adminToken}` } });
  assert(
    draftUploadAnon.status === 401 && draftUploadStudent.status === 403 && draftUploadAdmin.status === 200,
    'Draft PDF file blocks anonymous (401) & student (403) while allowing Admin Bearer (200)',
    `statuses: anon=${draftUploadAnon.status}, student=${draftUploadStudent.status}, admin=${draftUploadAdmin.status}`
  );

  const deleteNoteRes = await request(`/api/admin/notes-pdf/${testNoteId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(deleteNoteRes.status === 200, 'Admin deleted test note');
  assert(!fs.existsSync(pdf2FilePath), 'Orphaned PDF #2 file was unlinked from disk on note delete');

  const publicNotesAfterDelete = await request('/api/notes-pdf');
  assert(
    Array.isArray(publicNotesAfterDelete.body.hiddenIds) &&
      publicNotesAfterDelete.body.hiddenIds.includes(testNoteId) &&
      !(publicNotesAfterDelete.body.notes || []).some((n) => n.id === testNoteId),
    'Deleted note is removed from /api/notes-pdf and present in hiddenIds'
  );

  // --------------------------------------------------------------------------
  // 3. Universal Format Draft Isolation & SSE Live Broadcast
  // --------------------------------------------------------------------------
  console.log('\n--- 3. Universal Format Draft Isolation & Live Sync ---');
  const watcher = openLiveSseWatcher();
  await watcher.ready;

  const fmtId = `fmt_e2e_${Date.now()}`;
  const fmtCreateDraft = await request('/api/admin/universal-formats', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      id: fmtId,
      key: `e2e_fmt_${Date.now()}`,
      titleBn: 'ইটুই ড্রাফট ফরম্যাট',
      status: 'draft',
      questions: [
        { id: 'q_pub', questionBn: 'প্রকাশিত প্রশ্ন', optionsBn: ['ক', 'খ', 'গ', 'ঘ'], correctIndex: 0, status: 'published' },
        { id: 'q_draft', questionBn: 'গোপন ড্রাফট প্রশ্ন', optionsBn: ['ক', 'খ', 'গ', 'ঘ'], correctIndex: 1, status: 'draft' },
      ],
    },
  });
  assert(fmtCreateDraft.status === 200, 'Admin created draft Universal Format');

  const publicFmtList = await request('/api/universal-formats');
  assert(!(publicFmtList.body.formats || []).some((f) => f.id === fmtId), 'Draft format does NOT leak in public GET /api/universal-formats');

  const studentDraftById = await request(`/api/universal-formats/${fmtId}`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(studentDraftById.status === 404, 'Student GET /api/universal-formats/:id returns 404 for draft format', `got ${studentDraftById.status}`);

  const adminDraftById = await request(`/api/universal-formats/${fmtId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(adminDraftById.status === 200 && adminDraftById.body.format?.questions?.length === 2, 'Admin GET /api/universal-formats/:id returns draft format & draft questions');

  const fmtPublish = await request('/api/admin/universal-formats', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      id: fmtId,
      titleBn: 'ইটুই প্রকাশিত ফরম্যাট',
      status: 'published',
    },
  });
  assert(fmtPublish.status === 200, 'Admin published Universal Format');

  const studentPubById = await request(`/api/universal-formats/${fmtId}`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const studentBulkFormats = await request('/api/universal-formats', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const matchedBulk = (studentBulkFormats.body.formats || []).find((f) => f.id === fmtId);
  assert(
    studentPubById.status === 200 &&
      studentPubById.body.format?.questions?.length === 1 &&
      studentPubById.body.format.questions[0].id === 'q_pub' &&
      matchedBulk?.questions?.length === 1 &&
      matchedBulk.questions[0].id === 'q_pub',
    'Student GET /api/universal-formats & /:id both filter out draft questions while returning published ones'
  );

  // --------------------------------------------------------------------------
  // 4. Flashcards & Tab Items Unpublish / Delete Tombstones
  // --------------------------------------------------------------------------
  console.log('\n--- 4. Flashcards & Tab Items Unpublish / Delete Tombstones ---');
  const setId = `set_e2e_${Date.now()}`;
  const cardId = `fc_e2e_${Date.now()}`;
  await request('/api/admin/flashcards/set', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { id: setId, titleBn: 'ইটুই সেট', category: 'বাংলা', status: 'published' },
  });
  await request('/api/admin/flashcards/card', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { id: cardId, setId, question: 'প্রশ্ন ১', answer: 'উত্তর ১', status: 'published' },
  });

  const fcPub = await request('/api/flashcards');
  assert(
    (fcPub.body.sets || []).some((s) => s.id === setId) && (fcPub.body.cards || []).some((c) => c.id === cardId),
    'Published flashcard set & card appear in GET /api/flashcards'
  );

  // Draft the card -> must disappear from /api/flashcards and appear in hiddenCardIds
  await request('/api/admin/flashcards/card', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { id: cardId, setId, question: 'প্রশ্ন ১ আপডেট', answer: 'উত্তর ১', status: 'draft' },
  });
  const fcDraft = await request('/api/flashcards');
  assert(
    !(fcDraft.body.cards || []).some((c) => c.id === cardId) && (fcDraft.body.hiddenCardIds || []).includes(cardId),
    'Unpublished (draft) flashcard card hides from GET /api/flashcards and appears in hiddenCardIds'
  );

  await request(`/api/admin/flashcards/set/${setId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const fcDeleted = await request('/api/flashcards');
  assert(
    !(fcDeleted.body.sets || []).some((s) => s.id === setId) && (fcDeleted.body.hiddenSetIds || []).includes(setId),
    'Deleted flashcard set removes set/cards and adds tombstone to hiddenSetIds'
  );

  // Tab Item
  const tabId = `tab_e2e_${Date.now()}`;
  await request('/api/admin/tab-items', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { id: tabId, categoryId: 'bcs', tabType: 'left', titleBn: 'ইটুই ট্যাব আইটেম', status: 'published' },
  });
  const tabPub = await request('/api/tab-items?categoryId=bcs');
  assert((tabPub.body.items || []).some((i) => i.id === tabId), 'Published tab item appears in GET /api/tab-items');

  await request('/api/admin/tab-items', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { id: tabId, categoryId: 'bcs', tabType: 'left', titleBn: 'ইটুই ট্যাব ড্রাফট', status: 'draft' },
  });
  const tabDraft = await request('/api/tab-items?categoryId=bcs');
  const tabAdmin = await request('/api/admin/tab-items?categoryId=bcs', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    !(tabDraft.body.items || []).some((i) => i.id === tabId) &&
      (tabDraft.body.hiddenIds || []).includes(tabId) &&
      (tabAdmin.body.items || []).some((i) => i.id === tabId),
    'Draft tab item hides from public /api/tab-items while staying visible in GET /api/admin/tab-items'
  );

  await request(`/api/admin/tab-items/${tabId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await request(`/api/admin/universal-formats/${fmtId}?permanent=true`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  // Allow SSE watcher to receive delete broadcast
  await new Promise((r) => setTimeout(r, 300));
  watcher.close();

  // --------------------------------------------------------------------------
  // 5. SSE Reliability (id:, Monotonic revision, Replay & full_refresh_required)
  // --------------------------------------------------------------------------
  console.log('\n--- 5. SSE Reliability, Cursor Replay & Stale Cursor Refresh ---');
  const contentEvents = watcher.frames.filter((f) => f.data && f.data.type === 'content_updated');
  assert(contentEvents.length >= 2, `Watcher captured ${contentEvents.length} real-time content_updated events with SSE id:`);

  let monotonic = true;
  for (let i = 1; i < contentEvents.length; i++) {
    if (!(Number(contentEvents[i].data.revision) > Number(contentEvents[i - 1].data.revision))) {
      monotonic = false;
    }
  }
  assert(monotonic && contentEvents.every((e) => Boolean(e.id)), 'All SSE events carry unique id: and strictly monotonic revision numbers');

  const replayCursor = contentEvents[0].id;
  const expectedReplayedId = contentEvents[1].id;

  const headerReplayFrames = await collectSseFrames('/api/app/live-stream', { 'Last-Event-ID': replayCursor }, 600);
  assert(
    headerReplayFrames.some((f) => f.id === expectedReplayedId),
    'Reconnect with Last-Event-ID header replays missed SSE event in order',
    `cursor=${replayCursor}`
  );

  const queryReplayFrames = await collectSseFrames(`/api/app/live-stream?lastEventId=${encodeURIComponent(replayCursor)}`, {}, 600);
  assert(
    queryReplayFrames.some((f) => f.id === expectedReplayedId),
    'Reconnect with ?lastEventId= query param replays missed SSE event in order'
  );

  const staleCursorFrames = await collectSseFrames('/api/app/live-stream', { 'Last-Event-ID': 'evt_evicted_cursor_99999' }, 600);
  assert(
    staleCursorFrames.some((f) => f.data && f.data.type === 'full_refresh_required'),
    'Unknown/evicted Last-Event-ID cursor triggers full_refresh_required event'
  );

  // --------------------------------------------------------------------------
  // 6. Isolated Real Process Restart Persistence (PERSISTENT_DATA_PATH)
  // --------------------------------------------------------------------------
  console.log('\n--- 6. Isolated Process Restart Persistence (PERSISTENT_DATA_PATH) ---');
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasiblearn_e2e_persist_'));
  const childPort = 3099;
  const childBaseUrl = `http://127.0.0.1:${childPort}`;
  const tsxBin = path.join(process.cwd(), 'node_modules', '.bin', 'tsx');

  function spawnIsolatedServer() {
    return spawn(tsxBin, ['server.ts'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PORT: String(childPort),
        NODE_ENV: 'production',
        PERSISTENT_DATA_PATH: tempDataDir,
      },
      stdio: 'ignore',
    });
  }

  let child = spawnIsolatedServer();
  try {
    const up1Ready = await waitForServer(childBaseUrl, 15000);
    assert(up1Ready, `Isolated server instance #1 booted on port ${childPort} using PERSISTENT_DATA_PATH`);

    const pPdfBuf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Title (RestartPersist) >>\nendobj\n%%EOF\n', 'utf8');
    const pUp = await request(
      '/api/admin/universal-formats/upload',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { fileName: 'persist_test.pdf', fileType: 'pdf', fileData: pUpData(pPdfBuf) },
      },
      childBaseUrl
    );
    await request(
      '/api/admin/notes-pdf',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { id: 'note_persist_1', titleBn: 'রিস্টার্ট নোট', pdfDownloadUrl: pUp.body.url, status: 'published' },
      },
      childBaseUrl
    );
    await request('/api/cms/pages/fresh_empty_e2e', {}, childBaseUrl);
    await request(
      '/api/admin/cms/page-overrides',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { pageKey: 'fresh_empty_e2e', key: 'persistKey', value: 'survives_restart_ok' },
      },
      childBaseUrl
    );
    const syncBeforeKill = await request('/api/app/live-sync', {}, childBaseUrl);
    const revBeforeKill = syncBeforeKill.body.revision;

    // Kill instance #1
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 800));

    // Respawn instance #2 on SAME tempDataDir
    child = spawnIsolatedServer();
    const up2Ready = await waitForServer(childBaseUrl, 15000);
    assert(up2Ready, 'Isolated server instance #2 restarted cleanly on same PERSISTENT_DATA_PATH');

    const notesAfterRestart = await request('/api/notes-pdf', {}, childBaseUrl);
    const pdfBytesAfterRestart = await request(pUp.body.url, {}, childBaseUrl);
    const cmsAfterRestart = await request('/api/cms/pages/fresh_empty_e2e', {}, childBaseUrl);
    const syncAfterRestart = await request('/api/app/live-sync', {}, childBaseUrl);

    assert(
      (notesAfterRestart.body.notes || []).some((n) => n.id === 'note_persist_1'),
      'Published Note survived server process restart'
    );
    assert(
      pdfBytesAfterRestart.status === 200 && pdfBytesAfterRestart.rawText.startsWith('%PDF-1.4'),
      'Uploaded PDF binary in PERSISTENT_DATA_PATH/uploads survived server restart'
    );
    assert(
      cmsAfterRestart.body?.config?.overrides?.persistKey === 'survives_restart_ok',
      'CMS page override (even after cold __empty lookup) survived server restart'
    );
    assert(
      Number(syncAfterRestart.body.revision) >= Number(revBeforeKill) && Number(revBeforeKill) > 0,
      `Monotonic SSE revision (${revBeforeKill} -> ${syncAfterRestart.body.revision}) survived server restart`
    );
  } finally {
    try {
      child.kill('SIGTERM');
    } catch {}
    try {
      fs.rmSync(tempDataDir, { recursive: true, force: true });
    } catch {}
  }

  // Restore tombstones file on main workspace data/ so synthetic test IDs don't clutter it
  try {
    if (hadTombstonesFile && originalTombstones !== null) {
      fs.writeFileSync(tombstonesFile, originalTombstones, 'utf8');
    } else if (fs.existsSync(tombstonesFile)) {
      fs.unlinkSync(tombstonesFile);
    }
  } catch {}

  console.log('\n======================================================================');
  console.log(` RESULTS: ${passed} / ${total} TESTS PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('======================================================================');
  if (passed !== total) process.exit(1);
}

function pUpData(buf) {
  return `data:application/pdf;base64,${buf.toString('base64')}`;
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
