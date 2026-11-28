import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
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

async function seedBaseData(testEnv: RulesTestEnvironment) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // Super Admin doc
    await db.doc(`users/${SUPER_ADMIN_UID}`).set({
      uid: SUPER_ADMIN_UID,
      id: SUPER_ADMIN_UID,
      name: 'Hasib Super Admin',
      email: SUPER_ADMIN_EMAIL,
      role: 'admin',
      isPremium: true,
      rollNumber: '000001',
      status: 'active',
    });

    // General Admin docs
    await db.doc('users/admin_1').set({
      uid: 'admin_1',
      id: 'admin_1',
      name: 'General Admin 1',
      email: 'admin1@hasiblearn.com',
      role: 'admin',
      isPremium: true,
      rollNumber: '000002',
      status: 'active',
    });
    await db.doc('users/admin_2').set({
      uid: 'admin_2',
      id: 'admin_2',
      name: 'General Admin 2',
      email: 'admin2@hasiblearn.com',
      role: 'admin',
      isPremium: true,
      rollNumber: '000003',
      status: 'active',
    });

    // Students
    await db.doc('users/student_1').set({
      uid: 'student_1',
      id: 'student_1',
      name: 'Student One',
      email: 'student1@hasiblearn.com',
      role: 'student',
      isPremium: false,
      rollNumber: '100001',
      status: 'active',
      points: 50,
    });
    await db.doc('users/student_2').set({
      uid: 'student_2',
      id: 'student_2',
      name: 'Student Two',
      email: 'student2@hasiblearn.com',
      role: 'student',
      isPremium: false,
      rollNumber: '100002',
      status: 'active',
      points: 20,
    });

    // Active Teachers (without & with direct publish)
    await db.doc('users/teacher_1').set({
      uid: 'teacher_1',
      id: 'teacher_1',
      name: 'Teacher One',
      email: 'teacher1@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: false,
      isPremium: false,
      rollNumber: '200001',
      status: 'active',
    });
    await db.doc('users/teacher_2').set({
      uid: 'teacher_2',
      id: 'teacher_2',
      name: 'Teacher Two',
      email: 'teacher2@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: false,
      isPremium: false,
      rollNumber: '200002',
      status: 'active',
    });
    await db.doc('users/teacher_direct').set({
      uid: 'teacher_direct',
      id: 'teacher_direct',
      name: 'Direct Publisher Teacher',
      email: 'teacher_direct@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: true,
      isPremium: false,
      rollNumber: '200003',
      status: 'active',
    });

    // Suspended & Revoked Teachers
    await db.doc('users/teacher_suspended').set({
      uid: 'teacher_suspended',
      id: 'teacher_suspended',
      name: 'Suspended Teacher',
      email: 'suspended@hasiblearn.com',
      role: 'teacher',
      teacherStatus: 'suspended',
      canDirectPublish: true,
      isPremium: false,
      rollNumber: '200004',
      status: 'active',
    });
    await db.doc('users/teacher_revoked').set({
      uid: 'teacher_revoked',
      id: 'teacher_revoked',
      name: 'Revoked Teacher',
      email: 'revoked@hasiblearn.com',
      role: 'student',
      teacherStatus: 'revoked',
      canDirectPublish: false,
      isPremium: false,
      rollNumber: '200005',
      status: 'active',
    });

    // Exams
    await db.doc('exams/exam_published_1').set({
      id: 'exam_published_1',
      titleBn: '৪৬তম বিসিএস স্পেশাল মডেল টেস্ট',
      status: 'published',
      approvalStatus: 'approved',
      createdBy: 'teacher_1',
      creatorRole: 'teacher',
      directPublishAllowed: false,
      isDeleted: false,
    });
    await db.doc('exams/exam_teacher_1_draft').set({
      id: 'exam_teacher_1_draft',
      titleBn: 'শিক্ষক ১ ড্রাফট পরীক্ষা',
      status: 'draft',
      approvalStatus: 'pending_approval',
      createdBy: 'teacher_1',
      creatorRole: 'teacher',
      directPublishAllowed: false,
      isDeleted: false,
    });
    await db.doc('exams/exam_teacher_1_rejected').set({
      id: 'exam_teacher_1_rejected',
      titleBn: 'প্রত্যাখ্যাত পরীক্ষা',
      status: 'draft',
      approvalStatus: 'rejected',
      adminReviewNote: 'প্রশ্নের মান উন্নত করুন',
      approvedBy: 'admin_1',
      approvedAt: '2026-11-22T00:00:00Z',
      createdBy: 'teacher_1',
      creatorRole: 'teacher',
      directPublishAllowed: false,
      isDeleted: false,
    });
    await db.doc('exams/exam_teacher_2').set({
      id: 'exam_teacher_2',
      titleBn: 'শিক্ষক ২ এর নিজস্ব পরীক্ষা',
      status: 'draft',
      approvalStatus: 'pending_approval',
      createdBy: 'teacher_2',
      creatorRole: 'teacher',
      directPublishAllowed: false,
      isDeleted: false,
    });
    await db.doc('exams/exam_teacher_2_deletable').set({
      id: 'exam_teacher_2_deletable',
      titleBn: 'শিক্ষক ২ ডিলিটযোগ্য পরীক্ষা',
      status: 'draft',
      approvalStatus: 'pending_approval',
      createdBy: 'teacher_2',
      creatorRole: 'teacher',
      directPublishAllowed: false,
      isDeleted: false,
    });

    // Questions
    await db.doc('questions/q_teacher_1').set({
      id: 'q_teacher_1',
      questionText: 'বাংলাদেশের রাজধানীর নাম কী?',
      createdBy: 'teacher_1',
      status: 'pending_review',
    });

    // Teacher Applications
    await db.doc('teacherApplications/app_pending_1').set({
      id: 'app_pending_1',
      userId: 'student_2',
      name: 'Student Two',
      email: 'student2@hasiblearn.com',
      status: 'pending',
      appliedAt: '2026-11-22T00:00:00Z',
    });

    // Exam Results
    await db.doc('examResults/res_student_1').set({
      id: 'res_student_1',
      userId: 'student_1',
      examId: 'exam_published_1',
      score: 85,
      totalMarks: 100,
    });
    await db.doc('examResults/res_student_2').set({
      id: 'res_student_2',
      userId: 'student_2',
      examId: 'exam_teacher_2',
      score: 90,
      totalMarks: 100,
    });

    // Admin Logs & System Events
    await db.doc('adminLogs/log_1').set({
      id: 'log_1',
      action: 'APPROVE_TEACHER',
      actorUid: SUPER_ADMIN_UID,
      timestamp: '2026-11-22T00:00:00Z',
    });
    await db.doc('adminActivityLogs/act_1').set({
      id: 'act_1',
      action: 'PUBLISH_EXAM',
      actorUid: 'admin_1',
      timestamp: '2026-11-22T00:00:00Z',
    });
    await db.doc('systemEvents/evt_1').set({
      id: 'evt_1',
      type: 'HEALTH_CHECK',
      timestamp: '2026-11-22T00:00:00Z',
    });
    await db.doc('appSettings/public_config').set({
      maintenance: false,
      isPublic: true,
    });
  });
}

