import {
  CountryCode,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumber,
  isValidPhoneNumber,
  getExampleNumber,
} from 'libphonenumber-js';
import examples from 'libphonenumber-js/mobile/examples';

export interface CountryInfo {
  code: CountryCode;
  name: string;
  bnName: string;
  dialCode: string;
  flag: string;
  example: string;
}

// Convert 2-letter ISO country code to flag emoji
export function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

// Common Bengali names for popular countries
const BENGALI_COUNTRY_NAMES: Record<string, string> = {
  BD: 'বাংলাদেশ',
  IN: 'ভারত',
  PK: 'পাকিস্তান',
  US: 'যুক্তরাষ্ট্র (USA)',
  GB: 'যুক্তরাজ্য (UK)',
  CA: 'কানাডা',
  AU: 'অস্ট্রেলিয়া',
  AE: 'সংযুক্ত আরব আমিরাত (UAE)',
  SA: 'সৌদি আরব',
  QA: 'কাতার',
  KW: 'কুয়েত',
  OM: 'ওমান',
  BH: 'বাহরাইন',
  MY: 'মালয়েশিয়া',
  SG: 'সিঙ্গাপুর',
  IT: 'ইতালি',
  DE: 'জার্মানি',
  FR: 'ফ্রান্স',
  JP: 'জাপান',
  KR: 'দক্ষিণ কোরিয়া',
  CN: 'চীন',
  NP: 'নেপাল',
  LK: 'শ্রীলঙ্কা',
  MV: 'মালদ্বীপ',
  TR: 'তুরস্ক',
  ZA: 'দক্ষিণ আফ্রিকা',
  NZ: 'নিউজিল্যান্ড',
  IE: 'আয়ারল্যান্ড',
  ES: 'স্পেন',
  SE: 'সুইডেন',
  CH: 'সুইজারল্যান্ড',
  NL: 'নেদারল্যান্ডস',
};

// Priority countries shown at the top of the selector list
export const PRIORITY_COUNTRY_CODES: CountryCode[] = [
  'BD', // Bangladesh (Default)
  'IN', // India
  'US', // United States
  'GB', // United Kingdom
  'AE', // UAE
  'SA', // Saudi Arabia
  'MY', // Malaysia
  'SG', // Singapore
  'CA', // Canada
  'AU', // Australia
  'QA', // Qatar
  'KW', // Kuwait
  'OM', // Oman
  'BH', // Bahrain
  'IT', // Italy
];

let cachedCountryList: CountryInfo[] | null = null;

/**
 * Returns complete list of all supported countries with dial codes, localized names and flags
 */
