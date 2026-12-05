/**
 * Smart OTP Extractor for Email & SMS Messages
 * Supports:
 * - Direct 6-digit codes ("482913")
 * - Bengali & Arabic-Indic digits ("৪৮২৯১৩")
 * - Hyphenated or spaced codes ("482-913", "482 913", "4 8 2 9 1 3")
 * - Full email/SMS messages containing years, numbers, or "2FA" before the real OTP
 */

const BENGALI_DIGITS: Record<string, string> = {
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

const ARABIC_INDIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function normalizeLocalizedDigits(input: string): string {
  return String(input || '')
    .replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d)
    .replace(/[٠-٩]/g, (d) => ARABIC_INDIC_DIGITS[d] ?? d);
}

/**
 * Extracts an OTP code (default 6 digits) cleanly from arbitrary copied Email/SMS text.
 */
export function extractOtpDigits(rawText: string, length: number = 6): string {
  const normalized = normalizeLocalizedDigits(rawText).trim();
  if (!normalized) return '';

  // 1. Exact pure digits or spaced/hyphenated digits only (e.g. "482913", "482-913", "4 8 2 9 1 3")
  if (/^[\d\s\-–—]+$/.test(normalized)) {
    const onlyDigits = normalized.replace(/\D/g, '');
    if (onlyDigits.length > 0) {
      return onlyDigits.slice(0, length);
    }
  }

  // 2. Keyword-anchored OTP match in full Email/SMS body (supports English & Bengali phrasing)
  const keywordRegex = new RegExp(
    `(?:otp|code|pin|passcode|verification|verify|ভেরিফিকেশন|ওটিপি|কোড|পিন)[^\\d]{0,24}(\\d(?:[\\s\\-]?\\d){${length - 1}})`,
    'i'
  );
  const keywordMatch = normalized.match(keywordRegex);
  if (keywordMatch?.[1]) {
    const digits = keywordMatch[1].replace(/\D/g, '');
    if (digits.length === length) return digits;
  }

  // 3. Contiguous exact N-digit standalone token (ignores years like 2026 or phone prefixes where possible)
  const exactTokenRegex = new RegExp(`(?<!\\d)(\\d{${length}})(?!\\d)`, 'g');
  const exactMatches = [...normalized.matchAll(exactTokenRegex)];
  if (exactMatches.length > 0) {
    // Prefer the first 6-digit standalone match
    return exactMatches[0][1];
  }

  // 4. Grouped N-digit token like "482-913" or "482 913" or "48 29 13"
  if (length === 6) {
    const groupedMatch =
      normalized.match(/(?<!\d)(\d{3})[\s\-–—](\d{3})(?!\d)/) ||
      normalized.match(/(?<!\d)(\d{2})[\s\-–—](\d{2})[\s\-–—](\d{2})(?!\d)/) ||
      normalized.match(/(?<!\d)(\d[\s\-]\d[\s\-]\d[\s\-]\d[\s\-]\d[\s\-]\d)(?!\d)/);
    if (groupedMatch) {
      const combined = groupedMatch.slice(1).join('').replace(/\D/g, '');
      if (combined.length === 6) return combined;
    }
  }

  // 5. Fallback: extract remaining digits up to `length`
  return normalized.replace(/\D/g, '').slice(0, length);
}
