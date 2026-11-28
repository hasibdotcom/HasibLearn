/**
 * HasibLearn — Automatic Live App Update & OTA Sync Verification Suite
 * Tests:
 * 1. Admin Notice Publish over the air
 * 2. Multi-device live sync reception (no APK download needed)
 * 3. Real-time Server-Sent Events (SSE) live update broadcast
 * 4. Cold-start / Reopen data recovery
 * 5. CMS over-the-air update broadcast
 * 6. App Native Version Management (Optional vs Force Update)
 * 7. Non-admin authorization block (Security)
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
const studentToken = generateTestToken('usr_student_live_sync_test', 'student@hasiblearn.com', 'student', 'HL-TEST-001');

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

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const postData = options.body ? JSON.stringify(options.body) : null;

    const reqOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    };

    if (postData) {
      reqOptions.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let body = data;
        try {
          body = JSON.parse(data);
        } catch {}
        resolve({ status: res.statusCode, headers: res.headers, body });
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('=============================================================');
  console.log(' HASIBLEARN - AUTOMATIC LIVE APP UPDATE & OTA SYNC SUITE');
  console.log('=============================================================');

  // --- 1. Cold Live Sync Baseline Check ---
  console.log('\n--- Pillar 1: Initial Live Sync & Cold App State ---');
  const initialSyncRes = await request('/api/app/live-sync');
  assert(
    initialSyncRes.status === 200 && initialSyncRes.body.success === true,
    'GET /api/app/live-sync returns 200 OK without requiring authentication',
    JSON.stringify(initialSyncRes.body)
  );

  assert(
    Boolean(initialSyncRes.body.contentVersion && initialSyncRes.body.versionConfig),
    'Live Sync returns valid contentVersion hash and native app version configuration',
    `contentVersion: ${initialSyncRes.body.contentVersion}`
  );

  // --- 2. Admin Security: Non-Admin Cannot Publish Live Notices ---
  console.log('\n--- Pillar 2: Security & Authorization Enforcement ---');
  const unauthorizedNoticeRes = await request('/api/admin/app/publish-notice', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      titleBn: 'অননুমোদিত নোটিশ',
      messageBn: 'সাধারণ শিক্ষার্থী লাইভ নোটিশ দিতে পারবে না',
    },
  });
  assert(
    unauthorizedNoticeRes.status === 403,
    'Regular student cannot publish live notices (blocked with 403 Forbidden)'
  );

  const unauthorizedVersionRes = await request('/api/admin/app/version-config', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      forceUpdate: true,
    },
  });
  assert(
    unauthorizedVersionRes.status === 403,
    'Regular student cannot alter app version policy (blocked with 403 Forbidden)'
  );

  // --- 3. Real-Time Multi-Client Live Update Broadcast (SSE Stream) ---
  console.log('\n--- Pillar 3: Real-Time SSE Stream Handshake & Broadcast ---');
  let receivedSseEvent = null;
  const sseReq = http.request(new URL('/api/app/live-stream', BASE_URL), {
    method: 'GET',
    headers: { Accept: 'text/event-stream' },
  });

  const ssePromise = new Promise((resolve) => {
    sseReq.on('response', (res) => {
      res.on('data', (chunk) => {
        const text = chunk.toString();
        if (text.includes('notice_published')) {
          receivedSseEvent = text;
          resolve(true);
        }
      });
    });
  });
  sseReq.end();

  // Small delay to allow SSE client registration
  await new Promise((r) => setTimeout(r, 200));

  // --- 4. Admin Publishes Live Notice Over-The-Air ---
  console.log('\n--- Pillar 4: Admin Live Notice Publish & Distribution ---');
  const testNoticeTitle = `এইচএসসি বিশেষ রিভিশন ক্লাস ${Date.now()}`;
  const publishNoticeRes = await request('/api/admin/app/publish-notice', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      titleBn: testNoticeTitle,
      messageBn: 'উচ্চতর গণিত ও পদার্থবিজ্ঞানের সকল নতুন লেকচার শিট ও লাইভ ক্লাস যুক্ত করা হয়েছে।',
      priority: 'urgent',
      targetGroup: 'all',
      actionUrl: 'screen:classes',
    },
  });

  assert(
    publishNoticeRes.status === 200 && publishNoticeRes.body.success === true,
    'Admin successfully published live notice over the air',
    JSON.stringify(publishNoticeRes.body)
  );

  const publishedNoticeId = publishNoticeRes.body?.notice?.id;
  assert(
    Boolean(publishedNoticeId && publishNoticeRes.body.notice.priority === 'urgent'),
    'Published notice has unique ID and correct urgent priority',
    `Notice ID: ${publishedNoticeId}`
  );

  // Verify SSE event was pushed over the live stream
  const ssePushed = await Promise.race([
    ssePromise,
    new Promise((resolve) => setTimeout(() => resolve(false), 2000)),
  ]);
  assert(
    ssePushed === true && receivedSseEvent.includes(testNoticeTitle),
    'Active open client received real-time live notice push over SSE stream without reloading',
    `SSE Event captured: ${Boolean(receivedSseEvent)}`
  );
  sseReq.destroy();

  // --- 5. Another Device Re-Opens App (Cold Start Sync) ---
  console.log('\n--- Pillar 5: Device Re-Open / Cold Start Sync (No APK Needed) ---');
  const secondDeviceSyncRes = await request('/api/app/live-sync');
  const foundNotice = (secondDeviceSyncRes.body.notices || []).find((n) => n.id === publishedNoticeId);
  assert(
    Boolean(foundNotice && foundNotice.titleBn === testNoticeTitle),
    'Second device opening app immediately receives the updated notice via live sync without APK update'
  );

  // --- 6. CMS Over-The-Air Update Broadcast ---
  console.log('\n--- Pillar 6: CMS Real-Time Update Broadcast ---');
  const cmsUpdateRes = await request('/api/admin/cms/page-overrides', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      pageKey: 'home',
      key: 'bannerAnnouncementBn',
      value: `নতুন লাইভ আপডেট সক্রিয় ${Date.now()}`,
    },
  });
  assert(
    cmsUpdateRes.status === 200 && cmsUpdateRes.body.success === true,
    'Admin CMS override saved and broadcast triggered over the air'
  );

  // --- 7. Native App Version Management (Force vs Optional) ---
  console.log('\n--- Pillar 7: Native App Version Management ---');
  const versionConfigRes = await request('/api/admin/app/version-config', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      latestNativeVersion: '1.3.0',
      minRequiredVersion: '1.0.0',
      forceUpdate: false,
      releaseNotesBn: 'নতুন নেটিভ সিকিউরিটি আপডেট উপলব্ধ। লাইভ কন্টেন্ট স্বয়ংক্রিয়ভাবে সক্রিয় রয়েছে।',
    },
  });

  assert(
    versionConfigRes.status === 200 && versionConfigRes.body.config?.latestNativeVersion === '1.3.0',
    'Admin updated native version to 1.3.0 with optional update policy'
  );

  // Verify sync reflects new version config
  const syncWithNewVersion = await request('/api/app/live-sync');
  assert(
    syncWithNewVersion.body.versionConfig?.latestNativeVersion === '1.3.0' &&
      syncWithNewVersion.body.versionConfig?.contentSyncActive === true,
    'Live Sync serves latest version config while confirming contentSyncActive = true'
  );

  // --- 8. Clean up Notice Deactivation ---
  console.log('\n--- Pillar 8: Notice Deactivation & Deletion ---');
  const deleteNoticeRes = await request(`/api/admin/app/notices/${publishedNoticeId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${superAdminToken}` },
  });
  assert(
    deleteNoticeRes.status === 200 && deleteNoticeRes.body.success === true,
    'Admin successfully deactivated live notice'
  );

  const postDeleteSyncRes = await request('/api/app/live-sync');
  const noticeStillPresent = (postDeleteSyncRes.body.notices || []).some((n) => n.id === publishedNoticeId);
  assert(
    !noticeStillPresent,
    'Deactivated notice is cleanly removed from live active sync feed across all devices'
  );

  // Restore native version to 1.2.0
  await request('/api/admin/app/version-config', {
    method: 'POST',
    headers: { Authorization: `Bearer ${superAdminToken}` },
    body: {
      latestNativeVersion: '1.2.0',
      minRequiredVersion: '1.0.0',
      forceUpdate: false,
    },
  });

  console.log('=============================================================');
  console.log(` RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('=============================================================');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
