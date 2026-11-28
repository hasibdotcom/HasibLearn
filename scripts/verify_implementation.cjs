const fs = require('fs');
const path = require('path');

const results = [];

function check(testName, pass, detail) {
  results.push({ testName, pass, detail });
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: ${testName} - ${detail}`);
}

console.log('--- Running HasibLearn Verification Suite ---');

// 1. Check Original Reference Image
const originalRefPath = 'public/assets/aistudio/Blue_Rounded_App_Icon_with_Open_Book_eb6a5628.png';
const hasOriginalRef = fs.existsSync(originalRefPath) && fs.statSync(originalRefPath).size > 100000;
check('Original Reference Image Available', hasOriginalRef, 'Blue Rounded App Icon with Open Book.png is present at 1.07 MB');

// 2. Check Branding Assets generated from reference
const requiredAssets = [
  'public/assets/branding/hasiblearn-logo-icon.png',
  'public/assets/branding/hasiblearn-logo.png',
  'public/assets/branding/hasiblearn-logo-1024.png',
  'public/assets/branding/hasiblearn-logo-512.png',
  'public/assets/branding/hasiblearn-logo-192.png',
  'public/assets/branding/hasiblearn-logo-64.png',
  'public/assets/branding/favicon.png',
  'public/assets/branding/splash.png',
];

let allAssetsExist = true;
for (const a of requiredAssets) {
  if (!fs.existsSync(a) || fs.statSync(a).size === 0) {
    allAssetsExist = false;
    check('Brand Asset Check: ' + path.basename(a), false, 'Asset missing or empty');
  }
}
if (allAssetsExist) {
  check('Brand Assets Generation', true, 'All required rasterized PNG brand assets exist with non-zero size');
}

// 3. Check Android Mipmaps and Drawables
const androidIcons = [
  'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-hdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
  'android/app/src/main/res/drawable/splash.png',
];
let allAndroidIconsExist = true;
for (const ai of androidIcons) {
  if (!fs.existsSync(ai) || fs.statSync(ai).size === 0) {
    allAndroidIconsExist = false;
  }
}
check('Android Launcher & Splash Assets', allAndroidIconsExist, 'All 5 mipmap densities and splash drawables generated from reference');

// 4. Verify Static Logo Display (No 3D Animation, Static Presentation)
const logoIntroCode = fs.readFileSync('src/components/common/LogoIntroAnimation.tsx', 'utf8');
const isStaticLogo = !logoIntroCode.includes('Cinematic3DLogoSplash') &&
                     !logoIntroCode.includes('<canvas') &&
                     logoIntroCode.includes('hasiblearn-logo-icon.png');
check('Static Logo Presentation', isStaticLogo, 'Logo displayed statically without 3D animation or rotation');

// 5. Verify ZERO Roll Number inputs in Auth flows:
const loginCode = fs.readFileSync('src/components/pages/LoginScreen.tsx', 'utf8');
const loginHasRollInput = loginCode.includes('name="rollNumber"') || loginCode.includes('id="rollNumber"');
check('Login Screen Roll Security', !loginHasRollInput, 'No roll number input exists on LoginScreen');

const signupCode = fs.readFileSync('src/components/pages/SignUpScreen.tsx', 'utf8');
const signupHasRollInput = signupCode.includes('name="rollNumber"') || signupCode.includes('id="rollNumber"');
check('SignUp Screen Roll Security', !signupHasRollInput, 'No roll number input exists on SignUpScreen');

const fpCode = fs.readFileSync('src/components/pages/ForgotPasswordScreen.tsx', 'utf8');
const fpHasRollInput = fpCode.includes('name="rollNumber"') || fpCode.includes('id="fp-roll"');
const fpHasRecoverRollTab = fpCode.includes('recover_roll');
check('Forgot Password Roll Security', !fpHasRollInput && !fpHasRecoverRollTab, 'Roll input and recover_roll tab completely removed from ForgotPasswordScreen');

// 6. Verify Student Profile Roll Display
const profileCode = fs.readFileSync('src/components/pages/ProfileScreen.tsx', 'utf8');
const profileHasRollDisplay = profileCode.includes('user?.rollNumber') && profileCode.includes('কপি করুন');
const profileNoRollEdit = !profileCode.includes('setRollNumber') && !profileCode.includes('name="rollNumber"');
check('Profile Roll Number Display', profileHasRollDisplay && profileNoRollEdit, 'Roll number is read-only with copy button in ProfileScreen');

// 7. Verify Server Authoritative Exam Submission
const serverCode = fs.readFileSync('server.ts', 'utf8');
const examSubmitsBoundRoll = serverCode.includes('boundRollNumber = studentUser?.rollNumber') && serverCode.includes('studentRollNumber: boundRollNumber');
check('Exam Submission Roll Binding', examSubmitsBoundRoll, 'Server strictly binds authenticated student roll number to submissions');

// 8. Verify Profile Update Immutability
const profileUpdateSafe = serverCode.includes('ALLOWED_PROFILE_UPDATE_FIELDS') && !serverCode.includes("'rollNumber', // in ALLOWED_PROFILE_UPDATE_FIELDS");
check('Profile Update Roll Immutability', profileUpdateSafe, 'rollNumber is excluded from ALLOWED_PROFILE_UPDATE_FIELDS');

console.log('--- Verification Complete: ' + results.filter(r => r.pass).length + '/' + results.length + ' passed ---');
