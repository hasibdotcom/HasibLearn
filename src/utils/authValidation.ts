// HasibLearn Robust Authentication Validation & Normalization Engine
// Bulletproof against Android Autofill, Bengali IME keyboards, zero-width characters, and composition desync

/**
 * Converts Bengali numeral digits (০-৯) to standard English ASCII digits (0-9)
 */
export const toEnglishDigits = (str?: string): string => {
  if (!str || typeof str !== 'string') return '';
  const bengaliToEnglish: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  return str.replace(/[০-৯]/g, (digit) => bengaliToEnglish[digit] || digit);
};

/**
 * Strips zero-width characters (ZWSP, ZWNJ, ZWJ, BOM) and non-standard unicode spaces
 * frequently injected by mobile IME keyboards (e.g., Gboard, Ridmik, Avro, Samsung Keyboard)
 */
export const cleanInvisibleChars = (str?: string): string => {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/[\u200B-\u200D\uFEFF\u00A0\u3000\u202F\u205F\u2000-\u200A]/g, (char) =>
      char === '\u00A0' || char === '\u3000' || char === '\u202F' || char === '\u205F' ? ' ' : ''
    )
    .trim();
};

/**
 * Normalizes email address:
 * - Cleans invisible/zero-width characters
 * - Strips all internal and external whitespace (removes accidental mobile auto-spaces)
 * - Converts to lowercase
 */
export const normalizeEmail = (email?: string): string => {
  if (!email || typeof email !== 'string') return '';
  const cleaned = cleanInvisibleChars(email);
  // Emails never contain spaces; any space in an email is an accidental mobile keyboard artifact
  return cleaned.replace(/\s+/g, '').toLowerCase();
};

/**
 * Robust Email Validator
 * Strictly validates legitimate email addresses while accommodating mobile keyboard nuances
 */
export const isValidEmail = (email?: string): boolean => {
  if (!email || typeof email !== 'string') return false;
  const clean = normalizeEmail(email);
  if (!clean || clean.length < 5 || clean.length > 254) return false;

  // RFC-compliant permissive email pattern with TLD length >= 2
  // Matches: local-part @ domain . tld (e.g. user@example.com, user@sub.domain.edu.bd)
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

  return emailRegex.test(clean);
};

/**
 * Normalizes phone number:
 * - Converts Bengali numerals to English
 * - Strips non-digits except optional leading plus
 * - Normalizes Bangladesh 880 prefix
 */
export const normalizePhoneNumber = (phone?: string): string => {
  if (!phone || typeof phone !== 'string') return '';
  const english = toEnglishDigits(cleanInvisibleChars(phone));
  let digits = english.replace(/\D/g, '');

  if (digits.startsWith('880')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('88')) {
    digits = digits.slice(2);
  }

  return digits;
};

/**
 * Validates Bangladesh mobile number (11 digits starting with 01)
 */
export const isValidPhoneNumber = (phone?: string): boolean => {
  const norm = normalizePhoneNumber(phone);
  return norm.length === 11 && /^01[3-9]\d{8}$/.test(norm);
};

/**
 * Normalizes Permanent Roll Number:
 * - Converts Bengali digits to English
 * - Converts en-dash (–), em-dash (—), minus (−) to standard hyphen (-)
 * - Strips invisible characters and all whitespace
 * - Uppercases
 * - Formats bare numbers (e.g. "100001" or "১০০০০১" -> "HL-100001")
 * - Formats spaced numbers (e.g. "HL 100001" or "HL100001" -> "HL-100001")
 */
export const normalizeRollNumber = (roll?: string): string => {
  if (!roll || typeof roll !== 'string') return '';
  let cleaned = toEnglishDigits(cleanInvisibleChars(roll))
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .toUpperCase()
    .replace(/\s+/g, '');

  if (!cleaned) return '';

  // If user entered only digits (e.g., "100001" or "000001"), prepend HL-
  if (/^\d+$/.test(cleaned)) {
    return `HL-${cleaned.padStart(6, '0')}`;
  }

  // If user entered "HL100001" without hyphen, insert hyphen
  if (/^HL\d+$/.test(cleaned)) {
    return `HL-${cleaned.slice(2)}`;
  }

  return cleaned;
};

