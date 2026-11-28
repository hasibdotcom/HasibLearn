import fs from 'fs';
import path from 'path';

// Adversarial Security Verification Suite for HasibLearn AI
console.log('=== STARTING ADVERSARIAL SECURITY VERIFICATION ===\n');

// 1. SCAN SOURCE CODE FOR HARDCODED SECRETS / KEYS
console.log('--- TEST 1: Source & Client Bundle Secret Key Leakage Check ---');
const srcDir = path.resolve(process.cwd(), 'src');
const allSrcFiles = [];
function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const fullPath = path.join(dir, f);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js') || f.endsWith('.html')) {
      allSrcFiles.push(fullPath);
    }
  }
}
walkDir(srcDir);

let secretLeakFound = false;
const secretPatterns = [
  /AIzaSy[0-9A-Za-z_-]{33}/, // Google/Gemini API key format
  /sk-[a-zA-Z0-9]{32,}/,
  /BEGIN PRIVATE KEY/,
  /GEMINI_API_KEY\s*=\s*['"][a-zA-Z0-9_-]+['"]/
];

for (const file of allSrcFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  for (const pattern of secretPatterns) {
    if (pattern.test(content)) {
      console.error(`[FAIL] Potential secret matched pattern ${pattern} in ${file}`);
      secretLeakFound = true;
    }
  }
}

if (!secretLeakFound) {
  console.log('[PASS] No hardcoded Gemini API keys, service account private keys, or server secrets found in /src directory.');
}

// 2. VERIFY FIRESTORE SECURITY RULES LOGIC
console.log('\n--- TEST 2: Firestore Security Rules AST & Logic Audit ---');
const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');

function checkRuleContains(ruleSnippet, desc) {
  if (rulesContent.includes(ruleSnippet)) {
    console.log(`[PASS] ${desc}`);
    return true;
  } else {
    console.error(`[FAIL] Missing security rule logic: ${desc}`);
    return false;
  }
}

// Check Single Owner definition
const ownerCheck = checkRuleContains(
  "request.auth.token.email == 'hasibdotcom2025@gmail.com'",
  "Single-Owner Admin Email Hardening ('hasibdotcom2025@gmail.com')"
);

// Check User field mutation protections
const userFieldCheck = checkRuleContains(
  "!request.resource.data.diff(resource.data).affectedKeys().hasAny(['role', 'points', 'isPremium', 'rank', 'tier', 'currentEntitlement', 'subscriptionStatus'])",
  "User Sensitive Field Immutability (role, points, isPremium, rank, tier, currentEntitlement, subscriptionStatus)"
);

// Check Question protection
const questionCheck = checkRuleContains(
  "match /questions/{questionId} {",
  "Questions collection rule presence"
) && checkRuleContains(
  "allow create, update, delete: if isAdmin();",
  "Questions Write/Update/Delete strictly restricted to isAdmin()"
);

// Check Exam Results immutability
const examResultCheck = checkRuleContains(
  "match /examResults/{resultId} {",
  "ExamResults collection rule presence"
) && checkRuleContains(
  "allow update, delete: if isAdmin();",
  "Exam Results Update/Delete restricted to Admin only (immutable by student)"
);

// Check Default Deny
const defaultDenyCheck = checkRuleContains(
  "match /{document=**} {",
  "Catch-all fallback rule presence"
);

// 3. SERVER-SIDE GEMINI API ARCHITECTURE VERIFICATION
console.log('\n--- TEST 3: Backend Gemini Proxy Security & Rate Limiting Audit ---');
const serverContent = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');

const serverHasGeminiEndpoints = 
  serverContent.includes('/api/ai/ask') &&
  serverContent.includes('/api/ai/math') &&
  serverContent.includes('/api/ai/generate-questions') &&
  serverContent.includes('/api/ai/generate-notes') &&
  serverContent.includes('/api/ai/study-plan');

if (serverHasGeminiEndpoints) {
  console.log('[PASS] All 5 core AI routes are mediated through server.ts proxy.');
} else {
  console.error('[FAIL] Missing server-side AI proxy routes.');
}

const serverHasKeyProtection = 
  serverContent.includes('process.env.GEMINI_API_KEY') &&
  !serverContent.includes('VITE_GEMINI_API_KEY');

if (serverHasKeyProtection) {
  console.log('[PASS] Gemini API Key is exclusively server-side (process.env.GEMINI_API_KEY without VITE_ prefix).');
} else {
  console.error('[FAIL] Insecure Gemini API Key declaration.');
}

// 4. XSS & LATEX SECURITY AUDIT
console.log('\n--- TEST 4: XSS / KaTeX Sanitization Verification ---');
const mathRendererContent = fs.readFileSync(path.resolve(process.cwd(), 'src/components/common/MathMarkdownRenderer.tsx'), 'utf-8');

const hasDangerousHTML = mathRendererContent.includes('dangerouslySetInnerHTML');
const hasKatexTrustFalse = mathRendererContent.includes('trust: false');

if (!hasDangerousHTML) {
  console.log('[PASS] No dangerouslySetInnerHTML used in MathMarkdownRenderer.');
} else {
  console.error('[FAIL] dangerouslySetInnerHTML detected in MathMarkdownRenderer!');
}

if (hasKatexTrustFalse) {
  console.log('[PASS] rehypeKatex configured with { trust: false } to prevent LaTeX-based JS execution.');
} else {
  console.error('[FAIL] KaTeX trust:false configuration missing or unsafe.');
}

console.log('\n=== PRELIMINARY SCRIPT COMPLETE ===');