export function getAllCountries(): CountryInfo[] {
  if (cachedCountryList) return cachedCountryList;

  let enNames: Intl.DisplayNames | null = null;
  try {
    enNames = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch (e) {
    // fallback if Intl.DisplayNames not supported
  }

  const countries = getCountries();
  const list: CountryInfo[] = [];

  for (const code of countries) {
    try {
      const dialCode = '+' + getCountryCallingCode(code);
      let name: string = code;
      if (enNames) {
        try {
          name = enNames.of(code) || code;
        } catch (e) {
          name = code;
        }
      }
      const bnName = BENGALI_COUNTRY_NAMES[code] || '';
      const flag = getFlagEmoji(code);

      let example = '';
      try {
        const ex = getExampleNumber(code, examples);
        if (ex) {
          example = ex.formatNational();
        }
      } catch (e) {
        // ignore
      }

      list.push({
        code,
        name,
        bnName,
        dialCode,
        flag,
        example: example || 'XXXXXXXXXX',
      });
    } catch (e) {
      // skip invalid metadata entry
    }
  }

  // Sort: Priority countries first, then alphabetically by English name
  list.sort((a, b) => {
    const pA = PRIORITY_COUNTRY_CODES.indexOf(a.code);
    const pB = PRIORITY_COUNTRY_CODES.indexOf(b.code);
    if (pA !== -1 && pB !== -1) return pA - pB;
    if (pA !== -1) return -1;
    if (pB !== -1) return 1;
    return a.name.localeCompare(b.name);
  });

  cachedCountryList = list;
  return list;
}

export interface PhoneNormalizationResult {
  isValid: boolean;
  e164: string;
  national: string;
  international: string;
  country: CountryCode;
  error: string | null;
}

/**
 * Normalizes and validates any international phone number
 * - Converts Bengali numerals (০-৯) to English digits (0-9)
 * - Strips formatting, whitespace, hyphens, brackets
 * - Prevents duplicate country codes
 * - Formats to E.164 (+880..., +91..., +1..., etc.)
 */
export function normalizeInternationalPhoneNumber(
  rawInput: string,
  selectedCountry: CountryCode = 'BD'
): PhoneNormalizationResult {
  if (!rawInput || !rawInput.trim()) {
    return {
      isValid: false,
      e164: '',
      national: '',
      international: '',
      country: selectedCountry,
      error: 'মোবাইল নম্বর প্রদান করুন',
    };
  }

  // 1. Convert Bengali numbers to English
  const bengaliDigits: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  const normalized = rawInput.replace(/[০-৯]/g, (d) => bengaliDigits[d] || d);

  // 2. Strip whitespace, hyphens, brackets, dots, dashes
  let cleaned = normalized.replace(/[\s\-\(\)\.\–\—]/g, '').trim();

  // 3. Prevent duplicate country code prefix
  let dial = '';
  try {
    dial = getCountryCallingCode(selectedCountry);
  } catch (e) {
    dial = '880';
  }

  // If user entered +<dial> or <dial> or 00<dial> while that country was selected
  if (cleaned.startsWith('+' + dial)) {
    // Already has +dial
  } else if (cleaned.startsWith('00' + dial)) {
    cleaned = '+' + cleaned.substring(2);
  } else if (cleaned.startsWith(dial) && cleaned.length > dial.length + 6) {
    cleaned = '+' + cleaned;
  } else if (cleaned.startsWith('+')) {
    // Has some other international dial code
  }

  // 4. Try parsing with libphonenumber-js
  try {
    let parsed;
    if (cleaned.startsWith('+')) {
      parsed = parsePhoneNumber(cleaned);
    } else {
      parsed = parsePhoneNumber(cleaned, selectedCountry);
    }

    if (parsed && parsed.isValid()) {
      return {
        isValid: true,
        e164: parsed.format('E.164'),
        national: parsed.formatNational(),
        international: parsed.formatInternational(),
        country: (parsed.country || selectedCountry) as CountryCode,
        error: null,
      };
    }
  } catch (e) {
    // Continue to fallback check below
  }

  // Specific check for Bangladesh standard 10/11 digits
  if (selectedCountry === 'BD') {
    let bdDigits = cleaned.replace(/^\+?880?/, '');
    if (bdDigits.startsWith('0')) bdDigits = bdDigits.substring(1);
    if (/^1[3-9]\d{8}$/.test(bdDigits)) {
      const e164 = '+880' + bdDigits;
      return {
        isValid: true,
        e164,
        national: '0' + bdDigits,
        international: `+880 ${bdDigits.substring(0, 4)} ${bdDigits.substring(4)}`,
        country: 'BD',
        error: null,
      };
    }
  }

  const countryObj = getAllCountries().find((c) => c.code === selectedCountry);
  const countryName = countryObj ? `${countryObj.name} (${countryObj.dialCode})` : selectedCountry;

  return {
    isValid: false,
    e164: '',
    national: '',
    international: '',
    country: selectedCountry,
    error: `${countryName}-এর জন্য সঠিক মোবাইল নম্বর প্রদান করুন`,
  };
}

/**
 * Backward compatibility function for Bangladeshi phone formatting
 */
export function formatBangladeshiPhoneNumber(phone: string): string {
  const res = normalizeInternationalPhoneNumber(phone, 'BD');
  return res.isValid ? res.e164 : '';
}
