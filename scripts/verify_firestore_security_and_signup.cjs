const fs = require('fs');
const http = require('http');

const results = [];
function check(testName, pass, detail) {
  results.push({ testName, pass, detail });
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: ${testName} - ${detail}`);
}

console.log('================================================================');
console.log('HasibLearn: Signup System & Firestore Security Rules Verification');
console.log('================================================================\n');

// ---------------------------------------------------------------
// PART 1: SIGNUP PAGE UI & FUNCTIONALITY CHECKS
// ---------------------------------------------------------------
const signUpCode = fs.readFileSync('src/components/pages/SignUpScreen.tsx', 'utf8');

// Test 1: Step state machine (personal -> academic -> otp -> success)
const hasSteps =
  signUpCode.includes("'personal'") &&
  signUpCode.includes("'academic'") &&
  signUpCode.includes("'otp'") &&
  signUpCode.includes("'success'");
check('1. Multi-Step Flow Architecture', hasSteps, 'SignUpScreen contains distinct personal, academic, otp, and success steps');

// Test 2: No HSC 2027 in fixed options and has custom option
const optionsMatch = signUpCode.match(/const TARGET_EXAM_OPTIONS = \[([\s\S]*?)\];/);
const targetOptionsStr = optionsMatch ? optionsMatch[1] : '';
const noHsc2027 = !targetOptionsStr.includes('HSC 2027');
const hasCustomOption = targetOptionsStr.includes('অন্যান্য (নিজে লিখুন)') && signUpCode.includes('customTargetExam');
check('2. Target Exam Options & No HSC 2027', noHsc2027 && hasCustomOption, 'HSC 2027 is omitted as fixed option, and custom input is rendered for "অন্যান্য"');

// Test 3: No Roll Number input anywhere on Signup Screen
const hasRollInput = /<input[^>]+(roll|rollNumber|roll_number)/i.test(signUpCode);
check('3. Zero Client Roll Number Input', !hasRollInput, 'No user-editable roll number input exists on SignUpScreen');

// Test 4: Academic preferences fields (Discipline, Preferred Subjects, Language, Learning Goal)
const hasDepartment = signUpCode.includes('DISCIPLINE_OPTIONS') && signUpCode.includes('department');
const hasSubjects = signUpCode.includes('PREFERRED_SUBJECTS_LIST') && signUpCode.includes('toggleSubject');
const hasLanguage = signUpCode.includes('preferredLanguage') && signUpCode.includes('বাংলা') && signUpCode.includes('English');
const hasGoal = signUpCode.includes('learningGoal');
check('4. Academic Preference Fields', hasDepartment && hasSubjects && hasLanguage && hasGoal, 'Department dropdown, multi-select subject chips, language toggle, and learning goal are present');

// Test 5: Navigation with data preservation (Step 2 to Step 1 back button without state reset)
const hasBackButton = signUpCode.includes("setStep('personal')") && signUpCode.includes('পূর্ববর্তী ধাপ');
check('5. Step Navigation & Data Retention', hasBackButton, 'User can navigate back to Step 1 without losing form state');

// Test 6: Mandatory OTP with GlassyOtpCard
const hasGlassyOtp = signUpCode.includes('<GlassyOtpCard') && signUpCode.includes('handleVerifyOtp');
check('6. Mandatory OTP Card Integration', hasGlassyOtp, 'SignUpScreen mandates OTP verification before account finalization');

// ---------------------------------------------------------------
// PART 2: DATA MODEL & BLUEPRINT ALIGNMENT
// ---------------------------------------------------------------
const typesCode = fs.readFileSync('src/types/index.ts', 'utf8');
const blueprintCode = fs.readFileSync('firebase-blueprint.json', 'utf8');

const typesHaveNewFields =
  typesCode.includes('dateOfBirth?: string;') &&
  typesCode.includes('department?: string;') &&
  typesCode.includes('preferredSubjects?: string[];') &&
  typesCode.includes('preferredLanguage?:') &&
  typesCode.includes('learningGoal?: string;');
check('7. TypeScript UserProfile Interface', typesHaveNewFields, 'src/types/index.ts includes dateOfBirth, department, preferredSubjects, preferredLanguage, learningGoal');

const blueprintHasNewFields =
  blueprintCode.includes('"dateOfBirth"') &&
  blueprintCode.includes('"department"') &&
  blueprintCode.includes('"preferredSubjects"') &&
  blueprintCode.includes('"preferredLanguage"') &&
  blueprintCode.includes('"learningGoal"');
check('8. Firebase Blueprint Schema Alignment', blueprintHasNewFields, 'firebase-blueprint.json contains all new profile attributes');

// ---------------------------------------------------------------
// PART 3: FIRESTORE SECURITY RULES VERIFICATION
// ---------------------------------------------------------------
const rulesCode = fs.readFileSync('firestore.rules', 'utf8');

// Test 9: Server-Authoritative Collections Blocked (allow read, write: if false;)
const blockedCollections = [
  'roll_registry',
  'counters',
  'auth_otp_sessions',
  'otp_rate_limits',
  'login_lockouts',
  'exam_submissions',
  'user_progress'
];
const allBlocked = blockedCollections.every(c => {
  const regex = new RegExp(`match /${c}/\\{[^}]+\\}[\\s\\S]*?allow read, write: if false;`);
  return regex.test(rulesCode);
});
check('9. Zero Client Access to Server Collections', allBlocked, 'roll_registry, counters, otp_sessions, lockouts, etc. are strictly locked (allow read, write: if false;)');

// Test 10: Permanent Roll Number Immutability in firestore.rules
const rollBlockedOnCreate =
  rulesCode.includes("!('rollNumber' in request.resource.data) || request.resource.data.rollNumber == ''") &&
  rulesCode.includes("!('roll' in request.resource.data)") &&
  rulesCode.includes("!('roll_number' in request.resource.data)") &&
  rulesCode.includes("!('permanentRoll' in request.resource.data)");
const rollBlockedOnUpdate = rulesCode.includes("'rollNumber', 'roll', 'roll_number', 'permanentRoll'");
check('10. Permanent Roll Number Immutability in Rules', rollBlockedOnCreate && rollBlockedOnUpdate, 'Clients cannot inject rollNumber on user creation or modify it on update');

// Test 11: Role Escalation Prevention
const roleStudentOnlyOnCreate = rulesCode.includes("request.resource.data.role == 'student'");
const roleBlockedOnUpdate = rulesCode.includes("'role'");
check('11. Role Escalation Prevention', roleStudentOnlyOnCreate && roleBlockedOnUpdate, 'Clients can only create role "student" and cannot modify role via client update');

// Test 12: Exam Attempt Score/Mark Protection
const examScoringBlocked =
  rulesCode.includes("request.resource.data.keys().hasOnly(['id', 'userId', 'examId', 'status', 'startedAt', 'lastActiveAt'])") &&
  rulesCode.includes("'score', 'marks', 'percentage', 'rank', 'result', 'totalMarks'");
check('12. Exam Attempt Score Protection', examScoringBlocked, 'Students cannot inject scores, marks, or rankings into exam attempts');

// Test 13: Allowed User Profile Update Fields whitelist
const profileFieldsWhitelisted =
  rulesCode.includes("'dateOfBirth'") &&
  rulesCode.includes("'department'") &&
  rulesCode.includes("'preferredSubjects'") &&
  rulesCode.includes("'preferredLanguage'") &&
  rulesCode.includes("'learningGoal'");
check('13. User Profile Update Whitelist', profileFieldsWhitelisted, 'New profile fields are included in the strict affectedKeys whitelist');

// Test 14: Default Deny Catch-All
const hasDefaultDeny = rulesCode.includes('match /{document=**} {\n      allow read, write: if false;\n    }');
check('14. Default Deny Catch-All Rule', hasDefaultDeny, 'Comprehensive catch-all rule denies any unmentioned collections');

// ---------------------------------------------------------------
// PART 4: LIVE BACKEND API VERIFICATION
// ---------------------------------------------------------------
function makePostRequest(path, data) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3000,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        let body = '';
        res.on('data', chunk => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ statusCode: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ statusCode: res.statusCode, raw: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

(async () => {
  try {
    const testEmail = `test_security_${Date.now()}@hasiblearn.com`;
    const otpRes = await makePostRequest('/api/auth/otp/request-signup-otp', {
      method: 'email',
      identifier: testEmail,
      password: 'SecurePassword123!',
    });

    const otpSentPass = otpRes.statusCode === 200 && otpRes.data?.success === true;
    check('15. Server OTP Request Endpoint', otpSentPass, `OTP successfully requested and session created for ${testEmail}`);

    // Verify Direct Login route does not exist (404) or strictly rejects bypass
    const directLoginRes = await makePostRequest('/api/auth/login', {
      identifier: testEmail,
      password: 'SecurePassword123!',
    });
    const directLoginEliminated =
      directLoginRes.statusCode === 404 ||
      directLoginRes.data?.code === 'not_found' ||
      directLoginRes.statusCode === 400 ||
      directLoginRes.data?.requiresOtp === true;
    check('16. Direct Login Bypass Elimination', directLoginEliminated, 'Server has eliminated direct unverified login routes, enforcing mandatory OTP login');

    console.log('\n================================================================');
    const passed = results.filter(r => r.pass).length;
    console.log(`SUMMARY: ${passed} / ${results.length} tests passed successfully.`);
    console.log('================================================================');

    if (passed === results.length) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('Error running live tests:', err.message);
    process.exit(1);
  }
})();