async function main() {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
    },
  });

  try {
    await testEnv.clearFirestore();
    await seedBaseData(testEnv);

    const unauth = testEnv.unauthenticatedContext();
    const student1 = testEnv.authenticatedContext('student_1', {
      email: 'student1@hasiblearn.com',
      email_verified: true,
      role: 'student',
    });
    const studentNew = testEnv.authenticatedContext('student_new', {
      email: 'new@hasiblearn.com',
      email_verified: true,
      role: 'student',
    });
    const teacher1 = testEnv.authenticatedContext('teacher_1', {
      email: 'teacher1@hasiblearn.com',
      email_verified: true,
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: false,
    });
    const teacher2 = testEnv.authenticatedContext('teacher_2', {
      email: 'teacher2@hasiblearn.com',
      email_verified: true,
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: false,
    });
    const teacherDirect = testEnv.authenticatedContext('teacher_direct', {
      email: 'teacher_direct@hasiblearn.com',
      email_verified: true,
      role: 'teacher',
      teacherStatus: 'active',
      canDirectPublish: true,
    });
    const teacherSuspended = testEnv.authenticatedContext('teacher_suspended', {
      email: 'suspended@hasiblearn.com',
      email_verified: true,
      role: 'teacher',
      // Stale token claim intentionally says active; Firestore doc has teacherStatus: 'suspended'
      teacherStatus: 'active',
      canDirectPublish: true,
    });
    const teacherRevoked = testEnv.authenticatedContext('teacher_revoked', {
      email: 'revoked@hasiblearn.com',
      email_verified: true,
      // Stale token claim intentionally says teacher; Firestore doc has role: 'student', teacherStatus: 'revoked'
      role: 'teacher',
      teacherStatus: 'active',
    });
    const admin1 = testEnv.authenticatedContext('admin_1', {
      email: 'admin1@hasiblearn.com',
      email_verified: true,
      role: 'admin',
      admin: true,
    });
    const superAdmin = testEnv.authenticatedContext(SUPER_ADMIN_UID, {
      email: SUPER_ADMIN_EMAIL,
      email_verified: true,
      role: 'admin',
      admin: true,
    });

    console.log('\n🔒 Running HasibLearn Firestore Security Rules Test Suite...\n');

    // 1. Unauthenticated read/write blocked
    await runCase('1. Unauthenticated read/write blocked on private collections & allowed on published exams', async () => {
      await assertFails(unauth.firestore().doc('users/student_1').get());
      await assertFails(unauth.firestore().doc('teacherApplications/app_pending_1').get());
      await assertFails(unauth.firestore().doc('adminLogs/log_1').get());
      await assertFails(unauth.firestore().doc('exams/exam_teacher_1_draft').get());
      await assertFails(unauth.firestore().doc('examResults/res_student_1').get());
      await assertFails(unauth.firestore().doc('users/unauth_u').set({ uid: 'unauth_u', role: 'student', isPremium: false }));
      await assertFails(unauth.firestore().doc('exams/unauth_e').set({ titleBn: 'Hacked' }));
      await assertSucceeds(unauth.firestore().doc('exams/exam_published_1').get());
    });

    // 2. Student allowed read
    await runCase('2. Student allowed read on published+approved exam, own profile, and own result (blocked on other student PII)', async () => {
      await assertSucceeds(student1.firestore().doc('exams/exam_published_1').get());
      await assertSucceeds(student1.firestore().doc('users/student_1').get());
      await assertSucceeds(student1.firestore().doc('examResults/res_student_1').get());
      await assertFails(student1.firestore().doc('users/student_2').get());
      await assertFails(student1.firestore().doc('examResults/res_student_2').get());
    });

    // 3. Student unauthorized create
    await runCase('3. Student unauthorized create blocked on exams, questions, adminLogs, and privileged user creation', async () => {
      await assertFails(student1.firestore().doc('exams/stu_exam').set({
        id: 'stu_exam', titleBn: 'Student Hacked Exam', createdBy: 'student_1', creatorRole: 'student', status: 'published',
      }));
      await assertFails(student1.firestore().doc('questions/stu_q').set({
        id: 'stu_q', questionText: 'Q?', createdBy: 'student_1',
      }));
      await assertFails(student1.firestore().doc('adminLogs/stu_log').set({ action: 'FAKE' }));
      await assertFails(studentNew.firestore().doc('users/student_new').set({
        uid: 'student_new', id: 'student_new', role: 'admin', isPremium: false,
      }));
      await assertFails(studentNew.firestore().doc('users/student_new').set({
        uid: 'student_new', id: 'student_new', role: 'student', isPremium: false, rollNumber: '999999',
      }));
      await assertSucceeds(studentNew.firestore().doc('users/student_new').set({
        uid: 'student_new', id: 'student_new', name: 'Legit New Student', role: 'student', isPremium: false,
      }));
    });

    // 4. Student unauthorized update
    await runCase('4. Student unauthorized update blocked on other users, rollNumber, points, isPremium (safe profile update allowed)', async () => {
      await assertFails(student1.firestore().doc('users/student_2').update({ name: 'Hijacked' }));
      await assertFails(student1.firestore().doc('users/student_1').update({ rollNumber: '999999' }));
      await assertFails(student1.firestore().doc('users/student_1').update({ points: 9999 }));
      await assertFails(student1.firestore().doc('users/student_1').update({ isPremium: true }));
      await assertSucceeds(student1.firestore().doc('users/student_1').update({
        name: 'Student One Updated',
        lastLoginAt: '2026-11-22T09:30:00Z',
        showOnPublicLeaderboard: true,
      }));
    });

    // 5. Student unauthorized delete
    await runCase('5. Student unauthorized delete blocked on users, exams, teacherApplications, and adminLogs', async () => {
      await assertFails(student1.firestore().doc('users/student_1').delete());
      await assertFails(student1.firestore().doc('exams/exam_published_1').delete());
      await assertFails(student1.firestore().doc('teacherApplications/app_pending_1').delete());
      await assertFails(student1.firestore().doc('adminLogs/log_1').delete());
    });

    // 6. Student role escalation blocked
    await runCase('6. Student role escalation blocked (cannot promote self to teacher/admin or set teacherStatus)', async () => {
      await assertFails(student1.firestore().doc('users/student_1').update({ role: 'teacher' }));
      await assertFails(student1.firestore().doc('users/student_1').update({ role: 'admin' }));
      await assertFails(student1.firestore().doc('users/student_1').update({ teacherStatus: 'active' }));
      await assertFails(student1.firestore().doc('users/student_1').update({ canDirectPublish: true }));
    });

    // 7. Active Teacher updates own exam
    await runCase('7. Active Teacher can create draft exam and update own exam metadata cleanly', async () => {
      await assertSucceeds(teacher1.firestore().doc('exams/exam_teacher_1_new').set({
        id: 'exam_teacher_1_new',
        titleBn: 'নতুন ড্রাফট মডেল টেস্ট',
        createdBy: 'teacher_1',
        creatorRole: 'teacher',
        approvalStatus: 'pending_approval',
        status: 'draft',
        directPublishAllowed: false,
      }));
      await assertSucceeds(teacher1.firestore().doc('exams/exam_teacher_1_draft').update({
        titleBn: 'শিক্ষক ১ ড্রাফট পরীক্ষা (আপডেটেড)',
      }));
    });

    // 8. Active Teacher cannot update another Teacher's exam
    await runCase('8. Active Teacher CANNOT update another Teacher’s exam', async () => {
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_2').update({
        titleBn: 'Cross-Teacher Tamper',
      }));
    });

    // 9. Active Teacher cannot delete another Teacher's exam
    await runCase('9. Active Teacher CANNOT delete another Teacher’s exam (own delete succeeds)', async () => {
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_2').delete());
      await assertSucceeds(teacher2.firestore().doc('exams/exam_teacher_2_deletable').delete());
    });

    // 10. Teacher cannot change own role, teacherStatus, canDirectPublish, or approvalStatus
    await runCase('10. Teacher CANNOT self-modify role, teacherStatus, canDirectPublish, or exam approvalStatus', async () => {
      await assertFails(teacher1.firestore().doc('users/teacher_1').update({ role: 'admin' }));
      await assertFails(teacher1.firestore().doc('users/teacher_1').update({ canDirectPublish: true }));
      await assertFails(teacher1.firestore().doc('users/teacher_1').update({ teacherStatus: 'active', isPremium: true }));
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_1_draft').update({ approvalStatus: 'approved' }));
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_1_draft').update({ directPublishAllowed: true }));
    });

    // 11. Teacher cannot publish exam without Admin approval
    await runCase('11. Teacher without approval CANNOT transition pending_approval draft exam to published', async () => {
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_1_draft').update({
        status: 'published',
      }));
    });

    // 12. Teacher without direct publish permission blocked
    await runCase('12. Teacher WITHOUT canDirectPublish permission is blocked from direct publish on create', async () => {
      await assertFails(teacher1.firestore().doc('exams/exam_direct_attempt_denied').set({
        id: 'exam_direct_attempt_denied',
        titleBn: 'অবৈধ ডাইরেক্ট পাবলিশ',
        createdBy: 'teacher_1',
        creatorRole: 'teacher',
        approvalStatus: 'approved',
        status: 'published',
        directPublishAllowed: true,
      }));
    });

    // 13. Teacher WITH direct publish permission CAN publish directly
    await runCase('13. Teacher WITH canDirectPublish permission CAN publish directly', async () => {
      await assertSucceeds(teacherDirect.firestore().doc('exams/exam_direct_allowed').set({
        id: 'exam_direct_allowed',
        titleBn: 'ডাইরেক্ট পাবলিশড মডেল টেস্ট',
        createdBy: 'teacher_direct',
        creatorRole: 'teacher',
        approvalStatus: 'approved',
        status: 'published',
        directPublishAllowed: true,
      }));
    });

    // 14. Admin can approve/reject Teacher Applications
    await runCase('14. Admin CAN approve or reject Teacher Applications', async () => {
      await assertSucceeds(admin1.firestore().doc('teacherApplications/app_pending_1').update({
        status: 'approved',
        reviewedBy: 'admin_1',
        reviewedAt: '2026-11-22T09:35:00Z',
        adminFeedbackBn: 'অভিনন্দন, আপনার আবেদন অনুমোদিত হয়েছে।',
      }));
    });

    // 15. Student and Teacher cannot approve/reject Teacher Applications
    await runCase('15. Student and Teacher CANNOT approve or reject Teacher Applications', async () => {
      await assertFails(student1.firestore().doc('teacherApplications/app_pending_1').update({
        status: 'rejected',
      }));
      await assertFails(teacher1.firestore().doc('teacherApplications/app_pending_1').update({
        status: 'approved',
      }));
    });

    // 16. General Admin cannot modify Super Admin or other Admins
    await runCase('16. General Admin CANNOT modify Super Admin, other Admins, or escalate role/teacherStatus via Client SDK', async () => {
      await assertFails(admin1.firestore().doc(`users/${SUPER_ADMIN_UID}`).update({ name: 'Tampered Super Admin' }));
      await assertFails(admin1.firestore().doc(`users/${SUPER_ADMIN_UID}`).update({ status: 'suspended' }));
      await assertFails(admin1.firestore().doc('users/admin_2').update({ name: 'Tampered Admin 2' }));
      await assertFails(admin1.firestore().doc('users/student_1').update({ role: 'admin' }));
      await assertFails(admin1.firestore().doc('users/teacher_1').update({ canDirectPublish: true }));
      await assertSucceeds(superAdmin.firestore().doc('users/admin_1').update({ name: 'General Admin 1 Verified' }));
    });

    // 17. Suspended and Revoked Teacher access blocked
    await runCase('17. Suspended and Revoked Teacher access BLOCKED even with stale custom claims', async () => {
      await assertFails(teacherSuspended.firestore().doc('questions/q_teacher_1').get());
      await assertFails(teacherSuspended.firestore().doc('exams/exam_suspended_create').set({
        id: 'exam_suspended_create',
        titleBn: 'Suspended Create',
        createdBy: 'teacher_suspended',
        creatorRole: 'teacher',
        approvalStatus: 'approved',
        status: 'published',
      }));
      await assertFails(teacherRevoked.firestore().doc('questions/q_teacher_1').get());
      await assertFails(teacherRevoked.firestore().doc('exams/exam_revoked_create').set({
        id: 'exam_revoked_create',
        titleBn: 'Revoked Create',
        createdBy: 'teacher_revoked',
        creatorRole: 'teacher',
        approvalStatus: 'pending_approval',
        status: 'draft',
      }));
    });

    // 18. Student/Teacher Preview Mode cannot bypass permission restrictions
    await runCase('18. Non-admin / Preview simulation contexts CANNOT bypass Admin-only paths or elevate privileges', async () => {
      const previewSimContext = testEnv.authenticatedContext('student_1', {
        email: 'student1@hasiblearn.com',
        role: 'student',
        previewMode: 'admin',
      });
      await assertFails(previewSimContext.firestore().doc('appSettings/public_config').update({ maintenance: true }));
      await assertFails(previewSimContext.firestore().doc('adminLogs/log_1').get());
      await assertFails(previewSimContext.firestore().doc('exams/exam_teacher_1_draft').update({ approvalStatus: 'approved' }));
    });

    // 19. Exam Approval Queue permissions
    await runCase('19. Exam Approval Queue enforces isolation, note lock, and admin-only review', async () => {
      await assertFails(student1.firestore().doc('exams/exam_teacher_1_draft').get());
      await assertFails(student1.firestore().doc('exams/exam_teacher_1_rejected').get());
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_2').get());
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_1_rejected').update({
        adminReviewNote: '',
      }));
      await assertFails(teacher1.firestore().doc('exams/exam_teacher_1_rejected').update({
        status: 'published',
      }));
      await assertSucceeds(admin1.firestore().doc('exams/exam_teacher_1_draft').get());
      await assertSucceeds(admin1.firestore().doc('exams/exam_teacher_1_draft').update({
        approvalStatus: 'approved',
        status: 'published',
        approvedBy: 'admin_1',
        approvedAt: '2026-11-22T09:40:00Z',
        adminReviewNote: 'Approved by Admin',
      }));
    });

    // 20. Activity Logs unauthorized write/delete blocked
    await runCase('20. Activity Logs immutable (Student/Teacher read & all client writes/deletes blocked; Admin read allowed)', async () => {
      await assertFails(student1.firestore().doc('adminLogs/log_1').get());
      await assertFails(teacher1.firestore().doc('adminActivityLogs/act_1').get());
      await assertFails(student1.firestore().doc('adminLogs/new_log').set({ action: 'X' }));
      await assertFails(teacher1.firestore().doc('adminActivityLogs/new_act').set({ action: 'X' }));
      await assertFails(admin1.firestore().doc('adminLogs/new_log').set({ action: 'TAMPER' }));
      await assertFails(superAdmin.firestore().doc('adminLogs/log_1').delete());
      await assertFails(superAdmin.firestore().doc('systemEvents/evt_1').update({ type: 'EDITED' }));
      await assertSucceeds(admin1.firestore().doc('adminLogs/log_1').get());
      await assertSucceeds(admin1.firestore().doc('adminActivityLogs/act_1').get());
      await assertSucceeds(admin1.firestore().doc('systemEvents/evt_1').get());
    });

    // Bonus 21. Teacher PII & Own Exam Results isolation
    await runCase('21. [Bonus] Teacher PII isolation & Teacher own-exam result isolation enforced', async () => {
      await assertFails(teacher1.firestore().doc('users/student_1').get());
      await assertSucceeds(teacher1.firestore().doc('examResults/res_student_1').get());
      await assertFails(teacher1.firestore().doc('examResults/res_student_2').get());
    });
  } finally {
    await testEnv.cleanup();
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`\n📊 Firestore Security Rules Summary: ${passedCount}/${results.length} Passed, ${failedCount} Failed.\n`);

  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