/**
 * Validates whether a roll number is a valid HasibLearn permanent roll number
 */
export const isValidRollNumber = (roll?: string): boolean => {
  if (!roll || typeof roll !== 'string') return false;
  const clean = normalizeRollNumber(roll);
  if (!clean || clean.length < 3 || clean.length > 25) return false;

  // Allow standard alphanumeric identifiers with optional hyphen (e.g., HL-100001, HL-000001)
  return /^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(clean);
};

/**
 * Normalizes an identifier (either email or phone number)
 */
export const normalizeIdentifier = (raw?: string): string => {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = cleanInvisibleChars(raw);
  if (cleaned.includes('@')) {
    return normalizeEmail(cleaned);
  }
  return normalizePhoneNumber(cleaned);
};

export interface PasswordStrengthChecks {
  minLength: boolean;
  maxLength: boolean;
  noSpaces: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

/**
 * Evaluates strong password criteria:
 * - Strictly more than 6 characters (minimum 8 characters, max 64)
 * - No spaces/whitespace
 * - At least 1 uppercase letter (A-Z)
 * - At least 1 lowercase letter (a-z)
 * - At least 1 number (0-9)
 * - At least 1 special character (!@#$%^&* etc.)
 */
export const getPasswordStrengthChecks = (password?: string): PasswordStrengthChecks => {
  const pw = typeof password === 'string' ? password : '';
  const minLength = pw.length >= 8;
  const maxLength = pw.length <= 64;
  const noSpaces = pw.length > 0 && !/\s/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasDigit = /\d/.test(pw);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(pw);
  return {
    minLength,
    maxLength,
    noSpaces,
    hasUpper,
    hasLower,
    hasDigit,
    hasSpecial,
    isValid: minLength && maxLength && noSpaces && hasUpper && hasLower && hasDigit && hasSpecial,
  };
};

export const validateStrongPassword = (password?: string): { valid: boolean; error?: string } => {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Please enter a password.' };
  }
  const checks = getPasswordStrengthChecks(password);
  if (!checks.noSpaces) {
    return { valid: false, error: 'Password cannot contain spaces.' };
  }
  if (!checks.minLength) {
    return {
      valid: false,
      error: 'Password must be more than 6 characters (at least 8 characters long).',
    };
  }
  if (!checks.maxLength) {
    return { valid: false, error: 'Password must be at most 64 characters long.' };
  }
  if (!checks.hasUpper || !checks.hasLower || !checks.hasDigit || !checks.hasSpecial) {
    return {
      valid: false,
      error:
        'Password must be strong: include at least 1 uppercase letter (A-Z), 1 lowercase letter (a-z), 1 number (0-9), and 1 special symbol (!@#$%).',
    };
  }
  return { valid: true };
};

const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;

/**
 * Normalizes backend/Firebase auth messages into clear English for Sign Up & Login pages.
 */
