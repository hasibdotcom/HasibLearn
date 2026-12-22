import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import nodemailer from 'nodemailer';
import { createFirebasePersistenceAdapter, resolveContentTypeByFileName } from './server/firebasePersistence';
import dotenv from 'dotenv';
import { initializeApp as initAdminApp, cert as adminCert, getApps as getAdminApps, App as AdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuthSdk, Auth as AdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestoreSdk, Firestore as AdminFirestore } from 'firebase-admin/firestore';
import { SEED_UNIVERSAL_FORMATS } from './src/data/seedUniversalFormats';
import { createEnterpriseSecurityState, registerEnterpriseAdminRoutes } from './server/adminEnterpriseRoutes';
import { syncAllBcsQuestionsAcrossApp } from './server/bcsCrossAppSync';

dotenv.config();

export function resolveServerPort(
  customEnv: Record<string, string | undefined> = process.env,
  customArgv: string[] = process.argv
): { port: number; reason: string } {
  // 1. Explicit CLI argument (--port <n>) has top priority
  const portArgIdx = customArgv.indexOf('--port');
  if (portArgIdx !== -1 && customArgv[portArgIdx + 1]) {
    const cliPort = Number(customArgv[portArgIdx + 1]);
    if (!isNaN(cliPort) && cliPort > 0) {
      return { port: cliPort, reason: `CLI argument --port ${cliPort}` };
    }
  }

  const envPort = customEnv.PORT ? Number(customEnv.PORT) : NaN;
  const nginxPort = customEnv.NGINX_PORT ? Number(customEnv.NGINX_PORT) : NaN;
  const defaultAppPort = customEnv.DEFAULT_APP_PORT ? Number(customEnv.DEFAULT_APP_PORT) : 3000;

  // 2. Detection of reverse proxy container conflict (e.g. AI Studio preview with Nginx)
  // If NGINX_PORT is set and equals customEnv.PORT, Express cannot bind to NGINX_PORT without EADDRINUSE conflict.
  if (!isNaN(nginxPort) && !isNaN(envPort) && envPort === nginxPort) {
    return {
      port: defaultAppPort,
      reason: `Reverse proxy detected on port ${nginxPort}; binding upstream Express to DEFAULT_APP_PORT (${defaultAppPort})`,
    };
  }

  // 3. Render, Cloud Run, Railway, Heroku, or standard production hosting
  // Platform-provided process.env.PORT MUST take precedence
  if (!isNaN(envPort) && envPort > 0) {
    return {
      port: envPort,
      reason: `Platform environment PORT (${envPort})`,
    };
  }

  // 4. Local development fallback
  return {
    port: 3000,
    reason: 'Local development fallback (3000)',
  };
}

const { port: PORT, reason: PORT_REASON } = resolveServerPort();
const app = express();
app.set('trust proxy', 1);

// Temporary Safe Diagnostic Logger for Meta Crawler Routes (runs before all middleware/routes)
const META_CRAWLER_DIAG_PATHS = new Set(['/data-deletion', '/privacy', '/privacy-policy', '/terms']);
app.use((req, res, next) => {
  const normalizedPath = (req.path || '/').replace(/\/+$/, '').toLowerCase() || '/';
  if (!META_CRAWLER_DIAG_PATHS.has(normalizedPath)) {
    return next();
  }
  const userAgent = req.get('user-agent') || '';
  res.on('finish', () => {
    console.log(
      JSON.stringify({
        tag: 'META_CRAWLER_DIAG',
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl,
        userAgent,
        status: res.statusCode,
      })
    );
  });
  return next();
});

// Production & Capacitor CORS Middleware
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const envOriginList = [
    ...(process.env.ALLOWED_ORIGINS || '').split(','),
    process.env.RENDER_EXTERNAL_URL || '',
    process.env.APP_URL || '',
    process.env.PUBLIC_APP_URL || '',
  ]
    .map((o) => {
      try {
        return o.trim() ? new URL(o.trim()).origin.toLowerCase() : '';
      } catch {
        return '';
      }
    })
    .filter(Boolean);

  const exactTrustedOrigins = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    'https://hasib-learn.web.app',
    'https://hasib-learn.firebaseapp.com',
    'https://hasiblearn.web.app',
    'https://hasiblearn.firebaseapp.com',
    'https://hasiblearnbd.web.app',
    'https://hasiblearnbd.firebaseapp.com',
    ...envOriginList,
  ]);

  const isPrivateLanIp = (host: string): boolean => {
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    const m172 = host.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
    if (m172) {
      const secondOctet = Number(m172[1]);
      return secondOctet >= 16 && secondOctet <= 31;
    }
    return false;
  };

  // Strict origin parser — never relies on loose substring or wildcard suffix matching
  const isAllowedOrigin = (orig?: string): boolean => {
    if (!orig) return true;
    let parsed: URL;
    try {
      parsed = new URL(orig.trim());
    } catch {
      return false;
    }

    const scheme = parsed.protocol.toLowerCase();
    if (!['http:', 'https:', 'capacitor:', 'ionic:'].includes(scheme)) {
      return false;
    }

    const normalizedOrigin = `${scheme}//${parsed.host.toLowerCase()}`;
    if (exactTrustedOrigins.has(normalizedOrigin)) {
      return true;
    }

    const hostname = parsed.hostname.toLowerCase();
    const requestHost = typeof req.headers.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
    if (requestHost && parsed.host.toLowerCase() === requestHost && (scheme === 'https:' || hostname === 'localhost' || hostname === '127.0.0.1')) {
      return true;
    }

    // Localhost, Android emulator loopback (10.0.2.2), and non-production private LAN dev
    if (
      (scheme === 'http:' || scheme === 'https:') &&
      (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '10.0.2.2')
    ) {
      return true;
    }
    if (!isProduction() && (scheme === 'http:' || scheme === 'https:') && isPrivateLanIp(hostname)) {
      return true;
    }

    // Strictly scoped HTTPS hostnames for HasibLearn Render & AI Studio Preview
    if (scheme === 'https:') {
      if (/^hasib-?learn(?:-[a-z0-9-]+)?\.onrender\.com$/.test(hostname)) {
        return true;
      }
      if (/^ais-(?:dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(hostname)) {
        return true;
      }
      if (
        hostname === 'aistudio.google.com' ||
        hostname.endsWith('.aistudio.google.com') ||
        hostname.endsWith('.scf.usercontent.goog') ||
        hostname.endsWith('.googleusercontent.com')
      ) {
        return true;
      }
    }

    return false;
  };

  if (origin) {
    if (isAllowedOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Vary', 'Origin');
      if (req.method === 'OPTIONS') {
        return res.status(403).json({ error: 'অননুমোদিত অরিজিন (CORS Blocked)।' });
      }
      return next();
    }
  } else {
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control, Pragma, Expires'
  );
  res.setHeader('Access-Control-Max-Age', '86400');

  // Fast return for preflight OPTIONS requests
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  next();
});

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// In-Memory Rate Limiting for API routes to prevent DoS/Abuse
interface RateLimitRecord {
  count: number;
  resetTime: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

// ============================================================================
// 🔒 PRODUCTION-GRADE PERSISTENT, CONCURRENCY-SAFE OTP SECURITY ARCHITECTURE
// ============================================================================
export type OtpPurpose = 'signup' | 'login' | 'recovery' | 'password_reset' | 'phone_change' | 'email_verify' | 'social_login_otp' | 'social_email_link' | 'admin_grant';

export interface StoredOtpSession {
  docId: string;
  hashedCode: string;
  salt: string;
  expiresAt: number;        // Epoch ms (server timestamp + 5 mins)
  attempts: number;         // 0 to 5
  consumed: boolean;        // true once verified and consumed
  consumedAt?: number;
  verified: boolean;
  verifiedAt?: number;
  purpose: OtpPurpose;
  identifier: string;       // normalized email or phone
  method: 'email' | 'phone';
  rollNumber?: string;
  createdAt: number;
  updatedAt: string;
  verificationToken?: string;
}

export interface StoredOtpRateLimit {
  rateKey: string;
  lastRequestedAt: number;
  windowStart: number;
  requestCount: number;
  updatedAt: string;
}

// Server pepper is initialized right after DATA_DIR is resolved so generated keys persist across restarts.


// Phone, Email, and Identifier Normalizers with Bulletproof Mobile/IME Support
function toEnglishDigits(str?: string): string {
  if (!str || typeof str !== 'string') return '';
  const bengaliToEnglish: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return str.replace(/[০-৯]/g, (digit) => bengaliToEnglish[digit] || digit);
}

function cleanInvisibleChars(str?: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/[\u200B-\u200D\uFEFF\u00A0\u3000\u202F\u205F\u2000-\u200A]/g, (char) =>
      char === '\u00A0' || char === '\u3000' || char === '\u202F' || char === '\u205F' ? ' ' : ''
    )
    .trim();
}

function normalizeEmail(email?: string): string {
  if (!email || typeof email !== 'string') return '';
  const cleaned = cleanInvisibleChars(email);
  return cleaned.replace(/\s+/g, '').toLowerCase();
}

function normalizePhoneNumber(raw: string): string {
  if (!raw) return '';
  const english = toEnglishDigits(cleanInvisibleChars(raw));
  let cleaned = english.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('00880')) {
    cleaned = '+' + cleaned.slice(2);
  } else if (cleaned.startsWith('880')) {
    cleaned = '+' + cleaned;
  } else if (cleaned.startsWith('01') && cleaned.length === 11) {
    cleaned = '+88' + cleaned;
  }
  return cleaned;
}

function normalizeIdentifier(raw: string): string {
  if (!raw) return '';
  const cleaned = cleanInvisibleChars(raw);
  if (cleaned.includes('@')) {
    return normalizeEmail(cleaned);
  }
  return normalizePhoneNumber(cleaned);
}

// 🏷️ Strict Roll Number Normalizer & Validator
function normalizeRollNumber(roll?: string): string {
  if (!roll || typeof roll !== 'string') return '';
  let cleaned = toEnglishDigits(cleanInvisibleChars(roll))
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .toUpperCase()
    .replace(/\s+/g, '');

  if (!cleaned) return '';

  if (!cleaned.startsWith('HL-') && /^\d+$/.test(cleaned)) {
    cleaned = `HL-${cleaned.padStart(6, '0')}`;
  } else if (/^HL\d+$/.test(cleaned)) {
    cleaned = `HL-${cleaned.slice(2)}`;
  }
  return cleaned;
}

function isValidRollNumber(roll?: string): boolean {
  if (!roll || typeof roll !== 'string') return false;
  const cleaned = normalizeRollNumber(roll);
  if (cleaned.length < 3 || cleaned.length > 25) return false;
  // Allow uppercase letters, digits, and hyphens (standard roll identifier, e.g. HL-123456, HL-000001, ROLL-101)
  if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(cleaned)) return false;
  return true;
}

// Comprehensive resolver for permanent Roll Number across all possible Phase-1 field variants
function extractRollNumberFromUserData(data: any): string {
  if (!data || typeof data !== 'object') return '';
  const candidate =
    data.rollNumber ||
    data.roll_number ||
    data.permanentRoll ||
    data.permanent_roll ||
    data.roll ||
    data.studentRoll ||
    data.student_roll ||
    data.rollNo ||
    data.roll_no ||
    data.userRoll ||
    data.user_roll ||
    data.assignedRoll ||
    data.assigned_roll ||
    '';
  if (typeof candidate === 'string' && candidate.trim()) {
    const norm = normalizeRollNumber(candidate);
    if (isValidRollNumber(norm)) return norm;
  }
  return '';
}

// Ephemeral / Local Read-Write Cache Directory (Permanent cloud data lives in Firebase Storage + Firestore)
const RESOLVED_DATA_DIR =
  process.env.PERSISTENT_DATA_PATH ||
  process.env.RENDER_DISK_PATH ||
  process.env.DATA_DIR ||
  path.join(process.cwd(), 'data');

let DATA_DIR = RESOLVED_DATA_DIR;
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.accessSync(DATA_DIR, fs.constants.R_OK | fs.constants.W_OK);
} catch {
  DATA_DIR = path.join(os.tmpdir(), 'hasiblearn_cache');
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {}
}

const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {}
}

function atomicWriteFileSync(filePath: string, data: string): void {
  const tempPath = `${filePath}.tmp.${Date.now()}.${crypto.randomBytes(3).toString('hex')}`;
  try {
    fs.writeFileSync(tempPath, data, 'utf8');
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch {}
    fs.writeFileSync(filePath, data, 'utf8');
  }
}

const SERVER_PEPPER_FILE = path.join(DATA_DIR, '.server_pepper');

function resolvePersistentServerPepper(): string {
  const envPepper = (process.env.OTP_SERVER_PEPPER || '').trim();
  if (envPepper) return envPepper;
  try {
    if (fs.existsSync(SERVER_PEPPER_FILE)) {
      const existing = fs.readFileSync(SERVER_PEPPER_FILE, 'utf8').trim();
      if (existing.length >= 32) {
        return existing;
      }
    }
  } catch {}
  const generated = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(SERVER_PEPPER_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  } catch (err: any) {
    console.warn('[HasibLearn Security Notice] Could not persist .server_pepper:', err?.message);
  }
  return generated;
}

const OTP_SERVER_PEPPER = resolvePersistentServerPepper();

const enterpriseSecurityState = createEnterpriseSecurityState(DATA_DIR, atomicWriteFileSync);

const ROLL_COUNTER_FILE = path.join(DATA_DIR, 'roll_counter.json');
const USERS_DB_FILE = path.join(DATA_DIR, 'users.json');

function getDefaultAvatarForGenderServer(gender?: string | null, seed?: string | null): string {
  const g = typeof gender === 'string' ? gender.trim().toLowerCase() : '';
  if (!g) return '';
  const isFemale =
    g.includes('মহিলা') || g.includes('মেয়ে') || g.includes('female') || g.includes('girl');
  const isMale =
    !isFemale && (g.includes('পুরুষ') || g.includes('ছেলে') || g.includes('male') || g.includes('boy'));
  if (!isFemale && !isMale) return '';
  const s = (seed || 'hasiblearn').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  const index = (hash % 5) + 1;
  return isFemale ? `/assets/avatars/girl-${index}.jpg` : `/assets/avatars/boy-${index}.jpg`;
}

interface StoredUser {
  id: string;
  uid: string;
  rollNumber: string;
  name: string;
  email: string;
  phone: string;
  phoneNumber?: string;
  role: 'student' | 'teacher' | 'admin';
  status?: 'active' | 'suspended' | string;
  teacherStatus?: 'active' | 'suspended' | 'revoked' | 'none' | string;
  canDirectPublish?: boolean;
  teacherApprovedAt?: string;
  teacherApprovedBy?: string;
  teacherRevokedAt?: string;
  teacherRevokedBy?: string;
  teacherSuspendedAt?: string;
  teacherSubjects?: string;
  teacherInstitution?: string;
  teacherTitleBn?: string;
  experienceYears?: number;
  bio?: string;
  upazila?: string;
  district?: string;
  division?: string;
  capitalCity?: string;
  country?: string;
  address?: string;
  gender?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  restoredAt?: string;
  restoredBy?: string;
  provider: string;
  classLevel: string;
  targetExam: string;
  institution?: string;
  isPremium?: boolean;
  tier?: string;
  subscriptionStatus?: string;
  currentEntitlement?: string;
  entitlementExpiry?: string;
  photoURL?: string;
  avatarUrl?: string;
  dateOfBirth?: string;
  department?: string;
  preferredSubjects?: string[];
  preferredLanguage?: string;
  learningGoal?: string;
  showOnPublicLeaderboard?: boolean;
  points: number;
  rank: number;
  streakDays: number;
  examsTaken: number;
  questionsSolved: number;
  avgAccuracy: number;
  joinedDate: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
  passwordHash?: string;
  passwordSalt?: string;
}

// 🔐 Production-Grade Cryptographically Secure Password Hashing & Verification (scrypt + 256-bit salt)
const SCRYPT_OPTIONS = {
  N: 16384, // CPU/memory cost parameter (standard OWASP/NIST recommendation)
  r: 8,     // Block size parameter
  p: 1,     // Parallelization parameter
  maxmem: 64 * 1024 * 1024,
};

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const chosenSalt = salt || crypto.randomBytes(32).toString('hex');
  const hash = crypto.scryptSync(password, chosenSalt, 64, SCRYPT_OPTIONS).toString('hex');
  return { hash, salt: chosenSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    // 1. Verify with production-hardened scrypt options
    const derivedHash = crypto.scryptSync(password, salt, 64, SCRYPT_OPTIONS);
    const storedBuffer = Buffer.from(hash, 'hex');
    if (derivedHash.length === storedBuffer.length && crypto.timingSafeEqual(derivedHash, storedBuffer)) {
      return true;
    }
    // 2. Backward compatibility fallback for default Node.js scrypt parameters
    const legacyHash = crypto.scryptSync(password, salt, 64);
    if (legacyHash.length === storedBuffer.length && crypto.timingSafeEqual(legacyHash, storedBuffer)) {
      return true;
    }
    return false;
  } catch (err) {
    console.error('Password verification error:', err);
    return false;
  }
}

function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Please enter a password.' };
  }
  if (/\s/.test(password)) {
    return { valid: false, error: 'Password cannot contain spaces.' };
  }
  if (password.length < 8) {
    return {
      valid: false,
      error: 'Password must be more than 6 characters (at least 8 characters long).',
    };
  }
  if (password.length > 64) {
    return { valid: false, error: 'Password must be at most 64 characters long.' };
  }
  if (
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9\s]/.test(password)
  ) {
    return {
      valid: false,
      error:
        'Password must be strong: include at least 1 uppercase letter (A-Z), 1 lowercase letter (a-z), 1 number (0-9), and 1 special symbol (!@#$%).',
    };
  }
  return { valid: true };
}

// Never expose passwordHash, passwordSalt, OTP, or secret tokens in API / DB responses
function sanitizeUserForResponse<T extends StoredUser>(user: T): any {
  if (!user) return null;
  const sanitized: any = { ...user };
  delete sanitized.passwordHash;
  delete sanitized.passwordSalt;
  delete sanitized.password_hash;
  delete sanitized.password_salt;
  delete sanitized.otp;
  delete sanitized.otpCode;
  delete sanitized.otp_code;
  delete sanitized.rawOtp;
  delete sanitized.verificationToken;
  delete sanitized.resetToken;
  delete sanitized.pepper;
  delete sanitized.secret;
  return sanitized;
}

// Authoritative Admin Setup Key from Environment (NEVER hardcoded in source code)
const ADMIN_INITIAL_KEY = (process.env.ADMIN_INITIAL_KEY || '').trim();

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
}

function getStoredUsers(): StoredUser[] {
  if (isProduction()) {
    // In production, refuse local disk authentication fallback
    return [];
  }
  try {
    if (fs.existsSync(USERS_DB_FILE)) {
      const content = fs.readFileSync(USERS_DB_FILE, 'utf8');
      const data = JSON.parse(content);
      if (Array.isArray(data) && data.length > 0) {
        let modified = false;
        for (const u of data) {
          // Normalize legacy field names if present
          const existingHash = u.passwordHash || (u as any).password_hash || (u as any).newPasswordHash;
          const existingSalt = u.passwordSalt || (u as any).password_salt;

          if (existingHash && !u.passwordHash) {
            u.passwordHash = existingHash;
            modified = true;
          }
          if (existingSalt && !u.passwordSalt) {
            u.passwordSalt = existingSalt;
            modified = true;
          }

          if ((!u.passwordHash || !u.passwordSalt) && ADMIN_INITIAL_KEY) {
            const h = hashPassword(ADMIN_INITIAL_KEY);
            u.passwordHash = h.hash;
            u.passwordSalt = h.salt;
            modified = true;
          }

          // Authoritatively normalize 5 platform admin emails
          const normEmail = (u.email || '').trim().toLowerCase();
          if (
            normEmail === 'hasibdotcom2025@gmail.com' ||
            normEmail === 'hasiburrahman839089@gmail.com' ||
            normEmail === 'hasibbhaiadmin@gmail.com' ||
            normEmail === 'hasibdotcomadmin@gmail.com' ||
            normEmail === 'hasiblearnsupport@gmail.com'
          ) {
            if (u.role !== 'admin' || !u.isPremium) {
              u.role = 'admin';
              u.isPremium = true;
              modified = true;
            }
          }

          // Authoritatively preserve permanent Roll Number
          const existingRoll = extractRollNumberFromUserData(u);
          if (existingRoll && u.rollNumber !== existingRoll) {
            u.rollNumber = existingRoll;
            modified = true;
          }
          if ((!u.rollNumber || u.rollNumber === '') && (normEmail === 'hasibdotcom2025@gmail.com' || u.id === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
            u.rollNumber = 'HL-000001';
            modified = true;
          }
          const dummyPhones = new Set(['+8801799112233', '+8801700998877', '01700000001', '+8801700000001']);
          if (dummyPhones.has(u.phone || '') || dummyPhones.has(u.phoneNumber || '')) {
            u.phone = '';
            u.phoneNumber = '';
            modified = true;
          }
        }
        // Remove legacy synthetic test account from local store so admin counts stay 100% real
        const filteredData = data.filter((u) => u.id !== 'usr_test_hl_001' && u.uid !== 'usr_test_hl_001');
        if (filteredData.length !== data.length) modified = true;
        if (modified) saveStoredUsers(filteredData);
        return filteredData;
      }
    }
  } catch (e) {
    console.error('Error reading users DB:', e);
  }

  // Default seed with Super Admin HL-000001 only (zero fake student accounts)
  const adminPwdInfo = ADMIN_INITIAL_KEY ? hashPassword(ADMIN_INITIAL_KEY) : { hash: '', salt: '' };

  const defaultAdmin: StoredUser = {
    id: 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2',
    uid: 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2',
    rollNumber: 'HL-000001',
    name: 'হাসিবুল হাসান (Admin)',
    email: 'hasibdotcom2025@gmail.com',
    phone: '',
    phoneNumber: '',
    role: 'admin',
    provider: 'otp',
    classLevel: 'সকল শ্রেণি',
    targetExam: 'সকল পরীক্ষা',
    institution: 'Hasib Learn Admin HQ',
    isPremium: true,
    points: 0,
    rank: 0,
    streakDays: 0,
    examsTaken: 0,
    questionsSolved: 0,
    avgAccuracy: 0,
    joinedDate: '০১ জানুয়ারি ২০২৫',
    createdAt: new Date('2025-01-01').toISOString(),
    updatedAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    passwordHash: adminPwdInfo.hash,
    passwordSalt: adminPwdInfo.salt,
  };

  const initialUsers = [defaultAdmin];
  saveStoredUsers(initialUsers);
  return initialUsers;
}

function saveStoredUsers(users: StoredUser[]) {
  if (isProduction()) {
    // In production, do not write credentials to local disk
    return;
  }
  try {
    atomicWriteFileSync(USERS_DB_FILE, JSON.stringify(users, null, 2));
  } catch (e) {
    console.error('Failed to write users DB:', e);
  }
}

// Firebase Admin SDK state & lazy initializer
let adminAuthInstance: AdminAuth | null = null;
let adminAppInstance: AdminApp | null = null;
let adminFirestoreInstance: AdminFirestore | null = null;

function parseServiceAccount(raw?: string): any | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. If it is a file path
  try {
    if (fs.existsSync(trimmed)) {
      const content = fs.readFileSync(trimmed, 'utf8');
      return JSON.parse(content);
    }
  } catch {}

  // 2. If it is JSON directly
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {}
  }

  // 3. If it is base64-encoded JSON
  try {
    const decoded = Buffer.from(trimmed, 'base64').toString('utf8');
    if (decoded.trim().startsWith('{')) {
      return JSON.parse(decoded);
    }
  } catch {}

  return null;
}

interface FirebaseAppletConfigFile {
  projectId?: string;
  apiKey?: string;
  authDomain?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfigFile {
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (err: any) {
    console.warn('[HasibLearn Server] Failed to read firebase-applet-config.json:', err?.message);
  }
  return {};
}

function getAdminApp(): AdminApp | null {
  if (adminAppInstance) return adminAppInstance;

  try {
    const apps = getAdminApps();
    if (apps.length > 0) {
      adminAppInstance = apps[0];
      return adminAppInstance;
    }

    const appletCfg = loadFirebaseAppletConfig();
    const cfgProjectId =
      appletCfg.projectId && appletCfg.projectId !== 'remixed-project-id'
        ? appletCfg.projectId
        : '';
    const envProjectId = (process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
    const useViteEnvOverrides = Boolean(envProjectId && cfgProjectId && envProjectId === cfgProjectId);

    const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT;
    const saObj = parseServiceAccount(rawSa) || (
      process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
        ? {
            project_id: cfgProjectId || (useViteEnvOverrides ? envProjectId : '') || 'hasiblearnbd',
            client_email: process.env.FIREBASE_CLIENT_EMAIL,
            private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
          }
        : null
    );

    const targetProjectId =
      (saObj && (saObj.project_id || saObj.projectId)) ||
      cfgProjectId ||
      (useViteEnvOverrides ? envProjectId : '') ||
      'hasiblearnbd';
    const targetBucket = (
      process.env.FIREBASE_STORAGE_BUCKET ||
      appletCfg.storageBucket ||
      (useViteEnvOverrides ? process.env.VITE_FIREBASE_STORAGE_BUCKET : '') ||
      `${targetProjectId}.firebasestorage.app`
    ).replace(/^gs:\/\//, '').replace(/^["']|["']$/g, '').trim();

    if (saObj) {
      adminAppInstance = initAdminApp({
        credential: adminCert(saObj),
        projectId: targetProjectId,
        storageBucket: targetBucket,
      });
      console.info(`[HasibLearn Server] Firebase Admin SDK initialized for project: ${targetProjectId} (bucket: ${targetBucket})`);
      return adminAppInstance;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
      adminAppInstance = initAdminApp({ projectId: targetProjectId, storageBucket: targetBucket });
      console.info(`[HasibLearn Server] Firebase Admin SDK initialized with GOOGLE_APPLICATION_CREDENTIALS for project: ${targetProjectId} (bucket: ${targetBucket})`);
      return adminAppInstance;
    }

    if (cfgProjectId) {
      adminAppInstance = initAdminApp({ projectId: targetProjectId, storageBucket: targetBucket });
      console.info(`[HasibLearn Server] Firebase Admin SDK initialized with ADC for project: ${targetProjectId} (bucket: ${targetBucket})`);
      return adminAppInstance;
    }
  } catch (err: any) {
    console.warn('[HasibLearn Server] Firebase Admin SDK initialization note:', err.message);
  }

  return null;
}

function getAdminAuth(): AdminAuth | null {
  if (adminAuthInstance) return adminAuthInstance;
  const app = getAdminApp();
  if (app) {
    adminAuthInstance = getAdminAuthSdk(app);
    return adminAuthInstance;
  }
  return null;
}

function getAdminFirestore(): AdminFirestore | null {
  if (adminFirestoreInstance) return adminFirestoreInstance;
  const app = getAdminApp();
  if (app) {
    const appletCfg = loadFirebaseAppletConfig();
    const dbId = (
      process.env.FIREBASE_DATABASE_ID ||
      appletCfg.firestoreDatabaseId ||
      (process.env.VITE_FIREBASE_PROJECT_ID === appletCfg.projectId ? process.env.VITE_FIREBASE_DATABASE_ID : '') ||
      ''
    ).trim();
    adminFirestoreInstance =
      dbId && dbId !== '(default)' && dbId !== 'remixed-firestore-database-id'
        ? getAdminFirestoreSdk(app, dbId)
        : getAdminFirestoreSdk(app);
    return adminFirestoreInstance;
  }
  return null;
}

const firebasePersistence = createFirebasePersistenceAdapter({
  getAdminApp,
  getAdminFirestore,
  dataDir: DATA_DIR,
  uploadsDir: UPLOADS_DIR,
  atomicWriteFileSync,
});

// ============================================================================
// 🛡️ Firestore Quota Circuit Breaker & Short-TTL In-Memory Read Caches
// ============================================================================
const FIRESTORE_QUOTA_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes
const USER_LOOKUP_CACHE_TTL_MS = 45 * 1000; // 45 seconds
const MERGED_SNAPSHOT_CACHE_TTL_MS = 45 * 1000; // 45 seconds

let firestoreQuotaCooldownUntil = 0;
let lastFirestoreQuotaLogAt = 0;

function isFirestoreQuotaError(err: any): boolean {
  if (!err) return false;
  const code = err?.code;
  const msg = String(err?.message || err || '');
  return (
    code === 8 ||
    code === 7 ||
    code === 'resource-exhausted' ||
    code === 'permission-denied' ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('Quota exceeded') ||
    msg.includes('PERMISSION_DENIED')
  );
}

function isFirestoreQuotaCooldownActive(): boolean {
  return Date.now() < firestoreQuotaCooldownUntil;
}

function handleFirestoreReadError(context: string, err: any): void {
  if (isFirestoreQuotaError(err)) {
    const now = Date.now();
    firestoreQuotaCooldownUntil = now + FIRESTORE_QUOTA_COOLDOWN_MS;
    if (now - lastFirestoreQuotaLogAt > FIRESTORE_QUOTA_COOLDOWN_MS) {
      lastFirestoreQuotaLogAt = now;
      console.warn(
        `[${context}] Firestore unavailable (${err?.code || 'quota/iam'}). Serving from hydrated in-memory/local cache for 3 minutes.`
      );
    }
    return;
  }
  console.warn(`[${context}] Firestore query warning:`, err?.message || err);
}

const userLookupCache = new Map<string, { user: StoredUser; expiresAt: number }>();
let firestoreUsersSnapshotCache: { docs: StoredUser[]; expiresAt: number } | null = null;
let firestoreTeacherAppsSnapshotCache: { docs: any[]; expiresAt: number } | null = null;
let firestoreExamsSnapshotCache: { docs: any[]; expiresAt: number } | null = null;

function cacheUserLookup(user: StoredUser | null | undefined): void {
  if (!user) return;
  const expiresAt = Date.now() + USER_LOOKUP_CACHE_TTL_MS;
  const clone = { ...user };
  const uid = (clone.uid || '').trim();
  const id = (clone.id || '').trim();
  const roll = (clone.rollNumber || '').trim().toUpperCase();
  const email = (clone.email || '').trim().toLowerCase();
  const phone1 = (clone.phone || '').trim();
  const phone2 = (clone.phoneNumber || '').trim();

  if (uid) userLookupCache.set(`uid:${uid}`, { user: clone, expiresAt });
  if (id && id !== uid) userLookupCache.set(`uid:${id}`, { user: clone, expiresAt });
  if (roll) userLookupCache.set(`roll:${roll}`, { user: clone, expiresAt });
  if (email) userLookupCache.set(`email:${email}`, { user: clone, expiresAt });
  if (phone1) userLookupCache.set(`phone:${phone1}`, { user: clone, expiresAt });
  if (phone2 && phone2 !== phone1) userLookupCache.set(`phone:${phone2}`, { user: clone, expiresAt });
}

function getCachedUserLookup(key: string): StoredUser | null {
  const entry = userLookupCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt > Date.now() || isFirestoreQuotaCooldownActive()) {
    return { ...entry.user };
  }
  return null;
}

function invalidateUserLookupCaches(userOrUid?: Partial<StoredUser> | string | null): void {
  if (!userOrUid) {
    userLookupCache.clear();
    firestoreUsersSnapshotCache = null;
    return;
  }
  if (typeof userOrUid === 'string') {
    userLookupCache.delete(`uid:${userOrUid.trim()}`);
  } else {
    const uid = (userOrUid.uid || userOrUid.id || '').trim();
    const roll = (userOrUid.rollNumber || '').trim().toUpperCase();
    const email = (userOrUid.email || '').trim().toLowerCase();
    const phone = (userOrUid.phone || userOrUid.phoneNumber || '').trim();
    if (uid) userLookupCache.delete(`uid:${uid}`);
    if (roll) userLookupCache.delete(`roll:${roll}`);
    if (email) userLookupCache.delete(`email:${email}`);
    if (phone) userLookupCache.delete(`phone:${phone}`);
  }
  if (firestoreUsersSnapshotCache) {
    firestoreUsersSnapshotCache.expiresAt = 0;
  }
}

// ============================================================================
// 🔒 Multi-Instance Persistent & Transaction-Safe OTP Storage Engine
// ============================================================================
const OTP_SESSIONS_FILE = path.join(DATA_DIR, 'auth_otp_sessions.json');
const OTP_RATE_LIMITS_FILE = path.join(DATA_DIR, 'otp_rate_limits.json');

// Helper function to hash OTP code with salt and server pepper
function hashOtpCode(code: string, salt: string): string {
  return crypto.createHash('sha256').update(`${code}:${salt}:${OTP_SERVER_PEPPER}`).digest('hex');
}

// Cryptographic constant-time OTP verification
function verifyOtpHash(inputCode: string, salt: string, storedHash: string): boolean {
  if (!inputCode || inputCode.length !== 6 || !/^\d{6}$/.test(inputCode)) return false;
  const testHash = hashOtpCode(inputCode, salt);
  const testBuffer = Buffer.from(testHash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');
  if (testBuffer.length !== storedBuffer.length) return false;
  return crypto.timingSafeEqual(testBuffer, storedBuffer);
}

function sanitizeOtpStoreKey(key: string): string {
  return key.replace(/[/\\#?]/g, '_');
}

function computeOtpDocId(purpose: OtpPurpose, identifier: string, rollNumber?: string): string {
  const normId = (identifier || '').trim().toLowerCase();
  const normRoll = (purpose === 'login' && rollNumber) ? rollNumber.trim().toUpperCase() : '';
  return crypto.createHash('sha256').update(`otp:${purpose}:${normId}:${normRoll}`).digest('hex');
}

function computeRateLimitDocId(purpose: OtpPurpose, identifier: string): string {
  const normId = (identifier || '').trim().toLowerCase();
  return crypto.createHash('sha256').update(`ratelimit:${purpose}:${normId}`).digest('hex');
}

// Local file store fallback for development / offline environments
function readLocalOtpSessions(): Record<string, StoredOtpSession> {
  try {
    if (fs.existsSync(OTP_SESSIONS_FILE)) {
      const raw = fs.readFileSync(OTP_SESSIONS_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (e) {}
  return {};
}

function saveLocalOtpSessions(data: Record<string, StoredOtpSession>): void {
  try {
    fs.writeFileSync(OTP_SESSIONS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {}
}

function readLocalRateLimits(): Record<string, StoredOtpRateLimit> {
  try {
    if (fs.existsSync(OTP_RATE_LIMITS_FILE)) {
      const raw = fs.readFileSync(OTP_RATE_LIMITS_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (e) {}
  return {};
}

function saveLocalRateLimits(data: Record<string, StoredOtpRateLimit>): void {
  try {
    fs.writeFileSync(OTP_RATE_LIMITS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {}
}

// Persistent, Multi-Instance Cooldown and Hourly Rate Limiting
async function checkAndApplyOtpRateLimits(
  purpose: OtpPurpose,
  identifier: string
): Promise<{ allowed: boolean; error?: string; statusCode?: number; waitSeconds?: number; waitMinutes?: number }> {
  const adminFs = getAdminFirestore();
  const rateKey = computeRateLimitDocId(purpose, identifier);
  const now = Date.now();

  if (adminFs) {
    try {
      return await adminFs.runTransaction(async (t) => {
        const ref = adminFs.collection('otp_rate_limits').doc(rateKey);
        const snap = await t.get(ref);
        let record: StoredOtpRateLimit = {
          rateKey,
          lastRequestedAt: 0,
          windowStart: now,
          requestCount: 0,
          updatedAt: new Date().toISOString(),
        };

        if (snap.exists) {
          record = snap.data() as StoredOtpRateLimit;
        } else {
          const localRate = readLocalRateLimits()[rateKey];
          if (localRate) {
            record = localRate;
          }
        }

        // 1. Cooldown Enforcement (55s buffer against 60s client timer drift)
        if (record.lastRequestedAt && now - record.lastRequestedAt < 55 * 1000) {
          const waitSeconds = Math.ceil((55 * 1000 - (now - record.lastRequestedAt)) / 1000);
          return {
            allowed: false,
            error: `অনুগ্রহ করে ${waitSeconds} সেকেন্ড অপেক্ষা করে পুনরায় ওটিপি রিকোয়েস্ট করুন।`,
            statusCode: 429,
            waitSeconds,
          };
        }

        // 2. Max 5 requests per 1-hour window
        let newWindowStart = record.windowStart || now;
        let newCount = record.requestCount || 0;

        if (!record.windowStart || now - record.windowStart >= 3600 * 1000) {
          newWindowStart = now;
          newCount = 1;
        } else {
          if (record.requestCount >= 5) {
            const waitMinutes = Math.ceil((record.windowStart + 3600 * 1000 - now) / 60000);
            return {
              allowed: false,
              error: `১ ঘণ্টার মধ্যে সর্বোচ্চ ৫ বার ওটিপি চাওয়া যাবে। অনুগ্রহ করে ${waitMinutes} মিনিট পর চেষ্টা করুন।`,
              statusCode: 429,
              waitMinutes,
            };
          }
          newCount = (record.requestCount || 0) + 1;
        }

        t.set(ref, {
          rateKey,
          lastRequestedAt: now,
          windowStart: newWindowStart,
          requestCount: newCount,
          updatedAt: new Date().toISOString(),
        });

        return { allowed: true };
      });
    } catch (err: any) {
      console.warn('[HasibLearn OTP RateLimit] Firestore transaction warning, using fallback:', err?.message);
    }
  }

  // Local fallback rate limiting
  const localStore = readLocalRateLimits();
  let record = localStore[rateKey] || {
    rateKey,
    lastRequestedAt: 0,
    windowStart: now,
    requestCount: 0,
    updatedAt: new Date().toISOString(),
  };

  if (record.lastRequestedAt && now - record.lastRequestedAt < 55 * 1000) {
    const waitSeconds = Math.ceil((55 * 1000 - (now - record.lastRequestedAt)) / 1000);
    return {
      allowed: false,
      error: `অনুগ্রহ করে ${waitSeconds} সেকেন্ড অপেক্ষা করে পুনরায় ওটিপি রিকোয়েস্ট করুন।`,
      statusCode: 429,
      waitSeconds,
    };
  }

  let newWindowStart = record.windowStart || now;
  let newCount = record.requestCount || 0;
  if (!record.windowStart || now - record.windowStart >= 3600 * 1000) {
    newWindowStart = now;
    newCount = 1;
  } else {
    if (record.requestCount >= 5) {
      const waitMinutes = Math.ceil((record.windowStart + 3600 * 1000 - now) / 60000);
      return {
        allowed: false,
        error: `১ ঘণ্টার মধ্যে সর্বোচ্চ ৫ বার ওটিপি চাওয়া যাবে। অনুগ্রহ করে ${waitMinutes} মিনিট পর চেষ্টা করুন।`,
        statusCode: 429,
        waitMinutes,
      };
    }
    newCount = (record.requestCount || 0) + 1;
  }

  localStore[rateKey] = {
    rateKey,
    lastRequestedAt: now,
    windowStart: newWindowStart,
    requestCount: newCount,
    updatedAt: new Date().toISOString(),
  };
  saveLocalRateLimits(localStore);
  return { allowed: true };
}

// Authoritative Session Creation with Immediate Resend Invalidation
async function createAndPersistOtpSession(params: {
  purpose: OtpPurpose;
  identifier: string;
  method: 'email' | 'phone';
  code: string;
  rollNumber?: string;
}): Promise<{ docId: string; expiresAt: number }> {
  const { purpose, identifier, method, rollNumber, code } = params;
  const adminFs = getAdminFirestore();
  const docId = computeOtpDocId(purpose, identifier, rollNumber);
  const now = Date.now();
  const expiresAt = now + 5 * 60 * 1000; // 5 minutes

  const salt = crypto.randomBytes(32).toString('hex');
  const hashedCode = hashOtpCode(code, salt);

  const sessionRecord: StoredOtpSession = {
    docId,
    hashedCode,
    salt,
    expiresAt,
    attempts: 0,
    consumed: false,
    verified: false,
    purpose,
    identifier: identifier.trim().toLowerCase(),
    method,
    rollNumber: rollNumber ? rollNumber.trim().toUpperCase() : undefined,
    createdAt: now,
    updatedAt: new Date().toISOString(),
  };

  if (adminFs) {
    try {
      // Atomically overwrite previous session with the new one -> instant resend invalidation
      await adminFs.collection('auth_otp_sessions').doc(docId).set(sessionRecord);
    } catch (fsErr: any) {
      console.warn('[HasibLearn OTP Store] Firestore write warning, using fallback:', fsErr?.message);
    }
  }

  // Also maintain local fallback
  const local = readLocalOtpSessions();
  local[docId] = sessionRecord;
  saveLocalOtpSessions(local);

  return { docId, expiresAt };
}

// Transaction-Safe Atomic OTP Verification & One-Time Consumption
async function verifyAndConsumeOtpAtomic(params: {
  purpose: OtpPurpose;
  identifier: string;
  code: string;
  rollNumber?: string;
  markVerifiedOnly?: boolean;
}): Promise<{
  success: boolean;
  error?: string;
  statusCode: number;
  record?: StoredOtpSession;
  verificationToken?: string;
  remainingAttempts?: number;
}> {
  const { purpose, identifier, code, rollNumber, markVerifiedOnly } = params;
  const cleanCode = (code || '').trim();

  if (!cleanCode || cleanCode.length !== 6 || !/^\d{6}$/.test(cleanCode)) {
    return { success: false, error: 'সঠিক ৬ সংখ্যার ওটিপি কোড প্রদান করুন।', statusCode: 400 };
  }

  const adminFs = getAdminFirestore();
  const docId = computeOtpDocId(purpose, identifier, rollNumber);
  const now = Date.now();

  if (adminFs) {
    try {
      return await adminFs.runTransaction(async (transaction) => {
        const docRef = adminFs.collection('auth_otp_sessions').doc(docId);
        const snap = await transaction.get(docRef);

        if (!snap.exists) {
          const localFallback = readLocalOtpSessions();
          if (localFallback[docId]) {
            throw new Error('FALLBACK_TO_LOCAL');
          }
          return {
            success: false,
            error: 'কোনো ওটিপি রিকোয়েস্ট পাওয়া যায়নি বা সেশন ইতিমধ্যে বাতিল হয়েছে। পুনরায় ওটিপি পাঠান।',
            statusCode: 400,
          };
        }

        const record = snap.data() as StoredOtpSession;

        // 1. Purpose Binding Check
        if (record.purpose !== purpose) {
          return {
            success: false,
            error: 'অবৈধ ওটিপি উদ্দেশ্য। অনুগ্রহ করে সংশ্লিষ্ট পাতা থেকে ওটিপি পাঠান।',
            statusCode: 403,
          };
        }

        // 2. Identity Binding Check
        const normId = identifier.trim().toLowerCase();
        if (record.identifier.toLowerCase() !== normId) {
          return {
            success: false,
            error: 'ওটিপি সেশনের তথ্যের সাথে অমিল রয়েছে।',
            statusCode: 403,
          };
        }

        if (rollNumber && record.rollNumber && record.rollNumber.toUpperCase() !== rollNumber.toUpperCase()) {
          return {
            success: false,
            error: 'রোল নম্বরের তথ্যের সাথে ওটিপি সেশনের অমিল রয়েছে।',
            statusCode: 403,
          };
        }

        // 3. Single-Use Enforcement: Check if already consumed
        if (record.consumed) {
          return {
            success: false,
            error: 'এই ওটিপি কোডটি ইতোমধ্যে ব্যবহৃত হয়েছে। নতুন ওটিপি গ্রহণ করুন।',
            statusCode: 400,
          };
        }

        // 4. Server-Authoritative 5-Minute Expiry
        if (now > record.expiresAt) {
          transaction.delete(docRef);
          return {
            success: false,
            error: 'ওটিপি কোডের মেয়াদ (৫ মিনিট) উত্তীর্ণ হয়েছে। পুনরায় নতুন ওটিপি পাঠান।',
            statusCode: 400,
          };
        }

        // 5. Max Attempts Verification (Already reached 5)
        if (record.attempts >= 5) {
          transaction.delete(docRef);
          return {
            success: false,
            error: 'অতিরিক্ত ৫ বার ভুল চেষ্টার কারণে ওটিপি বাতিল করা হয়েছে। নতুন ওটিপি নিন।',
            statusCode: 400,
          };
        }

        // 6. Cryptographic constant-time hash comparison
        const isMatch = verifyOtpHash(cleanCode, record.salt, record.hashedCode);

        if (!isMatch) {
          const newAttempts = (record.attempts || 0) + 1;
          if (newAttempts >= 5) {
            transaction.delete(docRef);
            return {
              success: false,
              error: 'অতিরিক্ত ৫ বার ভুল ওটিপি চেষ্টার কারণে সেশন বাতিল করা হয়েছে। নতুন ওটিপি নিন।',
              statusCode: 400,
              remainingAttempts: 0,
            };
          } else {
            transaction.update(docRef, {
              attempts: newAttempts,
              updatedAt: new Date().toISOString(),
            });
            const remaining = 5 - newAttempts;
            return {
              success: false,
              error: `ভুল ওটিপি কোড প্রদান করেছেন। আর ${remaining} বার চেষ্টা করতে পারবেন।`,
              statusCode: 400,
              remainingAttempts: remaining,
            };
          }
        }

        // 7. Successful Verification: Atomically consume or generate token
        if (markVerifiedOnly) {
          const verificationToken = `vtok_${crypto.randomBytes(24).toString('hex')}`;
          transaction.update(docRef, {
            verified: true,
            verificationToken,
            verifiedAt: now,
            updatedAt: new Date().toISOString(),
          });
          return {
            success: true,
            statusCode: 200,
            record,
            verificationToken,
          };
        } else {
          transaction.update(docRef, {
            consumed: true,
            consumedAt: now,
            verified: true,
            updatedAt: new Date().toISOString(),
          });
          return {
            success: true,
            statusCode: 200,
            record,
          };
        }
      });
    } catch (txErr: any) {
      console.warn('[HasibLearn OTP Verification] Firestore transaction notice, fallback to local check:', txErr?.message);
    }
  }

  // Local fallback verification
  const local = readLocalOtpSessions();
  const record = local[docId];

  if (!record) {
    return {
      success: false,
      error: 'কোনো ওটিপি রিকোয়েস্ট পাওয়া যায়নি বা সেশন ইতিমধ্যে বাতিল হয়েছে। পুনরায় ওটিপি পাঠান।',
      statusCode: 400,
    };
  }

  if (record.purpose !== purpose) {
    return { success: false, error: 'অবৈধ ওটিপি উদ্দেশ্য।', statusCode: 403 };
  }

  if (record.consumed) {
    return { success: false, error: 'এই ওটিপি কোডটি ইতোমধ্যে ব্যবহৃত হয়েছে। নতুন ওটিপি গ্রহণ করুন।', statusCode: 400 };
  }

  if (now > record.expiresAt) {
    delete local[docId];
    saveLocalOtpSessions(local);
    return { success: false, error: 'ওটিপি কোডের মেয়াদ (৫ মিনিট) উত্তীর্ণ হয়েছে। নতুন ওটিপি পাঠান।', statusCode: 400 };
  }

  if (record.attempts >= 5) {
    delete local[docId];
    saveLocalOtpSessions(local);
    return { success: false, error: 'অতিরিক্ত ৫ বার ভুল চেষ্টার কারণে ওটিপি বাতিল করা হয়েছে। নতুন ওটিপি নিন।', statusCode: 400 };
  }

  const isMatch = verifyOtpHash(cleanCode, record.salt, record.hashedCode);
  if (!isMatch) {
    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts >= 5) {
      delete local[docId];
      saveLocalOtpSessions(local);
      return { success: false, error: 'অতিরিক্ত ৫ বার ভুল ওটিপি চেষ্টার কারণে সেশন বাতিল করা হয়েছে। নতুন ওটিপি নিন।', statusCode: 400 };
    }
    record.updatedAt = new Date().toISOString();
    local[docId] = record;
    saveLocalOtpSessions(local);
    const remaining = 5 - record.attempts;
    return { success: false, error: `ভুল ওটিপি কোড প্রদান করেছেন। আর ${remaining} বার চেষ্টা করতে পারবেন।`, statusCode: 400, remainingAttempts: remaining };
  }

  if (markVerifiedOnly) {
    const verificationToken = `vtok_${crypto.randomBytes(24).toString('hex')}`;
    record.verified = true;
    record.verificationToken = verificationToken;
    record.verifiedAt = now;
    record.updatedAt = new Date().toISOString();
    local[docId] = record;
    saveLocalOtpSessions(local);
    return { success: true, statusCode: 200, record, verificationToken };
  } else {
    record.consumed = true;
    record.consumedAt = now;
    record.verified = true;
    record.updatedAt = new Date().toISOString();
    local[docId] = record;
    saveLocalOtpSessions(local);
    return { success: true, statusCode: 200, record };
  }
}

// Transactional Verification Token Consumer for Password Reset
async function verifyPasswordResetTokenAndConsume(
  identifier: string,
  verificationToken: string
): Promise<{ valid: boolean; error?: string; code?: string; record?: StoredOtpSession }> {
  const normId = identifier.trim().toLowerCase();
  const docId = computeOtpDocId('email_verify', normId);
  const now = Date.now();
  const adminFs = getAdminFirestore();

  if (adminFs) {
    try {
      return await adminFs.runTransaction(async (transaction) => {
        const docRef = adminFs.collection('auth_otp_sessions').doc(docId);
        const snap = await transaction.get(docRef);

        if (!snap.exists) {
          const localFallback = readLocalOtpSessions();
          if (localFallback[docId]) {
            throw new Error('FALLBACK_TO_LOCAL');
          }
          return {
            valid: false,
            error: 'কোনো ওটিপি ভেরিফিকেশন সেশন পাওয়া যায়নি। অনুগ্রহ করে পুনরায় ওটিপি পাঠান ও ভেরিফাই করুন।',
            code: 'otp_session_not_found',
          };
        }

        const record = snap.data() as StoredOtpSession;

        if (now > record.expiresAt) {
          transaction.delete(docRef);
          return {
            valid: false,
            error: 'ওটিপি সেশনের মেয়াদ (৫ মিনিট) উত্তীর্ণ হয়েছে। অনুগ্রহ করে নতুন ওটিপি গ্রহণ করুন।',
            code: 'otp_expired',
          };
        }

        if (record.consumed) {
          return {
            valid: false,
            error: 'এই ভেরিফিকেশন সেশনটি ইতোমধ্যে ব্যবহৃত হয়েছে।',
            code: 'token_already_consumed',
          };
        }

        if (!record.verified || !record.verificationToken || record.verificationToken !== verificationToken) {
          return {
            valid: false,
            error: 'অবৈধ বা অপ্রমাণিত ভেরিফিকেশন টোকেন। ওটিপি সঠিকভাবে ভেরিফাই করুন।',
            code: 'invalid_verification_token',
          };
        }

        transaction.update(docRef, {
          consumed: true,
          consumedAt: now,
          updatedAt: new Date().toISOString(),
        });

        return { valid: true, record };
      });
    } catch (err: any) {
      console.warn('[HasibLearn Token Verification] Firestore transaction notice:', err?.message);
    }
  }

  // Local fallback
  const local = readLocalOtpSessions();
  const record = local[docId];
  if (!record) {
    return { valid: false, error: 'কোনো ওটিপি ভেরিফিকেশন সেশন পাওয়া যায়নি।', code: 'otp_session_not_found' };
  }
  if (now > record.expiresAt) {
    delete local[docId];
    saveLocalOtpSessions(local);
    return { valid: false, error: 'ওটিপি সেশনের মেয়াদ উত্তীর্ণ হয়েছে।', code: 'otp_expired' };
  }
  if (record.consumed) {
    return { valid: false, error: 'এই ভেরিফিকেশন সেশনটি ইতোমধ্যে ব্যবহৃত হয়েছে।', code: 'token_already_consumed' };
  }
  if (!record.verified || !record.verificationToken || record.verificationToken !== verificationToken) {
    return { valid: false, error: 'অবৈধ বা অপ্রমাণিত ভেরিফিকেশন টোকেন।', code: 'invalid_verification_token' };
  }

  record.consumed = true;
  record.consumedAt = now;
  record.updatedAt = new Date().toISOString();
  local[docId] = record;
  saveLocalOtpSessions(local);
  return { valid: true, record };
}

// Background Expired Session Cleanup (Non-blocking)
async function cleanupExpiredOtpSessions(): Promise<number> {
  const adminFs = getAdminFirestore();
  if (!adminFs) return 0;
  try {
    const now = Date.now();
    const snap = await adminFs.collection('auth_otp_sessions')
      .where('expiresAt', '<', now)
      .limit(100)
      .get();
    if (snap.empty) return 0;
    const batch = adminFs.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (err: any) {
    return 0;
  }
}

// Backward compatibility helpers (Ensures zero regression for legacy callers)
async function persistOtpSession(key: string, session: any): Promise<void> {
  const adminFs = getAdminFirestore();
  const docId = sanitizeOtpStoreKey(key);
  if (adminFs) {
    try {
      await adminFs.collection('auth_otp_sessions').doc(docId).set({
        ...session,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (err: any) {
      console.warn('[HasibLearn OTP Engine] Firestore persist warning:', err?.message);
    }
  }
  const local = readLocalOtpSessions();
  local[docId] = session;
  saveLocalOtpSessions(local);
}

async function fetchOtpSession(key: string): Promise<any | null> {
  const adminFs = getAdminFirestore();
  const docId = sanitizeOtpStoreKey(key);
  if (adminFs) {
    try {
      const snap = await adminFs.collection('auth_otp_sessions').doc(docId).get();
      if (snap.exists) {
        return snap.data();
      }
    } catch (err: any) {
      console.warn('[HasibLearn OTP Engine] Firestore fetch warning:', err?.message);
    }
  }
  const local = readLocalOtpSessions();
  return local[docId] || null;
}

async function removeOtpSession(key: string): Promise<void> {
  const adminFs = getAdminFirestore();
  const docId = sanitizeOtpStoreKey(key);
  if (adminFs) {
    try {
      await adminFs.collection('auth_otp_sessions').doc(docId).delete();
    } catch (err: any) {
      console.warn('[HasibLearn OTP Engine] Firestore delete warning:', err?.message);
    }
  }
  const local = readLocalOtpSessions();
  delete local[docId];
  saveLocalOtpSessions(local);
}

// ============================================================================
// 🛡️ Pre-OTP Login Brute-Force Rate Limiting & Account Lockout Engine
// ============================================================================
interface LoginLockoutRecord {
  failedAttempts: number;
  lockedUntil: number;
  firstFailedAt: number;
}
const loginLockoutStore = new Map<string, LoginLockoutRecord>();

async function checkLoginLockout(
  limiterKey: string,
  identifier?: string
): Promise<{ locked: boolean; waitSeconds?: number; waitMinutes?: number; message?: string }> {
  const compositeKey = identifier ? `${limiterKey}_${identifier}` : limiterKey;
  const safeKey = sanitizeOtpStoreKey(compositeKey);
  let record = loginLockoutStore.get(safeKey);

  if (!record) {
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('login_lockouts').doc(safeKey).get();
        if (snap.exists) {
          record = snap.data() as LoginLockoutRecord;
          loginLockoutStore.set(safeKey, record);
        }
      } catch {}
    }
  }

  if (record) {
    const now = Date.now();
    if (record.lockedUntil > now) {
      const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      const waitMinutes = Math.ceil(waitSeconds / 60);
      return {
        locked: true,
        waitSeconds,
        waitMinutes,
        message: `অতিরিক্ত ৫ বার ভুল পাসওয়ার্ড চেষ্টার কারণে অ্যাকাউন্ট সাময়িকভাবে লক করা হয়েছে। অনুগ্রহ করে ${waitMinutes} মিনিট পর আবার চেষ্টা করুন।`,
      };
    }
  }

  return { locked: false };
}

async function recordFailedLoginAttempt(
  limiterKey: string,
  identifier?: string
): Promise<{ locked: boolean; remainingAttempts: number; waitMinutes?: number; waitSeconds?: number; message?: string }> {
  const compositeKey = identifier ? `${limiterKey}_${identifier}` : limiterKey;
  const safeKey = sanitizeOtpStoreKey(compositeKey);
  const now = Date.now();
  let record = loginLockoutStore.get(safeKey) || {
    failedAttempts: 0,
    lockedUntil: 0,
    firstFailedAt: now,
  };

  if (now - record.firstFailedAt > 15 * 60 * 1000) {
    record.failedAttempts = 0;
    record.firstFailedAt = now;
  }

  record.failedAttempts += 1;
  const maxAllowed = 5;

  if (record.failedAttempts >= maxAllowed) {
    record.lockedUntil = now + 15 * 60 * 1000;
  }

  loginLockoutStore.set(safeKey, record);

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      await adminFs.collection('login_lockouts').doc(safeKey).set({
        ...record,
        updatedAt: new Date().toISOString(),
      });
    } catch {}
  }

  if (record.failedAttempts >= maxAllowed) {
    return {
      locked: true,
      remainingAttempts: 0,
      waitMinutes: 15,
      waitSeconds: 900,
      message: 'অতিরিক্ত ৫ বার ভুল পাসওয়ার্ড চেষ্টার কারণে অ্যাকাউন্ট ১৫ মিনিটের জন্য সাময়িকভাবে লক করা হয়েছে।',
    };
  }

  return { locked: false, remainingAttempts: maxAllowed - record.failedAttempts };
}

async function clearFailedLoginAttempts(limiterKey: string, identifier?: string): Promise<void> {
  const keys = [sanitizeOtpStoreKey(limiterKey)];
  if (identifier) {
    keys.push(sanitizeOtpStoreKey(`${limiterKey}_${identifier}`));
    keys.push(sanitizeOtpStoreKey(identifier));
  }
  for (const safeKey of keys) {
    loginLockoutStore.delete(safeKey);
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('login_lockouts').doc(safeKey).delete();
      } catch {}
    }
  }
}

// ============================================================================
// 🔑 Authoritative Identity Token Verification & Authorization Context
// ============================================================================
const ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
const SUPER_ADMIN_EMAIL = 'hasibdotcom2025@gmail.com';
const ADMIN_EMAILS = new Set([
  'hasibdotcom2025@gmail.com',
  'hasiburrahman839089@gmail.com',
  'hasibbhaiadmin@gmail.com',
  'hasibdotcomadmin@gmail.com',
  'hasiblearnsupport@gmail.com',
]);

function isAdminEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  return Boolean(clean && ADMIN_EMAILS.has(clean));
}

interface AuthContext {
  uid: string;
  email?: string;
  rollNumber?: string;
  role?: string;
  teacherStatus?: string;
  canDirectPublish?: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isPremium?: boolean;
}

interface AuthenticatedRequest extends express.Request {
  auth?: AuthContext;
}

function generateServerAuthToken(user: { uid?: string; id?: string; email?: string; role?: string; rollNumber?: string }): string {
  const uid = user.uid || user.id;
  if (!uid) throw new Error('Cannot generate auth token without UID');
  const payload = {
    uid,
    email: user.email || '',
    role: user.role || 'student',
    rollNumber: user.rollNumber || '',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600, // 7 days
  };
  const b64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(b64Payload).digest('base64url');
  try {
    enterpriseSecurityState.recordLoginSession({
      userId: uid,
      email: user.email || '',
      role: user.role || 'student',
    });
  } catch {}
  return `hlt_${b64Payload}.${signature}`;
}

async function verifyServerAuthToken(token: string): Promise<AuthContext | null> {
  if (!token.startsWith('hlt_')) return null;
  const parts = token.slice(4).split('.');
  if (parts.length !== 2) return null;
  const [b64Payload, signature] = parts;

  // Constant-time signature verification
  const expectedSig = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(b64Payload).digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }
    if (!payload.uid) return null;
    if (enterpriseSecurityState.isTokenRevoked(payload.uid, Number(payload.iat) || 0)) {
      return null; // Session explicitly revoked by admin/security policy
    }

    // Check authoritative user from DB to verify user exists and get fresh role
    const user = await findUserByAnyIdentifier({ uid: payload.uid });

    // Reject tokens whose user record was deleted (unless bootstrapping Super Admin)
    const isSuperAdmin =
      payload.uid === ADMIN_UID ||
      (payload.email && payload.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) ||
      (user?.email && user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());

    if (!user && !isSuperAdmin && !isAdminEmail(payload.email)) {
      return null;
    }

    // Soft-delete / suspension defense: block access if account is deleted or suspended
    if (user && ((user as any).isDeleted || user.status === 'suspended')) {
      return null;
    }

    const isRegularAdmin =
      isAdminEmail(user?.email || payload.email) ||
      (user ? user.role === 'admin' : false);
    const isAdmin = isSuperAdmin || isRegularAdmin;

    const isPremium = Boolean(
      isAdmin ||
      (user as any)?.isPremium ||
      (user as any)?.subscriptionStatus === 'active'
    );

    return {
      uid: payload.uid,
      email: user?.email || payload.email,
      rollNumber: user?.rollNumber || payload.rollNumber,
      role: isAdmin ? 'admin' : (user ? user.role : (payload.role || 'student')),
      teacherStatus: user?.teacherStatus || 'none',
      canDirectPublish: Boolean(user?.canDirectPublish),
      isAdmin,
      isSuperAdmin,
      isPremium,
    };
  } catch {
    return null;
  }
}

function isSocialAccountOtpVerified(dbUser: any): boolean {
  if (!dbUser) return false;
  const hasRoll = Boolean(extractRollNumberFromUserData(dbUser));
  if (!hasRoll) return false;
  if (dbUser.socialOtpVerified === false) return false;
  return Boolean(
    dbUser.socialOtpVerified === true ||
      dbUser.otpVerified === true ||
      dbUser.emailVerified === true
  );
}

async function getAuthContext(req: express.Request): Promise<AuthContext | null> {
  const authHeader = req.headers.authorization;
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  if (!token) return null;

  // 1. Check if token is server-signed token (hlt_*)
  if (token.startsWith('hlt_')) {
    return await verifyServerAuthToken(token);
  }

  // 2. Firebase ID Token verification via Firebase Admin SDK
  const adminAuth = getAdminAuth();
  if (adminAuth) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);

      // Check if user is soft-deleted or suspended
      const dbUser = await findUserByAnyIdentifier({ uid: decoded.uid });
      if (dbUser && ((dbUser as any).isDeleted || dbUser.status === 'suspended')) {
        return null;
      }

      // Security Policy: First-time / unverified Google, Facebook, or GitHub Firebase tokens
      // MUST complete Hasib Learn's 6-digit OTP verification before accessing protected routes.
      const signInProvider = normalizeVerifiedSocialProvider(
        (decoded as any)?.firebase?.sign_in_provider
      );
      if (signInProvider && !isSocialAccountOtpVerified(dbUser)) {
        return null;
      }

      const isSuperAdmin =
        decoded.uid === ADMIN_UID ||
        decoded.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
      const isRegularAdmin =
        isAdminEmail(decoded.email || dbUser?.email) ||
        (decoded as any).admin === true ||
        (decoded as any).role === 'admin' ||
        dbUser?.role === 'admin';
      const isAdmin = isSuperAdmin || isRegularAdmin;
      const isPremium = Boolean(
        isAdmin ||
        (dbUser as any)?.isPremium ||
        (dbUser as any)?.subscriptionStatus === 'active'
      );
      return {
        uid: decoded.uid,
        email: decoded.email,
        rollNumber: dbUser?.rollNumber || (isSuperAdmin ? 'HL-000001' : ''),
        role: isAdmin ? 'admin' : (dbUser?.role || (decoded as any).role || 'student'),
        teacherStatus: dbUser?.teacherStatus || 'none',
        canDirectPublish: Boolean(dbUser?.canDirectPublish),
        isAdmin,
        isSuperAdmin,
        isPremium,
      };
    } catch (err: any) {
      console.warn('[HasibLearn Auth Engine] Firebase Bearer token verification notice:', err?.message);
      return null;
    }
  }

  return null;
}

// Route-level security middleware
async function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const auth = await getAuthContext(req);
  if (!auth || !auth.uid) {
    return res.status(401).json({
      success: false,
      error: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      message: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      code: 'unauthorized',
    });
  }
  req.auth = auth;
  next();
}

async function requireAdmin(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const auth = await getAuthContext(req);
  if (!auth || !auth.uid) {
    return res.status(401).json({
      success: false,
      error: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      message: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      code: 'unauthorized',
    });
  }
  if (!auth.isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'শুধুমাত্র অ্যাডমিন এই কাজটি সম্পাদন করতে পারবেন।',
      message: 'শুধুমাত্র অ্যাডমিন এই কাজটি সম্পাদন করতে পারবেন।',
      code: 'forbidden_not_admin',
    });
  }
  req.auth = auth;
  next();
}

async function requireTeacherOrAdmin(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  const auth = await getAuthContext(req);
  if (!auth || !auth.uid) {
    return res.status(401).json({
      success: false,
      error: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      message: 'প্রবেশাধিকার সংরক্ষিত। অনুগ্রহ করে লগইন করুন।',
      code: 'unauthorized',
    });
  }
  if (!auth.isAdmin && auth.role !== 'teacher') {
    return res.status(403).json({
      success: false,
      error: 'শুধুমাত্র অনুমোদিত শিক্ষক বা অ্যাডমিন এই কাজটি করতে পারবেন।',
      message: 'শুধুমাত্র অনুমোদিত শিক্ষক বা অ্যাডমিন এই কাজটি করতে পারবেন।',
      code: 'forbidden_not_teacher',
    });
  }
  if (!auth.isAdmin && (auth.teacherStatus === 'suspended' || auth.teacherStatus === 'revoked')) {
    return res.status(403).json({
      success: false,
      error: auth.teacherStatus === 'revoked'
        ? 'আপনার শিক্ষক অনুমতি বাতিল করা হয়েছে।'
        : 'আপনার শিক্ষক অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে।',
      code: 'forbidden_teacher_inactive',
    });
  }
  req.auth = auth;
  next();
}

// ============================================================================
// 🎯 Concurrency-Safe Atomic Roll Number Allocation & Registry Reservation Engine
// ============================================================================
async function allocateAndReserveRollNumber(adminFs: AdminFirestore, uid: string): Promise<string> {
  const rollSeqRef = adminFs.doc('counters/roll_sequence');

  const allocatedRoll = await adminFs.runTransaction(async (transaction) => {
    // 1. Read counter document inside the transaction
    const counterSnap = await transaction.get(rollSeqRef);
    let counter = 100000;
    if (counterSnap.exists) {
      const data = counterSnap.data();
      counter = typeof data?.current === 'number'
        ? data.current
        : (typeof data?.lastCounter === 'number' ? data.lastCounter : 100000);
      if (counter < 100000) counter = 100000;
    }

    // 2. Atomically find and reserve an unused roll in roll_registry
    let nextCounter = counter;
    let candidateRoll = '';
    let found = false;

    for (let attempt = 0; attempt < 50; attempt++) {
      nextCounter += 1;
      candidateRoll = `HL-${String(nextCounter).padStart(6, '0')}`;
      const regRef = adminFs.collection('roll_registry').doc(candidateRoll);
      const regSnap = await transaction.get(regRef);
      if (!regSnap.exists) {
        found = true;
        // 3. Update sequence counter inside the transaction
        transaction.set(
          rollSeqRef,
          {
            current: nextCounter,
            lastCounter: nextCounter,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        // 4. Reserve in roll_registry inside the SAME transaction
        transaction.set(regRef, {
          uid,
          rollNumber: candidateRoll,
          assignedAt: new Date().toISOString(),
          status: 'assigned',
        });
        break;
      }
    }

    if (!found) {
      throw new Error('রোল নম্বর বরাদ্দে সার্ভার ত্রুটি: ইউনিক রোল নম্বর নিশ্চিত করা সম্ভব হয়নি।');
    }

    return candidateRoll;
  });

  // Synchronize local counter in development mode
  if (!isProduction()) {
    try {
      const counterNum = parseInt(allocatedRoll.replace('HL-', ''), 10);
      if (!isNaN(counterNum)) {
        fs.writeFileSync(
          ROLL_COUNTER_FILE,
          JSON.stringify({ lastCounter: counterNum, updatedAt: new Date().toISOString() }, null, 2),
          'utf8'
        );
      }
    } catch {}
  }

  return allocatedRoll;
}

// Atomically get next roll number using Firestore transaction on counters/roll_sequence
async function getNextRollNumber(): Promise<string> {
  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      const rollSeqRef = adminFs.doc('counters/roll_sequence');
      const nextRollNumber = await adminFs.runTransaction(async (transaction) => {
        const docSnap = await transaction.get(rollSeqRef);
        let currentCounter = 100000;
        if (docSnap.exists) {
          const data = docSnap.data();
          currentCounter = typeof data?.current === 'number'
            ? data.current
            : (typeof data?.lastCounter === 'number' ? data.lastCounter : 100000);
          if (currentCounter < 100000) currentCounter = 100000;
        }
        const nextCounter = currentCounter + 1;
        transaction.set(
          rollSeqRef,
          {
            current: nextCounter,
            lastCounter: nextCounter,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        return `HL-${String(nextCounter).padStart(6, '0')}`;
      });

      // Synchronize local counter in development mode
      if (!isProduction()) {
        try {
          const counterNum = parseInt(nextRollNumber.replace('HL-', ''), 10);
          fs.writeFileSync(
            ROLL_COUNTER_FILE,
            JSON.stringify({ lastCounter: counterNum, updatedAt: new Date().toISOString() }, null, 2),
            'utf8'
          );
        } catch {}
      }

      return nextRollNumber;
    } catch (err: any) {
      console.error('[HasibLearn Server] Firestore roll_sequence transaction failure:', err.message);
      if (isProduction()) {
        throw new Error('রোল নম্বর তৈরিতে সার্ভার সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
      }
    }
  }

  // In production, if Firebase Admin credentials are not configured, FAIL CLOSED!
  if (isProduction()) {
    throw new Error('সার্ভার কনফিগারেশন ত্রুটি: ডাটাবেস সংযোগ অনুপস্থিত থাকায় রোল নম্বর বরাদ্দ সম্ভব নয়।');
  }

  // Atomic local fallback for explicit development/sandbox mode only
  let counter = 100000;
  try {
    if (fs.existsSync(ROLL_COUNTER_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ROLL_COUNTER_FILE, 'utf8'));
      if (typeof parsed.lastCounter === 'number' && parsed.lastCounter >= 100000) {
        counter = parsed.lastCounter;
      }
    }
  } catch (e) {}

  const nextCounter = counter + 1;
  try {
    fs.writeFileSync(
      ROLL_COUNTER_FILE,
      JSON.stringify({ lastCounter: nextCounter, updatedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );
  } catch (e) {
    console.error('Failed to write roll counter:', e);
  }

  return `HL-${String(nextCounter).padStart(6, '0')}`;
}

// Atomically get next unique roll number with collision avoidance
async function getNextUniqueRollNumber(): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = await getNextRollNumber();
    const existing = await findUserByRollStrict(candidate);
    if (!existing) {
      return candidate;
    }
    console.warn(`[HasibLearn Roll Engine] Roll collision detected on ${candidate}, automatically advancing to next...`);
  }
  // Cryptographic salt fallback in extreme edge case
  const fallback = `HL-${crypto.randomInt(100000, 999999)}`;
  console.warn(`[HasibLearn Roll Engine] Advanced to unique fallback roll: ${fallback}`);
  return fallback;
}

// ============================================================================
// 🔍 Strict Roll Number & Identity Authoritative Lookup Engines
// ============================================================================
async function findUserByRollStrict(roll: string): Promise<StoredUser | null> {
  const cleanRoll = normalizeRollNumber(roll);
  if (!cleanRoll || !isValidRollNumber(cleanRoll)) return null;

  const cachedRollUser = getCachedUserLookup(`roll:${cleanRoll}`);
  if (cachedRollUser) return cachedRollUser;

  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  if (adminFs) {
    try {
      // 1. Authoritative direct lookup via roll_registry
      const regDoc = await adminFs.collection('roll_registry').doc(cleanRoll).get();
      if (regDoc.exists) {
        const regData = regDoc.data();
        const targetUid = regData?.uid;
        if (targetUid) {
          const userDoc = await adminFs.collection('users').doc(targetUid).get();
          if (userDoc.exists) {
            const d = userDoc.data() as any;
            const docRoll = extractRollNumberFromUserData(d);
            // Consistency check: users/{uid} roll and roll_registry/{rollNumber} must not conflict
            if (docRoll && normalizeRollNumber(docRoll) !== cleanRoll) {
              console.error(`[Security Alert] Inconsistency detected! roll_registry/${cleanRoll} points to UID ${targetUid}, but users/${targetUid}.rollNumber is ${d.rollNumber}. Refusing identity.`);
              return null;
            }
            return {
              id: userDoc.id,
              uid: d.uid || userDoc.id,
              rollNumber: cleanRoll,
              name: d.name || '',
              email: d.email || '',
              phone: d.phone || d.phoneNumber || '',
              phoneNumber: d.phoneNumber || d.phone || '',
              role: d.role || 'student',
              provider: d.provider || 'otp_password',
              classLevel: d.classLevel || 'HSC 2026',
              targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
              institution: d.institution || '',
              isPremium: Boolean(d.isPremium),
              points: typeof d.points === 'number' ? d.points : 0,
              rank: typeof d.rank === 'number' ? d.rank : 0,
              streakDays: typeof d.streakDays === 'number' ? d.streakDays : 0,
              examsTaken: typeof d.examsTaken === 'number' ? d.examsTaken : 0,
              questionsSolved: typeof d.questionsSolved === 'number' ? d.questionsSolved : 0,
              avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
              joinedDate: d.joinedDate || 'আজ',
              createdAt: d.createdAt || new Date().toISOString(),
              updatedAt: d.updatedAt || new Date().toISOString(),
              lastLoginAt: d.lastLoginAt || new Date().toISOString(),
              passwordHash: d.passwordHash || d.password_hash,
              passwordSalt: d.passwordSalt || d.password_salt,
            };
          }
        }
      }

      // 2. Query fallback on users collection across candidate fields (for legacy accounts)
      let qSnap = await adminFs.collection('users').where('rollNumber', '==', cleanRoll).limit(1).get();
      if (qSnap.empty) {
        qSnap = await adminFs.collection('users').where('roll_number', '==', cleanRoll).limit(1).get();
      }
      if (qSnap.empty) {
        qSnap = await adminFs.collection('users').where('permanentRoll', '==', cleanRoll).limit(1).get();
      }
      if (qSnap.empty) {
        qSnap = await adminFs.collection('users').where('roll', '==', cleanRoll).limit(1).get();
      }

      if (!qSnap.empty) {
        const doc = qSnap.docs[0];
        const d = doc.data() as any;
        const targetUid = doc.id;
        // Auto-heal / backfill into roll_registry so future lookups are 100% strictly authoritative via roll_registry
        try {
          await adminFs.collection('roll_registry').doc(cleanRoll).set({
            uid: targetUid,
            rollNumber: cleanRoll,
            createdAt: d.createdAt || new Date().toISOString(),
            status: 'assigned',
            migratedFromUserDoc: true,
          }, { merge: true });
        } catch (healErr) {
          console.warn('[HasibLearn Roll Engine] Auto-heal roll_registry notice:', healErr);
        }
        const localUser = getStoredUsers().find((u) => u.uid === (d.uid || doc.id) || normalizeRollNumber(u.rollNumber) === cleanRoll);
        const matchedRollUser: StoredUser = {
          id: doc.id,
          uid: d.uid || doc.id,
          rollNumber: extractRollNumberFromUserData(d) || cleanRoll,
          name: d.name || localUser?.name || '',
          email: d.email || localUser?.email || '',
          phone: d.phone || d.phoneNumber || localUser?.phone || '',
          phoneNumber: d.phoneNumber || d.phone || localUser?.phoneNumber || '',
          role: d.role || localUser?.role || 'student',
          provider: d.provider || 'otp_password',
          classLevel: d.classLevel || 'HSC 2026',
          targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
          institution: d.institution || '',
          isPremium: Boolean(d.isPremium),
          points: typeof d.points === 'number' ? d.points : 0,
          rank: typeof d.rank === 'number' ? d.rank : 0,
          streakDays: typeof d.streakDays === 'number' ? d.streakDays : 0,
          examsTaken: typeof d.examsTaken === 'number' ? d.examsTaken : 0,
          questionsSolved: typeof d.questionsSolved === 'number' ? d.questionsSolved : 0,
          avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
          joinedDate: d.joinedDate || 'আজ',
          createdAt: d.createdAt || new Date().toISOString(),
          updatedAt: d.updatedAt || new Date().toISOString(),
          lastLoginAt: d.lastLoginAt || new Date().toISOString(),
          passwordHash: d.passwordHash || d.password_hash,
          passwordSalt: d.passwordSalt || d.password_salt,
        };
        cacheUserLookup(matchedRollUser);
        return matchedRollUser;
      }
    } catch (fsErr: any) {
      handleFirestoreReadError('HasibLearn User Lookup', fsErr);
    }
  }

  // Local storage lookup
  const users = getStoredUsers();
  let match = users.find((u) => normalizeRollNumber(extractRollNumberFromUserData(u)) === cleanRoll);
  if (!match && cleanRoll === 'HL-000001') {
    match = users.find((u) => u.email === 'hasibdotcom2025@gmail.com' || u.id === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2') || null;
    if (match) {
      match.rollNumber = 'HL-000001';
    }
  }
  return match || null;
}

async function findUserByIdentifierStrict(identifier: string, method?: 'email' | 'phone'): Promise<StoredUser | null> {
  const cleanId = normalizeIdentifier(identifier);
  if (!cleanId) return null;
  const isEmail = method === 'email' || cleanId.includes('@');

  const cacheKey = isEmail ? `email:${cleanId.toLowerCase()}` : `phone:${normalizePhoneNumber(cleanId)}`;
  const cachedUser = getCachedUserLookup(cacheKey);
  if (cachedUser) return cachedUser;

  const cleanPhone = !isEmail ? normalizePhoneNumber(cleanId) : '';
  const phoneCandidates = !isEmail && cleanPhone
    ? Array.from(
        new Set(
          [
            cleanPhone,
            cleanPhone.startsWith('+880') ? `0${cleanPhone.slice(4)}` : '',
            cleanPhone.startsWith('01') ? `+88${cleanPhone}` : '',
          ].filter(Boolean)
        )
      )
    : [];

  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  if (adminFs) {
    try {
      if (isEmail) {
        const qSnap = await adminFs.collection('users').where('email', '==', cleanId.toLowerCase()).limit(1).get();
        if (!qSnap.empty) {
          const doc = qSnap.docs[0];
          const d = doc.data() as any;
          let userRoll = extractRollNumberFromUserData(d);
          if (!userRoll) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', doc.id).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          if (!userRoll && (cleanId.toLowerCase() === 'hasibdotcom2025@gmail.com' || doc.id === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
            userRoll = 'HL-000001';
          }
          const matched: StoredUser = {
            id: doc.id,
            uid: d.uid || doc.id,
            rollNumber: userRoll,
            name: d.name || '',
            email: d.email || cleanId.toLowerCase(),
            phone: d.phone || d.phoneNumber || '',
            phoneNumber: d.phoneNumber || d.phone || '',
            dateOfBirth: d.dateOfBirth || '',
            gender: d.gender || '',
            role: d.role || 'student',
            status: d.status || 'active',
            provider: d.provider || 'otp_password',
            classLevel: d.classLevel || 'HSC 2026',
            targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
            institution: d.institution || '',
            isPremium: Boolean(d.isPremium),
            points: typeof d.points === 'number' ? d.points : 0,
            rank: typeof d.rank === 'number' ? d.rank : 0,
            streakDays: typeof d.streakDays === 'number' ? d.streakDays : 0,
            examsTaken: typeof d.examsTaken === 'number' ? d.examsTaken : 0,
            questionsSolved: typeof d.questionsSolved === 'number' ? d.questionsSolved : 0,
            avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
            joinedDate: d.joinedDate || 'আজ',
            createdAt: d.createdAt || new Date().toISOString(),
            updatedAt: d.updatedAt || new Date().toISOString(),
            lastLoginAt: d.lastLoginAt || new Date().toISOString(),
            passwordHash: d.passwordHash || d.password_hash,
            passwordSalt: d.passwordSalt || d.password_salt,
          };
          if (d.isDeleted) (matched as any).isDeleted = true;
          cacheUserLookup(matched);
          return matched;
        }
      } else if (phoneCandidates.length > 0) {
        let qSnap = await adminFs
          .collection('users')
          .where('phone', 'in', phoneCandidates.slice(0, 10))
          .limit(1)
          .get();
        if (qSnap.empty) {
          qSnap = await adminFs
            .collection('users')
            .where('phoneNumber', 'in', phoneCandidates.slice(0, 10))
            .limit(1)
            .get();
        }
        if (!qSnap.empty) {
          const doc = qSnap.docs[0];
          const d = doc.data() as any;
          let userRoll = extractRollNumberFromUserData(d);
          if (!userRoll) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', doc.id).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          const matched: StoredUser = {
            id: doc.id,
            uid: d.uid || doc.id,
            rollNumber: userRoll,
            name: d.name || '',
            email: d.email || '',
            phone: d.phone || d.phoneNumber || cleanPhone,
            phoneNumber: d.phoneNumber || d.phone || cleanPhone,
            dateOfBirth: d.dateOfBirth || '',
            gender: d.gender || '',
            role: d.role || 'student',
            status: d.status || 'active',
            provider: d.provider || 'otp_password',
            classLevel: d.classLevel || 'HSC 2026',
            targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
            institution: d.institution || '',
            isPremium: Boolean(d.isPremium),
            points: typeof d.points === 'number' ? d.points : 0,
            rank: typeof d.rank === 'number' ? d.rank : 0,
            streakDays: typeof d.streakDays === 'number' ? d.streakDays : 0,
            examsTaken: typeof d.examsTaken === 'number' ? d.examsTaken : 0,
            questionsSolved: typeof d.questionsSolved === 'number' ? d.questionsSolved : 0,
            avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
            joinedDate: d.joinedDate || 'আজ',
            createdAt: d.createdAt || new Date().toISOString(),
            updatedAt: d.updatedAt || new Date().toISOString(),
            lastLoginAt: d.lastLoginAt || new Date().toISOString(),
            passwordHash: d.passwordHash || d.password_hash,
            passwordSalt: d.passwordSalt || d.password_salt,
          };
          if (d.isDeleted) (matched as any).isDeleted = true;
          cacheUserLookup(matched);
          return matched;
        }
      }
    } catch (fsErr: any) {
      handleFirestoreReadError('HasibLearn User Lookup', fsErr);
    }
  }

  const users = getStoredUsers();
  if (isEmail) {
    const match = users.find((u) => (u.email || '').toLowerCase().trim() === cleanId.toLowerCase()) || null;
    if (match) {
      const r = extractRollNumberFromUserData(match) || (match.email === 'hasibdotcom2025@gmail.com' ? 'HL-000001' : '');
      if (r) match.rollNumber = r;
      cacheUserLookup(match);
      return match;
    }

    // Fallback: Check Firebase Authentication directly for Email/Password or social accounts created in Firebase Console
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      try {
        const fbUser = await adminAuth.getUserByEmail(cleanId.toLowerCase());
        if (fbUser?.uid) {
          const isOwner = fbUser.uid === ADMIN_UID || (fbUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
          let existingRoll = isOwner ? 'HL-000001' : '';
          if (!existingRoll && adminFs) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', fbUser.uid).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) existingRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          const providerIds = Array.isArray(fbUser.providerData)
            ? fbUser.providerData.map((p) => p?.providerId).filter(Boolean)
            : [];
          const primaryProvider = providerIds.includes('password')
            ? 'password'
            : (providerIds[0] || 'password');
          const resolvedEmail = (fbUser.email || cleanId).toLowerCase().trim();
          const built: StoredUser & { linkedProviders?: string[] } = {
            id: fbUser.uid,
            uid: fbUser.uid,
            rollNumber: existingRoll,
            name: fbUser.displayName || resolvedEmail.split('@')[0] || 'Student',
            email: resolvedEmail,
            phone: fbUser.phoneNumber || '',
            phoneNumber: fbUser.phoneNumber || '',
            photoURL: fbUser.photoURL || '',
            avatarUrl: fbUser.photoURL || '',
            role: isAdminEmail(resolvedEmail) ? 'admin' : 'student',
            status: fbUser.disabled ? 'suspended' : 'active',
            provider: primaryProvider,
            linkedProviders: providerIds,
            classLevel: 'HSC 2026',
            targetExam: 'University Admission',
            institution: '',
            isPremium: isAdminEmail(resolvedEmail),
            points: 0,
            rank: 0,
            streakDays: 0,
            examsTaken: 0,
            questionsSolved: 0,
            avgAccuracy: 0,
            joinedDate: 'আজ',
            createdAt: fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).toISOString() : new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          };
          return built;
        }
      } catch (fbLookupErr: any) {
        if (fbLookupErr?.code && fbLookupErr.code !== 'auth/user-not-found') {
          console.warn('[HasibLearn Auth] Firebase Auth lookup notice:', fbLookupErr?.message);
        }
      }
    }
    return null;
  } else {
    const match =
      users.find((u) => {
        const p1 = normalizePhoneNumber(u.phone || '');
        const p2 = normalizePhoneNumber(u.phoneNumber || '');
        return phoneCandidates.includes(p1) || phoneCandidates.includes(p2);
      }) || null;
    if (match) {
      const r = extractRollNumberFromUserData(match);
      if (r) match.rollNumber = r;
      cacheUserLookup(match);
    }
    return match;
  }
}

// ============================================================================
// 🔍 Unified Firestore & Local User Lookup Engine (Production & Dev Safe)
// ============================================================================
async function findUserByAnyIdentifier(query: {
  rollNumber?: string;
  identifier?: string;
  email?: string;
  phone?: string;
  uid?: string;
}): Promise<StoredUser | null> {
  const cleanRoll = (query.rollNumber || '').trim().toUpperCase();
  const cleanId = query.identifier ? normalizeIdentifier(query.identifier) : '';
  const cleanEmail = (query.email || (cleanId.includes('@') ? cleanId : '')).trim().toLowerCase();
  const cleanPhone = normalizePhoneNumber(query.phone || (!cleanId.includes('@') ? cleanId : ''));
  const targetUid = (query.uid || '').trim();

  // 0. Short-TTL memory cache hit (avoids hammering Firestore on every authenticated request)
  const cachedHit =
    (targetUid && getCachedUserLookup(`uid:${targetUid}`)) ||
    (cleanRoll && getCachedUserLookup(`roll:${cleanRoll}`)) ||
    (cleanEmail && getCachedUserLookup(`email:${cleanEmail}`)) ||
    (cleanPhone && cleanPhone.length >= 11 && getCachedUserLookup(`phone:${cleanPhone}`)) ||
    null;
  if (cachedHit) {
    return cachedHit;
  }

  // 1. Production / Firestore lookup if Admin Firestore is available & not in quota cooldown
  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  if (adminFs) {
    try {
      const usersCol = adminFs.collection('users');

      const buildUserFromDoc = (docId: string, d: any, resolvedRoll: string, localU?: StoredUser, emailFallback = '', phoneFallback = ''): StoredUser => ({
        ...(localU || {}),
        ...(d || {}),
        id: docId,
        uid: d.uid || docId,
        rollNumber: resolvedRoll || '',
        name: d.name || localU?.name || '',
        email: d.email || localU?.email || emailFallback,
        phone: d.phone || d.phoneNumber || localU?.phone || phoneFallback,
        phoneNumber: d.phoneNumber || d.phone || localU?.phoneNumber || phoneFallback,
        role: d.role || localU?.role || 'student',
        status: d.status || localU?.status || 'active',
        teacherStatus: d.teacherStatus || localU?.teacherStatus,
        canDirectPublish: Boolean(d.canDirectPublish ?? localU?.canDirectPublish),
        provider: d.provider || 'otp_password',
        classLevel: d.classLevel || 'HSC 2026',
        targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
        institution: d.institution || '',
        isPremium: Boolean(d.isPremium),
        points: typeof d.points === 'number' ? d.points : 0,
        rank: typeof d.rank === 'number' ? d.rank : 0,
        streakDays: typeof d.streakDays === 'number' ? d.streakDays : 0,
        examsTaken: typeof d.examsTaken === 'number' ? d.examsTaken : 0,
        questionsSolved: typeof d.questionsSolved === 'number' ? d.questionsSolved : 0,
        avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
        joinedDate: d.joinedDate || 'আজ',
        createdAt: d.createdAt || new Date().toISOString(),
        updatedAt: d.updatedAt || new Date().toISOString(),
        lastLoginAt: d.lastLoginAt || new Date().toISOString(),
        passwordHash: d.passwordHash || d.password_hash,
        passwordSalt: d.passwordSalt || d.password_salt,
      });

      // A. Direct doc fetch by UID
      if (targetUid) {
        const docSnap = await usersCol.doc(targetUid).get();
        if (docSnap.exists) {
          const d = docSnap.data() as any;
          let userRoll = extractRollNumberFromUserData(d);
          if (!userRoll) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', targetUid).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          if (!userRoll && (d.email === 'hasibdotcom2025@gmail.com' || targetUid === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
            userRoll = 'HL-000001';
          }
          const localU = getStoredUsers().find((u) => u.uid === targetUid || u.id === targetUid);
          if (!userRoll && localU && localU.rollNumber) {
            userRoll = localU.rollNumber;
          }
          const built = buildUserFromDoc(docSnap.id, d, userRoll || '', localU);
          cacheUserLookup(built);
          return built;
        }
        try {
          const linkedSnap = await usersCol.where('socialUids', 'array-contains', targetUid).limit(1).get();
          if (!linkedSnap.empty) {
            const doc = linkedSnap.docs[0];
            const d = doc.data() as any;
            let userRoll = extractRollNumberFromUserData(d);
            if (!userRoll) {
              try {
                const regSnap = await adminFs.collection('roll_registry').where('uid', '==', doc.id).limit(1).get();
                if (!regSnap.empty) {
                  const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                  if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
                }
              } catch {}
            }
            const built = buildUserFromDoc(doc.id, d, userRoll || '');
            cacheUserLookup(built);
            return built;
          }
        } catch {}
      }

      // B. Query by rollNumber (Exact and HL- prefix)
      if (cleanRoll) {
        const rollVariations = [cleanRoll];
        if (!cleanRoll.startsWith('HL-')) {
          rollVariations.push(`HL-${cleanRoll}`);
        }
        for (const r of rollVariations) {
          let qSnap = await usersCol.where('rollNumber', '==', r).limit(1).get();
          if (qSnap.empty) {
            qSnap = await usersCol.where('roll_number', '==', r).limit(1).get();
          }
          if (qSnap.empty) {
            qSnap = await usersCol.where('permanentRoll', '==', r).limit(1).get();
          }
          if (!qSnap.empty) {
            const doc = qSnap.docs[0];
            const d = doc.data() as any;
            const built = buildUserFromDoc(doc.id, d, extractRollNumberFromUserData(d) || r);
            cacheUserLookup(built);
            return built;
          }
        }
      }

      // C. Query by email (case-insensitive across email, emailLower, and Firebase Auth UID)
      if (cleanEmail) {
        let qSnap = await usersCol.where('email', '==', cleanEmail).limit(1).get();
        if (qSnap.empty) {
          qSnap = await usersCol.where('emailLower', '==', cleanEmail).limit(1).get();
        }
        let matchedDoc: FirebaseFirestore.DocumentSnapshot | null = !qSnap.empty ? qSnap.docs[0] : null;
        if (!matchedDoc) {
          const authSdk = getAdminAuth();
          if (authSdk) {
            try {
              const fbUserByEmail = await authSdk.getUserByEmail(cleanEmail);
              if (fbUserByEmail?.uid) {
                const candidateDoc = await usersCol.doc(fbUserByEmail.uid).get();
                if (candidateDoc.exists) {
                  matchedDoc = candidateDoc;
                } else {
                  const linkedByFbUid = await usersCol.where('socialUids', 'array-contains', fbUserByEmail.uid).limit(1).get();
                  if (!linkedByFbUid.empty) {
                    matchedDoc = linkedByFbUid.docs[0];
                  }
                }
              }
            } catch {}
          }
        }
        if (matchedDoc && matchedDoc.exists) {
          const d = matchedDoc.data() as any;
          let userRoll = extractRollNumberFromUserData(d);
          if (!userRoll) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', matchedDoc.id).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          if (!userRoll && (cleanEmail === 'hasibdotcom2025@gmail.com' || matchedDoc.id === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
            userRoll = 'HL-000001';
          }
          const built = buildUserFromDoc(matchedDoc.id, d, userRoll, undefined, cleanEmail);
          cacheUserLookup(built);
          return built;
        }
      }

      // D. Query by phone / phoneNumber
      if (cleanPhone && cleanPhone.length >= 11) {
        let qSnap = await usersCol.where('phone', '==', cleanPhone).limit(1).get();
        if (qSnap.empty) {
          qSnap = await usersCol.where('phoneNumber', '==', cleanPhone).limit(1).get();
        }
        if (!qSnap.empty) {
          const doc = qSnap.docs[0];
          const d = doc.data() as any;
          let userRoll = extractRollNumberFromUserData(d);
          if (!userRoll) {
            try {
              const regSnap = await adminFs.collection('roll_registry').where('uid', '==', doc.id).limit(1).get();
              if (!regSnap.empty) {
                const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
                if (r && isValidRollNumber(r)) userRoll = normalizeRollNumber(r);
              }
            } catch {}
          }
          const built = buildUserFromDoc(doc.id, d, userRoll, undefined, '', cleanPhone);
          cacheUserLookup(built);
          return built;
        }
      }
    } catch (fsErr: any) {
      handleFirestoreReadError('HasibLearn User Lookup', fsErr);
    }
  }

  // 2. Local memory / file store lookup (development mode or fallback)
  const users = getStoredUsers();
  const localMatch = users.find((u) => {
    const uRoll = (extractRollNumberFromUserData(u) || u.rollNumber || '').toUpperCase();
    const uEmail = (u.email || '').toLowerCase().trim();
    const uPhone1 = normalizePhoneNumber(u.phone || '');
    const uPhone2 = normalizePhoneNumber(u.phoneNumber || '');
    const uUid = (u.uid || u.id || '').trim();

    const uSocialUids: string[] = Array.isArray((u as any).socialUids) ? (u as any).socialUids : [];

    if (targetUid && (uUid === targetUid || uSocialUids.includes(targetUid))) return true;
    if (cleanRoll && (uRoll === cleanRoll || uRoll === `HL-${cleanRoll}`)) return true;
    if (cleanEmail && uEmail === cleanEmail) return true;
    if (cleanPhone && (uPhone1 === cleanPhone || uPhone2 === cleanPhone)) return true;
    if (cleanId && (cleanId === uEmail || cleanId === uPhone1 || cleanId === uPhone2 || cleanId.toUpperCase() === uRoll)) return true;
    return false;
  });

  if (localMatch) {
    let localRoll = extractRollNumberFromUserData(localMatch);
    if (!localRoll && (localMatch.email === 'hasibdotcom2025@gmail.com' || localMatch.id === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
      localRoll = 'HL-000001';
    }
    if (localRoll) {
      localMatch.rollNumber = localRoll;
    }
    cacheUserLookup(localMatch);
    return localMatch;
  }

  // Fallback to cached snapshot users if local store didn't have this Firestore-only user
  if (firestoreUsersSnapshotCache?.docs?.length) {
    const snapMatch = firestoreUsersSnapshotCache.docs.find((u) => {
      const uRoll = (extractRollNumberFromUserData(u) || u.rollNumber || '').toUpperCase();
      const uEmail = (u.email || '').toLowerCase().trim();
      const uPhone1 = normalizePhoneNumber(u.phone || '');
      const uPhone2 = normalizePhoneNumber(u.phoneNumber || '');
      const uUid = (u.uid || u.id || '').trim();
      if (targetUid && uUid === targetUid) return true;
      if (cleanRoll && (uRoll === cleanRoll || uRoll === `HL-${cleanRoll}`)) return true;
      if (cleanEmail && uEmail === cleanEmail) return true;
      if (cleanPhone && (uPhone1 === cleanPhone || uPhone2 === cleanPhone)) return true;
      return false;
    });
    if (snapMatch) {
      cacheUserLookup(snapMatch);
      return { ...snapMatch };
    }
  }

  return null;
}

// Update user in Firestore and local store (STRICT IMMUTABILITY ENFORCED)
async function saveUserDocument(
  user: StoredUser,
  updates: Partial<StoredUser> = {},
  options?: { allowAdminStatsUpdate?: boolean }
): Promise<void> {
  const safeUpdates: Partial<StoredUser> =
    updates && typeof updates === 'object' ? { ...updates } : {};

  // CRITICAL: Permanent Roll Number Immutability Rule
  // Roll Number is permanently fixed upon account creation. Any attempt to mutate or update it is strictly deleted!
  if (safeUpdates.rollNumber && normalizeRollNumber(safeUpdates.rollNumber) !== normalizeRollNumber(user.rollNumber)) {
    console.warn(`[Security Alert] Blocked attempt to mutate permanent rollNumber from ${user.rollNumber} to ${safeUpdates.rollNumber}`);
  }
  delete (safeUpdates as any).rollNumber;

  // Role is NEVER mutated through saveUserDocument; role updates use dedicated role endpoints
  delete (safeUpdates as any).role;
  delete (safeUpdates as any).currentEntitlement;

  if (!options?.allowAdminStatsUpdate) {
    // Strictly strip privileged and sensitive fields from caller updates
    delete (safeUpdates as any).isPremium;
    delete (safeUpdates as any).points;
    delete (safeUpdates as any).rank;
    delete (safeUpdates as any).tier;
    delete (safeUpdates as any).subscriptionStatus;
  }

  const updatedUser: StoredUser = {
    ...user,
    ...safeUpdates,
    rollNumber: user.rollNumber,
    updatedAt: new Date().toISOString(),
  };

  const adminFs = getAdminFirestore();
  if (adminFs && (user.uid || user.id)) {
    try {
      const docRef = adminFs.collection('users').doc(user.uid || user.id);
      const fsPayload: Record<string, any> = {
        updatedAt: updatedUser.updatedAt,
      };
      const standardFields = [
        'lastLoginAt', 'name', 'classLevel', 'targetExam', 'institution',
        'avatarUrl', 'userAvatarUrl', 'photoURL', 'dateOfBirth', 'department', 'preferredSubjects',
        'preferredLanguage', 'learningGoal', 'bio', 'upazila', 'district', 'division',
        'capitalCity', 'country', 'address', 'gender', 'guardianPhone',
        'showOnPublicLeaderboard', 'provider', 'linkedProviders', 'socialUids', 'emailLower',
        'emailVerified', 'otpVerified', 'socialOtpVerified', 'otpVerifiedAt',
      ];
      const adminFields = options?.allowAdminStatsUpdate
        ? [
            'email', 'isPremium', 'tier', 'subscriptionStatus',
            'points', 'rank', 'streakDays', 'studyStreak', 'longestStreak',
            'examsTaken', 'questionsSolved', 'avgAccuracy', 'studyTimeMinutes',
            'joinedDate', 'teacherTitleBn', 'teacherSubjects', 'teacherInstitution', 'experienceYears',
          ]
        : [];
      for (const field of [...standardFields, ...adminFields]) {
        if ((safeUpdates as any)[field] !== undefined) {
          fsPayload[field] = (safeUpdates as any)[field];
        }
      }
      if (safeUpdates.passwordHash) {
        fsPayload.passwordHash = safeUpdates.passwordHash;
        fsPayload.password_hash = safeUpdates.passwordHash;
      }
      if (safeUpdates.passwordSalt) {
        fsPayload.passwordSalt = safeUpdates.passwordSalt;
        fsPayload.password_salt = safeUpdates.passwordSalt;
      }
      if (safeUpdates.phone !== undefined) {
        fsPayload.phone = safeUpdates.phone;
        fsPayload.phoneNumber = safeUpdates.phone;
      }
      await docRef.set(fsPayload, { merge: true });
    } catch (fsErr: any) {
      console.warn('[HasibLearn User Update] Firestore save notice:', fsErr?.message);
    }
  }

  // Also sync to local store in development
  if (!isProduction()) {
    const users = getStoredUsers();
    const idx = users.findIndex((u) => (u.uid || u.id) === (user.uid || user.id) || (user.rollNumber && u.rollNumber === user.rollNumber));
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...updatedUser };
      saveStoredUsers(users);
    }
  }
  invalidateUserLookupCaches(updatedUser);
  cacheUserLookup(updatedUser);
}

// Internal helper for server-authored learning statistics & gamification persistence
async function persistServerAuthoredUserStats(
  uid: string,
  stats: Partial<Pick<StoredUser, 'points' | 'streakDays' | 'examsTaken' | 'questionsSolved' | 'avgAccuracy' | 'rank'>>
): Promise<StoredUser | null> {
  if (!uid) return null;
  const nowIso = new Date().toISOString();
  let matchedUser = await findUserByAnyIdentifier({ uid });

  if (!isProduction()) {
    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.uid === uid || u.id === uid);
    if (idx !== -1) {
      users[idx] = {
        ...users[idx],
        ...stats,
        updatedAt: nowIso,
      };
      saveStoredUsers(users);
      matchedUser = users[idx];
    }
  }

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      await adminFs.collection('users').doc(uid).set(
        {
          ...stats,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    } catch (err: any) {
      console.warn('[HasibLearn Stats Persist] Firestore write notice:', err?.message);
    }
  }

  if (matchedUser) {
    matchedUser = { ...matchedUser, ...stats, updatedAt: nowIso };
    invalidateUserLookupCaches(matchedUser);
    cacheUserLookup(matchedUser);
  }
  return matchedUser;
}

// Authoritative Admin-only user mutation helper (persists role, status, teacherStatus, canDirectPublish, etc.)
async function saveAdminUserUpdate(user: StoredUser, updates: Record<string, any>): Promise<StoredUser> {
  const safeUpdates: Record<string, any> = { ...updates };
  delete safeUpdates.rollNumber;
  delete safeUpdates.uid;
  delete safeUpdates.id;

  const nowIso = new Date().toISOString();
  const updatedUser: StoredUser = {
    ...user,
    ...safeUpdates,
    rollNumber: user.rollNumber,
    updatedAt: nowIso,
  };

  const adminFs = getAdminFirestore();
  if (adminFs && (user.uid || user.id)) {
    try {
      await adminFs.collection('users').doc(user.uid || user.id).set({
        ...safeUpdates,
        updatedAt: nowIso,
      }, { merge: true });
    } catch (fsErr: any) {
      console.warn('[HasibLearn Admin User Update] Firestore save notice:', fsErr?.message);
    }
  }

  if (!isProduction()) {
    const users = getStoredUsers();
    const idx = users.findIndex((u) => (u.uid || u.id) === (user.uid || user.id) || u.rollNumber === user.rollNumber);
    if (idx !== -1) {
      users[idx] = updatedUser;
      saveStoredUsers(users);
    }
  }

  // Synchronize Firebase Auth Custom Claims so Firestore & Storage Rules stay authoritative
  const adminAuth = getAdminAuth();
  const targetUid = user.uid || user.id;
  if (adminAuth && targetUid) {
    try {
      await adminAuth.setCustomUserClaims(targetUid, {
        role: updatedUser.role || 'student',
        admin: updatedUser.role === 'admin' || targetUid === ADMIN_UID,
        teacherStatus: updatedUser.teacherStatus || 'none',
        canDirectPublish: Boolean(updatedUser.canDirectPublish),
      });
    } catch {
      // Non-Firebase / OTP-only synthetic user without Firebase Auth record
    }
  }

  invalidateUserLookupCaches(updatedUser);
  cacheUserLookup(updatedUser);
  return updatedUser;
}


// Mail transporter factory with graceful configuration verification
function getMailTransporter() {
  const rawHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim().replace(/^[a-zA-Z]*:?\/\//, '');
  const host = !rawHost || rawHost.toLowerCase() === 'gmail.com' ? 'smtp.gmail.com' : rawHost;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    tls: {
      rejectUnauthorized: false,
    },
  });
}

function parseEmailSender(fromStr?: string, defaultEmail = 'hasiblearnsupport@gmail.com'): { name: string; email: string } {
  if (!fromStr || typeof fromStr !== 'string') {
    return { name: 'Hasib Learn', email: defaultEmail };
  }
  const clean = fromStr.trim();
  const match = clean.match(/^(?:["']?([^"']+)["']?\s*<)?([^>]+)>?$/);
  if (match) {
    const name = (match[1] || 'Hasib Learn').trim();
    const email = (match[2] || defaultEmail).trim();
    return { name: name === 'HasibLearn' ? 'Hasib Learn' : name || 'Hasib Learn', email: email || defaultEmail };
  }
  return { name: 'Hasib Learn', email: clean || defaultEmail };
}

function buildBrevoEmailPayload(
  toEmail: string,
  subject: string,
  htmlContent: string,
  plainText: string,
  customEnv: Record<string, string | undefined> = process.env,
  headers?: Record<string, string>
) {
  const rawFrom = customEnv.BREVO_FROM_EMAIL || customEnv.BREVO_SENDER_EMAIL || '';
  const parsedSender = parseEmailSender(rawFrom, 'hasiblearnsupport@gmail.com');
  const senderObj = {
    name: parsedSender.name || 'Hasib Learn',
    email: parsedSender.email || 'hasiblearnsupport@gmail.com',
  };
  return {
    sender: senderObj,
    replyTo: senderObj,
    to: [{ email: toEmail.trim() }],
    subject,
    htmlContent,
    textContent: plainText,
    ...(headers && Object.keys(headers).length > 0 ? { headers } : {}),
  };
}

function formatBrevoHttpFailure(status: number, data: Record<string, any>): string {
  const rawMessage = String(data?.message || data?.error || '').trim();
  const lowerMsg = rawMessage.toLowerCase();

  if (status === 401 || lowerMsg.includes('unauthorized') || lowerMsg.includes('key not found') || lowerMsg.includes('api-key')) {
    return 'Brevo API Key সঠিক নয় অথবা অকার্যকর (HTTP 401)। অনুগ্রহ করে সার্ভারের BREVO_API_KEY যাচাই করুন।';
  }
  if (lowerMsg.includes('sender') || lowerMsg.includes('not validated') || lowerMsg.includes('not verified')) {
    return 'Brevo-তে প্রেরক ইমেইল (hasiblearnsupport@gmail.com) ভেরিফাই করা নেই। অনুগ্রহ করে Brevo Senders প্যানেলে ইমেইলটি ভেরিফাই করুন।';
  }
  if (status === 429 || lowerMsg.includes('limit') || lowerMsg.includes('quota') || lowerMsg.includes('credit')) {
    return 'Brevo ইমেইল পাঠানোর দৈনিক সীমা পূর্ণ হয়েছে (HTTP 429)। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  if (status === 400 && (lowerMsg.includes('email') || lowerMsg.includes('invalid'))) {
    return 'প্রদত্ত ইমেইল ঠিকানাটি গ্রহণযোগ্য নয়। অনুগ্রহ করে সঠিক ইমেইল দিন।';
  }
  return `Brevo ইমেইল সার্ভিস ত্রুটি (HTTP ${status})${rawMessage ? `: ${rawMessage}` : ''}`;
}

let lastEmailDispatchMeta: {
  provider: string;
  success: boolean;
  httpStatus?: number;
  senderEmail?: string;
  detail: string;
  at: string;
} | null = null;

// Send OTP email with cloud-resilient multi-tiered delivery:
// 1. Brevo HTTPS API (Port 443 — fast & never blocked by Render/Cloud outbound SMTP port limits)
// 2. Direct Authenticated SMTP (Google Port 465/587)
// 3. Resend HTTPS API (Port 443)
// 4. SendGrid HTTPS API (Port 443)
async function sendOtpEmail(
  toEmail: string,
  code: string,
  type: 'forgot_password' | 'signup' | 'login' | 'admin_grant'
): Promise<{
  sent: boolean;
  messageId?: string;
  error?: string;
  isConfigured: boolean;
  provider?: string;
  referenceId?: string;
  sentTimeDhaka?: string;
  subject?: string;
  senderEmail?: string;
  headingText?: string;
  subtitleText?: string;
}> {
  const sentAtDate = new Date();
  const sentTimeDhaka = sentAtDate.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const emailRefToken = crypto.randomBytes(2).toString('hex').toUpperCase();
  const entityRefId = `hl-otp-${type}-${Date.now()}-${emailRefToken}`;
  const uniqueEmailHeaders: Record<string, string> = {
    'X-Entity-Ref-ID': entityRefId,
    'X-Priority': '1 (Highest)',
    Importance: 'high',
    'X-MSMail-Priority': 'High',
    'X-Auto-Response-Suppress': 'OOF, AutoReply',
    'Auto-Submitted': 'auto-generated',
  };

  const baseSubject =
    type === 'forgot_password'
      ? `${code} is your Hasib Learn Password Reset OTP`
      : type === 'login'
      ? `${code} is your Hasib Learn Login OTP`
      : type === 'admin_grant'
      ? `${code} is your Hasib Learn Admin Approval OTP`
      : `${code} is your Hasib Learn Verification OTP`;

  // Unique timestamp + ref tag prevents Gmail/Inbox conversation stacking so every new OTP triggers a fresh screen notification
  const subject = `${baseSubject} [${sentTimeDhaka} · #${emailRefToken}]`;

  const plainText = `Your Hasib Learn OTP is ${code}. Valid for 5 minutes (Account: ${toEmail}, Ref: #${emailRefToken}). Never share this code with anyone.`;

  const logoCandidates = [
    path.join(process.cwd(), 'public', 'assets', 'branding', 'hasiblearn-logo-icon-64.png'),
    path.join(process.cwd(), 'dist', 'assets', 'branding', 'hasiblearn-logo-icon-64.png'),
  ];
  let logoBuffer: Buffer | null = null;
  for (const candidate of logoCandidates) {
    try {
      if (fs.existsSync(candidate)) {
        logoBuffer = fs.readFileSync(candidate);
        break;
      }
    } catch {
      // Ignore missing local icon file
    }
  }

  const rawEnvBase = (
    process.env.PUBLIC_APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.APP_URL &&
    !process.env.APP_URL.includes('ais-dev-') &&
    !process.env.APP_URL.includes('localhost') &&
    !process.env.APP_URL.includes('127.0.0.1')
      ? process.env.APP_URL
      : '') ||
    'https://hasiblearn.onrender.com'
  )
    .trim()
    .replace(/\/+$/, '');
  const publicLogoUrl = `${rawEnvBase}/assets/branding/hasiblearn-logo-icon-64.png?v=20261205`;

  const headingText =
    type === 'forgot_password'
      ? 'পাসওয়ার্ড রিসেট ওটিপি কোড'
      : type === 'login'
      ? 'লগইন ভেরিফিকেশন ওটিপি কোড'
      : type === 'admin_grant'
      ? 'অ্যাডমিন অনুমোদন ভেরিফিকেশন ওটিপি'
      : 'অ্যাকাউন্ট ভেরিফিকেশন ওটিপি কোড';

  const subtitleText =
    type === 'forgot_password'
      ? 'পাসওয়ার্ড পরিবর্তনের জন্য নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:'
      : type === 'login'
      ? 'নিরাপদ লগইনের জন্য নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:'
      : type === 'admin_grant'
      ? 'অন্য ব্যবহারকারীকে অ্যাডমিন (Admin) রোল প্রদান নিশ্চিত করতে নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:'
      : 'অ্যাকাউন্ট ভেরিফাই করতে নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:';

  const otpDigits = String(code || '')
    .trim()
    .padEnd(6, ' ')
    .slice(0, 6)
    .split('');

  const buildOtpEmailHtml = (logoSrc: string) => `
  <!DOCTYPE html>
  <html lang="bn">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #ecf7f3; color: #0f172a;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">
      Your Hasib Learn OTP is ${code} (for ${String(toEmail || '').replace(/[&<>"']/g, '')}). Valid for 5 minutes. Never share this verification code with anyone.
      &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #ecf7f3; padding: 14px 10px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 416px; background-color: #ffffff; border: 1px solid #d1fae5; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 32px -8px rgba(5, 150, 105, 0.16);">
            <!-- Top Premier Gradient Bar -->
            <tr>
              <td style="height: 4px; background: linear-gradient(90deg, #0A5363 0%, #059669 55%, #10B981 100%); font-size: 0; line-height: 0;">&nbsp;</td>
            </tr>

            <!-- Sleek Brand Header -->
            <tr>
              <td style="padding: 12px 16px; background: linear-gradient(135deg, #f2fbf8 0%, #ecfdf5 100%); border-bottom: 1px solid #e2e8f0;">
                <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                  <tr>
                    <td align="left" valign="middle">
                      <table cellpadding="0" cellspacing="0" role="presentation">
                        <tr>
                          <td valign="middle" style="padding-right: 9px;">
                            <img src="${logoSrc}" width="32" height="32" alt="Hasib Learn" style="display: block; width: 32px; height: 32px; border: 0; border-radius: 8px;" />
                          </td>
                          <td valign="middle">
                            <div style="font-size: 16px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px; line-height: 1.1;">
                              Hasib <span style="color: #059669;">Learn</span>
                            </div>
                            <div style="font-size: 10px; color: #64748b; font-weight: 600; margin-top: 1px;">
                              নিরাপদ ভেরিফিকেশন পোর্টাল
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display: inline-block; padding: 3px 9px; border-radius: 8px; background-color: #d1fae5; border: 1px solid #a7f3d0; color: #065f46; font-size: 10px; font-weight: 800; letter-spacing: 0.2px;">
                        ${sentTimeDhaka} · #${emailRefToken}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Compact OTP Body -->
            <tr>
              <td style="padding: 16px 16px 14px 16px; text-align: center;">
                <h2 style="margin: 0 0 4px 0; font-size: 15.5px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                  ${headingText}
                </h2>
                <p style="margin: 0 0 12px 0; font-size: 12px; line-height: 1.45; color: #475569;">
                  ${subtitleText}
                </p>

                <!-- Premier 6-Box Digit Card + Dedicated Contiguous Tap-to-Select Copy Block -->
                <div style="background: linear-gradient(145deg, #f2fbf8 0%, #ecfdf5 100%); border: 1px solid #a7f3d0; border-radius: 16px; padding: 12px 10px 10px 10px; margin: 0 0 10px 0;">
                  <table cellpadding="0" cellspacing="0" role="presentation" align="center" style="margin: 0 auto;">
                    <tr>
                      ${otpDigits
                        .map(
                          (d, idx) => `
                      <td style="padding: 0 ${idx === 2 ? '5px 0 2.5px' : '2.5px'};">
                        <div style="width: 38px; height: 44px; line-height: 44px; text-align: center; background-color: #ffffff; border: 1.5px solid #6ee7b7; border-radius: 10px; font-size: 22px; font-weight: 900; color: #0A5363; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; box-shadow: 0 2px 6px rgba(5, 150, 105, 0.1);">
                          ${d}
                        </div>
                      </td>`
                        )
                        .join('')}
                    </tr>
                  </table>

                  <div style="margin-top: 10px; background-color: #ffffff; border: 1.5px dashed #10B981; border-radius: 12px; padding: 8px 10px;">
                    <div style="font-size: 10px; font-weight: 700; color: #065f46; letter-spacing: 0.2px; margin-bottom: 2px;">
                      দ্রুত কপি করতে নিচের কোডটি চেপে ধরে কপি করুন
                    </div>
                    <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 24px; font-weight: 900; color: #059669; letter-spacing: 4px; user-select: all; -webkit-user-select: all; -moz-user-select: all; display: inline-block; padding: 2px 10px; background-color: #ecfdf5; border-radius: 8px;">${code}</div>
                    <div style="font-size: 10.5px; color: #475569; margin-top: 4px;">
                      সময়: <strong style="color: #0f172a;">${sentTimeDhaka}</strong> &nbsp;&bull;&nbsp; মেয়াদ: <strong style="color: #059669;">৫ মিনিট</strong> &nbsp;&bull;&nbsp; রেফ: <strong style="color: #0f172a;">#${emailRefToken}</strong>
                    </div>
                  </div>
                </div>

                <!-- Concise Security Notice -->
                <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 7px 10px; text-align: left;">
                  <p style="margin: 0; font-size: 10.5px; color: #78350f; line-height: 1.4;">
                    <strong>নিরাপত্তা বার্তা:</strong> এই ওটিপি কোডটি কাউকে জানাবেন না। আপনি অনুরোধ না করলে দ্রুত পাসওয়ার্ড পরিবর্তন করুন।
                  </p>
                </div>
              </td>
            </tr>

            <!-- Minimal Security Footer -->
            <tr>
              <td style="padding: 8px 16px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
                <p style="margin: 0; font-size: 10px; color: #64748b;">
                  Hasib Learn Security &middot; Automated verification message
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>
  `;

  const htmlContent = buildOtpEmailHtml(publicLogoUrl);
  const inlineCidHtmlContent = logoBuffer ? buildOtpEmailHtml('cid:hasiblearn-logo') : htmlContent;

  let lastProviderError = '';

  // 1. Primary Cloud Method: Brevo (Sendinblue) HTTPS API (Port 443)
  const brevoApiKey = (process.env.BREVO_API_KEY || process.env.SIB_API_KEY || '').trim();
  if (brevoApiKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      const brevoPayload = buildBrevoEmailPayload(
        toEmail,
        subject,
        htmlContent,
        plainText,
        process.env,
        uniqueEmailHeaders
      );
      const brevoEndpoint = (process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email').trim();

      const res = await fetch(brevoEndpoint, {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(brevoPayload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = (await res.json().catch(() => ({}))) as Record<string, any>;
      if (res.ok && (data?.messageId || res.status === 201 || res.status === 202)) {
        lastEmailDispatchMeta = {
          provider: 'brevo_https',
          success: true,
          httpStatus: res.status,
          senderEmail: brevoPayload.sender.email,
          detail: `Accepted by Brevo (${data.messageId ? 'messageId received' : `HTTP ${res.status}`})`,
          at: new Date().toISOString(),
        };
        console.log(
          `[HasibLearn Brevo Success] OTP Email accepted by Brevo for ${maskIdentifier(toEmail)} from ${brevoPayload.sender.email}. MessageId: ${data.messageId || 'accepted'}`
        );
        return {
          sent: true,
          messageId: data.messageId || `brevo-${res.status}`,
          isConfigured: true,
          provider: 'brevo_https',
          referenceId: emailRefToken,
          sentTimeDhaka,
          subject,
          senderEmail: brevoPayload.sender.email,
          headingText,
          subtitleText,
        };
      } else {
        lastProviderError = formatBrevoHttpFailure(res.status, data);
        lastEmailDispatchMeta = {
          provider: 'brevo_https',
          success: false,
          httpStatus: res.status,
          senderEmail: brevoPayload.sender.email,
          detail: String(data?.message || data?.error || `HTTP ${res.status}`).slice(0, 140),
          at: new Date().toISOString(),
        };
        console.error(`[HasibLearn Brevo Error] HTTP ${res.status} (sender: ${brevoPayload.sender.email}):`, data?.message || data?.error || `HTTP ${res.status}`);
      }
    } catch (fetchErr: any) {
      lastProviderError =
        fetchErr?.name === 'AbortError'
          ? 'Brevo ইমেইল সার্ভারে সংযোগের সময়সীমা শেষ হয়েছে (Timeout)।'
          : `Brevo সার্ভারে সংযোগ ব্যর্থ হয়েছে: ${fetchErr?.message || 'Network error'}`;
      lastEmailDispatchMeta = {
        provider: 'brevo_https',
        success: false,
        senderEmail: process.env.BREVO_FROM_EMAIL || process.env.BREVO_SENDER_EMAIL || 'hasiblearnsupport@gmail.com',
        detail: String(fetchErr?.message || 'Brevo network/timeout error').slice(0, 140),
        at: new Date().toISOString(),
      };
      console.error('[HasibLearn Brevo Network Error]:', fetchErr?.message || 'Brevo network error');
    }
  }

  // 2. Fallback Method: Authenticated SMTP Transporter
  const transporter = getMailTransporter();
  if (transporter) {
    try {
      const smtpFromParsed = parseEmailSender(
        process.env.SMTP_FROM || process.env.SMTP_USER,
        'hasiblearnsupport@gmail.com'
      );
      const fromAddress = `"${smtpFromParsed.name}" <${smtpFromParsed.email}>`;
      const info = await transporter.sendMail({
        from: fromAddress,
        to: toEmail.trim(),
        subject,
        text: plainText,
        html: inlineCidHtmlContent,
        messageId: `<${entityRefId}@hasiblearn.app>`,
        priority: 'high',
        headers: uniqueEmailHeaders,
        ...(logoBuffer
          ? {
              attachments: [
                {
                  filename: 'hasiblearn-logo.png',
                  content: logoBuffer,
                  cid: 'hasiblearn-logo',
                  contentType: 'image/png',
                },
              ],
            }
          : {}),
      });
      lastEmailDispatchMeta = {
        provider: 'nodemailer_smtp',
        success: true,
        senderEmail: smtpFromParsed.email,
        detail: `Delivered via SMTP (${lastProviderError ? `after Brevo error: ${lastProviderError.slice(0, 60)}` : 'direct'})`,
        at: new Date().toISOString(),
      };
      console.log(`[HasibLearn SMTP Success] OTP Email accepted and delivered via SMTP for ${maskIdentifier(toEmail)}. MessageId: ${info.messageId}`);
      return {
        sent: true,
        messageId: info.messageId,
        isConfigured: true,
        provider: 'nodemailer_smtp',
        referenceId: emailRefToken,
        sentTimeDhaka,
        subject,
        senderEmail: smtpFromParsed.email,
        headingText,
        subtitleText,
      };
    } catch (smtpErr: any) {
      lastProviderError = lastProviderError || `SMTP ডেলিভারি ব্যর্থ হয়েছে: ${smtpErr?.message || 'SMTP error'}`;
      console.error(`[HasibLearn SMTP Error] SMTP failed for ${maskIdentifier(toEmail)}:`, smtpErr?.message || 'SMTP delivery failed');
    }
  }

  // 3. Tertiary Method: Resend HTTPS REST API (Port 443)
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const resendFrom = process.env.RESEND_FROM_EMAIL || process.env.SMTP_FROM || 'Hasib Learn <onboarding@resend.dev>';

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [toEmail.trim()],
          subject,
          html: inlineCidHtmlContent,
          text: plainText,
          headers: uniqueEmailHeaders,
          ...(logoBuffer
            ? {
                attachments: [
                  {
                    filename: 'hasiblearn-logo.png',
                    content: logoBuffer.toString('base64'),
                    content_id: 'hasiblearn-logo',
                  },
                ],
              }
            : {}),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = (await res.json().catch(() => ({}))) as Record<string, any>;
      if (res.ok && data?.id) {
        console.log(`[HasibLearn Resend Success] OTP Email accepted by Resend for ${maskIdentifier(toEmail)}. MessageId: ${data.id}`);
        return {
          sent: true,
          messageId: data.id,
          isConfigured: true,
          provider: 'resend_https',
          referenceId: emailRefToken,
          sentTimeDhaka,
          subject,
          senderEmail: parseEmailSender(resendFrom, 'hasiblearnsupport@gmail.com').email,
          headingText,
          subtitleText,
        };
      } else {
        const errMsg = data?.message || `Resend API HTTP ${res.status}`;
        lastProviderError = lastProviderError || errMsg;
        console.error(`[HasibLearn Resend Error] HTTP ${res.status}:`, errMsg);
      }
    } catch (fetchErr: any) {
      lastProviderError = lastProviderError || `Resend network error: ${fetchErr?.message || 'unknown'}`;
      console.error('[HasibLearn Resend Network Error]:', fetchErr?.message || 'Resend network error');
    }
  }

  // 4. SendGrid HTTPS REST API (Port 443)
  const sendgridApiKey = (process.env.SENDGRID_API_KEY || '').trim();
  if (sendgridApiKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const sendgridParsed = parseEmailSender(
        process.env.SENDGRID_FROM_EMAIL || process.env.BREVO_FROM_EMAIL,
        'hasiblearnsupport@gmail.com'
      );

      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sendgridApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: toEmail.trim() }] }],
          from: { email: sendgridParsed.email, name: sendgridParsed.name },
          subject,
          headers: uniqueEmailHeaders,
          content: [
            { type: 'text/plain', value: plainText },
            { type: 'text/html', value: htmlContent },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok || res.status === 202) {
        console.log(`[HasibLearn SendGrid Success] OTP Email accepted by SendGrid for ${maskIdentifier(toEmail)}.`);
        return {
          sent: true,
          isConfigured: true,
          provider: 'sendgrid_https',
          referenceId: emailRefToken,
          sentTimeDhaka,
          subject,
          senderEmail: sendgridParsed.email,
          headingText,
          subtitleText,
        };
      } else {
        const text = await res.text().catch(() => '');
        lastProviderError = lastProviderError || `SendGrid API HTTP ${res.status}`;
        console.error(`[HasibLearn SendGrid Error] HTTP ${res.status}:`, text);
      }
    } catch (sgErr: any) {
      lastProviderError = lastProviderError || `SendGrid network error: ${sgErr?.message || 'unknown'}`;
      console.error('[HasibLearn SendGrid Network Error]:', sgErr?.message || 'SendGrid network error');
    }
  }

  const isConfigured = Boolean(brevoApiKey || transporter || resendApiKey || sendgridApiKey);
  console.warn(`[HasibLearn Email Dispatch Notice] Email could not be sent to ${maskIdentifier(toEmail)}. isConfigured: ${isConfigured}`);
  return {
    sent: false,
    isConfigured,
    error: isConfigured
      ? lastProviderError || 'ইমেইল ওটিপি পাঠানো সম্ভব হয়নি। অনুগ্রহ করে আপনার ইমেইল ঠিকানা যাচাই করে আবার চেষ্টা করুন।'
      : 'ইমেইল সার্ভিস কনফিগার করা হয়নি। অনুগ্রহ করে সার্ভারের Environment Variables-এ BREVO_API_KEY এবং BREVO_FROM_EMAIL (hasiblearnsupport@gmail.com) সেট করুন।',
  };
}

function maskIdentifier(id: string): string {
  if (!id) return '';
  if (id.includes('@')) {
    const [user, domain] = id.split('@');
    const masked = user.length <= 2 ? user[0] + '*' : user[0] + '*'.repeat(Math.max(1, user.length - 2)) + user.slice(-1);
    return `${masked}@${domain}`;
  }
  if (id.length >= 7) {
    return id.slice(0, 3) + '****' + id.slice(-3);
  }
  return id.slice(0, 2) + '***';
}

// Unified SMS Gateway Dispatcher with Bangladesh Gateway Providers (e.g. Greenweb, BulkSMSBD, Twilio)
async function sendSmsOtp(
  phoneNumber: string,
  code: string,
  purpose: string
): Promise<{ sent: boolean; messageId?: string; error?: string; isConfigured: boolean }> {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  const smsApiKey = process.env.SMS_API_KEY || process.env.GREENWEB_API_KEY || process.env.BULKSMS_API_KEY;
  const smsSenderId = process.env.SMS_SENDER_ID || process.env.SMS_SENDER || 'HasibLearn';
  const smsEndpoint = process.env.SMS_GATEWAY_URL || process.env.SMS_API_URL;

  // Strict check: if no SMS gateway credentials exist, NEVER claim success!
  if (!smsApiKey || (!smsEndpoint && !process.env.GREENWEB_API_KEY && !process.env.BULKSMS_API_KEY)) {
    console.warn(`[HasibLearn SMS Gateway Notice] SMS gateway unconfigured. SMS_API_KEY is not set.`);
    return {
      sent: false,
      isConfigured: false,
      error: 'এসএমএস গেটওয়ে কনফিগার করা হয়নি। অনুগ্রহ করে ইমেইল ঠিকানা ব্যবহার করে ওটিপি গ্রহণ করুন।'
    };
  }

  try {
    const smsMessage = `Hasib Learn: আপনার ৬ সংখ্যার ভেরিফিকেশন ওটিপি (OTP) কোড হল ${code}। মেয়াদ ৫ মিনিট। এটি কারো সাথে শেয়ার করবেন না।`;
    const endpoint = smsEndpoint || (
      process.env.GREENWEB_API_KEY
        ? 'https://api.greenweb.com.bd/api.php'
        : 'http://bulksmsbd.net/api/smsapi'
    );
    const params = new URLSearchParams({
      token: smsApiKey,
      api_key: smsApiKey,
      to: normalizedPhone.replace(/^\+/, ''),
      number: normalizedPhone.replace(/^\+/, ''),
      message: smsMessage,
      senderid: smsSenderId,
    });

    const response = await fetch(`${endpoint}?${params.toString()}`, {
      method: 'POST',
    });
    const respText = await response.text();
    console.log(`[HasibLearn SMS Gateway Response] Phone: ${maskIdentifier(normalizedPhone)}, Status: ${response.status}`);
    if (response.ok) {
      return { sent: true, messageId: respText.slice(0, 40), isConfigured: true };
    } else {
      return { sent: false, error: `SMS gateway returned status ${response.status}`, isConfigured: true };
    }
  } catch (smsErr: any) {
    console.error('[HasibLearn SMS Gateway Error]', smsErr?.message);
    return { sent: false, error: smsErr?.message || 'SMS delivery failed', isConfigured: true };
  }
}

// Unified OTP Dispatcher for both Email and Phone
async function dispatchAuthOtp(
  identifier: string,
  method: 'email' | 'phone',
  code: string,
  purpose: 'signup' | 'login' | 'recovery' | 'forgot_password'
): Promise<{
  sent: boolean;
  message: string;
  error?: string;
  emailDelivery?: {
    channel: 'email';
    purpose: string;
    recipientMasked: string;
    senderName: string;
    senderEmail: string;
    subject: string;
    referenceId: string;
    sentTimeDhaka: string;
    headingText: string;
    subtitleText: string;
    expiryText: string;
    provider: string;
    messageId?: string;
    deliveredAt: string;
  };
}> {
  if (method === 'email') {
    const emailType: 'forgot_password' | 'signup' | 'login' =
      purpose === 'forgot_password' ? 'forgot_password' : purpose === 'login' ? 'login' : 'signup';
    const emailResult = await sendOtpEmail(identifier, code, emailType);
    if (emailResult.sent) {
      console.log(`[HasibLearn OTP Dispatch] Email successfully sent to ${maskIdentifier(identifier)} via ${emailResult.provider || 'email service'}`);
      return {
        sent: true,
        message: `${identifier} ঠিকানায় ৬ সংখ্যার গোপন OTP কোড পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স অথবা স্প্যাম ফোল্ডার চেক করুন।`,
        emailDelivery: {
          channel: 'email',
          purpose,
          recipientMasked: maskIdentifier(identifier),
          senderName: 'Hasib Learn',
          senderEmail: emailResult.senderEmail || 'hasiblearnsupport@gmail.com',
          subject: emailResult.subject || 'Hasib Learn — ভেরিফিকেশন ওটিপি (OTP) কোড',
          referenceId: emailResult.referenceId || '',
          sentTimeDhaka: emailResult.sentTimeDhaka || '',
          headingText: emailResult.headingText || '',
          subtitleText: emailResult.subtitleText || '',
          expiryText: '৫ মিনিট',
          provider: emailResult.provider || 'email_service',
          messageId: emailResult.messageId,
          deliveredAt: new Date().toISOString(),
        },
      };
    }
    console.warn(`[HasibLearn OTP Error] Email dispatch failed for ${maskIdentifier(identifier)}: ${emailResult.error}`);
    return {
      sent: false,
      error: emailResult.error || 'ইমেইল ডেলিভারি ব্যর্থ হয়েছে।',
      message: emailResult.error || 'OTP পাঠানো সম্ভব হয়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
    };
  } else {
    // Phone OTP Delivery via real SMS Gateway
    const smsResult = await sendSmsOtp(identifier, code, purpose);
    if (!smsResult.sent) {
      console.warn(`[HasibLearn SMS Error] SMS gateway error for ${maskIdentifier(identifier)}: ${smsResult.error}`);
      const msg = !smsResult.isConfigured
        ? 'এসএমএস গেটওয়ে কনফিগার করা হয়নি। অনুগ্রহ করে ইমেইল ঠিকানা ব্যবহার করে ওটিপি গ্রহণ করুন।'
        : 'এসএমএস ওটিপি পাঠানো সম্ভব হয়নি। অনুগ্রহ করে আপনার মোবাইল নম্বর যাচাই করুন অথবা ইমেইল ব্যবহার করুন।';
      return {
        sent: false,
        error: smsResult.error,
        message: msg,
      };
    }
    return {
      sent: true,
      message: `${identifier} নম্বরে ৬ সংখ্যার গোপন OTP কোড পাঠানো হয়েছে।`,
    };
  }
}

function apiRateLimiter(maxRequests = 300, windowMs = 60 * 1000) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Exclude health checks from rate limiting
    if (req.path === '/api/health') return next();

    const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();
    const record = rateLimitMap.get(ip);

    if (!record || record.resetTime <= now) {
      rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'খুব বেশি সংখ্যক রিকোয়েস্ট পাঠানো হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।',
      });
    }

    record.count++;
    next();
  };
}

app.use('/api/', apiRateLimiter(300, 60 * 1000));
app.use(express.json({ limit: '75mb' }));
app.use(express.urlencoded({ limit: '75mb', extended: true }));

// ============================================================================
// 🔍 3-Role System Persistence Stores (Teacher Apps, Exams, Logs, Monitoring)
// ============================================================================
const TEACHER_APPS_FILE = path.join(DATA_DIR, 'teacher_applications.json');
const EXAMS_STORE_FILE = path.join(DATA_DIR, 'exams.json');
const EXAM_SUBMISSIONS_FILE = path.join(DATA_DIR, 'exam_submissions.json');
const ADMIN_ACTIVITY_LOGS_FILE = path.join(DATA_DIR, 'admin_activity_logs.json');
const SYSTEM_EVENTS_FILE = path.join(DATA_DIR, 'system_events.json');

function loadJsonArrayFile<T = any>(filePath: string): T[] {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveJsonArrayFile(filePath: string, rows: any[]): void {
  try {
    atomicWriteFileSync(filePath, JSON.stringify(rows, null, 2));
  } catch (e: any) {
    console.warn(`[HasibLearn Persist] Failed writing ${path.basename(filePath)}:`, e?.message);
  }
}

const teacherApplicationsStore = new Map<string, any>();
for (const appItem of loadJsonArrayFile(TEACHER_APPS_FILE)) {
  if (appItem?.id) teacherApplicationsStore.set(appItem.id, appItem);
}

const roleManagedExamsStore = new Map<string, any>();
for (const examItem of loadJsonArrayFile(EXAMS_STORE_FILE)) {
  if (examItem?.id) roleManagedExamsStore.set(examItem.id, examItem);
}

const adminActivityLogsStore: any[] = loadJsonArrayFile(ADMIN_ACTIVITY_LOGS_FILE);
const systemEventsStore: any[] = loadJsonArrayFile(SYSTEM_EVENTS_FILE);

function persistTeacherApplications(): void {
  saveJsonArrayFile(TEACHER_APPS_FILE, Array.from(teacherApplicationsStore.values()));
}

function persistRoleManagedExams(): void {
  saveJsonArrayFile(EXAMS_STORE_FILE, Array.from(roleManagedExamsStore.values()));
}

async function recordAdminActivity(params: {
  action: string;
  actorUid: string;
  actorEmail?: string;
  actorName?: string;
  targetType?: string;
  targetId?: string;
  targetName?: string;
  detailsBn: string;
  metadata?: Record<string, any>;
}): Promise<any> {
  const entry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };
  adminActivityLogsStore.unshift(entry);
  if (adminActivityLogsStore.length > 500) adminActivityLogsStore.length = 500;
  saveJsonArrayFile(ADMIN_ACTIVITY_LOGS_FILE, adminActivityLogsStore);

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      await adminFs.collection('adminLogs').doc(entry.id).set(entry);
    } catch {}
  }
  return entry;
}

async function recordSystemEvent(params: {
  category: 'api' | 'auth' | 'exam' | 'teacher_app' | 'database' | 'client' | 'system';
  severity: 'info' | 'warning' | 'error' | 'critical';
  moduleName: string;
  messageBn: string;
  detail?: string;
  endpoint?: string;
  statusCode?: number;
  userId?: string;
}): Promise<any> {
  const entry = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };
  systemEventsStore.unshift(entry);
  if (systemEventsStore.length > 400) systemEventsStore.length = 400;
  saveJsonArrayFile(SYSTEM_EVENTS_FILE, systemEventsStore);

  const adminFs = getAdminFirestore();
  if (adminFs && (params.severity === 'error' || params.severity === 'critical')) {
    try {
      await adminFs.collection('securityAlerts').doc(entry.id).set({
        type: `${params.category}_${params.severity}`,
        severity: params.severity === 'error' ? 'warning' : params.severity,
        messageBn: params.messageBn,
        moduleName: params.moduleName,
        endpoint: params.endpoint || '',
        timestamp: entry.timestamp,
      });
    } catch {}
  }
  return entry;
}

// Capture real API failures & slow/broken server requests for Admin System Monitoring
app.use('/api/', (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 500 || (res.statusCode >= 400 && res.statusCode !== 401 && res.statusCode !== 404)) {
      const p = req.path || '';
      if (p.includes('/admin/system-monitoring') || p.includes('/system/client-error')) return;
      const category: 'auth' | 'exam' | 'teacher_app' | 'api' =
        p.includes('/auth') || p.includes('/otp') ? 'auth'
        : p.includes('/exam') ? 'exam'
        : p.includes('/teacher-application') ? 'teacher_app'
        : 'api';
      recordSystemEvent({
        category,
        severity: res.statusCode >= 500 ? 'critical' : 'warning',
        moduleName: category === 'auth' ? 'Authentication/OTP' : category === 'exam' ? 'Exam Engine' : category === 'teacher_app' ? 'Teacher Applications' : 'API Gateway',
        messageBn: `${req.method} /api${p} → HTTP ${res.statusCode}`,
        endpoint: `/api${p}`,
        statusCode: res.statusCode,
      }).catch(() => {});
    }
  });
  next();
});

app.use('/uploads', async (req, res, next) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
    await ensureFirebaseHydrated();
    const cleanRel = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    if (!cleanRel || cleanRel.includes('..') || cleanRel.includes('/') || cleanRel.includes('\\')) {
      return res.status(403).json({ error: 'অবৈধ ফাইল পাথ।' });
    }
    const targetUrl = `/uploads/${cleanRel}`;
    let hasFreePublicRef = false;
    let hasLockedRef = false;
    let hasDraftRef = false;

    const notes = typeof loadNotesPdfFromDisk === 'function' ? loadNotesPdfFromDisk() : [];
    for (const n of notes) {
      if (n && !n.isDeleted && n.pdfDownloadUrl === targetUrl) {
        const isPublished = (n.status || 'published') === 'published';
        if (n.isLocked || n.isPremium) {
          hasLockedRef = true;
        } else if (!isPublished) {
          hasDraftRef = true;
        } else {
          hasFreePublicRef = true;
        }
      }
    }

    for (const fmt of universalFormatsStore.values()) {
      if (!fmt || fmt.isDeleted) continue;
      const fmtPublished = (fmt.status || 'published') === 'published';
      for (const p of (fmt.pdfs || [])) {
        if (p && !p.isDeleted && p.pdfUrl === targetUrl) {
          const itemPublished = fmtPublished && (p.status || 'published') === 'published';
          if (p.isPremium || fmt.accessLevel === 'premium') {
            hasLockedRef = true;
          } else if (!itemPublished) {
            hasDraftRef = true;
          } else {
            hasFreePublicRef = true;
          }
        }
      }
      for (const f of (fmt.files || [])) {
        if (f && !f.isDeleted && f.fileUrl === targetUrl) {
          const itemPublished = fmtPublished && (f.status || 'published') === 'published';
          if (fmt.accessLevel === 'premium') {
            hasLockedRef = true;
          } else if (!itemPublished) {
            hasDraftRef = true;
          } else {
            hasFreePublicRef = true;
          }
        }
      }
      for (const v of (fmt.videos || [])) {
        if (v && !v.isDeleted && v.videoUrl === targetUrl) {
          const itemPublished = fmtPublished && (v.status || 'published') === 'published';
          if (fmt.accessLevel === 'premium') {
            hasLockedRef = true;
          } else if (!itemPublished) {
            hasDraftRef = true;
          } else {
            hasFreePublicRef = true;
          }
        }
      }
    }

    for (const cfg of cmsPageConfigsStore.values()) {
      if (!cfg || cfg.__empty || !Array.isArray(cfg.elements)) continue;
      for (const el of cfg.elements) {
        if (el && (el.actionUrl === targetUrl || el.metadata?.fileUrl === targetUrl)) {
          if (el.visibility !== false && (el.status || 'published') === 'published') {
            hasFreePublicRef = true;
          } else {
            hasDraftRef = true;
          }
        }
      }
    }

    for (const notice of loadLiveNotices()) {
      if (notice && (notice.bannerUrl === targetUrl || notice.actionUrl === targetUrl)) {
        if (notice.active) {
          hasFreePublicRef = true;
        } else {
          hasDraftRef = true;
        }
      }
    }

    if (!hasFreePublicRef) {
      const auth = await getAuthContext(req);
      if (!auth || !auth.uid) {
        return res.status(401).json({
          success: false,
          error: 'সংরক্ষিত ফাইল দেখতে লগইন করুন।',
          code: 'unauthorized',
        });
      }
      if (hasDraftRef && !hasLockedRef && !auth.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'অপ্রকাশিত (Draft) ফাইল শুধুমাত্র অ্যাডমিন দেখতে পারবেন।',
          code: 'forbidden_draft_content',
        });
      }
      if (hasLockedRef && !auth.isAdmin && !auth.isPremium) {
        return res.status(403).json({
          success: false,
          error: 'এই প্রিমিয়াম পিডিএফ শুধুমাত্র প্রিমিয়াম সদস্যদের জন্য সংরক্ষিত।',
          code: 'forbidden_premium_required',
        });
      }
      if (!hasLockedRef && !hasDraftRef && !auth.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'অসংযুক্ত বা অপ্রকাশিত ফাইল অ্যাক্সেসের অনুমতি নেই।',
          code: 'forbidden_unreferenced_upload',
        });
      }
    }
    next();
  } catch {
    return res.status(500).json({ error: 'ফাইল যাচাই করতে সমস্যা হয়েছে।' });
  }
}, async (req, res) => {
  try {
    const cleanRel = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    const served = await firebasePersistence.serveUploadedBinary(cleanRel, res);
    if (!served && !res.headersSent) {
      return res.status(404).json({ error: 'ফাইলটি পাওয়া যায়নি।' });
    }
  } catch (err: any) {
    console.warn('[HasibLearn Storage] Serve upload warning:', err?.message);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'ফাইল পরিবেশন করতে সমস্যা হয়েছে।' });
    }
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    appName: 'Hasib Learn',
  });
});

// ============================================================================
// 🎯 Authoritative Server-Side Roll Resolver & Allocator for Existing & New Users
// Resolves existing permanent roll from users/{uid}, roll aliases, or roll_registry.
// If and ONLY if no permanent roll exists anywhere, allocates exactly ONE permanent
// roll using the atomic sequence engine and records it in Firestore & roll_registry.
// ============================================================================
app.post('/api/auth/resolve-permanent-roll', async (req, res) => {
  try {
    const { uid, email, name, classLevel, targetExam, institution } = req.body || {};
    const authCtx = await getAuthContext(req);
    if (!authCtx) {
      return res.status(401).json({
        success: false,
        requiresOtpVerification: true,
        code: 'social_otp_required',
        error: 'অনুমোদন প্রয়োজন: রোল নম্বর যাচাই বা বরাদ্দের জন্য ওটিপি যাচাইকৃত লগইন টোকেন আবশ্যক।',
        message: 'অনুমোদন প্রয়োজন: রোল নম্বর যাচাই বা বরাদ্দের জন্য ওটিপি যাচাইকৃত লগইন টোকেন আবশ্যক।',
      });
    }

    const requestedUid = (uid || '').trim();
    if (requestedUid && requestedUid !== authCtx.uid && !authCtx.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'অননুমোদিত অনুরোধ: অন্য ব্যবহারকারীর রোল নম্বর বরাদ্দ বা পরিবর্তন করা যাবে না।',
        message: 'অননুমোদিত অনুরোধ: অন্য ব্যবহারকারীর রোল নম্বর বরাদ্দ বা পরিবর্তন করা যাবে না।',
      });
    }

    const targetUid = (requestedUid && authCtx.isAdmin ? requestedUid : authCtx.uid).trim();
    const cleanEmail = (email || authCtx.email || '').trim().toLowerCase();

    if (!targetUid && !cleanEmail) {
      return res.status(400).json({
        success: false,
        error: 'ব্যবহারকারী সনাক্তকারী (UID বা ইমেইল) আবশ্যক।',
        message: 'ব্যবহারকারী সনাক্তকারী (UID বা ইমেইল) আবশ্যক।',
      });
    }

    const adminFs = getAdminFirestore();
    const isSuperAdminUser = cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase() || targetUid === ADMIN_UID;
    const isAdminUser = isSuperAdminUser || isAdminEmail(cleanEmail);

    let existingRoll = '';
    let existingDoc: any = null;
    let canonicalUid = targetUid;

    // 1. Check Super Admin Hardcoded Roll
    if (isSuperAdminUser) {
      existingRoll = 'HL-000001';
    }

    // 2. Check Firestore users collection by UID (or linked socialUids)
    if (!existingRoll && adminFs && targetUid) {
      try {
        const userDoc = await adminFs.collection('users').doc(targetUid).get();
        if (userDoc.exists) {
          canonicalUid = userDoc.id;
          existingDoc = userDoc.data();
          existingRoll = extractRollNumberFromUserData(existingDoc);
        } else {
          const linkedSnap = await adminFs
            .collection('users')
            .where('socialUids', 'array-contains', targetUid)
            .limit(1)
            .get();
          if (!linkedSnap.empty) {
            canonicalUid = linkedSnap.docs[0].id;
            existingDoc = linkedSnap.docs[0].data();
            existingRoll = extractRollNumberFromUserData(existingDoc);
          }
        }
      } catch (err: any) {
        console.warn('[Roll Resolver] Error querying users doc by UID:', err?.message);
      }
    }

    // 3. Check Firestore users collection by email if not found
    if (!existingRoll && adminFs && cleanEmail) {
      try {
        const qSnap = await adminFs.collection('users').where('email', '==', cleanEmail).limit(1).get();
        if (!qSnap.empty) {
          canonicalUid = qSnap.docs[0].id;
          existingDoc = qSnap.docs[0].data();
          existingRoll = extractRollNumberFromUserData(existingDoc);
        }
      } catch (err: any) {
        console.warn('[Roll Resolver] Error querying users by email:', err?.message);
      }
    }

    // 4. Check roll_registry by UID
    if (!existingRoll && adminFs && canonicalUid) {
      try {
        const regSnap = await adminFs.collection('roll_registry').where('uid', '==', canonicalUid).limit(1).get();
        if (!regSnap.empty) {
          const r = regSnap.docs[0].data()?.rollNumber || regSnap.docs[0].id;
          if (r && isValidRollNumber(r)) {
            existingRoll = normalizeRollNumber(r);
          }
        }
      } catch (err: any) {
        console.warn('[Roll Resolver] Error querying roll_registry by UID:', err?.message);
      }
    }

    // 5. Check local store if in dev mode
    if (!existingRoll && !isProduction()) {
      const users = getStoredUsers();
      const local = users.find((u) => {
        const uSocialUids: string[] = Array.isArray((u as any).socialUids) ? (u as any).socialUids : [];
        return (
          (targetUid && (u.uid === targetUid || u.id === targetUid || uSocialUids.includes(targetUid))) ||
          (cleanEmail && u.email?.toLowerCase() === cleanEmail)
        );
      });
      if (local) {
        canonicalUid = local.uid || local.id || canonicalUid;
        existingRoll = extractRollNumberFromUserData(local);
      }
    }

    let finalRoll = existingRoll;
    let newlyAllocated = false;

    // 6. If NO permanent roll exists anywhere, allocate exactly ONE using the existing atomic allocator!
    if (!finalRoll) {
      if (isSuperAdminUser) {
        finalRoll = 'HL-000001';
      } else if (adminFs && canonicalUid) {
        finalRoll = await allocateAndReserveRollNumber(adminFs, canonicalUid);
        newlyAllocated = true;
      } else {
        // Fallback in local sandbox mode
        const localNext = await getNextRollNumber();
        finalRoll = localNext;
        newlyAllocated = true;
      }
    }

    // 7. Synchronize canonical rollNumber into users/{canonicalUid} via Admin SDK
    if (adminFs && canonicalUid && finalRoll) {
      try {
        const userDocRef = adminFs.collection('users').doc(canonicalUid);
        const patchData: Record<string, any> = {
          rollNumber: finalRoll,
          updatedAt: new Date().toISOString(),
        };
        if (cleanEmail) patchData.email = cleanEmail;
        if (name) patchData.name = name;
        if (classLevel) patchData.classLevel = classLevel;
        if (targetExam) patchData.targetExam = targetExam;
        if (institution) patchData.institution = institution;
        if (isAdminUser) {
          patchData.role = 'admin';
          patchData.isPremium = true;
        }

        await userDocRef.set(patchData, { merge: true });

        // Also ensure roll_registry record is present
        await adminFs.collection('roll_registry').doc(finalRoll).set({
          uid: canonicalUid,
          rollNumber: finalRoll,
          createdAt: existingDoc?.createdAt || new Date().toISOString(),
          status: 'assigned',
        }, { merge: true });
      } catch (saveErr: any) {
        console.warn('[Roll Resolver] Notice saving roll to Firestore:', saveErr?.message);
      }
    }

    // 8. Synchronize to local users store in development mode
    if (!isProduction() && finalRoll) {
      const users = getStoredUsers();
      let matchIdx = users.findIndex((u) => (targetUid && (u.uid === targetUid || u.id === targetUid)) || (cleanEmail && u.email?.toLowerCase() === cleanEmail));
      if (matchIdx !== -1) {
        users[matchIdx].rollNumber = finalRoll;
        if (isAdminUser) {
          users[matchIdx].role = 'admin';
          users[matchIdx].isPremium = true;
        }
        saveStoredUsers(users);
      } else if (targetUid) {
        users.push({
          id: targetUid,
          uid: targetUid,
          rollNumber: finalRoll,
          name: name || 'শিক্ষার্থী',
          email: cleanEmail,
          phone: '',
          role: isAdminUser ? 'admin' : 'student',
          provider: 'password',
          classLevel: classLevel || 'HSC 2026',
          targetExam: targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
          institution: institution || '',
          isPremium: isAdminUser,
          points: 0,
          rank: 0,
          streakDays: 0,
          examsTaken: 0,
          questionsSolved: 0,
          avgAccuracy: 0,
          joinedDate: 'আজ',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        });
        saveStoredUsers(users);
      }
    }

    return res.status(200).json({
      success: true,
      rollNumber: finalRoll,
      newlyAllocated,
      uid: targetUid,
    });
  } catch (err: any) {
    console.error('[Roll Resolver] Fatal error:', err);
    return res.status(500).json({
      success: false,
      error: 'স্থায়ী রোল নম্বর বরাদ্দে সমস্যা হয়েছে।',
      message: 'স্থায়ী রোল নম্বর বরাদ্দে সমস্যা হয়েছে।',
    });
  }
});

// Persistent Backing Stores & Idempotency Infrastructure (Survives Server Restarts)
const IDEMPOTENCY_DB_FILE = path.join(DATA_DIR, 'idempotency_records.json');

interface IdempotencyRecord {
  key: string;
  type: 'exam_submission' | 'payment_verification';
  createdAt: string;
  metadata?: any;
}

function loadPersistentIdempotency(): { attempts: Set<string>; payments: Set<string> } {
  const attempts = new Set<string>();
  const payments = new Set<string>();
  try {
    if (fs.existsSync(IDEMPOTENCY_DB_FILE)) {
      const content = fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8');
      const records: IdempotencyRecord[] = JSON.parse(content);
      if (Array.isArray(records)) {
        for (const r of records) {
          if (r.type === 'exam_submission') attempts.add(r.key);
          if (r.type === 'payment_verification') payments.add(r.key);
        }
      }
    }
  } catch (err) {
    console.warn('Notice reading idempotency file:', err);
  }
  return { attempts, payments };
}

const initialIdempotency = loadPersistentIdempotency();
const submittedAttemptsTracker = initialIdempotency.attempts;
const processedPaymentTransactions = initialIdempotency.payments;

async function recordIdempotency(
  key: string,
  type: 'exam_submission' | 'payment_verification',
  metadata?: any
): Promise<void> {
  if (type === 'exam_submission') submittedAttemptsTracker.add(key);
  if (type === 'payment_verification') processedPaymentTransactions.add(key);

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      await adminFs.collection('idempotency_records').doc(key).set({
        key,
        type,
        createdAt: new Date().toISOString(),
        metadata: metadata || {},
      });
    } catch (fsErr) {
      console.warn('Firestore idempotency write notice:', fsErr);
    }
  }

  try {
    let records: IdempotencyRecord[] = [];
    if (fs.existsSync(IDEMPOTENCY_DB_FILE)) {
      records = JSON.parse(fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8'));
      if (!Array.isArray(records)) records = [];
    }
    records.push({
      key,
      type,
      createdAt: new Date().toISOString(),
      metadata: metadata || {},
    });
    atomicWriteFileSync(IDEMPOTENCY_DB_FILE, JSON.stringify(records, null, 2));
  } catch (err) {
    console.warn('Notice saving local idempotency file:', err);
  }
}

async function isIdempotentProcessed(
  key: string,
  type: 'exam_submission' | 'payment_verification'
): Promise<boolean> {
  if (type === 'exam_submission' && submittedAttemptsTracker.has(key)) return true;
  if (type === 'payment_verification' && processedPaymentTransactions.has(key)) return true;

  // Check persistent disk file first (survives restarts even if Firestore is disconnected)
  try {
    if (fs.existsSync(IDEMPOTENCY_DB_FILE)) {
      const content = fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8');
      const records: IdempotencyRecord[] = JSON.parse(content);
      if (Array.isArray(records)) {
        const found = records.some((r) => r.key === key && r.type === type);
        if (found) {
          if (type === 'exam_submission') submittedAttemptsTracker.add(key);
          if (type === 'payment_verification') processedPaymentTransactions.add(key);
          return true;
        }
      }
    }
  } catch {}

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      const snap = await adminFs.collection('idempotency_records').doc(key).get();
      if (snap.exists) {
        if (type === 'exam_submission') submittedAttemptsTracker.add(key);
        if (type === 'payment_verification') processedPaymentTransactions.add(key);
        return true;
      }
    } catch {}
  }
  return false;
}

// Distributed Concurrency-Safe Claim Engine (Uses Firestore Transactions for Multi-Instance Atomic Isolation)
async function claimDistributedIdempotency(
  key: string,
  type: 'exam_submission' | 'payment_verification',
  metadata?: any
): Promise<{ acquired: boolean; isDuplicate: boolean }> {
  // 1. In-flight and local memory check (fast local reject)
  if (type === 'exam_submission' && submittedAttemptsTracker.has(key)) {
    return { acquired: false, isDuplicate: true };
  }
  if (type === 'payment_verification' && processedPaymentTransactions.has(key)) {
    return { acquired: false, isDuplicate: true };
  }

  // 2. Local disk check (survives restarts even if offline)
  try {
    if (fs.existsSync(IDEMPOTENCY_DB_FILE)) {
      const content = fs.readFileSync(IDEMPOTENCY_DB_FILE, 'utf8');
      const records: IdempotencyRecord[] = JSON.parse(content);
      if (Array.isArray(records) && records.some((r) => r.key === key && r.type === type)) {
        if (type === 'exam_submission') submittedAttemptsTracker.add(key);
        if (type === 'payment_verification') processedPaymentTransactions.add(key);
        return { acquired: false, isDuplicate: true };
      }
    }
  } catch {}

  // 3. Multi-Instance Distributed Firestore Transaction
  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      const docRef = adminFs.collection('idempotency_records').doc(key);
      const acquired = await adminFs.runTransaction(async (transaction) => {
        const docSnap = await transaction.get(docRef);
        if (docSnap.exists) {
          return false; // Already claimed or processed by another instance
        }
        transaction.set(docRef, {
          key,
          type,
          status: 'claimed',
          claimedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          metadata: metadata || {},
        });
        return true;
      });

      if (!acquired) {
        if (type === 'exam_submission') submittedAttemptsTracker.add(key);
        if (type === 'payment_verification') processedPaymentTransactions.add(key);
        return { acquired: false, isDuplicate: true };
      }
    } catch (txErr) {
      console.warn('Firestore idempotency transaction notice (falling back to disk/mutex):', txErr);
    }
  }

  return { acquired: true, isDuplicate: false };
}

// Active Exam Sessions Cache: Server-Authoritative Timer & Attempt Management (Survives Restarts)
interface ActiveExamAttemptSession {
  attemptId: string;
  userId: string;
  examId: string;
  startedAtMs: number;
  expiresAtMs: number;
  durationMinutes: number;
}

const ACTIVE_ATTEMPTS_FILE = path.join(DATA_DIR, 'active_exam_attempts.json');

function loadPersistentActiveAttempts(): Map<string, ActiveExamAttemptSession> {
  const store = new Map<string, ActiveExamAttemptSession>();
  try {
    if (fs.existsSync(ACTIVE_ATTEMPTS_FILE)) {
      const records: ActiveExamAttemptSession[] = JSON.parse(fs.readFileSync(ACTIVE_ATTEMPTS_FILE, 'utf8'));
      if (Array.isArray(records)) {
        const now = Date.now();
        for (const r of records) {
          if (r.attemptId && r.expiresAtMs > now - 300000) {
            store.set(r.attemptId, r);
          }
        }
      }
    }
  } catch (err) {}
  return store;
}

function savePersistentActiveAttempts(store: Map<string, ActiveExamAttemptSession>): void {
  try {
    const list = Array.from(store.values());
    atomicWriteFileSync(ACTIVE_ATTEMPTS_FILE, JSON.stringify(list, null, 2));
  } catch (err) {}
}

const activeExamAttemptsStore = loadPersistentActiveAttempts();
const inFlightExamSubmissions = new Set<string>();
const inFlightPaymentVerifications = new Set<string>();

// In-memory & disk-backed stores for submissions, progress, and resources
const examSubmissionsStore = new Map<string, any>();
for (const subItem of loadJsonArrayFile(EXAM_SUBMISSIONS_FILE)) {
  if (subItem?.id) examSubmissionsStore.set(subItem.id, subItem);
}
function persistExamSubmissions(): void {
  saveJsonArrayFile(EXAM_SUBMISSIONS_FILE, Array.from(examSubmissionsStore.values()));
}
const USER_PROGRESS_FILE = path.join(DATA_DIR, 'user_progress.json');
const userProgressStore = new Map<string, any>();
for (const pItem of loadJsonArrayFile(USER_PROGRESS_FILE)) {
  if (pItem?.userId) userProgressStore.set(pItem.userId, pItem);
}
function persistUserProgressToDisk(): void {
  saveJsonArrayFile(USER_PROGRESS_FILE, Array.from(userProgressStore.values()));
}

const DEFAULT_BADGE_META = [
  { id: 'first_exam', titleBn: 'প্রথম পরীক্ষা সম্পন্ন 🏅', descriptionBn: 'প্রথমবারের মতো যেকোনো মডেল টেস্ট বা কুইজ সফলভাবে শেষ করুন', icon: 'Award', category: 'exam', pointsReward: 50, requiredThreshold: 1, metricType: 'exams_count', badgeLevel: 'bronze' },
  { id: 'hundred_questions', titleBn: '১০০টি প্রশ্ন সমাধান 🎯', descriptionBn: 'প্রশ্নব্যাংক ও কুইজ মিলিয়ে মোট ১০০টি প্রশ্ন অনুশীলন করুন', icon: 'Target', category: 'questions', pointsReward: 100, requiredThreshold: 100, metricType: 'questions_solved', badgeLevel: 'silver' },
  { id: 'five_hundred_questions', titleBn: '৫০০ প্রশ্ন মাস্টার 🚀', descriptionBn: 'সর্বমোট ৫০০টি এমসিকিউ প্রশ্ন সফলভাবে সমাধান করুন', icon: 'Zap', category: 'questions', pointsReward: 250, requiredThreshold: 500, metricType: 'questions_solved', badgeLevel: 'gold' },
  { id: 'streak_7_days', titleBn: '৭ দিনের স্ট্রিক 🔥', descriptionBn: 'টানা ৭ দিন নিয়মিত যেকোনো শিক্ষা কার্যক্রমে সক্রিয় থাকুন', icon: 'Flame', category: 'streak', pointsReward: 75, requiredThreshold: 7, metricType: 'streak_days', badgeLevel: 'bronze' },
  { id: 'streak_30_days', titleBn: '৩০ দিনের স্ট্রিক লেজেন্ড ⚡', descriptionBn: 'টানা এক মাস নিয়মিত অনুশীলন করে জ্ঞানের ধারাবাহিকতা বজায় করুন', icon: 'Flame', category: 'streak', pointsReward: 300, requiredThreshold: 30, metricType: 'streak_days', badgeLevel: 'diamond' },
  { id: 'first_course', titleBn: 'প্রথম কোর্স সম্পন্ন 📚', descriptionBn: 'যেকোনো এনরোল করা কোর্সের ১০০% ক্লাস সফলভাবে সম্পন্ন করুন', icon: 'BookOpen', category: 'course', pointsReward: 150, requiredThreshold: 1, metricType: 'courses_completed', badgeLevel: 'silver' },
  { id: 'math_master', titleBn: 'গণিত মাস্টার 🧮', descriptionBn: 'উচ্চতর ও সাধারণ গণিতে ৮০%+ গড় নির্ভুলতা অর্জন করুন', icon: 'Sparkles', category: 'subject', pointsReward: 120, requiredThreshold: 80, metricType: 'accuracy_math', badgeLevel: 'gold' },
  { id: 'quiz_master', titleBn: 'কুইজ মাস্টার 📝', descriptionBn: 'কমপক্ষে ২০টি বিষয়ভিত্তিক ও অধ্যায়ভিত্তিক কুইজে অংশ নিন', icon: 'CheckCircle2', category: 'exam', pointsReward: 200, requiredThreshold: 20, metricType: 'quizzes_count', badgeLevel: 'silver' },
  { id: 'points_1000', titleBn: '১০০০ এক্সপি ক্লাব 🏆', descriptionBn: 'সর্বমোট ১০০০ XP বা পয়েন্ট সংগ্রহ করে নিজের স্তর বৃদ্ধি করুন', icon: 'Trophy', category: 'points', pointsReward: 200, requiredThreshold: 1000, metricType: 'points_earned', badgeLevel: 'silver' },
  { id: 'ai_explorer', titleBn: 'এআই এক্সপ্লোরার 💡', descriptionBn: 'Hasib Learn এআই অ্যাসিস্ট্যান্ট থেকে ২০টি প্রশ্নের সমাধান গ্রহণ করুন', icon: 'Sparkles', category: 'special', pointsReward: 100, requiredThreshold: 20, metricType: 'ai_prompts', badgeLevel: 'bronze' },
];

const SUBJECT_COLOR_MAP: Record<string, string> = {
  math: 'bg-blue-600',
  bangla: 'bg-indigo-600',
  english: 'bg-emerald-600',
  science: 'bg-purple-600',
  ict: 'bg-cyan-600',
  gk: 'bg-amber-600',
  bangladesh: 'bg-teal-600',
  international: 'bg-sky-600',
};

function createEmptyUserProgress(uid: string): any {
  const today = new Date().toISOString().split('T')[0];
  return {
    userId: uid,
    totalExams: 0,
    completedExams: 0,
    examsTaken: 0,
    averageScore: 0,
    lastExamScore: 0,
    totalQuestionsSolved: 0,
    questionsSolved: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    accuracy: 0,
    totalStudyTimeMinutes: 0,
    coursesEnrolled: 0,
    classesCompleted: 0,
    courseCompletionPercentage: 0,
    aiUsageCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    totalPoints: 0,
    achievementCount: 0,
    subjectPerformance: [],
    dailyActivityByDate: {},
    dailyGoal: {
      id: `goal_${today}`,
      userId: uid,
      date: today,
      targetQuestions: 20,
      completedQuestions: 0,
      targetStudyMinutes: 30,
      completedStudyMinutes: 0,
      targetQuizzes: 1,
      completedQuizzes: 0,
      isCompleted: false,
      completionPercentage: 0,
      bonusPointsClaimed: false,
      bonusPoints: 25,
    },
    achievements: DEFAULT_BADGE_META.map((b) => ({
      ...b,
      currentProgress: 0,
      isUnlocked: false,
      unlockedAt: undefined,
    })),
    activities: [],
    notifications: [],
    updatedAt: new Date().toISOString(),
  };
}

async function getOrHydrateUserProgress(uid: string): Promise<any> {
  let rec = userProgressStore.get(uid);
  if (!rec) {
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('user_progress').doc(uid).get();
        if (snap.exists && snap.data()) {
          rec = { ...createEmptyUserProgress(uid), ...snap.data(), userId: uid };
          userProgressStore.set(uid, rec);
          persistUserProgressToDisk();
        }
      } catch {}
    }
  }
  if (!rec) {
    rec = createEmptyUserProgress(uid);
  }
  // Ensure dailyGoal rolls over cleanly on new day
  const today = new Date().toISOString().split('T')[0];
  if (!rec.dailyGoal || rec.dailyGoal.date !== today) {
    const prevTargetQ = rec.dailyGoal?.targetQuestions || 20;
    const prevTargetMin = rec.dailyGoal?.targetStudyMinutes || 30;
    const prevTargetQuiz = rec.dailyGoal?.targetQuizzes || 1;
    rec.dailyGoal = {
      id: `goal_${today}`,
      userId: uid,
      date: today,
      targetQuestions: prevTargetQ,
      completedQuestions: 0,
      targetStudyMinutes: prevTargetMin,
      completedStudyMinutes: 0,
      targetQuizzes: prevTargetQuiz,
      completedQuizzes: 0,
      isCompleted: false,
      completionPercentage: 0,
      bonusPointsClaimed: false,
      bonusPoints: 25,
    };
  }
  if (!Array.isArray(rec.achievements) || rec.achievements.length === 0) {
    rec.achievements = DEFAULT_BADGE_META.map((b) => ({
      ...b,
      currentProgress: 0,
      isUnlocked: false,
    }));
  }
  return rec;
}

function recalculateDailyGoalOnServer(goal: any) {
  const qPct = Math.min(1, (goal.completedQuestions || 0) / Math.max(1, goal.targetQuestions || 20));
  const mPct = Math.min(1, (goal.completedStudyMinutes || 0) / Math.max(1, goal.targetStudyMinutes || 30));
  const zPct = Math.min(1, (goal.completedQuizzes || 0) / Math.max(1, goal.targetQuizzes || 1));
  const avg = Math.round(((qPct + mPct + zPct) / 3) * 100);
  goal.completionPercentage = avg;
  goal.isCompleted = avg >= 100;
}

async function persistUserProgress(uid: string, rec: any): Promise<void> {
  rec.updatedAt = new Date().toISOString();
  userProgressStore.set(uid, rec);
  persistUserProgressToDisk();
  await firebasePersistence.writeDoc('user_progress', uid, rec, true);
}

function computePointsForActivity(payload: {
  type?: string;
  correctCount?: number;
  wrongCount?: number;
  studyMinutes?: number;
}): number {
  const correct = Math.max(0, Number(payload.correctCount) || 0);
  const wrong = Math.max(0, Number(payload.wrongCount) || 0);
  const mins = Math.max(0, Number(payload.studyMinutes) || 0);
  switch (payload.type) {
    case 'exam_completed':
      return 20 + Math.floor(correct * 0.5);
    case 'quiz_completed':
      return 10 + Math.floor(correct * 0.5);
    case 'class_completed':
      return 15;
    case 'questions_solved':
      return correct * 1 + Math.floor(wrong * 0.5);
    case 'study_session':
      return Math.max(1, Math.min(20, Math.round(mins / 3)));
    case 'ai_consultation':
      return 2;
    default:
      return 5;
  }
}

function updateSubjectHierarchyOnServer(
  rec: any,
  payload: {
    subjectId?: string;
    subjectNameBn?: string;
    topicId?: string;
    topicNameBn?: string;
    subtopicId?: string;
    subtopicNameBn?: string;
    questionsCount?: number;
    correctCount?: number;
    wrongCount?: number;
  }
) {
  const qCount = Math.max(0, Number(payload.questionsCount) || 0);
  if (!qCount || (!payload.subjectId && !payload.subjectNameBn)) return;

  const sId = (payload.subjectId || payload.subjectNameBn || 'general').toLowerCase();
  const sName = payload.subjectNameBn || payload.subjectId || 'সাধারণ';
  const tId = (payload.topicId || payload.topicNameBn || 'general_topic').toLowerCase();
  const tName = payload.topicNameBn || payload.topicId || 'সাধারণ অধ্যায়';
  const stId = (payload.subtopicId || payload.subtopicNameBn || tId).toLowerCase();
  const stName = payload.subtopicNameBn || payload.subtopicId || tName;
  const correct = Math.max(0, Number(payload.correctCount) || 0);
  const wrong = Math.max(0, Number(payload.wrongCount) || 0);

  if (!Array.isArray(rec.subjectPerformance)) rec.subjectPerformance = [];
  let subj = rec.subjectPerformance.find((s: any) => s.subjectId === sId || s.subjectNameBn === sName);
  if (!subj) {
    subj = {
      subjectId: sId,
      subjectNameBn: sName,
      questionsAttempted: 0,
      correct: 0,
      wrong: 0,
      accuracy: 0,
      averageScore: 0,
      statusBn: 'শুরু হয়েছে ✨',
      color: SUBJECT_COLOR_MAP[sId] || 'bg-blue-600',
      topics: [],
    };
    rec.subjectPerformance.push(subj);
  }
  subj.questionsAttempted += qCount;
  subj.correct += correct;
  subj.wrong += wrong;
  subj.accuracy = subj.questionsAttempted > 0 ? +((subj.correct / subj.questionsAttempted) * 100).toFixed(1) : 0;
  subj.averageScore = subj.accuracy;
  subj.statusBn = subj.accuracy >= 80 ? 'শক্তিশালী 💪' : subj.accuracy >= 65 ? 'ভালো 👍' : 'উন্নয়ন প্রয়োজন ⚡';

  let top = subj.topics.find((t: any) => t.topicId === tId || t.topicNameBn === tName);
  if (!top) {
    top = {
      topicId: tId,
      topicNameBn: tName,
      questionsAttempted: 0,
      correct: 0,
      wrong: 0,
      accuracy: 0,
      averageScore: 0,
      subtopics: [],
    };
    subj.topics.push(top);
  }
  top.questionsAttempted += qCount;
  top.correct += correct;
  top.wrong += wrong;
  top.accuracy = top.questionsAttempted > 0 ? +((top.correct / top.questionsAttempted) * 100).toFixed(1) : 0;
  top.averageScore = top.accuracy;

  let st = top.subtopics.find((x: any) => x.subtopicId === stId || x.subtopicNameBn === stName);
  if (!st) {
    st = {
      subtopicId: stId,
      subtopicNameBn: stName,
      questionsAttempted: 0,
      correct: 0,
      wrong: 0,
      accuracy: 0,
      averageScore: 0,
      isWeak: false,
      recommendedPracticeCount: 15,
    };
    top.subtopics.push(st);
  }
  st.questionsAttempted += qCount;
  st.correct += correct;
  st.wrong += wrong;
  st.accuracy = st.questionsAttempted > 0 ? +((st.correct / st.questionsAttempted) * 100).toFixed(1) : 0;
  st.averageScore = st.accuracy;
  st.isWeak = st.accuracy < 70;
}

function evaluateAchievementsOnServer(rec: any) {
  if (!Array.isArray(rec.achievements)) return;
  for (const badge of rec.achievements) {
    let val = 0;
    switch (badge.metricType) {
      case 'exams_count':
        val = rec.completedExams || 0;
        break;
      case 'questions_solved':
        val = rec.totalQuestionsSolved || 0;
        break;
      case 'streak_days':
        val = rec.currentStreak || 0;
        break;
      case 'courses_completed':
        val = Math.floor((rec.courseCompletionPercentage || 0) / 100);
        break;
      case 'points_earned':
        val = rec.totalPoints || 0;
        break;
      case 'accuracy_math': {
        const m = (rec.subjectPerformance || []).find((s: any) => s.subjectId === 'math');
        val = m ? Math.round(m.accuracy || 0) : 0;
        break;
      }
      case 'quizzes_count':
        val = rec.completedExams || 0;
        break;
      case 'ai_prompts':
        val = rec.aiUsageCount || 0;
        break;
    }
    badge.currentProgress = val;
    if (!badge.isUnlocked && val >= badge.requiredThreshold) {
      badge.isUnlocked = true;
      badge.unlockedAt = 'আজকে';
      rec.totalPoints = (rec.totalPoints || 0) + (badge.pointsReward || 0);
      if (!Array.isArray(rec.notifications)) rec.notifications = [];
      rec.notifications.unshift({
        id: `notif_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        userId: rec.userId,
        titleBn: `🏆 নতুন ব্যাজ আনলক হয়েছে: ${badge.titleBn}`,
        messageBn: `অভিনন্দন! আপনি ${badge.titleBn} অর্জন করেছেন এবং +${badge.pointsReward} XP পেয়েছেন।`,
        type: 'award',
        timeAgoBn: 'এখনই',
        createdAt: new Date().toISOString(),
        read: false,
        targetScreen: 'profile',
      });
    }
  }
  rec.achievementCount = rec.achievements.filter((b: any) => b.isUnlocked).length;
}

async function applyActivityToUserProgress(
  uid: string,
  payload: {
    type: string;
    titleBn?: string;
    descriptionBn?: string;
    questionsCount?: number;
    correctCount?: number;
    wrongCount?: number;
    studyMinutes?: number;
    scorePercentage?: number;
    subjectId?: string;
    subjectNameBn?: string;
    topicId?: string;
    topicNameBn?: string;
    subtopicId?: string;
    subtopicNameBn?: string;
  }
): Promise<{ pointsAwarded: number; totalPoints: number; progress: any }> {
  const rec = await getOrHydrateUserProgress(uid);
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const pointsAwarded = computePointsForActivity(payload);

  rec.totalPoints = (rec.totalPoints || 0) + pointsAwarded;

  const qCount = Math.max(0, Number(payload.questionsCount) || 0);
  const cCount = Math.max(0, Number(payload.correctCount) || 0);
  const wCount = Math.max(0, Number(payload.wrongCount) || 0);
  const studyMins = Math.max(0, Number(payload.studyMinutes) || 0);

  if (payload.type === 'exam_completed' || payload.type === 'quiz_completed') {
    const prevExams = rec.completedExams || 0;
    const examScorePct =
      typeof payload.scorePercentage === 'number'
        ? payload.scorePercentage
        : qCount > 0
        ? +((cCount / qCount) * 100).toFixed(1)
        : 0;
    rec.completedExams = prevExams + 1;
    rec.totalExams = (rec.totalExams || 0) + 1;
    rec.examsTaken = rec.completedExams;
    rec.lastExamScore = examScorePct;
    rec.averageScore = +(((rec.averageScore || 0) * prevExams + examScorePct) / rec.completedExams).toFixed(1);
    rec.dailyGoal.completedQuizzes = (rec.dailyGoal.completedQuizzes || 0) + 1;
  }

  if (qCount > 0) {
    rec.totalQuestionsSolved = (rec.totalQuestionsSolved || 0) + qCount;
    rec.questionsSolved = rec.totalQuestionsSolved;
    rec.correctAnswers = (rec.correctAnswers || 0) + cCount;
    rec.wrongAnswers = (rec.wrongAnswers || 0) + wCount;
    rec.accuracy = +((rec.correctAnswers / Math.max(1, rec.totalQuestionsSolved)) * 100).toFixed(1);
    rec.dailyGoal.completedQuestions = (rec.dailyGoal.completedQuestions || 0) + qCount;
    updateSubjectHierarchyOnServer(rec, payload);
  }

  if (studyMins > 0) {
    rec.totalStudyTimeMinutes = Math.round((rec.totalStudyTimeMinutes || 0) + studyMins);
    rec.dailyGoal.completedStudyMinutes = Math.round((rec.dailyGoal.completedStudyMinutes || 0) + studyMins);
  }
  if (payload.type === 'class_completed') {
    rec.classesCompleted = (rec.classesCompleted || 0) + 1;
  }
  if (payload.type === 'ai_consultation') {
    rec.aiUsageCount = (rec.aiUsageCount || 0) + 1;
  }

  // Update daily activity bucket for live charts
  if (!rec.dailyActivityByDate) rec.dailyActivityByDate = {};
  const dayBucket = rec.dailyActivityByDate[today] || {
    correct: 0,
    wrong: 0,
    minutes: 0,
    xp: 0,
    scoreSum: 0,
    scoreCount: 0,
  };
  dayBucket.correct += cCount;
  dayBucket.wrong += wCount;
  dayBucket.minutes += studyMins;
  dayBucket.xp += pointsAwarded;
  if (payload.type === 'exam_completed' || payload.type === 'quiz_completed') {
    dayBucket.scoreSum += typeof payload.scorePercentage === 'number' ? payload.scorePercentage : (qCount > 0 ? (cCount / qCount) * 100 : 0);
    dayBucket.scoreCount += 1;
  }
  rec.dailyActivityByDate[today] = dayBucket;

  // Meaningful streak progression
  const isMeaningful =
    payload.type === 'exam_completed' ||
    payload.type === 'quiz_completed' ||
    payload.type === 'class_completed' ||
    qCount >= 1 ||
    studyMins >= 1;
  if (isMeaningful && rec.lastActiveDate !== today) {
    rec.currentStreak = rec.lastActiveDate === yesterday ? (rec.currentStreak || 0) + 1 : 1;
    rec.longestStreak = Math.max(rec.longestStreak || 0, rec.currentStreak);
    rec.lastActiveDate = today;
  }

  recalculateDailyGoalOnServer(rec.dailyGoal);
  evaluateAchievementsOnServer(rec);

  if (!Array.isArray(rec.activities)) rec.activities = [];
  rec.activities.unshift({
    id: `act_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    userId: uid,
    type: payload.type,
    titleBn: payload.titleBn || 'শিক্ষা কার্যক্রম সম্পন্ন',
    descriptionBn: payload.descriptionBn || '',
    pointsEarned: pointsAwarded,
    timestamp: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + ', আজ',
    createdAt: new Date().toISOString(),
  });
  rec.activities = rec.activities.slice(0, 50);
  if (Array.isArray(rec.notifications)) rec.notifications = rec.notifications.slice(0, 50);

  await persistUserProgress(uid, rec);

  await persistServerAuthoredUserStats(uid, {
    points: rec.totalPoints,
    streakDays: rec.currentStreak,
    examsTaken: rec.completedExams,
    questionsSolved: rec.totalQuestionsSolved,
    avgAccuracy: rec.accuracy,
  });

  const view = await buildRealUserProgressView(uid, rec);
  return {
    pointsAwarded,
    totalPoints: rec.totalPoints,
    progress: view,
  };
}

async function computeRealLeaderboard(period: string = 'global', requesterUid?: string): Promise<any[]> {
  const users = await listAllUsersMerged();
  const activeEntries: Array<{ user: StoredUser; points: number; accuracy: number }> = [];

  for (const u of users) {
    if ((u as any).isDeleted || u.status === 'suspended') continue;
    // Exclude admin staff from competitive student rankings
    if (u.role === 'admin') continue;
    const uid = u.uid || u.id;
    if (!uid) continue;
    const prog = userProgressStore.get(uid);
    const progPts = Number(prog?.totalPoints) || 0;
    const examsTaken = Math.max(Number(u.examsTaken) || 0, Number(prog?.completedExams) || 0);
    const qSolved = Math.max(Number(u.questionsSolved) || 0, Number(prog?.totalQuestionsSolved) || 0);
    const studyMins = Number(prog?.totalStudyTimeMinutes) || 0;

    // Only real accounts with actual earned activity appear (exclude legacy 100-pt zero-activity seeds)
    const hasRealActivity = examsTaken > 0 || qSolved > 0 || studyMins > 0 || progPts > 0;
    if (!hasRealActivity) continue;

    const totalPts = Math.max(progPts, examsTaken > 0 || qSolved > 0 ? Number(u.points) || 0 : 0);
    if (totalPts <= 0 && examsTaken <= 0 && qSolved <= 0 && studyMins <= 0) continue;

    let periodPts = totalPts;
    if ((period === 'weekly' || period === 'monthly') && prog?.dailyActivityByDate) {
      const cutoffDays = period === 'weekly' ? 7 : 30;
      const cutoffMs = Date.now() - cutoffDays * 86400000;
      let sum = 0;
      for (const [dKey, bucket] of Object.entries<any>(prog.dailyActivityByDate)) {
        const ms = new Date(dKey).getTime();
        if (!Number.isNaN(ms) && ms >= cutoffMs) sum += Number(bucket?.xp || 0);
      }
      if (sum > 0) periodPts = sum;
    }

    const accuracy = prog?.accuracy ?? u.avgAccuracy ?? 0;
    activeEntries.push({ user: u, points: periodPts, accuracy });
  }

  activeEntries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.accuracy - a.accuracy;
  });

  return activeEntries.map((entry, idx) => {
    const u = entry.user;
    const uid = u.uid || u.id;
    const isMe = Boolean(requesterUid && uid === requesterUid);
    const isPublic = u.showOnPublicLeaderboard ?? true;
    const hideIdentity = !isPublic && !isMe;
    const badgeBn =
      idx === 0
        ? 'টপার চ্যাম্পিয়ন 🥇'
        : idx === 1
        ? 'স্টার লার্নার 🥈'
        : idx === 2
        ? 'মাস্টারমাইন্ড 🥉'
        : idx < 10
        ? 'টপ ১০ মেম্বার ⭐'
        : 'রাইজিং স্টার 🚀';

    return {
      rank: idx + 1,
      userId: uid,
      name: hideIdentity || (!isPublic && isMe) ? 'গোপনীয় শিক্ষার্থী (Anonymous)' : u.name || 'শিক্ষার্থী',
      avatarUrl: !isPublic ? '' : u.photoURL || u.avatarUrl || '',
      classLevel: u.classLevel || 'HSC 2026',
      districtBn: !isPublic ? 'বাংলাদেশ' : (u as any).district || 'বাংলাদেশ',
      points: entry.points,
      accuracy: entry.accuracy,
      badgeBn,
      isCurrentUser: isMe,
    };
  });
}

async function computeRankForUser(uid: string, role?: string): Promise<number> {
  if (!uid || role === 'admin') return 0;
  const board = await computeRealLeaderboard('global', uid);
  const found = board.find((entry) => entry.userId === uid);
  return found ? found.rank : 0;
}

async function buildRealUserProgressView(uid: string, rawRec?: any): Promise<any> {
  const rec = rawRec || (await getOrHydrateUserProgress(uid));
  const user = await findUserByAnyIdentifier({ uid });
  const studyState = studyTrackerStore.get(uid);
  const today = new Date().toISOString().split('T')[0];

  const studyTrackerMinutes = studyState ? Math.round((studyState.totalStudySeconds || 0) / 60) : 0;
  const totalStudyTimeMinutes = Math.max(Number(rec.totalStudyTimeMinutes) || 0, studyTrackerMinutes);
  const todayStudyTrackerMinutes = studyState ? Math.round(Number(studyState.dailyMinutesByDate?.[today] || 0)) : 0;
  const completedStudyMinutes = Math.max(Number(rec.dailyGoal?.completedStudyMinutes) || 0, todayStudyTrackerMinutes);

  const currentStreak = Math.max(Number(rec.currentStreak) || 0, Number(studyState?.currentStreak) || 0);
  const longestStreak = Math.max(Number(rec.longestStreak) || 0, Number(studyState?.longestStreak) || 0, currentStreak);
  const hasRealUserActivity =
    (Number(rec.completedExams) || 0) > 0 ||
    (Number(rec.totalQuestionsSolved) || 0) > 0 ||
    totalStudyTimeMinutes > 0 ||
    (Number(rec.totalPoints) || 0) > 0 ||
    (Number(user?.examsTaken) || 0) > 0 ||
    (Number(user?.questionsSolved) || 0) > 0;
  const totalPoints = hasRealUserActivity
    ? Math.max(
        Number(rec.totalPoints) || 0,
        (Number(user?.examsTaken) || 0) > 0 || (Number(user?.questionsSolved) || 0) > 0 ? Number(user?.points) || 0 : 0
      )
    : 0;

  const dailyGoal = {
    ...rec.dailyGoal,
    completedStudyMinutes,
  };
  recalculateDailyGoalOnServer(dailyGoal);

  // Build dynamic 7-day charts from real dailyActivityByDate & studyTrackerState
  const dayNamesBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const dailyMap = rec.dailyActivityByDate || {};
  const questionsHistory: any[] = [];
  const studyTimeHistory: any[] = [];
  const weeklyActiveDays: any[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 86400000);
    const iso = d.toISOString().split('T')[0];
    const dayBn = dayNamesBn[d.getDay()];
    const bucket = dailyMap[iso] || {};
    const trackerMin = Math.round(Number(studyState?.dailyMinutesByDate?.[iso] || 0));
    const mins = Math.max(Number(bucket.minutes) || 0, trackerMin);
    const correct = Number(bucket.correct) || 0;
    const wrong = Number(bucket.wrong) || 0;
    const xp = Number(bucket.xp) || 0;

    questionsHistory.push({ dayBn, correct, wrong, date: iso });
    studyTimeHistory.push({ dayBn, minutes: mins });
    weeklyActiveDays.push({
      dayBn,
      date: iso,
      active: xp > 0 || correct > 0 || wrong > 0 || mins > 0,
      xpEarned: xp,
      isToday: offset === 0,
    });
  }

  // Weekly score history (last 4 weeks + current week) from real data
  const weeklyScoreHistory: any[] = [];
  for (let w = 4; w >= 0; w--) {
    const endMs = Date.now() - w * 7 * 86400000;
    const startMs = endMs - 6 * 86400000;
    let scoreSum = 0;
    let scoreCount = 0;
    let corr = 0;
    let tot = 0;
    for (const [iso, bucket] of Object.entries<any>(dailyMap)) {
      const ms = new Date(iso).getTime();
      if (ms >= startMs && ms <= endMs) {
        scoreSum += Number(bucket.scoreSum || 0);
        scoreCount += Number(bucket.scoreCount || 0);
        corr += Number(bucket.correct || 0);
        tot += Number(bucket.correct || 0) + Number(bucket.wrong || 0);
      }
    }
    const avgScore = scoreCount > 0 ? +(scoreSum / scoreCount).toFixed(1) : 0;
    const acc = tot > 0 ? +((corr / tot) * 100).toFixed(1) : avgScore;
    weeklyScoreHistory.push({
      weekBn: w === 0 ? 'বর্তমান' : `সপ্তাহ ${5 - w}`,
      date: new Date(endMs).toISOString().split('T')[0],
      score: avgScore,
      accuracy: acc,
    });
  }

  // Monthly score history (last 4 months)
  const monthNamesBn = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const monthlyScoreHistory: any[] = [];
  const now = new Date();
  for (let m = 3; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    let qSum = 0;
    let cSum = 0;
    let scoreSum = 0;
    let scoreCount = 0;
    for (const [iso, bucket] of Object.entries<any>(dailyMap)) {
      if (iso.startsWith(ym)) {
        qSum += Number(bucket.correct || 0) + Number(bucket.wrong || 0);
        cSum += Number(bucket.correct || 0);
        scoreSum += Number(bucket.scoreSum || 0);
        scoreCount += Number(bucket.scoreCount || 0);
      }
    }
    const acc = qSum > 0 ? +((cSum / qSum) * 100).toFixed(1) : 0;
    monthlyScoreHistory.push({
      monthBn: monthNamesBn[dt.getMonth()],
      score: scoreCount > 0 ? +(scoreSum / scoreCount).toFixed(1) : acc,
      questions: qSum,
      accuracy: acc,
    });
  }

  const rank = await computeRankForUser(uid, user?.role);

  return {
    ...rec,
    userId: uid,
    totalPoints,
    totalStudyTimeMinutes,
    currentStreak,
    longestStreak,
    streakDays: currentStreak,
    rank,
    dailyGoal,
    weeklyScoreHistory,
    monthlyScoreHistory,
    questionsHistory,
    studyTimeHistory,
    streak: {
      userId: uid,
      currentStreak,
      longestStreak,
      lastActiveDate: rec.lastActiveDate || studyState?.lastActiveDate || '',
      streakStartDate: rec.lastActiveDate || '',
      weeklyActiveDays,
    },
  };
}

const userFilesStore = new Map<string, any>();

// Secure Server-Authoritative Exam Attempt Initiation Endpoint
app.post('/api/exams/start-attempt', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { examId, durationMinutes, titleBn } = req.body || {};

    if (!examId) {
      return res.status(400).json({ error: 'পরীক্ষার আইডি (examId) আবশ্যক।' });
    }

    // Enforce mandatory permanent roll number for students taking exams
    const studentUser = await findUserByAnyIdentifier({ uid: authUid });
    const boundStudentRoll = extractRollNumberFromUserData(studentUser) || req.auth?.rollNumber || '';
    if (!req.auth!.isAdmin && (!boundStudentRoll || !isValidRollNumber(boundStudentRoll))) {
      return res.status(403).json({
        error: 'পরীক্ষায় অংশগ্রহণের জন্য আপনার স্থায়ী রোল নম্বর (HL-...) থাকা বাধ্যতামূলক। অনুগ্রহ করে প্রোফাইল থেকে রোল নম্বর যাচাই করুন অথবা পুনরায় লগইন করুন।',
        code: 'roll_number_required',
      });
    }

    // Enforce admin-controlled exam status and scheduling window
    let managedExam = roleManagedExamsStore.get(examId);
    if (!managedExam) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const examDoc = await adminFs.collection('exams').doc(examId).get();
          if (examDoc.exists) managedExam = examDoc.data();
        } catch {}
      }
    }
    if (managedExam) {
      if (managedExam.isCancelled || managedExam.status === 'archived' || managedExam.status === 'draft' || managedExam.isDeleted) {
        return res.status(403).json({
          error: managedExam.isCancelled
            ? 'এই পরীক্ষাটি অ্যাডমিন কর্তৃক বাতিল করা হয়েছে।'
            : 'এই পরীক্ষাটি বর্তমানে সক্রিয় নয়।',
          code: 'exam_not_active',
        });
      }
      const checkNow = Date.now();
      if (managedExam.startAt) {
        const startMs = new Date(managedExam.startAt).getTime();
        if (!isNaN(startMs) && checkNow < startMs) {
          return res.status(403).json({
            error: 'পরীক্ষাটি এখনো শুরু হয়নি। নির্ধারিত সময়ে চেষ্টা করুন।',
            code: 'exam_not_started',
          });
        }
      }
      if (managedExam.endAt) {
        const endMs = new Date(managedExam.endAt).getTime();
        if (!isNaN(endMs) && checkNow > endMs) {
          return res.status(403).json({
            error: 'এই পরীক্ষার সময়সীমা শেষ হয়ে গেছে।',
            code: 'exam_window_ended',
          });
        }
      }
    }

    // 1. Anti-Retake Check: Reject start if exam has already been submitted & graded
    const examDedupeKey = `${authUid}_${examId}`;
    if (await isIdempotentProcessed(examDedupeKey, 'exam_submission')) {
      return res.status(409).json({
        error: 'আপনি ইতিমধ্যে এই পরীক্ষায় অংশ নিয়েছেন এবং ফলাফল জমা দিয়েছেন। পুনরায় পরীক্ষা দেওয়া সম্ভব নয়।',
        code: 'exam_already_completed',
      });
    }

    const duration = Math.max(1, Number(durationMinutes) || 10);
    const nowMs = Date.now();

    // 2. Anti-Timer Reset Check: If user already has an active, unexpired attempt for this exam, resume it!
    let existingAttempt = Array.from(activeExamAttemptsStore.values()).find(
      (a) => a.userId === authUid && a.examId === examId && a.expiresAtMs > nowMs
    );
    if (!existingAttempt) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const querySnap = await adminFs
            .collection('exam_attempts')
            .where('userId', '==', authUid)
            .where('examId', '==', examId)
            .where('status', '==', 'in_progress')
            .get();
          if (!querySnap.empty) {
            const docData = querySnap.docs[0].data();
            const docExpiresAtMs = new Date(docData.expiresAt).getTime();
            if (docExpiresAtMs > nowMs) {
              existingAttempt = {
                attemptId: docData.attemptId,
                userId: docData.userId,
                examId: docData.examId,
                startedAtMs: new Date(docData.startedAt).getTime(),
                expiresAtMs: docExpiresAtMs,
                durationMinutes: Number(docData.durationMinutes) || 10,
              };
            }
          }
        } catch {}
      }
    }
    if (existingAttempt) {
      return res.json({
        success: true,
        attemptId: existingAttempt.attemptId,
        examId: existingAttempt.examId,
        startedAt: new Date(existingAttempt.startedAtMs).toISOString(),
        expiresAt: new Date(existingAttempt.expiresAtMs).toISOString(),
        durationMinutes: existingAttempt.durationMinutes,
        serverTime: new Date(nowMs).toISOString(),
        resumed: true,
      });
    }

    const expiresAtMs = nowMs + duration * 60 * 1000;
    const attemptId = `att_${nowMs}_${crypto.randomBytes(4).toString('hex')}`;

    const session: ActiveExamAttemptSession = {
      attemptId,
      userId: authUid,
      examId,
      startedAtMs: nowMs,
      expiresAtMs,
      durationMinutes: duration,
    };

    activeExamAttemptsStore.set(attemptId, session);
    savePersistentActiveAttempts(activeExamAttemptsStore);

    // Persist active attempt to Firestore if available
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exam_attempts').doc(attemptId).set({
          attemptId,
          userId: authUid,
          examId,
          titleBn: titleBn || '',
          startedAt: new Date(nowMs).toISOString(),
          expiresAt: new Date(expiresAtMs).toISOString(),
          durationMinutes: duration,
          status: 'in_progress',
        });
      } catch (e) {
        console.warn('Firestore active attempt write notice:', e);
      }
    }

    return res.json({
      success: true,
      attemptId,
      examId,
      startedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
      durationMinutes: duration,
      serverTime: new Date(nowMs).toISOString(),
    });
  } catch (err: any) {
    console.error('Start attempt error:', err);
    return res.status(500).json({ error: 'পরীক্ষা শুরু করতে সমস্যা হয়েছে।' });
  }
});

// 9. Secure Server-Authoritative Gamification Activity Log
app.post('/api/gamification/record-activity', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const {
      type,
      titleBn,
      descriptionBn,
      questionsCount,
      correctCount,
      wrongCount,
      studyMinutes,
      scorePercentage,
      subjectId,
      subjectNameBn,
      topicId,
      topicNameBn,
      subtopicId,
      subtopicNameBn,
      alreadyRecordedOnServer,
    } = req.body || {};

    if (alreadyRecordedOnServer) {
      const progress = await buildRealUserProgressView(authUid);
      return res.json({
        success: true,
        pointsAwarded: 0,
        totalPoints: progress.totalPoints,
        progress,
        message: 'Progress synchronized from server.',
      });
    }

    const result = await applyActivityToUserProgress(authUid, {
      type: type || 'questions_solved',
      titleBn,
      descriptionBn,
      questionsCount: Number(questionsCount) || ((Number(correctCount) || 0) + (Number(wrongCount) || 0)),
      correctCount: Number(correctCount) || 0,
      wrongCount: Number(wrongCount) || 0,
      studyMinutes: Number(studyMinutes) || 0,
      scorePercentage: typeof scorePercentage === 'number' ? scorePercentage : undefined,
      subjectId,
      subjectNameBn,
      topicId,
      topicNameBn,
      subtopicId,
      subtopicNameBn,
    });

    return res.json({
      success: true,
      pointsAwarded: result.pointsAwarded,
      totalPoints: result.totalPoints,
      progress: result.progress,
      message: 'Activity recorded securely on server.',
    });
  } catch (err: any) {
    console.error('Gamification server error:', err);
    res.status(500).json({ error: 'গেমিফিকেশন সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' });
  }
});

// Secure Server-Authoritative Exam Submission Endpoint
app.post('/api/exams/submit', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { exam, answers, timeSpentSeconds, userId, userName, userAvatarUrl } = req.body;

    // Strict BOLA check: cannot submit on behalf of another user unless admin
    if (userId && userId !== authUid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত অনুরোধ: অন্য ব্যবহারকারীর আইডিতে পরীক্ষা জমা দেওয়া যাবে না।',
        code: 'forbidden_idor',
      });
    }

    if (!exam || !exam.id) {
      return res.status(400).json({ error: 'পরীক্ষার তথ্য অনুপস্থিত' });
    }

    // Single-Submission Protection: Prevent duplicate submits and score manipulation across restarts
    const attemptId = req.body.attemptId || (req.body.attempt ? req.body.attempt.id : null);
    const attemptDedupeKey = attemptId ? `${authUid}_${attemptId}` : `${authUid}_${exam.id}`;

    // 1. Synchronous in-flight lock: block concurrent requests before yielding event loop
    if (inFlightExamSubmissions.has(attemptDedupeKey)) {
      return res.status(409).json({
        error: 'এই পরীক্ষাটির ফলাফল ইতিমধ্যে প্রক্রিয়াকরণ করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।',
        code: 'attempt_already_submitted',
      });
    }
    inFlightExamSubmissions.add(attemptDedupeKey);

    // 2. Persistent and in-memory idempotency check with Firestore distributed transaction protection
    const claim = await claimDistributedIdempotency(attemptDedupeKey, 'exam_submission', {
      attemptId,
      examId: exam.id,
      userId: authUid,
    });
    if (!claim.acquired) {
      inFlightExamSubmissions.delete(attemptDedupeKey);
      return res.status(409).json({
        error: 'এই পরীক্ষাটির ফলাফল ইতিমধ্যে জমা দেওয়া হয়েছে। পুনরায় সাবমিট করে ফলাফল পরিবর্তন করা যাবে না।',
        code: 'attempt_already_submitted',
      });
    }

    // Server-Authoritative Timer & Attempt Session Verification
    let activeAttempt = attemptId ? activeExamAttemptsStore.get(attemptId) : null;
    if (!activeAttempt && attemptId) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const snap = await adminFs.collection('exam_attempts').doc(attemptId).get();
          if (snap.exists) {
            const data = snap.data();
            activeAttempt = {
              attemptId,
              userId: data?.userId,
              examId: data?.examId,
              startedAtMs: new Date(data?.startedAt).getTime() || Date.now(),
              expiresAtMs: new Date(data?.expiresAt).getTime() || Date.now() + 600000,
              durationMinutes: Number(data?.durationMinutes) || 10,
            };
          }
        } catch {}
      }
    }

    // Strict attempt ownership & exam binding verification
    if (activeAttempt) {
      if (activeAttempt.userId && activeAttempt.userId !== authUid) {
        inFlightExamSubmissions.delete(attemptDedupeKey);
        return res.status(403).json({
          error: 'অননুমোদিত: এই পরীক্ষার সেশনটি অন্য ব্যবহারকারীর জন্য বরাদ্দ।',
          code: 'forbidden_attempt_ownership_mismatch',
        });
      }
      if (activeAttempt.examId && activeAttempt.examId !== exam.id) {
        inFlightExamSubmissions.delete(attemptDedupeKey);
        return res.status(400).json({
          error: 'পরীক্ষার আইডি এবং অ্যাটেম্পট আইডির মধ্যে অমিল রয়েছে।',
          code: 'exam_id_mismatch',
        });
      }
    }

    const durationMins = activeAttempt ? activeAttempt.durationMinutes : (Number(exam.durationMinutes) || 10);
    const maxAllowedSeconds = (durationMins * 60) + 180; // duration + 3 minutes network grace period
    
    // Authoritative Server Elapsed Seconds (Strictly computed on server, client value disregarded)
    const serverNowMs = Date.now();
    let authorTimeSpentSeconds: number;
    let startedAtIso: string;

    if (activeAttempt && activeAttempt.startedAtMs) {
      // Reject expired attempt beyond 3 minutes latency grace window
      if (serverNowMs > activeAttempt.expiresAtMs + 180000) {
        inFlightExamSubmissions.delete(attemptDedupeKey);
        return res.status(400).json({
          error: 'পরীক্ষার নির্ধারিত সময়সীমা উত্তীর্ণ হয়েছে। এক্সপায়ার্ড পরীক্ষা জমা নেওয়া সম্ভব নয়।',
          code: 'exam_attempt_expired',
        });
      }

      authorTimeSpentSeconds = Math.max(1, Math.floor((serverNowMs - activeAttempt.startedAtMs) / 1000));
      startedAtIso = new Date(activeAttempt.startedAtMs).toISOString();
    } else {
      // Fallback if attempt was not started via start-attempt API
      authorTimeSpentSeconds = Math.min(Math.max(1, Number(timeSpentSeconds) || 0), maxAllowedSeconds);
      startedAtIso = new Date(serverNowMs - authorTimeSpentSeconds * 1000).toISOString();
    }

    const questions = exam.questions || [];
    const marksPerQ = exam.marksPerQuestion || 1;
    const negativeMark = exam.negativeMark !== undefined ? exam.negativeMark : (exam.negativeMarking ?? 0.25);
    const passMarks = exam.passMarks || exam.passingMarks || Math.ceil(questions.length * 0.5);

    // Look up authenticated student profile to authoritatively enforce and bind permanent rollNumber
    const studentUser = await findUserByAnyIdentifier({ uid: authUid });
    const rawBoundRoll = extractRollNumberFromUserData(studentUser) || (req.auth as any)?.rollNumber || '';
    if (!req.auth!.isAdmin && (!rawBoundRoll || !isValidRollNumber(rawBoundRoll))) {
      inFlightExamSubmissions.delete(attemptDedupeKey);
      return res.status(403).json({
        error: 'পরীক্ষা জমা দেওয়ার জন্য আপনার স্থায়ী রোল নম্বর (HL-...) থাকা বাধ্যতামূলক।',
        code: 'roll_number_required',
      });
    }
    const boundRollNumber = rawBoundRoll || (req.auth!.isAdmin ? 'HL-000001' : '');
    const boundUserName = studentUser?.name || userName || 'শিক্ষার্থী';

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const topicStats: Record<string, { total: number; correct: number; percentage: number; topicNameBn: string }> = {};
    const difficultyStats: Record<string, { total: number; correct: number; percentage: number }> = {
      সহজ: { total: 0, correct: 0, percentage: 0 },
      মাঝারি: { total: 0, correct: 0, percentage: 0 },
      কঠিন: { total: 0, correct: 0, percentage: 0 },
    };

    questions.forEach((q: any) => {
      const chosen = answers ? answers[q.id] : undefined;
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
      const topicName = q.topicNameBn || q.chapterNameBn || 'সাধারণ';
      const diff = q.difficulty || 'মাঝারি';

      if (!topicStats[topicName]) {
        topicStats[topicName] = { total: 0, correct: 0, percentage: 0, topicNameBn: topicName };
      }
      topicStats[topicName].total += 1;

      if (!difficultyStats[diff]) {
        difficultyStats[diff] = { total: 0, correct: 0, percentage: 0 };
      }
      difficultyStats[diff].total += 1;

      if (chosen === undefined || chosen === -1) {
        skippedCount += 1;
      } else if (chosen === correctIdx) {
        correctCount += 1;
        topicStats[topicName].correct += 1;
        difficultyStats[diff].correct += 1;
      } else {
        incorrectCount += 1;
      }
    });

    Object.keys(topicStats).forEach((k) => {
      const st = topicStats[k];
      st.percentage = st.total > 0 ? +((st.correct / st.total) * 100).toFixed(1) : 0;
    });

    Object.keys(difficultyStats).forEach((k) => {
      const ds = difficultyStats[k];
      ds.percentage = ds.total > 0 ? +((ds.correct / ds.total) * 100).toFixed(1) : 0;
    });

    const weakTopicsBn = Object.values(topicStats)
      .filter((st) => st.percentage < 60)
      .map((st) => st.topicNameBn);

    const grossScore = correctCount * marksPerQ;
    const negativeDeductions = +(incorrectCount * negativeMark).toFixed(2);
    const netScore = Math.max(0, +(grossScore - negativeDeductions).toFixed(2));
    const totalMarks = questions.length * marksPerQ;
    const accuracy = totalMarks > 0 ? +((netScore / totalMarks) * 100).toFixed(1) : 0;
    const isPassed = netScore >= passMarks;

    // Server authoritative points computation: base 20 pts + 0.5 per correct answer
    const pointsAwarded = 20 + Math.floor(correctCount * 0.5);

    const submission = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      examId: exam.id,
      examTitleBn: exam.titleBn,
      subjectNameBn: exam.subjectNameBn || 'সকল বিষয়',
      category: exam.category,
      userId: authUid, // Strictly bound to authenticated user
      userName: boundUserName,
      studentRollNumber: boundRollNumber,
      rollNumber: boundRollNumber,
      userAvatarUrl,
      startedAt: startedAtIso,
      submittedAtIso: new Date().toISOString(),
      submittedAt: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + ', আজ',
      status: 'submitted',
      totalQuestions: questions.length,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark,
      passingMarks: passMarks,
      passMarks,
      correctAnswersCount: correctCount,
      incorrectAnswersCount: incorrectCount,
      skippedCount,
      score: netScore,
      negativeDeductions,
      accuracyPercentage: accuracy,
      isPassed,
      timeSpentSeconds: authorTimeSpentSeconds,
      timeTakenSeconds: authorTimeSpentSeconds,
      answers: answers || {},
      questions,
      weakTopicsBn,
      topicBreakdown: topicStats,
      difficultyBreakdown: difficultyStats,
      serverValidated: true,
      authoritativeTimer: true,
      pointsAwarded,
    };

    // Store in-memory, disk-backed store, disk-backed idempotency, and in Firestore
    examSubmissionsStore.set(submission.id, submission);
    persistExamSubmissions();
    await recordIdempotency(attemptDedupeKey, 'exam_submission', {
      examId: exam.id,
      userId: authUid,
      score: netScore,
      authorTimeSpentSeconds,
    });
    if (attemptId) {
      await recordIdempotency(`${authUid}_${exam.id}`, 'exam_submission', {
        examId: exam.id,
        userId: authUid,
        attemptId,
      });
    }

    if (attemptId) {
      activeExamAttemptsStore.delete(attemptId);
      savePersistentActiveAttempts(activeExamAttemptsStore);
    }

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exam_submissions').doc(submission.id).set(submission);
      } catch (fsErr) {
        console.warn('Firestore exam submission write notice:', fsErr);
      }
    }

    // Authoritatively update progress & student stats in one place
    const progressSync = await applyActivityToUserProgress(authUid, {
      type: 'exam_completed',
      titleBn: exam.titleBn || 'মডেল টেস্ট সম্পন্ন',
      descriptionBn: `${correctCount}টি সঠিক, ${incorrectCount}টি ভুল (${accuracy}% নির্ভুলতা)`,
      questionsCount: questions.length,
      correctCount,
      wrongCount: incorrectCount,
      studyMinutes: Math.max(1, Math.round(authorTimeSpentSeconds / 60)),
      scorePercentage: accuracy,
      subjectId: exam.subjectId,
      subjectNameBn: exam.subjectNameBn,
    });

    return res.json({
      success: true,
      submission,
      pointsAwarded: progressSync.pointsAwarded,
      totalPoints: progressSync.totalPoints,
      progress: progressSync.progress,
      message: 'Exam graded and validated server-authoritatively.',
    });
  } catch (err: any) {
    console.error('Server exam submit error:', err);
    return res.status(500).json({ error: 'পরীক্ষা মূল্যায়নে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' });
  } finally {
    const attemptId = req.body?.attemptId || (req.body?.attempt ? req.body.attempt.id : null);
    const authUid = req.auth?.uid;
    const dedupeKey = attemptId ? `${authUid}_${attemptId}` : `${authUid}_${req.body?.exam?.id}`;
    if (dedupeKey) inFlightExamSubmissions.delete(dedupeKey);
  }
});

// Secure Exam Submission Retrieval (Owner or Admin only)
app.get('/api/exams/submissions/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const subId = req.params.id;
    let submission = examSubmissionsStore.get(subId);

    if (!submission) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const snap = await adminFs.collection('exam_submissions').doc(subId).get();
          if (snap.exists) {
            submission = snap.data();
          }
        } catch {}
      }
    }

    if (!submission) {
      return res.status(404).json({ error: 'পরীক্ষার ফলাফল পাওয়া যায়নি।' });
    }

    // Strict BOLA check: only the owner or an admin can access this submission
    if (submission.userId !== req.auth!.uid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'এই পরীক্ষার ফলাফল দেখার অনুমতি নেই।',
        code: 'forbidden_cross_user_exam_result',
      });
    }

    return res.json({ success: true, submission });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফলাফল লোড করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📚 BCS PRELIMINARY READING PROGRESS & MULTI-ATTEMPT MODEL TEST ENGINE
// ============================================================================
const BCS_PROGRESS_FILE = path.join(DATA_DIR, 'bcs_user_progress.json');
const BCS_MODEL_ATTEMPTS_FILE = path.join(DATA_DIR, 'bcs_model_attempts.json');
const BCS_ACTIVE_MODEL_ATTEMPTS_FILE = path.join(DATA_DIR, 'bcs_active_model_attempts.json');

interface BcsUserProgressRecord {
  userId: string;
  readByFormat: Record<string, string[]>;
  updatedAt: string;
}

const bcsUserProgressStore = new Map<string, BcsUserProgressRecord>();
const bcsModelAttemptsStore = new Map<string, any>();
const bcsActiveModelAttemptsStore = new Map<string, any>();

try {
  if (fs.existsSync(BCS_PROGRESS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(BCS_PROGRESS_FILE, 'utf-8'));
    if (Array.isArray(parsed)) {
      parsed.forEach((r: any) => r?.userId && bcsUserProgressStore.set(r.userId, r));
    }
  }
} catch {}

try {
  if (fs.existsSync(BCS_MODEL_ATTEMPTS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(BCS_MODEL_ATTEMPTS_FILE, 'utf-8'));
    if (Array.isArray(parsed)) {
      parsed.forEach((a: any) => a?.attemptId && bcsModelAttemptsStore.set(a.attemptId, a));
    }
  }
} catch {}

try {
  if (fs.existsSync(BCS_ACTIVE_MODEL_ATTEMPTS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(BCS_ACTIVE_MODEL_ATTEMPTS_FILE, 'utf-8'));
    if (Array.isArray(parsed)) {
      parsed.forEach((a: any) => a?.attemptId && bcsActiveModelAttemptsStore.set(a.attemptId, a));
    }
  }
} catch {}

function persistBcsProgressToDisk() {
  try {
    atomicWriteFileSync(BCS_PROGRESS_FILE, JSON.stringify(Array.from(bcsUserProgressStore.values()), null, 2));
  } catch {}
}

function persistBcsModelAttemptsToDisk() {
  try {
    atomicWriteFileSync(BCS_MODEL_ATTEMPTS_FILE, JSON.stringify(Array.from(bcsModelAttemptsStore.values()), null, 2));
  } catch {}
}

function persistBcsActiveModelAttemptsToDisk() {
  try {
    atomicWriteFileSync(BCS_ACTIVE_MODEL_ATTEMPTS_FILE, JSON.stringify(Array.from(bcsActiveModelAttemptsStore.values()), null, 2));
  } catch {}
}

app.get('/api/bcs/progress', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    let record = bcsUserProgressStore.get(authUid);
    if (!record) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const snap = await adminFs.collection('bcs_user_progress').doc(authUid).get();
          if (snap.exists) {
            const data = snap.data() as BcsUserProgressRecord;
            if (data && data.readByFormat) {
              record = {
                userId: authUid,
                readByFormat: data.readByFormat || {},
                updatedAt: data.updatedAt || new Date().toISOString(),
              };
              bcsUserProgressStore.set(authUid, record);
              persistBcsProgressToDisk();
            }
          }
        } catch {}
      }
    }
    return res.json({
      success: true,
      readByFormat: record?.readByFormat || {},
      updatedAt: record?.updatedAt || null,
    });
  } catch {
    return res.status(500).json({ error: 'বিসিএস অগ্রগতি লোড করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/bcs/progress/mark-read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { formatId, questionId, read, clearFormat } = req.body || {};
    if (!formatId || (!questionId && !clearFormat)) {
      return res.status(400).json({ error: 'formatId এবং questionId আবশ্যক।' });
    }

    let record = bcsUserProgressStore.get(authUid);
    if (!record) {
      record = { userId: authUid, readByFormat: {}, updatedAt: new Date().toISOString() };
    }
    const currentList = Array.isArray(record.readByFormat[formatId]) ? [...record.readByFormat[formatId]] : [];
    const shouldRead = read !== false;

    if (clearFormat) {
      record.readByFormat[formatId] = [];
    } else {
      if (shouldRead) {
        if (!currentList.includes(questionId)) currentList.push(questionId);
      } else {
        const idx = currentList.indexOf(questionId);
        if (idx !== -1) currentList.splice(idx, 1);
      }
      record.readByFormat[formatId] = currentList;
    }

    record.updatedAt = new Date().toISOString();
    bcsUserProgressStore.set(authUid, record);
    persistBcsProgressToDisk();

    await firebasePersistence.writeDoc('bcs_user_progress', authUid, record, true);

    return res.json({
      success: true,
      readByFormat: record.readByFormat,
      updatedAt: record.updatedAt,
    });
  } catch {
    return res.status(500).json({ error: 'পঠিত অগ্রগতি সংরক্ষণে ত্রুটি হয়েছে।' });
  }
});

app.post('/api/bcs/model-tests/start', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const studentUser = await findUserByAnyIdentifier({ uid: authUid });
    const rawRoll = extractRollNumberFromUserData(studentUser) || (req.auth as any)?.rollNumber || '';
    if (!req.auth!.isAdmin && (!rawRoll || !isValidRollNumber(rawRoll))) {
      return res.status(403).json({
        error: 'পরীক্ষায় অংশগ্রহণের জন্য স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক।',
        code: 'roll_number_required',
      });
    }
    const { testId, titleBn, totalQuestions, durationMinutes, negativeMarking } = req.body || {};
    if (!testId) {
      return res.status(400).json({ error: 'মডেল টেস্ট আইডি (testId) আবশ্যক।' });
    }

    const duration = Math.max(1, Number(durationMinutes) || 15);
    const nowMs = Date.now();
    const attemptId = `bcs_att_${nowMs}_${crypto.randomBytes(4).toString('hex')}`;
    const expiresAtMs = nowMs + duration * 60 * 1000;

    const session = {
      attemptId,
      userId: authUid,
      testId: String(testId),
      titleBn: String(titleBn || 'বিসিএস প্রিলিমিনারি মডেল টেস্ট'),
      totalQuestions: Number(totalQuestions) || 0,
      durationMinutes: duration,
      negativeMarking: Number(negativeMarking ?? 0.25),
      startedAtMs: nowMs,
      expiresAtMs,
      startedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
      status: 'in_progress',
    };

    bcsActiveModelAttemptsStore.set(attemptId, session);
    persistBcsActiveModelAttemptsToDisk();

    return res.json({
      success: true,
      attemptId,
      testId: session.testId,
      startedAt: session.startedAt,
      expiresAt: session.expiresAt,
      durationMinutes: duration,
      serverTime: session.startedAt,
    });
  } catch {
    return res.status(500).json({ error: 'মডেল টেস্ট শুরু করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/bcs/model-tests/submit', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const {
      attemptId: rawAttemptId,
      testId,
      titleBn,
      examDate,
      answers,
      questions,
      negativeMarking,
      marksPerQuestion,
      durationMinutes,
      timeSpentSeconds,
    } = req.body || {};

    if (!testId || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'মডেল টেস্টের প্রশ্ন ও তথ্য আবশ্যক।' });
    }

    const attemptId = rawAttemptId || `bcs_att_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    // Idempotency strictly per attemptId (allows unlimited distinct attempts for the same testId!)
    const claim = await claimDistributedIdempotency(`bcs_${authUid}_${attemptId}`, 'bcs_model_attempt', {
      attemptId,
      testId,
      userId: authUid,
    });
    if (!claim.acquired) {
      const existing = bcsModelAttemptsStore.get(attemptId);
      if (existing) {
        return res.json({ success: true, submission: existing, attempt: existing, duplicate: true });
      }
      return res.status(409).json({
        error: 'এই পরীক্ষার অ্যাটেম্পট ইতিমধ্যে জমা দেওয়া হয়েছে।',
        code: 'bcs_attempt_already_submitted',
      });
    }

    const activeSession = bcsActiveModelAttemptsStore.get(attemptId);
    if (activeSession && activeSession.userId && activeSession.userId !== authUid) {
      return res.status(403).json({
        error: 'অননুমোদিত: এই পরীক্ষার সেশনটি অন্য ব্যবহারকারীর।',
        code: 'forbidden_attempt_owner',
      });
    }

    const durationMins = activeSession ? activeSession.durationMinutes : Math.max(1, Number(durationMinutes) || 15);
    const maxAllowedSec = durationMins * 60 + 180;
    const serverNowMs = Date.now();
    const authorTimeSpentSeconds = activeSession?.startedAtMs
      ? Math.min(maxAllowedSec, Math.max(1, Math.floor((serverNowMs - activeSession.startedAtMs) / 1000)))
      : Math.min(maxAllowedSec, Math.max(1, Number(timeSpentSeconds) || 1));
    const startedAtIso = activeSession?.startedAt || new Date(serverNowMs - authorTimeSpentSeconds * 1000).toISOString();

    const marksPerQ = Math.max(0.5, Number(marksPerQuestion) || 1);
    const negMark = Math.max(0, Number(negativeMarking ?? activeSession?.negativeMarking ?? 0.25));
    const passMarks = Math.ceil(questions.length * marksPerQ * 0.5);

    const studentUser = await findUserByAnyIdentifier({ uid: authUid });
    const rawBoundRoll = extractRollNumberFromUserData(studentUser) || (req.auth as any)?.rollNumber || '';
    if (!req.auth!.isAdmin && (!rawBoundRoll || !isValidRollNumber(rawBoundRoll))) {
      return res.status(403).json({
        error: 'পরীক্ষা জমা দেওয়ার জন্য আপনার স্থায়ী রোল নম্বর (HL-...) থাকা বাধ্যতামূলক।',
        code: 'roll_number_required',
      });
    }
    const boundRollNumber = rawBoundRoll || (req.auth!.isAdmin ? 'HL-000001' : '');
    const boundUserName = studentUser?.name || 'শিক্ষার্থী';

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const topicStats: Record<string, { total: number; correct: number; percentage: number; topicNameBn: string }> = {};
    const difficultyStats: Record<string, { total: number; correct: number; percentage: number }> = {
      সহজ: { total: 0, correct: 0, percentage: 0 },
      মাঝারি: { total: 0, correct: 0, percentage: 0 },
      কঠিন: { total: 0, correct: 0, percentage: 0 },
    };

    questions.forEach((q: any) => {
      const chosen = answers ? answers[q.id] : undefined;
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? q.correctIndex ?? 0;
      const topicName = q.topicNameBn || q.chapterNameBn || (Array.isArray(q.tags) && q.tags[0]) || 'বিসিএস সাধারণ';
      const diff = q.difficulty === 'easy' || q.difficulty === 'সহজ' ? 'সহজ' : q.difficulty === 'hard' || q.difficulty === 'কঠিন' ? 'কঠিন' : 'মাঝারি';

      if (!topicStats[topicName]) {
        topicStats[topicName] = { total: 0, correct: 0, percentage: 0, topicNameBn: topicName };
      }
      topicStats[topicName].total += 1;
      difficultyStats[diff].total += 1;

      if (chosen === undefined || chosen === null || chosen === -1) {
        skippedCount += 1;
      } else if (Number(chosen) === Number(correctIdx)) {
        correctCount += 1;
        topicStats[topicName].correct += 1;
        difficultyStats[diff].correct += 1;
      } else {
        incorrectCount += 1;
      }
    });

    Object.values(topicStats).forEach((st) => {
      st.percentage = st.total > 0 ? +((st.correct / st.total) * 100).toFixed(1) : 0;
    });
    Object.values(difficultyStats).forEach((ds) => {
      ds.percentage = ds.total > 0 ? +((ds.correct / ds.total) * 100).toFixed(1) : 0;
    });

    const weakTopicsBn = Object.values(topicStats)
      .filter((st) => st.percentage < 60)
      .map((st) => st.topicNameBn);

    const grossScore = +(correctCount * marksPerQ).toFixed(2);
    const negativeDeductions = +(incorrectCount * negMark).toFixed(2);
    const netScore = Math.max(0, +(grossScore - negativeDeductions).toFixed(2));
    const totalMarks = +(questions.length * marksPerQ).toFixed(2);
    const answeredCount = correctCount + incorrectCount;
    const scorePercentage = totalMarks > 0 ? +((netScore / totalMarks) * 100).toFixed(1) : 0;
    const accuracyPercentage = answeredCount > 0 ? +((correctCount / answeredCount) * 100).toFixed(1) : 0;
    const wrongPercentage = questions.length > 0 ? +((incorrectCount / questions.length) * 100).toFixed(1) : 0;
    const isPassed = netScore >= passMarks;

    const existingForTest = Array.from(bcsModelAttemptsStore.values()).filter(
      (a) => a.userId === authUid && a.testId === testId
    );
    const attemptNumber = existingForTest.length + 1;
    const createdAtIso = new Date().toISOString();

    const submission = {
      id: attemptId,
      attemptId,
      attemptNumber,
      testId: String(testId),
      examId: String(testId),
      examTitleBn: String(titleBn || 'বিসিএস প্রিলিমিনারি মডেল টেস্ট'),
      subjectNameBn: 'বিসিএস প্রিলিমিনারি',
      category: 'model_test',
      examDate: examDate || '',
      userId: authUid,
      userName: boundUserName,
      studentRollNumber: boundRollNumber,
      rollNumber: boundRollNumber,
      startedAt: startedAtIso,
      createdAt: createdAtIso,
      submittedAt: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString('bn-BD'),
      status: 'submitted',
      totalQuestions: questions.length,
      answeredCount,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark: negMark,
      passingMarks: passMarks,
      passMarks,
      correctAnswersCount: correctCount,
      incorrectAnswersCount: incorrectCount,
      skippedCount,
      grossScore,
      score: netScore,
      negativeDeductions,
      scorePercentage,
      accuracyPercentage: scorePercentage,
      answerAccuracyPercentage: accuracyPercentage,
      wrongPercentage,
      isPassed,
      durationMinutes: durationMins,
      timeSpentSeconds: authorTimeSpentSeconds,
      timeTakenSeconds: authorTimeSpentSeconds,
      answers: answers || {},
      questions,
      weakTopicsBn,
      topicBreakdown: topicStats,
      difficultyBreakdown: difficultyStats,
      serverValidated: true,
      allowMultipleAttempts: true,
    };

    bcsModelAttemptsStore.set(attemptId, submission);
    persistBcsModelAttemptsToDisk();

    if (activeSession) {
      bcsActiveModelAttemptsStore.delete(attemptId);
      persistBcsActiveModelAttemptsToDisk();
    }

    await recordIdempotency(`bcs_${authUid}_${attemptId}`, 'bcs_model_attempt', {
      attemptId,
      testId,
      userId: authUid,
      score: netScore,
    });

    await Promise.all([
      firebasePersistence.writeDoc('bcs_model_attempts', attemptId, submission, true),
      firebasePersistence.writeDoc('exam_submissions', attemptId, submission, true),
    ]);

    const progressSync = await applyActivityToUserProgress(authUid, {
      type: 'exam_completed',
      titleBn: submission.examTitleBn || 'বিসিএস মডেল টেস্ট সম্পন্ন',
      descriptionBn: `${correctCount}টি সঠিক, ${incorrectCount}টি ভুল (${scorePercentage}% নির্ভুলতা)`,
      questionsCount: answeredCount || submission.totalQuestions || 0,
      correctCount,
      wrongCount: incorrectCount,
      studyMinutes: Math.max(1, Math.round((submission.timeSpentSeconds || 60) / 60)),
      scorePercentage: scorePercentage,
    });

    return res.json({
      success: true,
      submission,
      attempt: submission,
      pointsAwarded: progressSync.pointsAwarded,
      totalPoints: progressSync.totalPoints,
      progress: progressSync.progress,
      message: 'মডেল টেস্টের ফলাফল সফলভাবে মূল্যায়িত ও সংরক্ষিত হয়েছে।',
    });
  } catch (err: any) {
    console.error('BCS model test submit failure:', err?.message || err);
    return res.status(500).json({ error: 'মডেল টেস্ট মূল্যায়নে ত্রুটি হয়েছে।' });
  }
});

app.get('/api/bcs/model-tests/attempts', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const testIdFilter = typeof req.query.testId === 'string' ? req.query.testId.trim() : '';

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('bcs_model_attempts').where('userId', '==', authUid).get();
        if (snap && !snap.empty) {
          let changed = false;
          snap.docs.forEach((doc: any) => {
            const d = doc.data();
            if (d?.attemptId && !bcsModelAttemptsStore.has(d.attemptId)) {
              bcsModelAttemptsStore.set(d.attemptId, d);
              changed = true;
            }
          });
          if (changed) persistBcsModelAttemptsToDisk();
        }
      } catch {}
    }

    let attempts = Array.from(bcsModelAttemptsStore.values()).filter((a) => a && a.userId === authUid);
    if (testIdFilter) {
      attempts = attempts.filter((a) => a.testId === testIdFilter);
    }
    attempts.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

    return res.json({
      success: true,
      attempts,
    });
  } catch {
    return res.status(500).json({ error: 'মডেল টেস্ট ফলাফল ইতিহাস লোড করতে সমস্যা হয়েছে।' });
  }
});

// 10. Payment Gateway Initiation API (bKash / Nagad / SSLCommerz / Manual)
app.post('/api/payment/initiate', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { userId, provider, amount } = req.body;
    const numAmount = Number(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'সঠিক এবং ধনাত্মক পেমেন্ট অ্যামাউন্ট (amount) প্রদান করা আবশ্যক।' });
    }

    // Strict BOLA check: cannot initiate payment for another user unless admin
    if (userId && userId !== authUid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত অনুরোধ: অন্য ব্যবহারকারীর আইডিতে পেমেন্ট শুরু করা যাবে না।',
        code: 'forbidden_idor',
      });
    }

    const hasMerchantSecrets = Boolean(
      process.env.BKASH_APP_KEY || process.env.NAGAD_MERCHANT_ID || process.env.SSLCOMMERZ_STORE_ID
    );

    const txId = `TX_${(provider || 'BKASH').toUpperCase()}_${Date.now().toString().slice(-6)}`;
    const invoiceNumber = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    return res.json({
      status: 'initiated',
      transactionId: txId,
      invoiceNumber,
      amount,
      currency: 'BDT',
      provider: provider || 'bkash',
      userId: authUid,
      gatewayStatus: 'pending',
      isGatewayConfigured: hasMerchantSecrets,
      integrationNoteBn: hasMerchantSecrets
        ? 'পেমেন্ট গেটওয়ে সংযুক্ত রয়েছে।'
        : 'Payment Gateway Pending Integration: লাইভ গেটওয়ে পরিবেশের জন্য ক্রডেনশিয়াল কনফিগারেশন প্রক্রিয়াধীন।',
      paymentUrl: hasMerchantSecrets
        ? `https://sandbox.payment.hasiblearn.com/checkout/${txId}`
        : null,
      createdAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('Payment initiate error:', err);
    res.status(500).json({ error: 'পেমেন্ট শুরু করতে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' });
  }
});

// 11. Backend Payment Verification & Entitlement Activation (Strictly Admin Authorized)
app.post('/api/payment/verify', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const {
      paymentId,
      adminId,
      userId,
      userName,
      userEmail,
      planId,
      planNameBn,
      durationDays,
      provider,
      amount,
      currency,
    } = req.body;

    if (!paymentId || typeof paymentId !== 'string' || !paymentId.trim()) {
      return res.status(400).json({ error: 'বৈধ Payment ID আবশ্যক।' });
    }

    const cleanPaymentId = paymentId.trim();

    // Amount & Currency Validation
    const numAmount = Number(amount);
    if (amount !== undefined && (isNaN(numAmount) || numAmount <= 0)) {
      return res.status(400).json({ error: 'বৈধ এবং ধনাত্মক পেমেন্ট অ্যামাউন্ট (amount) আবশ্যক।' });
    }

    const cleanCurrency = (currency || 'BDT').toUpperCase();
    if (cleanCurrency !== 'BDT') {
      return res.status(400).json({ error: 'শুধুমাত্র BDT কারেন্সিতে পেমেন্ট গ্রহণযোগ্য।' });
    }

    const validProviders = ['bkash', 'nagad', 'sslcommerz', 'rocket', 'upay', 'manual'];
    const cleanProvider = (provider || 'bkash').toLowerCase();
    if (provider && !validProviders.includes(cleanProvider)) {
      return res.status(400).json({ error: 'অবৈধ পেমেন্ট প্রোভাইডার।' });
    }

    // 1. Synchronous in-flight lock: block concurrent requests before yielding event loop
    if (inFlightPaymentVerifications.has(cleanPaymentId)) {
      return res.status(409).json({
        error: 'এই পেমেন্টটির ভেরিফিকেশন ইতিমধ্যে প্রক্রিয়াকরণ করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।',
        code: 'duplicate_transaction',
      });
    }
    inFlightPaymentVerifications.add(cleanPaymentId);

    // 2. Persistent and in-memory replay check across restarts with Firestore distributed transaction protection
    const paymentClaim = await claimDistributedIdempotency(cleanPaymentId, 'payment_verification', {
      paymentId: cleanPaymentId,
      userId,
      amount: numAmount || 0,
      currency: cleanCurrency,
      provider: cleanProvider,
    });
    if (!paymentClaim.acquired) {
      inFlightPaymentVerifications.delete(cleanPaymentId);
      return res.status(409).json({
        error: 'ডুপ্লিকেট রিকোয়েস্ট: এই পেমেন্টটি ইতিমধ্যে ভেরিফাই এবং অ্যাক্টিভেট করা হয়েছে।',
        code: 'duplicate_transaction',
      });
    }

    const duration = Number(durationDays) || 30;
    const nowIso = new Date().toISOString();
    const endAt = new Date(Date.now() + duration * 24 * 60 * 60 * 1000).toISOString();
    const entitlementId = `ent_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const entitlement = {
      id: entitlementId,
      userId: userId || 'unknown_user',
      userName: userName || 'Student',
      userEmail: userEmail || '',
      planId: planId || 'plan_pro_monthly',
      planNameBn: planNameBn || 'প্রো মেম্বারশিপ প্ল্যান',
      status: 'Active',
      startAt: nowIso,
      endAt,
      source: cleanProvider,
      durationDays: duration,
      paymentId: cleanPaymentId,
      amount: numAmount || undefined,
      currency: cleanCurrency,
      assignedByAdminId: adminId || req.auth!.uid,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    // 1. Authoritative Firestore persistence if Admin SDK is initialized
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.doc(`entitlements/${entitlementId}`).set(entitlement, { merge: true });
        if (cleanPaymentId) {
          await adminFs.doc(`payments/${cleanPaymentId}`).set({
            status: 'successful',
            gatewayStatus: 'successful',
            verifiedAt: nowIso,
            verifiedBy: adminId || req.auth!.uid,
            amount: numAmount || undefined,
            currency: cleanCurrency,
            provider: cleanProvider,
            entitlementId,
          }, { merge: true });
        }
        if (userId) {
          await adminFs.doc(`users/${userId}`).set({
            isPremium: true,
            tier: 'pro',
            subscriptionStatus: 'active',
            currentEntitlement: entitlementId,
            entitlementExpiry: endAt,
            updatedAt: nowIso,
          }, { merge: true });
        }
      } catch (err: any) {
        console.warn('[HasibLearn Server] Firestore entitlement write notice:', err.message);
      }
    }

    // 2. Authoritative Server Stored User state sync
    if (userId) {
      const users = getStoredUsers();
      const user = users.find((u) => u.id === userId || u.uid === userId);
      if (user) {
        user.isPremium = true;
        user.tier = 'pro';
        user.subscriptionStatus = 'active';
        user.currentEntitlement = entitlementId;
        user.entitlementExpiry = endAt;
        user.updatedAt = nowIso;
        saveStoredUsers(users);
      }
    }

    // 3. Record persistent idempotency to survive server restarts
    await recordIdempotency(cleanPaymentId, 'payment_verification', {
      paymentId: cleanPaymentId,
      userId,
      amount: numAmount || 0,
      currency: cleanCurrency,
      provider: cleanProvider,
      verifiedBy: req.auth!.email || req.auth!.uid,
    });

    const hasLiveGatewayConfig = Boolean(
      (process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET) ||
      (process.env.NAGAD_MERCHANT_ID && process.env.NAGAD_MERCHANT_PRIVATE_KEY) ||
      (process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWD)
    );

    // Record in adminLogs
    if (adminFs) {
      try {
        await adminFs.collection('adminLogs').add({
          action: 'PAYMENT_VERIFIED',
          paymentId: cleanPaymentId,
          provider: cleanProvider,
          userId,
          amount: numAmount || 0,
          currency: cleanCurrency,
          authorUid: req.auth!.uid,
          authorEmail: req.auth!.email,
          timestamp: nowIso,
        });
      } catch {}
    }

    return res.json({
      status: 'success',
      paymentId: cleanPaymentId,
      verifiedAt: nowIso,
      verifiedBy: `Admin (${req.auth!.email || req.auth!.uid})`,
      entitlementGranted: true,
      entitlement,
      gatewayConfigured: hasLiveGatewayConfig,
      verificationMode: cleanProvider === 'manual' ? 'admin_manual_approved' : (hasLiveGatewayConfig ? 'gateway_server_verified' : 'admin_manual_override'),
      messageBn: 'পেমেন্ট সফলভাবে ভেরিফাই করা হয়েছে এবং সার্ভার-অথরিটেটিভ প্রিমিয়াম সাবস্ক্রিপশন সক্রিয় করা হয়েছে।',
    });
  } catch (err: any) {
    console.error('Payment verify error:', err);
    res.status(500).json({ error: 'পেমেন্ট যাচাইয়ে সমস্যা হয়েছে। অনুগ্রহ করে হেল্পলাইনে যোগাযোগ করুন।' });
  } finally {
    const pId = typeof req.body?.paymentId === 'string' ? req.body.paymentId.trim() : null;
    if (pId) inFlightPaymentVerifications.delete(pId);
  }
});

// 11.2 Audited User Soft-Delete Endpoint (Admin/Super Admin Only)
app.post('/api/admin/users/:uid/soft-delete', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;
    const authorAdmin = req.auth!;
    if (!targetUid) return res.status(400).json({ error: 'User UID is required' });

    const targetUser = await findUserByAnyIdentifier({ uid: targetUid });
    if (!targetUser) return res.status(404).json({ error: 'ব্যবহারকারী খুঁজে পাওয়া যায়নি।' });

    if (targetUid === ADMIN_UID || targetUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        error: 'সুপার অ্যাডমিন অ্যাকাউন্ট সফট-ডিলিট করা সম্পূর্ণ নিষিদ্ধ।',
        code: 'forbidden_target_super_admin',
      });
    }
    if (targetUid === authorAdmin.uid) {
      return res.status(403).json({ error: 'নিজস্ব অ্যাকাউন্ট সফট-ডিলিট করা যাবে না।' });
    }
    if (targetUser.role === 'admin' && !authorAdmin.isSuperAdmin) {
      return res.status(403).json({
        error: 'শুধুমাত্র সুপার অ্যাডমিন অন্য অ্যাডমিন অ্যাকাউন্ট পরিচালনা করতে পারেন।',
        code: 'forbidden_super_admin_required',
      });
    }

    // Mark user as soft-deleted without modifying or freeing permanent roll in roll_registry
    targetUser.status = 'suspended';
    (targetUser as any).isDeleted = true;
    (targetUser as any).deletedAt = new Date().toISOString();
    (targetUser as any).deletedBy = authorAdmin.email || authorAdmin.uid;

    await saveUserDocument(targetUser, {
      status: 'suspended',
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      deletedBy: authorAdmin.email || authorAdmin.uid,
    });

    await recordAdminActivity({
      action: 'USER_SOFT_DELETED',
      actorUid: authorAdmin.uid,
      actorEmail: authorAdmin.email,
      targetType: 'user',
      targetId: targetUid,
      targetName: targetUser.name || targetUid,
      detailsBn: `${targetUser.name || targetUid} অ্যাকাউন্ট সফট-ডিলিট করা হয়েছে।`,
    });

    // Record Audit Log in adminLogs
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('adminLogs').add({
          action: 'USER_SOFT_DELETE',
          targetUid,
          targetRollNumber: targetUser.rollNumber,
          authorUid: authorAdmin.uid,
          authorEmail: authorAdmin.email,
          timestamp: new Date().toISOString(),
          ip: req.ip,
        });
      } catch (logErr) {
        console.warn('Audit log write error:', logErr);
      }
    }

    return res.json({
      success: true,
      message: `ব্যবহারকারী (${targetUser.name || targetUid}) সফলভাবে সফট-ডিলিট করা হয়েছে। স্থায়ী রোল নম্বর (${targetUser.rollNumber}) সংরক্ষিত রয়েছে।`,
      permanentRollPreserved: targetUser.rollNumber,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'সফট-ডিলিট করতে সমস্যা হয়েছে।' });
  }
});

// 11.2b Audited User Restore Endpoint (Admin / Super Admin Authorized)
app.post('/api/admin/users/:uid/restore', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;
    const authorAdmin = req.auth!;
    if (!targetUid) return res.status(400).json({ error: 'User UID is required' });

    const targetUser = await findUserByAnyIdentifier({ uid: targetUid });
    if (!targetUser) return res.status(404).json({ error: 'ব্যবহারকারী খুঁজে পাওয়া যায়নি।' });

    targetUser.status = 'active';
    (targetUser as any).isDeleted = false;
    delete (targetUser as any).deletedAt;
    delete (targetUser as any).deletedBy;

    await saveUserDocument(targetUser, {
      status: 'active',
      isDeleted: false,
      restoredAt: new Date().toISOString(),
      restoredBy: authorAdmin.email || authorAdmin.uid,
    });

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('adminLogs').add({
          action: 'USER_RESTORE',
          targetUid,
          targetRollNumber: targetUser.rollNumber,
          authorUid: authorAdmin.uid,
          authorEmail: authorAdmin.email,
          timestamp: new Date().toISOString(),
          ip: req.ip,
        });
      } catch (logErr) {
        console.warn('Audit log write error:', logErr);
      }
    }

    return res.json({
      success: true,
      message: `ব্যবহারকারী (${targetUser.name || targetUid}) সফলভাবে সক্রিয় করা হয়েছে। রোল নম্বর: ${targetUser.rollNumber}`,
      rollNumber: targetUser.rollNumber,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'রিস্টোর করতে সমস্যা হয়েছে।' });
  }
});

// 11.3 Audited Role Assignment Endpoint (Super Admin Only for Admin Role, Admin for Teachers)
app.post('/api/admin/roles/assign', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { targetUid, newRole } = req.body;
    const author = req.auth!;

    // Non-Super Admins CANNOT assign admin roles
    if (newRole === 'admin' && !author.isSuperAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত: শুধুমাত্র সুপার অ্যাডমিন নতুন অ্যাডমিন ভূমিকা বরাদ্দ করতে পারেন।',
        code: 'forbidden_super_admin_required',
      });
    }

    // Self-Escalation Defense: Non-super admins cannot elevate their own role
    if (author.uid === targetUid && !author.isSuperAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত: নিজস্ব ভূমিকা নিজে পরিবর্তন বা এলিভেট করা সম্পূর্ণ নিষিদ্ধ।',
        code: 'forbidden_self_escalation',
      });
    }

    // Super Admin Protection: Cannot demote or alter the Super Admin UID
    if (targetUid === ADMIN_UID && author.uid !== ADMIN_UID) {
      return res.status(403).json({
        error: 'অননুমোদিত: প্রধান সুপার অ্যাডমিনের ভূমিকা পরিবর্তন করা সম্পূর্ণ নিষিদ্ধ।',
        code: 'forbidden_target_super_admin',
      });
    }

    const validRoles = ['student', 'teacher', 'admin'];
    if (!validRoles.includes(newRole)) {
      return res.status(400).json({ error: 'অবৈধ ভূমিকা।' });
    }

    const targetUser = await findUserByAnyIdentifier({ uid: targetUid });
    if (!targetUser) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });

    const previousRole = targetUser.role;
    const roleUpdates: Record<string, any> = {
      role: newRole,
      updatedAt: new Date().toISOString(),
    };
    if (newRole === 'teacher') {
      roleUpdates.teacherStatus = 'active';
      roleUpdates.teacherApprovedAt = new Date().toISOString();
      roleUpdates.teacherApprovedBy = author.email || author.uid;
    } else if (previousRole === 'teacher' && newRole === 'student') {
      roleUpdates.teacherStatus = 'revoked';
      roleUpdates.teacherRevokedAt = new Date().toISOString();
      roleUpdates.teacherRevokedBy = author.email || author.uid;
    }
    const saved = await saveAdminUserUpdate(targetUser, roleUpdates);

    await recordAdminActivity({
      action: 'ROLE_ASSIGNMENT',
      actorUid: author.uid,
      actorEmail: author.email,
      targetType: 'user',
      targetId: targetUid,
      targetName: saved.name || targetUid,
      detailsBn: `ইউজারের রোল পরিবর্তন: ${previousRole} → ${newRole}`,
      metadata: { previousRole, newRole },
    });

    return res.json({
      success: true,
      user: sanitizeUserForResponse(saved),
      message: `ইউজারের ভূমিকা সফলভাবে পরিবর্তন করা হয়েছে: ${previousRole} -> ${newRole}`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ভূমিকা পরিবর্তন ব্যর্থ হয়েছে।' });
  }
});

// 12. Server-Authoritative Entitlement Status Check Endpoint (Authorized: Self or Admin)
app.get('/api/entitlement/check', requireAuth, async (req: AuthenticatedRequest, res) => {
  const targetUserId = (req.query.userId as string) || req.auth!.uid;

  // Strict BOLA check: cannot inspect another student's subscription unless admin
  if (targetUserId !== req.auth!.uid && !req.auth!.isAdmin) {
    return res.status(403).json({
      error: 'অন্য শিক্ষার্থীর সাবস্ক্রিপশন স্ট্যাটাস দেখার অনুমতি নেই।',
      code: 'forbidden_cross_user_entitlement',
    });
  }

  const nowIso = new Date().toISOString();
  let isPremium = false;
  let entitlement: any = null;

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      const entSnap = await adminFs.collection('entitlements')
        .where('userId', '==', targetUserId)
        .where('status', '==', 'Active')
        .get();
      if (!entSnap.empty) {
        for (const doc of entSnap.docs) {
          const d = doc.data();
          if (d.endAt > nowIso) {
            isPremium = true;
            entitlement = { id: doc.id, ...d };
            break;
          }
        }
      }
    } catch {}
  }

  if (!isPremium) {
    const users = getStoredUsers();
    const user = users.find((u) => u.id === targetUserId || u.uid === targetUserId);
    if (user && user.isPremium && user.entitlementExpiry && user.entitlementExpiry > nowIso) {
      isPremium = true;
      entitlement = {
        id: user.currentEntitlement || `ent_${user.id}`,
        userId: user.id,
        planId: user.tier || 'pro',
        status: 'Active',
        endAt: user.entitlementExpiry,
      };
    }
  }

  return res.json({
    userId: targetUserId,
    isPremium,
    entitlement,
    serverTimestamp: nowIso,
    status: isPremium ? 'active' : 'inactive',
  });
});

// ============================================================================
// 👤 Secure User Profile Management Endpoints (BOLA Protected & Safe Allowlist)
// ============================================================================

// Safe Profile Update Allowlist
const ALLOWED_PROFILE_UPDATE_FIELDS = [
  'name',
  'phone',
  'phoneNumber',
  'classLevel',
  'targetExam',
  'institution',
  'userAvatarUrl',
  'avatarUrl',
  'photoURL',
  'dateOfBirth',
  'department',
  'preferredSubjects',
  'preferredLanguage',
  'learningGoal',
  'bio',
  'upazila',
  'district',
  'division',
  'capitalCity',
  'country',
  'address',
  'gender',
  'guardianPhone',
  'showOnPublicLeaderboard',
];

const ADMIN_SELF_PROFILE_UPDATE_FIELDS = [
  ...ALLOWED_PROFILE_UPDATE_FIELDS,
  'email',
  'isPremium',
  'tier',
  'subscriptionStatus',
  'points',
  'rank',
  'streakDays',
  'studyStreak',
  'longestStreak',
  'examsTaken',
  'questionsSolved',
  'avgAccuracy',
  'studyTimeMinutes',
  'joinedDate',
  'teacherTitleBn',
  'teacherSubjects',
  'teacherInstitution',
  'experienceYears',
];

// Profile Read (Own profile or targeted profile with authorization check)
app.get(['/api/user/profile', '/api/user/profile/:uid', '/api/user'], requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid || (req.query.uid as string) || req.auth!.uid;

    if (targetUid !== req.auth!.uid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অন্য ব্যবহারকারীর প্রোফাইল তথ্য দেখার অনুমতি নেই।',
        code: 'forbidden_cross_user_profile_read',
      });
    }

    const user = await findUserByAnyIdentifier({ uid: targetUid });
    if (!user) {
      return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }

    return res.json({
      success: true,
      user: sanitizeUserForResponse(user),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'প্রোফাইল লোড করতে সমস্যা হয়েছে।' });
  }
});

// Profile Update (Safe allowlist for regular users; full profile editability except rollNumber for Admin)
app.put(['/api/user/profile', '/api/user/profile/:uid', '/api/user'], requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid || (req.query.uid as string) || (req.body.uid as string) || req.auth!.uid;

    if (targetUid !== req.auth!.uid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অন্য ব্যবহারকারীর প্রোফাইল পরিবর্তনের অনুমতি নেই।',
        code: 'forbidden_cross_user_profile_update',
      });
    }

    const user = await findUserByAnyIdentifier({ uid: targetUid });
    if (!user) {
      return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }

    const isAdminUpdater = Boolean(req.auth!.isAdmin);
    const allowedFields = isAdminUpdater ? ADMIN_SELF_PROFILE_UPDATE_FIELDS : ALLOWED_PROFILE_UPDATE_FIELDS;

    const updates: Record<string, any> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'phone' || field === 'phoneNumber') {
          const rawP = typeof req.body[field] === 'string' ? req.body[field].trim() : '';
          if (rawP) {
            const normP = normalizePhoneNumber(rawP);
            if (!isValidPhoneNumber(normP)) {
              return res.status(400).json({
                error: 'সঠিক বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।',
              });
            }
            updates.phone = normP;
            updates.phoneNumber = normP;
            user.phone = normP;
            user.phoneNumber = normP;
          } else {
            updates.phone = '';
            updates.phoneNumber = '';
            user.phone = '';
            user.phoneNumber = '';
          }
          continue;
        }
        if (field === 'email' && isAdminUpdater) {
          const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
          if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
            return res.status(400).json({ error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।' });
          }
          if (rawEmail !== (user.email || '').trim().toLowerCase()) {
            const existingByEmail = await findUserByAnyIdentifier({ email: rawEmail });
            if (existingByEmail && existingByEmail.uid !== user.uid && existingByEmail.id !== user.id) {
              return res.status(409).json({ error: 'এই ইমেইল দিয়ে ইতোমধ্যে অন্য একটি অ্যাকাউন্ট রয়েছে।' });
            }
            const adminAuth = getAdminAuth();
            if (adminAuth && user.uid) {
              try {
                await adminAuth.updateUser(user.uid, { email: rawEmail });
              } catch (fbEmailErr: any) {
                if (fbEmailErr?.code === 'auth/email-already-exists') {
                  return res.status(409).json({ error: 'এই ইমেইলটি ইতোমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।' });
                }
              }
            }
          }
          updates.email = rawEmail;
          user.email = rawEmail;
          continue;
        }
        updates[field] = req.body[field];
        (user as any)[field] = req.body[field];
      }
    }

    // Ensure Permanent Roll Number & UID/Role are strictly preserved and NEVER mutated via profile updates
    const nowIso = new Date().toISOString();
    updates.updatedAt = nowIso;
    user.updatedAt = nowIso;

    await saveUserDocument(user, updates, { allowAdminStatsUpdate: isAdminUpdater });

    if (user.uid === ADMIN_UID || user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'admin_profile' },
      });
    }

    return res.json({
      success: true,
      user: sanitizeUserForResponse(user),
      message: 'প্রোফাইল সফলভাবে আপডেট করা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'প্রোফাইল আপডেট করতে সমস্যা হয়েছে।' });
  }
});

// User Account Deletion (Self or Admin)
app.delete('/api/user/:uid', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;

    // Hard delete authorization defense:
    // General admins CANNOT delete users; only Super Admin can delete other accounts.
    if (targetUid !== req.auth!.uid && !req.auth!.isSuperAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত: সাধারণ অ্যাডমিন কোনো অ্যাকাউন্ট স্থায়ীভাবে মুছতে পারবেন না। অনুগ্রহ করে সফট-ডিলিট ব্যবহার করুন।',
        code: 'forbidden_super_admin_required',
      });
    }

    const targetUser = await findUserByAnyIdentifier({ uid: targetUid });
    const preservedRoll = targetUser?.rollNumber || '';

    // Delete from Firestore & local stored users (roll_registry is NEVER touched)
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('users').doc(targetUid).delete();
        await adminFs.collection('adminLogs').add({
          action: 'USER_HARD_DELETE',
          targetUid,
          preservedRollNumber: preservedRoll,
          authorUid: req.auth!.uid,
          authorEmail: req.auth!.email,
          timestamp: new Date().toISOString(),
          ip: req.ip,
        });
      } catch {}
    }

    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.uid === targetUid || u.id === targetUid);
    if (idx !== -1) {
      users.splice(idx, 1);
      saveStoredUsers(users);
    }

    return res.json({
      success: true,
      message: 'অ্যাকাউন্ট সফলভাবে মুছে ফেলা হয়েছে। স্থায়ী রোল নম্বর সংরক্ষিত রয়েছে।',
      permanentRollPreserved: preservedRoll,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাকাউন্ট মুছতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📊 Secure User Progress Endpoints (BOLA Protected)
// ============================================================================
app.get(['/api/user/progress', '/api/user/progress/:uid', '/api/progress'], requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid || (req.query.userId as string) || (req.query.uid as string) || req.auth!.uid;

    if (targetUid !== req.auth!.uid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অন্য শিক্ষার্থীর অগ্রগতি দেখার অনুমতি নেই।',
        code: 'forbidden_cross_user_progress',
      });
    }

    const progress = await buildRealUserProgressView(targetUid);
    return res.json({ success: true, progress });
  } catch (err: any) {
    return res.status(500).json({ error: 'অগ্রগতি লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/user/progress', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { userId, examsTaken, questionsSolved, accuracy, streakDays } = req.body;

    if (userId && userId !== authUid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'অন্য শিক্ষার্থীর অগ্রগতি পরিবর্তন করার অনুমতি নেই।',
        code: 'forbidden_cross_user_progress_write',
      });
    }

    const rec = await getOrHydrateUserProgress(authUid);
    if (typeof examsTaken === 'number') {
      rec.completedExams = Math.max(rec.completedExams || 0, examsTaken);
      rec.totalExams = rec.completedExams;
    }
    if (typeof questionsSolved === 'number') {
      rec.totalQuestionsSolved = Math.max(rec.totalQuestionsSolved || 0, questionsSolved);
    }
    if (typeof accuracy === 'number') rec.accuracy = accuracy;
    if (typeof streakDays === 'number') rec.currentStreak = streakDays;
    await persistUserProgress(authUid, rec);
    const view = await buildRealUserProgressView(authUid, rec);
    return res.json({ success: true, progress: view });
  } catch (err: any) {
    return res.status(500).json({ error: 'অগ্রগতি সংরক্ষণ করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/progress/daily-goal', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { targetQuestions, targetStudyMinutes, targetQuizzes } = req.body || {};
    const rec = await getOrHydrateUserProgress(authUid);
    rec.dailyGoal.targetQuestions = Math.max(5, Math.min(200, Number(targetQuestions) || 20));
    rec.dailyGoal.targetStudyMinutes = Math.max(10, Math.min(480, Number(targetStudyMinutes) || 30));
    rec.dailyGoal.targetQuizzes = Math.max(1, Math.min(20, Number(targetQuizzes) || 1));
    recalculateDailyGoalOnServer(rec.dailyGoal);
    await persistUserProgress(authUid, rec);
    return res.json({ success: true, dailyGoal: rec.dailyGoal });
  } catch {
    return res.status(500).json({ error: 'দৈনিক লক্ষ্য আপডেট করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/progress/claim-goal-bonus', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const rec = await getOrHydrateUserProgress(authUid);
    recalculateDailyGoalOnServer(rec.dailyGoal);
    if (!rec.dailyGoal.isCompleted || rec.dailyGoal.bonusPointsClaimed) {
      return res.status(400).json({ success: false, error: 'বোনাস ক্লেইম করার শর্ত এখনো পূর্ণ হয়নি।' });
    }
    const bonus = Number(rec.dailyGoal.bonusPoints) || 25;
    rec.dailyGoal.bonusPointsClaimed = true;
    rec.totalPoints = (rec.totalPoints || 0) + bonus;
    if (!Array.isArray(rec.notifications)) rec.notifications = [];
    rec.notifications.unshift({
      id: `notif_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      userId: authUid,
      titleBn: '🎯 দৈনিক লক্ষ্য সম্পন্ন হয়েছে!',
      messageBn: `অভিনন্দন! আপনি আজকের সব লক্ষ্য পূরণ করেছেন এবং ${bonus} বোনাস XP পেয়েছেন।`,
      type: 'award',
      timeAgoBn: 'এখনই',
      createdAt: new Date().toISOString(),
      read: false,
      targetScreen: 'progress',
    });
    await persistUserProgress(authUid, rec);
    await persistServerAuthoredUserStats(authUid, { points: rec.totalPoints });
    return res.json({ success: true, pointsAwarded: bonus, newTotalPoints: rec.totalPoints, dailyGoal: rec.dailyGoal });
  } catch {
    return res.status(500).json({ error: 'বোনাস ক্লেইম করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/progress/notifications/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { id, all } = req.body || {};
    const rec = await getOrHydrateUserProgress(authUid);
    if (Array.isArray(rec.notifications)) {
      rec.notifications.forEach((n: any) => {
        if (all || n.id === id) n.read = true;
      });
      await persistUserProgress(authUid, rec);
    }
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: 'বিজ্ঞপ্তি আপডেট করতে সমস্যা হয়েছে।' });
  }
});

app.delete('/api/progress/notifications/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const rec = await getOrHydrateUserProgress(authUid);
    if (Array.isArray(rec.notifications)) {
      rec.notifications = rec.notifications.filter((n: any) => n.id !== req.params.id);
      await persistUserProgress(authUid, rec);
    }
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: 'বিজ্ঞপ্তি মুছতে সমস্যা হয়েছে।' });
  }
});

// Public / Optional-Auth Real Database Leaderboard Endpoint
app.get('/api/leaderboard', async (req, res) => {
  try {
    const period = typeof req.query.period === 'string' ? req.query.period : 'global';
    let requesterUid = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const verified = await verifyAnyAuthToken(authHeader.slice(7).trim());
        if (verified?.uid) requesterUid = verified.uid;
      } catch {}
    }
    const users = await computeRealLeaderboard(period, requesterUid || undefined);
    return res.json({ success: true, period, users });
  } catch (err: any) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ success: false, users: [], error: 'লিডারবোর্ড লোড করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📚 Study Tracker & Question Bank User State Persistence (Disk + Firestore)
// ============================================================================
const STUDY_TRACKER_FILE = path.join(DATA_DIR, 'study_tracker.json');
const QBANK_USER_STATE_FILE = path.join(DATA_DIR, 'qbank_user_state.json');

interface ServerStudyItemProgress {
  itemId: string;
  completedUnits: number;
  totalUnits: number;
  percentage: number;
  status: 'just_started' | 'in_progress' | 'incomplete' | 'completed' | 're_reading' | 'reset';
  isBookmarked: boolean;
  isFavorite: boolean;
  personalNote: string;
  timeSpentSeconds: number;
  startedAt: string;
  lastActivityAt: string;
  lastUnitLabel?: string;
  resetCount: number;
  completedCount: number;
}

interface ServerStudyTrackerState {
  userId: string;
  items: Record<string, ServerStudyItemProgress>;
  dailyGoalMinutes: number;
  dailyMinutesByDate: Record<string, number>;
  sessions: Array<{
    id: string;
    itemId: string;
    titleBn: string;
    durationSeconds: number;
    unitsDelta: number;
    recordedAt: string;
  }>;
  lastReadId: string | null;
  totalStudySeconds: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  updatedAt: string;
}

interface ServerQBankUserState {
  userId: string;
  bookmarks: string[];
  favorites: string[];
  notes: Record<string, string>;
  recentSearches: string[];
  savedSearches: Array<{
    id: string;
    name: string;
    query: string;
    filters: Record<string, any>;
    createdAt: string;
  }>;
  attempts: Record<
    string,
    {
      selectedIndex: number;
      isCorrect: boolean;
      attemptCount: number;
      lastAttemptAt: string;
    }
  >;
  updatedAt: string;
}

const studyTrackerStore = new Map<string, ServerStudyTrackerState>();
const qbankUserStateStore = new Map<string, ServerQBankUserState>();
const qbankPopularQueries = new Map<string, number>();

try {
  if (fs.existsSync(STUDY_TRACKER_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(STUDY_TRACKER_FILE, 'utf-8'));
    if (Array.isArray(parsed)) {
      parsed.forEach((s: any) => s?.userId && studyTrackerStore.set(s.userId, s));
    }
  }
} catch {}

try {
  if (fs.existsSync(QBANK_USER_STATE_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(QBANK_USER_STATE_FILE, 'utf-8'));
    if (Array.isArray(parsed?.users)) {
      parsed.users.forEach((s: any) => s?.userId && qbankUserStateStore.set(s.userId, s));
    }
    if (parsed?.popularQueries && typeof parsed.popularQueries === 'object') {
      Object.entries(parsed.popularQueries).forEach(([k, v]) => {
        if (typeof v === 'number' && v > 0) qbankPopularQueries.set(k, v);
      });
    }
  }
} catch {}

function persistStudyTrackerToDisk() {
  try {
    atomicWriteFileSync(STUDY_TRACKER_FILE, JSON.stringify(Array.from(studyTrackerStore.values()), null, 2));
  } catch {}
}

function persistQBankUserStateToDisk() {
  try {
    const popObj: Record<string, number> = {};
    qbankPopularQueries.forEach((count, q) => {
      popObj[q] = count;
    });
    atomicWriteFileSync(
      QBANK_USER_STATE_FILE,
      JSON.stringify(
        {
          users: Array.from(qbankUserStateStore.values()),
          popularQueries: popObj,
        },
        null,
        2
      )
    );
  } catch {}
}

function createEmptyStudyState(uid: string): ServerStudyTrackerState {
  return {
    userId: uid,
    items: {},
    dailyGoalMinutes: 30,
    dailyMinutesByDate: {},
    sessions: [],
    lastReadId: null,
    totalStudySeconds: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    updatedAt: new Date().toISOString(),
  };
}

function createEmptyQBankState(uid: string): ServerQBankUserState {
  return {
    userId: uid,
    bookmarks: [],
    favorites: [],
    notes: {},
    recentSearches: [],
    savedSearches: [],
    attempts: {},
    updatedAt: new Date().toISOString(),
  };
}

function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayIsoDate(): string {
  return new Date(Date.now() - 86400000).toISOString().split('T')[0];
}

function computeStudyStatus(
  completedUnits: number,
  totalUnits: number,
  startedAt: string,
  prevStatus?: ServerStudyItemProgress['status'],
  explicitStatus?: ServerStudyItemProgress['status']
): ServerStudyItemProgress['status'] {
  if (explicitStatus) return explicitStatus;
  const safeTotal = Math.max(1, totalUnits);
  if (completedUnits >= safeTotal) return 'completed';
  if (completedUnits <= 0) {
    return prevStatus === 'reset' ? 'reset' : 'incomplete';
  }
  if (prevStatus === 're_reading') return 're_reading';
  const ageMs = Date.now() - new Date(startedAt).getTime();
  const pct = (completedUnits / safeTotal) * 100;
  if (ageMs <= 24 * 60 * 60 * 1000 && pct < 25) return 'just_started';
  return 'in_progress';
}

async function getOrHydrateStudyState(uid: string): Promise<ServerStudyTrackerState> {
  let state = studyTrackerStore.get(uid);
  if (!state) {
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('study_tracker_states').doc(uid).get();
        if (snap.exists) {
          const data = snap.data() as ServerStudyTrackerState;
          if (data && data.userId) {
            state = data;
            studyTrackerStore.set(uid, state);
            persistStudyTrackerToDisk();
          }
        }
      } catch {}
    }
  }
  return state || createEmptyStudyState(uid);
}

async function getOrHydrateQBankState(uid: string): Promise<ServerQBankUserState> {
  let state = qbankUserStateStore.get(uid);
  if (!state) {
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('qbank_user_states').doc(uid).get();
        if (snap.exists) {
          const data = snap.data() as ServerQBankUserState;
          if (data && data.userId) {
            state = data;
            qbankUserStateStore.set(uid, state);
            persistQBankUserStateToDisk();
          }
        }
      } catch {}
    }
  }
  return state || createEmptyQBankState(uid);
}

app.get('/api/study-tracker', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const state = await getOrHydrateStudyState(req.auth!.uid);
    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'পড়ালেখা ট্র্যাকার লোড করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/study-tracker/progress', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.auth!.uid;
    const {
      itemId,
      titleBn,
      completedUnits,
      totalUnits,
      addSeconds,
      personalNote,
      isBookmarked,
      isFavorite,
      statusOverride,
      markCompleted,
      reset,
      reRead,
      lastUnitLabel,
    } = req.body || {};

    if (!itemId || typeof itemId !== 'string') {
      return res.status(400).json({ error: 'itemId আবশ্যক।' });
    }

    const state = await getOrHydrateStudyState(uid);
    const nowIso = new Date().toISOString();
    const today = getTodayIsoDate();
    const existing = state.items[itemId];

    const safeTotal = Math.max(1, Number(totalUnits ?? existing?.totalUnits ?? 1));
    let nextCompleted = existing?.completedUnits ?? 0;
    if (typeof completedUnits === 'number' && Number.isFinite(completedUnits)) {
      nextCompleted = Math.max(0, Math.min(safeTotal, Math.round(completedUnits)));
    }
    if (markCompleted) {
      nextCompleted = safeTotal;
    }
    if (reset) {
      nextCompleted = 0;
    }

    const startedAt = reset ? nowIso : existing?.startedAt || nowIso;
    const deltaSeconds = Math.max(0, Math.min(14400, Math.round(Number(addSeconds) || 0)));
    const nextTimeSeconds = reset ? 0 : (existing?.timeSpentSeconds || 0) + deltaSeconds;

    let explicitStatus: ServerStudyItemProgress['status'] | undefined = statusOverride;
    if (reset) explicitStatus = 'reset';
    else if (markCompleted) explicitStatus = 'completed';
    else if (reRead) explicitStatus = 're_reading';

    const nextStatus = computeStudyStatus(nextCompleted, safeTotal, startedAt, existing?.status, explicitStatus);
    const nextPct = Math.min(100, Math.max(0, Math.round((nextCompleted / safeTotal) * 100)));

    state.items[itemId] = {
      itemId,
      completedUnits: nextCompleted,
      totalUnits: safeTotal,
      percentage: nextPct,
      status: nextStatus,
      isBookmarked: typeof isBookmarked === 'boolean' ? isBookmarked : existing?.isBookmarked ?? false,
      isFavorite: typeof isFavorite === 'boolean' ? isFavorite : existing?.isFavorite ?? false,
      personalNote: typeof personalNote === 'string' ? personalNote.slice(0, 4000) : existing?.personalNote ?? '',
      timeSpentSeconds: nextTimeSeconds,
      startedAt,
      lastActivityAt: nowIso,
      lastUnitLabel: reset ? undefined : (typeof lastUnitLabel === 'string' ? lastUnitLabel : existing?.lastUnitLabel),
      resetCount: (existing?.resetCount || 0) + (reset ? 1 : 0),
      completedCount: (existing?.completedCount || 0) + (markCompleted && existing?.status !== 'completed' ? 1 : 0),
    };

    if (reset) {
      if (state.lastReadId === itemId) {
        const nextActive = Object.values(state.items)
          .filter((it) => it.itemId !== itemId && it.status !== 'reset' && (it.completedUnits > 0 || it.status === 'completed' || it.timeSpentSeconds >= 5))
          .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())[0];
        state.lastReadId = nextActive ? nextActive.itemId : null;
      }
    } else if (nextCompleted > 0 || markCompleted || reRead || deltaSeconds >= 5 || existing?.status !== 'reset') {
      state.lastReadId = itemId;
    }
    if (deltaSeconds > 0) {
      state.totalStudySeconds += deltaSeconds;
      const addMin = deltaSeconds / 60;
      state.dailyMinutesByDate[today] = Number(((state.dailyMinutesByDate[today] || 0) + addMin).toFixed(2));
      state.sessions.unshift({
        id: `ss_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        itemId,
        titleBn: String(titleBn || itemId).slice(0, 140),
        durationSeconds: deltaSeconds,
        unitsDelta: Math.max(0, nextCompleted - (existing?.completedUnits || 0)),
        recordedAt: nowIso,
      });
      if (state.sessions.length > 100) state.sessions = state.sessions.slice(0, 100);
    }

    if (deltaSeconds > 0 || nextCompleted > (existing?.completedUnits || 0) || markCompleted) {
      if (state.lastActiveDate !== today) {
        const yesterday = getYesterdayIsoDate();
        state.currentStreak = state.lastActiveDate === yesterday ? state.currentStreak + 1 : 1;
        state.longestStreak = Math.max(state.longestStreak, state.currentStreak);
        state.lastActiveDate = today;
      }
    }

    state.updatedAt = nowIso;
    studyTrackerStore.set(uid, state);
    persistStudyTrackerToDisk();
    await firebasePersistence.writeDoc('study_tracker_states', uid, state, true);

    // Sync real study minutes & streak to userProgressStore
    if (deltaSeconds > 0 || markCompleted || nextCompleted > (existing?.completedUnits || 0)) {
      const rec = await getOrHydrateUserProgress(uid);
      const totalStudyMins = Math.round((state.totalStudySeconds || 0) / 60);
      const todayMins = Math.round(Number(state.dailyMinutesByDate?.[today] || 0));
      rec.totalStudyTimeMinutes = Math.max(Number(rec.totalStudyTimeMinutes) || 0, totalStudyMins);
      rec.dailyGoal.completedStudyMinutes = Math.max(Number(rec.dailyGoal.completedStudyMinutes) || 0, todayMins);
      rec.currentStreak = Math.max(Number(rec.currentStreak) || 0, state.currentStreak || 0);
      rec.longestStreak = Math.max(Number(rec.longestStreak) || 0, state.longestStreak || 0, rec.currentStreak);
      rec.lastActiveDate = state.lastActiveDate || rec.lastActiveDate || today;
      if (!rec.dailyActivityByDate) rec.dailyActivityByDate = {};
      const dayBucket = rec.dailyActivityByDate[today] || { correct: 0, wrong: 0, minutes: 0, xp: 0, scoreSum: 0, scoreCount: 0 };
      dayBucket.minutes = Math.max(dayBucket.minutes || 0, todayMins);
      if (deltaSeconds >= 60) {
        const studyXp = Math.max(1, Math.min(10, Math.floor(deltaSeconds / 60)));
        rec.totalPoints = (rec.totalPoints || 0) + studyXp;
        dayBucket.xp = (dayBucket.xp || 0) + studyXp;
      }
      rec.dailyActivityByDate[today] = dayBucket;
      recalculateDailyGoalOnServer(rec.dailyGoal);
      evaluateAchievementsOnServer(rec);
      await persistUserProgress(uid, rec);
      await persistServerAuthoredUserStats(uid, {
        points: rec.totalPoints,
        streakDays: rec.currentStreak,
      });
    }

    return res.json({ success: true, state, itemProgress: state.items[itemId] });
  } catch {
    return res.status(500).json({ error: 'পড়ালেখার অগ্রগতি সংরক্ষণে ত্রুটি হয়েছে।' });
  }
});

app.post('/api/study-tracker/batch-reset', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.auth!.uid;
    const itemIds: string[] = Array.isArray(req.body?.itemIds)
      ? req.body.itemIds.filter((id: any) => typeof id === 'string' && id.trim().length > 0)
      : [];
    if (itemIds.length === 0) {
      return res.status(400).json({ error: 'রিসেট করার জন্য কমপক্ষে একটি আইটেম নির্বাচন করুন।' });
    }
    const state = await getOrHydrateStudyState(uid);
    const nowIso = new Date().toISOString();
    itemIds.forEach((id) => {
      const existing = state.items[id];
      state.items[id] = {
        itemId: id,
        completedUnits: 0,
        totalUnits: existing?.totalUnits || 1,
        percentage: 0,
        status: 'reset',
        isBookmarked: existing?.isBookmarked ?? false,
        isFavorite: existing?.isFavorite ?? false,
        personalNote: existing?.personalNote ?? '',
        timeSpentSeconds: 0,
        startedAt: nowIso,
        lastActivityAt: nowIso,
        lastUnitLabel: undefined,
        resetCount: (existing?.resetCount || 0) + 1,
        completedCount: existing?.completedCount || 0,
      };
    });
    const nextActive = Object.values(state.items)
      .filter((it) => it.status !== 'reset' && (it.completedUnits > 0 || it.status === 'completed' || it.timeSpentSeconds >= 5))
      .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())[0];
    state.lastReadId = nextActive ? nextActive.itemId : null;
    state.updatedAt = nowIso;
    studyTrackerStore.set(uid, state);
    persistStudyTrackerToDisk();
    await firebasePersistence.writeDoc('study_tracker_states', uid, state, true);

    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'ব্যাচ রিসেট করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/study-tracker/delete', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.auth!.uid;
    const { itemId, sessionId } = req.body || {};
    if (!itemId && !sessionId) {
      return res.status(400).json({ error: 'itemId অথবা sessionId আবশ্যক।' });
    }
    const state = await getOrHydrateStudyState(uid);
    if (typeof itemId === 'string' && itemId.trim()) {
      const removedItem = state.items[itemId];
      if (removedItem && removedItem.timeSpentSeconds > 0) {
        state.totalStudySeconds = Math.max(0, state.totalStudySeconds - removedItem.timeSpentSeconds);
      }
      delete state.items[itemId];
      state.sessions = state.sessions.filter((s) => s.itemId !== itemId);
      if (state.lastReadId === itemId) {
        const nextActive = Object.values(state.items)
          .filter((it) => it.status !== 'reset' && (it.completedUnits > 0 || it.status === 'completed' || it.timeSpentSeconds >= 5))
          .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())[0];
        state.lastReadId = nextActive ? nextActive.itemId : null;
      }
    }
    if (typeof sessionId === 'string' && sessionId.trim()) {
      state.sessions = state.sessions.filter((s) => s.id !== sessionId);
    }
    state.updatedAt = new Date().toISOString();
    studyTrackerStore.set(uid, state);
    persistStudyTrackerToDisk();
    await firebasePersistence.writeDoc('study_tracker_states', uid, state, true);
    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'পড়ার ইতিহাস মুছে ফেলতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/study-tracker/goal', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.auth!.uid;
    const mins = Math.max(5, Math.min(720, Math.round(Number(req.body?.dailyGoalMinutes) || 30)));
    const state = await getOrHydrateStudyState(uid);
    state.dailyGoalMinutes = mins;
    state.updatedAt = new Date().toISOString();
    studyTrackerStore.set(uid, state);
    persistStudyTrackerToDisk();
    await firebasePersistence.writeDoc('study_tracker_states', uid, state, true);
    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'দৈনিক লক্ষ্য সংরক্ষণ ব্যর্থ হয়েছে।' });
  }
});

app.get('/api/question-bank/user-state', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const state = await getOrHydrateQBankState(req.auth!.uid);
    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'প্রশ্নব্যাংক তথ্য লোড করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/question-bank/user-state', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.auth!.uid;
    const state = await getOrHydrateQBankState(uid);
    const body = req.body || {};

    if (Array.isArray(body.bookmarks)) {
      state.bookmarks = body.bookmarks.filter((x: any) => typeof x === 'string').slice(0, 2000);
    }
    if (Array.isArray(body.favorites)) {
      state.favorites = body.favorites.filter((x: any) => typeof x === 'string').slice(0, 2000);
    }
    if (body.notes && typeof body.notes === 'object') {
      const nextNotes: Record<string, string> = {};
      Object.entries(body.notes).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) {
          nextNotes[k] = v.slice(0, 3000);
        }
      });
      state.notes = nextNotes;
    }
    if (Array.isArray(body.recentSearches)) {
      state.recentSearches = body.recentSearches
        .filter((x: any) => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 30);
    }
    if (Array.isArray(body.savedSearches)) {
      state.savedSearches = body.savedSearches.slice(0, 30);
    }
    if (body.attempts && typeof body.attempts === 'object') {
      state.attempts = { ...state.attempts, ...body.attempts };
    }
    if (typeof body.recordPopularQuery === 'string') {
      const q = body.recordPopularQuery.trim().slice(0, 120);
      if (q.length >= 2) {
        qbankPopularQueries.set(q, (qbankPopularQueries.get(q) || 0) + 1);
      }
    }

    state.updatedAt = new Date().toISOString();
    qbankUserStateStore.set(uid, state);
    persistQBankUserStateToDisk();
    await firebasePersistence.writeDoc('qbank_user_states', uid, state, true);

    return res.json({ success: true, state });
  } catch {
    return res.status(500).json({ error: 'প্রশ্নব্যাংক তথ্য সংরক্ষণে সমস্যা হয়েছে।' });
  }
});

app.get('/api/question-bank/popular-searches', (_req, res) => {
  const sorted = Array.from(qbankPopularQueries.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([query, count]) => ({ query, count }));
  return res.json({ success: true, popularSearches: sorted });
});

// Statistical Performance Analysis Endpoint (fixes missing 404 route for StudentProgressScreen)
app.post('/api/progress/ai-analysis', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { studentProgress, subjectPerformance, targetExam } = req.body || {};
    const subjects: any[] = Array.isArray(subjectPerformance)
      ? subjectPerformance
      : Array.isArray(studentProgress?.subjectPerformance)
        ? studentProgress.subjectPerformance
        : [];

    const strongSubjectsBn: string[] = [];
    const weakSubjectsBn: string[] = [];
    const specificRecommendations: Array<{ subtopicNameBn: string; accuracy: number; recommendationBn: string }> = [];

    for (const subj of subjects) {
      if (!subj || !subj.subjectNameBn) continue;
      const acc = Number(subj.accuracy ?? subj.averageScore ?? 0);
      if (acc >= 70) {
        strongSubjectsBn.push(`${subj.subjectNameBn} (${Math.round(acc)}% নির্ভুলতা)`);
      } else {
        weakSubjectsBn.push(`${subj.subjectNameBn} (${Math.round(acc)}% নির্ভুলতা)`);
      }
      if (Array.isArray(subj.topics)) {
        for (const t of subj.topics) {
          const tAcc = Number(t?.accuracy ?? acc);
          if (tAcc < 70 && t?.topicNameBn) {
            specificRecommendations.push({
              subtopicNameBn: `${subj.subjectNameBn} › ${t.topicNameBn}`,
              accuracy: Math.round(tAcc),
              recommendationBn: `${t.topicNameBn} অধ্যায়ের মৌলিক সূত্র ও বিগত প্রশ্ন নিয়মিত অনুশীলন করুন।`,
            });
          }
        }
      } else if (acc < 70) {
        specificRecommendations.push({
          subtopicNameBn: subj.subjectNameBn,
          accuracy: Math.round(acc),
          recommendationBn: `${subj.subjectNameBn} বিষয়ের দুর্বল অধ্যায়গুলো রিভিশন দিয়ে মিনি কুইজ পরীক্ষা দিন।`,
        });
      }
    }

    const overallAcc = Number(studentProgress?.overallAccuracy ?? studentProgress?.averageScore ?? 0);
    const totalExams = Number(studentProgress?.completedExams ?? studentProgress?.totalExams ?? 0);
    const actionableAdviceBn =
      subjects.length === 0
        ? `${targetExam || 'ভর্তি ও বিসিএস'} প্রস্তুতির জন্য নিয়মিত মডেল টেস্ট ও প্রশ্নব্যাংক অনুশীলন শুরু করুন।`
        : `আপনি এখন পর্যন্ত ${totalExams}টি পরীক্ষায় গড়ে ${Math.round(overallAcc)}% নির্ভুলতা অর্জন করেছেন। ${
            weakSubjectsBn.length > 0
              ? `দুর্বল বিষয়গুলোতে (${weakSubjectsBn.slice(0, 2).join(', ')}) বাড়তি সময় দিলে সামগ্রিক স্কোর দ্রুত বাড়বে।`
              : 'আপনার বর্তমান ধারাবাহিকতা চমৎকার, নিয়মিত রিভিশন চালিয়ে যান।'
          }`;

    return res.json({
      success: true,
      analysis: {
        strongSubjectsBn: strongSubjectsBn.length > 0 ? strongSubjectsBn : ['নিয়মিত অনুশীলনের মাধ্যমে শক্তিশালী বিষয় নির্ধারিত হবে'],
        weakSubjectsBn: weakSubjectsBn.length > 0 ? weakSubjectsBn : ['এই মুহূর্তে কোনো বড় দুর্বলতা শনাক্ত হয়নি'],
        specificRecommendations: specificRecommendations.slice(0, 5),
        actionableAdviceBn,
      },
    });
  } catch {
    return res.status(500).json({ error: 'পারফরম্যান্স বিশ্লেষণ করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📁 Secure User Files / Resources Endpoints (BOLA Protected)
// ============================================================================
app.get(['/api/user/files/:id', '/api/resources/:id'], requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const fileId = req.params.id;
    const file = userFilesStore.get(fileId);

    if (file && file.userId && file.userId !== req.auth!.uid && !req.auth!.isAdmin) {
      return res.status(403).json({
        error: 'এই রিসোর্সটি অ্যাক্সেস করার অনুমতি নেই।',
        code: 'forbidden_cross_user_file_access',
      });
    }

    if (!file) {
      return res.status(404).json({ error: 'রিসোর্স বা ফাইল পাওয়া যায়নি।' });
    }

    return res.json({ success: true, file });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফাইল লোড করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 🛡️ Secure Admin Management Endpoints (Strictly Admin Authorized)
// ============================================================================
app.get('/api/admin/users', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    const usersList = await listAllUsersMerged();
    return res.json({
      success: true,
      users: usersList.map((u) => sanitizeUserForResponse(u)),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাডমিন ইউজার তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/users/request-create-admin-otp', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const author = req.auth!;
    let actorEmail = normalizeEmail(author.email || '');
    if (!actorEmail || !actorEmail.includes('@')) {
      const actorRecord = await findUserByAnyIdentifier({ uid: author.uid });
      actorEmail = normalizeEmail(actorRecord?.email || '');
    }
    if (!actorEmail || !actorEmail.includes('@') || !actorEmail.includes('.')) {
      return res.status(400).json({
        error: 'আপনার অ্যাডমিন অ্যাকাউন্টে ভেরিফাইড ইমেইল যুক্ত নেই। নতুন অ্যাডমিন তৈরি করতে ভেরিফাইড ইমেইল প্রয়োজন।',
      });
    }

    const scopedIdentifier = `${author.uid}::create_admin`;
    const rateCheck = await checkAndApplyOtpRateLimits('admin_grant', scopedIdentifier);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        error: rateCheck.error,
        waitSeconds: rateCheck.waitSeconds,
        waitMinutes: rateCheck.waitMinutes,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const mailResult = await sendOtpEmail(actorEmail, code, 'admin_grant');
    if (!mailResult.sent) {
      return res.status(503).json({
        error: mailResult.error || 'অ্যাডমিন অনুমোদন ওটিপি ইমেইল পাঠানো যায়নি। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।',
      });
    }

    await createAndPersistOtpSession({
      purpose: 'admin_grant',
      identifier: scopedIdentifier,
      method: 'email',
      code,
    });

    const maskedEmail = maskIdentifier(actorEmail);
    return res.json({
      success: true,
      maskedEmail,
      expiresInSeconds: 300,
      message: `নতুন অ্যাডমিন অনুমোদনের জন্য আপনার ইমেইল (${maskedEmail})-এ ৬ সংখ্যার ওটিপি পাঠানো হয়েছে।`,
    });
  } catch {
    return res.status(500).json({ error: 'নতুন অ্যাডমিন অনুমোদন ওটিপি পাঠাতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/users', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const author = req.auth!;
    const {
      name,
      email,
      phone,
      password,
      role = 'student',
      classLevel,
      targetExam,
      institution,
      district,
      department,
      isPremium,
      otpCode,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const resolvedEmail = email ? normalizeEmail(String(email)) : '';
    const resolvedPhone = phone ? normalizePhoneNumber(String(phone)) : '';
    const cleanRole = String(role || 'student').trim() as 'student' | 'teacher' | 'admin';
    const cleanPassword = String(password || '');

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: 'ব্যবহারকারীর পূর্ণ নাম প্রদান করুন।' });
    }
    if (!['student', 'teacher', 'admin'].includes(cleanRole)) {
      return res.status(400).json({ error: 'সঠিক ভূমিকা নির্বাচন করুন (student, teacher, admin)।' });
    }
    if (!resolvedEmail && !resolvedPhone) {
      return res.status(400).json({ error: 'ইমেইল অথবা মোবাইল নম্বর প্রদান করুন।' });
    }
    if (cleanRole === 'admin' && (!resolvedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail))) {
      return res.status(400).json({ error: 'অ্যাডমিন অ্যাকাউন্টের জন্য সঠিক ইমেইল ঠিকানা আবশ্যক।' });
    }
    if (resolvedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
      return res.status(400).json({ error: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।' });
    }
    if (cleanPassword.length < 6) {
      return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }

    if (cleanRole === 'admin') {
      const cleanOtp = toEnglishDigits(cleanInvisibleChars(String(otpCode || ''))).trim();
      if (!cleanOtp || !/^\d{6}$/.test(cleanOtp)) {
        return res.status(400).json({
          error: 'নতুন অ্যাডমিন তৈরি করতে আপনার অ্যাডমিন ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি কোড প্রদান করুন।',
          code: 'otp_required',
          requiresOtp: true,
        });
      }
      const scopedIdentifier = `${author.uid}::create_admin`;
      const otpVerification = await verifyAndConsumeOtpAtomic({
        purpose: 'admin_grant',
        identifier: scopedIdentifier,
        code: cleanOtp,
      });
      if (!otpVerification.success) {
        return res.status(otpVerification.statusCode || 400).json({
          error: otpVerification.error || 'ওটিপি যাচাইকরণ ব্যর্থ হয়েছে।',
          code: 'invalid_admin_grant_otp',
          remainingAttempts: otpVerification.remainingAttempts,
        });
      }
    }

    const availability = await checkEmailAndPhoneAvailability(resolvedEmail, resolvedPhone);
    if (!availability.available) {
      return res.status(409).json({ error: availability.message });
    }

    const newUid = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const adminFs = getAdminFirestore();
    const cleanRoll = adminFs
      ? await allocateAndReserveRollNumber(adminFs, newUid)
      : await getNextUniqueRollNumber();

    const { hash: passwordHash, salt: passwordSalt } = hashPassword(cleanPassword);
    const nowIso = new Date().toISOString();
    const defaultAvatar = getDefaultAvatarForGenderServer('', cleanName || resolvedEmail || resolvedPhone);

    const newUser: StoredUser = {
      id: newUid,
      uid: newUid,
      rollNumber: cleanRoll,
      name: cleanName,
      email: resolvedEmail,
      phone: resolvedPhone,
      phoneNumber: resolvedPhone,
      photoURL: defaultAvatar,
      avatarUrl: defaultAvatar,
      role: cleanRole,
      status: 'active',
      provider: 'admin_created',
      classLevel: String(classLevel || (cleanRole === 'student' ? 'HSC 2026' : '')).trim(),
      targetExam: String(targetExam || (cleanRole === 'student' ? 'বিসিএস ও চাকরি' : '')).trim(),
      institution: String(institution || '').trim(),
      district: String(district || '').trim(),
      department: String(department || '').trim(),
      isPremium: cleanRole === 'admin' ? true : Boolean(isPremium),
      ...(cleanRole === 'teacher'
        ? {
            teacherStatus: 'active',
            teacherApprovedAt: nowIso,
            teacherApprovedBy: author.email || author.uid,
          }
        : {}),
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
      passwordHash,
      passwordSalt,
    };

    await saveUserDocument(newUser);
    const users = getStoredUsers();
    users.unshift(newUser);
    saveStoredUsers(users);
    invalidateUserLookupCaches();

    await recordAdminActivity({
      action: 'USER_CREATED',
      actorUid: author.uid,
      actorEmail: author.email,
      targetType: 'user',
      targetId: newUid,
      targetName: cleanName,
      detailsBn:
        cleanRole === 'admin'
          ? `ওটিপি ভেরিফিকেশনের মাধ্যমে নতুন অ্যাডমিন (${cleanName}) তৈরি করা হয়েছে।`
          : `অ্যাডমিন কর্তৃক নতুন ${cleanRole === 'teacher' ? 'শিক্ষক' : 'শিক্ষার্থী'} (${cleanName}) তৈরি করা হয়েছে।`,
      metadata: { role: cleanRole, rollNumber: cleanRoll, otpVerified: cleanRole === 'admin' },
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'users', action: 'created', uid: newUid, role: cleanRole },
    });

    return res.json({
      success: true,
      user: sanitizeUserForResponse(newUser),
      message: `${cleanName} সফলভাবে ${
        cleanRole === 'admin' ? 'অ্যাডমিন' : cleanRole === 'teacher' ? 'শিক্ষক' : 'শিক্ষার্থী'
      } হিসেবে যুক্ত হয়েছেন।`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'নতুন ব্যবহারকারী তৈরি করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/users/:uid/request-admin-grant-otp', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = String(req.params.uid || '').trim();
    const author = req.auth!;
    if (!targetUid) {
      return res.status(400).json({ error: 'সঠিক ব্যবহারকারী আইডি প্রদান করুন।' });
    }
    if (author.uid === targetUid && !author.isSuperAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত: নিজস্ব ভূমিকা নিজে পরিবর্তন করা নিষিদ্ধ।',
        code: 'forbidden_self_escalation',
      });
    }
    if (targetUid === ADMIN_UID && author.uid !== ADMIN_UID) {
      return res.status(403).json({
        error: 'প্রধান সুপার অ্যাডমিনের রোল পরিবর্তন করা নিষিদ্ধ।',
        code: 'forbidden_target_super_admin',
      });
    }

    const targetUser = await findUserByAnyIdentifier({ uid: targetUid });
    if (!targetUser) {
      return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }
    if (targetUser.role === 'admin') {
      return res.status(400).json({ error: 'এই ব্যবহারকারী ইতোমধ্যেই অ্যাডমিন হিসেবে নিযুক্ত আছেন।' });
    }

    let actorEmail = normalizeEmail(author.email || '');
    if (!actorEmail || !actorEmail.includes('@')) {
      const actorRecord = await findUserByAnyIdentifier({ uid: author.uid });
      actorEmail = normalizeEmail(actorRecord?.email || '');
    }
    if (!actorEmail || !actorEmail.includes('@') || !actorEmail.includes('.')) {
      return res.status(400).json({
        error: 'আপনার অ্যাডমিন অ্যাকাউন্টে ভেরিফাইড ইমেইল যুক্ত নেই। অ্যাডমিন রোল প্রদানের আগে ইমেইল যুক্ত করুন।',
      });
    }

    const scopedIdentifier = `${author.uid}::${targetUid}`;
    const rateCheck = await checkAndApplyOtpRateLimits('admin_grant', scopedIdentifier);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        error: rateCheck.error,
        waitSeconds: rateCheck.waitSeconds,
        waitMinutes: rateCheck.waitMinutes,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const mailResult = await sendOtpEmail(actorEmail, code, 'admin_grant');
    if (!mailResult.sent) {
      return res.status(503).json({
        error: mailResult.error || 'অ্যাডমিন অনুমোদন ওটিপি ইমেইল পাঠানো যায়নি। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।',
      });
    }

    await createAndPersistOtpSession({
      purpose: 'admin_grant',
      identifier: scopedIdentifier,
      method: 'email',
      code,
    });

    const maskedEmail = maskIdentifier(actorEmail);
    return res.json({
      success: true,
      maskedEmail,
      expiresInSeconds: 300,
      message: `আপনার অ্যাডমিন ইমেইল (${maskedEmail})-এ ৬ সংখ্যার অনুমোদন ওটিপি পাঠানো হয়েছে।`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাডমিন অনুমোদন ওটিপি পাঠাতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/users/:uid/role', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = String(req.params.uid || '').trim();
    const { role, otpCode } = req.body || {};
    const author = req.auth!;
    if (!role || !['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'সঠিক রোল প্রদান করুন (student, teacher, admin)।' });
    }
    if (author.uid === targetUid && !author.isSuperAdmin) {
      return res.status(403).json({
        error: 'অননুমোদিত: নিজস্ব ভূমিকা নিজে পরিবর্তন করা নিষিদ্ধ।',
        code: 'forbidden_self_escalation',
      });
    }
    if (targetUid === ADMIN_UID && author.uid !== ADMIN_UID) {
      return res.status(403).json({
        error: 'প্রধান সুপার অ্যাডমিনের রোল পরিবর্তন করা নিষিদ্ধ।',
        code: 'forbidden_target_super_admin',
      });
    }

    const user = await findUserByAnyIdentifier({ uid: targetUid });
    if (!user) {
      return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }
    if (
      (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && author.uid !== ADMIN_UID) ||
      (user.role === 'admin' && role !== 'admin' && !author.isSuperAdmin && author.uid !== ADMIN_UID)
    ) {
      return res.status(403).json({
        error: 'অননুমোদিত: অন্য অ্যাডমিন বা সুপার অ্যাডমিনের রোল পরিবর্তন করা যাবে না।',
        code: 'forbidden_super_admin_required',
      });
    }

    const previousRole = user.role;
    const isPromotingToAdmin = role === 'admin' && previousRole !== 'admin';
    if (isPromotingToAdmin) {
      const cleanOtp = toEnglishDigits(cleanInvisibleChars(String(otpCode || ''))).trim();
      if (!cleanOtp || !/^\d{6}$/.test(cleanOtp)) {
        return res.status(400).json({
          error: 'নতুন অ্যাডমিন নিয়োগের জন্য আপনার ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি কোড প্রদান করুন।',
          code: 'otp_required',
          requiresOtp: true,
        });
      }
      const scopedIdentifier = `${author.uid}::${targetUid}`;
      const otpVerification = await verifyAndConsumeOtpAtomic({
        purpose: 'admin_grant',
        identifier: scopedIdentifier,
        code: cleanOtp,
      });
      if (!otpVerification.success) {
        return res.status(otpVerification.statusCode || 400).json({
          error: otpVerification.error || 'ওটিপি যাচাইকরণ ব্যর্থ হয়েছে।',
          code: 'invalid_admin_grant_otp',
          remainingAttempts: otpVerification.remainingAttempts,
        });
      }
    }

    const updates: Record<string, any> = { role };
    if (role === 'admin') {
      updates.isPremium = true;
    } else if (role === 'teacher') {
      updates.teacherStatus = 'active';
      updates.teacherApprovedAt = new Date().toISOString();
      updates.teacherApprovedBy = author.email || author.uid;
    } else if (previousRole === 'teacher' && role === 'student') {
      updates.teacherStatus = 'revoked';
      updates.teacherRevokedAt = new Date().toISOString();
      updates.teacherRevokedBy = author.email || author.uid;
    }

    const saved = await saveAdminUserUpdate(user, updates);
    await recordAdminActivity({
      action: 'ROLE_UPDATED',
      actorUid: author.uid,
      actorEmail: author.email,
      targetType: 'user',
      targetId: targetUid,
      targetName: saved.name || targetUid,
      detailsBn: isPromotingToAdmin
        ? `${saved.name || targetUid}-কে ওটিপি ভেরিফিকেশনের মাধ্যমে অ্যাডমিন (Admin) রোল প্রদান করা হয়েছে।`
        : `${saved.name || targetUid}-এর রোল ${previousRole} থেকে ${role}-এ পরিবর্তন করা হয়েছে।`,
      metadata: { previousRole, newRole: role, otpVerified: isPromotingToAdmin },
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'users', action: 'role_updated', uid: targetUid, role },
    });

    return res.json({
      success: true,
      user: sanitizeUserForResponse(saved),
      message: isPromotingToAdmin
        ? `${saved.name || targetUid}-কে সফলভাবে অ্যাডমিন (Admin) হিসেবে নিযুক্ত করা হয়েছে।`
        : `রোল সফলভাবে ${role} এ পরিবর্তন করা হয়েছে।`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'রোল পরিবর্তন করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/users/:uid/status', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;
    const { status } = req.body || {};
    const author = req.auth!;
    if (!status || !['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'সঠিক স্ট্যাটাস প্রদান করুন (active বা suspended)।' });
    }
    if (targetUid === ADMIN_UID || targetUid === author.uid) {
      return res.status(403).json({ error: 'নিজস্ব বা সুপার অ্যাডমিন অ্যাকাউন্ট স্থগিত করা যাবে না।' });
    }
    const user = await findUserByAnyIdentifier({ uid: targetUid });
    if (!user) {
      return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }
    if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() || (user.role === 'admin' && !author.isSuperAdmin)) {
      return res.status(403).json({
        error: 'অননুমোদিত: সুপার অ্যাডমিন ছাড়া অন্য অ্যাডমিনের স্ট্যাটাস পরিবর্তন করা যাবে না।',
        code: 'forbidden_super_admin_required',
      });
    }
    const saved = await saveAdminUserUpdate(user, {
      status,
      ...(user.role === 'teacher' ? { teacherStatus: status === 'suspended' ? 'suspended' : 'active' } : {}),
    });
    await recordAdminActivity({
      action: status === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      actorUid: author.uid,
      actorEmail: author.email,
      targetType: 'user',
      targetId: targetUid,
      targetName: saved.name || targetUid,
      detailsBn: `${saved.name || targetUid} অ্যাকাউন্ট ${status === 'suspended' ? 'স্থগিত' : 'সক্রিয়'} করা হয়েছে।`,
    });
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'users', action: 'status_updated', uid: targetUid, status },
    });
    return res.json({ success: true, user: sanitizeUserForResponse(saved) });
  } catch {
    return res.status(500).json({ error: 'অ্যাকাউন্ট স্ট্যাটাস পরিবর্তন করতে সমস্যা হয়েছে।' });
  }
});

app.delete('/api/admin/users/:uid', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;
    if (targetUid === ADMIN_UID || targetUid === req.auth!.uid) {
      return res.status(403).json({ error: 'সুপার অ্যাডমিন বা নিজস্ব অ্যাকাউন্ট মুছে ফেলা যাবে না।' });
    }
    const existingTarget = await findUserByAnyIdentifier({ uid: targetUid });
    if (existingTarget && (existingTarget.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() || (existingTarget.role === 'admin' && !req.auth!.isSuperAdmin))) {
      return res.status(403).json({
        error: 'শুধুমাত্র সুপার অ্যাডমিন অন্য অ্যাডমিন অ্যাকাউন্ট মুছে ফেলতে পারেন।',
        code: 'forbidden_super_admin_required',
      });
    }
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('users').doc(targetUid).delete();
      } catch {}
    }
    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.uid === targetUid || u.id === targetUid);
    const removedName = idx !== -1 ? users[idx].name : (existingTarget?.name || targetUid);
    if (idx !== -1) {
      users.splice(idx, 1);
      saveStoredUsers(users);
    }
    invalidateUserLookupCaches();
    await recordAdminActivity({
      action: 'USER_DELETED',
      actorUid: req.auth!.uid,
      actorEmail: req.auth!.email,
      targetType: 'user',
      targetId: targetUid,
      targetName: removedName,
      detailsBn: `অ্যাডমিন কর্তৃক অ্যাকাউন্ট (${removedName}) মুছে ফেলা হয়েছে।`,
    });
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'users', action: 'deleted', uid: targetUid },
    });
    return res.json({
      success: true,
      message: 'অ্যাডমিন কর্তৃক অ্যাকাউন্ট সফলভাবে মুছে ফেলা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাকাউন্ট মুছতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 🎓 Teacher Applications, Teacher Accounts & 3-Role Permission Control APIs
// ============================================================================
async function listAllUsersMerged(): Promise<StoredUser[]> {
  const now = Date.now();
  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();

  const pickDefaultAvatarServer = (gender?: string, seed?: string): string => {
    const g = String(gender || '').trim().toLowerCase();
    const isFemale = g.includes('মহিলা') || g.includes('মেয়ে') || g.includes('female') || g.includes('girl');
    const isMale = !isFemale && (g.includes('পুরুষ') || g.includes('ছেলে') || g.includes('male') || g.includes('boy'));
    const boys = [1, 2, 3, 4, 5].map((i) => `/assets/avatars/boy-${i}.jpg`);
    const girls = [1, 2, 3, 4, 5].map((i) => `/assets/avatars/girl-${i}.jpg`);
    const pool = isFemale ? girls : isMale ? boys : [...boys, ...girls];
    const s = String(seed || 'hasiblearn').trim();
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    return pool[hash % pool.length];
  };

  const normalizeAdminAndRoll = (u: StoredUser): StoredUser => {
    const emailLower = (u.email || '').trim().toLowerCase();
    const isAdm = isAdminEmail(emailLower) || u.uid === ADMIN_UID || u.id === ADMIN_UID || u.role === 'admin';
    const existingRoll = extractRollNumberFromUserData(u);
    const rawPhoto = String(u.photoURL || u.avatarUrl || '').trim();
    const hasValidPhoto = Boolean(
      rawPhoto && (rawPhoto.startsWith('/') || /^https?:\/\//i.test(rawPhoto) || rawPhoto.startsWith('data:image/'))
    );
    const assignedPhoto = hasValidPhoto
      ? rawPhoto
      : pickDefaultAvatarServer(u.gender, u.uid || u.id || existingRoll || u.name || emailLower);
    return {
      ...u,
      photoURL: assignedPhoto,
      avatarUrl: assignedPhoto,
      rollNumber: existingRoll || (emailLower === SUPER_ADMIN_EMAIL.toLowerCase() || u.uid === ADMIN_UID ? 'HL-000001' : u.rollNumber || ''),
      role: isAdm ? 'admin' : (u.role || 'student'),
      isPremium: isAdm ? true : Boolean(u.isPremium),
    };
  };

  if (firestoreUsersSnapshotCache && (firestoreUsersSnapshotCache.expiresAt > now || !adminFs)) {
    return firestoreUsersSnapshotCache.docs
      .filter((u) => !(u as any).isDeleted)
      .map(normalizeAdminAndRoll);
  }

  if (adminFs) {
    try {
      const snap = await adminFs.collection('users').get();
      const fsDocs: StoredUser[] = [];
      snap.docs.forEach((doc) => {
        const d = doc.data() as StoredUser;
        const k = d.uid || d.id || doc.id;
        if (k) {
          const mergedDoc = normalizeAdminAndRoll({ ...d, id: d.id || k, uid: d.uid || k });
          fsDocs.push(mergedDoc);
          cacheUserLookup(mergedDoc);
        }
      });
      firestoreUsersSnapshotCache = { docs: fsDocs, expiresAt: now + MERGED_SNAPSHOT_CACHE_TTL_MS };
      return fsDocs.filter((u) => !(u as any).isDeleted);
    } catch (err: any) {
      handleFirestoreReadError('HasibLearn Users Sync', err);
      if (firestoreUsersSnapshotCache?.docs) {
        return firestoreUsersSnapshotCache.docs
          .filter((u) => !(u as any).isDeleted)
          .map(normalizeAdminAndRoll);
      }
    }
  }

  return getStoredUsers()
    .filter((u) => !(u as any).isDeleted)
    .map(normalizeAdminAndRoll);
}

async function listAllTeacherApplicationsMerged(): Promise<any[]> {
  const map = new Map<string, any>();
  for (const [k, v] of teacherApplicationsStore.entries()) map.set(k, v);
  const now = Date.now();
  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  if (firestoreTeacherAppsSnapshotCache && (firestoreTeacherAppsSnapshotCache.expiresAt > now || !adminFs)) {
    for (const d of firestoreTeacherAppsSnapshotCache.docs) {
      const k = d.id;
      if (k) map.set(k, { ...map.get(k), ...d, id: k });
    }
  } else if (adminFs) {
    try {
      const snap = await adminFs.collection('teacherApplications').get();
      const fsDocs: any[] = [];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        const k = d.id || doc.id;
        if (k) {
          const rec = { ...d, id: k };
          fsDocs.push(rec);
          map.set(k, { ...map.get(k), ...rec, id: k });
        }
      });
      firestoreTeacherAppsSnapshotCache = { docs: fsDocs, expiresAt: now + MERGED_SNAPSHOT_CACHE_TTL_MS };
    } catch (err: any) {
      handleFirestoreReadError('HasibLearn TeacherApps Sync', err);
      if (firestoreTeacherAppsSnapshotCache?.docs) {
        for (const d of firestoreTeacherAppsSnapshotCache.docs) {
          const k = d.id;
          if (k) map.set(k, { ...map.get(k), ...d, id: k });
        }
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.appliedAt || 0).getTime() - new Date(a.appliedAt || 0).getTime()
  );
}

async function listAllRoleExamsMerged(): Promise<any[]> {
  const map = new Map<string, any>();
  for (const [k, v] of roleManagedExamsStore.entries()) map.set(k, v);
  const now = Date.now();
  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  if (firestoreExamsSnapshotCache && (firestoreExamsSnapshotCache.expiresAt > now || !adminFs)) {
    for (const d of firestoreExamsSnapshotCache.docs) {
      const k = d.id;
      if (k) map.set(k, { ...map.get(k), ...d, id: k });
    }
  } else if (adminFs) {
    try {
      const snap = await adminFs.collection('exams').get();
      const fsDocs: any[] = [];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        const k = d.id || doc.id;
        if (k) {
          const rec = { ...d, id: k };
          fsDocs.push(rec);
          map.set(k, { ...map.get(k), ...rec, id: k });
        }
      });
      firestoreExamsSnapshotCache = { docs: fsDocs, expiresAt: now + MERGED_SNAPSHOT_CACHE_TTL_MS };
    } catch (err: any) {
      handleFirestoreReadError('HasibLearn Exams Sync', err);
      if (firestoreExamsSnapshotCache?.docs) {
        for (const d of firestoreExamsSnapshotCache.docs) {
          const k = d.id;
          if (k) map.set(k, { ...map.get(k), ...d, id: k });
        }
      }
    }
  }
  return Array.from(map.values()).filter((e) => !e.isDeleted);
}

app.post('/api/teacher-applications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const dbUser = await findUserByAnyIdentifier({ uid: auth.uid, email: auth.email });
    if (!dbUser) {
      return res.status(404).json({ error: 'ব্যবহারকারীর অ্যাকাউন্ট পাওয়া যায়নি।' });
    }
    if (dbUser.role === 'teacher' && dbUser.teacherStatus !== 'revoked') {
      return res.status(400).json({ error: 'আপনি ইতিমধ্যেই অনুমোদিত শিক্ষক হিসেবে নিবন্ধিত।' });
    }

    const existingApps = await listAllTeacherApplicationsMerged();
    const pendingApp = existingApps.find((a) => a.userId === auth.uid && a.status === 'pending');
    if (pendingApp) {
      return res.status(409).json({ error: 'আপনার একটি শিক্ষক আবেদন ইতিমধ্যে অনুমোদনের অপেক্ষায় রয়েছে।' });
    }

    const body = req.body || {};
    const applicantName = String(body.applicantName || body.name || dbUser.name || '').trim();
    const applicantPhone = String(body.applicantPhone || body.phone || dbUser.phone || '').trim();
    const applicantEmail = String(body.applicantEmail || body.email || dbUser.email || '').trim();
    const institutionBn = String(body.institutionBn || body.institution || '').trim();
    const titleBn = String(body.titleBn || '').trim();
    const subjectsBn = String(body.subjectsBn || body.subject || '').trim();
    const experienceYears = Math.max(0, Number(body.experienceYears) || 0);
    const reasonBn = String(body.reasonBn || '').trim();
    const bioBn = String(body.bioBn || body.bio || '').trim();
    const extraInfoBn = String(body.extraInfoBn || '').trim();

    if (!applicantName || !institutionBn || !subjectsBn || !reasonBn) {
      return res.status(400).json({
        error: 'অনুগ্রহ করে নাম, শিক্ষাপ্রতিষ্ঠান/যোগ্যতা, বিষয় এবং শিক্ষক হওয়ার কারণ সঠিকভাবে পূরণ করুন।',
      });
    }

    const nowIso = new Date().toISOString();
    const appDoc = {
      id: `tapp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: auth.uid,
      rollNumber: dbUser.rollNumber || auth.rollNumber || '',
      applicantName,
      applicantEmail,
      applicantPhone,
      applicantAvatarUrl: dbUser.avatarUrl || dbUser.photoURL || '',
      titleBn: titleBn || 'বিষয়ভিত্তিক শিক্ষক',
      institutionBn,
      subjectsBn,
      experienceYears,
      reasonBn,
      bioBn: bioBn || reasonBn,
      extraInfoBn,
      status: 'pending',
      appliedAt: nowIso,
    };

    teacherApplicationsStore.set(appDoc.id, appDoc);
    persistTeacherApplications();

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('teacherApplications').doc(appDoc.id).set(appDoc);
      } catch {}
    }

    await recordSystemEvent({
      category: 'teacher_app',
      severity: 'info',
      moduleName: 'Teacher Applications',
      messageBn: `নতুন শিক্ষক আবেদন জমা পড়েছে: ${applicantName} (${subjectsBn})`,
      userId: auth.uid,
    });

    return res.json({ success: true, application: appDoc });
  } catch (err: any) {
    return res.status(500).json({ error: 'শিক্ষক আবেদন জমা দিতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/teacher-applications/my', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const all = await listAllTeacherApplicationsMerged();
    const mine = all.filter((a) => a.userId === req.auth!.uid);
    return res.json({ success: true, applications: mine, latest: mine[0] || null });
  } catch {
    return res.status(500).json({ error: 'আবেদনের তথ্য লোড করা যায়নি।' });
  }
});

app.get('/api/admin/teacher-applications', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    const applications = await listAllTeacherApplicationsMerged();
    return res.json({ success: true, applications });
  } catch {
    return res.status(500).json({ error: 'শিক্ষক আবেদন তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/teacher-applications/:id/approve', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const appId = req.params.id;
    const { feedbackBn } = req.body || {};
    const allApps = await listAllTeacherApplicationsMerged();
    const targetApp = allApps.find((a) => a.id === appId);
    if (!targetApp) {
      return res.status(404).json({ error: 'শিক্ষক আবেদনটি খুঁজে পাওয়া যায়নি।' });
    }

    const nowIso = new Date().toISOString();
    const updatedApp = {
      ...targetApp,
      status: 'approved',
      reviewedAt: nowIso,
      reviewedBy: req.auth!.email || req.auth!.uid,
      adminFeedbackBn: feedbackBn || 'অভিনন্দন! আপনার শিক্ষক আবেদন অনুমোদন করা হয়েছে।',
    };

    teacherApplicationsStore.set(appId, updatedApp);
    persistTeacherApplications();
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('teacherApplications').doc(appId).set(updatedApp, { merge: true });
      } catch {}
    }

    const targetUser = await findUserByAnyIdentifier({ uid: targetApp.userId });
    if (targetUser) {
      await saveAdminUserUpdate(targetUser, {
        role: 'teacher',
        teacherStatus: 'active',
        teacherApprovedAt: nowIso,
        teacherApprovedBy: req.auth!.email || req.auth!.uid,
        teacherSubjects: targetApp.subjectsBn,
        teacherInstitution: targetApp.institutionBn,
        teacherTitleBn: targetApp.titleBn,
        experienceYears: Number(targetApp.experienceYears) || 0,
        bio: targetApp.bioBn || targetUser.bio || '',
      });
    }

    await recordAdminActivity({
      action: 'TEACHER_APPROVED',
      actorUid: req.auth!.uid,
      actorEmail: req.auth!.email,
      targetType: 'teacher_application',
      targetId: appId,
      targetName: targetApp.applicantName,
      detailsBn: `শিক্ষক আবেদন অনুমোদিত হয়েছে: ${targetApp.applicantName} (${targetApp.subjectsBn})`,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'teacher_applications', action: 'approved', id: appId, uid: targetApp.userId },
    });

    return res.json({ success: true, application: updatedApp });
  } catch {
    return res.status(500).json({ error: 'আবেদন অনুমোদন করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/teacher-applications/:id/reject', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const appId = req.params.id;
    const { feedbackBn } = req.body || {};
    const allApps = await listAllTeacherApplicationsMerged();
    const targetApp = allApps.find((a) => a.id === appId);
    if (!targetApp) {
      return res.status(404).json({ error: 'শিক্ষক আবেদনটি খুঁজে পাওয়া যায়নি।' });
    }

    const nowIso = new Date().toISOString();
    const updatedApp = {
      ...targetApp,
      status: 'rejected',
      reviewedAt: nowIso,
      reviewedBy: req.auth!.email || req.auth!.uid,
      adminFeedbackBn: feedbackBn || 'এই মুহূর্তে আপনার আবেদনটি অনুমোদন করা হয়নি। পরবর্তীতে পর্যাপ্ত তথ্যসহ পুনরায় আবেদন করতে পারবেন।',
    };

    teacherApplicationsStore.set(appId, updatedApp);
    persistTeacherApplications();
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('teacherApplications').doc(appId).set(updatedApp, { merge: true });
      } catch {}
    }

    await recordAdminActivity({
      action: 'TEACHER_REJECTED',
      actorUid: req.auth!.uid,
      actorEmail: req.auth!.email,
      targetType: 'teacher_application',
      targetId: appId,
      targetName: targetApp.applicantName,
      detailsBn: `শিক্ষক আবেদন প্রত্যাখ্যান করা হয়েছে: ${targetApp.applicantName}`,
      metadata: { reason: updatedApp.adminFeedbackBn },
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'teacher_applications', action: 'rejected', id: appId },
    });

    return res.json({ success: true, application: updatedApp });
  } catch {
    return res.status(500).json({ error: 'আবেদন প্রত্যাখ্যান করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/teachers/:uid/permission', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUid = req.params.uid;
    const { action } = req.body || {};
    if (!['suspend', 'activate', 'revoke', 'restore', 'enable_direct_publish', 'disable_direct_publish'].includes(action)) {
      return res.status(400).json({ error: 'অবৈধ শিক্ষক অনুমতি অ্যাকশন।' });
    }
    if (targetUid === ADMIN_UID) {
      return res.status(403).json({ error: 'সুপার অ্যাডমিনের অনুমতি পরিবর্তন করা যাবে না।', code: 'forbidden_target_super_admin' });
    }
    const user = await findUserByAnyIdentifier({ uid: targetUid });
    if (!user) {
      return res.status(404).json({ error: 'শিক্ষক অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' });
    }
    if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({ error: 'সুপার অ্যাডমিনের অনুমতি পরিবর্তন করা যাবে না।', code: 'forbidden_target_super_admin' });
    }

    const nowIso = new Date().toISOString();
    const updates: Record<string, any> = {};
    let detailsBn = '';

    if (action === 'suspend') {
      updates.teacherStatus = 'suspended';
      updates.teacherSuspendedAt = nowIso;
      detailsBn = `শিক্ষক অ্যাকাউন্ট স্থগিত করা হয়েছে: ${user.name}`;
    } else if (action === 'activate' || action === 'restore') {
      updates.role = 'teacher';
      updates.teacherStatus = 'active';
      updates.status = 'active';
      detailsBn = `শিক্ষক অ্যাকাউন্ট ও অনুমতি সক্রিয় করা হয়েছে: ${user.name}`;
    } else if (action === 'revoke') {
      updates.role = 'student';
      updates.teacherStatus = 'revoked';
      updates.canDirectPublish = false;
      updates.teacherRevokedAt = nowIso;
      updates.teacherRevokedBy = req.auth!.email || req.auth!.uid;
      detailsBn = `শিক্ষক অনুমতি বাতিল করে শিক্ষার্থী মোডে ফেরানো হয়েছে: ${user.name}`;
    } else if (action === 'enable_direct_publish') {
      updates.canDirectPublish = true;
      detailsBn = `শিক্ষককে ডাইরেক্ট পাবলিশ অনুমতি দেওয়া হয়েছে: ${user.name}`;
    } else if (action === 'disable_direct_publish') {
      updates.canDirectPublish = false;
      detailsBn = `শিক্ষকের ডাইরেক্ট পাবলিশ অনুমতি বন্ধ করা হয়েছে: ${user.name}`;
    }

    const saved = await saveAdminUserUpdate(user, updates);
    await recordAdminActivity({
      action: `TEACHER_${action.toUpperCase()}`,
      actorUid: req.auth!.uid,
      actorEmail: req.auth!.email,
      targetType: 'teacher',
      targetId: targetUid,
      targetName: saved.name,
      detailsBn,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'teachers', action, uid: targetUid },
    });

    return res.json({ success: true, user: sanitizeUserForResponse(saved), message: detailsBn });
  } catch {
    return res.status(500).json({ error: 'শিক্ষক অনুমতি পরিবর্তন করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📝 Role-Enforced Exam CRUD, Ownership & Admin Approval APIs
// ============================================================================
app.get('/api/exams/published', async (_req, res) => {
  try {
    await ensureFirebaseHydrated();
    const all = await listAllRoleExamsMerged();
    const visible = all.filter(
      (e) =>
        e.status === 'published' &&
        (e.approvalStatus === 'approved' || e.creatorRole === 'admin' || !e.approvalStatus)
    );
    return res.json({ success: true, exams: visible });
  } catch {
    return res.status(500).json({ error: 'প্রকাশিত পরীক্ষা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/teacher/exams', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const all = await listAllRoleExamsMerged();
    const exams = req.auth!.isAdmin
      ? all
      : all.filter((e) => e.createdBy === req.auth!.uid);
    return res.json({ success: true, exams });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষার তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/teacher/exams', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const dbUser = await findUserByAnyIdentifier({ uid: auth.uid, email: auth.email });
    const examPayload = req.body || {};
    if (!examPayload.titleBn || !String(examPayload.titleBn).trim()) {
      return res.status(400).json({ error: 'পরীক্ষার বাংলা শিরোনাম আবশ্যক।' });
    }

    const canDirectPublish = auth.isAdmin || Boolean(dbUser?.canDirectPublish);
    const requestedPublish = examPayload.status === 'published';

    if (requestedPublish && !canDirectPublish) {
      // Teachers without direct-publish privilege save as pending_approval draft
    }

    const sanitizedCreatePayload = { ...examPayload };
    if (!auth.isAdmin) {
      delete sanitizedCreatePayload.approvalStatus;
      delete sanitizedCreatePayload.approvedBy;
      delete sanitizedCreatePayload.approvedAt;
      delete sanitizedCreatePayload.adminReviewNote;
      delete sanitizedCreatePayload.directPublishAllowed;
      delete sanitizedCreatePayload.isDeleted;
      delete sanitizedCreatePayload.deletedAt;
      delete sanitizedCreatePayload.deletedBy;
      delete sanitizedCreatePayload.createdBy;
      delete sanitizedCreatePayload.creatorRole;
      delete sanitizedCreatePayload.creatorName;
    }

    const nowIso = new Date().toISOString();
    const newExam = {
      ...sanitizedCreatePayload,
      id: examPayload.id || `exam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdBy: auth.uid,
      creatorName: dbUser?.name || auth.email || 'শিক্ষক',
      creatorRole: auth.isAdmin ? 'admin' : 'teacher',
      approvalStatus: canDirectPublish ? 'approved' : 'pending_approval',
      status: canDirectPublish ? (examPayload.status || 'published') : 'draft',
      directPublishAllowed: canDirectPublish,
      createdAt: examPayload.createdAt || nowIso,
      updatedAt: nowIso,
      isDeleted: false,
    };

    roleManagedExamsStore.set(newExam.id, newExam);
    persistRoleManagedExams();

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exams').doc(newExam.id).set(newExam);
      } catch {}
    }

    await recordAdminActivity({
      action: auth.isAdmin ? 'ADMIN_EXAM_CREATED' : 'TEACHER_EXAM_SUBMITTED',
      actorUid: auth.uid,
      actorEmail: auth.email,
      actorName: newExam.creatorName,
      targetType: 'exam',
      targetId: newExam.id,
      targetName: newExam.titleBn,
      detailsBn: auth.isAdmin
        ? `অ্যাডমিন নতুন পরীক্ষা তৈরি করেছেন: ${newExam.titleBn}`
        : `শিক্ষক (${newExam.creatorName}) নতুন পরীক্ষা অনুমোদনের জন্য জমা দিয়েছেন: ${newExam.titleBn}`,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'exams', action: 'created', examId: newExam.id },
    });

    return res.json({ success: true, exam: newExam });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষা তৈরি করতে সমস্যা হয়েছে।' });
  }
});

app.put('/api/teacher/exams/:id', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const examId = req.params.id;
    const all = await listAllRoleExamsMerged();
    const existing = all.find((e) => e.id === examId);
    if (!existing) {
      return res.status(404).json({ error: 'পরীক্ষাটি খুঁজে পাওয়া যায়নি।' });
    }
    if (!auth.isAdmin && existing.createdBy !== auth.uid) {
      return res.status(403).json({ error: 'অননুমোদিত: অন্য শিক্ষক বা অ্যাডমিনের পরীক্ষা সম্পাদনা করা যাবে না।', code: 'forbidden_exam_ownership' });
    }

    const dbUser = await findUserByAnyIdentifier({ uid: auth.uid, email: auth.email });
    const canPublish = auth.isAdmin || existing.approvalStatus === 'approved' || (existing.approvalStatus !== 'rejected' && Boolean(dbUser?.canDirectPublish));
    const body = req.body || {};

    if (!auth.isAdmin && body.status === 'published' && !canPublish) {
      return res.status(403).json({
        error: 'অ্যাডমিন অনুমোদন ছাড়া পরীক্ষা সরাসরি প্রকাশ করা যাবে না।',
        code: 'forbidden_exam_requires_approval',
      });
    }

    const safeBody = { ...body };
    if (!auth.isAdmin) {
      delete safeBody.id;
      delete safeBody.createdBy;
      delete safeBody.creatorRole;
      delete safeBody.creatorName;
      delete safeBody.createdAt;
      delete safeBody.approvalStatus;
      delete safeBody.approvedBy;
      delete safeBody.approvedAt;
      delete safeBody.adminReviewNote;
      delete safeBody.directPublishAllowed;
      delete safeBody.isDeleted;
      delete safeBody.deletedAt;
      delete safeBody.deletedBy;
    }

    const updatedExam = {
      ...existing,
      ...safeBody,
      id: existing.id,
      createdBy: existing.createdBy,
      creatorRole: existing.creatorRole,
      creatorName: existing.creatorName,
      directPublishAllowed: auth.isAdmin ? (body.directPublishAllowed ?? existing.directPublishAllowed) : existing.directPublishAllowed,
      approvalStatus: auth.isAdmin ? (body.approvalStatus || existing.approvalStatus || 'approved') : existing.approvalStatus,
      status: !auth.isAdmin && !canPublish ? 'draft' : (body.status || existing.status),
      updatedAt: new Date().toISOString(),
    };

    roleManagedExamsStore.set(examId, updatedExam);
    persistRoleManagedExams();
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exams').doc(examId).set(updatedExam, { merge: true });
      } catch {}
    }

    await recordAdminActivity({
      action: 'EXAM_UPDATED',
      actorUid: auth.uid,
      actorEmail: auth.email,
      targetType: 'exam',
      targetId: examId,
      targetName: updatedExam.titleBn,
      detailsBn: `পরীক্ষা আপডেট করা হয়েছে: ${updatedExam.titleBn}`,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'exams', action: 'updated', examId },
    });

    return res.json({ success: true, exam: updatedExam });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষা আপডেট করতে সমস্যা হয়েছে।' });
  }
});

app.delete('/api/teacher/exams/:id', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const examId = req.params.id;
    const all = await listAllRoleExamsMerged();
    const existing = all.find((e) => e.id === examId);
    if (!existing) {
      return res.status(404).json({ error: 'পরীক্ষাটি খুঁজে পাওয়া যায়নি।' });
    }
    if (!auth.isAdmin && existing.createdBy !== auth.uid) {
      return res.status(403).json({ error: 'অননুমোদিত: অন্য শিক্ষক বা অ্যাডমিনের পরীক্ষা মুছে ফেলা যাবে না।', code: 'forbidden_exam_ownership' });
    }

    const softDeleted = { ...existing, isDeleted: true, status: 'archived', deletedAt: new Date().toISOString(), deletedBy: auth.uid };
    roleManagedExamsStore.set(examId, softDeleted);
    persistRoleManagedExams();
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exams').doc(examId).set(softDeleted, { merge: true });
      } catch {}
    }

    await recordAdminActivity({
      action: 'EXAM_DELETED',
      actorUid: auth.uid,
      actorEmail: auth.email,
      targetType: 'exam',
      targetId: examId,
      targetName: existing.titleBn,
      detailsBn: `পরীক্ষা মুছে ফেলা হয়েছে: ${existing.titleBn}`,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'exams', action: 'deleted', examId },
    });

    return res.json({ success: true, message: 'পরীক্ষাটি মুছে ফেলা হয়েছে।' });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষা মুছতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/teacher/exams/:id/results', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const examId = req.params.id;
    const allExams = await listAllRoleExamsMerged();
    const exam = allExams.find((e) => e.id === examId);
    if (!exam && !auth.isAdmin) {
      return res.status(404).json({ error: 'পরীক্ষাটি খুঁজে পাওয়া যায়নি।' });
    }
    if (exam && !auth.isAdmin && exam.createdBy !== auth.uid) {
      return res.status(403).json({ error: 'অন্য শিক্ষকের পরীক্ষার ফলাফল দেখার অনুমতি নেই।', code: 'forbidden_exam_ownership' });
    }

    const map = new Map<string, any>();
    for (const sub of examSubmissionsStore.values()) {
      if (sub.examId === examId) map.set(sub.id, sub);
    }
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('exam_submissions').where('examId', '==', examId).get();
        snap.docs.forEach((d) => {
          const val = d.data();
          map.set(val.id || d.id, val);
        });
      } catch {}
    }
    const results = Array.from(map.values()).sort((a, b) => (b.score || 0) - (a.score || 0));
    return res.json({ success: true, results, totalParticipants: results.length });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষার ফলাফল লোড করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/admin/exams', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const exams = await listAllRoleExamsMerged();
    return res.json({ success: true, exams });
  } catch {
    return res.status(500).json({ error: 'সকল পরীক্ষার তালিকা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/exams/:id/review', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const examId = req.params.id;
    const { action, adminReviewNote, directPublishAllowed } = req.body || {};
    const all = await listAllRoleExamsMerged();
    const existing = all.find((e) => e.id === examId);
    if (!existing) {
      return res.status(404).json({ error: 'পরীক্ষাটি খুঁজে পাওয়া যায়নি।' });
    }

    const nowIso = new Date().toISOString();
    const updates: Record<string, any> = { updatedAt: nowIso };
    let detailsBn = '';

    if (action === 'approve') {
      updates.approvalStatus = 'approved';
      updates.status = 'published';
      updates.approvedBy = req.auth!.email || req.auth!.uid;
      updates.approvedAt = nowIso;
      if (adminReviewNote !== undefined) updates.adminReviewNote = adminReviewNote;
      detailsBn = `পরীক্ষা অনুমোদন ও প্রকাশ করা হয়েছে: ${existing.titleBn}`;
    } else if (action === 'reject') {
      updates.approvalStatus = 'rejected';
      updates.status = 'draft';
      updates.adminReviewNote = adminReviewNote || 'অ্যাডমিন কর্তৃক প্রত্যাখ্যাত হয়েছে।';
      detailsBn = `পরীক্ষা প্রত্যাখ্যান করা হয়েছে: ${existing.titleBn}`;
    } else if (action === 'publish') {
      updates.approvalStatus = 'approved';
      updates.status = 'published';
      detailsBn = `পরীক্ষা প্রকাশিত করা হয়েছে: ${existing.titleBn}`;
    } else if (action === 'unpublish') {
      updates.status = 'draft';
      detailsBn = `পরীক্ষা অপ্রকাশিত (ড্রাফট) করা হয়েছে: ${existing.titleBn}`;
    } else if (action === 'toggle_direct_publish') {
      updates.directPublishAllowed = directPublishAllowed !== undefined ? Boolean(directPublishAllowed) : !existing.directPublishAllowed;
      detailsBn = `পরীক্ষায় ডাইরেক্ট পাবলিশ অনুমতি ${updates.directPublishAllowed ? 'চালু' : 'বন্ধ'} করা হয়েছে: ${existing.titleBn}`;
    } else {
      return res.status(400).json({ error: 'অবৈধ রিভিউ অ্যাকশন।' });
    }

    const updated = { ...existing, ...updates };
    roleManagedExamsStore.set(examId, updated);
    persistRoleManagedExams();
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        await adminFs.collection('exams').doc(examId).set(updated, { merge: true });
      } catch {}
    }

    await recordAdminActivity({
      action: `EXAM_${String(action).toUpperCase()}`,
      actorUid: req.auth!.uid,
      actorEmail: req.auth!.email,
      targetType: 'exam',
      targetId: examId,
      targetName: existing.titleBn,
      detailsBn,
    });

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'exams', action, examId },
    });

    return res.json({ success: true, exam: updated, message: detailsBn });
  } catch {
    return res.status(500).json({ error: 'পরীক্ষা রিভিউ করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/admin/activity-logs', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    const mergedMap = new Map<string, any>();
    for (const log of adminActivityLogsStore) {
      if (log?.id) mergedMap.set(log.id, log);
    }
    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const snap = await adminFs.collection('adminLogs').orderBy('timestamp', 'desc').limit(200).get();
        snap.docs.forEach((doc) => {
          const d = doc.data();
          const k = d.id || doc.id;
          if (!mergedMap.has(k)) mergedMap.set(k, { id: k, ...d });
        });
      } catch {}
    }
    const logs = Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 200);
    return res.json({ success: true, logs });
  } catch {
    return res.status(500).json({ error: 'অ্যাক্টিভিটি লগ লোড করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/admin/system-monitoring', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    const adminFs = getAdminFirestore();
    let firestoreConnected = false;
    if (adminFs) {
      try {
        await adminFs.collection('appSettings').limit(1).get();
        firestoreConnected = true;
      } catch {
        firestoreConnected = false;
      }
    }
    const events = systemEventsStore.slice(0, 200);
    const byCategory = {
      api: events.filter((e) => e.category === 'api').length,
      auth: events.filter((e) => e.category === 'auth').length,
      exam: events.filter((e) => e.category === 'exam').length,
      teacher_app: events.filter((e) => e.category === 'teacher_app').length,
      client: events.filter((e) => e.category === 'client').length,
      system: events.filter((e) => e.category === 'system' || e.category === 'database').length,
    };
    return res.json({
      success: true,
      health: {
        backendServer: 'healthy',
        localStoreWritable: true,
        firestoreConfigured: Boolean(adminFs),
        firestoreConnected,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      summary: {
        totalEvents: events.length,
        criticalCount: events.filter((e) => e.severity === 'critical').length,
        errorCount: events.filter((e) => e.severity === 'error').length,
        warningCount: events.filter((e) => e.severity === 'warning').length,
        byCategory,
      },
      events,
    });
  } catch {
    return res.status(500).json({ error: 'সিস্টেম মনিটরিং তথ্য লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/system/client-error', apiRateLimiter(30, 60 * 1000), async (req, res) => {
  try {
    const { moduleName, messageBn, detail, category } = req.body || {};
    if (!messageBn) return res.status(400).json({ error: 'Error message missing' });
    await recordSystemEvent({
      category: category === 'auth' || category === 'exam' ? category : 'client',
      severity: 'error',
      moduleName: String(moduleName || 'Frontend UI').slice(0, 60),
      messageBn: String(messageBn).slice(0, 240),
      detail: detail ? String(detail).slice(0, 400) : undefined,
    });
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ success: false });
  }
});

// ============================================================================
// 💼 Job Solution CMS & Content Architecture Backend Routes
// ============================================================================
app.get('/api/admin/job-solution/status', requireAdmin, async (req: AuthenticatedRequest, res) => {
  return res.json({
    success: true,
    message: 'Job Solution Content Management System is active.',
    architectureReady: true,
    totalQuestions: 0, // Enforcing zero fake questions
    allowedRoles: ['admin'],
  });
});

app.post('/api/admin/job-solution/category', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { nameBn, nameEn, parentId, status, accessLevel } = req.body || {};
    if (!nameBn) {
      return res.status(400).json({ error: 'ক্যাটাগরির বাংলা নাম প্রদান করুন।' });
    }
    return res.json({
      success: true,
      message: 'ক্যাটাগরি সফলভাবে তৈরি হয়েছে।',
      category: {
        id: `cat_${Date.now()}`,
        nameBn,
        nameEn: nameEn || '',
        parentId: parentId || 'cat_teacher_recruitment',
        status: status || 'published',
        accessLevel: accessLevel || 'free',
        totalQuestions: 0,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্যাটাগরি তৈরি করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/admin/job-solution/paper', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { titleBn, categoryId, fullMarks, durationMinutes } = req.body || {};
    if (!titleBn) {
      return res.status(400).json({ error: 'প্রশ্নপত্রের শিরোনাম প্রদান করুন।' });
    }
    return res.json({
      success: true,
      message: 'প্রশ্নপত্রের খালি কনটেইনার সফলভাবে প্রস্তুত হয়েছে (০ টি প্রশ্ন)।',
      paper: {
        id: `paper_${Date.now()}`,
        titleBn,
        categoryId: categoryId || 'cat_secondary_asst_teacher',
        totalQuestions: 0, // Authentically zero
        fullMarks: fullMarks || 100,
        durationMinutes: durationMinutes || 60,
        status: 'draft',
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'প্রশ্নপত্র কনটেইনার তৈরি করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/job-solution/published-status', async (req, res) => {
  return res.json({
    success: true,
    targetFlow: 'জব সমাধান › শিক্ষক নিয়োগ › বিগত পরীক্ষা › মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক',
    totalQuestions: 0,
    status: 'structure_ready',
  });
});

// ============================================================================
// 🌐 GLOBAL CMS & UNIVERSAL ADMIN EDIT MODE ENGINE
// ============================================================================
const CMS_PAGES_FILE = path.join(DATA_DIR, 'cms_page_configs.json');
const CMS_FORMATS_FILE = path.join(DATA_DIR, 'cms_dynamic_formats.json');

const cmsPageConfigsStore = new Map<string, any>();
const cmsDynamicFormatsStore = new Map<string, any>();
const cmsAuditLogsStore: any[] = [];
const cmsVersionHistoryStore = new Map<string, any[]>();
let hasLoadedFormatsFromDb = false;

// Load persisted configs on server startup
try {
  if (fs.existsSync(CMS_PAGES_FILE)) {
    const raw = fs.readFileSync(CMS_PAGES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    Object.entries(parsed).forEach(([k, v]) => cmsPageConfigsStore.set(k, v));
  }
} catch (e) {
  console.warn('[HasibLearn CMS] Warning loading cms_page_configs.json:', e);
}

try {
  if (fs.existsSync(CMS_FORMATS_FILE)) {
    const raw = fs.readFileSync(CMS_FORMATS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      parsed.forEach((f) => cmsDynamicFormatsStore.set(f.id, f));
      hasLoadedFormatsFromDb = true;
    }
  }
} catch (e) {
  console.warn('[HasibLearn CMS] Warning loading cms_dynamic_formats.json:', e);
}

function getRealCmsPageConfig(pageKey: string) {
  const existing = cmsPageConfigsStore.get(pageKey);
  if (!existing || existing.__empty) return undefined;
  return existing;
}

function persistCmsPagesToDisk() {
  try {
    const obj: Record<string, any> = {};
    for (const [k, v] of cmsPageConfigsStore.entries()) {
      if (v && !v.__empty) {
        obj[k] = v;
      }
    }
    atomicWriteFileSync(CMS_PAGES_FILE, JSON.stringify(obj, null, 2));
  } catch (err: any) {
    console.warn('[HasibLearn CMS] Warning saving CMS pages to disk:', err?.message);
  }
}

function persistCmsFormatsToDisk() {
  try {
    const arr = Array.from(cmsDynamicFormatsStore.values());
    atomicWriteFileSync(CMS_FORMATS_FILE, JSON.stringify(arr, null, 2));
  } catch (err: any) {
    console.warn('[HasibLearn CMS] Warning saving CMS formats to disk:', err?.message);
  }
}

const FORBIDDEN_CMS_FIELDS = [
  'role',
  'uid',
  'permissions',
  'rollNumber',
  'permanentRoll',
  'password',
  'hashedPassword',
  'salt',
  'token',
  'verificationToken',
  'paymentStatus',
  'serverSecrets',
];

async function recordCmsAuditLog(entry: {
  adminUid: string;
  adminEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  pageContext: string;
  details?: string;
  before?: any;
  after?: any;
}) {
  const fullLog = {
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  cmsAuditLogsStore.unshift(fullLog);
  if (cmsAuditLogsStore.length > 500) {
    cmsAuditLogsStore.pop();
  }

  await firebasePersistence.writeDoc('cms_audit_logs', fullLog.id, fullLog, true);
}

// 1. Public/Client Read for Page Configurations
app.get('/api/cms/pages/:pageKey', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const pageKey = req.params.pageKey;
    if (!pageKey) {
      return res.status(400).json({ error: 'পেজ কী প্রদান করা হয়নি।' });
    }

    let config = cmsPageConfigsStore.get(pageKey);
    if (config) {
      return res.json({
        success: true,
        config: config.__empty ? null : config,
      });
    }

    const adminFs = getAdminFirestore();
    if (adminFs) {
      try {
        const fetchPromise = adminFs.collection('cms_page_configs').doc(pageKey).get();
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 800));
        const docSnap: any = await Promise.race([fetchPromise, timeoutPromise]);
        if (docSnap && docSnap.exists) {
          config = docSnap.data();
          cmsPageConfigsStore.set(pageKey, config);
          persistCmsPagesToDisk();
          return res.json({
            success: true,
            config,
          });
        }
      } catch {}
    }

    // Cache negative lookup so subsequent loads are immediate 0ms
    cmsPageConfigsStore.set(pageKey, { __empty: true, timestamp: Date.now() });

    return res.json({
      success: true,
      config: null,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'পেজ কনফিগারেশন লোড করতে ব্যর্থ হয়েছে।' });
  }
});

// 2. Public Read for Dynamic Formats
app.get('/api/cms/formats', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    if (!hasLoadedFormatsFromDb) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const fetchPromise = adminFs.collection('cms_dynamic_formats').get();
          const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 800));
          const snap: any = await Promise.race([fetchPromise, timeoutPromise]);
          if (snap && snap.docs) {
            const formats = snap.docs.map((d: any) => d.data());
            formats.forEach((f: any) => cmsDynamicFormatsStore.set(f.id, f));
            persistCmsFormatsToDisk();
          }
        } catch {}
      }
      hasLoadedFormatsFromDb = true;
    }

    const formats = Array.from(cmsDynamicFormatsStore.values());
    return res.json({
      success: true,
      formats: formats.filter((f) => f && f.visibility !== false),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ডায়নামিক ফরম্যাট তালিকা লোড করতে ব্যর্থ হয়েছে।' });
  }
});

// 3. Admin: Create or Update CMS Element (Strictly Authorized)
app.post('/api/admin/cms/elements', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { element, context } = req.body || {};
    if (!element || !element.titleBn || !context?.pageKey) {
      return res.status(400).json({ error: 'প্রয়োজনীয় উপাত্ত (শিরোনাম এবং পেজ কী) পাওয়া যায়নি।' });
    }

    // Security Check: Disallow privilege escalation / protected field modification
    for (const forbidden of FORBIDDEN_CMS_FIELDS) {
      if (element[forbidden] !== undefined || (element.metadata && element.metadata[forbidden] !== undefined)) {
        return res.status(403).json({
          error: `নিরাপত্তা সতর্কবার্তা: সংরক্ষিত ফিল্ড '${forbidden}' পরিবর্তন করা নিষিদ্ধ।`,
          code: 'forbidden_protected_field',
        });
      }
    }

    const pageKey = context.pageKey;
    let pageConfig = getRealCmsPageConfig(pageKey) || {
      pageKey,
      pageTitleBn: context.pageTitleBn || 'পেজ',
      pageType: context.pageType || 'generic',
      elements: [],
      overrides: {},
      dynamicFormats: [],
      updatedAt: new Date().toISOString(),
    };

    const existingIdx = pageConfig.elements.findIndex(
      (e: any) => e.id === element.id || e.elementKey === element.elementKey
    );

    const beforeState = existingIdx >= 0 ? { ...pageConfig.elements[existingIdx] } : null;
    const sanitizedElement = {
      id: element.id || `elem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      pageKey,
      elementKey: element.elementKey || `elem_${Date.now()}`,
      type: element.type || 'structure',
      titleBn: String(element.titleBn).trim(),
      titleEn: element.titleEn ? String(element.titleEn).trim() : undefined,
      subtitleBn: element.subtitleBn ? String(element.subtitleBn).trim() : undefined,
      descriptionBn: element.descriptionBn ? String(element.descriptionBn).trim() : undefined,
      icon: element.icon || 'BookOpen',
      badgeText: element.badgeText ? String(element.badgeText).trim() : undefined,
      badgeVariant: element.badgeVariant || 'primary',
      actionScreen: element.actionScreen,
      actionUrl: element.actionUrl,
      visibility: element.visibility !== false,
      order: Number(element.order) || 1,
      metadata: element.metadata || {},
      status: element.status || 'published',
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth!.email || req.auth!.uid,
    };

    if (existingIdx >= 0) {
      pageConfig.elements[existingIdx] = sanitizedElement;
    } else {
      pageConfig.elements.push(sanitizedElement);
    }
    pageConfig.updatedAt = new Date().toISOString();
    pageConfig.updatedBy = req.auth!.email || req.auth!.uid;

    cmsPageConfigsStore.set(pageKey, pageConfig);
    persistCmsPagesToDisk();

    // Save snapshot to version history
    const historyList = cmsVersionHistoryStore.get(pageKey) || [];
    const historyEntry = {
      id: `hist_${Date.now()}`,
      pageKey,
      versionNumber: historyList.length + 1,
      summary: `আপডেট: ${sanitizedElement.titleBn}`,
      snapshot: JSON.parse(JSON.stringify(pageConfig)),
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      createdAt: new Date().toISOString(),
    };
    historyList.unshift(historyEntry);
    if (historyList.length > 50) historyList.pop();
    cmsVersionHistoryStore.set(pageKey, historyList);

    // Record audit log
    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: beforeState ? 'UPDATE' : 'CREATE',
      entityType: sanitizedElement.type,
      entityId: sanitizedElement.id,
      pageContext: pageKey,
      details: `${sanitizedElement.titleBn} (${sanitizedElement.type})`,
      before: beforeState,
      after: sanitizedElement,
    });

    // Persist to Firestore safely (stripping undefined fields)
    await Promise.all([
      firebasePersistence.writeDoc('cms_page_configs', pageKey, pageConfig, true),
      firebasePersistence.writeDoc('cms_elements', sanitizedElement.id, sanitizedElement, true),
      firebasePersistence.writeDoc('cms_version_history', historyEntry.id, historyEntry, true),
    ]);

    // Trigger instant over-the-air update broadcast to all connected apps
    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, element: sanitizedElement },
    });

    return res.json({
      success: true,
      message: 'উপাদান সফলভাবে সংরক্ষিত হয়েছে।',
      element: sanitizedElement,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'উপাদান সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// 4. Admin: Delete CMS Element with Impact Audit
app.delete('/api/admin/cms/elements/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const elementId = req.params.id;
    const { pageKey, reason } = req.body || {};

    if (!elementId || !pageKey) {
      return res.status(400).json({ error: 'এলিমেন্ট আইডি ও পেজ কী প্রদান করা আবশ্যক।' });
    }

    let pageConfig = getRealCmsPageConfig(pageKey);
    let deletedItem: any = null;
    if (!pageConfig) {
      pageConfig = {
        pageKey,
        pageTitleBn: 'পেজ',
        pageType: 'generic',
        elements: [],
        overrides: {},
        dynamicFormats: [],
        deletedElementIds: [],
        updatedAt: new Date().toISOString(),
      };
    }

    const idx = pageConfig.elements.findIndex((e: any) => e.id === elementId || e.elementKey === elementId);
    if (idx >= 0) {
      deletedItem = pageConfig.elements[idx];
      pageConfig.elements.splice(idx, 1);
    }
    pageConfig.deletedElementIds = pageConfig.deletedElementIds || [];
    if (!pageConfig.deletedElementIds.includes(elementId)) {
      pageConfig.deletedElementIds.push(elementId);
    }
    pageConfig.updatedAt = new Date().toISOString();
    pageConfig.updatedBy = req.auth!.email || req.auth!.uid;
    cmsPageConfigsStore.set(pageKey, pageConfig);
    persistCmsPagesToDisk();

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'DELETE',
      entityType: deletedItem?.type || 'element',
      entityId: elementId,
      pageContext: pageKey,
      details: reason ? `মুছে ফেলা হয়েছে (কারণ: ${reason})` : 'মুছে ফেলা হয়েছে',
      before: deletedItem,
      after: null,
    });

    await Promise.all([
      firebasePersistence.deleteDoc('cms_elements', elementId),
      pageConfig ? firebasePersistence.writeDoc('cms_page_configs', pageKey, pageConfig, true) : Promise.resolve(),
    ]);

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, deletedId: elementId },
    });

    return res.json({
      success: true,
      message: 'উপাদান সফলভাবে মুছে ফেলা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'উপাদান মুছতে ব্যর্থ হয়েছে।' });
  }
});

// 4b. Admin: Restore CMS Element to System Default
app.post('/api/admin/cms/elements/:id/restore', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const elementId = req.params.id;
    const { pageKey } = req.body || {};

    if (!elementId || !pageKey) {
      return res.status(400).json({ error: 'এলিমেন্ট আইডি ও পেজ কী প্রদান করা আবশ্যক।' });
    }

    const pageConfig = getRealCmsPageConfig(pageKey);
    if (pageConfig) {
      pageConfig.deletedElementIds = (pageConfig.deletedElementIds || []).filter((id: string) => id !== elementId);
      pageConfig.updatedAt = new Date().toISOString();
      pageConfig.updatedBy = req.auth!.email || req.auth!.uid;
      cmsPageConfigsStore.set(pageKey, pageConfig);
      persistCmsPagesToDisk();

      await firebasePersistence.writeDoc('cms_page_configs', pageKey, pageConfig, true);
    }

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'RESTORE',
      entityType: 'element',
      entityId: elementId,
      pageContext: pageKey,
      details: 'উপাদান ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে',
    });

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, restoredId: elementId },
    });

    return res.json({
      success: true,
      message: 'উপাদান সফলভাবে ফিরিয়ে আনা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'উপাদান রিস্টোর করতে ব্যর্থ হয়েছে।' });
  }
});

// 5. Admin: Reorder Elements
app.post('/api/admin/cms/reorder', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { pageKey, orderedIds, elements: incomingElements, context } = req.body || {};
    if (!pageKey || !Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'পেজ কী ও ক্রমানুসারী আইডি তালিকা প্রয়োজন।' });
    }

    const pageConfig = getRealCmsPageConfig(pageKey) || {
      pageKey,
      pageTitleBn: context?.pageTitleBn || pageKey,
      pageType: context?.pageType || 'home',
      elements: [],
      overrides: {},
      updatedAt: new Date().toISOString(),
    };
    const existingElements = Array.isArray(pageConfig.elements) ? pageConfig.elements : [];
    const map = new Map<string, any>(existingElements.map((e: any) => [String(e.id), e]));

    if (Array.isArray(incomingElements)) {
      incomingElements.forEach((inc: any) => {
        if (!inc || !inc.id) return;
        const id = String(inc.id);
        const prev = map.get(id) || {};
        map.set(id, {
          ...prev,
          ...inc,
          id,
          pageKey,
          updatedAt: new Date().toISOString(),
        });
      });
    }

    const reordered: any[] = [];
    orderedIds.forEach((id: string, idx: number) => {
      const item = map.get(String(id));
      if (item) {
        item.order = idx + 1;
        item.updatedAt = new Date().toISOString();
        reordered.push(item);
        map.delete(String(id));
      }
    });
    map.forEach((item) => {
      item.order = reordered.length + 1;
      reordered.push(item);
    });
    pageConfig.elements = reordered;
    pageConfig.updatedAt = new Date().toISOString();
    cmsPageConfigsStore.set(pageKey, pageConfig);
    persistCmsPagesToDisk();
    await firebasePersistence.writeDoc('cms_page_configs', pageKey, pageConfig, true);

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'REORDER',
      entityType: 'elements_order',
      entityId: pageKey,
      pageContext: pageKey,
      details: `${orderedIds.length} টি উপাদানের অবস্থান পুনর্বিন্যাস করা হয়েছে`,
    });

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, action: 'reorder', orderedIds },
    });

    return res.json({
      success: true,
      message: 'উপাদানগুলোর নতুন ক্রম সংরক্ষিত হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্রম বিন্যাস করতে ব্যর্থ হয়েছে।' });
  }
});

// 6. Admin: Page-Level Overrides (Title, Subtitle, Banner)
app.post('/api/admin/cms/page-overrides', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { pageKey, key, value, context } = req.body || {};
    if (!pageKey || !key) {
      return res.status(400).json({ error: 'প্রয়োজনীয় ফিল্ড পাওয়া যায়নি।' });
    }

    // Disallow forbidden keys
    if (FORBIDDEN_CMS_FIELDS.includes(key)) {
      return res.status(403).json({ error: 'সংরক্ষিত ফিল্ড ওভাররাইড করা নিষিদ্ধ।' });
    }

    let pageConfig = getRealCmsPageConfig(pageKey) || {
      pageKey,
      pageTitleBn: context?.pageTitleBn || 'পেজ',
      pageType: context?.pageType || 'generic',
      elements: [],
      overrides: {},
      dynamicFormats: [],
      updatedAt: new Date().toISOString(),
    };

    const beforeVal = pageConfig.overrides[key];
    pageConfig.overrides[key] = value;
    pageConfig.updatedAt = new Date().toISOString();
    cmsPageConfigsStore.set(pageKey, pageConfig);
    persistCmsPagesToDisk();
    await firebasePersistence.writeDoc('cms_page_configs', pageKey, pageConfig, true);

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'UPDATE',
      entityType: 'page_override',
      entityId: `${pageKey}.${key}`,
      pageContext: pageKey,
      details: `পেজ ওভাররাইড: ${key}`,
      before: beforeVal,
      after: value,
    });

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, key, value },
    });

    return res.json({
      success: true,
      message: 'পেজ ওভাররাইড সংরক্ষিত হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'পেজ ওভাররাইড সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// 7. Admin: Dynamic Formats CRUD
app.post('/api/admin/cms/formats', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const format = req.body;
    if (!format || !format.nameBn) {
      return res.status(400).json({ error: 'ফরম্যাটের নাম প্রদান করা আবশ্যক।' });
    }

    const formatId = format.id || `fmt_${Date.now()}`;
    const sanitizedFormat = {
      ...format,
      id: formatId,
      nameBn: String(format.nameBn).trim(),
      type: format.type || 'custom',
      icon: format.icon || 'Layers',
      visibility: format.visibility !== false,
      order: Number(format.order) || 1,
      updatedAt: new Date().toISOString(),
      createdBy: req.auth!.email || req.auth!.uid,
    };

    cmsDynamicFormatsStore.set(formatId, sanitizedFormat);
    persistCmsFormatsToDisk();

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'CREATE',
      entityType: 'dynamic_format',
      entityId: formatId,
      pageContext: 'global_formats',
      details: `ডায়নামিক ফরম্যাট: ${sanitizedFormat.nameBn} (${sanitizedFormat.type})`,
      after: sanitizedFormat,
    });

    await firebasePersistence.writeDoc('cms_dynamic_formats', formatId, sanitizedFormat, true);

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey: 'global_formats', action: 'save_format', formatId },
    });

    return res.json({
      success: true,
      message: 'ডায়নামিক ফরম্যাট সফলভাবে সংরক্ষিত হয়েছে।',
      format: sanitizedFormat,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ডায়নামিক ফরম্যাট সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

app.delete('/api/admin/cms/formats/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const formatId = req.params.id;
    if (!formatId) return res.status(400).json({ error: 'ফরম্যাট আইডি প্রয়োজন।' });

    const before = cmsDynamicFormatsStore.get(formatId);
    cmsDynamicFormatsStore.delete(formatId);
    persistCmsFormatsToDisk();

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'DELETE',
      entityType: 'dynamic_format',
      entityId: formatId,
      pageContext: 'global_formats',
      details: `ডায়নামিক ফরম্যাট মুছে ফেলা হয়েছে: ${before?.nameBn || formatId}`,
      before,
    });

    await firebasePersistence.deleteDoc('cms_dynamic_formats', formatId);

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey: 'global_formats', action: 'delete_format', formatId },
    });

    return res.json({
      success: true,
      message: 'ডায়নামিক ফরম্যাট মুছে ফেলা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ডায়নামিক ফরম্যাট মুছতে ব্যর্থ হয়েছে।' });
  }
});

// 8. Admin: Version History & Rollback
app.get('/api/admin/cms/history/:pageKey', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const pageKey = req.params.pageKey;
    const list = cmsVersionHistoryStore.get(pageKey) || [];
    return res.json({
      success: true,
      history: list,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ইতিহাস লোড করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/admin/cms/history/:historyId/restore', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const { historyId } = req.params;
    const { pageKey } = req.body || {};
    if (!pageKey) return res.status(400).json({ error: 'পেজ কী প্রয়োজন।' });

    const list = cmsVersionHistoryStore.get(pageKey) || [];
    const item = list.find((h) => h.id === historyId);
    if (!item || !item.snapshot) {
      return res.status(404).json({ error: 'ঐতিহাসিক স্ন্যাপশট খুঁজে পাওয়া যায়নি।' });
    }

    cmsPageConfigsStore.set(pageKey, item.snapshot);
    persistCmsPagesToDisk();
    await firebasePersistence.writeDoc('cms_page_configs', pageKey, item.snapshot, true);

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: 'RESTORE',
      entityType: 'version_history',
      entityId: historyId,
      pageContext: pageKey,
      details: `সংস্করণ #${item.versionNumber} রিস্টোর করা হয়েছে`,
      after: item.snapshot,
    });

    broadcastLiveAppUpdate({
      type: 'cms_updated',
      payload: { pageKey, action: 'restore_history', historyId },
    });

    return res.json({
      success: true,
      message: 'সংস্করণ সফলভাবে ফিরিয়ে আনা হয়েছে।',
      restoredConfig: item.snapshot,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'সংস্করণ রিস্টোর করতে ব্যর্থ হয়েছে।' });
  }
});

// 9. Admin: Audit Logs Trail
app.get('/api/admin/cms/audit-logs', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const { pageKey } = req.query;
    let logs = cmsAuditLogsStore;
    if (pageKey && typeof pageKey === 'string') {
      logs = logs.filter((l) => l.pageContext === pageKey);
    }
    return res.json({
      success: true,
      logs: logs.slice(0, 100),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অডিট লগ পেতে ব্যর্থ হয়েছে।' });
  }
});

// ============================================================================
// 🎯 UNIVERSAL FORMAT MANAGEMENT ENGINE (A-TO-Z)
// ============================================================================
const UNIVERSAL_FORMATS_FILE = path.join(DATA_DIR, 'universal_formats.json');
const universalFormatsStore = new Map<string, any>();
let hasLoadedUniversalFormats = false;

try {
  if (fs.existsSync(UNIVERSAL_FORMATS_FILE)) {
    const raw = fs.readFileSync(UNIVERSAL_FORMATS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      parsed.forEach((f) => {
        if (f && f.id) universalFormatsStore.set(f.id, f);
      });
      hasLoadedUniversalFormats = true;
    }
  }
} catch (e) {
  console.warn('[HasibLearn Universal Formats] Warning loading universal_formats.json:', e);
}

const BCS_SEED_TOMBSTONES_FILE = path.join(DATA_DIR, 'bcs_seed_tombstones.json');
const bcsSeedTombstonesStore = new Set<string>();

try {
  if (fs.existsSync(BCS_SEED_TOMBSTONES_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(BCS_SEED_TOMBSTONES_FILE, 'utf-8'));
    if (Array.isArray(parsed)) {
      parsed.forEach((id) => typeof id === 'string' && bcsSeedTombstonesStore.add(id));
    }
  }
} catch {}

function persistBcsSeedTombstones() {
  try {
    atomicWriteFileSync(BCS_SEED_TOMBSTONES_FILE, JSON.stringify(Array.from(bcsSeedTombstonesStore), null, 2));
  } catch {}
}

function stripSeedFakeContent(fmt: any) {
  if (!fmt || typeof fmt !== 'object') return fmt;
  const meta = fmt.metadata ? { ...fmt.metadata } : undefined;
  if (meta && 'lockedQuestionCount' in meta) {
    delete meta.lockedQuestionCount;
  }
  return {
    ...fmt,
    questions: [],
    exams: [],
    videos: [],
    pdfs: [],
    files: [],
    ...(meta ? { metadata: meta } : {}),
  };
}

const REAL_QUESTION_SEED_IDS = new Set<string>([
  'bcs_prev_50_mental',
  'bcs_prev_50_general',
  'bcs_prev_49_special',
  'bcs_prev_48_special',
  'bcs_prev_47_general',
  'bcs_prev_46_general',
  'bcs_prev_45_general',
  'bcs_subj_bangla',
  'bcs_subj_english',
  'bcs_subj_bangladesh',
  'bcs_subj_international',
  'bcs_subj_geography',
  'bcs_subj_science',
  'bcs_subj_ict',
  'bcs_subj_math',
  'bcs_subj_mental',
  'bcs_subj_ethics',
]);

function isPlaceholderBcs50Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) =>
        q &&
        typeof q.id === 'string' &&
        (q.id.startsWith('q_50_mental_') || q.id.startsWith('q_50_gen_'))
    );
  }
  return false;
}

function isPlaceholderBcs49Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_49_sp_')
    );
  }
  return false;
}

function isPlaceholderBcs48Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_48_sp_')
    );
  }
  return false;
}

function isPlaceholderBcs47Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_47_gen_')
    );
  }
  return false;
}

function isPlaceholderBcs46Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_46_gen_')
    );
  }
  return false;
}

function isPlaceholderBcs45Questions(questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;
  if (questions.length <= 3) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_45_gen_')
    );
  }
  return false;
}

function needsBcs50FormatUpgrade(formatId: string, questions: any): boolean {
  if (!Array.isArray(questions) || questions.length === 0) return true;

  if (formatId === 'bcs_prev_49_special') {
    if (isPlaceholderBcs49Questions(questions)) return true;
    const all49Seed = questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_49th_')
    );
    if (all49Seed && questions.length < 100) return true;
    return false;
  }

  if (formatId === 'bcs_prev_48_special') {
    if (isPlaceholderBcs48Questions(questions)) return true;
    const all48Seed = questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_48th_')
    );
    if (all48Seed && questions.length < 100) return true;
    return false;
  }

  if (formatId === 'bcs_prev_47_general') {
    if (isPlaceholderBcs47Questions(questions)) return true;
    const all47Seed = questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_47th_')
    );
    if (all47Seed && questions.length < 200) return true;
    return false;
  }

  if (formatId === 'bcs_prev_46_general') {
    if (isPlaceholderBcs46Questions(questions)) return true;
    const all46Seed = questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_46th_')
    );
    if (all46Seed && questions.length < 200) return true;
    return false;
  }

  if (formatId === 'bcs_prev_45_general') {
    if (isPlaceholderBcs45Questions(questions)) return true;
    const all45Seed = questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_45th_')
    );
    if (all45Seed && questions.length < 200) return true;
    return false;
  }

  if (formatId.startsWith('bcs_subj_')) {
    return questions.every(
      (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_bcs_subj_')
    );
  }

  if (isPlaceholderBcs50Questions(questions)) return true;

  if (formatId === 'bcs_prev_50_mental') {
    const hasWrongFullExamQuestions = questions.some(
      (q: any) =>
        q &&
        typeof q.id === 'string' &&
        q.id.startsWith('q_50th_bcs_prev_50_mental_')
    );
    if (hasWrongFullExamQuestions) return true;
  }

  const allAre50thSeed = questions.every(
    (q: any) => q && typeof q.id === 'string' && q.id.startsWith('q_50th_')
  );
  if (!allAre50thSeed) return false;
  const hasAnyExplanation = questions.some(
    (q: any) =>
      (typeof q.explanationBn === 'string' && q.explanationBn.trim().length > 0) ||
      (typeof q.shortcutFormulaBn === 'string' && q.shortcutFormulaBn.trim().length > 0)
  );
  if (hasAnyExplanation) return true;
  if (formatId === 'bcs_prev_50_general') {
    const q18 = questions.find((q: any) => Number(q.questionNumber) === 18);
    const q6 = questions.find((q: any) => Number(q.questionNumber) === 6);
    if (q18 && typeof q18.questionBn === 'string' && !q18.questionBn.includes('\\frac')) {
      return true;
    }
    if (q6 && typeof q6.questionBn === 'string' && q6.questionBn.includes('$A = \\{x : x$')) {
      return true;
    }
  }
  return false;
}

function backfillMissingBcsSeeds(): string[] {
  const updatedIds: string[] = [];
  if (Array.isArray(SEED_UNIVERSAL_FORMATS)) {
    SEED_UNIVERSAL_FORMATS.forEach((fmt) => {
      if (!fmt || !fmt.id) return;
      const isRealSeed = REAL_QUESTION_SEED_IDS.has(fmt.id);

      if (isRealSeed) {
        if (bcsSeedTombstonesStore.has(fmt.id)) return;
        const existing = universalFormatsStore.get(fmt.id);
        const isCorruptedShell =
          !existing || !existing.id || !existing.titleBn || !existing.status || !existing.key;
        if (!existing || isCorruptedShell) {
          const validExistingQuestions =
            existing &&
            Array.isArray(existing.questions) &&
            existing.questions.length > 0 &&
            !needsBcs50FormatUpgrade(fmt.id, existing.questions)
              ? existing.questions
              : Array.isArray(fmt.questions)
              ? [...fmt.questions]
              : [];
          universalFormatsStore.set(fmt.id, {
            ...fmt,
            ...(existing && typeof existing.order === 'number' ? { order: existing.order } : {}),
            id: fmt.id,
            key: existing?.key || fmt.key,
            titleBn: existing?.titleBn || fmt.titleBn,
            status: existing?.status || fmt.status || 'published',
            isDeleted: existing?.isDeleted ?? false,
            questions: validExistingQuestions,
            updatedAt: new Date().toISOString(),
          });
          updatedIds.push(fmt.id);
          return;
        }
        if (
          needsBcs50FormatUpgrade(fmt.id, existing.questions) &&
          Array.isArray(fmt.questions) &&
          fmt.questions.length > 0
        ) {
          universalFormatsStore.set(fmt.id, {
            ...existing,
            questions: [...fmt.questions],
            updatedAt: new Date().toISOString(),
          });
          updatedIds.push(fmt.id);
          return;
        }
        if (
          fmt.id.startsWith('bcs_subj_') &&
          Array.isArray(existing.questions) &&
          Array.isArray(fmt.questions)
        ) {
          const existingIds = new Set(existing.questions.map((q: any) => q?.id).filter(Boolean));
          const missingExamQs = fmt.questions.filter(
            (q: any) =>
              q &&
              typeof q.id === 'string' &&
              (q.id.startsWith('q_49th_') ||
                q.id.startsWith('q_48th_') ||
                q.id.startsWith('q_47th_') ||
                q.id.startsWith('q_46th_') ||
                q.id.startsWith('q_45th_')) &&
              !existingIds.has(q.id)
          );
          if (missingExamQs.length > 0) {
            const maxOrder = existing.questions.reduce(
              (acc: number, q: any) => Math.max(acc, Number(q?.order || q?.questionNumber || 0)),
              0
            );
            const renumbered = missingExamQs.map((q: any, idx: number) => ({
              ...q,
              questionNumber: maxOrder + idx + 1,
              order: maxOrder + idx + 1,
            }));
            universalFormatsStore.set(fmt.id, {
              ...existing,
              questions: [...existing.questions, ...renumbered],
              updatedAt: new Date().toISOString(),
            });
            updatedIds.push(fmt.id);
          }
        }
        const latestForNeg = universalFormatsStore.get(fmt.id) || existing;
        if (Array.isArray(latestForNeg.questions) && latestForNeg.questions.length > 0) {
          let negChanged = false;
          const normalized = latestForNeg.questions.map((q: any) => {
            if (
              q &&
              typeof q.id === 'string' &&
              (q.id.startsWith('q_50th_') ||
                q.id.startsWith('q_49th_') ||
                q.id.startsWith('q_48th_') ||
                q.id.startsWith('q_47th_') ||
                q.id.startsWith('q_46th_') ||
                q.id.startsWith('q_45th_')) &&
              Number(q.negativeMarks) === 0.5
            ) {
              negChanged = true;
              return { ...q, negativeMarks: 0.25 };
            }
            return q;
          });
          if (negChanged) {
            universalFormatsStore.set(fmt.id, {
              ...latestForNeg,
              questions: normalized,
              updatedAt: new Date().toISOString(),
            });
            if (!updatedIds.includes(fmt.id)) updatedIds.push(fmt.id);
          }
        }
        return;
      }

      if (
        (
          fmt.id.startsWith('bcs_') ||
          fmt.id.startsWith('tr_') ||
          fmt.id.startsWith('bank_') ||
          fmt.id.startsWith('min_') ||
          fmt.id.startsWith('edu_') ||
          fmt.id.startsWith('jud_') ||
          fmt.id.startsWith('adm_') ||
          fmt.id.startsWith('sp_') ||
          fmt.id.startsWith('cp_') ||
          fmt.id.startsWith('sf_')
        ) &&
        !universalFormatsStore.has(fmt.id) &&
        !bcsSeedTombstonesStore.has(fmt.id)
      ) {
        universalFormatsStore.set(fmt.id, stripSeedFakeContent(fmt));
        updatedIds.push(fmt.id);
      }
    });
  }
  // Non-destructive label & date normalization: keep questions/access/status/order intact
  const legacyMonthMap: Record<string, string> = {
    'January, 2026': '30/01/2026',
    'October, 2025': '10/10/2025',
    'July, 2025': '18/07/2025',
    'September, 2025': '19/09/2025',
    'April, 2024': '26/04/2024',
    'May, 2023': '19/05/2023',
    'May, 2022': '27/05/2022',
    'October, 2021': '29/10/2021',
    'February, 2021': '26/02/2021',
    'March, 2021': '19/03/2021',
    'May, 2019': '03/05/2019',
    'August, 2018': '03/08/2018',
    'December, 2017': '29/12/2017',
    'September, 2016': '30/09/2016',
    'January, 2016': '08/01/2016',
    'March, 2015': '06/03/2015',
    'May, 2013': '24/05/2013',
    'June, 2012': '01/06/2012',
    'March, 2012': '02/03/2012',
    'May, 2011': '27/05/2011',
    'July, 2010': '23/07/2010',
    'August, 2009': '14/08/2009',
    'November, 2008': '28/11/2008',
    'January, 2006': '20/01/2006',
    'June, 2005': '24/06/2005',
    'July, 2004': '23/07/2004',
    'August, 2003': '29/08/2003',
  };
  const normalizeLegacyDateStr = (val?: string): string => {
    if (typeof val !== 'string' || !val) return '';
    let out = val;
    for (const [k, v] of Object.entries(legacyMonthMap)) {
      if (out.includes(k)) out = out.split(k).join(v);
    }
    out = out.replace(/\b(\d{1,2})-(\d{1,2})-(\d{2})\b/g, (_, d, m, y) => `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/20${y}`);
    out = out.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{2})\b/g, (_, d, m, y) => `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/20${y}`);
    return out;
  };
  universalFormatsStore.forEach((existing, id) => {
    if (!existing) return;
    let changed = false;
    const nextPatch: Record<string, any> = {};
    if (typeof id === 'string' && id.startsWith('sp_') && existing.rightTabTitleBn === 'সাল / অধ্যায় ভিত্তিক') {
      nextPatch.rightTabTitleBn = 'অধ্যায় ভিত্তিক';
      changed = true;
    }
    if (typeof existing.subtitleBn === 'string') {
      const nextSub = normalizeLegacyDateStr(existing.subtitleBn);
      if (nextSub !== existing.subtitleBn) {
        nextPatch.subtitleBn = nextSub;
        changed = true;
      }
    }
    if (typeof existing.subtitleEn === 'string') {
      const nextSubEn = normalizeLegacyDateStr(existing.subtitleEn);
      if (nextSubEn !== existing.subtitleEn) {
        nextPatch.subtitleEn = nextSubEn;
        changed = true;
      }
    }
    if (existing.metadata && typeof existing.metadata.examDate === 'string') {
      const nextMetaDate = normalizeLegacyDateStr(existing.metadata.examDate);
      if (nextMetaDate !== existing.metadata.examDate) {
        nextPatch.metadata = { ...existing.metadata, examDate: nextMetaDate };
        changed = true;
      }
    }
    if (changed) {
      universalFormatsStore.set(id, { ...existing, ...nextPatch });
      if (!updatedIds.includes(id)) updatedIds.push(id);
    }
  });
  try {
    const syncReport = syncAllBcsQuestionsAcrossApp(universalFormatsStore, bcsSeedTombstonesStore);
    for (const sid of syncReport.updatedFormatIds) {
      if (!updatedIds.includes(sid)) updatedIds.push(sid);
    }
    if (syncReport.updatedFormatIds.length > 0) {
      console.log(
        `[HasibLearn Cross-App Sync] Unique=${syncReport.totalUniqueQuestions}, MultiExam=${syncReport.multiExamQuestions}, UpdatedFormats=${syncReport.updatedFormatIds.length}`
      );
    }
  } catch (err: any) {
    console.warn('[HasibLearn Cross-App Sync] Warning:', err?.message);
  }
  return updatedIds;
}

if (universalFormatsStore.size === 0 && Array.isArray(SEED_UNIVERSAL_FORMATS) && SEED_UNIVERSAL_FORMATS.length > 0) {
  SEED_UNIVERSAL_FORMATS.forEach((fmt) => {
    if (!fmt || !fmt.id) return;
    if (REAL_QUESTION_SEED_IDS.has(fmt.id)) {
      universalFormatsStore.set(fmt.id, {
        ...fmt,
        questions: Array.isArray(fmt.questions) ? [...fmt.questions] : [],
      });
    } else {
      universalFormatsStore.set(fmt.id, stripSeedFakeContent(fmt));
    }
  });
  try {
    syncAllBcsQuestionsAcrossApp(universalFormatsStore, bcsSeedTombstonesStore);
  } catch {}
  hasLoadedUniversalFormats = true;
  try {
    const arr = Array.from(universalFormatsStore.values());
    atomicWriteFileSync(UNIVERSAL_FORMATS_FILE, JSON.stringify(arr, null, 2));
  } catch (err: any) {
    console.warn('[HasibLearn Universal Formats] Seed disk save warning:', err?.message);
  }
} else if (backfillMissingBcsSeeds().length > 0) {
  hasLoadedUniversalFormats = true;
  try {
    const arr = Array.from(universalFormatsStore.values());
    atomicWriteFileSync(UNIVERSAL_FORMATS_FILE, JSON.stringify(arr, null, 2));
  } catch (err: any) {
    console.warn('[HasibLearn Universal Formats] BCS seed backfill disk warning:', err?.message);
  }
}

function persistUniversalFormatsToDisk() {
  try {
    const arr = Array.from(universalFormatsStore.values());
    atomicWriteFileSync(UNIVERSAL_FORMATS_FILE, JSON.stringify(arr, null, 2));
  } catch (err: any) {
    console.warn('[HasibLearn Universal Formats] Disk save warning:', err?.message);
  }
}

function isUploadUrlStillReferenced(targetUrl: string): boolean {
  if (!targetUrl || !targetUrl.startsWith('/uploads/')) return false;
  const notes = typeof loadNotesPdfFromDisk === 'function' ? loadNotesPdfFromDisk() : [];
  if (notes.some((n: any) => n && !n.isDeleted && n.pdfDownloadUrl === targetUrl)) return true;

  for (const fmt of universalFormatsStore.values()) {
    if (!fmt || fmt.isDeleted) continue;
    if ((fmt.pdfs || []).some((p: any) => p && !p.isDeleted && p.pdfUrl === targetUrl)) return true;
    if ((fmt.files || []).some((f: any) => f && !f.isDeleted && f.fileUrl === targetUrl)) return true;
    if ((fmt.videos || []).some((v: any) => v && !v.isDeleted && v.videoUrl === targetUrl)) return true;
    if ((fmt.questions || []).some((q: any) => q && !q.isDeleted && q.imageUrl === targetUrl)) return true;
  }

  for (const cfg of cmsPageConfigsStore.values()) {
    if (!cfg || cfg.__empty) continue;
    if (Array.isArray(cfg.elements) && cfg.elements.some((el: any) => el?.actionUrl === targetUrl)) return true;
  }
  return false;
}

function cleanupUnusedUploadFile(fileUrl?: string): boolean {
  try {
    if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) return false;
    const baseName = path.basename(fileUrl);
    if (!baseName) return false;
    const canonicalUrl = `/uploads/${baseName}`;
    if (isUploadUrlStillReferenced(canonicalUrl)) return false;
    const fullPath = path.join(UPLOADS_DIR, baseName);
    const existedLocally = fs.existsSync(fullPath);
    firebasePersistence.deleteUploadedBinary(canonicalUrl).catch(() => {});
    if (existedLocally) {
      console.log(`[HasibLearn Media Cleanup] Removed unreferenced upload file: ${baseName}`);
      return true;
    }
  } catch (e: any) {
    console.warn('[HasibLearn Media Cleanup] Warning:', e?.message);
  }
  return false;
}

// 1. Public Read: All active/published formats
app.get('/api/universal-formats', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    if (!hasLoadedUniversalFormats) {
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          const fetchPromise = adminFs.collection('universal_formats').get();
          const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1000));
          const snap: any = await Promise.race([fetchPromise, timeoutPromise]);
          if (snap && snap.docs) {
            const list = snap.docs.map((d: any) => d.data());
            list.forEach((f: any) => {
              if (f && f.id) universalFormatsStore.set(f.id, f);
            });
            persistUniversalFormatsToDisk();
          }
        } catch {}
      }
      hasLoadedUniversalFormats = true;
    }

    const auth = await getAuthContext(req);
    const isAdminUser = Boolean(auth?.isAdmin);
    const formats = Array.from(universalFormatsStore.values())
      .filter((f) => f && !f.isDeleted && f.status === 'published')
      .map((f) => {
        if (isAdminUser) return f;
        const publishedQuestions = (f.questions || []).filter((q: any) => !q.isDeleted && (q.status || 'published') === 'published');
        const isLockedSp =
          typeof f.id === 'string' &&
          (f.id.startsWith('sp_') || f.id.startsWith('cp_') || f.id.startsWith('sf_')) &&
          (f.accessLevel === 'locked' || f.accessLevel === 'premium');
        return {
          ...f,
          questions: isLockedSp ? [] : publishedQuestions,
          metadata: isLockedSp
            ? { ...(f.metadata || {}), lockedQuestionCount: publishedQuestions.length }
            : f.metadata,
          exams: (f.exams || []).filter((e: any) => !e.isDeleted && (e.status || 'published') === 'published'),
          videos: (f.videos || []).filter((v: any) => !v.isDeleted && (v.status || 'published') === 'published'),
          pdfs: (f.pdfs || []).filter((p: any) => !p.isDeleted && (p.status || 'published') === 'published'),
          files: (f.files || []).filter((fl: any) => !fl.isDeleted && (fl.status || 'published') === 'published'),
        };
      });
    return res.json({
      success: true,
      formats: formats.sort((a, b) => (a.order || 0) - (b.order || 0)),
      deletedIds: Array.from(bcsSeedTombstonesStore),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফরম্যাট তালিকা লোড করতে ব্যর্থ হয়েছে।' });
  }
});

// 2. Admin Read: All formats (including draft, hidden, archived)
app.get('/api/admin/universal-formats', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureFirebaseHydrated();
    const formats = Array.from(universalFormatsStore.values()).filter((f) => f && !f.isDeleted);
    const trash = Array.from(universalFormatsStore.values()).filter((f) => f && f.isDeleted);
    return res.json({
      success: true,
      formats: formats.sort((a, b) => (a.order || 0) - (b.order || 0)),
      trash,
      deletedIds: Array.from(bcsSeedTombstonesStore),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাডমিন ফরম্যাট তালিকা লোড করতে ব্যর্থ হয়েছে।' });
  }
});

// 3. Single Format Read (Draft/Deleted protected for non-admins)
app.get('/api/universal-formats/:id', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const id = req.params.id;
    let format = universalFormatsStore.get(id);
    if (!format) {
      const all = Array.from(universalFormatsStore.values());
      format = all.find((f) => f.key === id || f.id === id);
    }
    const auth = await getAuthContext(req);
    const isAdminUser = Boolean(auth?.isAdmin);
    if (!format || (!isAdminUser && (format.isDeleted || format.status !== 'published'))) {
      return res.status(404).json({ error: 'ফরম্যাট পাওয়া যায়নি।' });
    }
    const publishedQuestions = (format.questions || []).filter((q: any) => !q.isDeleted && (q.status || 'published') === 'published');
    const isLockedSp =
      typeof format.id === 'string' &&
      (format.id.startsWith('sp_') || format.id.startsWith('cp_') || format.id.startsWith('sf_')) &&
      (format.accessLevel === 'locked' || format.accessLevel === 'premium');
    const safeFormat = isAdminUser
      ? format
      : {
          ...format,
          questions: isLockedSp ? [] : publishedQuestions,
          metadata: isLockedSp
            ? { ...(format.metadata || {}), lockedQuestionCount: publishedQuestions.length }
            : format.metadata,
          exams: (format.exams || []).filter((e: any) => !e.isDeleted && (e.status || 'published') === 'published'),
          videos: (format.videos || []).filter((v: any) => !v.isDeleted && (v.status || 'published') === 'published'),
          pdfs: (format.pdfs || []).filter((p: any) => !p.isDeleted && (p.status || 'published') === 'published'),
          files: (format.files || []).filter((fl: any) => !fl.isDeleted && (fl.status || 'published') === 'published'),
        };
    return res.json({ success: true, format: safeFormat });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফরম্যাট পেতে ব্যর্থ হয়েছে।' });
  }
});

// 4. Admin Create / Update Format Record
app.post('/api/admin/universal-formats', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const format = req.body;
    if (!format || !format.titleBn) {
      return res.status(400).json({ error: 'ফরম্যাটের বাংলা শিরোনাম আবশ্যক।' });
    }

    const id = format.id || `fmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existing = universalFormatsStore.get(id);

    const sanitizedFormat = {
      id,
      key: format.key || existing?.key || `custom_${Date.now()}`,
      categoryGroup: format.categoryGroup || existing?.categoryGroup || 'custom',
      titleBn: String(format.titleBn).trim(),
      titleEn: format.titleEn ? String(format.titleEn).trim() : format.titleBn.trim(),
      subtitleBn: format.subtitleBn || '',
      subtitleEn: format.subtitleEn || '',
      descriptionBn: format.descriptionBn || '',
      iconName: format.iconName || existing?.iconName || 'Layers',
      themeColor: format.themeColor || existing?.themeColor || 'from-indigo-600 to-purple-700',
      order: Number(format.order) || existing?.order || universalFormatsStore.size + 1,
      accessLevel: format.accessLevel || existing?.accessLevel || 'free',
      status: format.status || existing?.status || 'published',
      leftTabTitleBn: format.leftTabTitleBn || existing?.leftTabTitleBn || 'অধ্যায় ভিত্তিক',
      rightTabTitleBn: format.rightTabTitleBn || existing?.rightTabTitleBn || 'পরীক্ষা ভিত্তিক',
      questions: Array.isArray(format.questions) ? format.questions : existing?.questions || [],
      exams: Array.isArray(format.exams) ? format.exams : existing?.exams || [],
      videos: Array.isArray(format.videos) ? format.videos : existing?.videos || [],
      pdfs: Array.isArray(format.pdfs) ? format.pdfs : existing?.pdfs || [],
      files: Array.isArray(format.files) ? format.files : existing?.files || [],
      metadata:
        format.metadata && typeof format.metadata === 'object'
          ? { ...(existing?.metadata || {}), ...format.metadata }
          : existing?.metadata,
      isSystemDefault: Boolean(existing?.isSystemDefault || format.isSystemDefault),
      isDeleted: Boolean(format.isDeleted),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth!.email || req.auth!.uid,
    };

    const oldUploadUrls = existing
      ? [
          ...(existing.pdfs || []).map((p: any) => p?.pdfUrl),
          ...(existing.files || []).map((f: any) => f?.fileUrl),
          ...(existing.questions || []).map((q: any) => q?.imageUrl),
        ].filter((u: any) => typeof u === 'string' && u.startsWith('/uploads/'))
      : [];

    universalFormatsStore.set(id, sanitizedFormat);
    persistUniversalFormatsToDisk();

    oldUploadUrls.forEach((oldUrl) => cleanupUnusedUploadFile(oldUrl));

    // Audit log
    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: existing ? 'UPDATE' : 'CREATE',
      entityType: 'universal_format',
      entityId: id,
      pageContext: `format_${id}`,
      details: `${sanitizedFormat.titleBn} (${sanitizedFormat.categoryGroup})`,
      before: existing,
      after: sanitizedFormat,
    });

    // Firestore sync
    await firebasePersistence.writeDoc('universal_formats', id, sanitizedFormat, true);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: {
        entity: 'universal_format',
        action: existing ? 'update' : 'create',
        id,
        key: sanitizedFormat.key,
        status: sanitizedFormat.status,
      },
    });

    return res.json({
      success: true,
      message: 'ফরম্যাট সফলভাবে সংরক্ষিত হয়েছে।',
      format: sanitizedFormat,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফরম্যাট সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// 5. Admin Delete Format (Soft or Permanent)
app.delete('/api/admin/universal-formats/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const id = req.params.id;
    const permanent = req.query.permanent === 'true';
    const existing = universalFormatsStore.get(id);

    if (!existing) {
      if (permanent) {
        bcsSeedTombstonesStore.add(id);
        persistBcsSeedTombstones();
        firebasePersistence.writeDoc('appSettings', 'bcs_seed_meta', { deletedIds: Array.from(bcsSeedTombstonesStore) }, true).catch(() => {});
        await firebasePersistence.deleteDoc('universal_formats', id).catch(() => {});
        broadcastLiveAppUpdate({
          type: 'content_updated',
          payload: { entity: 'universal_format', action: 'delete', id, permanent: true },
        });
        return res.json({
          success: true,
          message: 'ফরম্যাট স্থায়ীভাবে মুছে ফেলা হয়েছে।',
        });
      }
      // Create a soft-deleted stub so client-only seed formats move to trash and do not resurrect
      const stub = {
        id,
        key: id,
        titleBn: id,
        isDeleted: true,
        updatedAt: new Date().toISOString(),
      };
      universalFormatsStore.set(id, stub);
      persistUniversalFormatsToDisk();
      firebasePersistence.writeDoc('universal_formats', id, { isDeleted: true, updatedAt: stub.updatedAt }, true).catch(() => {});
      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'universal_format', action: 'delete', id, permanent: false },
      });
      return res.json({
        success: true,
        message: 'ফরম্যাট ট্র্যাশে সরানো হয়েছে।',
      });
    }

    const oldUploadUrls = [
      ...(existing.pdfs || []).map((p: any) => p?.pdfUrl),
      ...(existing.files || []).map((f: any) => f?.fileUrl),
      ...(existing.questions || []).map((q: any) => q?.imageUrl),
    ].filter((u: any) => typeof u === 'string' && u.startsWith('/uploads/'));

    if (permanent) {
      universalFormatsStore.delete(id);
      bcsSeedTombstonesStore.add(id);
      persistBcsSeedTombstones();
      firebasePersistence.writeDoc('appSettings', 'bcs_seed_meta', { deletedIds: Array.from(bcsSeedTombstonesStore) }, true).catch(() => {});
    } else {
      existing.isDeleted = true;
      existing.updatedAt = new Date().toISOString();
      universalFormatsStore.set(id, existing);
    }
    persistUniversalFormatsToDisk();
    oldUploadUrls.forEach((oldUrl) => cleanupUnusedUploadFile(oldUrl));

    await recordCmsAuditLog({
      adminUid: req.auth!.uid,
      adminEmail: req.auth!.email,
      action: permanent ? 'DELETE_PERMANENT' : 'DELETE',
      entityType: 'universal_format',
      entityId: id,
      pageContext: `format_${id}`,
      details: `ফরম্যাট মুছে ফেলা হয়েছে: ${existing.titleBn} (Permanent: ${permanent})`,
      before: existing,
      after: null,
    });

    if (permanent) {
      await firebasePersistence.deleteDoc('universal_formats', id);
    } else {
      await firebasePersistence.writeDoc('universal_formats', id, { isDeleted: true, updatedAt: existing.updatedAt }, true);
    }

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'universal_format', action: 'delete', id, permanent },
    });

    return res.json({
      success: true,
      message: permanent ? 'ফরম্যাট স্থায়ীভাবে মুছে ফেলা হয়েছে।' : 'ফরম্যাট ট্র্যাশে সরানো হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফরম্যাট মুছতে ব্যর্থ হয়েছে।' });
  }
});

// 6. Admin Reorder Formats
app.post('/api/admin/universal-formats/reorder', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'ফরম্যাট আইডি তালিকা আবশ্যক।' });
    }

    const updatedFormats: any[] = [];
    orderedIds.forEach((id: string, idx: number) => {
      const f = universalFormatsStore.get(id);
      if (f) {
        f.order = idx + 1;
        f.updatedAt = new Date().toISOString();
        updatedFormats.push(f);
      }
    });
    persistUniversalFormatsToDisk();
    await Promise.all(
      updatedFormats.map((f) =>
        firebasePersistence.writeDoc('universal_formats', f.id, f, true)
      )
    );

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'universal_format', action: 'reorder', orderedIds },
    });

    return res.json({
      success: true,
      message: 'ফরম্যাটগুলোর নতুন ক্রম সংরক্ষিত হয়েছে।',
      updatedOrders: updatedFormats.map((f) => ({ id: f.id, order: f.order })),
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্রম বিন্যাস করতে ব্যর্থ হয়েছে।' });
  }
});

// 7. Admin Universal Media & PDF/Video File Upload Endpoint (Strict Magic-Byte, MIME, Size & Hash Validation)
app.post(['/api/admin/universal-formats/upload', '/api/admin/cms/upload'], requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { fileName, fileData, fileType, replaceUrl } = req.body || {};
    if (!fileName || typeof fileName !== 'string' || !fileData || typeof fileData !== 'string') {
      return res.status(400).json({ error: 'ফাইলের নাম এবং ডাটা প্রদান করুন।' });
    }

    const ext = path.extname(fileName).toLowerCase();
    const blockedExts = new Set(['.html', '.htm', '.js', '.mjs', '.cjs', '.ts', '.exe', '.sh', '.bat', '.php', '.svg']);
    if (blockedExts.has(ext)) {
      return res.status(400).json({ error: 'নিরাপত্তার কারণে এই ফাইল এক্সটেনশন অনুমোদিত নয়।' });
    }

    const ALLOWED_EXTS: Record<string, string[]> = {
      pdf: ['.pdf'],
      image: ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
      video: ['.mp4', '.webm', '.mov', '.m4v'],
      file: ['.pdf', '.doc', '.docx', '.txt', '.csv', '.zip', '.png', '.jpg', '.jpeg', '.webp'],
    };
    const requestedKind = (fileType && ALLOWED_EXTS[String(fileType)] ? String(fileType) : 'file');
    if (ext && !ALLOWED_EXTS[requestedKind].includes(ext)) {
      return res.status(400).json({ error: `ফাইল ফরম্যাট (${ext}) এই বিভাগে অনুমোদিত নয়।` });
    }

    // Extract base64 payload & optional MIME
    const matches = fileData.match(/^data:([A-Za-z0-9.+\/-]+);base64,([\s\S]+)$/);
    let mimeType = '';
    let base64Raw = fileData;
    if (matches && matches.length === 3) {
      mimeType = matches[1].toLowerCase();
      base64Raw = matches[2];
    }

    const cleanB64 = base64Raw.replace(/\s+/g, '');
    if (!cleanB64 || !/^[A-Za-z0-9+/=_-]+$/.test(cleanB64)) {
      return res.status(400).json({ error: 'অবৈধ ফাইল এনকোডিং।' });
    }
    const buffer = Buffer.from(cleanB64, 'base64');

    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'খালি ফাইল আপলোড করা যাবে না।' });
    }

    // Enforce 50MB ceiling
    if (buffer.length > 50 * 1024 * 1024) {
      return res.status(413).json({ error: 'ফাইলের আকার ৫০ মেগাবাইটের বেশি হতে পারবে না।' });
    }

    // Strict PDF magic-byte (%PDF-) validation
    const isPdfUpload = requestedKind === 'pdf' || ext === '.pdf' || mimeType === 'application/pdf';
    if (isPdfUpload) {
      if (
        mimeType &&
        mimeType !== 'application/pdf' &&
        mimeType !== 'application/x-pdf' &&
        mimeType !== 'application/octet-stream'
      ) {
        return res.status(400).json({ error: 'অবৈধ PDF MIME টাইপ।' });
      }
      const headerSlice = buffer.subarray(0, 5).toString('ascii');
      if (headerSlice !== '%PDF-') {
        return res.status(400).json({ error: 'অবৈধ PDF ফাইল: প্রকৃত %PDF- হেডার পাওয়া যায়নি।' });
      }
    }

    const cleanName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_') || `upload${ext || '.bin'}`;
    const uniqueFileName = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}_${cleanName}`;
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    const uploadStorage = await firebasePersistence.saveUploadedBinary({
      uniqueFileName,
      buffer,
      contentType: mimeType || resolveContentTypeByFileName(uniqueFileName),
      originalName: fileName,
      fileType: requestedKind,
      fileHash,
      uploadedBy: req.auth?.email || req.auth?.uid || 'admin',
    });

    if (replaceUrl && typeof replaceUrl === 'string' && replaceUrl.startsWith('/uploads/')) {
      cleanupUnusedUploadFile(replaceUrl);
    }

    const publicUrl = `/uploads/${uniqueFileName}`;
    const sizeInMb = (buffer.length / (1024 * 1024)).toFixed(2);
    const sizeStr = `${sizeInMb} MB`;

    console.log(`[HasibLearn Media Upload] Uploaded ${uniqueFileName} (${sizeStr}, backend:${uploadStorage.storageBackend}, sha256:${fileHash.slice(0, 12)}) by ${req.auth?.email || req.auth?.uid}`);

    return res.json({
      success: true,
      message: uploadStorage.storageBackend === 'firebase_storage'
        ? 'ফাইল সফলভাবে Firebase Cloud Storage-এ সংরক্ষিত হয়েছে।'
        : 'ফাইল সফলভাবে সার্ভার স্টোরেজে সংরক্ষিত হয়েছে।',
      url: publicUrl,
      fileName: uniqueFileName,
      originalName: fileName,
      fileType: requestedKind,
      sizeBytes: buffer.length,
      sizeStr,
      fileHash,
      storageBackend: uploadStorage.storageBackend,
      storagePath: uploadStorage.storagePath,
      storageWarning: uploadStorage.storageWarning,
    });
  } catch (err: any) {
    console.error('[HasibLearn Media Upload] Error:', err);
    return res.status(500).json({ error: 'ফাইল আপলোড করতে সমস্যা হয়েছে: ' + (err.message || 'অজানা ত্রুটি') });
  }
});

// 7b. Question Bank Image Upload Endpoint (Teachers & Admins, Image-only strict check)
app.post('/api/question-bank/upload-image', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { fileName, fileData } = req.body || {};
    if (!fileName || typeof fileName !== 'string' || !fileData || typeof fileData !== 'string') {
      return res.status(400).json({ error: 'ছবির নাম এবং ডাটা প্রদান করুন।' });
    }
    const ext = path.extname(fileName).toLowerCase();
    const allowedImageExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
    if (ext && !allowedImageExts.includes(ext)) {
      return res.status(400).json({ error: 'শুধুমাত্র PNG, JPG, JPEG, WEBP বা GIF ছবি আপলোড করা যাবে।' });
    }
    const matches = fileData.match(/^data:([A-Za-z0-9.+\/-]+);base64,([\s\S]+)$/);
    let mimeType = '';
    let base64Raw = fileData;
    if (matches && matches.length === 3) {
      mimeType = matches[1].toLowerCase();
      base64Raw = matches[2];
    }
    if (mimeType && !mimeType.startsWith('image/')) {
      return res.status(400).json({ error: 'অবৈধ ছবির MIME টাইপ।' });
    }
    const cleanB64 = base64Raw.replace(/\s+/g, '');
    if (!cleanB64 || !/^[A-Za-z0-9+/=_-]+$/.test(cleanB64)) {
      return res.status(400).json({ error: 'অবৈধ ইমেজ এনকোডিং।' });
    }
    const buffer = Buffer.from(cleanB64, 'base64');
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'খালি ছবি আপলোড করা যাবে না।' });
    }
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(413).json({ error: 'ছবির আকার ১০ মেগাবাইটের বেশি হতে পারবে না।' });
    }

    const cleanName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_') || `question_${Date.now()}${ext || '.png'}`;
    const uniqueFileName = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}_${cleanName}`;
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    const uploadStorage = await firebasePersistence.saveUploadedBinary({
      uniqueFileName,
      buffer,
      contentType: mimeType || resolveContentTypeByFileName(uniqueFileName),
      originalName: fileName,
      fileType: 'image',
      fileHash,
      uploadedBy: req.auth?.email || req.auth?.uid || 'teacher',
    });

    return res.json({
      success: true,
      url: `/uploads/${uniqueFileName}`,
      fileName: uniqueFileName,
      originalName: fileName,
      fileType: 'image',
      sizeBytes: buffer.length,
      storageBackend: uploadStorage.storageBackend,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'প্রশ্নের ছবি আপলোড করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// 📚 HASIBLEARN UNIVERSAL CONTENT MANAGEMENT & LIVE SYNC ENDPOINTS
// 1. Digital Flashcards (Sets & Items)
// 2. Hub Tab Items (Year-based Exams & Category Items)
// 3. Notes & Handout PDF Center
// ============================================================================

const FLASHCARDS_FILE = path.join(DATA_DIR, 'flashcards.json');
const HOME_TAB_ITEMS_FILE = path.join(DATA_DIR, 'home_tab_items.json');
const NOTES_PDF_FILE = path.join(DATA_DIR, 'notes_pdf.json');
const CONTENT_TOMBSTONES_FILE = path.join(DATA_DIR, 'content_tombstones.json');

interface ContentTombstones {
  deletedFlashcardSetIds: string[];
  deletedFlashcardCardIds: string[];
  deletedTabItemIds: string[];
  deletedNoteIds: string[];
}

function loadContentTombstones(): ContentTombstones {
  try {
    if (fs.existsSync(CONTENT_TOMBSTONES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONTENT_TOMBSTONES_FILE, 'utf-8'));
      return {
        deletedFlashcardSetIds: Array.isArray(parsed.deletedFlashcardSetIds) ? parsed.deletedFlashcardSetIds : [],
        deletedFlashcardCardIds: Array.isArray(parsed.deletedFlashcardCardIds) ? parsed.deletedFlashcardCardIds : [],
        deletedTabItemIds: Array.isArray(parsed.deletedTabItemIds) ? parsed.deletedTabItemIds : [],
        deletedNoteIds: Array.isArray(parsed.deletedNoteIds) ? parsed.deletedNoteIds : [],
      };
    }
  } catch {}
  return {
    deletedFlashcardSetIds: [],
    deletedFlashcardCardIds: [],
    deletedTabItemIds: [],
    deletedNoteIds: [],
  };
}

function saveContentTombstones(t: ContentTombstones): void {
  try {
    atomicWriteFileSync(CONTENT_TOMBSTONES_FILE, JSON.stringify(t, null, 2));
  } catch {}
  firebasePersistence.writeDoc('appSettings', 'content_tombstones', t, true).catch(() => {});
}

function addTombstoneId(key: keyof ContentTombstones, id: string): void {
  const t = loadContentTombstones();
  if (!t[key].includes(id)) {
    t[key].push(id);
    saveContentTombstones(t);
  }
}

function removeTombstoneId(key: keyof ContentTombstones, id: string): void {
  const t = loadContentTombstones();
  if (t[key].includes(id)) {
    t[key] = t[key].filter((x) => x !== id);
    saveContentTombstones(t);
  }
}

// --- 1. Flashcards Storage Helpers ---
function loadFlashcardsFromDisk(): { sets: any[]; cards: any[] } {
  try {
    if (fs.existsSync(FLASHCARDS_FILE)) {
      const data = JSON.parse(fs.readFileSync(FLASHCARDS_FILE, 'utf-8'));
      if (data && Array.isArray(data.sets) && Array.isArray(data.cards)) {
        return data;
      }
    }
  } catch (e) {
    console.warn('[HasibLearn Flashcards] Error reading from disk:', e);
  }
  return { sets: [], cards: [] };
}

function saveFlashcardsToDisk(data: { sets: any[]; cards: any[] }): void {
  try {
    atomicWriteFileSync(FLASHCARDS_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.warn('[HasibLearn Flashcards] Error saving to disk:', e);
  }
}

// Public: Get published flashcard sets and cards
app.get('/api/flashcards', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const data = loadFlashcardsFromDisk();
    const tombstones = loadContentTombstones();
    const publishedSets = (data.sets || []).filter((s) => s.status === 'published' && !tombstones.deletedFlashcardSetIds.includes(s.id));
    const draftSetIds = (data.sets || []).filter((s) => s.status !== 'published').map((s) => s.id);
    const hiddenSetIds = Array.from(new Set([...tombstones.deletedFlashcardSetIds, ...draftSetIds]));

    const publishedCards = (data.cards || []).filter(
      (c) => !c.isDeleted && c.status === 'published' && !tombstones.deletedFlashcardCardIds.includes(c.id)
    );
    const hiddenCardList = (data.cards || []).filter((c) => c.isDeleted || c.status !== 'published').map((c) => c.id);
    const hiddenCardIds = Array.from(new Set([...tombstones.deletedFlashcardCardIds, ...hiddenCardList]));

    return res.json({
      success: true,
      sets: publishedSets,
      cards: publishedCards,
      hiddenSetIds,
      hiddenCardIds,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফ্ল্যাশ কার্ড লোড করতে সমস্যা হয়েছে।' });
  }
});

// Admin: Get all flashcards including drafts
app.get('/api/admin/flashcards', requireAdmin, async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const data = loadFlashcardsFromDisk();
    const tombstones = loadContentTombstones();
    return res.json({
      success: true,
      sets: data.sets || [],
      cards: (data.cards || []).filter((c) => !c.isDeleted),
      trashCards: (data.cards || []).filter((c) => c.isDeleted),
      deletedSetIds: tombstones.deletedFlashcardSetIds,
      deletedCardIds: tombstones.deletedFlashcardCardIds,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ফ্ল্যাশ কার্ড লোড করতে সমস্যা হয়েছে।' });
  }
});

// Admin: Save or update flashcard set
app.post('/api/admin/flashcards/set', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const set = req.body;
    if (!set || !set.titleBn) {
      return res.status(400).json({ error: 'সেটের শিরোনাম আবশ্যক।' });
    }

    const data = loadFlashcardsFromDisk();
    const id = set.id || `set_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const idx = data.sets.findIndex((s) => s.id === id);

    const savedSet = {
      ...set,
      id,
      titleBn: String(set.titleBn).trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth?.email || req.auth?.uid,
    };

    let finalSet = savedSet;
    if (idx >= 0) {
      data.sets[idx] = { ...data.sets[idx], ...savedSet };
      finalSet = data.sets[idx];
    } else {
      savedSet.createdAt = new Date().toISOString();
      data.sets.push(savedSet);
    }

    removeTombstoneId('deletedFlashcardSetIds', id);
    saveFlashcardsToDisk(data);
    await firebasePersistence.writeDoc('flashcard_sets', id, finalSet, true);

    // Instant OTA update broadcast to all connected apps
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'flashcard_set', action: 'save', set: finalSet },
    });

    return res.json({ success: true, message: 'সেট সংরক্ষিত হয়েছে।', set: savedSet });
  } catch (err: any) {
    return res.status(500).json({ error: 'সেট সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Delete flashcard set
app.delete('/api/admin/flashcards/set/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const setId = req.params.id;
    const data = loadFlashcardsFromDisk();
    const removedCards = data.cards.filter((c) => c.setId === setId);
    removedCards.forEach((c) => addTombstoneId('deletedFlashcardCardIds', c.id));
    addTombstoneId('deletedFlashcardSetIds', setId);
    data.sets = data.sets.filter((s) => s.id !== setId);
    data.cards = data.cards.filter((c) => c.setId !== setId);
    saveFlashcardsToDisk(data);

    await Promise.all([
      firebasePersistence.deleteDoc('flashcard_sets', setId),
      ...removedCards.map((c) => firebasePersistence.deleteDoc('flashcard_cards', c.id)),
    ]);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'flashcard_set', action: 'delete', id: setId },
    });

    return res.json({ success: true, message: 'সেট মুছে ফেলা হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'সেট মুছতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Save or update individual card
app.post('/api/admin/flashcards/card', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const card = req.body;
    if (!card || !card.question || !card.answer) {
      return res.status(400).json({ error: 'প্রশ্ন ও উত্তর উভয়ই আবশ্যক।' });
    }

    const data = loadFlashcardsFromDisk();
    const id = card.id || `fc_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const idx = data.cards.findIndex((c) => c.id === id);

    const savedCard = {
      ...card,
      id,
      question: String(card.question).trim(),
      answer: String(card.answer).trim(),
      isDeleted: false,
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth?.email || req.auth?.uid,
    };

    let finalCard = savedCard;
    if (idx >= 0) {
      data.cards[idx] = { ...data.cards[idx], ...savedCard };
      finalCard = data.cards[idx];
    } else {
      savedCard.createdAt = new Date().toISOString();
      data.cards.push(savedCard);
    }

    // Recalculate set card count
    const setIdx = data.sets.findIndex((s) => s.id === savedCard.setId);
    if (setIdx >= 0) {
      const activeCount = data.cards.filter(
        (c) => c.setId === savedCard.setId && !c.isDeleted && c.status === 'published'
      ).length;
      data.sets[setIdx].totalCards = activeCount;
      data.sets[setIdx].updatedAt = new Date().toISOString();
    }

    removeTombstoneId('deletedFlashcardCardIds', id);
    saveFlashcardsToDisk(data);
    await Promise.all([
      firebasePersistence.writeDoc('flashcard_cards', id, finalCard, true),
      setIdx >= 0
        ? firebasePersistence.writeDoc(
            'flashcard_sets',
            data.sets[setIdx].id,
            { totalCards: data.sets[setIdx].totalCards, updatedAt: data.sets[setIdx].updatedAt },
            true
          )
        : Promise.resolve(),
    ]);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'flashcard_card', action: 'save', card: finalCard },
    });

    return res.json({ success: true, message: 'কার্ড সংরক্ষিত হয়েছে।', card: savedCard });
  } catch (err: any) {
    return res.status(500).json({ error: 'কার্ড সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Delete card
app.delete('/api/admin/flashcards/card/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const cardId = req.params.id;
    const data = loadFlashcardsFromDisk();
    addTombstoneId('deletedFlashcardCardIds', cardId);
    const card = data.cards.find((c) => c.id === cardId);
    if (card) {
      card.isDeleted = true;
      card.updatedAt = new Date().toISOString();

      const setIdx = data.sets.findIndex((s) => s.id === card.setId);
      if (setIdx >= 0) {
        data.sets[setIdx].totalCards = data.cards.filter(
          (c) => c.setId === card.setId && !c.isDeleted && c.status === 'published'
        ).length;
      }
      saveFlashcardsToDisk(data);
      await Promise.all([
        firebasePersistence.writeDoc('flashcard_cards', cardId, { isDeleted: true, updatedAt: card.updatedAt }, true),
        setIdx >= 0
          ? firebasePersistence.writeDoc(
              'flashcard_sets',
              data.sets[setIdx].id,
              { totalCards: data.sets[setIdx].totalCards },
              true
            )
          : Promise.resolve(),
      ]);
    }

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'flashcard_card', action: 'delete', id: cardId },
    });

    return res.json({ success: true, message: 'কার্ড মুছে ফেলা হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'কার্ড মুছতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Reorder cards
app.post('/api/admin/flashcards/reorder', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { setId, orderedIds } = req.body || {};
    if (!setId || !Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'সেট আইডি ও আইডি তালিকা আবশ্যক।' });
    }

    const data = loadFlashcardsFromDisk();
    const touchedCards: any[] = [];
    orderedIds.forEach((id: string, idx: number) => {
      const c = data.cards.find((item) => item.id === id);
      if (c && c.setId === setId) {
        c.order = idx + 1;
        c.updatedAt = new Date().toISOString();
        touchedCards.push(c);
      }
    });

    saveFlashcardsToDisk(data);
    await Promise.all(
      touchedCards.map((c) =>
        firebasePersistence.writeDoc('flashcard_cards', c.id, { order: c.order, updatedAt: c.updatedAt }, true)
      )
    );

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'flashcard_card', action: 'reorder', setId },
    });

    return res.json({ success: true, message: 'কার্ডের ক্রম সংরক্ষিত হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্রম বিন্যাস করতে ব্যর্থ হয়েছে।' });
  }
});

// --- 2. Hub Tab Items Storage & API ---
function loadHomeTabItemsFromDisk(): any[] {
  try {
    if (fs.existsSync(HOME_TAB_ITEMS_FILE)) {
      const data = JSON.parse(fs.readFileSync(HOME_TAB_ITEMS_FILE, 'utf-8'));
      if (Array.isArray(data)) return data;
    }
  } catch (e) {
    console.warn('[HasibLearn Tab Items] Error reading from disk:', e);
  }
  return [];
}

function saveHomeTabItemsToDisk(items: any[]): void {
  try {
    atomicWriteFileSync(HOME_TAB_ITEMS_FILE, JSON.stringify(items, null, 2));
  } catch (e) {
    console.warn('[HasibLearn Tab Items] Error saving to disk:', e);
  }
}

// Public: Read tab items for category
app.get('/api/tab-items', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const { categoryId, tabType } = req.query;
    const tombstones = loadContentTombstones();
    const allItems = loadHomeTabItemsFromDisk();
    let hiddenScope = allItems;
    if (categoryId) hiddenScope = hiddenScope.filter((i) => i.categoryId === categoryId);
    if (tabType) hiddenScope = hiddenScope.filter((i) => i.tabType === tabType);
    const hiddenFromItems = hiddenScope.filter((i) => i.isDeleted || i.status !== 'published').map((i) => i.id);
    const hiddenIds = Array.from(new Set([...tombstones.deletedTabItemIds, ...hiddenFromItems]));

    let items = allItems.filter((i) => !i.isDeleted && i.status === 'published' && !tombstones.deletedTabItemIds.includes(i.id));
    if (categoryId) items = items.filter((i) => i.categoryId === categoryId);
    if (tabType) items = items.filter((i) => i.tabType === tabType);
    return res.json({ success: true, items, hiddenIds });
  } catch (err: any) {
    return res.status(500).json({ error: 'আইটেম পেতে সমস্যা হয়েছে।' });
  }
});

// Admin: Read all tab items including drafts
app.get('/api/admin/tab-items', requireAdmin, async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const { categoryId, tabType } = req.query;
    const tombstones = loadContentTombstones();
    let items = loadHomeTabItemsFromDisk().filter((i) => !i.isDeleted && !tombstones.deletedTabItemIds.includes(i.id));
    if (categoryId) items = items.filter((i) => i.categoryId === categoryId);
    if (tabType) items = items.filter((i) => i.tabType === tabType);
    return res.json({ success: true, items, hiddenIds: tombstones.deletedTabItemIds });
  } catch (err: any) {
    return res.status(500).json({ error: 'অ্যাডমিন আইটেম পেতে সমস্যা হয়েছে।' });
  }
});

// Admin: Save or update tab item
app.post('/api/admin/tab-items', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const item = req.body;
    if (!item || !item.titleBn) {
      return res.status(400).json({ error: 'আইটেমের শিরোনাম আবশ্যক।' });
    }

    const items = loadHomeTabItemsFromDisk();
    const id = item.id || `tab_item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const idx = items.findIndex((i) => i.id === id);

    const savedItem = {
      ...item,
      id,
      titleBn: String(item.titleBn).trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth?.email || req.auth?.uid,
    };

    let finalItem = savedItem;
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...savedItem };
      finalItem = items[idx];
    } else {
      savedItem.createdAt = new Date().toISOString();
      items.push(savedItem);
    }

    removeTombstoneId('deletedTabItemIds', id);
    saveHomeTabItemsToDisk(items);
    await firebasePersistence.writeDoc('home_tab_items', id, finalItem, true);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'tab_item', action: 'save', item: finalItem },
    });

    return res.json({ success: true, message: 'আইটেম সংরক্ষিত হয়েছে।', item: finalItem });
  } catch (err: any) {
    return res.status(500).json({ error: 'আইটেম সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Delete tab item
app.delete('/api/admin/tab-items/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const id = req.params.id;
    addTombstoneId('deletedTabItemIds', id);
    let items = loadHomeTabItemsFromDisk();
    items = items.filter((i) => i.id !== id);
    saveHomeTabItemsToDisk(items);
    await firebasePersistence.deleteDoc('home_tab_items', id);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'tab_item', action: 'delete', id },
    });

    return res.json({ success: true, message: 'আইটেম মুছে ফেলা হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'আইটেম মুছতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Reorder tab items
app.post('/api/admin/tab-items/reorder', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'আইডি তালিকা আবশ্যক।' });
    }

    const items = loadHomeTabItemsFromDisk();
    const touchedItems: any[] = [];
    orderedIds.forEach((id: string, idx: number) => {
      const item = items.find((i) => i.id === id);
      if (item) {
        item.order = idx + 1;
        item.serialBn = (idx + 1).toLocaleString('bn-BD');
        item.updatedAt = new Date().toISOString();
        touchedItems.push(item);
      }
    });

    saveHomeTabItemsToDisk(items);
    await Promise.all(
      touchedItems.map((it) =>
        firebasePersistence.writeDoc(
          'home_tab_items',
          it.id,
          { order: it.order, serialBn: it.serialBn, updatedAt: it.updatedAt },
          true
        )
      )
    );

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'tab_item', action: 'reorder' },
    });

    return res.json({ success: true, message: 'ক্রম বিন্যাস সংরক্ষিত হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্রম সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// --- 3. Notes & Handout PDF Center Storage & API ---
function loadNotesPdfFromDisk(): any[] {
  try {
    if (fs.existsSync(NOTES_PDF_FILE)) {
      const data = JSON.parse(fs.readFileSync(NOTES_PDF_FILE, 'utf-8'));
      if (Array.isArray(data)) return data;
    }
  } catch (e) {
    console.warn('[HasibLearn Notes PDF] Error reading from disk:', e);
  }
  return [];
}

function saveNotesPdfToDisk(notes: any[]): void {
  try {
    atomicWriteFileSync(NOTES_PDF_FILE, JSON.stringify(notes, null, 2));
  } catch (e) {
    console.warn('[HasibLearn Notes PDF] Error saving to disk:', e);
  }
}

// Public: Get published notes
app.get('/api/notes-pdf', async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const tombstones = loadContentTombstones();
    const allNotes = loadNotesPdfFromDisk();
    const hiddenFromNotes = allNotes.filter((n) => n.status === 'draft' || n.status === 'archived' || n.isDeleted).map((n) => n.id);
    const hiddenIds = Array.from(new Set([...tombstones.deletedNoteIds, ...hiddenFromNotes]));
    const notes = allNotes
      .filter((n) => n.status !== 'draft' && n.status !== 'archived' && !n.isDeleted && !tombstones.deletedNoteIds.includes(n.id))
      .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    return res.json({ success: true, notes, hiddenIds });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোট তালিকা পেতে সমস্যা হয়েছে।' });
  }
});

// Admin: Get all notes
app.get('/api/admin/notes-pdf', requireAdmin, async (req, res) => {
  try {
    await ensureFirebaseHydrated();
    const tombstones = loadContentTombstones();
    const notes = loadNotesPdfFromDisk()
      .filter((n) => !n.isDeleted && !tombstones.deletedNoteIds.includes(n.id))
      .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    return res.json({ success: true, notes, hiddenIds: tombstones.deletedNoteIds });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোট তালিকা পেতে সমস্যা হয়েছে।' });
  }
});

// Admin: Reorder notes PDF list
app.post('/api/admin/notes-pdf/reorder', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'অবৈধ ক্রম তালিকা।' });
    }
    const notes = loadNotesPdfFromDisk();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => {
      if (typeof id === 'string') orderMap.set(id, idx);
    });

    const updatedNotes = notes.map((n) => {
      if (n && n.id && orderMap.has(n.id)) {
        return { ...n, order: orderMap.get(n.id)!, updatedAt: new Date().toISOString() };
      }
      return n;
    });
    updatedNotes.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));

    saveNotesPdfToDisk(updatedNotes);
    await Promise.all(
      updatedNotes
        .filter((n) => n?.id && orderMap.has(n.id))
        .map((n) => firebasePersistence.writeDoc('notes_pdf', n.id, { order: n.order, updatedAt: n.updatedAt }, true))
    );

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'notes_pdf', action: 'reorder', orderedIds },
    });

    return res.json({ success: true, notes: updatedNotes });
  } catch (err: any) {
    return res.status(500).json({ error: 'ক্রম সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Save or update note PDF
app.post('/api/admin/notes-pdf', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const note = req.body;
    if (!note || !note.titleBn) {
      return res.status(400).json({ error: 'নোটের শিরোনাম আবশ্যক।' });
    }

    const notes = loadNotesPdfFromDisk();
    const id = note.id || `note_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const idx = notes.findIndex((n) => n.id === id);

    const savedNote = {
      ...note,
      id,
      titleBn: String(note.titleBn).trim(),
      order: typeof note.order === 'number' ? note.order : idx >= 0 && typeof notes[idx]?.order === 'number' ? notes[idx].order : notes.length,
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth?.email || req.auth?.uid,
    };

    const oldPdfUrl = idx >= 0 ? notes[idx]?.pdfDownloadUrl : undefined;

    let finalNote = savedNote;
    if (idx >= 0) {
      notes[idx] = { ...notes[idx], ...savedNote };
      finalNote = notes[idx];
    } else {
      savedNote.createdAt = new Date().toISOString();
      notes.push(savedNote);
    }

    removeTombstoneId('deletedNoteIds', id);
    saveNotesPdfToDisk(notes);
    await firebasePersistence.writeDoc('notes_pdf', id, finalNote, true);
    if (oldPdfUrl && oldPdfUrl !== finalNote.pdfDownloadUrl) {
      cleanupUnusedUploadFile(oldPdfUrl);
    }

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'notes_pdf', action: 'save', note: finalNote },
    });

    return res.json({ success: true, message: 'নোট সংরক্ষিত হয়েছে।', note: finalNote });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোট সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
  }
});

// Admin: Delete note PDF
app.delete('/api/admin/notes-pdf/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const id = req.params.id;
    addTombstoneId('deletedNoteIds', id);
    let notes = loadNotesPdfFromDisk();
    const deletedNote = notes.find((n) => n.id === id);
    notes = notes.filter((n) => n.id !== id);
    saveNotesPdfToDisk(notes);
    await firebasePersistence.deleteDoc('notes_pdf', id);
    if (deletedNote?.pdfDownloadUrl) {
      cleanupUnusedUploadFile(deletedNote.pdfDownloadUrl);
    }

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'notes_pdf', action: 'delete', id },
    });

    return res.json({ success: true, message: 'নোট মুছে ফেলা হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোট মুছতে ব্যর্থ হয়েছে।' });
  }
});

// ============================================================================
// 🌐 APP SOCIAL MEDIA LINKS (PUBLIC READ + ADMIN MANAGE)
// ============================================================================
const SOCIAL_LINKS_FILE = path.join(DATA_DIR, 'app_social_links.json');

const SOCIAL_LINKS_BACKUP_FILE = path.join(DATA_DIR, 'app_social_links.backup.json');

function loadSocialLinksFromDisk(): any[] {
  try {
    if (fs.existsSync(SOCIAL_LINKS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SOCIAL_LINKS_FILE, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  try {
    if (fs.existsSync(SOCIAL_LINKS_BACKUP_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SOCIAL_LINKS_BACKUP_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveSocialLinksToDisk(links: any[]): void {
  try {
    atomicWriteFileSync(SOCIAL_LINKS_FILE, JSON.stringify(links, null, 2));
    if (Array.isArray(links) && links.length > 0) {
      atomicWriteFileSync(SOCIAL_LINKS_BACKUP_FILE, JSON.stringify(links, null, 2));
    }
  } catch (e) {
    console.warn('[HasibLearn Social Links] Disk save error:', e);
  }
}

function isSafeExternalSocialUrl(raw: string): boolean {
  const val = String(raw || '').trim();
  if (!val) return false;
  if (/^(mailto:|tel:)/i.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeSocialUrl(platform: string, raw: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (platform === 'email' && !/^mailto:/i.test(val)) {
    const stripped = val.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stripped)) {
      return `mailto:${stripped}`;
    }
  }
  return val;
}

app.get('/api/settings/social-links', async (_req, res) => {
  try {
    await ensureFirebaseHydrated();
    const rawLinks = loadSocialLinksFromDisk();
    const links = rawLinks
      .filter((l) => l && typeof l === 'object' && l.url && isSafeExternalSocialUrl(l.url))
      .map((l, idx) => {
        const platform = l.platform === 'x' ? 'twitter' : l.platform || 'website';
        return {
          ...l,
          platform,
          url: normalizeSocialUrl(platform, l.url),
          handleOrDescBn: l.handleOrDescBn ?? l.handleText ?? '',
          enabled: l.enabled !== undefined ? Boolean(l.enabled) : l.isActive !== false,
          order: l.order ?? idx + 1,
        };
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return res.json({ success: true, links, explicitlyCleared: rawLinks.length === 0 });
  } catch {
    return res.status(500).json({ error: 'সোশ্যাল মিডিয়া লিংক লোড করতে ব্যর্থ হয়েছে।' });
  }
});

// Public Founder / Admin Profile Showcase (strictly sanitized: NO private email, phone, uid, or auth data)
app.get('/api/public/admin-profile', async (_req, res) => {
  try {
    await ensureFirebaseHydrated();
    let adminUser: StoredUser | null = null;
    try {
      adminUser = await findUserByAnyIdentifier({ uid: ADMIN_UID });
      if (!adminUser) {
        adminUser = await findUserByAnyIdentifier({ email: SUPER_ADMIN_EMAIL });
      }
      if (!adminUser) {
        const allUsers = await listAllUsersMerged();
        adminUser =
          allUsers.find(
            (u) =>
              u.uid === ADMIN_UID ||
              u.id === ADMIN_UID ||
              (u.email && u.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase())
          ) ||
          allUsers.find((u) => u.role === 'admin') ||
          null;
      }
    } catch {}

    const rawAvatar = String(adminUser?.photoURL || adminUser?.avatarUrl || '').trim();
    const safeAvatarUrl =
      rawAvatar &&
      (/^https?:\/\//i.test(rawAvatar) || rawAvatar.startsWith('/assets/') || rawAvatar.startsWith('data:image/'))
        ? rawAvatar
        : '';

    const socialLinks = loadSocialLinksFromDisk()
      .filter((l) => {
        if (!l || typeof l !== 'object' || !l.url || !isSafeExternalSocialUrl(l.url)) return false;
        return l.enabled !== undefined ? Boolean(l.enabled) : l.isActive !== false;
      })
      .map((l, idx) => {
        const platform = l.platform === 'x' ? 'twitter' : l.platform || 'website';
        return {
          id: String(l.id || `soc_${idx}`),
          platform,
          labelBn: String(l.labelBn || '').trim(),
          handleOrDescBn: String(l.handleOrDescBn ?? l.handleText ?? '').trim(),
          url: normalizeSocialUrl(platform, String(l.url || '').trim()),
          enabled: true,
          order: l.order ?? idx + 1,
        };
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    return res.json({
      success: true,
      profile: {
        name: String(adminUser?.name || 'Hasibur Rahman').trim() || 'Hasibur Rahman',
        avatarUrl: safeAvatarUrl,
        titleBn: String(adminUser?.teacherTitleBn || 'Founder & Lead Admin — Hasib Learn').trim(),
        bio: String(
          adminUser?.bio ||
            'শিক্ষার্থীদের জন্য সহজ, আধুনিক ও মানসম্মত ডিজিটাল শিক্ষা নিশ্চিত করতে Hasib Learn প্ল্যাটফর্ম পরিচালনা করছি।'
        ).trim(),
        institution: String(adminUser?.teacherInstitution || adminUser?.institution || 'Hasib Learn').trim(),
        district: String(adminUser?.district || '').trim(),
        country: String(adminUser?.country || 'Bangladesh').trim(),
        joinedDate: String(adminUser?.joinedDate || '২০২৫').trim(),
        isVerified: true,
        socialLinks,
      },
    });
  } catch {
    return res.status(500).json({ error: 'অ্যাডমিন প্রোফাইল লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/admin/settings/social-links', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { links } = req.body || {};
    if (!Array.isArray(links)) {
      return res.status(400).json({ error: 'সঠিক লিংক তালিকা প্রদান করুন।' });
    }

    const ALLOWED_PLATFORMS = new Set([
      'facebook',
      'youtube',
      'instagram',
      'telegram',
      'whatsapp',
      'messenger',
      'tiktok',
      'linkedin',
      'twitter',
      'x',
      'website',
      'email',
    ]);

    const cleaned: any[] = [];
    for (let i = 0; i < links.length; i++) {
      const item = links[i];
      if (!item || typeof item !== 'object') continue;
      const rawPlatform = String(item.platform || '').toLowerCase();
      const platform = ALLOWED_PLATFORMS.has(rawPlatform)
        ? rawPlatform === 'x'
          ? 'twitter'
          : rawPlatform
        : 'website';
      const labelBn = String(item.labelBn || '').trim().slice(0, 80);
      const handleOrDescBn = String(item.handleOrDescBn ?? item.handleText ?? '').trim().slice(0, 100);
      const url = normalizeSocialUrl(platform, String(item.url || '').trim());
      const enabled = item.enabled !== undefined ? Boolean(item.enabled) : item.isActive !== false;

      if (!labelBn || !isSafeExternalSocialUrl(url)) {
        return res.status(400).json({
          error: `অবৈধ লিংক: "${labelBn || platform}"-এর জন্য বৈধ http/https, mailto অথবা tel লিংক দিন।`,
        });
      }

      cleaned.push({
        id: String(item.id || `soc_${Date.now()}_${i}`).trim(),
        platform,
        labelBn,
        handleOrDescBn,
        handleText: handleOrDescBn,
        url,
        enabled,
        isActive: enabled,
        order: i + 1,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth?.email || req.auth?.uid,
      });
    }

    saveSocialLinksToDisk(cleaned);
    if (cleaned.length === 0) {
      try { atomicWriteFileSync(SOCIAL_LINKS_BACKUP_FILE, '[]'); } catch {}
    }
    await firebasePersistence.writeDoc(
      'appSettings',
      'social_links',
      { links: cleaned, explicitlyCleared: cleaned.length === 0, updatedAt: new Date().toISOString() },
      true
    );

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'social_links', links: cleaned, explicitlyCleared: cleaned.length === 0 },
    });

    return res.json({
      success: true,
      links: cleaned,
      explicitlyCleared: cleaned.length === 0,
      message: 'সোশ্যাল মিডিয়া লিংক সংরক্ষিত হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'সোশ্যাল মিডিয়া লিংক সংরক্ষণে ত্রুটি হয়েছে।' });
  }
});

// ============================================================================
// 💬 LIVE Q&A STUDY ROOM — MESSENGER STYLE GROUP CHAT (PERSISTENT + REALTIME)
// ============================================================================
const LIVE_QA_MESSAGES_FILE = path.join(DATA_DIR, 'live_qa_messages.json');

interface LiveQaMessageRecord {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  role: 'student' | 'teacher' | 'admin';
  text: string;
  replyToId?: string;
  replyToUser?: string;
  replyToText?: string;
  reactions?: Record<string, string[]>;
  createdAt: string;
}

function loadLiveQaMessages(): LiveQaMessageRecord[] {
  try {
    if (fs.existsSync(LIVE_QA_MESSAGES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LIVE_QA_MESSAGES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveLiveQaMessages(list: LiveQaMessageRecord[]): void {
  try {
    atomicWriteFileSync(LIVE_QA_MESSAGES_FILE, JSON.stringify(list.slice(-300), null, 2));
  } catch (e) {
    console.warn('[HasibLearn Live QA] Disk save error:', e);
  }
}

app.get('/api/study-room/live-qa/messages', async (_req, res) => {
  try {
    const messages = loadLiveQaMessages();
    return res.json({ success: true, messages });
  } catch {
    return res.status(500).json({ error: 'বার্তা লোড করতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/study-room/live-qa/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!text) return res.status(400).json({ error: 'বার্তা লিখুন।' });
    const uid = req.auth!.uid;
    const u = await findUserByAnyIdentifier({ uid });
    const emailLower = (req.auth!.email || '').toLowerCase();
    const isAdm = isAdminEmail(emailLower) || uid === ADMIN_UID || u?.role === 'admin';
    const isTch = u?.role === 'teacher';
    const msg: LiveQaMessageRecord = {
      id: `lqa_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      userId: uid,
      userName: String(req.body?.userName || u?.name || 'শিক্ষার্থী').trim().slice(0, 80),
      userAvatar: String(req.body?.userAvatar || u?.photoURL || u?.avatarUrl || '').trim(),
      role: isAdm ? 'admin' : isTch ? 'teacher' : 'student',
      text,
      ...(req.body?.replyToId ? { replyToId: String(req.body.replyToId) } : {}),
      ...(req.body?.replyToUser ? { replyToUser: String(req.body.replyToUser).slice(0, 80) } : {}),
      ...(req.body?.replyToText ? { replyToText: String(req.body.replyToText).slice(0, 180) } : {}),
      reactions: {},
      createdAt: new Date().toISOString(),
    };
    const next = [...loadLiveQaMessages(), msg].slice(-300);
    saveLiveQaMessages(next);
    firebasePersistence.writeDoc('live_qa_messages', msg.id, msg, true).catch(() => {});
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'live_qa_messages', action: 'message_added', message: msg },
    });
    return res.json({ success: true, message: msg });
  } catch {
    return res.status(500).json({ error: 'বার্তা পাঠাতে সমস্যা হয়েছে।' });
  }
});

app.post('/api/study-room/live-qa/messages/:id/react', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const msgId = req.params.id;
    const emoji = String(req.body?.emoji || '👍').trim().slice(0, 8);
    const uid = req.auth!.uid;
    const list = loadLiveQaMessages();
    const idx = list.findIndex((m) => m.id === msgId);
    if (idx === -1) return res.status(404).json({ error: 'বার্তাটি পাওয়া যায়নি।' });
    const reactions = { ...(list[idx].reactions || {}) };
    const existing = new Set<string>(Array.isArray(reactions[emoji]) ? reactions[emoji] : []);
    if (existing.has(uid)) existing.delete(uid);
    else existing.add(uid);
    if (existing.size > 0) reactions[emoji] = Array.from(existing);
    else delete reactions[emoji];
    list[idx] = { ...list[idx], reactions };
    saveLiveQaMessages(list);
    firebasePersistence.writeDoc('live_qa_messages', list[idx].id, list[idx], true).catch(() => {});
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'live_qa_messages', action: 'message_updated', message: list[idx] },
    });
    return res.json({ success: true, message: list[idx] });
  } catch {
    return res.status(500).json({ error: 'রিঅ্যাকশন সেভ হয়নি।' });
  }
});

app.delete('/api/admin/study-room/live-qa/messages/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const msgId = req.params.id;
    const next = loadLiveQaMessages().filter((m) => m.id !== msgId);
    saveLiveQaMessages(next);
    firebasePersistence.deleteDoc('live_qa_messages', msgId).catch(() => {});
    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'live_qa_messages', action: 'message_deleted', id: msgId },
    });
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: 'বার্তা মুছতে সমস্যা হয়েছে।' });
  }
});

// ============================================================================
// ⚙️ GLOBAL APP SETTINGS & ADMIN CUSTOMIZATION CONFIG (ALL SETTINGS EDITABLE)
// ============================================================================
const APP_GLOBAL_CONFIG_FILE = path.join(DATA_DIR, 'app_global_config.json');

interface AppGlobalConfig {
  appName: string;
  appTaglineBn: string;
  appVersion: string;
  releaseNotesBn: string;
  supportPhone: string;
  supportEmail: string;
  supportHoursBn: string;
  aboutVisionTitleBn: string;
  aboutVisionBn: string;
  aboutFooterBn: string;
  privacyBadgeBn: string;
  privacySummaryBn: string;
  defaults: {
    darkMode: boolean;
    language: string;
    fontSize: 'small' | 'medium' | 'large';
    wifiOnlyPdf: boolean;
    eyeComfortMode: boolean;
    focusMode: boolean;
    soundEffects: boolean;
    autoSaveExam: boolean;
    hapticFeedback: boolean;
    reduceMotion: boolean;
  };
  updatedAt?: string;
  updatedBy?: string;
}

const DEFAULT_APP_GLOBAL_CONFIG: AppGlobalConfig = {
  appName: 'Hasib Learn',
  appTaglineBn: 'সবার জন্য মানসম্মত ও নির্ভরযোগ্য শিক্ষা প্রযুক্তি',
  appVersion: '1.2.0',
  releaseNotesBn: 'অ্যাপের পারফরম্যান্স বৃদ্ধি ও বাগ ফিক্স করা হয়েছে। সমস্ত কন্টেন্ট ও ক্লাস স্বয়ংক্রিয়ভাবে লাইভ আপডেট হচ্ছে।',
  supportPhone: '+880 1700-000000',
  supportEmail: 'hasiblearnsupport@gmail.com',
  supportHoursBn: 'সকাল ৯:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত সাপোর্ট ওপেন',
  aboutVisionTitleBn: 'আমাদের ভিশন',
  aboutVisionBn: 'Hasib Learn বাংলাদেশের শিক্ষার্থীদের জন্য বোর্ড বই, প্রশ্নব্যাংক, বিষয়ভিত্তিক প্রস্তুতি, লাইভ স্টাডি রুম এবং মডেল টেস্টের সমন্বয়ে একটি সমন্বিত ডিজিটাল লার্নিং স্পেস প্রদান করে।',
  aboutFooterBn: '© 2026 Hasib Learn EduTech. সর্বস্বত্ব সংরক্ষিত।',
  privacyBadgeBn: 'Hasib Learn সম্পূর্ণভাবে শিক্ষার্থী-বান্ধব এবং কোনো ব্যবহারকারীর ব্যক্তিগত তথ্য অপব্যবহার বা বাণিজ্যিক উদ্দেশ্যে বিক্রয় করে না।',
  privacySummaryBn: 'আপনার অ্যাকাউন্ট, স্থায়ী রোল নম্বর ও পড়াশোনার রেকর্ড সর্বোচ্চ নিরাপত্তা ও এনক্রিপশনে সংরক্ষিত থাকে।',
  defaults: {
    darkMode: false,
    language: 'bn',
    fontSize: 'medium',
    wifiOnlyPdf: true,
    eyeComfortMode: false,
    focusMode: false,
    soundEffects: true,
    autoSaveExam: true,
    hapticFeedback: true,
    reduceMotion: false,
  },
};

function loadGlobalConfigFromDisk(): AppGlobalConfig {
  try {
    if (fs.existsSync(APP_GLOBAL_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(APP_GLOBAL_CONFIG_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_APP_GLOBAL_CONFIG,
          ...parsed,
          defaults: {
            ...DEFAULT_APP_GLOBAL_CONFIG.defaults,
            ...(parsed.defaults || {}),
          },
        };
      }
    }
  } catch {}
  return { ...DEFAULT_APP_GLOBAL_CONFIG, defaults: { ...DEFAULT_APP_GLOBAL_CONFIG.defaults } };
}

function saveGlobalConfigToDisk(cfg: any): void {
  try {
    const merged: AppGlobalConfig = {
      ...DEFAULT_APP_GLOBAL_CONFIG,
      ...(cfg && typeof cfg === 'object' ? cfg : {}),
      defaults: {
        ...DEFAULT_APP_GLOBAL_CONFIG.defaults,
        ...(cfg?.defaults && typeof cfg.defaults === 'object' ? cfg.defaults : {}),
      },
    };
    atomicWriteFileSync(APP_GLOBAL_CONFIG_FILE, JSON.stringify(merged, null, 2));
  } catch (e) {
    console.warn('[HasibLearn Global Config] Disk save error:', e);
  }
}

app.get('/api/settings/app-config', async (_req, res) => {
  try {
    await ensureFirebaseHydrated();
    const config = loadGlobalConfigFromDisk();
    return res.json({ success: true, config });
  } catch {
    return res.status(500).json({ error: 'অ্যাপ কনফিগারেশন লোড করতে ব্যর্থ হয়েছে।' });
  }
});

app.post('/api/admin/settings/app-config', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const prev = loadGlobalConfigFromDisk();
    const incomingFontSize = body?.defaults?.fontSize;
    const safeFontSize: 'small' | 'medium' | 'large' =
      incomingFontSize === 'small' || incomingFontSize === 'large' || incomingFontSize === 'medium'
        ? incomingFontSize
        : prev.defaults.fontSize;

    const updated: AppGlobalConfig = {
      appName: String(body.appName ?? prev.appName).trim().slice(0, 80) || prev.appName,
      appTaglineBn: String(body.appTaglineBn ?? prev.appTaglineBn).trim().slice(0, 200) || prev.appTaglineBn,
      appVersion: String(body.appVersion ?? prev.appVersion).trim().slice(0, 40) || prev.appVersion,
      releaseNotesBn: String(body.releaseNotesBn ?? prev.releaseNotesBn).trim().slice(0, 600) || prev.releaseNotesBn,
      supportPhone: String(body.supportPhone ?? prev.supportPhone).trim().slice(0, 50),
      supportEmail: String(body.supportEmail ?? prev.supportEmail).trim().slice(0, 120),
      supportHoursBn: String(body.supportHoursBn ?? prev.supportHoursBn).trim().slice(0, 160),
      aboutVisionTitleBn: String(body.aboutVisionTitleBn ?? prev.aboutVisionTitleBn).trim().slice(0, 100),
      aboutVisionBn: String(body.aboutVisionBn ?? prev.aboutVisionBn).trim().slice(0, 800),
      aboutFooterBn: String(body.aboutFooterBn ?? prev.aboutFooterBn).trim().slice(0, 160),
      privacyBadgeBn: String(body.privacyBadgeBn ?? prev.privacyBadgeBn).trim().slice(0, 400),
      privacySummaryBn: String(body.privacySummaryBn ?? prev.privacySummaryBn).trim().slice(0, 800),
      defaults: {
        darkMode: body?.defaults?.darkMode !== undefined ? Boolean(body.defaults.darkMode) : prev.defaults.darkMode,
        language: String(body?.defaults?.language ?? prev.defaults.language).trim().slice(0, 20) || 'bn',
        fontSize: safeFontSize,
        wifiOnlyPdf: body?.defaults?.wifiOnlyPdf !== undefined ? Boolean(body.defaults.wifiOnlyPdf) : prev.defaults.wifiOnlyPdf,
        eyeComfortMode: body?.defaults?.eyeComfortMode !== undefined ? Boolean(body.defaults.eyeComfortMode) : prev.defaults.eyeComfortMode,
        focusMode: body?.defaults?.focusMode !== undefined ? Boolean(body.defaults.focusMode) : prev.defaults.focusMode,
        soundEffects: body?.defaults?.soundEffects !== undefined ? Boolean(body.defaults.soundEffects) : prev.defaults.soundEffects,
        autoSaveExam: body?.defaults?.autoSaveExam !== undefined ? Boolean(body.defaults.autoSaveExam) : prev.defaults.autoSaveExam,
        hapticFeedback: body?.defaults?.hapticFeedback !== undefined ? Boolean(body.defaults.hapticFeedback) : prev.defaults.hapticFeedback,
        reduceMotion: body?.defaults?.reduceMotion !== undefined ? Boolean(body.defaults.reduceMotion) : prev.defaults.reduceMotion,
      },
      updatedAt: new Date().toISOString(),
      updatedBy: req.auth?.email || req.auth?.uid,
    };

    saveGlobalConfigToDisk(updated);
    await firebasePersistence.writeDoc('appSettings', 'global_config', updated, true);

    const prevVer = loadAppVersionConfig();
    const syncedVer: AppVersionConfig = {
      ...prevVer,
      currentNativeVersion: updated.appVersion,
      latestNativeVersion: updated.appVersion,
      releaseNotesBn: updated.releaseNotesBn,
      lastUpdatedAt: updated.updatedAt!,
      contentSyncActive: true,
    };
    saveAppVersionConfig(syncedVer);
    await firebasePersistence.writeDoc('appSettings', 'version_config', syncedVer, true);

    broadcastLiveAppUpdate({
      type: 'content_updated',
      payload: { entity: 'app_config', config: updated },
    });

    return res.json({ success: true, config: updated, message: 'সকল সেটিংস কনফিগারেশন সংরক্ষিত হয়েছে।' });
  } catch (err: any) {
    return res.status(500).json({ error: 'সেটিংস কনফিগারেশন সংরক্ষণে ত্রুটি হয়েছে।' });
  }
});

// 13. Secure Email OTP Generation & Delivery API
app.post('/api/auth/send-email-otp', async (req, res) => {
  try {
    const { email, type } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'সঠিক এবং বৈধ ইমেইল এড্রেস প্রদান করুন',
        message: 'সঠিক এবং বৈধ ইমেইল এড্রেস প্রদান করুন',
      });
    }

    const otpType = type === 'forgot_password' ? 'forgot_password' : 'signup';

    // Enforce multi-instance persistent rate limits and 60s cooldown
    const rateCheck = await checkAndApplyOtpRateLimits('email_verify', cleanEmail);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        message: rateCheck.error,
      });
    }

    // Generate 6-digit cryptographically secure numeric OTP
    const code = crypto.randomInt(100000, 1000000).toString();

    // Dispatch real email via SMTP / Resend
    const emailResult = await sendOtpEmail(cleanEmail, code, otpType);

    // Email delivery is MANDATORY: If email cannot be delivered or SMTP is unconfigured, reject and DO NOT start OTP session
    if (!emailResult.sent) {
      return res.status(400).json({
        success: false,
        error: emailResult.error || 'OTP পাঠানো সম্ভব হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
        message: emailResult.error || 'OTP পাঠানো সম্ভব হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
    }

    // Persist OTP session authoritatively in persistent store
    await createAndPersistOtpSession({
      purpose: 'email_verify',
      identifier: cleanEmail,
      method: 'email',
      code,
    });

    console.log(`[HasibLearn OTP Engine] OTP email dispatched to ${maskIdentifier(cleanEmail)}`);

    return res.status(200).json({
      success: true,
      message: 'আপনার ইমেইলে ৬ সংখ্যার OTP পাঠানো হয়েছে।',
      expiresInSeconds: 300,
      emailDelivery: {
        channel: 'email',
        purpose: otpType,
        recipientMasked: maskIdentifier(cleanEmail),
        senderName: 'Hasib Learn',
        senderEmail: emailResult.senderEmail || 'hasiblearnsupport@gmail.com',
        subject: emailResult.subject || 'Hasib Learn — ভেরিফিকেশন ওটিপি (OTP) কোড',
        referenceId: emailResult.referenceId || '',
        sentTimeDhaka: emailResult.sentTimeDhaka || '',
        headingText: emailResult.headingText || '',
        subtitleText: emailResult.subtitleText || '',
        expiryText: '৫ মিনিট',
        provider: emailResult.provider || 'email_service',
        messageId: emailResult.messageId,
        deliveredAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Send email OTP error:', err);
    const errMsg = err?.message || 'OTP পাঠানো সম্ভব হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// Safe Email / Brevo / SMTP diagnostics endpoint (Zero credentials exposed)
app.get('/api/auth/smtp-health', async (req, res) => {
  const brevoKey = (process.env.BREVO_API_KEY || process.env.SIB_API_KEY || '').trim();
  const brevoApiKeyConfigured = Boolean(brevoKey);
  const brevoSenderParsed = parseEmailSender(
    process.env.BREVO_FROM_EMAIL || process.env.BREVO_SENDER_EMAIL,
    'hasiblearnsupport@gmail.com'
  );
  const brevoFromConfigured = Boolean(process.env.BREVO_FROM_EMAIL || process.env.BREVO_SENDER_EMAIL);

  const resendApiKeyConfigured = Boolean(process.env.RESEND_API_KEY);
  const resendFromConfigured = Boolean(process.env.RESEND_FROM_EMAIL);
  const sendgridApiKeyConfigured = Boolean(process.env.SENDGRID_API_KEY);

  const hostConfigured = Boolean(process.env.SMTP_HOST);
  const portConfigured = Boolean(process.env.SMTP_PORT);
  const userConfigured = Boolean(process.env.SMTP_USER);
  const passConfigured = Boolean(process.env.SMTP_PASS || process.env.SMTP_PASSWORD);
  const fromConfigured = Boolean(process.env.SMTP_FROM);
  const isSmtpConfigured = userConfigured && passConfigured;

  const baseConfigSnapshot = {
    BREVO_API_KEY: brevoApiKeyConfigured ? 'configured' : 'missing',
    BREVO_FROM_EMAIL: brevoFromConfigured ? brevoSenderParsed.email : `default:${brevoSenderParsed.email}`,
    RESEND_API_KEY: resendApiKeyConfigured ? 'configured' : 'missing',
    RESEND_FROM_EMAIL: resendFromConfigured ? 'configured' : 'missing',
    SENDGRID_API_KEY: sendgridApiKeyConfigured ? 'configured' : 'missing',
    SMTP_HOST: hostConfigured ? 'configured' : 'missing',
    SMTP_PORT: portConfigured ? 'configured' : 'missing',
    SMTP_USER: userConfigured ? 'configured' : 'missing',
    SMTP_PASS: passConfigured ? 'configured' : 'missing',
    SMTP_FROM: fromConfigured ? 'configured' : 'missing',
  };

  let brevoInfo: {
    status: 'connected' | 'warning' | 'error' | 'not_configured';
    senderEmail: string;
    senderVerified: boolean | null;
    supportSenderVerified: boolean | null;
    message: string;
  } = {
    status: 'not_configured',
    senderEmail: brevoSenderParsed.email,
    senderVerified: null,
    supportSenderVerified: null,
    message: 'BREVO_API_KEY not configured.',
  };

  // 1. Primary Cloud Provider: Brevo HTTPS API
  if (brevoApiKeyConfigured) {
    brevoInfo.status = 'connected';
    brevoInfo.message = `Brevo HTTPS API configured (sender: ${brevoSenderParsed.email}).`;

    if (req.query.probe !== 'false') {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 4500);
        const senderRes = await fetch('https://api.brevo.com/v3/senders', {
          method: 'GET',
          headers: { 'api-key': brevoKey, Accept: 'application/json' },
          signal: controller.signal,
        });
        clearTimeout(t);
        const senderJson = (await senderRes.json().catch(() => ({}))) as {
          senders?: Array<{ email?: string; active?: boolean }>;
          message?: string;
        };

        if (senderRes.ok) {
          const list = Array.isArray(senderJson?.senders) ? senderJson.senders : [];
          const matched = list.find(
            (s) => String(s?.email || '').trim().toLowerCase() === brevoSenderParsed.email.toLowerCase()
          );
          const supportMatched = list.find(
            (s) => String(s?.email || '').trim().toLowerCase() === 'hasiblearnsupport@gmail.com'
          );
          brevoInfo.senderVerified = Boolean(matched && matched.active !== false);
          brevoInfo.supportSenderVerified = Boolean(supportMatched && supportMatched.active !== false);

          if (brevoInfo.senderVerified) {
            brevoInfo.status = 'connected';
            brevoInfo.message = `Brevo API key valid & sender "${brevoSenderParsed.email}" is verified/active.`;
          } else {
            brevoInfo.status = 'warning';
            brevoInfo.message = `Brevo API key valid, but sender "${brevoSenderParsed.email}" was not found active in Brevo Senders.`;
          }
        } else {
          const detailText = String(senderJson?.message || '').trim().slice(0, 140);
          if (senderRes.status === 403 && detailText.toLowerCase().includes('not authorized for resource')) {
            brevoInfo.status = 'warning';
            brevoInfo.message = `Brevo API key is scoped (no read access to /v3/senders); transactional /v3/smtp/email ready with sender "${brevoSenderParsed.email}".`;
          } else if (senderRes.status === 401 || senderRes.status === 403) {
            brevoInfo.status = 'error';
            brevoInfo.message = `Brevo API rejected (HTTP ${senderRes.status})${detailText ? `: ${detailText}` : ''}`;
          } else {
            brevoInfo.status = 'warning';
            brevoInfo.message = `Brevo configured, sender probe returned HTTP ${senderRes.status}${detailText ? `: ${detailText}` : ''}`;
          }
        }
      } catch (probeErr: any) {
        brevoInfo.status = 'warning';
        brevoInfo.message = `Brevo configured, live sender probe unavailable (${probeErr?.name === 'AbortError' ? 'timeout' : 'network'}).`;
      }
    }

    if (brevoInfo.status === 'connected') {
      return res.json({
        status: brevoInfo.status,
        activeProvider: 'brevo_https',
        senderEmail: brevoInfo.senderEmail,
        senderVerified: brevoInfo.senderVerified,
        supportSenderVerified: brevoInfo.supportSenderVerified,
        message: brevoInfo.message,
        lastDispatch: lastEmailDispatchMeta,
        providers: { brevo: brevoInfo },
        config: baseConfigSnapshot,
      });
    }
  }

  // 2. Fallback / Companion checks if Brevo is warning, errored, or missing
  let smtpStatus: 'connected' | 'error' | 'not_configured' = 'not_configured';
  let smtpMessage = 'SMTP credentials missing.';
  if (isSmtpConfigured) {
    const transporter = getMailTransporter();
    if (transporter) {
      try {
        await transporter.verify();
        smtpStatus = 'connected';
        smtpMessage = 'SMTP server connection and authentication verified successfully.';
      } catch (err: any) {
        smtpStatus = 'error';
        smtpMessage = err?.code || 'SMTP connection verification failed.';
      }
    }
  }

  if (brevoInfo.status === 'warning') {
    return res.json({
      status: 'connected',
      activeProvider: 'brevo_https',
      senderEmail: brevoInfo.senderEmail,
      senderVerified: brevoInfo.senderVerified,
      supportSenderVerified: brevoInfo.supportSenderVerified,
      message: brevoInfo.message,
      lastDispatch: lastEmailDispatchMeta,
      providers: {
        brevo: brevoInfo,
        smtp: { status: smtpStatus, message: smtpMessage },
      },
      config: baseConfigSnapshot,
    });
  }

  if (smtpStatus === 'connected') {
    return res.json({
      status: 'connected',
      activeProvider: 'nodemailer_smtp',
      senderEmail: brevoInfo.senderEmail,
      senderVerified: brevoInfo.senderVerified,
      supportSenderVerified: brevoInfo.supportSenderVerified,
      message: brevoApiKeyConfigured
        ? `${smtpMessage} (Note: Primary Brevo failed: ${brevoInfo.message})`
        : smtpMessage,
      lastDispatch: lastEmailDispatchMeta,
      providers: {
        brevo: brevoInfo,
        smtp: { status: smtpStatus, message: smtpMessage },
      },
      config: baseConfigSnapshot,
    });
  }

  if (resendApiKeyConfigured) {
    const key = (process.env.RESEND_API_KEY || '').trim();
    const resendOk = key.startsWith('re_');
    return res.json({
      status: resendOk ? 'connected' : 'warning',
      activeProvider: 'resend_https',
      senderEmail: brevoInfo.senderEmail,
      message: resendOk
        ? `Resend HTTPS API configured.${brevoApiKeyConfigured ? ` (Brevo error: ${brevoInfo.message})` : ''}`
        : 'RESEND_API_KEY does not start with standard prefix "re_".',
      lastDispatch: lastEmailDispatchMeta,
      providers: {
        brevo: brevoInfo,
        smtp: { status: smtpStatus, message: smtpMessage },
      },
      config: baseConfigSnapshot,
    });
  }

  return res.json({
    status: brevoApiKeyConfigured ? brevoInfo.status : isSmtpConfigured ? smtpStatus : 'not_configured',
    activeProvider: brevoApiKeyConfigured ? 'brevo_https' : isSmtpConfigured ? 'nodemailer_smtp' : sendgridApiKeyConfigured ? 'sendgrid_https' : 'none',
    senderEmail: brevoInfo.senderEmail,
    senderVerified: brevoInfo.senderVerified,
    supportSenderVerified: brevoInfo.supportSenderVerified,
    message: brevoApiKeyConfigured
      ? brevoInfo.message
      : isSmtpConfigured
      ? smtpMessage
      : 'Neither BREVO_API_KEY, RESEND_API_KEY, SENDGRID_API_KEY, nor SMTP credentials configured in server environment.',
    lastDispatch: lastEmailDispatchMeta,
    providers: {
      brevo: brevoInfo,
      smtp: { status: smtpStatus, message: smtpMessage },
    },
    config: baseConfigSnapshot,
  });
});

// 14. Secure Email OTP Verification API
app.post('/api/auth/verify-email-otp', async (req, res) => {
  try {
    const { email, code, type } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanCode = (code || '').trim();

    if (!cleanEmail || !cleanCode) {
      return res.status(400).json({
        success: false,
        error: 'ইমেইল এবং ওটিপি কোড উভয়ই প্রদান করুন।',
        message: 'ইমেইল এবং ওটিপি কোড উভয়ই প্রদান করুন।',
      });
    }

    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'email_verify',
      identifier: cleanEmail,
      code: cleanCode,
      markVerifiedOnly: true,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    return res.status(200).json({
      success: true,
      verified: true,
      verificationToken: verification.verificationToken,
      message: 'ওটিপি সফলভাবে ভেরিফাই হয়েছে!',
    });
  } catch (err: any) {
    console.error('Verify email OTP error:', err);
    const errMsg = err?.message || 'ওটিপি যাচাই করতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// ============================================================================
// HASIBLEARN SECURE OTP, DIRECT SIGNUP & PERMANENT ROLL NUMBER AUTHENTICATION
// ============================================================================

// Feature Toggle: Mandatory OTP authentication is active for both Sign Up and Login by default.
// Set ENABLE_OTP_AUTH=false in environment only to explicitly pause OTP verification.
const SIGNUP_OTP_ENABLED = process.env.ENABLE_OTP_AUTH !== 'false';

// Concurrent duplicate signup guard (prevents race-condition double account creation per email/phone)
const inFlightSignupLocks = new Set<string>();

async function checkEmailAndPhoneAvailability(
  cleanEmail: string,
  cleanPhone: string
): Promise<{ available: boolean; field?: 'email' | 'phone'; message?: string }> {
  if (cleanEmail) {
    const existingByEmail = await findUserByIdentifierStrict(cleanEmail, 'email');
    if (existingByEmail) {
      return {
        available: false,
        field: 'email',
        message: 'An account already exists with this email address. Only one account is allowed per email.',
      };
    }
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      try {
        const fbUser = await adminAuth.getUserByEmail(cleanEmail.toLowerCase());
        if (fbUser) {
          const providerNames = (fbUser.providerData || [])
            .map((p) => {
              if (p?.providerId === 'google.com') return 'Google';
              if (p?.providerId === 'facebook.com') return 'Facebook';
              if (p?.providerId === 'github.com') return 'GitHub';
              return '';
            })
            .filter(Boolean);
          const hasPasswordProvider = (fbUser.providerData || []).some((p) => p?.providerId === 'password');
          const msg =
            !hasPasswordProvider && providerNames.length > 0
              ? `An account already exists with this email via ${providerNames.join(' / ')}. Please sign in using ${providerNames[0]} below.`
              : 'An account already exists with this email address. Only one account is allowed per email.';
          return {
            available: false,
            field: 'email',
            message: msg,
          };
        }
      } catch (err: any) {
        if (err?.code && err.code !== 'auth/user-not-found') {
          console.warn('[HasibLearn Uniqueness Check] Firebase Auth email lookup notice:', err?.message);
        }
      }
    }
  }

  if (cleanPhone) {
    const existingByPhone = await findUserByIdentifierStrict(cleanPhone, 'phone');
    if (existingByPhone) {
      return {
        available: false,
        field: 'phone',
        message: 'An account already exists with this mobile number. Only one account is allowed per mobile number.',
      };
    }
  }

  return { available: true };
}

// 0. Direct Email OR Phone + Strong Password Signup (Active while SIGNUP_OTP_ENABLED === false)
app.post('/api/auth/signup-direct', async (req, res) => {
  const lockKeys: string[] = [];
  try {
    if (SIGNUP_OTP_ENABLED) {
      return res.status(403).json({
        success: false,
        error: 'OTP verification is currently required for registration.',
        message: 'OTP verification is currently required for registration.',
      });
    }

    const {
      name,
      password,
      email,
      phone,
      classLevel,
      targetExam,
      institution,
      photoURL,
      avatarUrl,
      dateOfBirth,
      department,
      preferredSubjects,
      preferredLanguage,
      learningGoal,
      gender,
    } = req.body || {};

    const cleanName = cleanInvisibleChars(typeof name === 'string' ? name : '').trim();
    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your full name (at least 2 characters).',
        message: 'Please enter your full name (at least 2 characters).',
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Please enter a password.',
        message: 'Please enter a password.',
      });
    }

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        error: pwdCheck.error,
        message: pwdCheck.error,
      });
    }

    const cleanEmail = typeof email === 'string' && email.trim() ? normalizeEmail(email) : '';
    const cleanPhone = typeof phone === 'string' && phone.trim() ? normalizePhoneNumber(phone) : '';

    if (!cleanEmail && !cleanPhone) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an email address or a mobile number (or both).',
        message: 'Please provide an email address or a mobile number (or both).',
      });
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid email address.',
        message: 'Please enter a valid email address.',
      });
    }

    if (cleanPhone && !/^\+8801[3-9]\d{8}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX).',
        message: 'Please enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX).',
      });
    }

    // Acquire per-email and per-phone locks to guarantee strictly 1 account per email & per phone
    if (cleanEmail) {
      const k = `email:${cleanEmail}`;
      if (inFlightSignupLocks.has(k)) {
        return res.status(409).json({
          success: false,
          error: 'An account creation with this email address is already in progress.',
          message: 'An account creation with this email address is already in progress.',
        });
      }
      inFlightSignupLocks.add(k);
      lockKeys.push(k);
    }
    if (cleanPhone) {
      const k = `phone:${cleanPhone}`;
      if (inFlightSignupLocks.has(k)) {
        return res.status(409).json({
          success: false,
          error: 'An account creation with this mobile number is already in progress.',
          message: 'An account creation with this mobile number is already in progress.',
        });
      }
      inFlightSignupLocks.add(k);
      lockKeys.push(k);
    }

    // Strict uniqueness check across BOTH email and phone
    const availability = await checkEmailAndPhoneAvailability(cleanEmail, cleanPhone);
    if (!availability.available) {
      return res.status(409).json({
        success: false,
        error: availability.message,
        message: availability.message,
      });
    }

    // Rate limit protection
    const rateCheck = await checkAndApplyOtpRateLimits('signup', cleanEmail || cleanPhone);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error || 'Too many signup attempts. Please wait a moment and try again.',
        message: rateCheck.error || 'Too many signup attempts. Please wait a moment and try again.',
      });
    }

    const newUid = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const adminFs = getAdminFirestore();

    // Permanent Unique Roll Number Allocation (Server-Authoritative Only)
    let cleanRoll = '';
    if (adminFs) {
      try {
        cleanRoll = await allocateAndReserveRollNumber(adminFs, newUid);
      } catch (allocErr: any) {
        return res.status(400).json({
          success: false,
          error: allocErr.message || 'Failed to allocate permanent Roll Number.',
          message: allocErr.message || 'Failed to allocate permanent Roll Number.',
        });
      }
    } else {
      cleanRoll = await getNextUniqueRollNumber();
    }

    const { hash: passwordHash, salt: passwordSalt } = hashPassword(password);
    const isAdminAcct = isAdminEmail(cleanEmail);
    const nowIso = new Date().toISOString();

    const cleanGender = (gender || '').trim();
    const resolvedDirectAvatar =
      (typeof photoURL === 'string' && photoURL.trim()) ||
      (typeof avatarUrl === 'string' && avatarUrl.trim()) ||
      getDefaultAvatarForGenderServer(cleanGender, cleanName || cleanEmail || cleanPhone);

    const newUser: StoredUser = {
      id: newUid,
      uid: newUid,
      rollNumber: cleanRoll,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      phoneNumber: cleanPhone,
      photoURL: resolvedDirectAvatar,
      avatarUrl: resolvedDirectAvatar,
      dateOfBirth: (dateOfBirth || '').trim(),
      gender: cleanGender,
      department: (department || '').trim(),
      preferredSubjects: Array.isArray(preferredSubjects) ? preferredSubjects : [],
      preferredLanguage: preferredLanguage || 'English',
      learningGoal: (learningGoal || '').trim(),
      role: isAdminAcct ? 'admin' : 'student',
      provider: 'password',
      classLevel: classLevel || 'HSC 2026',
      targetExam: targetExam || 'HSC 2026',
      institution: (institution || '').trim(),
      isPremium: isAdminAcct,
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
      passwordHash,
      passwordSalt,
    };

    if (adminFs) {
      try {
        const firestoreProfile: Record<string, any> = {
          ...newUser,
          password_hash: passwordHash,
          password_salt: passwordSalt,
        };
        await adminFs.collection('users').doc(newUid).set(firestoreProfile, { merge: true });
        await adminFs.collection('roll_registry').doc(cleanRoll).set({
          uid: newUid,
          rollNumber: cleanRoll,
          createdAt: nowIso,
        }, { merge: true });
        console.log(`[HasibLearn Registration] Direct signup profile saved atomically for UID: ${newUid} (Roll: ${cleanRoll})`);
      } catch (fsErr: any) {
        console.error('[HasibLearn Registration] Direct signup Firestore write failed:', fsErr);
        if (isProduction()) {
          return res.status(500).json({
            success: false,
            error: 'Failed to save your account profile. Please try again.',
            message: 'Failed to save your account profile. Please try again.',
          });
        }
      }
    } else if (isProduction()) {
      return res.status(500).json({
        success: false,
        error: 'Server database connection unavailable. Account could not be created.',
        message: 'Server database connection unavailable. Account could not be created.',
      });
    }

    let customToken: string | undefined = undefined;
    const adminAuth = getAdminAuth();
    if (adminAuth && cleanEmail) {
      try {
        await adminAuth.createUser({
          uid: newUid,
          email: cleanEmail,
          password: password,
          displayName: newUser.name,
        });
      } catch (fbAuthErr: any) {
        console.warn('[HasibLearn Registration] Firebase Auth createUser notice:', fbAuthErr?.message);
      }
    }
    if (adminAuth && newUid) {
      try {
        customToken = await adminAuth.createCustomToken(newUid, {
          role: newUser.role,
          rollNumber: newUser.rollNumber,
        });
      } catch {}
    }

    if (!isProduction()) {
      const users = getStoredUsers();
      users.push(newUser);
      saveStoredUsers(users);
    }

    invalidateUserLookupCaches(newUser);
    cacheUserLookup(newUser);

    console.log(`[HasibLearn Registration] Direct account created: ${newUser.name} (Roll: ${cleanRoll})`);

    const authToken = generateServerAuthToken(newUser);

    return res.status(200).json({
      success: true,
      user: sanitizeUserForResponse(newUser),
      rollNumber: cleanRoll,
      authToken,
      customToken,
      message: 'Account created successfully!',
    });
  } catch (err: any) {
    console.error('Direct signup error:', err);
    const errMsg = err?.message || 'Failed to create account. Please try again.';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  } finally {
    for (const k of lockKeys) {
      inFlightSignupLocks.delete(k);
    }
  }
});

// 1. Request Signup OTP (Email/Phone + Password with pre-checks)
app.post('/api/auth/otp/request-signup-otp', async (req, res) => {
  try {
    const { method, identifier, password } = req.body || {};
    // Note: Client is strictly prohibited from selecting or supplying a roll number.
    // Any rollNumber passed in req.body is completely ignored to preserve authoritative server allocation.

    // 2. Method and Identifier checks
    if (!method || !identifier) {
      return res.status(400).json({
        success: false,
        error: 'Method (Email/Phone) and identifier are both required.',
        message: 'Method (Email/Phone) and identifier are both required.',
      });
    }

    // 3. Password is STRICTLY REQUIRED
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Please enter a password.',
        message: 'Please enter a password.',
      });
    }

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        error: pwdCheck.error,
        message: pwdCheck.error,
      });
    }

    const cleanMethod = method === 'phone' ? 'phone' : 'email';
    let cleanId = '';

    if (cleanMethod === 'email') {
      cleanId = normalizeEmail(identifier);
      if (!cleanId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid email address.',
          message: 'Please enter a valid email address.',
        });
      }
    } else {
      cleanId = normalizePhoneNumber(identifier);
      if (!cleanId || !/^\+8801[3-9]\d{8}$/.test(cleanId)) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX).',
          message: 'Please enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX).',
        });
      }
    }

    // Check if an account already exists with this email or phone
    const availability = await checkEmailAndPhoneAvailability(
      cleanMethod === 'email' ? cleanId : '',
      cleanMethod === 'phone' ? cleanId : ''
    );
    if (!availability.available) {
      return res.status(409).json({
        success: false,
        error: availability.message,
        message: availability.message,
      });
    }

    // Enforce multi-instance persistent rate limits and 60s cooldown
    const rateCheck = await checkAndApplyOtpRateLimits('signup', cleanId);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        message: rateCheck.error,
      });
    }

    // Generate 6-digit cryptographically secure OTP
    const code = crypto.randomInt(100000, 1000000).toString();

    // Dispatch OTP
    const dispatchResult = await dispatchAuthOtp(cleanId, cleanMethod, code, 'signup');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
        message: dispatchResult.message,
      });
    }

    // Save session in multi-instance persistent store with automatic resend invalidation
    await createAndPersistOtpSession({
      purpose: 'signup',
      identifier: cleanId,
      method: cleanMethod,
      code,
    });

    console.log(`[HasibLearn OTP Engine] Signup OTP dispatched to ${maskIdentifier(cleanId)} (${cleanMethod})`);

    return res.status(200).json({
      success: true,
      message: dispatchResult.message,
      expiresInSeconds: 300,
      ...(dispatchResult.emailDelivery ? { emailDelivery: dispatchResult.emailDelivery } : {}),
    });
  } catch (err: any) {
    console.error('Request signup OTP error:', err);
    const errMsg = err?.message || 'Failed to send OTP code. Please try again shortly.';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 2. Verify Signup OTP & Assign Permanent Unique Roll Number with Password Hashing
app.post('/api/auth/otp/verify-signup', async (req, res) => {
  try {
    const {
      rollNumber,
      method,
      identifier,
      code,
      name,
      password,
      classLevel,
      targetExam,
      institution,
      photoURL,
      avatarUrl,
      dateOfBirth,
      department,
      preferredSubjects,
      preferredLanguage,
      learningGoal,
      gender,
      email,
      phone,
    } = req.body || {};

    if (!identifier || !code || !password) {
      return res.status(400).json({
        success: false,
        error: 'Identifier, OTP code, and password are all required.',
        message: 'Identifier, OTP code, and password are all required.',
      });
    }

    // Password strength check
    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        error: pwdCheck.error,
        message: pwdCheck.error,
      });
    }

    const cleanMethod = method === 'phone' ? 'phone' : 'email';
    const cleanId = cleanMethod === 'email' ? normalizeEmail(identifier) : normalizePhoneNumber(identifier);
    const cleanCode = (code || '').trim();

    // Atomic OTP Verification and One-Time Consumption
    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'signup',
      identifier: cleanId,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    const resolvedEmail = cleanMethod === 'email' ? cleanId : (email ? normalizeEmail(email) : '');
    const resolvedPhone = cleanMethod === 'phone' ? cleanId : (phone ? normalizePhoneNumber(phone) : '');
    const otpDocId = computeOtpDocId('signup', cleanId);

    // Authoritative check: verify BOTH Email and Phone are not already taken
    const availability = await checkEmailAndPhoneAvailability(resolvedEmail, resolvedPhone);
    if (!availability.available) {
      await removeOtpSession(otpDocId);
      return res.status(409).json({
        success: false,
        error: availability.message,
        message: availability.message,
      });
    }

    const newUid = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const adminFs = getAdminFirestore();

    // Permanent Unique Roll Number Allocation via Atomic Registry Reservation (Server-Authoritative Only)
    // Any client-supplied roll number is strictly ignored to guarantee uniqueness and prevent tampering.
    let cleanRoll = '';
    if (adminFs) {
      try {
        cleanRoll = await allocateAndReserveRollNumber(adminFs, newUid);
      } catch (allocErr: any) {
        await removeOtpSession(otpDocId);
        return res.status(400).json({
          success: false,
          error: allocErr.message || 'Failed to allocate Roll Number.',
          message: allocErr.message || 'Failed to allocate Roll Number.',
        });
      }
    } else {
      cleanRoll = await getNextUniqueRollNumber();
    }

    // OTP Verified! Now securely hash password using crypto.scryptSync + random salt
    const { hash: passwordHash, salt: passwordSalt } = hashPassword(password);
    const isAdminAcct = isAdminEmail(resolvedEmail);

    const users = getStoredUsers();

    const cleanSignupGender = (gender || '').trim();
    const resolvedSignupAvatar =
      (typeof photoURL === 'string' && photoURL.trim()) ||
      (typeof avatarUrl === 'string' && avatarUrl.trim()) ||
      getDefaultAvatarForGenderServer(cleanSignupGender, (name || '').trim() || resolvedEmail || resolvedPhone);

    const newUser: StoredUser = {
      id: newUid,
      uid: newUid,
      rollNumber: cleanRoll,
      name: (name || 'Student').trim(),
      email: resolvedEmail,
      phone: resolvedPhone,
      phoneNumber: resolvedPhone,
      photoURL: resolvedSignupAvatar,
      avatarUrl: resolvedSignupAvatar,
      dateOfBirth: (dateOfBirth || '').trim(),
      gender: cleanSignupGender,
      department: (department || '').trim(),
      preferredSubjects: Array.isArray(preferredSubjects) ? preferredSubjects : [],
      preferredLanguage: preferredLanguage || 'English',
      learningGoal: (learningGoal || '').trim(),
      role: isAdminAcct ? 'admin' : 'student',
      provider: 'otp_password',
      classLevel: classLevel || 'HSC 2026',
      targetExam: targetExam || 'HSC 2026',
      institution: (institution || '').trim(),
      isPremium: isAdminAcct,
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      passwordHash,
      passwordSalt,
    };

    // 1. Server-Side Firestore Profile Creation using Firebase Admin SDK
    if (adminFs) {
      try {
        const firestoreProfile: Record<string, any> = {
          id: newUid,
          uid: newUid,
          rollNumber: cleanRoll,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          phoneNumber: newUser.phoneNumber,
          photoURL: newUser.photoURL,
          avatarUrl: newUser.avatarUrl,
          dateOfBirth: newUser.dateOfBirth,
          gender: newUser.gender,
          department: newUser.department,
          preferredSubjects: newUser.preferredSubjects,
          preferredLanguage: newUser.preferredLanguage,
          learningGoal: newUser.learningGoal,
          role: newUser.role,
          provider: 'otp_password',
          classLevel: newUser.classLevel,
          targetExam: newUser.targetExam,
          institution: newUser.institution,
          isPremium: newUser.isPremium,
          points: newUser.points,
          rank: newUser.rank,
          streakDays: newUser.streakDays,
          examsTaken: newUser.examsTaken,
          questionsSolved: newUser.questionsSolved,
          avgAccuracy: newUser.avgAccuracy,
          joinedDate: newUser.joinedDate,
          createdAt: newUser.createdAt,
          updatedAt: newUser.updatedAt,
          lastLoginAt: newUser.lastLoginAt,
          passwordHash,
          passwordSalt,
        };

        // Atomically write profile document in Firestore users collection
        await adminFs.collection('users').doc(newUid).set(firestoreProfile, { merge: true });
        // And record in roll_registry
        await adminFs.collection('roll_registry').doc(cleanRoll).set({
          uid: newUid,
          rollNumber: cleanRoll,
          createdAt: newUser.createdAt,
        }, { merge: true });

        console.log(`[HasibLearn Registration] Server-side Firestore profile created atomically for UID: ${newUid} (Roll: ${cleanRoll})`);
      } catch (fsErr: any) {
        console.error('[HasibLearn Registration] Firestore profile write failed:', fsErr);
        if (isProduction()) {
          return res.status(500).json({
            success: false,
            error: 'Failed to save your account profile. Please try again.',
            message: 'Failed to save your account profile. Please try again.',
          });
        }
      }
    } else if (isProduction()) {
      return res.status(500).json({
        success: false,
        error: 'Server database connection unavailable. Account could not be created.',
        message: 'Server database connection unavailable. Account could not be created.',
      });
    }

    // Also sync to Firebase Auth user account if Admin Auth is available and email exists
    let customToken: string | undefined = undefined;
    const adminAuth = getAdminAuth();
    if (adminAuth && resolvedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
      try {
        await adminAuth.createUser({
          uid: newUid,
          email: resolvedEmail,
          password: password,
          displayName: newUser.name,
          emailVerified: true,
        });
        console.log(`[HasibLearn Registration] Firebase Auth user created for UID: ${newUid}`);
      } catch (fbAuthErr: any) {
        if (fbAuthErr?.code === 'auth/email-already-exists') {
          try {
            const existingFb = await adminAuth.getUserByEmail(resolvedEmail);
            await adminAuth.updateUser(existingFb.uid, {
              password: password,
              displayName: newUser.name,
              emailVerified: true,
            });
          } catch {}
        } else {
          console.warn('[HasibLearn Registration] Firebase Auth createUser notice:', fbAuthErr?.message);
        }
      }
      try {
        customToken = await adminAuth.createCustomToken(newUid, {
          role: newUser.role,
          rollNumber: cleanRoll,
        });
      } catch {}
    }

    // In non-production sandbox mode, persist to local store
    if (!isProduction()) {
      users.push(newUser);
      saveStoredUsers(users);
    }

    invalidateUserLookupCaches(newUser);
    cacheUserLookup(newUser);

    console.log(`[HasibLearn Registration] New account created: ${newUser.name} with Permanent Roll Number: ${cleanRoll}`);

    const authToken = generateServerAuthToken(newUser);

    return res.status(200).json({
      success: true,
      user: sanitizeUserForResponse(newUser),
      rollNumber: cleanRoll,
      authToken,
      customToken,
      message: 'Congratulations! Your account and permanent Roll Number have been created.',
    });
  } catch (err: any) {
    console.error('Verify signup error:', err);
    const errMsg = err?.message || 'Failed to create account.';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// Authoritative password verification (Durable scrypt is primary source of truth, backed by Firebase Auth)
async function verifyUserPasswordAuthoritative(
  user: StoredUser,
  password: string
): Promise<boolean> {
  if (!password || !user) return false;
  const cleanPassword = password.trim();
  const appletCfg = loadFirebaseAppletConfig();
  const apiKey =
    appletCfg.apiKey ||
    (process.env.VITE_FIREBASE_PROJECT_ID === appletCfg.projectId ? process.env.VITE_FIREBASE_API_KEY : '') ||
    '';
  const adminAuth = getAdminAuth();

  const targetHash = user.passwordHash || (user as any).password_hash;
  const targetSalt = user.passwordSalt || (user as any).password_salt;

  // 1. Authoritative check from user's account credentials using scrypt
  if (targetHash && targetSalt) {
    const isScryptValid =
      verifyPassword(password, targetHash, targetSalt) ||
      verifyPassword(cleanPassword, targetHash, targetSalt);

    if (isScryptValid) {
      // Sync to Firebase Auth if Admin Auth is available
      if (adminAuth && user.email && user.email.includes('@')) {
        adminAuth.getUserByEmail(user.email.toLowerCase().trim())
          .then((fbUser) => {
            adminAuth.updateUser(fbUser.uid, { password: cleanPassword }).catch(() => {});
          })
          .catch((err) => {
            if (err?.code === 'auth/user-not-found') {
              adminAuth.createUser({
                uid: user.uid || user.id,
                email: user.email.toLowerCase().trim(),
                password: cleanPassword,
                displayName: user.name,
              }).catch(() => {});
            }
          });
      }
      return true;
    }
  }

  // 2. Authoritative Firebase Authentication REST API verification (for legacy or console accounts)
  if (apiKey && user.email && user.email.includes('@')) {
    try {
      const fbRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user.email.toLowerCase().trim(),
            password: cleanPassword,
            returnSecureToken: false,
          }),
        }
      );
      const fbData = await fbRes.json();
      if (fbRes.ok && fbData && !fbData.error) {
        // Sync passwordHash to Firestore and local store
        const { hash, salt } = hashPassword(cleanPassword);
        user.passwordHash = hash;
        user.passwordSalt = salt;
        (user as any).password_hash = hash;
        (user as any).password_salt = salt;
        await saveUserDocument(user, {
          passwordHash: hash,
          passwordSalt: salt,
        });
        return true;
      }
    } catch (fbNetErr) {
      console.warn('Firebase Auth REST check notice:', fbNetErr);
    }
  }

  // 3. Fallback for default superadmin using explicit environment key
  if (normalizeRollNumber(user.rollNumber) === 'HL-000001' || user.email === 'hasibdotcom2025@gmail.com') {
    if (ADMIN_INITIAL_KEY && (password === ADMIN_INITIAL_KEY || cleanPassword === ADMIN_INITIAL_KEY)) {
      return true;
    }
  }

  return false;
}

// 3. Request Login OTP: Registered Email/Phone + PASSWORD (with optional Roll Number compatibility)
app.post('/api/auth/otp/request-login-otp', async (req, res) => {
  try {
    const { rollNumber, identifier, password, otpOnly } = req.body || {};
    if (!identifier && !rollNumber) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে নিবন্ধিত ইমেইল বা ফোন নম্বর প্রদান করুন।',
        message: 'অনুগ্রহ করে নিবন্ধিত ইমেইল বা ফোন নম্বর প্রদান করুন।',
      });
    }

    const cleanRoll = rollNumber ? normalizeRollNumber(rollNumber) : '';
    const cleanId = identifier ? normalizeIdentifier(identifier) : '';

    if (rollNumber && (!cleanRoll || !isValidRollNumber(cleanRoll))) {
      return res.status(400).json({
        success: false,
        error: 'সঠিক রোল নম্বর প্রদান করুন (যেমন: HL-100001)।',
        message: 'সঠিক রোল নম্বর প্রদান করুন (যেমন: HL-100001)।',
      });
    }

    // Determine target user
    let user: StoredUser | null = null;

    if (cleanRoll) {
      // Authoritative lookup STRICTLY by Roll Number if rollNumber was provided
      user = await findUserByRollStrict(cleanRoll);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'প্রদত্ত রোল নম্বরটি সঠিক নয় অথবা কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
          message: 'প্রদত্ত রোল নম্বরটি সঠিক নয় অথবা কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
        });
      }

      // If identifier was also provided with roll, verify identity binding
      if (cleanId) {
        const userEmail = (user.email || '').toLowerCase().trim();
        const userPhone1 = normalizePhoneNumber(user.phone || '');
        const userPhone2 = normalizePhoneNumber(user.phoneNumber || '');

        const isEmailMatch = cleanId.includes('@') && cleanId.toLowerCase() === userEmail;
        const isPhoneMatch = !cleanId.includes('@') && (cleanId === userPhone1 || cleanId === userPhone2);

        if (!isEmailMatch && !isPhoneMatch) {
          return res.status(401).json({
            success: false,
            error: 'প্রদত্ত রোল নম্বরের সাথে এই ইমেইল বা ফোন নম্বরের কোনো মিল নেই।',
            message: 'প্রদত্ত রোল নম্বরের সাথে এই ইমেইল বা ফোন নম্বরের কোনো মিল নেই।',
          });
        }
      }
    } else {
      // Authoritative lookup strictly by registered Email or Phone
      user = await findUserByIdentifierStrict(cleanId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'এই ইমেইল বা ফোন নম্বরের বিপরীতে কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
          message: 'এই ইমেইল বা ফোন নম্বরের বিপরীতে কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
        });
      }
    }

    // Check if account is suspended or soft-deleted
    if (user && ((user as any).isDeleted || user.status === 'suspended')) {
      return res.status(403).json({
        success: false,
        error: 'আপনার অ্যাকাউন্টটি স্থগিত বা নিষ্ক্রিয় করা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।',
        message: 'আপনার অ্যাকাউন্টটি স্থগিত বা নিষ্ক্রিয় করা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।',
        code: 'account_suspended',
      });
    }

    const effectiveId = cleanId || user.email || user.phone || user.phoneNumber || '';
    const lockoutKey = cleanRoll ? `${cleanRoll}_${effectiveId}` : effectiveId;

    // 0. Brute Force Protection: Check login lockout
    const lockout = await checkLoginLockout(lockoutKey, effectiveId);
    if (lockout.locked) {
      return res.status(429).json({
        success: false,
        error: lockout.message || 'অ্যাকাউন্ট সাময়িকভাবে লক করা হয়েছে।',
        message: lockout.message || 'অ্যাকাউন্ট সাময়িকভাবে লক করা হয়েছে।',
        waitSeconds: lockout.waitSeconds,
      });
    }

    // 3. PASSWORD VERIFICATION (Mandatory unless explicit passwordless OTP request)
    if (!otpOnly) {
      if (!password || typeof password !== 'string' || !password.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Please enter your password.',
          message: 'Please enter your password.',
        });
      }
      const isPasswordValid = await verifyUserPasswordAuthoritative(user, password);

      if (!isPasswordValid) {
        const hasPasswordHash = Boolean(user.passwordHash || (user as any).password_hash);
        const socialProviders = new Set<string>();
        const userProviders = [
          String(user.provider || '').toLowerCase(),
          ...(Array.isArray((user as any).linkedProviders) ? (user as any).linkedProviders.map((p: any) => String(p).toLowerCase()) : []),
        ];
        if (userProviders.includes('google') || userProviders.includes('google.com')) socialProviders.add('Google');
        if (userProviders.includes('facebook') || userProviders.includes('facebook.com')) socialProviders.add('Facebook');
        if (userProviders.includes('github') || userProviders.includes('github.com')) socialProviders.add('GitHub');

        if (!hasPasswordHash && socialProviders.size > 0 && !userProviders.includes('password')) {
          const providerText = Array.from(socialProviders).join(' / ');
          return res.status(400).json({
            success: false,
            error: `This account uses ${providerText} sign-in and has no password set yet. Please use ${providerText} below or click Forgot Password to set one.`,
            message: `This account uses ${providerText} sign-in and has no password set yet. Please use ${providerText} below or click Forgot Password to set one.`,
          });
        }

        // ❌ PASSWORD WRONG: Record failed attempt for brute-force tracking and REJECT
        const attemptResult = await recordFailedLoginAttempt(lockoutKey, effectiveId);
        const remainingMsg = attemptResult.locked
          ? 'Too many incorrect attempts. Your account is temporarily locked for 15 minutes.'
          : `Incorrect password. ${attemptResult.remainingAttempts} attempt(s) remaining.`;
        return res.status(401).json({
          success: false,
          error: remainingMsg,
          message: remainingMsg,
          remainingAttempts: attemptResult.remainingAttempts,
        });
      }
    }

    // 4. Rate Limiting and Session Setup
    const rateCheck = await checkAndApplyOtpRateLimits('login', lockoutKey);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        message: rateCheck.error,
      });
    }

    // Generate 6-digit OTP
    const code = crypto.randomInt(100000, 1000000).toString();
    const method = effectiveId.includes('@') ? 'email' : 'phone';
    const dispatchResult = await dispatchAuthOtp(effectiveId, method, code, 'login');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
        message: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'login',
      identifier: effectiveId,
      rollNumber: cleanRoll || undefined,
      method,
      code,
    });

    console.log(`[HasibLearn OTP Engine] Login OTP sent to ${maskIdentifier(effectiveId)} (User: ${user.name}, Roll: ${user.rollNumber || 'none'})`);

    return res.status(200).json({
      success: true,
      message: dispatchResult.message,
      expiresInSeconds: 300,
      ...(dispatchResult.emailDelivery ? { emailDelivery: dispatchResult.emailDelivery } : {}),
    });
  } catch (err: any) {
    console.error('Request login OTP error:', err);
    const errMsg = err?.message || 'লগইন ওটিপি পাঠাতে সমস্যা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 4. Verify Login OTP: Completes Authentication (All factors verified)
app.post('/api/auth/otp/verify-login', async (req, res) => {
  try {
    const { rollNumber, identifier, code } = req.body || {};
    if ((!identifier && !rollNumber) || !code) {
      return res.status(400).json({
        success: false,
        error: 'নিবন্ধিত তথ্য এবং ওটিপি কোড প্রদান করুন।',
        message: 'নিবন্ধিত তথ্য এবং ওটিপি কোড প্রদান করুন।',
      });
    }

    const cleanRoll = rollNumber ? normalizeRollNumber(rollNumber) : '';
    const cleanId = identifier ? normalizeIdentifier(identifier) : '';
    const cleanCode = (code || '').trim();

    // Atomic OTP Verification and Consumption
    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'login',
      identifier: cleanId,
      rollNumber: cleanRoll || undefined,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    // Successful OTP match! Find user
    let user: StoredUser | null = null;
    if (cleanRoll) {
      user = await findUserByRollStrict(cleanRoll);
    } else if (cleanId) {
      user = await findUserByIdentifierStrict(cleanId);
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'ব্যবহারকারীর তথ্য পাওয়া যায়নি।',
        message: 'ব্যবহারকারীর তথ্য পাওয়া যায়নি।',
      });
    }

    // Soft-delete / suspended account check
    if ((user as any).isDeleted || user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        error: 'আপনার অ্যাকাউন্টটি স্থগিত বা নিষ্ক্রিয় করা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।',
        message: 'আপনার অ্যাকাউন্টটি স্থগিত বা নিষ্ক্রিয় করা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।',
        code: 'account_suspended',
      });
    }

    // Verify identity binding if both roll and identifier were passed
    if (cleanRoll && cleanId) {
      const userEmail = (user.email || '').toLowerCase().trim();
      const userPhone1 = normalizePhoneNumber(user.phone || '');
      const userPhone2 = normalizePhoneNumber(user.phoneNumber || '');

      const isEmailMatch = cleanId.includes('@') && cleanId.toLowerCase() === userEmail;
      const isPhoneMatch = !cleanId.includes('@') && (cleanId === userPhone1 || cleanId === userPhone2);

      if (!isEmailMatch && !isPhoneMatch) {
        return res.status(401).json({
          success: false,
          error: 'রোল নম্বর ও অ্যাকাউন্টের তথ্যের অমিল রয়েছে।',
          message: 'রোল নম্বর ও অ্যাকাউন্টের তথ্যের অমিল রয়েছে।',
        });
      }
    }

    const lastLoginAt = new Date().toISOString();
    user.lastLoginAt = lastLoginAt;
    if (isAdminEmail(user.email) || user.uid === ADMIN_UID || user.id === ADMIN_UID) {
      user.role = 'admin';
      user.isPremium = true;
    }
    const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
    if (!user.rollNumber) {
      if (user.uid === ADMIN_UID || user.id === ADMIN_UID || (user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
        user.rollNumber = 'HL-000001';
      } else if (adminFs && (user.uid || user.id)) {
        try {
          user.rollNumber = await allocateAndReserveRollNumber(adminFs, user.uid || user.id);
        } catch {}
      }
      if (!user.rollNumber) {
        user.rollNumber = await getNextUniqueRollNumber();
      }
    }
    await saveUserDocument(user, {
      rollNumber: user.rollNumber,
      lastLoginAt,
      ...(user.role === 'admin' ? { role: 'admin', isPremium: true } : {}),
    });

    // Clear failed login attempts (OTP session already consumed atomically)
    const effectiveId = cleanId || user.email || user.phone || user.phoneNumber || '';
    const lockoutKey = cleanRoll ? `${cleanRoll}_${effectiveId}` : effectiveId;
    await clearFailedLoginAttempts(lockoutKey, effectiveId);

    let customToken: string | undefined = undefined;
    const adminAuth = getAdminAuth();
    if (adminAuth && (user.uid || user.id)) {
      try {
        customToken = await adminAuth.createCustomToken(user.uid || user.id, {
          role: user.role,
          rollNumber: user.rollNumber,
        });
      } catch (tokenErr) {
        // Non-blocking notice
      }
    }

    console.log(`[HasibLearn Auth] User logged in: ${user.name} (Roll: ${user.rollNumber})`);

    const liveRank = await computeRankForUser(user.uid || user.id, user.role);
    const authToken = generateServerAuthToken(user);

    return res.status(200).json({
      success: true,
      user: sanitizeUserForResponse({ ...user, rank: liveRank }),
      authToken,
      customToken,
      message: 'লগইন সফল হয়েছে! ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে...',
    });
  } catch (err: any) {
    console.error('Verify login error:', err);
    const errMsg = err?.message || 'লগইন যাচাই করতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// ============================================================================
// 🔐 Direct Email / Phone + Password Login
// ============================================================================

app.post('/api/auth/login-password', async (req, res) => {
  try {
    if (SIGNUP_OTP_ENABLED) {
      return res.status(403).json({
        success: false,
        code: 'otp_required',
        error: 'OTP verification is required to sign in. Please verify the 6-digit OTP code sent to your email or mobile number.',
      });
    }

    const rawIdentifier = req.body?.identifier;
    const rawPassword = req.body?.password;

    if (typeof rawIdentifier !== 'string' || typeof rawPassword !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Please enter your email address or mobile number and password.',
      });
    }

    const cleanId = normalizeIdentifier(rawIdentifier);
    const cleanPassword = rawPassword.trim();

    if (!cleanId || !cleanPassword) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your email address or mobile number and password.',
      });
    }

    const lockout = await checkLoginLockout(cleanId, cleanId);
    if (lockout.locked) {
      return res.status(429).json({
        success: false,
        error: lockout.message || 'Too many failed login attempts. Your account is temporarily locked.',
        waitSeconds: lockout.waitSeconds,
      });
    }

    // Block login completely if no account has been created with this email or mobile number
    const user = await findUserByIdentifierStrict(cleanId);
    if (!user) {
      await recordFailedLoginAttempt(cleanId, cleanId);
      return res.status(401).json({
        success: false,
        error: 'No account found with this email or mobile number. Please create an account first.',
      });
    }

    if ((user as any).isDeleted || user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        error: 'Your account has been suspended or deactivated. Please contact support.',
        code: 'account_suspended',
      });
    }

    const isPasswordValid = await verifyUserPasswordAuthoritative(user, rawPassword);
    if (!isPasswordValid) {
      const attemptResult = await recordFailedLoginAttempt(cleanId, cleanId);
      const remainingMsg = attemptResult.locked
        ? 'Too many incorrect attempts. Your account is locked for 15 minutes.'
        : `Incorrect password. ${attemptResult.remainingAttempts} attempt(s) remaining.`;
      return res.status(401).json({
        success: false,
        error: remainingMsg,
        remainingAttempts: attemptResult.remainingAttempts,
      });
    }

    const lastLoginAt = new Date().toISOString();
    user.lastLoginAt = lastLoginAt;
    await saveUserDocument(user, { lastLoginAt });
    await clearFailedLoginAttempts(cleanId, cleanId);

    let customToken: string | undefined = undefined;
    const adminAuth = getAdminAuth();
    if (adminAuth && (user.uid || user.id)) {
      try {
        customToken = await adminAuth.createCustomToken(user.uid || user.id, {
          role: user.role,
          rollNumber: user.rollNumber,
        });
      } catch {}
    }

    const liveRank = await computeRankForUser(user.uid || user.id, user.role);
    const authToken = generateServerAuthToken(user);

    return res.status(200).json({
      success: true,
      user: sanitizeUserForResponse({ ...user, rank: liveRank }),
      authToken,
      customToken,
      message: 'Signed in successfully!',
    });
  } catch (err: any) {
    console.error('Password login error:', err);
    return res.status(500).json({
      success: false,
      error: 'Unable to complete sign in right now. Please try again shortly.',
    });
  }
});

// Verified current-user session endpoint
app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authCtx = req.auth!;
    const dbUser = await findUserByAnyIdentifier({ uid: authCtx.uid, email: authCtx.email });
    if (dbUser && ((dbUser as any).isDeleted || dbUser.status === 'suspended')) {
      return res.status(403).json({ success: false, error: 'অ্যাকাউন্ট স্থগিত বা মুছে ফেলা হয়েছে।' });
    }
    const liveRank = await computeRankForUser(authCtx.uid, authCtx.isAdmin ? 'admin' : (dbUser?.role || authCtx.role));
    const safeUser = dbUser
      ? sanitizeUserForResponse({
          ...dbUser,
          rank: liveRank,
          role: authCtx.isAdmin ? 'admin' : (dbUser.role || authCtx.role),
          isPremium: Boolean(authCtx.isAdmin || dbUser.isPremium),
        })
      : {
          id: authCtx.uid,
          uid: authCtx.uid,
          email: authCtx.email || '',
          rollNumber: authCtx.rollNumber,
          role: authCtx.role,
          isPremium: authCtx.isPremium,
          points: 0,
          rank: 0,
          streakDays: 0,
          examsTaken: 0,
          questionsSolved: 0,
          avgAccuracy: 0,
        };
    return res.json({
      success: true,
      user: safeUser,
      role: authCtx.role,
      isAdmin: authCtx.isAdmin,
      isSuperAdmin: authCtx.isSuperAdmin,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'ব্যবহারকারীর তথ্য যাচাই করা যায়নি।' });
  }
});

// Logout endpoint (cleans up any residual session state/cooldowns)
app.post('/api/auth/logout', async (req, res) => {
  try {
    const { rollNumber, identifier } = req.body || {};
    if (rollNumber && identifier) {
      const cleanRoll = String(rollNumber).trim().toUpperCase();
      const cleanId = normalizeIdentifier(String(identifier));
      await removeOtpSession(computeOtpDocId('login', cleanId, cleanRoll));
    }
    return res.json({ success: true, message: 'সফলভাবে লগআউট হয়েছে।' });
  } catch (err) {
    return res.json({ success: true });
  }
});

// ============================================================================
// 🌐 SOCIAL ACCOUNT CREATION, OTP VERIFICATION & SEAMLESS MERGING (Google, Facebook & GitHub)
// ============================================================================
const ALLOWED_SOCIAL_FIREBASE_PROVIDERS = new Set(['google.com', 'facebook.com', 'github.com']);

function normalizeVerifiedSocialProvider(
  rawProvider: unknown
): 'google.com' | 'facebook.com' | 'github.com' | null {
  const clean = typeof rawProvider === 'string' ? rawProvider.trim().toLowerCase() : '';
  if (clean === 'google.com' || clean === 'google') return 'google.com';
  if (clean === 'facebook.com' || clean === 'facebook') return 'facebook.com';
  if (clean === 'github.com' || clean === 'github') return 'github.com';
  return null;
}

function toClientSocialProviderName(
  provider: 'google.com' | 'facebook.com' | 'github.com'
): 'google' | 'facebook' | 'github' {
  if (provider === 'facebook.com') return 'facebook';
  if (provider === 'github.com') return 'github';
  return 'google';
}

function normalizeProviderTagForList(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!clean) return '';
  if (clean === 'google.com' || clean === 'google') return 'google';
  if (clean === 'facebook.com' || clean === 'facebook') return 'facebook';
  if (clean === 'github.com' || clean === 'github') return 'github';
  return clean;
}

interface SocialChallengeTokenPayload {
  email: string;
  firebaseUid: string;
  provider: 'google.com' | 'facebook.com' | 'github.com';
  name: string;
  photoURL: string;
  conflictFallback: boolean;
  emailSource?: 'provider' | 'user_input';
  iat: number;
  exp: number;
}

function generateSocialChallengeToken(payload: {
  email: string;
  firebaseUid: string;
  provider: 'google.com' | 'facebook.com' | 'github.com';
  name: string;
  photoURL: string;
  conflictFallback?: boolean;
  emailSource?: 'provider' | 'user_input';
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload: SocialChallengeTokenPayload = {
    email: normalizeEmail(payload.email),
    firebaseUid: cleanInvisibleChars(payload.firebaseUid || '').trim(),
    provider: payload.provider,
    name: cleanInvisibleChars(payload.name || '').trim(),
    photoURL: typeof payload.photoURL === 'string' ? payload.photoURL.trim().slice(0, 500) : '',
    conflictFallback: Boolean(payload.conflictFallback),
    emailSource: payload.emailSource || 'user_input',
    iat: nowSec,
    exp: nowSec + 15 * 60, // 15 minutes
  };
  const b64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(`social_otp:${b64}`).digest('base64url');
  return `hlsc_${b64}.${sig}`;
}

function verifySocialChallengeToken(token?: string): SocialChallengeTokenPayload | null {
  if (!token || typeof token !== 'string' || !token.startsWith('hlsc_')) return null;
  const parts = token.slice(5).split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', OTP_SERVER_PEPPER).update(`social_otp:${b64}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8')) as SocialChallengeTokenPayload;
    if (!parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    const normProvider = normalizeVerifiedSocialProvider(parsed.provider);
    if (!normProvider || !parsed.email) return null;
    return {
      ...parsed,
      email: normalizeEmail(parsed.email),
      provider: normProvider,
    };
  } catch {
    return null;
  }
}

async function resolveOrProvisionSocialUser(params: {
  firebaseUid?: string;
  email?: string;
  emailVerified: boolean;
  otpVerified?: boolean;
  name?: string;
  photoURL?: string;
  provider: 'google.com' | 'facebook.com' | 'github.com';
}): Promise<
  | {
      ok: true;
      user: StoredUser;
      authToken: string;
      customToken?: string;
      isNewUser: boolean;
      linkedExistingAccount: boolean;
      liveRank: number;
    }
  | { ok: false; statusCode: number; error: string }
> {
  const cleanFirebaseUid = cleanInvisibleChars(params.firebaseUid || '').trim();
  if (cleanFirebaseUid.includes('/')) {
    return {
      ok: false,
      statusCode: 400,
      error: 'অবৈধ ফায়ারবেস ব্যবহারকারী শনাক্তকরণ। অনুগ্রহ করে আবার চেষ্টা করুন।',
    };
  }

  const cleanEmail = params.email ? normalizeEmail(params.email) : '';
  if (!cleanFirebaseUid && !cleanEmail) {
    return {
      ok: false,
      statusCode: 400,
      error: 'ব্যবহারকারী শনাক্তকরণের জন্য ইমেইল বা প্রোভাইডার তথ্য প্রয়োজন।',
    };
  }

  const clientProvider = toClientSocialProviderName(params.provider);
  const cleanName =
    cleanInvisibleChars(params.name || '').trim() ||
    (cleanEmail ? cleanEmail.split('@')[0] : 'Hasib Learn Student');
  const cleanPhoto =
    typeof params.photoURL === 'string' && /^https?:\/\//i.test(params.photoURL.trim())
      ? params.photoURL.trim().slice(0, 500)
      : '';

  // Security Policy: Admin & Super Admin accounts MUST NEVER authenticate or gain privileges via social login.
  if (cleanFirebaseUid === ADMIN_UID || (cleanEmail && isAdminEmail(cleanEmail))) {
    return {
      ok: false,
      statusCode: 403,
      error:
        'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করে সাইন-ইন করুন।',
    };
  }

  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  const adminAuth = getAdminAuth();
  const nowIso = new Date().toISOString();

  // 1. Look up existing user by EMAIL (case-insensitive) FIRST so matching accounts merge seamlessly
  let existingUser: StoredUser | null = null;
  if (cleanEmail) {
    existingUser = await findUserByAnyIdentifier({ email: cleanEmail });
  }

  // 2. Fallback lookup by Firebase/Social UID only if no user matched by email
  if (!existingUser && cleanFirebaseUid) {
    existingUser = await findUserByAnyIdentifier({ uid: cleanFirebaseUid });
  }

  if (existingUser) {
    if ((existingUser as any).isDeleted || existingUser.status === 'suspended' || existingUser.isSuspended) {
      return {
        ok: false,
        statusCode: 403,
        error: 'এই অ্যাকাউন্টটি স্থগিত বা মুছে ফেলা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।',
      };
    }

    // Never allow social login into an existing Admin / Super Admin account
    if (
      existingUser.role === 'admin' ||
      existingUser.uid === ADMIN_UID ||
      existingUser.id === ADMIN_UID ||
      isAdminEmail(existingUser.email)
    ) {
      return {
        ok: false,
        statusCode: 403,
        error:
          'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে সোশ্যাল লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করে সাইন-ইন করুন।',
      };
    }
  }

  let finalUser: StoredUser;
  let isNewUser = false;
  let linkedExistingAccount = false;

  if (existingUser) {
    linkedExistingAccount = true;
    const resolvedUid = existingUser.uid || existingUser.id || cleanFirebaseUid || `hl_social_${crypto.randomUUID()}`;
    let cleanRoll = existingUser.rollNumber || '';
    if (!cleanRoll) {
      if (adminFs) {
        try {
          cleanRoll = await allocateAndReserveRollNumber(adminFs, resolvedUid);
        } catch {
          if (isProduction()) {
            return {
              ok: false,
              statusCode: 500,
              error: 'রোল নম্বর নির্ধারণে সমস্যা হয়েছে। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।',
            };
          }
          cleanRoll = await getNextUniqueRollNumber();
        }
      } else {
        cleanRoll = await getNextUniqueRollNumber();
      }
    }

    const existingLinkedProviders: string[] = Array.isArray((existingUser as any).linkedProviders)
      ? (existingUser as any).linkedProviders
      : [];
    const existingSocialUids: string[] = Array.isArray((existingUser as any).socialUids)
      ? (existingUser as any).socialUids
      : [];
    const mergedLinkedProviders = Array.from(
      new Set([
        ...existingLinkedProviders.map((p) => normalizeProviderTagForList(p)),
        normalizeProviderTagForList(existingUser.provider),
        clientProvider,
      ])
    ).filter(Boolean);
    const mergedSocialUids = Array.from(
      new Set([...existingSocialUids, ...(cleanFirebaseUid ? [cleanFirebaseUid] : []), resolvedUid])
    ).filter(Boolean);

    // Strictly preserve existing student/teacher role, roll number, and profile data without elevation
    const preservedRole: 'student' | 'teacher' =
      existingUser.role === 'teacher' ? 'teacher' : 'student';
    const resolvedEmail = cleanEmail || normalizeEmail(existingUser.email || '');

    finalUser = {
      ...existingUser,
      id: existingUser.id || resolvedUid,
      uid: resolvedUid,
      rollNumber: cleanRoll,
      name: existingUser.name || cleanName,
      email: resolvedEmail,
      emailLower: resolvedEmail,
      emailVerified: Boolean(params.emailVerified || (existingUser as any).emailVerified || resolvedEmail),
      otpVerified: Boolean(params.otpVerified || (existingUser as any).otpVerified),
      socialOtpVerified: Boolean(params.otpVerified || (existingUser as any).socialOtpVerified),
      otpVerifiedAt: params.otpVerified ? ((existingUser as any).otpVerifiedAt || nowIso) : (existingUser as any).otpVerifiedAt,
      phone: existingUser.phone || existingUser.phoneNumber || '',
      phoneNumber: existingUser.phoneNumber || existingUser.phone || '',
      photoURL: existingUser.photoURL || cleanPhoto || existingUser.avatarUrl || '',
      avatarUrl: existingUser.avatarUrl || cleanPhoto || existingUser.photoURL || '',
      role: preservedRole,
      isPremium: Boolean(existingUser.isPremium),
      provider: existingUser.provider || clientProvider,
      linkedProviders: mergedLinkedProviders,
      socialUids: mergedSocialUids,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    } as StoredUser & {
      linkedProviders: string[];
      socialUids: string[];
      emailLower?: string;
      emailVerified?: boolean;
      otpVerified?: boolean;
      socialOtpVerified?: boolean;
      otpVerifiedAt?: string;
    };

    if (adminFs) {
      try {
        await adminFs.collection('users').doc(resolvedUid).set(
          {
            id: finalUser.id,
            uid: resolvedUid,
            rollNumber: cleanRoll,
            name: finalUser.name,
            email: finalUser.email,
            emailLower: resolvedEmail,
            emailVerified: true,
            otpVerified: Boolean(params.otpVerified || (existingUser as any).otpVerified),
            socialOtpVerified: Boolean(params.otpVerified || (existingUser as any).socialOtpVerified),
            ...(params.otpVerified
              ? { otpVerifiedAt: (existingUser as any).otpVerifiedAt || nowIso }
              : {}),
            phone: finalUser.phone,
            phoneNumber: finalUser.phoneNumber,
            photoURL: finalUser.photoURL,
            avatarUrl: finalUser.avatarUrl,
            role: preservedRole,
            isPremium: finalUser.isPremium,
            provider: finalUser.provider,
            linkedProviders: mergedLinkedProviders,
            socialUids: mergedSocialUids,
            updatedAt: nowIso,
            lastLoginAt: nowIso,
          },
          { merge: true }
        );
        await adminFs.collection('roll_registry').doc(cleanRoll).set(
          { uid: resolvedUid, rollNumber: cleanRoll, updatedAt: nowIso },
          { merge: true }
        );
      } catch (fsErr: any) {
        if (isProduction()) {
          return {
            ok: false,
            statusCode: 500,
            error: 'সার্ভার ডাটাবেস সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
          };
        }
        console.warn('[HasibLearn Social] Dev Firestore merge skipped:', fsErr?.message);
      }
    }

    if (!isProduction()) {
      const users = getStoredUsers();
      const idx = users.findIndex((u) => (u.uid || u.id) === resolvedUid);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...finalUser };
      } else {
        users.push(finalUser);
      }
      saveStoredUsers(users);
    }

    await saveUserDocument(finalUser, {
      name: finalUser.name,
      photoURL: finalUser.photoURL,
      avatarUrl: finalUser.avatarUrl,
      provider: finalUser.provider,
      linkedProviders: mergedLinkedProviders,
      socialUids: mergedSocialUids,
      emailLower: resolvedEmail,
      emailVerified: true,
      otpVerified: Boolean(params.otpVerified || (existingUser as any).otpVerified),
      socialOtpVerified: Boolean(params.otpVerified || (existingUser as any).socialOtpVerified),
      ...(params.otpVerified
        ? { otpVerifiedAt: (existingUser as any).otpVerifiedAt || nowIso }
        : {}),
      lastLoginAt: nowIso,
    } as any);
  } else {
    isNewUser = true;
    const newUid = cleanFirebaseUid || `hl_social_${crypto.randomUUID()}`;

    let cleanRoll = '';
    if (adminFs) {
      try {
        cleanRoll = await allocateAndReserveRollNumber(adminFs, newUid);
      } catch {
        if (isProduction()) {
          return {
            ok: false,
            statusCode: 500,
            error: 'স্থায়ী রোল নম্বর বরাদ্দ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
          };
        }
        cleanRoll = await getNextUniqueRollNumber();
      }
    } else {
      cleanRoll = await getNextUniqueRollNumber();
    }

    const resolvedAvatar =
      cleanPhoto || getDefaultAvatarForGenderServer('', cleanName || cleanEmail || newUid);

    finalUser = {
      id: newUid,
      uid: newUid,
      rollNumber: cleanRoll,
      name: cleanName,
      email: cleanEmail,
      emailLower: cleanEmail,
      emailVerified: Boolean(params.emailVerified && cleanEmail),
      otpVerified: Boolean(params.otpVerified),
      socialOtpVerified: Boolean(params.otpVerified),
      ...(params.otpVerified ? { otpVerifiedAt: nowIso } : {}),
      phone: '',
      phoneNumber: '',
      photoURL: resolvedAvatar,
      avatarUrl: resolvedAvatar,
      // Security Policy: Social login new accounts are ALWAYS standard Students
      role: 'student',
      provider: clientProvider,
      linkedProviders: [clientProvider],
      socialUids: [newUid],
      classLevel: 'HSC 2026',
      targetExam: 'HSC 2026',
      institution: '',
      preferredLanguage: 'English',
      isPremium: false,
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    } as StoredUser & {
      linkedProviders: string[];
      socialUids: string[];
      emailLower?: string;
      emailVerified?: boolean;
      otpVerified?: boolean;
      socialOtpVerified?: boolean;
      otpVerifiedAt?: string;
    };

    if (adminFs) {
      try {
        await adminFs.collection('users').doc(newUid).set(finalUser, { merge: true });
        await adminFs.collection('roll_registry').doc(cleanRoll).set(
          { uid: newUid, rollNumber: cleanRoll, createdAt: nowIso },
          { merge: true }
        );
      } catch (fsErr: any) {
        if (isProduction()) {
          return {
            ok: false,
            statusCode: 500,
            error: 'সার্ভার ডাটাবেস সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
          };
        }
        console.warn('[HasibLearn Social] Dev Firestore create skipped:', fsErr?.message);
      }
    } else if (isProduction()) {
      return {
        ok: false,
        statusCode: 500,
        error: 'সার্ভার ডাটাবেস সংযোগ পাওয়া যাচ্ছে না। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
      };
    }

    if (!isProduction()) {
      const users = getStoredUsers().filter((u) => (u.uid || u.id) !== (finalUser.uid || finalUser.id));
      users.push(finalUser);
      saveStoredUsers(users);
    } else {
      await saveUserDocument(finalUser, { lastLoginAt: nowIso });
    }
  }

  invalidateUserLookupCaches(finalUser);
  cacheUserLookup(finalUser);

  let customToken: string | undefined;
  if (adminAuth && finalUser.uid && (!cleanFirebaseUid || finalUser.uid !== cleanFirebaseUid)) {
    try {
      customToken = await adminAuth.createCustomToken(finalUser.uid, {
        role: finalUser.role,
        rollNumber: finalUser.rollNumber,
      });
    } catch {}
  }

  const authToken = generateServerAuthToken(finalUser);
  let liveRank = 0;
  try {
    liveRank = await computeRankForUser(finalUser.uid, finalUser.role);
  } catch (rankErr: any) {
    console.warn('[HasibLearn Social] Rank computation warning:', rankErr?.message);
  }

  return {
    ok: true,
    user: finalUser,
    authToken,
    customToken,
    isNewUser,
    linkedExistingAccount,
    liveRank,
  };
}

// 1. Social Auth Step 1: Request Mandatory Email OTP before granting portal access
app.post('/api/auth/social/request-otp', async (req, res) => {
  try {
    const {
      idToken,
      email: rawBodyEmail,
      provider: rawProvider,
      name: rawBodyName,
      photoURL: rawBodyPhoto,
      providerUid: rawBodyUid,
      conflictFallback,
    } = req.body || {};

    let verifiedProvider = normalizeVerifiedSocialProvider(rawProvider);
    let firebaseUid = cleanInvisibleChars(typeof rawBodyUid === 'string' ? rawBodyUid : '').trim();
    let tokenEmail = '';
    let resolvedName = cleanInvisibleChars(typeof rawBodyName === 'string' ? rawBodyName : '').trim();
    let resolvedPhoto = typeof rawBodyPhoto === 'string' ? rawBodyPhoto.trim() : '';
    let hasVerifiedIdToken = false;

    const adminAuth = getAdminAuth();
    if (typeof idToken === 'string' && idToken.trim().length >= 20) {
      if (!adminAuth) {
        return res.status(503).json({
          success: false,
          error: 'ফায়ারবেস অ্যাডমিন SDK সক্রিয় নয়। অনুগ্রহ করে সার্ভার কনফিগারেশন যাচাই করুন।',
        });
      }

      let decoded: any;
      try {
        decoded = await adminAuth.verifyIdToken(idToken.trim(), true);
      } catch (verifyErr: any) {
        const errCode = String(verifyErr?.code || '');
        const errMsg = String(verifyErr?.message || '');
        const isRevocationIamIssue =
          errCode === 'auth/insufficient-permission' ||
          errMsg.includes('PERMISSION_DENIED') ||
          errMsg.includes('Insufficient permission');
        if (isRevocationIamIssue) {
          try {
            decoded = await adminAuth.verifyIdToken(idToken.trim(), false);
          } catch {
            return res.status(401).json({
              success: false,
              error: 'সোশ্যাল লগইন টোকেন যাচাই করা যায়নি বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
            });
          }
        } else {
          return res.status(401).json({
            success: false,
            error: 'সোশ্যাল লগইন টোকেন যাচাই করা যায়নি বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
          });
        }
      }

      const tokenProvider = normalizeVerifiedSocialProvider(decoded?.firebase?.sign_in_provider);
      if (tokenProvider) {
        verifiedProvider = tokenProvider;
      }
      firebaseUid = String(decoded.uid || firebaseUid || '').trim();
      tokenEmail =
        typeof decoded.email === 'string' && decoded.email.trim()
          ? normalizeEmail(decoded.email)
          : Array.isArray(decoded?.firebase?.identities?.email) && decoded.firebase.identities.email[0]
          ? normalizeEmail(String(decoded.firebase.identities.email[0]))
          : '';
      if (typeof decoded.name === 'string' && decoded.name.trim()) {
        resolvedName = cleanInvisibleChars(decoded.name).trim();
      }
      if (typeof decoded.picture === 'string' && decoded.picture.trim()) {
        resolvedPhoto = decoded.picture.trim();
      }
      hasVerifiedIdToken = true;
    } else if (!conflictFallback) {
      return res.status(400).json({
        success: false,
        error: 'সোশ্যাল ভেরিফিকেশন টোকেন পাওয়া যায়নি। আবার চেষ্টা করুন।',
      });
    }

    if (!verifiedProvider || !ALLOWED_SOCIAL_FIREBASE_PROVIDERS.has(verifiedProvider)) {
      return res.status(400).json({
        success: false,
        error: 'শুধুমাত্র Google, Facebook অথবা GitHub অ্যাকাউন্ট দিয়ে সোশ্যাল লগইন অনুমোদিত।',
      });
    }

    const bodyEmail = typeof rawBodyEmail === 'string' ? normalizeEmail(rawBodyEmail) : '';
    if (hasVerifiedIdToken && tokenEmail && bodyEmail && bodyEmail !== tokenEmail) {
      return res.status(403).json({
        success: false,
        code: 'social_email_mismatch',
        error:
          'Google, Facebook বা GitHub অ্যাকাউন্টের নিজস্ব ইমেইল ছাড়া অন্য ইমেইলে ওটিপি পাঠানো যাবে না।',
      });
    }
    const targetEmail = tokenEmail || bodyEmail;
    const resolvedEmailSource: 'provider' | 'user_input' = tokenEmail ? 'provider' : 'user_input';

    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      return res.status(400).json({
        success: false,
        needsEmailInput: true,
        error: 'ইমেইল ভেরিফিকেশন ওটিপি পাঠানোর জন্য অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।',
      });
    }

    if (firebaseUid === ADMIN_UID || isAdminEmail(targetEmail)) {
      return res.status(403).json({
        success: false,
        error:
          'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করে সাইন-ইন করুন।',
      });
    }

    const rateCheck = await checkAndApplyOtpRateLimits('social_login_otp', targetEmail);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        waitSeconds: rateCheck.waitSeconds,
        retryAfterSeconds: rateCheck.waitSeconds,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const dispatchResult = await dispatchAuthOtp(targetEmail, 'email', code, 'login');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'social_login_otp',
      identifier: targetEmail,
      method: 'email',
      code,
    });

    const challengeToken = generateSocialChallengeToken({
      email: targetEmail,
      firebaseUid,
      provider: verifiedProvider,
      name: resolvedName,
      photoURL: resolvedPhoto,
      conflictFallback: !hasVerifiedIdToken,
      emailSource: resolvedEmailSource,
    });

    const emailDeliveryPayload = dispatchResult.emailDelivery || {
      channel: 'email' as const,
      purpose: 'login',
      recipientMasked: maskIdentifier(targetEmail),
      senderName: 'Hasib Learn',
      senderEmail: 'hasiblearnsupport@gmail.com',
      subject: 'Hasib Learn — ভেরিফিকেশন ওটিপি (OTP) কোড',
      referenceId: '',
      sentTimeDhaka: '',
      headingText: '',
      subtitleText: '',
      expiryText: '৫ মিনিট',
      provider: 'email_service',
      deliveredAt: new Date().toISOString(),
    };

    return res.status(200).json({
      success: true,
      email: targetEmail,
      emailSource: resolvedEmailSource,
      provider: toClientSocialProviderName(verifiedProvider),
      expiresInSeconds: 300,
      challengeToken,
      emailDelivery: emailDeliveryPayload,
      message: `${targetEmail} ঠিকানায় ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে।`,
    });
  } catch (err: any) {
    console.error('[HasibLearn Social OTP Request Error]:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'ইমেইল ভেরিফিকেশন ওটিপি পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

// 2. Social Auth Step 2: Verify Email OTP, merge matching account by email (case-insensitive) or create new student
app.post('/api/auth/social/verify-otp', async (req, res) => {
  try {
    const {
      email: rawEmail,
      code: rawCode,
      challengeToken,
      idToken,
      provider: rawProvider,
      name: rawName,
      photoURL: rawPhoto,
    } = req.body || {};

    const cleanEmail = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
    const cleanCode = String(rawCode || '').trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।',
      });
    }
    if (!cleanCode || cleanCode.length !== 6 || !/^\d{6}$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        error: 'সঠিক ৬ সংখ্যার ওটিপি কোড প্রদান করুন।',
      });
    }

    if (isAdminEmail(cleanEmail)) {
      return res.status(403).json({
        success: false,
        error:
          'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়।',
      });
    }

    let trustedUid = '';
    let trustedProvider = normalizeVerifiedSocialProvider(rawProvider);
    let trustedName = cleanInvisibleChars(typeof rawName === 'string' ? rawName : '').trim();
    let trustedPhoto = typeof rawPhoto === 'string' ? rawPhoto.trim() : '';

    const parsedChallenge = verifySocialChallengeToken(challengeToken);
    if (parsedChallenge) {
      if (parsedChallenge.email !== cleanEmail) {
        return res.status(403).json({
          success: false,
          error: 'ইমেইল ঠিকানার সাথে ভেরিফিকেশন সেশনের অমিল রয়েছে। অনুগ্রহ করে নতুন ওটিপি পাঠান।',
        });
      }
      trustedUid = parsedChallenge.firebaseUid || '';
      trustedProvider = parsedChallenge.provider;
      if (parsedChallenge.name) trustedName = parsedChallenge.name;
      if (parsedChallenge.photoURL) trustedPhoto = parsedChallenge.photoURL;
    }

    // If Firebase idToken is also available, verify it as an extra trust anchor
    const adminAuth = getAdminAuth();
    if (typeof idToken === 'string' && idToken.trim().length >= 20 && adminAuth) {
      try {
        let decoded: any;
        try {
          decoded = await adminAuth.verifyIdToken(idToken.trim(), true);
        } catch (verifyErr: any) {
          const errCode = String(verifyErr?.code || '');
          const errMsg = String(verifyErr?.message || '');
          if (
            errCode === 'auth/insufficient-permission' ||
            errMsg.includes('PERMISSION_DENIED') ||
            errMsg.includes('Insufficient permission')
          ) {
            decoded = await adminAuth.verifyIdToken(idToken.trim(), false);
          } else {
            throw verifyErr;
          }
        }
        const tokenEmail =
          typeof decoded?.email === 'string' && decoded.email.trim()
            ? normalizeEmail(decoded.email)
            : Array.isArray(decoded?.firebase?.identities?.email) && decoded.firebase.identities.email[0]
            ? normalizeEmail(String(decoded.firebase.identities.email[0]))
            : '';
        if (tokenEmail && cleanEmail !== tokenEmail) {
          return res.status(403).json({
            success: false,
            code: 'social_email_mismatch',
            error:
              'ওটিপি যাচাইকৃত ইমেইলটি এই Google, Facebook বা GitHub অ্যাকাউন্টের মূল ইমেইলের সাথে মিলছে না।',
          });
        }
        if (!tokenEmail && parsedChallenge?.emailSource === 'provider') {
          return res.status(403).json({
            success: false,
            code: 'social_email_mismatch',
            error:
              'সোশ্যাল অ্যাকাউন্টের মূল ইমেইল যাচাই করা যায়নি। অনুগ্রহ করে পুনরায় শুরু করুন।',
          });
        }
        if (
          parsedChallenge?.firebaseUid &&
          decoded?.uid &&
          parsedChallenge.firebaseUid !== String(decoded.uid)
        ) {
          return res.status(403).json({
            success: false,
            code: 'social_uid_mismatch',
            error:
              'সোশ্যাল অ্যাকাউন্ট সেশনের সাথে অমিল পাওয়া গেছে। অনুগ্রহ করে আবার শুরু করুন।',
          });
        }
        if (decoded?.uid) trustedUid = String(decoded.uid);
        const tokenProvider = normalizeVerifiedSocialProvider(decoded?.firebase?.sign_in_provider);
        if (tokenProvider) trustedProvider = tokenProvider;
        if (typeof decoded?.name === 'string' && decoded.name.trim()) {
          trustedName = cleanInvisibleChars(decoded.name).trim();
        }
        if (typeof decoded?.picture === 'string' && decoded.picture.trim()) {
          trustedPhoto = decoded.picture.trim();
        }
      } catch {
        if (!parsedChallenge) {
          return res.status(401).json({
            success: false,
            error: 'সোশ্যাল লগইন সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
          });
        }
      }
    } else if (!parsedChallenge) {
      return res.status(401).json({
        success: false,
        error: 'ভেরিফিকেশন সেশন পাওয়া যায়নি বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় ওটিপি পাঠান।',
      });
    }

    if (!trustedProvider || !ALLOWED_SOCIAL_FIREBASE_PROVIDERS.has(trustedProvider)) {
      return res.status(400).json({
        success: false,
        error: 'অবৈধ সোশ্যাল লগইন প্রোভাইডার।',
      });
    }

    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'social_login_otp',
      identifier: cleanEmail,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    // OTP verified -> Look up existing user by email (case-insensitive) first and merge or create
    const result = await resolveOrProvisionSocialUser({
      firebaseUid: trustedUid,
      email: cleanEmail,
      emailVerified: true,
      otpVerified: true,
      name: trustedName,
      photoURL: trustedPhoto,
      provider: trustedProvider,
    });

    if (result.ok === false) {
      return res.status(result.statusCode).json({
        success: false,
        error: result.error,
      });
    }

    const clientProvider = toClientSocialProviderName(trustedProvider);

    return res.json({
      success: true,
      user: sanitizeUserForResponse({ ...result.user, rank: result.liveRank }),
      rollNumber: result.user.rollNumber,
      authToken: result.authToken,
      customToken: result.customToken,
      isNewUser: result.isNewUser,
      linkedExistingAccount: result.linkedExistingAccount,
      provider: clientProvider,
      message: result.isNewUser
        ? `স্বাগতম! আপনার Hasib Learn অ্যাকাউন্ট তৈরি হয়েছে (রোল: ${result.user.rollNumber})।`
        : 'ইমেইল যাচাই ও অ্যাকাউন্ট সংযুক্তি সফলভাবে সম্পন্ন হয়েছে!',
    });
  } catch (err: any) {
    console.error('[HasibLearn Social OTP Verify Error]:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'ওটিপি যাচাই করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

// Legacy direct social login endpoint — closed so Google, Facebook & GitHub
// accounts (including first-time sign-ups) can NEVER bypass mandatory Email OTP verification.
app.post('/api/auth/social-login', async (_req, res) => {
  return res.status(403).json({
    success: false,
    requiresOtpVerification: true,
    code: 'social_otp_required',
    error:
      'Google, Facebook বা GitHub দিয়ে প্রথমবার অ্যাকাউন্ট খুলতে বা লগইন করতে ৬ সংখ্যার ইমেইল ওটিপি যাচাইকরণ বাধ্যতামূলক।',
  });
});

// 1b. Social Email Fallback (Authenticated): Request 6-digit OTP & merge cleanly without 409 blocking
app.post('/api/auth/social/request-email-otp', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authCtx = req.auth!;
    const rawEmail = req.body?.email;
    const cleanEmail = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।',
      });
    }

    if (isAdminEmail(cleanEmail)) {
      return res.status(403).json({
        success: false,
        error: 'অ্যাডমিন ইমেইল সোশ্যাল অ্যাকাউন্টের সাথে যুক্ত করা যাবে না।',
      });
    }

    const scopedIdentifier = `${authCtx.uid}|${cleanEmail}`;
    const rateCheck = await checkAndApplyOtpRateLimits('social_email_link', scopedIdentifier);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        waitSeconds: rateCheck.waitSeconds,
        retryAfterSeconds: rateCheck.waitSeconds,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const dispatchResult = await dispatchAuthOtp(cleanEmail, 'email', code, 'signup');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'social_email_link',
      identifier: scopedIdentifier,
      method: 'email',
      code,
    });

    const emailDeliveryPayload = dispatchResult.emailDelivery || {
      channel: 'email' as const,
      purpose: 'signup',
      recipientMasked: maskIdentifier(cleanEmail),
      senderName: 'Hasib Learn',
      senderEmail: 'hasiblearnsupport@gmail.com',
      subject: 'Hasib Learn — ভেরিফিকেশন ওটিপি (OTP) কোড',
      referenceId: '',
      sentTimeDhaka: '',
      headingText: '',
      subtitleText: '',
      expiryText: '৫ মিনিট',
      provider: 'email_service',
      deliveredAt: new Date().toISOString(),
    };

    return res.status(200).json({
      success: true,
      expiresInSeconds: 300,
      emailDelivery: emailDeliveryPayload,
      message: `${cleanEmail} ঠিকানায় ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে।`,
    });
  } catch (err: any) {
    console.error('[HasibLearn Social Email OTP Request Error]:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'ইমেইল ভেরিফিকেশন ওটিপি পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

// 1c. Social Email Fallback (Authenticated): Verify 6-digit OTP and merge/save verified email to profile
app.post('/api/auth/social/verify-email-otp', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authCtx = req.auth!;
    const rawEmail = req.body?.email;
    const rawCode = req.body?.code;
    const cleanEmail = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
    const cleanCode = String(rawCode || '').trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।',
      });
    }
    if (!cleanCode || cleanCode.length < 4) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে ৬ সংখ্যার সঠিক ওটিপি কোড লিখুন।',
      });
    }
    if (isAdminEmail(cleanEmail)) {
      return res.status(403).json({
        success: false,
        error: 'অ্যাডমিন ইমেইল সোশ্যাল অ্যাকাউন্টের সাথে যুক্ত করা যাবে না।',
      });
    }

    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'social_email_link',
      identifier: `${authCtx.uid}|${cleanEmail}`,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    const currentSocialUser = await findUserByAnyIdentifier({ uid: authCtx.uid });
    const rawProvider = currentSocialUser?.provider || 'facebook';
    const normProvider = normalizeVerifiedSocialProvider(rawProvider) || 'facebook.com';
    const mergeRes = await resolveOrProvisionSocialUser({
      firebaseUid: authCtx.uid,
      email: cleanEmail,
      emailVerified: true,
      otpVerified: true,
      name: currentSocialUser?.name,
      photoURL: currentSocialUser?.photoURL || currentSocialUser?.avatarUrl,
      provider: normProvider,
    });

    if (mergeRes.ok === false) {
      return res.status(mergeRes.statusCode).json({
        success: false,
        error: mergeRes.error,
      });
    }

    return res.json({
      success: true,
      user: sanitizeUserForResponse({ ...mergeRes.user, rank: mergeRes.liveRank }),
      authToken: mergeRes.authToken,
      customToken: mergeRes.customToken,
      message: 'ইমেইল সফলভাবে যাচাই ও প্রোফাইলে সংরক্ষণ করা হয়েছে!',
    });
  } catch (err: any) {
    console.error('[HasibLearn Social Email OTP Verify Error]:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'ইমেইল ওটিপি যাচাই করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

// ============================================================================
// 🎯 Authoritative Roll Number Recovery Resolver
// Resolves existing account from verified email/phone/UID without ever
// generating a new roll, incrementing counter, or duplicating accounts.
// ============================================================================
async function resolveUserForRecovery(identifier: string): Promise<StoredUser | null> {
  const cleanId = normalizeIdentifier(identifier);
  if (!cleanId) return null;
  const isEmail = cleanId.includes('@');
  const adminFs = isFirestoreQuotaCooldownActive() ? null : getAdminFirestore();
  const adminAuth = getAdminAuth();

  let targetUid: string | null = null;
  let userRecordData: any = null;

  // 1. Resolve UID via Firebase Auth if available (Rule 15: Resolve to correct UID first)
  if (adminAuth) {
    try {
      if (isEmail) {
        const authUser = await adminAuth.getUserByEmail(cleanId.toLowerCase());
        if (authUser?.uid) targetUid = authUser.uid;
      } else {
        const cleanPhone = normalizePhoneNumber(cleanId);
        try {
          const authUser = await adminAuth.getUserByPhoneNumber(cleanPhone);
          if (authUser?.uid) targetUid = authUser.uid;
        } catch {
          if (!cleanPhone.startsWith('+')) {
            try {
              const authUser = await adminAuth.getUserByPhoneNumber(`+88${cleanPhone.replace(/^0+/, '')}`);
              if (authUser?.uid) targetUid = authUser.uid;
            } catch {}
          }
        }
      }
    } catch {}
  }

  // 2. Query Firestore users collection by email or phone to resolve UID
  if (adminFs && !targetUid) {
    try {
      const usersCol = adminFs.collection('users');
      if (isEmail) {
        const qSnap = await usersCol.where('email', '==', cleanId.toLowerCase()).limit(1).get();
        if (!qSnap.empty) {
          targetUid = qSnap.docs[0].id;
          userRecordData = qSnap.docs[0].data();
        }
      } else {
        const cleanPhone = normalizePhoneNumber(cleanId);
        let qSnap = await usersCol.where('phone', '==', cleanPhone).limit(1).get();
        if (qSnap.empty) {
          qSnap = await usersCol.where('phoneNumber', '==', cleanPhone).limit(1).get();
        }
        if (!qSnap.empty) {
          targetUid = qSnap.docs[0].id;
          userRecordData = qSnap.docs[0].data();
        }
      }
    } catch (fsErr: any) {
      console.warn('[Recovery] Firestore lookup notice:', fsErr?.message);
    }
  }

  // 3. If targetUid resolved, read existing document users/{uid} directly (Rule 14 & 15)
  if (adminFs && targetUid) {
    try {
      const userDoc = await adminFs.collection('users').doc(targetUid).get();
      if (userDoc.exists) {
        userRecordData = userDoc.data();
      }
    } catch (fsErr: any) {
      console.warn('[Recovery] Error fetching user doc by UID:', fsErr?.message);
    }
  }

  // 4. Also check local store if not in production or fallback
  if (!userRecordData) {
    const users = getStoredUsers();
    const local = users.find((u) => {
      const uEmail = (u.email || '').toLowerCase().trim();
      const uPhone1 = normalizePhoneNumber(u.phone || '');
      const uPhone2 = normalizePhoneNumber(u.phoneNumber || '');
      if (isEmail) return uEmail === cleanId.toLowerCase();
      const cleanPhone = normalizePhoneNumber(cleanId);
      return uPhone1 === cleanPhone || uPhone2 === cleanPhone;
    });
    if (local) {
      userRecordData = local;
      targetUid = local.uid || local.id;
    }
  }

  if (!userRecordData) return null;

  // 5. Retrieve EXISTING permanent Roll Number assigned to that account (Rules 1, 3, 11, 12, 13, 14)
  let permanentRoll = extractRollNumberFromUserData(userRecordData);

  // Check roll_registry if not found in doc
  if (!permanentRoll && adminFs && targetUid) {
    try {
      const regSnap = await adminFs.collection('roll_registry').where('uid', '==', targetUid).limit(1).get();
      if (!regSnap.empty) {
        const regData = regSnap.docs[0].data();
        const r = regData?.rollNumber || regSnap.docs[0].id;
        if (r && isValidRollNumber(r)) {
          permanentRoll = normalizeRollNumber(r);
        }
      }
    } catch {}
  }

  // Authoritative permanent roll for SuperAdmin Hasib Bhai
  if (!permanentRoll && (userRecordData.email === 'hasibdotcom2025@gmail.com' || targetUid === 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2')) {
    permanentRoll = 'HL-000001';
  }

  // Preserve existing role (and elevate any of the 5 designated platform admins)
  const resolvedRole = isAdminEmail(userRecordData.email)
    ? 'admin'
    : (userRecordData.role || 'student');

  return {
    id: targetUid || userRecordData.id || userRecordData.uid,
    uid: targetUid || userRecordData.uid || userRecordData.id,
    rollNumber: permanentRoll,
    name: userRecordData.name || '',
    email: userRecordData.email || '',
    phone: userRecordData.phone || userRecordData.phoneNumber || '',
    phoneNumber: userRecordData.phoneNumber || userRecordData.phone || '',
    role: resolvedRole,
    provider: userRecordData.provider || 'otp_password',
    classLevel: userRecordData.classLevel || 'HSC 2026',
    targetExam: userRecordData.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
    institution: userRecordData.institution || '',
    isPremium: Boolean(resolvedRole === 'admin' || userRecordData.isPremium),
    points: typeof userRecordData.points === 'number' ? userRecordData.points : 0,
    rank: typeof userRecordData.rank === 'number' ? userRecordData.rank : 0,
    streakDays: typeof userRecordData.streakDays === 'number' ? userRecordData.streakDays : 0,
    examsTaken: typeof userRecordData.examsTaken === 'number' ? userRecordData.examsTaken : 0,
    questionsSolved: typeof userRecordData.questionsSolved === 'number' ? userRecordData.questionsSolved : 0,
    avgAccuracy: typeof userRecordData.avgAccuracy === 'number' ? userRecordData.avgAccuracy : 0,
    joinedDate: userRecordData.joinedDate || 'আজ',
    createdAt: userRecordData.createdAt || new Date().toISOString(),
    updatedAt: userRecordData.updatedAt || new Date().toISOString(),
    lastLoginAt: userRecordData.lastLoginAt || new Date().toISOString(),
    passwordHash: userRecordData.passwordHash || userRecordData.password_hash,
    passwordSalt: userRecordData.passwordSalt || userRecordData.password_salt,
  };
}

// 5. Recover Roll Number: Request OTP
app.post('/api/auth/otp/request-recovery-otp', async (req, res) => {
  try {
    const { identifier } = req.body || {};
    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: 'অনুগ্রহ করে নিবন্ধিত ইমেইল বা ফোন নম্বর প্রদান করুন।',
        message: 'অনুগ্রহ করে নিবন্ধিত ইমেইল বা ফোন নম্বর প্রদান করুন।',
      });
    }

    const cleanId = normalizeIdentifier(identifier);
    const user = await resolveUserForRecovery(cleanId);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'এই ইমেইল বা মোবাইল নম্বরে কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
        message: 'এই ইমেইল বা মোবাইল নম্বরে কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
      });
    }

    // Rule 18: If the Roll Number cannot be found, show a clear error
    if (!user.rollNumber || !isValidRollNumber(user.rollNumber)) {
      return res.status(404).json({
        success: false,
        error: 'আপনার স্থায়ী রোল নম্বর খুঁজে পাওয়া যায়নি। নতুন রোল নম্বর তৈরি করা হবে না। Admin-এর সাথে যোগাযোগ করুন।',
        message: 'আপনার স্থায়ী রোল নম্বর খুঁজে পাওয়া যায়নি। নতুন রোল নম্বর তৈরি করা হবে না। Admin-এর সাথে যোগাযোগ করুন।',
      });
    }

    const rateCheck = await checkAndApplyOtpRateLimits('recovery', cleanId);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        message: rateCheck.error,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const method = cleanId.includes('@') ? 'email' : 'phone';
    const dispatchResult = await dispatchAuthOtp(cleanId, method, code, 'recovery');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
        message: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'recovery',
      identifier: cleanId,
      rollNumber: user.rollNumber,
      method,
      code,
    });

    return res.status(200).json({
      success: true,
      message: dispatchResult.message,
      expiresInSeconds: 300,
      ...(dispatchResult.emailDelivery ? { emailDelivery: dispatchResult.emailDelivery } : {}),
    });
  } catch (err: any) {
    console.error('Request recovery OTP error:', err);
    const errMsg = err?.message || 'ওটিপি পাঠাতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 6. Recover Roll Number: Verify OTP and Display Roll Number
app.post('/api/auth/otp/verify-recovery-otp', async (req, res) => {
  try {
    const { identifier, code } = req.body || {};
    if (!identifier || !code) {
      return res.status(400).json({
        success: false,
        error: 'ঠিকানা এবং ওটিপি কোড প্রদান করুন।',
        message: 'ঠিকানা এবং ওটিপি কোড প্রদান করুন।',
      });
    }

    const cleanId = normalizeIdentifier(identifier);
    const cleanCode = (code || '').trim();

    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'recovery',
      identifier: cleanId,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    // Retrieve user and authoritative permanent Roll Number
    const user = await resolveUserForRecovery(cleanId);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'ব্যবহারকারীর তথ্য পাওয়া যায়নি।',
        message: 'ব্যবহারকারীর তথ্য পাওয়া যায়নি।',
      });
    }

    const exactRoll = user.rollNumber || verification.record?.rollNumber;

    // Rule 18: If the Roll Number cannot be found, show a clear error
    if (!exactRoll || !isValidRollNumber(exactRoll)) {
      return res.status(404).json({
        success: false,
        error: 'আপনার স্থায়ী রোল নম্বর খুঁজে পাওয়া যায়নি। নতুন রোল নম্বর তৈরি করা হবে না। Admin-এর সাথে যোগাযোগ করুন।',
        message: 'আপনার স্থায়ী রোল নম্বর খুঁজে পাওয়া যায়নি। নতুন রোল নম্বর তৈরি করা হবে না। Admin-এর সাথে যোগাযোগ করুন।',
      });
    }

    return res.status(200).json({
      success: true,
      rollNumber: exactRoll,
      name: user.name,
      user: sanitizeUserForResponse({ ...user, rollNumber: exactRoll }),
      message: 'আপনার রোল নম্বর সফলভাবে উদ্ধার করা হয়েছে!',
    });
  } catch (err: any) {
    console.error('Verify recovery error:', err);
    const errMsg = err?.message || 'রোল নম্বর উদ্ধার করতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 7. Password Reset: Request OTP via Roll Number or Registered Email/Phone
app.post('/api/auth/otp/request-password-reset-otp', async (req, res) => {
  try {
    const { identifier, rollNumber } = req.body || {};
    if (!identifier && !rollNumber) {
      return res.status(400).json({
        success: false,
        error: 'রোল নম্বর অথবা নিবন্ধিত ইমেইল/ফোন নম্বর প্রদান করুন।',
        message: 'রোল নম্বর অথবা নিবন্ধিত ইমেইল/ফোন নম্বর প্রদান করুন।',
      });
    }

    const cleanRoll = rollNumber ? rollNumber.trim().toUpperCase() : '';
    const cleanId = identifier ? normalizeIdentifier(identifier) : '';

    let user: StoredUser | null = null;

    if (cleanRoll) {
      user = await findUserByAnyIdentifier({ rollNumber: cleanRoll });
    }

    if (!user && cleanId) {
      user = await findUserByAnyIdentifier({ identifier: cleanId });
    }

    if (!user && cleanRoll && (cleanRoll.includes('@') || cleanRoll.length >= 11)) {
      user = await findUserByAnyIdentifier({ identifier: cleanRoll });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'প্রদত্ত তথ্যের বিপরীতে কোনো অ্যাকাউন্ট পাওয়া যায়নি।',
        message: 'প্রদত্ত তথ্যের বিপরীতে কোনো অ্যাকাউন্ট পাওয়া যায়নি।',
      });
    }

    let targetId = '';
    let targetMethod: 'email' | 'phone' = 'email';

    if (identifier) {
      const cleanId = normalizeIdentifier(identifier);
      const isEmail = cleanId.includes('@');
      const uEmail = (user.email || '').toLowerCase().trim();
      const uPhone1 = normalizePhoneNumber(user.phone || '');
      const uPhone2 = normalizePhoneNumber(user.phoneNumber || '');

      if (isEmail && uEmail && cleanId === uEmail) {
        targetId = cleanId;
        targetMethod = 'email';
      } else if (!isEmail && (cleanId === uPhone1 || cleanId === uPhone2)) {
        targetId = cleanId;
        targetMethod = 'phone';
      }
    }

    if (!targetId) {
      if (user.email) {
        targetId = user.email.toLowerCase().trim();
        targetMethod = 'email';
      } else {
        targetId = normalizePhoneNumber(user.phone || user.phoneNumber || '');
        targetMethod = 'phone';
      }
    }

    const rateCheck = await checkAndApplyOtpRateLimits('password_reset', targetId);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({
        success: false,
        error: rateCheck.error,
        message: rateCheck.error,
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const dispatchResult = await dispatchAuthOtp(targetId, targetMethod, code, 'forgot_password');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
        message: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'password_reset',
      identifier: targetId,
      rollNumber: user.rollNumber,
      method: targetMethod,
      code,
    });
    if (identifier && normalizeIdentifier(identifier) !== targetId) {
      await createAndPersistOtpSession({
        purpose: 'password_reset',
        identifier: normalizeIdentifier(identifier),
        rollNumber: user.rollNumber,
        method: targetMethod,
        code,
      });
    }
    if (user.rollNumber) {
      await createAndPersistOtpSession({
        purpose: 'password_reset',
        identifier: user.rollNumber.toUpperCase(),
        rollNumber: user.rollNumber,
        method: targetMethod,
        code,
      });
    }

    return res.status(200).json({
      success: true,
      message: `আপনার নিবন্ধিত ${targetMethod === 'email' ? 'ইমেইলে' : 'মোবাইলে'} পাসওয়ার্ড রিসেট ওটিপি পাঠানো হয়েছে।`,
      expiresInSeconds: 300,
      targetIdentifier: targetId,
      rollNumber: user.rollNumber,
      ...(dispatchResult.emailDelivery ? { emailDelivery: dispatchResult.emailDelivery } : {}),
    });
  } catch (err: any) {
    console.error('Request password reset OTP error:', err);
    const errMsg = err?.message || 'পাসওয়ার্ড রিসেট ওটিপি পাঠাতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 8. Password Reset: Verify OTP and Set New Password (Server-Side Hashing)
app.post('/api/auth/otp/verify-password-reset', async (req, res) => {
  try {
    const { identifier, targetIdentifier, rollNumber, code, newPassword } = req.body || {};
    if ((!identifier && !targetIdentifier && !rollNumber) || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'ঠিকানা বা রোল নম্বর, ওটিপি কোড এবং নতুন পাসওয়ার্ড প্রদান করুন।',
        message: 'ঠিকানা বা রোল নম্বর, ওটিপি কোড এবং নতুন পাসওয়ার্ড প্রদান করুন।',
      });
    }

    const cleanPassword = newPassword.trim();
    const pwdCheck = validatePasswordStrength(cleanPassword);
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        error: pwdCheck.error,
        message: pwdCheck.error,
      });
    }

    const cleanId = identifier ? normalizeIdentifier(identifier) : '';
    const cleanTargetId = targetIdentifier ? normalizeIdentifier(targetIdentifier) : '';
    const cleanRoll = rollNumber ? rollNumber.trim().toUpperCase() : '';
    const cleanCode = code.trim();

    // Verify and consume OTP atomically across possible keys
    let lookupId = cleanTargetId || cleanId || cleanRoll;
    let verification = await verifyAndConsumeOtpAtomic({
      purpose: 'password_reset',
      identifier: lookupId,
      code: cleanCode,
    });
    if (!verification.success && cleanId && cleanId !== lookupId) {
      verification = await verifyAndConsumeOtpAtomic({
        purpose: 'password_reset',
        identifier: cleanId,
        code: cleanCode,
      });
    }
    if (!verification.success && cleanRoll && cleanRoll !== lookupId) {
      verification = await verifyAndConsumeOtpAtomic({
        purpose: 'password_reset',
        identifier: cleanRoll,
        code: cleanCode,
      });
    }

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
        remainingAttempts: verification.remainingAttempts,
      });
    }

    // OTP matches! Update password securely in users DB
    let user = await findUserByAnyIdentifier({
      rollNumber: verification.record?.rollNumber || cleanRoll,
      identifier: verification.record?.identifier || cleanTargetId || cleanId,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'ব্যবহারকারী পাওয়া যায়নি।',
        message: 'ব্যবহারকারী পাওয়া যায়নি।',
      });
    }

    // Generate fresh cryptographic hash and salt using scrypt
    const { hash: passwordHash, salt: passwordSalt } = hashPassword(cleanPassword);
    const passwordUpdatedAt = new Date().toISOString();
    user.passwordHash = passwordHash;
    user.passwordSalt = passwordSalt;
    (user as any).password_hash = passwordHash;
    (user as any).password_salt = passwordSalt;
    (user as any).passwordUpdatedAt = passwordUpdatedAt;
    user.updatedAt = passwordUpdatedAt;

    // Save updated password in Firestore and local store
    await saveUserDocument(user, {
      passwordHash,
      passwordSalt,
      updatedAt: passwordUpdatedAt,
    });

    // Authoritative Sync with Firebase Auth (Update existing or create if missing)
    const adminAuth = getAdminAuth();
    if (adminAuth && user.email && user.email.includes('@')) {
      try {
        let fbUid: string | null = null;
        try {
          const fbUser = await adminAuth.getUserByEmail(user.email.toLowerCase().trim());
          fbUid = fbUser.uid;
        } catch (getErr: any) {
          if (getErr?.code === 'auth/user-not-found') {
            const created = await adminAuth.createUser({
              uid: user.uid || user.id,
              email: user.email.toLowerCase().trim(),
              password: cleanPassword,
              displayName: user.name,
            });
            fbUid = created.uid;
          }
        }
        if (fbUid) {
          await adminAuth.updateUser(fbUid, { password: cleanPassword });
          await adminAuth.revokeRefreshTokens(fbUid);
          console.log(`[HasibLearn Password Reset] Synced password to Firebase Auth for UID ${fbUid}`);
        }
      } catch (fbErr: any) {
        console.warn('[HasibLearn Password Reset] Non-fatal Firebase Auth sync notice:', fbErr?.message);
      }
    }

    // Cleanup OTP keys and reset any login cooldown so user can login immediately with new password
    if (verification.record?.identifier) await removeOtpSession(computeOtpDocId('password_reset', verification.record.identifier));
    if (cleanId) await removeOtpSession(computeOtpDocId('password_reset', cleanId));
    if (cleanTargetId) await removeOtpSession(computeOtpDocId('password_reset', cleanTargetId));
    if (user.rollNumber) {
      const uRoll = user.rollNumber.toUpperCase();
      await removeOtpSession(computeOtpDocId('password_reset', uRoll));
      if (user.email) await removeOtpSession(computeOtpDocId('login', `${uRoll}_${normalizeIdentifier(user.email)}`));
      if (user.phone) await removeOtpSession(computeOtpDocId('login', `${uRoll}_${normalizeIdentifier(user.phone)}`));
      await clearFailedLoginAttempts(uRoll, user.email || user.phone || '');
    }

    return res.status(200).json({
      success: true,
      rollNumber: user.rollNumber,
      message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! নতুন পাসওয়ার্ড ও রোল নম্বর দিয়ে লগইন করুন।',
    });
  } catch (err: any) {
    console.error('Verify password reset error:', err);
    const errMsg = err?.message || 'পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে।';
    return res.status(500).json({
      success: false,
      error: errMsg,
      message: errMsg,
    });
  }
});

// 9. Update Phone Number: Request OTP (Strictly Authenticated)
app.post('/api/auth/otp/request-phone-change-otp', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { newPhone } = req.body;
    if (!newPhone) {
      return res.status(400).json({ error: 'নতুন মোবাইল নম্বর প্রদান করুন।' });
    }
    const cleanPhone = normalizePhoneNumber(newPhone);
    if (!cleanPhone || cleanPhone.length < 11) {
      return res.status(400).json({ error: 'সঠিক বাংলাদেশি মোবাইল নম্বর প্রদান করুন।' });
    }

    const rateCheck = await checkAndApplyOtpRateLimits('phone_change', cleanPhone);
    if (!rateCheck.allowed) {
      return res.status(rateCheck.statusCode || 429).json({ error: rateCheck.error });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const dispatchResult = await dispatchAuthOtp(cleanPhone, 'phone', code, 'signup');
    if (!dispatchResult.sent) {
      return res.status(400).json({
        success: false,
        error: dispatchResult.message,
        message: dispatchResult.message,
      });
    }

    await createAndPersistOtpSession({
      purpose: 'phone_change',
      identifier: cleanPhone,
      method: 'phone',
      code,
    });

    return res.status(200).json({
      success: true,
      message: `${cleanPhone} নম্বরে ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে।`,
      expiresInSeconds: 300,
    });
  } catch (err: any) {
    console.error('Request phone change OTP error:', err);
    const errMsg = err?.message || 'ওটিপি পাঠাতে সমস্যা হয়েছে।';
    return res.status(500).json({ success: false, error: errMsg, message: errMsg });
  }
});

// 10. Update Phone Number: Verify OTP and Save (Strictly Authenticated & IDOR Safe)
app.post('/api/auth/otp/verify-phone-change-otp', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const { newPhone, code } = req.body;
    if (!newPhone || !code) {
      return res.status(400).json({ success: false, error: 'মোবাইল নম্বর ও ওটিপি কোড প্রদান করুন।', message: 'মোবাইল নম্বর ও ওটিপি কোড প্রদান করুন।' });
    }
    const cleanPhone = normalizePhoneNumber(newPhone);
    const cleanCode = (code || '').toString().trim();

    const verification = await verifyAndConsumeOtpAtomic({
      purpose: 'phone_change',
      identifier: cleanPhone,
      code: cleanCode,
    });

    if (!verification.success) {
      return res.status(verification.statusCode || 400).json({
        success: false,
        error: verification.error,
        message: verification.error,
      });
    }

    // Update in Firestore and stored users strictly for authenticated user UID
    const user = await findUserByAnyIdentifier({ uid: authUid });
    if (user) {
      user.phone = cleanPhone;
      user.phoneNumber = cleanPhone;
      await saveUserDocument(user, { phone: cleanPhone, phoneNumber: cleanPhone });
    }

    return res.status(200).json({
      success: true,
      cleanPhone,
      message: 'মোবাইল নম্বর সফলভাবে যাচাই ও আপডেট করা হয়েছে!',
    });
  } catch (err: any) {
    console.error('Verify phone change OTP error:', err);
    const errMsg = err?.message || 'ওটিপি যাচাই করতে সমস্যা হয়েছে।';
    return res.status(500).json({ success: false, error: errMsg, message: errMsg });
  }
});

// Safe Firebase Admin SDK Diagnostics Endpoint
app.get('/api/auth/firebase-admin-health', (req, res) => {
  const saKeyConfigured = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT);
  const clientEmailConfigured = Boolean(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKeyConfigured = Boolean(process.env.FIREBASE_PRIVATE_KEY);
  const googleAppCredsConfigured = Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);

  let isInitialized = false;
  let initError: string | null = null;
  try {
    const admin = getAdminAuth();
    isInitialized = Boolean(admin);
  } catch (e: any) {
    initError = e?.message || 'Initialization exception';
  }

  return res.json({
    status: isInitialized ? 'ready' : 'unconfigured',
    projectId: loadFirebaseAppletConfig().projectId || 'hasiblearnbd',
    config: {
      FIREBASE_SERVICE_ACCOUNT_KEY: saKeyConfigured ? 'configured' : 'missing',
      FIREBASE_CLIENT_EMAIL: clientEmailConfigured ? 'configured' : 'missing',
      FIREBASE_PRIVATE_KEY: privateKeyConfigured ? 'configured' : 'missing',
      GOOGLE_APPLICATION_CREDENTIALS: googleAppCredsConfigured ? 'configured' : 'missing',
    },
    error: initError,
  });
});

// 15. Secure Password Reset API (Firebase Authentication Integration)
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, verificationToken, newPassword } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'ইমেইল এবং নতুন পাসওয়ার্ড আবশ্যক।',
        message: 'ইমেইল এবং নতুন পাসওয়ার্ড আবশ্যক।',
      });
    }

    // 1. Authoritative Transactional Token Verification & Consumption
    const tokenCheck = await verifyPasswordResetTokenAndConsume(cleanEmail, verificationToken);
    if (!tokenCheck.valid) {
      return res.status(tokenCheck.code === 'invalid_verification_token' ? 403 : 400).json({
        success: false,
        error: tokenCheck.error,
        message: tokenCheck.error,
        code: tokenCheck.code,
      });
    }

    // 2. Strong password criteria
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
        message: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
        code: 'password_too_short',
      });
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return res.status(400).json({
        success: false,
        error: 'পাসওয়ার্ডে বড় হাতের অক্ষর, ছোট হাতের অক্ষর এবং সংখ্যা থাকা বাধ্যতামূলক।',
        message: 'পাসওয়ার্ডে বড় হাতের অক্ষর, ছোট হাতের অক্ষর এবং সংখ্যা থাকা বাধ্যতামূলক।',
        code: 'password_complexity_failed',
      });
    }

    // 3. Obtain Firebase Admin Auth instance
    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      console.error('[HasibLearn Password Reset] Firebase Admin SDK is unconfigured. Cannot update Firebase Auth.');
      return res.status(503).json({
        success: false,
        error: 'সার্ভারে Firebase Admin SDK কনফিগার করা নেই। পাসওয়ার্ড ফায়ারবেসে আপডেট করতে FIREBASE_SERVICE_ACCOUNT_KEY যুক্ত করুন।',
        message: 'সার্ভারে Firebase Admin SDK কনফিগার করা নেই। পাসওয়ার্ড ফায়ারবেসে আপডেট করতে FIREBASE_SERVICE_ACCOUNT_KEY যুক্ত করুন।',
        code: 'firebase_admin_unconfigured',
        details: 'Firebase Service Account key is required on the backend to update Firebase Authentication user passwords.',
      });
    }

    // 4. Look up user by email in Firebase Auth (production project: hasib-learn)
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(cleanEmail);
    } catch (lookupErr: any) {
      console.error(`[HasibLearn Password Reset] Lookup failed for ${cleanEmail}:`, lookupErr.code, lookupErr.message);
      if (lookupErr.code === 'auth/user-not-found') {
        return res.status(404).json({
          success: false,
          error: 'এই ইমেইলে কোনো ফায়ারবেস অ্যাকাউন্ট পাওয়া যায়নি।',
          message: 'এই ইমেইলে কোনো ফায়ারবেস অ্যাকাউন্ট পাওয়া যায়নি।',
          code: 'user_not_found',
        });
      }
      return res.status(500).json({
        success: false,
        error: `ফায়ারবেস অ্যাকাউন্ট যাচাই করতে সমস্যা হয়েছে: ${lookupErr.message || lookupErr.code}`,
        message: `ফায়ারবেস অ্যাকাউন্ট যাচাই করতে সমস্যা হয়েছে: ${lookupErr.message || lookupErr.code}`,
        code: 'firebase_lookup_error',
      });
    }

    // 5. Update user password in Firebase Auth using existing UID (Requirements 10 & 11)
    try {
      await adminAuth.updateUser(userRecord.uid, {
        password: newPassword,
      });
      console.log(`[HasibLearn Password Reset] Password updated in Firebase Auth for user UID: ${userRecord.uid} (${cleanEmail})`);

      // Revoke all existing refresh tokens for security (Requirement 12)
      try {
        await adminAuth.revokeRefreshTokens(userRecord.uid);
      } catch (revErr) {
        console.warn('[HasibLearn Password Reset] Non-fatal revokeRefreshTokens warning:', revErr);
      }

      // Also sync password to Firestore & local users DB so Roll+Password login accepts the new password immediately
      const storedUser = await findUserByAnyIdentifier({
        email: cleanEmail,
        uid: userRecord.uid,
      });
      if (storedUser) {
        const { hash: passwordHash, salt: passwordSalt } = hashPassword(newPassword.trim());
        const passwordUpdatedAt = new Date().toISOString();
        storedUser.passwordHash = passwordHash;
        storedUser.passwordSalt = passwordSalt;
        (storedUser as any).password_hash = passwordHash;
        (storedUser as any).password_salt = passwordSalt;
        (storedUser as any).passwordUpdatedAt = passwordUpdatedAt;
        storedUser.updatedAt = passwordUpdatedAt;
        await saveUserDocument(storedUser, {
          passwordHash,
          passwordSalt,
          updatedAt: passwordUpdatedAt,
        });
        console.log(`[HasibLearn Password Reset] Synchronized password in Firestore & local store for ${cleanEmail}`);
      }
    } catch (updateErr: any) {
      console.error(`[HasibLearn Password Reset] updateUser failed for ${userRecord.uid}:`, updateErr);
      return res.status(500).json({
        success: false,
        error: `ফায়ারবেস পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে: ${updateErr.message || updateErr.code}`,
        message: `ফায়ারবেস পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে: ${updateErr.message || updateErr.code}`,
        code: 'password_update_failure',
      });
    }

    // 6. OTP session already consumed atomically by verifyPasswordResetTokenAndConsume

    return res.status(200).json({
      success: true,
      message: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।',
      uid: userRecord.uid,
    });
  } catch (err: any) {
    console.error('Reset password error:', err);
    return res.status(500).json({
      success: false,
      error: 'পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      message: 'পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      code: 'server_error',
    });
  }
});

// 16. Authenticated Change Password API (Works for Email, Phone, and OTP accounts)
app.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const authUid = req.auth!.uid;
    const rawCurrent = req.body?.currentPassword;
    const rawNew = req.body?.newPassword;

    if (typeof rawCurrent !== 'string' || typeof rawNew !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'বর্তমান পাসওয়ার্ড ও নতুন পাসওয়ার্ড উভয়ই আবশ্যক।',
      });
    }

    const cleanCurr = rawCurrent.trim();
    const cleanNew = rawNew.trim();

    if (!cleanCurr) {
      return res.status(400).json({
        success: false,
        error: 'বর্তমান পাসওয়ার্ড প্রদান করুন।',
      });
    }

    const pwdCheck = validatePasswordStrength(cleanNew);
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        error: pwdCheck.error || 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের (বড় হাতের, ছোট হাতের, সংখ্যা ও চিহ্নসহ) হতে হবে।',
      });
    }

    if (cleanCurr === cleanNew) {
      return res.status(400).json({
        success: false,
        error: 'নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।',
      });
    }

    const user = await findUserByAnyIdentifier({ uid: authUid, email: req.auth!.email });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'ব্যবহারকারীর অ্যাকাউন্ট পাওয়া যায়নি।',
      });
    }

    if ((user as any).isDeleted || user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        error: 'আপনার অ্যাকাউন্টটি স্থগিত বা নিষ্ক্রিয় করা হয়েছে।',
      });
    }

    const isCurrentValid = await verifyUserPasswordAuthoritative(user, rawCurrent);
    if (!isCurrentValid) {
      return res.status(401).json({
        success: false,
        error: 'বর্তমান পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে পুনরায় যাচাই করুন।',
      });
    }

    const { hash: passwordHash, salt: passwordSalt } = hashPassword(cleanNew);
    const updatedAt = new Date().toISOString();
    user.passwordHash = passwordHash;
    user.passwordSalt = passwordSalt;
    (user as any).password_hash = passwordHash;
    (user as any).password_salt = passwordSalt;
    (user as any).passwordUpdatedAt = updatedAt;
    user.updatedAt = updatedAt;

    await saveUserDocument(user, {
      passwordHash,
      passwordSalt,
      updatedAt,
    });

    const adminAuth = getAdminAuth();
    if (adminAuth && user.email && user.email.includes('@')) {
      try {
        let fbUid: string | null = null;
        try {
          const fbUser = await adminAuth.getUserByEmail(user.email.toLowerCase().trim());
          fbUid = fbUser.uid;
        } catch (getErr: any) {
          if (getErr?.code === 'auth/user-not-found') {
            const created = await adminAuth.createUser({
              uid: user.uid || user.id,
              email: user.email.toLowerCase().trim(),
              password: cleanNew,
              displayName: user.name,
            });
            fbUid = created.uid;
          }
        }
        if (fbUid) {
          await adminAuth.updateUser(fbUid, { password: cleanNew });
        }
      } catch (fbErr: any) {
        console.warn('[HasibLearn Change Password] Non-fatal Firebase Auth sync notice:', fbErr?.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে। পরবর্তী লগইনে নতুন পাসওয়ার্ড ব্যবহার করুন।',
    });
  } catch (err: any) {
    console.error('Change password error:', err);
    return res.status(500).json({
      success: false,
      error: 'পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

// ============================================================================
// 📡 HASIBLEARN — AUTOMATIC LIVE APP UPDATE & OVER-THE-AIR (OTA) SYNC ENGINE
// Enables live content, CMS, notices, and native version management across all devices
// without requiring repeated APK downloads or re-installations.
// ============================================================================

interface LiveAppNotice {
  id: string;
  titleBn: string;
  messageBn: string;
  priority: 'urgent' | 'normal' | 'info';
  targetGroup: 'all' | 'students' | 'teachers';
  actionUrl?: string;
  bannerUrl?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  active: boolean;
  publishedBy: string;
}

interface AppVersionConfig {
  currentNativeVersion: string;
  latestNativeVersion: string;
  minRequiredVersion: string;
  forceUpdate: boolean;
  updateUrl: string;
  releaseNotesBn: string;
  lastUpdatedAt: string;
  contentSyncActive: boolean;
}

const APP_NOTICES_FILE = path.join(DATA_DIR, 'app_notices.json');
const APP_VERSION_CONFIG_FILE = path.join(DATA_DIR, 'app_version_config.json');
const LIVE_REVISION_FILE = path.join(DATA_DIR, 'live_revision.json');
const LIVE_EVENTS_FILE = path.join(DATA_DIR, 'live_events.json');
const MAX_LIVE_EVENT_HISTORY = 200;

interface LiveEventRecord {
  eventId: string;
  revision: number;
  contentVersion: string;
  type: 'notice_published' | 'notice_deleted' | 'content_updated' | 'app_version_updated' | 'cms_updated';
  payload?: any;
  timestamp: string;
}

// Memory store & active SSE clients set
const liveStreamClients = new Set<express.Response>();
let lastContentRevision = 1;
let lastContentVersionHash = `v_1_${Date.now()}`;
let liveEventHistory: LiveEventRecord[] = [];

try {
  if (fs.existsSync(LIVE_REVISION_FILE)) {
    const parsedRev = JSON.parse(fs.readFileSync(LIVE_REVISION_FILE, 'utf8'));
    if (parsedRev && typeof parsedRev.revision === 'number' && parsedRev.revision >= 1) {
      lastContentRevision = parsedRev.revision;
    }
    if (parsedRev && typeof parsedRev.contentVersion === 'string' && parsedRev.contentVersion) {
      lastContentVersionHash = parsedRev.contentVersion;
    }
  }
} catch {}

try {
  if (fs.existsSync(LIVE_EVENTS_FILE)) {
    const parsedEvents = JSON.parse(fs.readFileSync(LIVE_EVENTS_FILE, 'utf8'));
    if (Array.isArray(parsedEvents)) {
      liveEventHistory = parsedEvents.slice(-MAX_LIVE_EVENT_HISTORY);
    }
  }
} catch {}

function saveLiveSyncMetadata(): void {
  try {
    atomicWriteFileSync(
      LIVE_REVISION_FILE,
      JSON.stringify({ revision: lastContentRevision, contentVersion: lastContentVersionHash }, null, 2)
    );
    atomicWriteFileSync(
      LIVE_EVENTS_FILE,
      JSON.stringify(liveEventHistory.slice(-MAX_LIVE_EVENT_HISTORY), null, 2)
    );
  } catch (err) {
    console.warn('[HasibLearn Live Update] Warning saving live sync metadata:', err);
  }
}

function loadLiveNotices(): LiveAppNotice[] {
  try {
    if (fs.existsSync(APP_NOTICES_FILE)) {
      const data = JSON.parse(fs.readFileSync(APP_NOTICES_FILE, 'utf8'));
      if (Array.isArray(data)) return data;
    }
  } catch (err) {}
  // Default welcome notice
  return [
    {
      id: 'notif_welcome_default',
      titleBn: 'Hasib Learn-এ আপনাকে স্বাগতম!',
      messageBn: 'এইচএসসি ও ভর্তি পরীক্ষার সকল লাইভ ক্লাস, রুটিন এবং প্র্যাকটিস টেস্ট নিয়মিত আপডেট হচ্ছে। কোনো সমস্যা হলে আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন।',
      priority: 'info',
      targetGroup: 'all',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      active: true,
      publishedBy: 'Hasib Learn Admin',
    },
  ];
}

function saveLiveNotices(notices: LiveAppNotice[]): void {
  try {
    atomicWriteFileSync(APP_NOTICES_FILE, JSON.stringify(notices, null, 2));
  } catch (err) {
    console.warn('[HasibLearn Live Update] Warning saving notices to disk:', err);
  }
}

function loadAppVersionConfig(): AppVersionConfig {
  try {
    if (fs.existsSync(APP_VERSION_CONFIG_FILE)) {
      const data = JSON.parse(fs.readFileSync(APP_VERSION_CONFIG_FILE, 'utf8'));
      if (data && data.latestNativeVersion) return data;
    }
  } catch (err) {}
  return {
    currentNativeVersion: '1.2.0',
    latestNativeVersion: '1.2.0',
    minRequiredVersion: '1.0.0',
    forceUpdate: false,
    updateUrl: 'https://play.google.com/store/apps/details?id=com.hasiblearn.app',
    releaseNotesBn: 'অ্যাপের পারফরম্যান্স বৃদ্ধি ও বাগ ফিক্স করা হয়েছে। সমস্ত কন্টেন্ট ও ক্লাস স্বয়ংক্রিয়ভাবে লাইভ আপডেট হচ্ছে।',
    lastUpdatedAt: new Date().toISOString(),
    contentSyncActive: true,
  };
}

function saveAppVersionConfig(config: AppVersionConfig): void {
  try {
    atomicWriteFileSync(APP_VERSION_CONFIG_FILE, JSON.stringify(config, null, 2));
  } catch (err) {
    console.warn('[HasibLearn Live Update] Warning saving version config to disk:', err);
  }
}

// =========================================================================
// 🔄 UNIVERSAL ADMIN REAL-TIME PERSISTENCE & LIVE SYNC API ENGINE
// Hierarchy, Question Bank, Courses/Classes/Live Classes, App Control Center,
// Theme Engine, Home Content & Job Solution, Teachers Directory, Subscription Plans
// =========================================================================

function writeJsonStrict(filePath: string, data: any): void {
  atomicWriteFileSync(filePath, JSON.stringify(data, null, 2));
}

function readJsonFileSafe<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
    }
  } catch {}
  return fallback;
}

// --- Store Files ---
const HIERARCHY_FILE = path.join(DATA_DIR, 'hierarchy_state.json');
const QUESTION_BANK_FILE = path.join(DATA_DIR, 'question_bank.json');
const QUESTION_REPORTS_FILE = path.join(DATA_DIR, 'question_reports.json');
const COURSES_STATE_FILE = path.join(DATA_DIR, 'courses_store.json');
const APP_CONTROL_FILE = path.join(DATA_DIR, 'app_control_state.json');
const THEME_ENGINE_FILE = path.join(DATA_DIR, 'theme_engine_state.json');
const HOME_CONTENT_FILE = path.join(DATA_DIR, 'home_content_state.json');
const JOB_SOLUTION_FILE = path.join(DATA_DIR, 'job_solution_state.json');
const TEACHERS_DIR_FILE = path.join(DATA_DIR, 'teachers_directory.json');
const SUB_PLANS_FILE = path.join(DATA_DIR, 'subscription_plans.json');

// --- In-memory caches hydrated lazily from disk & Firestore ---
let hierarchyStateCache: {
  initialized: boolean;
  subjects: any[];
  topics: any[];
  subtopics: any[];
  updatedAt?: string;
  updatedBy?: string;
} = readJsonFileSafe(HIERARCHY_FILE, {
  initialized: false,
  subjects: [],
  topics: [],
  subtopics: [],
});

let questionBankCache: any[] = (() => {
  const raw = readJsonFileSafe<any>(QUESTION_BANK_FILE, null);
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.questions)) return raw.questions;
  return [];
})();

let questionBankMetaCache: { purgedFlag?: boolean; updatedAt?: string } = {
  purgedFlag: fs.existsSync(QUESTION_BANK_FILE) && questionBankCache.length === 0,
};

let questionReportsCache: any[] = readJsonFileSafe<any[]>(QUESTION_REPORTS_FILE, []);

let coursesStateCache: {
  initialized: boolean;
  courses: any[];
  classes: any[];
  liveClasses: any[];
  updatedAt?: string;
  updatedBy?: string;
} = (() => {
  const raw = readJsonFileSafe<any>(COURSES_STATE_FILE, null);
  if (raw && !Array.isArray(raw) && typeof raw === 'object') {
    return {
      initialized: raw.initialized !== false && Boolean(raw.courses?.length || raw.classes?.length || raw.liveClasses?.length || raw.initialized),
      courses: Array.isArray(raw.courses) ? raw.courses : [],
      classes: Array.isArray(raw.classes) ? raw.classes : [],
      liveClasses: Array.isArray(raw.liveClasses) ? raw.liveClasses : [],
      updatedAt: raw.updatedAt,
      updatedBy: raw.updatedBy,
    };
  }
  if (Array.isArray(raw)) {
    return { initialized: raw.length > 0, courses: raw, classes: [], liveClasses: [] };
  }
  return { initialized: false, courses: [], classes: [], liveClasses: [] };
})();

let appControlStateCache: {
  initialized: boolean;
  publishedSections: any[];
  publishedItems: any[];
  publishedBanners: any[];
  draftSections: any[];
  draftItems: any[];
  draftBanners: any[];
  history: any[];
  updatedAt?: string;
  updatedBy?: string;
} = readJsonFileSafe(APP_CONTROL_FILE, {
  initialized: false,
  publishedSections: [],
  publishedItems: [],
  publishedBanners: [],
  draftSections: [],
  draftItems: [],
  draftBanners: [],
  history: [],
});

let themeEngineStateCache: {
  initialized: boolean;
  themes: Record<string, any> | any[];
  tokens: Record<string, any> | any[] | null;
  history: any[];
  updatedAt?: string;
  updatedBy?: string;
} = readJsonFileSafe(THEME_ENGINE_FILE, {
  initialized: false,
  themes: {},
  tokens: null,
  history: [],
});

let homeContentStateCache: {
  initialized: boolean;
  categories: any[];
  tabItems: any[];
  updatedAt?: string;
  updatedBy?: string;
} = readJsonFileSafe(HOME_CONTENT_FILE, {
  initialized: false,
  categories: [],
  tabItems: [],
});

let jobSolutionStateCache: {
  initialized: boolean;
  categories: any[];
  subjects: any[];
  years: any[];
  papers: any[];
  questions: any[];
  modelTests: any[];
  updatedAt?: string;
  updatedBy?: string;
} = readJsonFileSafe(JOB_SOLUTION_FILE, {
  initialized: false,
  categories: [],
  subjects: [],
  years: [],
  papers: [],
  questions: [],
  modelTests: [],
});

let teachersDirectoryCache: any[] = readJsonFileSafe<any[]>(TEACHERS_DIR_FILE, []);
let teachersDirectoryInitialized = fs.existsSync(TEACHERS_DIR_FILE) && teachersDirectoryCache.length > 0;

let subscriptionPlansCache: any[] = readJsonFileSafe<any[]>(SUB_PLANS_FILE, []);
let subscriptionPlansInitialized = fs.existsSync(SUB_PLANS_FILE) && subscriptionPlansCache.length > 0;

// --- Cloud hydration hooks wired into ensureFirebaseHydrated ---
function hydrateHierarchyFromCloud(doc: any): void {
  if (!doc || typeof doc !== 'object') return;
  if (Array.isArray(doc.subjects) || Array.isArray(doc.topics) || Array.isArray(doc.subtopics)) {
    hierarchyStateCache = {
      initialized: true,
      subjects: Array.isArray(doc.subjects) ? doc.subjects : [],
      topics: Array.isArray(doc.topics) ? doc.topics : [],
      subtopics: Array.isArray(doc.subtopics) ? doc.subtopics : [],
      updatedAt: doc.updatedAt,
      updatedBy: doc.updatedBy,
    };
    try {
      writeJsonStrict(HIERARCHY_FILE, hierarchyStateCache);
    } catch {}
  }
}

function hydrateQuestionBankFromCloud(docs: any[]): void {
  if (!Array.isArray(docs) || docs.length === 0) return;
  questionBankCache = docs.filter((q) => q && q.id);
  questionBankMetaCache.purgedFlag = false;
  try {
    writeJsonStrict(QUESTION_BANK_FILE, questionBankCache);
  } catch {}
}

function hydrateCoursesFromCloud(raw: any): void {
  if (!raw) return;
  if (Array.isArray(raw)) {
    coursesStateCache = {
      ...coursesStateCache,
      initialized: raw.length > 0,
      courses: raw.filter(Boolean),
    };
  } else if (typeof raw === 'object') {
    coursesStateCache = {
      initialized: true,
      courses: Array.isArray(raw.courses) ? raw.courses : coursesStateCache.courses,
      classes: Array.isArray(raw.classes) ? raw.classes : coursesStateCache.classes,
      liveClasses: Array.isArray(raw.liveClasses) ? raw.liveClasses : coursesStateCache.liveClasses,
      updatedAt: raw.updatedAt,
      updatedBy: raw.updatedBy,
    };
  }
  try {
    writeJsonStrict(COURSES_STATE_FILE, coursesStateCache);
  } catch {}
}

function hydrateAppControlFromCloud(doc: any): void {
  if (!doc || typeof doc !== 'object') return;
  appControlStateCache = {
    initialized: true,
    publishedSections: Array.isArray(doc.publishedSections) ? doc.publishedSections : [],
    publishedItems: Array.isArray(doc.publishedItems) ? doc.publishedItems : [],
    publishedBanners: Array.isArray(doc.publishedBanners) ? doc.publishedBanners : [],
    draftSections: Array.isArray(doc.draftSections) ? doc.draftSections : [],
    draftItems: Array.isArray(doc.draftItems) ? doc.draftItems : [],
    draftBanners: Array.isArray(doc.draftBanners) ? doc.draftBanners : [],
    history: Array.isArray(doc.history) ? doc.history : [],
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
  try {
    writeJsonStrict(APP_CONTROL_FILE, appControlStateCache);
  } catch {}
}

function hydrateThemeEngineFromCloud(doc: any): void {
  if (!doc || typeof doc !== 'object') return;
  themeEngineStateCache = {
    initialized: true,
    themes:
      Array.isArray(doc.themes) || (doc.themes && typeof doc.themes === 'object')
        ? doc.themes
        : {},
    tokens:
      doc.tokens && typeof doc.tokens === 'object'
        ? doc.tokens
        : null,
    history: Array.isArray(doc.history) ? doc.history : [],
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
  try {
    writeJsonStrict(THEME_ENGINE_FILE, themeEngineStateCache);
  } catch {}
}

function hydrateTeachersDirectoryFromCloud(docs: any[]): void {
  if (!Array.isArray(docs) || docs.length === 0) return;
  teachersDirectoryCache = docs.filter((t) => t && t.id);
  teachersDirectoryInitialized = true;
  try {
    writeJsonStrict(TEACHERS_DIR_FILE, teachersDirectoryCache);
  } catch {}
}

function hydrateSubscriptionPlansFromCloud(docs: any[]): void {
  if (!Array.isArray(docs) || docs.length === 0) return;
  subscriptionPlansCache = docs.filter((p) => p && p.id);
  subscriptionPlansInitialized = true;
  try {
    writeJsonStrict(SUB_PLANS_FILE, subscriptionPlansCache);
  } catch {}
}

function hydrateHomeContentFromCloud(doc: any): void {
  if (!doc || typeof doc !== 'object') return;
  homeContentStateCache = {
    initialized: true,
    categories: Array.isArray(doc.categories) ? doc.categories : [],
    tabItems: Array.isArray(doc.tabItems) ? doc.tabItems : [],
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
  try {
    writeJsonStrict(HOME_CONTENT_FILE, homeContentStateCache);
  } catch {}
}

function hydrateJobSolutionFromCloud(doc: any): void {
  if (!doc || typeof doc !== 'object') return;
  jobSolutionStateCache = {
    initialized: true,
    categories: Array.isArray(doc.categories) ? doc.categories : [],
    subjects: Array.isArray(doc.subjects) ? doc.subjects : [],
    years: Array.isArray(doc.years) ? doc.years : [],
    papers: Array.isArray(doc.papers) ? doc.papers : [],
    questions: Array.isArray(doc.questions) ? doc.questions : [],
    modelTests: Array.isArray(doc.modelTests) ? doc.modelTests : [],
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
  try {
    writeJsonStrict(JOB_SOLUTION_FILE, jobSolutionStateCache);
  } catch {}
}

function hydrateExamsStoreFromCloud(docs: any[]): void {
  if (!Array.isArray(docs) || docs.length === 0) return;
  docs.forEach((e) => {
    if (e && e.id) {
      roleManagedExamsStore.set(e.id, e);
    }
  });
  persistRoleManagedExams();
}

async function ensureFirebaseHydrated(): Promise<void> {
  await firebasePersistence.hydrateStores({
    cmsPageConfigsStore,
    cmsDynamicFormatsStore,
    cmsVersionHistoryStore,
    cmsAuditLogsStore,
    universalFormatsStore,
    setHasLoadedFormats: (v: boolean) => {
      hasLoadedFormatsFromDb = v;
    },
    setHasLoadedUniversalFormats: (v: boolean) => {
      hasLoadedUniversalFormats = v;
    },
    saveCmsPagesCache: persistCmsPagesToDisk,
    saveCmsFormatsCache: persistCmsFormatsToDisk,
    saveUniversalFormatsCache: persistUniversalFormatsToDisk,
    saveFlashcardsCache: saveFlashcardsToDisk,
    saveTabItemsCache: saveHomeTabItemsToDisk,
    saveNotesPdfCache: saveNotesPdfToDisk,
    saveTombstonesCache: saveContentTombstones,
    saveNoticesCache: saveLiveNotices,
    saveVersionConfigCache: saveAppVersionConfig,
    saveSocialLinksCache: saveSocialLinksToDisk,
    saveGlobalConfigCache: saveGlobalConfigToDisk,
    saveHierarchyCache: hydrateHierarchyFromCloud,
    saveQuestionBankCache: hydrateQuestionBankFromCloud,
    saveCoursesCache: hydrateCoursesFromCloud,
    saveAppControlCache: hydrateAppControlFromCloud,
    saveThemeEngineCache: hydrateThemeEngineFromCloud,
    saveTeachersDirectoryCache: hydrateTeachersDirectoryFromCloud,
    saveSubscriptionPlansCache: hydrateSubscriptionPlansFromCloud,
    saveHomeContentCache: hydrateHomeContentFromCloud,
    saveJobSolutionCache: hydrateJobSolutionFromCloud,
    saveExamsStoreCache: hydrateExamsStoreFromCloud,
    getLiveState: () => ({
      revision: lastContentRevision,
      contentVersion: lastContentVersionHash,
      history: liveEventHistory,
    }),
    setLiveState: (revision: number, contentVersion: string, history: any[]) => {
      lastContentRevision = revision;
      lastContentVersionHash = contentVersion;
      liveEventHistory = history;
    },
    saveLiveSyncCache: saveLiveSyncMetadata,
  });

  const adminFs = getAdminFirestore();
  if (adminFs) {
    try {
      const bcsMetaSnap = await adminFs.collection('appSettings').doc('bcs_seed_meta').get();
      if (bcsMetaSnap.exists) {
        const dIds = bcsMetaSnap.data()?.deletedIds;
        if (Array.isArray(dIds)) {
          dIds.forEach((id) => typeof id === 'string' && bcsSeedTombstonesStore.add(id));
          persistBcsSeedTombstones();
        }
      }
    } catch {}
  }

  const backfilledIds = backfillMissingBcsSeeds();
  if (backfilledIds.length > 0) {
    persistUniversalFormatsToDisk();
    for (const bid of backfilledIds) {
      if (REAL_QUESTION_SEED_IDS.has(bid)) {
        const rec = universalFormatsStore.get(bid);
        if (rec) {
          firebasePersistence.writeDoc('universal_formats', bid, rec, true).catch(() => {});
        }
      }
    }
  }
}

// Global broadcast dispatcher for real-time live events across all connected Android & Web clients
function broadcastLiveAppUpdate(event: {
  type: 'notice_published' | 'notice_deleted' | 'content_updated' | 'app_version_updated' | 'cms_updated';
  payload?: any;
  timestamp?: string;
}): void {
  lastContentRevision += 1;
  lastContentVersionHash = `v_${lastContentRevision}_${Date.now()}`;
  const eventId = `evt_${lastContentRevision}_${Date.now()}`;
  const timestamp = event.timestamp || new Date().toISOString();
  const payloadData: LiveEventRecord = {
    ...event,
    eventId,
    revision: lastContentRevision,
    contentVersion: lastContentVersionHash,
    timestamp,
  };

  liveEventHistory.push(payloadData);
  if (liveEventHistory.length > MAX_LIVE_EVENT_HISTORY) {
    liveEventHistory = liveEventHistory.slice(-MAX_LIVE_EVENT_HISTORY);
  }
  saveLiveSyncMetadata();
  firebasePersistence.persistLiveSyncEventToCloud(payloadData).catch(() => {});

  const eventString = `id: ${eventId}\nevent: live_update\ndata: ${JSON.stringify(payloadData)}\n\n`;

  for (const client of liveStreamClients) {
    try {
      client.write(eventString);
    } catch {
      liveStreamClients.delete(client);
    }
  }
}

function isLiveNoticeVisibleNow(n: any): boolean {
  if (!n || !n.active || n.status === 'cancelled') return false;
  if (n.status === 'scheduled' && n.scheduledAt) {
    const schedMs = new Date(n.scheduledAt).getTime();
    if (!isNaN(schedMs) && schedMs > Date.now()) return false;
  }
  return true;
}

const SERVER_BOOT_TIME = Date.now();
function computeWebBuildSignature(): { webBuildId: string; entryAsset: string } {
  const isProdMode = isProduction();
  if (!isProdMode) {
    return {
      webBuildId: `dev_${SERVER_BOOT_TIME}`,
      entryAsset: '',
    };
  }
  const distIndexPath = path.join(process.cwd(), 'dist', 'index.html');
  try {
    if (fs.existsSync(distIndexPath)) {
      const html = fs.readFileSync(distIndexPath, 'utf8');
      const assetMatch = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/i);
      const entryAsset = assetMatch ? assetMatch[1] : '';
      const digest = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
      const gitCommit = (process.env.RENDER_GIT_COMMIT || '').trim().slice(0, 8);
      return {
        webBuildId: gitCommit ? `${gitCommit}_${digest}` : digest,
        entryAsset,
      };
    }
  } catch {}
  const fallbackCommit = (process.env.RENDER_GIT_COMMIT || '').trim().slice(0, 12);
  return {
    webBuildId: fallbackCommit || `boot_${SERVER_BOOT_TIME}`,
    entryAsset: '',
  };
}

const { webBuildId: SERVER_WEB_BUILD_ID, entryAsset: SERVER_ENTRY_ASSET } = computeWebBuildSignature();

// Light no-store endpoint so mobile APK / WebView can verify live deployed Render build
app.get('/api/app/version', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.json({
    success: true,
    webBuildId: SERVER_WEB_BUILD_ID,
    entryAsset: SERVER_ENTRY_ASSET,
    contentVersion: lastContentVersionHash,
    revision: lastContentRevision,
    serverTime: new Date().toISOString(),
  });
});

// 1. GET /api/app/live-sync: Cold-start or foreground sync endpoint for all app clients
app.get('/api/app/live-sync', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  try {
    await ensureFirebaseHydrated();
    const notices = loadLiveNotices().filter(isLiveNoticeVisibleNow);
    const versionConfig = loadAppVersionConfig();

    // Check Firestore for newer version config or notices if connected
    const adminFs = getAdminFirestore();
    let cloudVersionConfig = versionConfig;
    if (adminFs) {
      try {
        const snap = await adminFs.collection('appSettings').doc('version_config').get();
        if (snap.exists) {
          cloudVersionConfig = { ...versionConfig, ...snap.data() };
        }
      } catch {}
    }

    const latestEvt = liveEventHistory.length > 0 ? liveEventHistory[liveEventHistory.length - 1] : null;
    return res.json({
      success: true,
      revision: lastContentRevision,
      lastEventId: latestEvt ? latestEvt.eventId : null,
      contentVersion: lastContentVersionHash,
      webBuildId: SERVER_WEB_BUILD_ID,
      entryAsset: SERVER_ENTRY_ASSET,
      serverTime: new Date().toISOString(),
      notices,
      versionConfig: cloudVersionConfig,
      stats: {
        activeNoticesCount: notices.length,
        liveClientsConnected: liveStreamClients.size,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'লাইভ সিঙ্ক ডেটা পেতে ব্যর্থ হয়েছে।' });
  }
});

// 2. GET /api/app/live-stream: Zero-latency Server-Sent Events (SSE) real-time channel
app.get('/api/app/live-stream', async (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  res.write(': connected\n\n');
  await ensureFirebaseHydrated();

  const latestEvt = liveEventHistory.length > 0 ? liveEventHistory[liveEventHistory.length - 1] : null;
  const rawLastEventId =
    (typeof req.headers['last-event-id'] === 'string' ? req.headers['last-event-id'].trim() : '') ||
    (typeof req.query?.lastEventId === 'string' ? req.query.lastEventId.trim() : '');

  // Send current state as initial event
  const visibleNotices = loadLiveNotices().filter(isLiveNoticeVisibleNow);
  const initialPayload = JSON.stringify({
    type: 'sync_state',
    eventId: latestEvt ? latestEvt.eventId : `sync_${lastContentRevision}`,
    revision: lastContentRevision,
    contentVersion: lastContentVersionHash,
    webBuildId: SERVER_WEB_BUILD_ID,
    entryAsset: SERVER_ENTRY_ASSET,
    payload: {
      notices: visibleNotices,
      versionConfig: loadAppVersionConfig(),
    },
    notices: visibleNotices,
    versionConfig: loadAppVersionConfig(),
    timestamp: new Date().toISOString(),
  });
  res.write(`id: ${latestEvt ? latestEvt.eventId : `sync_${lastContentRevision}`}\nevent: live_update\ndata: ${initialPayload}\n\n`);

  // Reconnect Replay / Cursor Recovery using Last-Event-ID
  if (rawLastEventId) {
    const matchIdx = liveEventHistory.findIndex((e) => e.eventId === rawLastEventId);
    if (matchIdx >= 0) {
      const missed = liveEventHistory.slice(matchIdx + 1);
      for (const evt of missed) {
        res.write(`id: ${evt.eventId}\nevent: live_update\ndata: ${JSON.stringify(evt)}\n\n`);
      }
    } else if (rawLastEventId !== `sync_${lastContentRevision}`) {
      const refreshPayload = JSON.stringify({
        type: 'full_refresh_required',
        reason: 'cursor_not_found_or_evicted',
        revision: lastContentRevision,
        contentVersion: lastContentVersionHash,
        webBuildId: SERVER_WEB_BUILD_ID,
        entryAsset: SERVER_ENTRY_ASSET,
        timestamp: new Date().toISOString(),
      });
      res.write(`id: refresh_${lastContentRevision}\nevent: live_update\ndata: ${refreshPayload}\n\n`);
    }
  }

  liveStreamClients.add(res);

  // Heartbeat ping every 25s to keep mobile connection alive through proxies
  const heartbeatTimer = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeatTimer);
      liveStreamClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeatTimer);
    liveStreamClients.delete(res);
  });
});

// 3. POST /api/admin/app/publish-notice: Admin publishes a live notice & broadcasts over the air
app.post('/api/admin/app/publish-notice', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { titleBn, messageBn, priority, targetGroup, actionUrl, bannerUrl, expiresAt } = req.body || {};

    if (!titleBn || !titleBn.trim()) {
      return res.status(400).json({ error: 'নোটিশের শিরোনাম (titleBn) আবশ্যক।' });
    }
    if (!messageBn || !messageBn.trim()) {
      return res.status(400).json({ error: 'নোটিশের বিস্তারিত বিবরণ (messageBn) আবশ্যক।' });
    }

    const newNotice: LiveAppNotice = {
      id: `notice_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      titleBn: titleBn.trim(),
      messageBn: messageBn.trim(),
      priority: priority === 'urgent' || priority === 'info' ? priority : 'normal',
      targetGroup: targetGroup === 'students' || targetGroup === 'teachers' ? targetGroup : 'all',
      actionUrl: actionUrl?.trim() || undefined,
      bannerUrl: bannerUrl?.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      expiresAt: expiresAt || undefined,
      active: true,
      publishedBy: req.auth!.email || req.auth!.uid,
    };

    const notices = loadLiveNotices();
    notices.unshift(newNotice);
    saveLiveNotices(notices);

    // Persist to Firestore safely (strips undefined optional properties)
    await firebasePersistence.writeDoc('app_notices', newNotice.id, newNotice, true);

    // Broadcast instant update to all connected Android & Web clients
    broadcastLiveAppUpdate({
      type: 'notice_published',
      payload: newNotice,
    });

    return res.json({
      success: true,
      message: 'নোটিশ সফলভাবে প্রকাশিত এবং সকল ডিভাইসে লাইভ সিঙ্ক করা হয়েছে।',
      notice: newNotice,
      broadcastCount: liveStreamClients.size,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোটিশ প্রকাশ করতে ব্যর্থ হয়েছে।' });
  }
});

// 4. DELETE /api/admin/app/notices/:id: Deactivate or remove a live notice
app.delete('/api/admin/app/notices/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const noticeId = req.params.id;
    const notices = loadLiveNotices();
    const idx = notices.findIndex((n) => n.id === noticeId);
    if (idx === -1) {
      return res.status(404).json({ error: 'নোটিশটি পাওয়া যায়নি।' });
    }

    notices[idx].active = false;
    notices[idx].updatedAt = new Date().toISOString();
    saveLiveNotices(notices);

    await firebasePersistence.writeDoc('app_notices', noticeId, { active: false, updatedAt: notices[idx].updatedAt }, true);

    broadcastLiveAppUpdate({
      type: 'notice_deleted',
      payload: { id: noticeId },
    });

    return res.json({
      success: true,
      message: 'নোটিশ সফলভাবে নিষ্ক্রিয় করা হয়েছে।',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'নোটিশ মুছতে সমস্যা হয়েছে।' });
  }
});

// 5. POST /api/admin/app/version-config: Admin updates native version, force-update flag, and release notes
app.post('/api/admin/app/version-config', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { latestNativeVersion, minRequiredVersion, forceUpdate, updateUrl, releaseNotesBn } = req.body || {};

    const currentConfig = loadAppVersionConfig();
    const updatedConfig: AppVersionConfig = {
      ...currentConfig,
      latestNativeVersion: latestNativeVersion ? String(latestNativeVersion).trim() : currentConfig.latestNativeVersion,
      minRequiredVersion: minRequiredVersion ? String(minRequiredVersion).trim() : currentConfig.minRequiredVersion,
      forceUpdate: typeof forceUpdate === 'boolean' ? forceUpdate : currentConfig.forceUpdate,
      updateUrl: updateUrl ? String(updateUrl).trim() : currentConfig.updateUrl,
      releaseNotesBn: releaseNotesBn ? String(releaseNotesBn).trim() : currentConfig.releaseNotesBn,
      lastUpdatedAt: new Date().toISOString(),
      contentSyncActive: true,
    };

    saveAppVersionConfig(updatedConfig);
    await firebasePersistence.writeDoc('appSettings', 'version_config', updatedConfig, true);

    broadcastLiveAppUpdate({
      type: 'app_version_updated',
      payload: updatedConfig,
    });

    return res.json({
      success: true,
      message: 'অ্যাপ ভার্সন কনফিগারেশন সফলভাবে আপডেট হয়েছে।',
      config: updatedConfig,
      broadcastCount: liveStreamClients.size,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'ভার্সন কনফিগারেশন আপডেট করতে ব্যর্থ হয়েছে।' });
  }
});

// 6. GET /api/admin/app/stream-stats: Stream health & connected clients counter
app.get('/api/admin/app/stream-stats', requireAdmin, (req, res) => {
  return res.json({
    success: true,
    liveClientsCount: liveStreamClients.size,
    contentVersion: lastContentVersionHash,
    activeNoticesCount: loadLiveNotices().filter((n) => n.active).length,
    versionConfig: loadAppVersionConfig(),
    serverUptimeSeconds: Math.floor(process.uptime()),
  });
});

// 7. POST /api/admin/notifications/push: Prepares and sends FCM push notifications
app.post('/api/admin/notifications/push', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { titleBn, messageBn, targetGroup, data } = req.body || {};

    if (!titleBn || !messageBn) {
      return res.status(400).json({ error: 'শিরোনাম এবং বার্তা উভয়ই আবশ্যক।' });
    }

    // Broadcast in-app notification immediately to all active connected clients
    broadcastLiveAppUpdate({
      type: 'notice_published',
      payload: {
        id: `push_${Date.now()}`,
        titleBn,
        messageBn,
        priority: 'urgent',
        targetGroup: targetGroup || 'all',
        createdAt: new Date().toISOString(),
        active: true,
        isPush: true,
        data: data || {},
      },
    });

    return res.json({
      success: true,
      message: 'পুশ নোটিফিকেশন সফলভাবে ব্রডকাস্ট করা হয়েছে।',
      broadcastDevices: liveStreamClients.size,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'পুশ নোটিফিকেশন পাঠাতে সমস্যা হয়েছে।' });
  }
});

// 8. Admin Storage Diagnostic & Non-Destructive Local -> Firebase Migration API
app.get('/api/admin/storage/status', requireAdmin, async (req: AuthenticatedRequest, res) => {
  await ensureFirebaseHydrated();
  const bucketStatus = await firebasePersistence.probeStorageBucket();
  return res.json({
    success: true,
    storageMode:
      firebasePersistence.isCloudEnabled() && bucketStatus.bucketExists
        ? 'firebase_cloud'
        : firebasePersistence.isCloudEnabled()
          ? 'firestore_cloud_with_local_upload_cache'
          : 'local_ephemeral_fallback',
    persistentDiskRequired: false,
    storageBucket: bucketStatus.activeBucket || bucketStatus.configuredBucket,
    storageBucketStatus: bucketStatus,
    cacheDir: DATA_DIR,
    uploadsCacheDir: UPLOADS_DIR,
    hasFirebaseServiceAccount: Boolean(getAdminApp()),
    liveRevision: lastContentRevision,
    liveEventsCached: liveEventHistory.length,
  });
});

app.post('/api/admin/storage/migrate-to-firebase', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { dryRun = false, forceOverwrite = false } = req.body || {};
    const report = await firebasePersistence.migrateLocalDataToFirebase({
      dryRun: Boolean(dryRun),
      forceOverwrite: Boolean(forceOverwrite),
    });
    return res.status(report.firebaseConfigured ? 200 : 503).json(report);
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: 'মাইগ্রেশন চালানোর সময় সমস্যা হয়েছে: ' + (err?.message || 'অজানা ত্রুটি'),
    });
  }
});

// Environment validation for production deployments (Render Free Plan compatible: Firebase Storage + Firestore)
function validateProductionEnvironment(): { isValid: boolean; warnings: string[]; errors: string[] } {
  const isProd = process.env.NODE_ENV === 'production';
  const warnings: string[] = [];
  const errors: string[] = [];

  if (isProd) {
    const hasFirebaseSa = Boolean(
      process.env.FIREBASE_SERVICE_ACCOUNT_KEY ||
      process.env.FIREBASE_SERVICE_ACCOUNT ||
      (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS
    );

    if (!hasFirebaseSa) {
      warnings.push(
        '[Warning] FIREBASE_SERVICE_ACCOUNT_KEY is not configured in production. Firebase Cloud Storage (PDFs) & Firestore CMS persistence require service account credentials on Render Free Plan.'
      );
    }

    const hasBrevo = Boolean(process.env.BREVO_API_KEY || process.env.SIB_API_KEY);
    const hasResend = Boolean(process.env.RESEND_API_KEY);
    const hasSmtp = Boolean(process.env.SMTP_USER && (process.env.SMTP_PASS || process.env.SMTP_PASSWORD));
    if (!hasBrevo && !hasResend && !hasSmtp) {
      warnings.push(
        '[Warning] Neither BREVO_API_KEY, RESEND_API_KEY, nor SMTP credentials (SMTP_USER, SMTP_PASS) are configured. Email OTP deliveries will fail in production.'
      );
    }

    const hasSms = Boolean(process.env.SMS_API_KEY || process.env.GREENWEB_API_KEY || process.env.BULKSMS_API_KEY);
    if (!hasSms) {
      warnings.push(
        '[Notice] SMS Gateway credentials are not set. Phone OTP authentication will be unavailable in production.'
      );
    }
  }

  return { isValid: errors.length === 0, warnings, errors };
}

// Vite middleware for development vs static production serving
async function startServer() {
  try {
    fs.accessSync(DATA_DIR, fs.constants.R_OK | fs.constants.W_OK);
    fs.accessSync(UPLOADS_DIR, fs.constants.R_OK | fs.constants.W_OK);
    console.log(
      `[HasibLearn Storage] Mode: ${
        firebasePersistence.isCloudEnabled()
          ? `Firebase Cloud Storage (${firebasePersistence.resolveBucketName()}) + Firestore`
          : `Local/Ephemeral Cache (${DATA_DIR})`
      } | Render Persistent Disk Required: false`
    );
  } catch (diskErr: any) {
    console.warn(`[HasibLearn Storage] Ephemeral cache notice at ${DATA_DIR}: ${diskErr?.message}`);
  }
  ensureFirebaseHydrated().catch(() => {});
  const envAudit = validateProductionEnvironment();
  for (const warning of envAudit.warnings) {
    console.warn(`[HasibLearn Startup] ${warning}`);
  }
  if (!envAudit.isValid) {
    for (const err of envAudit.errors) {
      console.error(`[HasibLearn Fatal Config Error] ${err}`);
    }
    if (process.env.NODE_ENV === 'production') {
      console.error('[HasibLearn] Aborting startup due to fatal production environment missing configurations.');
      process.exit(1);
    }
  }

  // Register Enterprise Admin Dashboard API Routes (RBAC, Analytics, Ads, Support, Results, Settings, Backups)
  registerEnterpriseAdminRoutes(
    app,
    {
      DATA_DIR,
      UPLOADS_DIR,
      ADMIN_UID,
      SUPER_ADMIN_EMAIL,
      requireAuth,
      requireAdmin,
      getAdminFirestore,
      getAdminAuth,
      firebasePersistence,
      atomicWriteFileSync,
      listAllUsersMerged,
      listAllTeacherApplicationsMerged,
      listAllRoleExamsMerged,
      findUserByAnyIdentifier,
      saveAdminUserUpdate,
      saveUserDocument,
      getStoredUsers,
      saveStoredUsers,
      sanitizeUserForResponse,
      hashPassword,
      allocateRollNumber: async (uid: string) => {
        const af = getAdminFirestore();
        return af ? allocateAndReserveRollNumber(af, uid) : getNextUniqueRollNumber();
      },
      normalizeEmail,
      normalizePhoneNumber,
      examSubmissionsStore,
      persistExamSubmissions,
      activeExamAttemptsStore,
      roleManagedExamsStore,
      persistRoleManagedExams,
      userProgressStore,
      persistUserProgress,
      adminActivityLogsStore,
      systemEventsStore,
      recordAdminActivity,
      recordSystemEvent,
      loadLiveNotices,
      saveLiveNotices,
      loadAppVersionConfig,
      saveAppVersionConfig,
      broadcastLiveAppUpdate,
      liveStreamClients,
      loadNotesPdfFromDisk,
      loadHomeTabItemsFromDisk,
      universalFormatsStore,
      ensureFirebaseHydrated,
      studyTrackerStore,
      isFirestoreQuotaCooldownActive,
      handleFirestoreReadError,
    },
    enterpriseSecurityState
  );

  // =========================================================================
  // 🔄 UNIVERSAL ADMIN REAL-TIME PERSISTENCE & LIVE SYNC API ROUTES
  // =========================================================================

  // --- 1. HIERARCHY (SUBJECTS / TOPICS / SUBTOPICS) ---
  app.get('/api/hierarchy', async (_req, res) => {
    try {
      await ensureFirebaseHydrated();
      return res.json({
        success: true,
        initialized: hierarchyStateCache.initialized,
        subjects: hierarchyStateCache.subjects,
        topics: hierarchyStateCache.topics,
        subtopics: hierarchyStateCache.subtopics,
        updatedAt: hierarchyStateCache.updatedAt || null,
      });
    } catch {
      return res.status(500).json({ error: 'সিলেবাস ও বিষয় তালিকা লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/hierarchy', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const { subjects, topics, subtopics } = req.body || {};
      if (!Array.isArray(subjects) || !Array.isArray(topics) || !Array.isArray(subtopics)) {
        return res.status(400).json({ error: 'সঠিক বিষয়ের তালিকা (subjects, topics, subtopics) আবশ্যক।' });
      }
      const nextState = {
        initialized: true,
        subjects,
        topics,
        subtopics,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      writeJsonStrict(HIERARCHY_FILE, nextState);
      hierarchyStateCache = nextState;
      await firebasePersistence.writeDoc('appSettings', 'hierarchy_state', nextState, false);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'hierarchy', updatedAt: nextState.updatedAt },
      });

      return res.json({ success: true, ...nextState });
    } catch {
      return res.status(500).json({ error: 'সিলেবাস ও বিষয় তালিকা সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 2. QUESTION BANK & REPORTS ---
  app.get('/api/question-bank', async (req, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = await getAuthContext(req);
      const isPrivileged = Boolean(auth && (auth.isAdmin || auth.role === 'teacher'));
      const includeAll = isPrivileged && req.query.includeAll === '1';
      const questions = includeAll
        ? questionBankCache
        : questionBankCache.filter((q) => q && (q.status || 'published') === 'published' && !q.isDeleted);
      return res.json({
        success: true,
        questions,
        reports: isPrivileged ? questionReportsCache : [],
        purgedFlag: Boolean(questionBankMetaCache.purgedFlag),
        totalCount: questions.length,
      });
    } catch {
      return res.status(500).json({ error: 'প্রশ্নব্যাংক লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.get('/api/admin/question-bank', requireTeacherOrAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      return res.json({
        success: true,
        questions: questionBankCache,
        reports: questionReportsCache,
        purgedFlag: Boolean(questionBankMetaCache.purgedFlag),
      });
    } catch {
      return res.status(500).json({ error: 'অ্যাডমিন প্রশ্নব্যাংক লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.post('/api/admin/question-bank', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = req.auth!;
      const body = req.body || {};
      const incomingList: any[] = Array.isArray(body.questions)
        ? body.questions
        : body.question && typeof body.question === 'object'
          ? [body.question]
          : body.id && body.questionText
            ? [body]
            : [];

      if (incomingList.length === 0) {
        return res.status(400).json({ error: 'সংরক্ষণের জন্য অন্তত একটি প্রশ্ন প্রদান করুন।' });
      }
      if (incomingList.length > 1000) {
        return res.status(400).json({ error: 'একসাথে সর্বোচ্চ ১,০০০টি প্রশ্ন সংরক্ষণ করা যাবে।' });
      }

      const nowIso = new Date().toISOString();
      const map = new Map<string, any>(questionBankCache.filter((q) => q?.id).map((q) => [q.id, q]));
      const savedQuestions: any[] = [];

      for (const raw of incomingList) {
        if (!raw || typeof raw !== 'object') continue;
        const id = String(raw.id || `q_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`).trim();
        const existing = map.get(id);
        if (existing && !auth.isAdmin && existing.createdByUid && existing.createdByUid !== auth.uid) {
          return res.status(403).json({ error: 'অন্য শিক্ষকের প্রশ্ন সম্পাদনা করার অনুমতি নেই।' });
        }
        const safeItem = {
          ...raw,
          id,
          createdByUid: existing?.createdByUid || auth.uid,
          createdBy: raw.createdBy || existing?.createdBy || auth.email || 'Admin',
          createdByRole: existing?.createdByRole || (auth.isAdmin ? 'admin' : 'teacher'),
          status: auth.isAdmin ? raw.status || existing?.status || 'published' : 'pending_review',
          updatedAt: nowIso,
        };
        map.set(id, safeItem);
        savedQuestions.push(safeItem);
      }

      const nextList = Array.from(map.values());
      writeJsonStrict(QUESTION_BANK_FILE, nextList);
      questionBankCache = nextList;
      questionBankMetaCache.purgedFlag = false;

      const fsDb = getAdminFirestore();
      if (fsDb) {
        for (let i = 0; i < savedQuestions.length; i += 350) {
          const chunk = savedQuestions.slice(i, i + 350);
          const batch = fsDb.batch();
          chunk.forEach((q) => {
            batch.set(fsDb.collection('question_bank').doc(q.id), q, { merge: true });
          });
          await batch.commit().catch(() => {});
        }
      }

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'upsert', count: savedQuestions.length },
      });

      return res.json({
        success: true,
        questions: savedQuestions,
        totalCount: nextList.length,
      });
    } catch {
      return res.status(500).json({ error: 'প্রশ্ন সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/question-bank/:id', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = req.auth!;
      const qId = req.params.id;
      const idx = questionBankCache.findIndex((q) => q && q.id === qId);
      if (idx === -1) {
        return res.status(404).json({ error: 'প্রশ্নটি খুঁজে পাওয়া যায়নি।' });
      }
      const existing = questionBankCache[idx];
      if (!auth.isAdmin && existing.createdByUid && existing.createdByUid !== auth.uid) {
        return res.status(403).json({ error: 'অন্য শিক্ষকের প্রশ্ন আপডেট করার অনুমতি নেই।' });
      }
      const body = req.body || {};
      const nextStatus = auth.isAdmin ? body.status || existing.status : existing.status === 'published' ? 'published' : 'pending_review';
      const updated = {
        ...existing,
        ...body,
        id: qId,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };
      const nextList = [...questionBankCache];
      nextList[idx] = updated;
      writeJsonStrict(QUESTION_BANK_FILE, nextList);
      questionBankCache = nextList;
      await firebasePersistence.writeDoc('question_bank', qId, updated, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'update', id: qId },
      });

      return res.json({ success: true, question: updated });
    } catch {
      return res.status(500).json({ error: 'প্রশ্ন আপডেট করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.delete('/api/admin/question-bank/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const qId = req.params.id;
      const nextList = questionBankCache.filter((q) => q && q.id !== qId);
      writeJsonStrict(QUESTION_BANK_FILE, nextList);
      questionBankCache = nextList;
      await firebasePersistence.deleteDoc('question_bank', qId);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'delete', id: qId },
      });

      return res.json({ success: true, deletedId: qId });
    } catch {
      return res.status(500).json({ error: 'প্রশ্ন মুছতে ব্যর্থ হয়েছে।' });
    }
  });

  app.post('/api/admin/question-bank/purge', requireAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const removedCount = questionBankCache.length;
      writeJsonStrict(QUESTION_BANK_FILE, []);
      questionBankCache = [];
      questionBankMetaCache.purgedFlag = true;

      const fsDb = getAdminFirestore();
      if (fsDb) {
        try {
          const snap = await fsDb.collection('question_bank').get();
          for (let i = 0; i < snap.docs.length; i += 350) {
            const batch = fsDb.batch();
            snap.docs.slice(i, i + 350).forEach((d) => batch.delete(d.ref));
            await batch.commit();
          }
        } catch {}
      }

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'purge', removedCount },
      });

      return res.json({ success: true, removedCount });
    } catch {
      return res.status(500).json({ error: 'প্রশ্নব্যাংক খালি করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.post('/api/question-bank/reports', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      if (!body.questionId || !body.comment) {
        return res.status(400).json({ error: 'প্রশ্ন আইডি এবং বিবরণ আবশ্যক।' });
      }
      const report = {
        id: body.id || `rep_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        questionId: String(body.questionId),
        questionText: String(body.questionText || '').slice(0, 500),
        userId: req.auth!.uid,
        userName: String(body.userName || req.auth!.email || 'শিক্ষার্থী'),
        issueType: body.issueType || 'wrong_answer',
        comment: String(body.comment).slice(0, 1000),
        reportedAt: body.reportedAt || 'আজ',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      const nextReports = [report, ...questionReportsCache].slice(0, 500);
      writeJsonStrict(QUESTION_REPORTS_FILE, nextReports);
      questionReportsCache = nextReports;
      await firebasePersistence.writeDoc('question_reports', report.id, report, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'report_created', id: report.id },
      });

      return res.json({ success: true, report });
    } catch {
      return res.status(500).json({ error: 'রিপোর্ট জমা দিতে সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/admin/question-bank/reports/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const repId = req.params.id;
      const { status, adminNotes } = req.body || {};
      if (!['pending', 'resolved', 'dismissed'].includes(status)) {
        return res.status(400).json({ error: 'সঠিক রিপোর্ট স্ট্যাটাস দিন।' });
      }
      const idx = questionReportsCache.findIndex((r) => r && r.id === repId);
      if (idx === -1) {
        return res.status(404).json({ error: 'রিপোর্টটি পাওয়া যায়নি।' });
      }
      const updated = {
        ...questionReportsCache[idx],
        status,
        ...(adminNotes ? { adminNotes } : {}),
        resolvedAt: status !== 'pending' ? new Date().toISOString() : undefined,
      };
      const nextReports = [...questionReportsCache];
      nextReports[idx] = updated;
      writeJsonStrict(QUESTION_REPORTS_FILE, nextReports);
      questionReportsCache = nextReports;
      await firebasePersistence.writeDoc('question_reports', repId, updated, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'question_bank', action: 'report_updated', id: repId },
      });

      return res.json({ success: true, report: updated });
    } catch {
      return res.status(500).json({ error: 'রিপোর্ট আপডেট করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 3. COURSES, CLASSES & LIVE CLASSES ---
  app.get('/api/courses', async (req, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = await getAuthContext(req);
      const isPrivileged = Boolean(auth && (auth.isAdmin || auth.role === 'teacher'));
      const courses = isPrivileged
        ? coursesStateCache.courses
        : coursesStateCache.courses.filter((c) => c && c.isPublished !== false);
      return res.json({
        success: true,
        initialized: coursesStateCache.initialized,
        courses,
        classes: coursesStateCache.classes,
        liveClasses: coursesStateCache.liveClasses,
        updatedAt: coursesStateCache.updatedAt || null,
      });
    } catch {
      return res.status(500).json({ error: 'কোর্স ও ক্লাস লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/courses', requireTeacherOrAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      const nextState = {
        initialized: true,
        courses: Array.isArray(body.courses) ? body.courses : coursesStateCache.courses,
        classes: Array.isArray(body.classes) ? body.classes : coursesStateCache.classes,
        liveClasses: Array.isArray(body.liveClasses) ? body.liveClasses : coursesStateCache.liveClasses,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      writeJsonStrict(COURSES_STATE_FILE, nextState);
      coursesStateCache = nextState;
      await firebasePersistence.writeDoc('appSettings', 'courses_state', nextState, false);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'courses', updatedAt: nextState.updatedAt },
      });

      return res.json({ success: true, ...nextState });
    } catch {
      return res.status(500).json({ error: 'কোর্স ও ক্লাস সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 4. APP CONTROL CENTER ---
  app.get('/api/app-control', async (req, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = await getAuthContext(req);
      const isAdmin = Boolean(auth && auth.isAdmin);
      return res.json({
        success: true,
        initialized: appControlStateCache.initialized,
        publishedSections: appControlStateCache.publishedSections,
        publishedItems: appControlStateCache.publishedItems,
        publishedBanners: appControlStateCache.publishedBanners,
        ...(isAdmin
          ? {
              draftSections: appControlStateCache.draftSections,
              draftItems: appControlStateCache.draftItems,
              draftBanners: appControlStateCache.draftBanners,
              history: appControlStateCache.history,
            }
          : {}),
        updatedAt: appControlStateCache.updatedAt || null,
      });
    } catch {
      return res.status(500).json({ error: 'অ্যাপ কন্ট্রোল কনফিগারেশন লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/app-control', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      const nextState = {
        initialized: true,
        publishedSections: Array.isArray(body.publishedSections) ? body.publishedSections : appControlStateCache.publishedSections,
        publishedItems: Array.isArray(body.publishedItems) ? body.publishedItems : appControlStateCache.publishedItems,
        publishedBanners: Array.isArray(body.publishedBanners) ? body.publishedBanners : appControlStateCache.publishedBanners,
        draftSections: Array.isArray(body.draftSections) ? body.draftSections : appControlStateCache.draftSections,
        draftItems: Array.isArray(body.draftItems) ? body.draftItems : appControlStateCache.draftItems,
        draftBanners: Array.isArray(body.draftBanners) ? body.draftBanners : appControlStateCache.draftBanners,
        history: Array.isArray(body.history) ? body.history.slice(0, 30) : appControlStateCache.history,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      writeJsonStrict(APP_CONTROL_FILE, nextState);
      appControlStateCache = nextState;
      await firebasePersistence.writeDoc('appSettings', 'app_control_state', nextState, false);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'app_control', updatedAt: nextState.updatedAt },
      });

      return res.json({ success: true, ...nextState });
    } catch {
      return res.status(500).json({ error: 'অ্যাপ কন্ট্রোল কনফিগারেশন সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 5. THEME ENGINE ---
  app.get('/api/theme-engine', async (req, res) => {
    try {
      await ensureFirebaseHydrated();
      const auth = await getAuthContext(req);
      const isAdmin = Boolean(auth && auth.isAdmin);
      return res.json({
        success: true,
        initialized: themeEngineStateCache.initialized,
        themes: themeEngineStateCache.themes,
        tokens: themeEngineStateCache.tokens,
        ...(isAdmin ? { history: themeEngineStateCache.history } : {}),
        updatedAt: themeEngineStateCache.updatedAt || null,
      });
    } catch {
      return res.status(500).json({ error: 'থিম ইঞ্জিন লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/theme-engine', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      const nextThemes =
        Array.isArray(body.themes) || (body.themes && typeof body.themes === 'object')
          ? body.themes
          : themeEngineStateCache.themes;
      const nextTokens =
        body.tokens && typeof body.tokens === 'object'
          ? body.tokens
          : themeEngineStateCache.tokens;
      const nextState = {
        initialized: true,
        themes: nextThemes,
        tokens: nextTokens,
        history: Array.isArray(body.history) ? body.history.slice(0, 30) : themeEngineStateCache.history,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      writeJsonStrict(THEME_ENGINE_FILE, nextState);
      themeEngineStateCache = nextState;
      await firebasePersistence.writeDoc('appSettings', 'theme_engine_state', nextState, false);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'theme_engine', updatedAt: nextState.updatedAt },
      });

      return res.json({ success: true, ...nextState });
    } catch {
      return res.status(500).json({ error: 'থিম ইঞ্জিন সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 6. HOME CONTENT & JOB SOLUTION CMS ---
  app.get('/api/home-content', async (_req, res) => {
    try {
      await ensureFirebaseHydrated();
      return res.json({
        success: true,
        homeContent: homeContentStateCache,
        jobSolution: jobSolutionStateCache,
      });
    } catch {
      return res.status(500).json({ error: 'হোম কনটেন্ট ও জব সলিউশন লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/home-content', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      const nowIso = new Date().toISOString();
      const actor = req.auth!.email || req.auth!.uid;

      if (body.homeContent && typeof body.homeContent === 'object') {
        const nextHome = {
          initialized: true,
          categories: Array.isArray(body.homeContent.categories) ? body.homeContent.categories : homeContentStateCache.categories,
          tabItems: Array.isArray(body.homeContent.tabItems) ? body.homeContent.tabItems : homeContentStateCache.tabItems,
          updatedAt: nowIso,
          updatedBy: actor,
        };
        writeJsonStrict(HOME_CONTENT_FILE, nextHome);
        homeContentStateCache = nextHome;
        await firebasePersistence.writeDoc('appSettings', 'home_content_state', nextHome, false);
      }

      if (body.jobSolution && typeof body.jobSolution === 'object') {
        const js = body.jobSolution;
        const nextJob = {
          initialized: true,
          categories: Array.isArray(js.categories) ? js.categories : jobSolutionStateCache.categories,
          subjects: Array.isArray(js.subjects) ? js.subjects : jobSolutionStateCache.subjects,
          years: Array.isArray(js.years) ? js.years : jobSolutionStateCache.years,
          papers: Array.isArray(js.papers) ? js.papers : jobSolutionStateCache.papers,
          questions: Array.isArray(js.questions) ? js.questions : jobSolutionStateCache.questions,
          modelTests: Array.isArray(js.modelTests) ? js.modelTests : jobSolutionStateCache.modelTests,
          updatedAt: nowIso,
          updatedBy: actor,
        };
        writeJsonStrict(JOB_SOLUTION_FILE, nextJob);
        jobSolutionStateCache = nextJob;
        await firebasePersistence.writeDoc('appSettings', 'job_solution_state', nextJob, false);
      }

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'home_content', updatedAt: nowIso },
      });

      return res.json({
        success: true,
        homeContent: homeContentStateCache,
        jobSolution: jobSolutionStateCache,
      });
    } catch {
      return res.status(500).json({ error: 'হোম কনটেন্ট ও জব সলিউশন সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 7. TEACHERS DIRECTORY ---
  app.get('/api/teachers-directory', async (_req, res) => {
    try {
      await ensureFirebaseHydrated();
      return res.json({
        success: true,
        initialized: teachersDirectoryInitialized,
        teachers: teachersDirectoryCache,
      });
    } catch {
      return res.status(500).json({ error: 'শিক্ষক ডিরেক্টরি লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/teachers-directory', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const { teachers } = req.body || {};
      if (!Array.isArray(teachers)) {
        return res.status(400).json({ error: 'সঠিক শিক্ষক তালিকা প্রদান করুন।' });
      }
      writeJsonStrict(TEACHERS_DIR_FILE, teachers);
      teachersDirectoryCache = teachers;
      teachersDirectoryInitialized = true;
      await Promise.all(
        teachers
          .filter((t) => t && t.id)
          .map((t) => firebasePersistence.writeDoc('teachers_directory', String(t.id), t, true))
      );

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'teachers_directory', action: 'sync' },
      });

      return res.json({ success: true, teachers: teachersDirectoryCache });
    } catch {
      return res.status(500).json({ error: 'শিক্ষক ডিরেক্টরি সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.post('/api/admin/teachers-directory', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      const resolvedName = String(body.name || body.nameBn || '').trim();
      if (!resolvedName) {
        return res.status(400).json({ error: 'শিক্ষকের নাম আবশ্যক।' });
      }
      const id = String(body.id || `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`).trim();
      const saved = {
        ...body,
        id,
        name: body.name || resolvedName,
        nameBn: body.nameBn || resolvedName,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      const idx = teachersDirectoryCache.findIndex((t) => t && t.id === id);
      const next = [...teachersDirectoryCache];
      if (idx >= 0) next[idx] = saved;
      else next.unshift(saved);

      writeJsonStrict(TEACHERS_DIR_FILE, next);
      teachersDirectoryCache = next;
      teachersDirectoryInitialized = true;
      await firebasePersistence.writeDoc('teachers_directory', id, saved, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'teachers_directory', action: 'upsert', id },
      });

      return res.json({ success: true, teacher: saved, teachers: next });
    } catch {
      return res.status(500).json({ error: 'শিক্ষক সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/teachers-directory/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const id = req.params.id;
      const idx = teachersDirectoryCache.findIndex((t) => t && t.id === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'শিক্ষক খুঁজে পাওয়া যায়নি।' });
      }
      const updated = {
        ...teachersDirectoryCache[idx],
        ...(req.body || {}),
        id,
        updatedAt: new Date().toISOString(),
      };
      const next = [...teachersDirectoryCache];
      next[idx] = updated;
      writeJsonStrict(TEACHERS_DIR_FILE, next);
      teachersDirectoryCache = next;
      await firebasePersistence.writeDoc('teachers_directory', id, updated, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'teachers_directory', action: 'update', id },
      });

      return res.json({ success: true, teacher: updated, teachers: next });
    } catch {
      return res.status(500).json({ error: 'শিক্ষকের তথ্য আপডেট করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.delete('/api/admin/teachers-directory/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const id = req.params.id;
      const next = teachersDirectoryCache.filter((t) => t && t.id !== id);
      writeJsonStrict(TEACHERS_DIR_FILE, next);
      teachersDirectoryCache = next;
      teachersDirectoryInitialized = true;
      await firebasePersistence.deleteDoc('teachers_directory', id);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'teachers_directory', action: 'delete', id },
      });

      return res.json({ success: true, deletedId: id, teachers: next });
    } catch {
      return res.status(500).json({ error: 'শিক্ষক মুছতে ব্যর্থ হয়েছে।' });
    }
  });

  // --- 8. SUBSCRIPTION PLANS ---
  app.get('/api/subscription-plans', async (_req, res) => {
    try {
      await ensureFirebaseHydrated();
      return res.json({
        success: true,
        initialized: subscriptionPlansInitialized,
        plans: subscriptionPlansCache,
      });
    } catch {
      return res.status(500).json({ error: 'সাবস্ক্রিপশন প্ল্যান লোড করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/subscription-plans', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const { plans } = req.body || {};
      if (!Array.isArray(plans)) {
        return res.status(400).json({ error: 'সঠিক প্ল্যান তালিকা প্রদান করুন।' });
      }
      writeJsonStrict(SUB_PLANS_FILE, plans);
      subscriptionPlansCache = plans;
      subscriptionPlansInitialized = true;
      await Promise.all(
        plans
          .filter((p) => p && p.id)
          .map((p) => firebasePersistence.writeDoc('subscription_plans', String(p.id), p, true))
      );

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'subscription_plans', action: 'sync' },
      });

      return res.json({ success: true, plans: subscriptionPlansCache });
    } catch {
      return res.status(500).json({ error: 'সাবস্ক্রিপশন প্ল্যান সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.post('/api/admin/subscription-plans', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const body = req.body || {};
      if (!body.nameBn || !String(body.nameBn).trim()) {
        return res.status(400).json({ error: 'প্ল্যানের নাম আবশ্যক।' });
      }
      const id = String(body.id || `plan_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`).trim();
      const saved = {
        ...body,
        id,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      const idx = subscriptionPlansCache.findIndex((p) => p && p.id === id);
      const next = [...subscriptionPlansCache];
      if (idx >= 0) next[idx] = saved;
      else next.push(saved);

      writeJsonStrict(SUB_PLANS_FILE, next);
      subscriptionPlansCache = next;
      subscriptionPlansInitialized = true;
      await firebasePersistence.writeDoc('subscription_plans', id, saved, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'subscription_plans', action: 'upsert', id },
      });

      return res.json({ success: true, plan: saved, plans: next });
    } catch {
      return res.status(500).json({ error: 'সাবস্ক্রিপশন প্ল্যান সংরক্ষণ করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.put('/api/admin/subscription-plans/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const id = req.params.id;
      const idx = subscriptionPlansCache.findIndex((p) => p && p.id === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'সাবস্ক্রিপশন প্ল্যান পাওয়া যায়নি।' });
      }
      const updated = {
        ...subscriptionPlansCache[idx],
        ...(req.body || {}),
        id,
        updatedAt: new Date().toISOString(),
      };
      const next = [...subscriptionPlansCache];
      next[idx] = updated;
      writeJsonStrict(SUB_PLANS_FILE, next);
      subscriptionPlansCache = next;
      await firebasePersistence.writeDoc('subscription_plans', id, updated, true);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'subscription_plans', action: 'update', id },
      });

      return res.json({ success: true, plan: updated, plans: next });
    } catch {
      return res.status(500).json({ error: 'সাবস্ক্রিপশন প্ল্যান আপডেট করতে ব্যর্থ হয়েছে।' });
    }
  });

  app.delete('/api/admin/subscription-plans/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureFirebaseHydrated();
      const id = req.params.id;
      const next = subscriptionPlansCache.filter((p) => p && p.id !== id);
      writeJsonStrict(SUB_PLANS_FILE, next);
      subscriptionPlansCache = next;
      subscriptionPlansInitialized = true;
      await firebasePersistence.deleteDoc('subscription_plans', id);

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'subscription_plans', action: 'delete', id },
      });

      return res.json({ success: true, deletedId: id, plans: next });
    } catch {
      return res.status(500).json({ error: 'সাবস্ক্রিপশন প্ল্যান মুছতে ব্যর্থ হয়েছে।' });
    }
  });

  // Public Legal & Meta App Verification Pages (accessible without login before SPA/Vite catch-all)
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res
      .status(200)
      .send(
        'User-agent: facebookexternalhit\nAllow: /\n\nUser-agent: Facebot\nAllow: /\n\nUser-agent: meta-externalagent\nAllow: /\n\nUser-agent: *\nAllow: /\n'
      );
  });

  const renderLegalPageHtml = (opts: {
    title: string;
    description: string;
    canonicalPath: string;
    hostOrigin: string;
    bodyHtml: string;
  }) => {
    const canonicalUrl = `${opts.hostOrigin}${opts.canonicalPath}`;
    const ogImageUrl = `${opts.hostOrigin}/assets/branding/og-share-card.png?v=20261205`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${opts.title} | HasibLearn</title>
  <meta name="description" content="${opts.description}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:site_name" content="HasibLearn" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:locale:alternate" content="bn_BD" />
  <meta property="og:title" content="${opts.title} | HasibLearn" />
  <meta property="og:description" content="${opts.description}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:image" content="${ogImageUrl}" />
  <meta property="og:image:secure_url" content="${ogImageUrl}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    body { margin: 0; font-family: "Plus Jakarta Sans", "Noto Sans Bengali", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.7; }
    .wrap { max-width: 820px; margin: 36px auto; padding: 32px 26px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 8px 30px rgba(15, 23, 42, 0.05); }
    .topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; font-size: 19px; color: #059669; }
    .back-link { font-size: 13px; color: #059669; font-weight: 600; text-decoration: none; }
    .back-link:hover { text-decoration: underline; }
    h1 { font-size: 26px; margin: 6px 0 4px; color: #0f172a; line-height: 1.3; }
    h2 { font-size: 17px; margin: 22px 0 8px; color: #065f46; }
    p, li { font-size: 15px; color: #334155; }
    ul, ol { padding-left: 22px; }
    li { margin-bottom: 8px; }
    .meta { font-size: 13px; color: #64748b; margin-bottom: 18px; }
    .lang-box { margin-top: 18px; padding: 18px 20px; border-radius: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; }
    .lang-box h2 { margin-top: 0; color: #065f46; }
    .contact-card { margin-top: 18px; padding: 14px 18px; border-radius: 12px; background: #f8fafc; border: 1px solid #cbd5e1; font-size: 14px; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 5px; font-size: 13px; color: #0f172a; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b; }
    a { color: #059669; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    @media (max-width: 640px) { .wrap { margin: 16px 12px; padding: 22px 16px; } h1 { font-size: 22px; } }
  </style>
</head>
<body>
  <main class="wrap">
    <div class="topbar">
      <div class="brand">HasibLearn</div>
      <a class="back-link" href="/">Back to HasibLearn App</a>
    </div>
    ${opts.bodyHtml}
    <div class="footer">
      &copy; ${new Date().getFullYear()} HasibLearn. Contact: <a href="mailto:hasibdotcom2025@gmail.com">hasibdotcom2025@gmail.com</a> &middot;
      <a href="/privacy-policy">Privacy Policy</a> &middot;
      <a href="/terms">Terms of Service</a> &middot;
      <a href="/data-deletion">Data Deletion</a>
    </div>
  </main>
</body>
</html>`;
  };

  const resolvePublicHttpsOrigin = (req: express.Request): string => {
    const configuredPublic = String(process.env.PUBLIC_APP_URL || '').trim().replace(/\/+$/, '');
    const hostHeader = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
    if (!hostHeader || /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(hostHeader)) {
      return configuredPublic || 'https://hasiblearn.onrender.com';
    }
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim().toLowerCase();
    const scheme = rawProto === 'http' ? 'https' : rawProto || 'https';
    return `${scheme}://${hostHeader}`;
  };

  app.get(['/privacy-policy', '/privacy-policy/', '/privacy', '/privacy/', '/privacy-policy.html'], (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Robots-Tag', 'all');
    return res.status(200).send(
      renderLegalPageHtml({
        title: 'Privacy Policy',
        description: 'HasibLearn Privacy Policy explaining how student profile, Facebook Login, Google Login, Email OTP, and learning progress data are protected.',
        canonicalPath: '/privacy-policy',
        hostOrigin: resolvePublicHttpsOrigin(req),
        bodyHtml: `<h1>Privacy Policy</h1>
        <p class="meta">Last Updated: December 2026 &middot; HasibLearn Educational Platform</p>
        <p>HasibLearn ("we", "our", or "us") respects your privacy and is committed to protecting the personal data of students, teachers, and visitors using our web and Android learning platform.</p>
        <h2>1. Information We Collect</h2>
        <ul>
          <li><strong>Account &amp; Profile Details:</strong> Full name, email address, profile photo, gender, study category, and a permanent unique student roll number (e.g., <code>HL-xxxxxx</code>).</li>
          <li><strong>Authentication Providers:</strong> When you sign in using Email &amp; Password (with OTP verification), Google Login, Facebook Login (<code>email</code> and <code>public_profile</code> scopes), or GitHub Login, we receive only your verified identity details (name, email if granted, profile avatar, and provider user ID).</li>
          <li><strong>Learning Progress:</strong> Exam attempts, quiz results, study streak, and bookmarks needed to track your educational performance.</li>
        </ul>
        <h2>2. How We Use Your Information</h2>
        <ul>
          <li>To create and maintain your HasibLearn student account and assign your permanent roll number.</li>
          <li>To authenticate your sessions securely via Firebase Authentication and prevent duplicate accounts.</li>
          <li>To send one-time verification codes (OTP) for account security and email verification.</li>
          <li>To display exam rankings, certificates, and personalized study materials.</li>
        </ul>
        <p>We <strong>never sell, rent, or trade</strong> your personal information or email address to third parties or advertisers.</p>
        <h2>3. Data Protection &amp; Security</h2>
        <p>Authentication tokens are verified server-side, passwords are stored using cryptographic hashing, and database access is restricted by strict security rules.</p>
        <h2>4. Data Retention &amp; Deletion</h2>
        <p>You may request deletion of your HasibLearn account and associated Facebook, Google, GitHub, or Email data at any time. Follow the step-by-step instructions at <a href="/data-deletion">/data-deletion</a> or email <a href="mailto:hasibdotcom2025@gmail.com">hasibdotcom2025@gmail.com</a>.</p>`,
      })
    );
  });

  app.get(['/terms', '/terms/', '/terms-of-service', '/terms-of-service/'], (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Robots-Tag', 'all');
    return res.status(200).send(
      renderLegalPageHtml({
        title: 'Terms of Service',
        description: 'HasibLearn Terms of Service for students, educators, and platform users.',
        canonicalPath: '/terms',
        hostOrigin: resolvePublicHttpsOrigin(req),
        bodyHtml: `<h1>Terms of Service</h1>
        <p class="meta">Last Updated: December 2026 &middot; HasibLearn Educational Platform</p>
        <p>By accessing or creating an account on HasibLearn, you agree to use the platform solely for lawful educational and exam preparation purposes.</p>
        <h2>1. Accounts &amp; Roll Numbers</h2>
        <ul>
          <li>Each student is assigned a unique permanent roll number upon registration.</li>
          <li>You are responsible for safeguarding your password and OTP verification codes.</li>
          <li>Only one account should be maintained per verified email address.</li>
        </ul>
        <h2>2. Acceptable Use</h2>
        <p>Do not attempt unauthorized access, scrape exam banks, impersonate administrators/teachers, or disrupt platform services.</p>`,
      })
    );
  });

  app.get(
    ['/data-deletion', '/data-deletion/', '/data-deletion.html', '/user-data-deletion', '/user-data-deletion/'],
    (req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('X-Robots-Tag', 'all');
      return res.status(200).send(
        renderLegalPageHtml({
          title: 'User Data Deletion Instructions',
          description:
            'Official English and Bengali instructions for permanently deleting your HasibLearn account and Facebook/Google/Email personal data.',
          canonicalPath: '/data-deletion',
          hostOrigin: resolvePublicHttpsOrigin(req),
          bodyHtml: `<h1>User Data Deletion Instructions</h1>
          <p class="meta">HasibLearn &middot; Facebook Login &amp; Personal Account Data Removal (English &amp; বাংলা)</p>
          <p>HasibLearn provides a clear, straightforward way for all users to disconnect third-party logins and permanently delete their account and personal data.</p>

          <h2>English Instructions: How to Delete Your Data</h2>
          <ol>
            <li><strong>Remove Facebook Login Access (Optional):</strong> Open your Facebook account and go to <strong>Settings &amp; Privacy &rarr; Settings &rarr; Apps and Websites</strong>. Locate <strong>HasibLearn</strong> in the active list and click <strong>Remove</strong>.</li>
            <li><strong>Request Full Account &amp; Data Deletion from HasibLearn:</strong> Send an email to <a href="mailto:hasibdotcom2025@gmail.com">hasibdotcom2025@gmail.com</a> with the subject line <code>Account &amp; Data Deletion Request</code> from your registered email address (or include your registered phone number and Student Roll Number such as <code>HL-xxxxxx</code>).</li>
            <li><strong>Data That Will Be Deleted:</strong> Your full name, email address, mobile number, profile photo, social provider link (Facebook/Google/GitHub), student roll record, saved bookmarks, and exam/quiz history.</li>
            <li><strong>Processing Timeline:</strong> Verified deletion requests are completed permanently within <strong>7 business days</strong>, and you will receive a confirmation reply by email.</li>
          </ol>

          <div class="lang-box" lang="bn">
            <h2>বাংলা নির্দেশনা: অ্যাকাউন্ট ও ব্যক্তিগত ডেটা মুছে ফেলার নিয়ম</h2>
            <p>HasibLearn-এ আপনার Facebook, Google, GitHub অথবা ইমেইল দিয়ে তৈরি অ্যাকাউন্ট ও সকল ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলতে চাইলে নিচের ধাপগুলো অনুসরণ করুন:</p>
            <ol>
              <li><strong>Facebook সংযোগ বিচ্ছিন্ন করতে চাইলে:</strong> আপনার Facebook অ্যাকাউন্ট থেকে <strong>Settings &amp; Privacy &rarr; Settings &rarr; Apps and Websites</strong> মেনুতে যান, সেখান থেকে <strong>HasibLearn</strong> নির্বাচন করে <strong>Remove</strong> বাটনে ক্লিক করুন।</li>
              <li><strong>HasibLearn সার্ভার থেকে সকল তথ্য স্থায়ীভাবে মুছতে:</strong> আপনার নিবন্ধিত ইমেইল ঠিকানা থেকে (অথবা আপনার নিবন্ধিত মোবাইল নম্বর ও স্টুডেন্ট রোল নম্বর যেমন <code>HL-xxxxxx</code> উল্লেখ করে) <a href="mailto:hasibdotcom2025@gmail.com">hasibdotcom2025@gmail.com</a> ঠিকানায় <code>Account &amp; Data Deletion Request</code> বিষয় লিখে একটি ইমেইল পাঠান।</li>
              <li><strong>যেসব তথ্য স্থায়ীভাবে মুছে ফেলা হবে:</strong> আপনার নাম, ইমেইল, মোবাইল নম্বর, প্রোফাইল ছবি, Facebook/Google/GitHub লিংকড অ্যাকাউন্ট তথ্য, বুকমার্ক এবং পরীক্ষার ফলাফল ও ইতিহাস।</li>
              <li><strong>সময়সীমা:</strong> অনুরোধ যাচাইয়ের পর সর্বোচ্চ <strong>৭ কর্মদিবসের (7 business days)</strong> মধ্যে আপনার সকল ব্যক্তিগত ডেটা স্থায়ীভাবে মুছে ফেলা হবে এবং ইমেইলের মাধ্যমে আপনাকে জানানো হবে।</li>
            </ol>
          </div>

          <div class="contact-card">
            <strong>Data Protection Support / সহায়তা যোগাযোগ:</strong>
            <a href="mailto:hasibdotcom2025@gmail.com">hasibdotcom2025@gmail.com</a> &middot;
            See also our <a href="/privacy-policy">Privacy Policy</a>.
          </div>`,
        })
      );
    }
  );

  // 404 Catch-All for undefined /api/* routes so API clients NEVER receive HTML index.html
  app.all('/api/*', (req, res) => {
    return res.status(404).json({
      success: false,
      error: `সার্ভারে API রুট পাওয়া যায়নি (${req.method} ${req.path})`,
      message: `API endpoint ${req.method} ${req.path} not found.`,
      code: 'not_found',
    });
  });

  // Ensure API middleware/body-parser errors return JSON instead of Express HTML error pages
  app.use('/api', (err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(err);
    const status = typeof err?.status === 'number' && err.status >= 400 ? err.status : 500;
    return res.status(status).json({
      success: false,
      error: 'সার্ভারে রিকোয়েস্ট প্রসেস করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      message: err?.message || 'Internal API error',
    });
  });

  const isProd = isProduction();

  if (!isProd) {
    // Loaded lazily so production servers never pull in the Vite dev toolchain
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl || '/@vite/client');
        if (result?.code) {
          const patched = result.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket intentionally disabled in AI Studio middlewareMode */'
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          return res.send(patched);
        }
      } catch {
        // Fall through to standard vite middleware if transform fails
      }
      return next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      const hashedAssetPattern = /[/\\]assets[/\\][^/\\]+-[A-Za-z0-9_-]{6,}\.(js|mjs|css|woff2?|ttf|eot|svg|png|jpe?g|webp|gif)$/i;
      app.use(
        express.static(distPath, {
          index: false,
          setHeaders: (res, filePath) => {
            const normalizedPath = filePath.replace(/\\/g, '/');
            if (normalizedPath.endsWith('/sw.js') || filePath.endsWith('.html')) {
              if (normalizedPath.endsWith('/sw.js')) {
                res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              }
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
              res.setHeader('Pragma', 'no-cache');
              res.setHeader('Expires', '0');
              res.setHeader('Surrogate-Control', 'no-store');
            } else if (hashedAssetPattern.test(filePath)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else {
              res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
            }
          },
        })
      );
      app.get('*', (req, res) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.setHeader('Surrogate-Control', 'no-store');
        const indexPath = path.join(distPath, 'index.html');
        try {
          const rawHtml = fs.readFileSync(indexPath, 'utf-8');
          const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
          const hostHeader = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
          const origin = hostHeader ? `${forwardedProto}://${hostHeader}` : '';
          if (origin) {
            const absOgImage = `${origin}/assets/branding/og-share-card.png?v=20261205`;
            const patchedHtml = rawHtml
              .replace(/content="\/assets\/branding\/og-share-card\.png(?:\?v=[^"]*)?"/g, `content="${absOgImage}"`)
              .replace(/"\/assets\/branding\/og-share-card\.png(?:\?v=[^"]*)?"/g, `"${absOgImage}"`);
            return res.setHeader('Content-Type', 'text/html; charset=utf-8').send(patchedHtml);
          }
        } catch {
          // fall back to static file
        }
        return res.sendFile(indexPath);
      });
    } else {
      console.warn('[HasibLearn] Notice: Production mode active but dist folder not found. Please run "npm run build".');
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `HasibLearn server running on http://0.0.0.0:${PORT} [Port Mode: ${PORT_REASON}] (ENV: ${
        process.env.NODE_ENV || 'development'
      })`
    );
  });
}

startServer();
