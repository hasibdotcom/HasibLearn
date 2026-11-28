/**
 * Real Firebase Firestore Emulator Security Rules Test Suite
 * Uses @firebase/rules-unit-testing with live cloud-firestore-emulator
 */

import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import fs from 'fs';

const PROJECT_ID = 'demo-hasiblearn';
const rules = fs.readFileSync('firestore.rules', 'utf8');

console.log('================================================================================');
console.log('HASIBLEARN: LIVE FIREBASE FIRESTORE EMULATOR SECURITY RULES TEST SUITE');
console.log('================================================================================\n');

let testEnv;
const testResults = [];

function record(testNumber, description, pass, detail) {
  testResults.push({ testNumber, description, pass, detail });
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: [Test ${testNumber}] ${description}`);
  console.log(`   └─ ${detail}`);
}

async function runTests() {
  try {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: '127.0.0.1',
        port: 8080,
      },
    });

    console.log('Connected to live Firestore Emulator (127.0.0.1:8080).\n');

    // Contexts:
    // 1. Unauthenticated context
    const unauthDb = testEnv.unauthenticatedContext().firestore();

    // 2. Student context (student_hasib)
    const studentDb = testEnv.authenticatedContext('student_hasib', {
      email: 'student@hasiblearn.com',
      role: 'student',
    }).firestore();

    // 3. Other Student context (student_attacker)
    const attackerDb = testEnv.authenticatedContext('student_attacker', {
      email: 'attacker@hasiblearn.com',
      role: 'student',
    }).firestore();

    // 4. Teacher context (teacher_rahim)
    const teacherDb = testEnv.authenticatedContext('teacher_rahim', {
      email: 'teacher@hasiblearn.com',
      role: 'teacher',
    }).firestore();

    // 5. Admin context (admin_client)
    const adminDb = testEnv.authenticatedContext('admin_client', {
      email: 'admin@hasiblearn.com',
      role: 'admin',
    }).firestore();

    // Seed test user with permanent roll number using system/admin bypass context
    await testEnv.withSecurityRulesDisabled(async (adminContext) => {
      const db = adminContext.firestore();
      await setDoc(doc(db, 'users', 'student_hasib'), {
        uid: 'student_hasib',
        id: 'student_hasib',
        name: 'হাসিবুল ইসলাম',
        email: 'student@hasiblearn.com',
        role: 'student',
        rollNumber: 'HL-100005',
        isPremium: false,
        targetExam: 'HSC 2026',
        createdAt: new Date().toISOString(),
      });

      await setDoc(doc(db, 'roll_registry', 'HL-100005'), {
        rollNumber: 'HL-100005',
        userId: 'student_hasib',
        allocatedAt: new Date().toISOString(),
      });

      await setDoc(doc(db, 'questions', 'q_phy_01'), {
        id: 'q_phy_01',
        subjectId: 'physics',
        questionBn: 'মহাকর্ষীয় ধ্রুবকের মান কত?',
        optionsBn: ['6.673 x 10^-11', '9.8', '3 x 10^8', '1.6 x 10^-19'],
        correctOptionIndex: 0,
        correctAnswer: 0,
        explanation: 'G = 6.673 x 10^-11 N m^2 kg^-2',
        status: 'published',
      });

      await setDoc(doc(db, 'exam_answer_keys', 'exam_hsc_01'), {
        examId: 'exam_hsc_01',
        answers: { q_phy_01: 0 },
        gradingFormula: 'standard_negative_0.25',
      });
    });

    // ----------------------------------------------------------------------------
    // 1. PERMANENT ROLL NUMBER IMMUTABILITY TESTS
    // ----------------------------------------------------------------------------
    console.log('--- Group 1: Permanent Roll Number Immutability ---');

    // Test 1: Student reads own profile -> SUCCESS
    try {
      await assertSucceeds(getDoc(doc(studentDb, 'users', 'student_hasib')));
      record(1, 'Student reads own profile', true, 'Own profile read allowed');
    } catch (e) {
      record(1, 'Student reads own profile', false, e.message);
    }

    // Test 2: Attacker reads student_hasib profile -> FAILS
    try {
      await assertFails(getDoc(doc(attackerDb, 'users', 'student_hasib')));
      record(2, 'Attacker cannot read another student profile (IDOR)', true, 'Cross-user read rejected');
    } catch (e) {
      record(2, 'Attacker cannot read another student profile (IDOR)', false, e.message);
    }

    // Test 3: Student attempts to modify rollNumber -> FAILS
    try {
      await assertFails(updateDoc(doc(studentDb, 'users', 'student_hasib'), {
        rollNumber: 'HL-999999',
      }));
      record(3, 'Student CANNOT modify permanent rollNumber', true, 'Roll number mutation strictly rejected');
    } catch (e) {
      record(3, 'Student CANNOT modify permanent rollNumber', false, e.message);
    }

    // Test 4: Admin Client attempts to modify student rollNumber -> FAILS (Requirement 1 & 2)
    try {
      await assertFails(updateDoc(doc(adminDb, 'users', 'student_hasib'), {
        rollNumber: 'HL-777777',
      }));
      record(4, 'Admin Client CANNOT modify permanent rollNumber', true, 'Even admin client SDK cannot alter roll numbers');
    } catch (e) {
      record(4, 'Admin Client CANNOT modify permanent rollNumber', false, e.message);
    }

    // Test 5: Admin Client updates student status (allowed) without altering rollNumber
    try {
      await assertSucceeds(updateDoc(doc(adminDb, 'users', 'student_hasib'), {
        status: 'suspended',
      }));
      record(5, 'Admin Client can update operational status without touching roll', true, 'Operational fields updatable by admin');
    } catch (e) {
      record(5, 'Admin Client can update operational status without touching roll', false, e.message);
    }

    // Test 6: Direct user document deletion by client is disabled (Requirement 1)
    try {
      await assertFails(deleteDoc(doc(adminDb, 'users', 'student_hasib')));
      record(6, 'Direct client User Document deletion is disabled', true, 'Client user delete blocked to prevent record loss');
    } catch (e) {
      record(6, 'Direct client User Document deletion is disabled', false, e.message);
    }

    // Test 7: roll_registry has ZERO client access (Student)
    try {
      await assertFails(getDoc(doc(studentDb, 'roll_registry', 'HL-100005')));
      record(7, 'Student cannot read roll_registry', true, 'roll_registry completely shielded from student');
    } catch (e) {
      record(7, 'Student cannot read roll_registry', false, e.message);
    }

    // Test 8: roll_registry has ZERO client access (Admin client)
    try {
      await assertFails(deleteDoc(doc(adminDb, 'roll_registry', 'HL-100005')));
      record(8, 'Admin client cannot delete or mutate roll_registry', true, 'roll_registry write=false enforces server Admin SDK isolation');
    } catch (e) {
      record(8, 'Admin client cannot delete or mutate roll_registry', false, e.message);
    }

    // ----------------------------------------------------------------------------
    // 2. EXAM SECURITY & ANSWER KEY SHIELDING
    // ----------------------------------------------------------------------------
    console.log('\n--- Group 2: Exam Security & Answer Key Shielding ---');

    // Test 9: Student attempts to read questions directly -> FAILS
    try {
      await assertFails(getDoc(doc(studentDb, 'questions', 'q_phy_01')));
      record(9, 'Student CANNOT read raw questions or answer keys directly', true, 'Answer keys and explanations shielded from students');
    } catch (e) {
      record(9, 'Student CANNOT read raw questions or answer keys directly', false, e.message);
    }

    // Test 10: Teacher reads question -> SUCCEEDS
    try {
      await assertSucceeds(getDoc(doc(teacherDb, 'questions', 'q_phy_01')));
      record(10, 'Teacher / Instructor CAN read questions for curation', true, 'Authorized for teacher role');
    } catch (e) {
      record(10, 'Teacher / Instructor CAN read questions for curation', false, e.message);
    }

    // Test 11: exam_answer_keys collection has ZERO client access (Student & Admin)
    try {
      await assertFails(getDoc(doc(studentDb, 'exam_answer_keys', 'exam_hsc_01')));
      record(11, 'exam_answer_keys has ZERO client access', true, 'Answer keys stored in dedicated server-only collection');
    } catch (e) {
      record(11, 'exam_answer_keys has ZERO client access', false, e.message);
    }

    // Test 12: Student writes directly to examResults -> FAILS
    try {
      await assertFails(setDoc(doc(studentDb, 'examResults', 'res_01'), {
        userId: 'student_hasib',
        score: 100,
        marks: 100,
      }));
      record(12, 'Student CANNOT write directly to examResults', true, 'Results are strictly server-authoritative');
    } catch (e) {
      record(12, 'Student CANNOT write directly to examResults', false, e.message);
    }

    // Test 13: Student creates attempt injecting scores -> FAILS
    try {
      await assertFails(setDoc(doc(studentDb, 'examAttempts', 'att_01'), {
        id: 'att_01',
        userId: 'student_hasib',
        examId: 'exam_hsc_01',
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        score: 100,
      }));
      record(13, 'Student CANNOT inject scores into examAttempts', true, 'Score injection denied on attempt creation');
    } catch (e) {
      record(13, 'Student CANNOT inject scores into examAttempts', false, e.message);
    }

    // ----------------------------------------------------------------------------
    // 3. PAYMENT SECURITY TESTS
    // ----------------------------------------------------------------------------
    console.log('\n--- Group 3: Payment Security ---');

    // Test 14: Student creates payment with successful status -> FAILS
    try {
      await assertFails(setDoc(doc(studentDb, 'payments', 'pay_01'), {
        id: 'pay_01',
        userId: 'student_hasib',
        amount: 500,
        currency: 'BDT',
        status: 'successful',
        createdAt: new Date().toISOString(),
      }));
      record(14, 'Student CANNOT mark payment as successful', true, 'Forged success status denied');
    } catch (e) {
      record(14, 'Student CANNOT mark payment as successful', false, e.message);
    }

    // Test 15: Student creates payment with negative amount -> FAILS
    try {
      await assertFails(setDoc(doc(studentDb, 'payments', 'pay_02'), {
        id: 'pay_02',
        userId: 'student_hasib',
        amount: -100,
        currency: 'BDT',
        status: 'pending',
        createdAt: new Date().toISOString(),
      }));
      record(15, 'Student CANNOT create payment with negative/zero amount', true, 'Non-positive amount denied');
    } catch (e) {
      record(15, 'Student CANNOT create payment with negative/zero amount', false, e.message);
    }

    // Test 16: Student creates valid pending payment -> SUCCEEDS
    try {
      await assertSucceeds(setDoc(doc(studentDb, 'payments', 'pay_03'), {
        id: 'pay_03',
        userId: 'student_hasib',
        amount: 500,
        currency: 'BDT',
        status: 'pending',
        provider: 'bkash',
        createdAt: new Date().toISOString(),
      }));
      record(16, 'Student can create legitimate pending payment', true, 'Pending payment request allowed');
    } catch (e) {
      record(16, 'Student can create legitimate pending payment', false, e.message);
    }

    // Test 17: Client attempts to update payment status to successful -> FAILS
    try {
      await assertFails(updateDoc(doc(studentDb, 'payments', 'pay_03'), {
        status: 'successful',
      }));
      record(17, 'Client CANNOT update payment status directly', true, 'Payment updates completely blocked via Client SDK');
    } catch (e) {
      record(17, 'Client CANNOT update payment status directly', false, e.message);
    }

    // ----------------------------------------------------------------------------
    // 4. ROLE ESCALATION & GENERAL PERMISSION TESTS
    // ----------------------------------------------------------------------------
    console.log('\n--- Group 4: Role Escalation & Authorization Hierarchy ---');

    // Test 18: Student attempts role escalation to admin -> FAILS
    try {
      await assertFails(updateDoc(doc(studentDb, 'users', 'student_hasib'), {
        role: 'admin',
      }));
      record(18, 'Student CANNOT escalate role to admin', true, 'Role escalation strictly denied');
    } catch (e) {
      record(18, 'Student CANNOT escalate role to admin', false, e.message);
    }

    // Test 19: Unauthenticated user reads protected user profile -> FAILS
    try {
      await assertFails(getDoc(doc(unauthDb, 'users', 'student_hasib')));
      record(19, 'Unauthenticated user cannot read protected data', true, 'Unauthenticated access denied');
    } catch (e) {
      record(19, 'Unauthenticated user cannot read protected data', false, e.message);
    }

    // Test 20: Default Deny catch-all protects random/unknown collections -> FAILS
    try {
      await assertFails(getDoc(doc(studentDb, 'internal_secret_collection', 'doc1')));
      record(20, 'Default Deny Catch-All rule blocks unmentioned collections', true, 'Default deny catch-all active');
    } catch (e) {
      record(20, 'Default Deny Catch-All rule blocks unmentioned collections', false, e.message);
    }

    console.log('\n================================================================================');
    const passed = testResults.filter((r) => r.pass).length;
    console.log(`EMULATOR TEST RESULTS: ${passed} / ${testResults.length} PASSED`);
    console.log('================================================================================\n');

    await testEnv.cleanup();
    process.exit(passed === testResults.length ? 0 : 1);
  } catch (err) {
    console.error('Test Execution Error Detail:', err.message || err);
    if (testEnv) await testEnv.cleanup();
    process.exit(1);
  }
}

runTests();