export const toEnglishAuthMessage = (
  raw?: string | null,
  fallback = 'Something went wrong. Please try again.'
): string => {
  const msg = typeof raw === 'string' ? raw.trim() : '';
  if (!msg) return fallback;
  if (msg.includes('<!DOCTYPE') || msg.includes('<html')) {
    return 'Unable to reach the server. Please try again shortly.';
  }
  if (!BENGALI_CHAR_REGEX.test(msg)) {
    return msg;
  }

  const lower = msg.toLowerCase();
  const waitSecMatch = msg.match(/(\d+)\s*সেকেন্ড/);
  if (waitSecMatch) {
    return `Please wait ${waitSecMatch[1]} seconds before requesting another OTP.`;
  }
  const waitMinMatch = msg.match(/(\d+)\s*মিনিট/);
  if (waitMinMatch && (msg.includes('অপেক্ষা') || msg.includes('লক'))) {
    return `Too many requests. Please wait ${waitMinMatch[1]} minute(s) and try again.`;
  }
  if (msg.includes('ইন্টারনেট সংযোগ নেই')) {
    return 'No internet connection. Please turn on Wi-Fi or mobile data and try again.';
  }
  if (msg.includes('ব্যাকএন্ড') || msg.includes('সার্ভারে সংযোগ') || msg.includes('সার্ভার থেকে')) {
    return 'Unable to connect to the server. Please check your connection and try again.';
  }
  if (msg.includes('স্থগিত') || msg.includes('নিষ্ক্রিয়')) {
    return 'Your account has been suspended or deactivated. Please contact support.';
  }
  if (msg.includes('অ্যাকাউন্ট পাওয়া যায়নি') || msg.includes('অ্যাকাউন্ট খুঁজে পাওয়া যায়নি') || msg.includes('ব্যবহারকারীর তথ্য পাওয়া যায়নি')) {
    return 'No registered account was found with this email or mobile number.';
  }
  if (msg.includes('রোল নম্বর') && msg.includes('মিল নেই')) {
    return 'The provided roll number does not match this email or mobile number.';
  }
  if (msg.includes('পাসওয়ার্ড') && (msg.includes('ভুল') || msg.includes('সঠিক নয়'))) {
    return 'Incorrect password or login credentials. Please double-check and try again.';
  }
  if (msg.includes('লগইন তথ্য সঠিক নয়')) {
    return 'Invalid login credentials. Please check your details and try again.';
  }
  if (msg.includes('মেয়াদোত্তীর্ণ') || msg.includes('মেয়াদ শেষ')) {
    return 'Your OTP code has expired. Please request a new code.';
  }
  if (msg.includes('ভুল ওটিপি') || msg.includes('ভুল বা মেয়াদোত্তীর্ণ OTP') || msg.includes('কোড মেলেনি')) {
    return 'Invalid or expired OTP code. Please check your code and try again.';
  }
  if (msg.includes('ইতোমধ্যে') && msg.includes('অ্যাকাউন্ট')) {
    return 'An account already exists with this email or mobile number. Please sign in instead.';
  }
  if (msg.includes('লক')) {
    return 'Your account is temporarily locked due to multiple failed attempts. Please try again later.';
  }
  if (msg.includes('অতিরিক্ত অনুরোধ') || msg.includes('সাময়িক বিরতি')) {
    return 'Too many requests. Please wait a moment before trying again.';
  }
  if (msg.includes('পপ-আপ ব্লক') || lower.includes('popup')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  if (msg.includes('বাতিল করা হয়েছে')) {
    return 'Sign-in was cancelled. Please try again when ready.';
  }
  if (msg.includes('সময়সীমা শেষ')) {
    return 'Sign-in timed out. Please try again.';
  }
  if (msg.includes('কনফিগার করা নেই') || msg.includes('কনফিগার করা হয়নি')) {
    return 'This authentication service is not configured yet. Please use Email & OTP instead.';
  }
  if (msg.includes('ইমেইল ডেলিভারি ব্যর্থ') || msg.includes('OTP পাঠানো সম্ভব হয়নি')) {
    return 'Unable to deliver the OTP email right now. Please check your email address and try again.';
  }
  if (msg.includes('৬ সংখ্যার') && msg.includes('পাঠানো হয়েছে')) {
    return 'A 6-digit verification code has been sent to your email address.';
  }
  if (msg.includes('ঠিকানায়') && msg.includes('OTP')) {
    return 'A 6-digit verification OTP has been sent. Please check your Inbox or Spam folder.';
  }
  if (msg.includes('সার্ভারে সাময়িক সমস্যা')) {
    return 'Temporary server issue. Please try again in a moment.';
  }

  return fallback;
};



