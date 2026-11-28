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

