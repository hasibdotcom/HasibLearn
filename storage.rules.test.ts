import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';

const PROJECT_ID = 'hasib-learn';
const SUPER_ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
const SUPER_ADMIN_EMAIL = 'hasibdotcom2025@gmail.com';

interface TestOutcome {
  id: number;
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestOutcome[] = [];
let testCounter = 0;

async function runCase(name: string, fn: () => Promise<void>) {
  testCounter += 1;
  const id = testCounter;
  try {
    await fn();
    results.push({ id, name, passed: true });
    console.log(`  ✅ [${id}] ${name}`);
  } catch (err: any) {
    results.push({ id, name, passed: false, error: err?.message || String(err) });
    console.error(`  ❌ [${id}] ${name} -> ${err?.message || err}`);
  }
}

function smallPngBytes() {
  return Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function smallPdfBytes() {
  return Buffer.from('%PDF-1.4\n%HasibLearn Test PDF\n%%EOF\n', 'utf8');
}

async function main() {
  const storageRules = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: {
      rules: storageRules,
    },
  });

  try {
    await testEnv.clearStorage();

    // Seed initial Storage objects with rules disabled
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const storage = ctx.storage();
      await storage.ref('users/student_1/avatar/photo.png').put(smallPngBytes(), {
        contentType: 'image/png',
      }).then((t) => t);
      await storage.ref('users/student_1/private/receipt.pdf').put(smallPdfBytes(), {
        contentType: 'application/pdf',
      }).then((t) => t);
      await storage.ref('admin/audit-export.json').put(Buffer.from('{"ok":true}'), {
        contentType: 'application/json',
      }).then((t) => t);
      await storage.ref('exams/exam_1/public/diagram.png').put(smallPngBytes(), {
        contentType: 'image/png',
        customMetadata: { createdBy: 'teacher_1' },
      }).then((t) => t);
      await storage.ref('exams/exam_1/private/answer-key.pdf').put(smallPdfBytes(), {
        contentType: 'application/pdf',
        customMetadata: { createdBy: 'teacher_1' },
      }).then((t) => t);
    });

    const unauth = testEnv.unauthenticatedContext();
    const student1 = testEnv.authenticatedContext('student_1', {
      email: 'student1@hasiblearn.com',
      role: 'student',
    });
    const student2 = testEnv.authenticatedContext('student_2', {
      email: 'student2@hasiblearn.com',
      role: 'student',
    });
    const teacher1 = testEnv.authenticatedContext('teacher_1', {
      email: 'teacher1@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'active',
    });
    const teacher2 = testEnv.authenticatedContext('teacher_2', {
      email: 'teacher2@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'active',
    });
    const teacherSuspended = testEnv.authenticatedContext('teacher_suspended', {
      email: 'suspended@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'suspended',
    });
    const admin1 = testEnv.authenticatedContext('admin_1', {
      email: 'admin1@hasiblearn.com',
      role: 'admin',
      admin: true,
    });
    const superAdmin = testEnv.authenticatedContext(SUPER_ADMIN_UID, {
      email: SUPER_ADMIN_EMAIL,
      email_verified: true,
      role: 'admin',
      admin: true,
    });

    console.log('\n🗄️ Running HasibLearn Firebase Storage Security Rules Test Suite...\n');

    await runCase('1. Unauthenticated read/write blocked on private & exam paths (public avatar read allowed)', async () => {
      await assertSucceeds(unauth.storage().ref('users/student_1/avatar/photo.png').getDownloadURL());
      await assertFails(unauth.storage().ref('users/student_1/private/receipt.pdf').getDownloadURL());
      await assertFails(unauth.storage().ref('admin/audit-export.json').getDownloadURL());
      await assertFails(unauth.storage().ref('exams/exam_1/private/answer-key.pdf').getDownloadURL());
      await assertFails(
        unauth.storage().ref('users/student_1/avatar/hack.png').put(smallPngBytes(), { contentType: 'image/png' }).then((t) => t)
      );
    });

    await runCase('2. Student avatar & private file upload: valid succeeds, bad MIME / >5MB / cross-user fails', async () => {
      await assertSucceeds(
        student1.storage().ref('users/student_1/avatar/new.png').put(smallPngBytes(), { contentType: 'image/png' }).then((t) => t)
      );
      await assertFails(
        student1.storage().ref('users/student_1/avatar/malware.exe').put(Buffer.from('MZ'), { contentType: 'application/x-msdownload' }).then((t) => t)
      );
      const oversized6MB = new Uint8Array(6 * 1024 * 1024);
      await assertFails(
        student1.storage().ref('users/student_1/avatar/huge.png').put(oversized6MB, { contentType: 'image/png' }).then((t) => t)
      );
      await assertFails(
        student2.storage().ref('users/student_1/avatar/hack.png').put(smallPngBytes(), { contentType: 'image/png' }).then((t) => t)
      );
      await assertFails(
        student2.storage().ref('users/student_1/private/receipt.pdf').getDownloadURL()
      );
    });

    await runCase('3. Active Teacher can upload own teacher credential & own exam public/private files', async () => {
      await assertSucceeds(
        teacher1.storage().ref('teachers/teacher_1/cv.pdf').put(smallPdfBytes(), { contentType: 'application/pdf' }).then((t) => t)
      );
      await assertSucceeds(
        teacher1.storage().ref('exams/exam_1/public/q2.png').put(smallPngBytes(), {
          contentType: 'image/png',
          customMetadata: { createdBy: 'teacher_1' },
        }).then((t) => t)
      );
      await assertSucceeds(
        teacher1.storage().ref('exams/exam_1/private/answer-key.pdf').getDownloadURL()
      );
    });

    await runCase('4. Storage ownership isolation: another Teacher & Student blocked from others’ teacher/exam files', async () => {
      await assertFails(
        teacher2.storage().ref('teachers/teacher_1/hack.pdf').put(smallPdfBytes(), { contentType: 'application/pdf' }).then((t) => t)
      );
      await assertFails(
        teacher2.storage().ref('exams/exam_1/public/diagram.png').delete()
      );
      await assertFails(
        teacher2.storage().ref('exams/exam_1/private/answer-key.pdf').getDownloadURL()
      );
      await assertFails(
        student1.storage().ref('exams/exam_1/private/answer-key.pdf').getDownloadURL()
      );
      await assertFails(
        student1.storage().ref('exams/exam_1/public/hack.png').put(smallPngBytes(), {
          contentType: 'image/png',
          customMetadata: { createdBy: 'student_1' },
        }).then((t) => t)
      );
    });

    await runCase('5. Suspended Teacher Storage uploads blocked', async () => {
      await assertFails(
        teacherSuspended.storage().ref('teachers/teacher_suspended/cv.pdf').put(smallPdfBytes(), {
          contentType: 'application/pdf',
        }).then((t) => t)
      );
      await assertFails(
        teacherSuspended.storage().ref('exams/exam_susp/public/q.png').put(smallPngBytes(), {
          contentType: 'image/png',
          customMetadata: { createdBy: 'teacher_suspended' },
        }).then((t) => t)
      );
    });

    await runCase('6. Admin-only paths accessible ONLY by Admin / Super Admin & catch-all denies unknown paths', async () => {
      await assertFails(student1.storage().ref('admin/audit-export.json').getDownloadURL());
      await assertFails(teacher1.storage().ref('admin/audit-export.json').getDownloadURL());
      await assertFails(
        student1.storage().ref('admin/fake.json').put(Buffer.from('{}'), { contentType: 'application/json' }).then((t) => t)
      );
      await assertSucceeds(admin1.storage().ref('admin/audit-export.json').getDownloadURL());
      await assertSucceeds(
        superAdmin.storage().ref('admin/new-export.json').put(Buffer.from('{"admin":true}'), {
          contentType: 'application/json',
        }).then((t) => t)
      );
      await assertFails(
        superAdmin.storage().ref('uploads/blocked.pdf').put(smallPdfBytes(), { contentType: 'application/pdf' }).then((t) => t)
      );
      await assertFails(
        superAdmin.storage().ref('arbitrary/random.txt').put(Buffer.from('x'), { contentType: 'text/plain' }).then((t) => t)
      );
    });
  } finally {
    await testEnv.cleanup();
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`\n📊 Storage Security Rules Summary: ${passedCount}/${results.length} Passed, ${failedCount} Failed.\n`);

  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal storage test runner error:', err);
  process.exit(1);
});
