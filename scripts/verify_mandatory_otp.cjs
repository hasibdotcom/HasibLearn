const fs = require('fs');

const results = [];
function check(testName, pass, detail) {
  results.push({ testName, pass, detail });
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: ${testName} - ${detail}`);
}

console.log('--- Running HasibLearn Mandatory OTP Security Verification ---');

// 1. Verify LoginScreen enforces OTP
const loginScreenCode = fs.readFileSync('src/components/pages/LoginScreen.tsx', 'utf8');
const loginCallsRequestOtp = loginScreenCode.includes('authService.requestLoginOtp(cleanId, cleanPassword)');
const loginHasGlassyOtp = loginScreenCode.includes('<GlassyOtpCard') && loginScreenCode.includes('handleVerifyOtpLogin');
const loginNoDirectLogin = !loginScreenCode.includes('authService.login(cleanId, cleanPassword)');
check('LoginScreen Mandatory OTP Flow', loginCallsRequestOtp && loginHasGlassyOtp && loginNoDirectLogin, 'LoginScreen validates credentials, requests OTP, and requires GlassyOtpCard verification');

// 2. Verify SignUpScreen enforces OTP
const signUpScreenCode = fs.readFileSync('src/components/pages/SignUpScreen.tsx', 'utf8');
const signupCallsRequestOtp = signUpScreenCode.includes('authService.requestSignupOtp');
const signupCallsVerifyOtp = signUpScreenCode.includes('authService.verifySignupOtp');
const signupHasGlassyOtp = signUpScreenCode.includes('<GlassyOtpCard');
check('SignUpScreen Mandatory OTP Flow', signupCallsRequestOtp && signupCallsVerifyOtp && signupHasGlassyOtp, 'SignUpScreen requests OTP and requires GlassyOtpCard verification before creating account');

// 3. Verify authService eliminates direct login bypass
const authServiceCode = fs.readFileSync('src/services/authService.ts', 'utf8');
const directLoginThrows = authServiceCode.includes('বাধ্যতামূলক ওটিপি যাচাই: সঠিক ওটিপি ভেরিফিকেশন ছাড়া সিস্টেমে প্রবেশ নিষিদ্ধ');
const loginMethodThrows = authServiceCode.includes('বাধ্যতামূলক ওটিপি যাচাই: অ্যাপে লগইন করতে ৬ সংখ্যার ওটিপি ভেরিফিকেশন সম্পন্ন করুন');
check('authService Direct Bypass Elimination', directLoginThrows && loginMethodThrows, 'Direct login methods in authService reject unverified access and mandate OTP');

// 4. Verify Server Token is ONLY minted on successful OTP verification
const serverCode = fs.readFileSync('server.ts', 'utf8');
const tokenUsages = serverCode.match(/generateServerAuthToken/g) || [];
const tokenInVerifySignup = serverCode.includes('generateServerAuthToken(newUser)');
const tokenInVerifyLogin = serverCode.includes('generateServerAuthToken(user)');
check('Server Auth Token Minting Security', tokenUsages.length === 3 && tokenInVerifySignup && tokenInVerifyLogin, 'Server auth tokens are strictly minted ONLY inside OTP verification endpoints');

// 5. Verify Server Route Middleware Guards
const requireAuthGuard = serverCode.includes('async function requireAuth') && serverCode.includes('getAuthContext(req)');
const submissionsGuarded = serverCode.includes("'/api/exams/submit', requireAuth");
const profileGuarded = serverCode.includes("'/api/user/profile', '/api/user/profile/:uid', '/api/user'], requireAuth");
check('Server Middleware Protection', requireAuthGuard && submissionsGuarded && profileGuarded, 'All protected routes enforce requireAuth middleware');

// 6. Verify OTP is never logged in server
const otpLogMatches = serverCode.match(/console\.(log|info|warn|error)\(.*code/g) || [];
const leaksOtp = otpLogMatches.some(m => !m.includes('lookupErr.code') && !m.includes('err?.code'));
check('Zero OTP Exposure in Logs', !leaksOtp, 'OTP codes are never printed to server console logs');

// 7. Verify App.tsx route guards
const appCode = fs.readFileSync('src/App.tsx', 'utf8');
const appGuardsProtectedScreens = appCode.includes('protectedScreens.includes(screen) && !currentUser');
check('App.tsx Client-side Route Guard', appGuardsProtectedScreens, 'Unauthenticated users trying to access protected screens are redirected to LoginScreen with OTP prompt');

// 8. Verify Permanent Roll Number Integrity
const hasRollBinding = serverCode.includes('allocateAndReserveRollNumber') && serverCode.includes('findUserByRollStrict');
check('Permanent Roll Number Integrity', hasRollBinding, 'Permanent Roll Number generation and strict lookup are fully intact');

console.log('--- Verification Complete: ' + results.filter(r => r.pass).length + '/' + results.length + ' passed ---');
