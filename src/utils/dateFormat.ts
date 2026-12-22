const EN_MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const BN_TO_EN_DIGITS: Record<string, string> = {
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

/** Known exact dates (DD/MM/YYYY) for legacy Month, Year strings of BCS exams */
const KNOWN_MONTH_YEAR_EXACT_DATES: Record<string, string> = {
  'january, 2026': '30/01/2026',
  'january 2026': '30/01/2026',
  'october, 2025': '10/10/2025',
  'october 2025': '10/10/2025',
  'july, 2025': '18/07/2025',
  'july 2025': '18/07/2025',
  'september, 2025': '19/09/2025',
  'september 2025': '19/09/2025',
  'april, 2024': '26/04/2024',
  'april 2024': '26/04/2024',
  'may, 2023': '19/05/2023',
  'may 2023': '19/05/2023',
  'may, 2022': '27/05/2022',
  'may 2022': '27/05/2022',
  'october, 2021': '29/10/2021',
  'october 2021': '29/10/2021',
  'february, 2021': '26/02/2021',
  'february 2021': '26/02/2021',
  'march, 2021': '19/03/2021',
  'march 2021': '19/03/2021',
  'may, 2019': '03/05/2019',
  'may 2019': '03/05/2019',
  'august, 2018': '03/08/2018',
  'august 2018': '03/08/2018',
  'december, 2017': '29/12/2017',
  'december 2017': '29/12/2017',
  'september, 2016': '30/09/2016',
  'september 2016': '30/09/2016',
  'january, 2016': '08/01/2016',
  'january 2016': '08/01/2016',
  'march, 2015': '06/03/2015',
  'march 2015': '06/03/2015',
  'may, 2013': '24/05/2013',
  'may 2013': '24/05/2013',
  'june, 2012': '01/06/2012',
  'june 2012': '01/06/2012',
  'march, 2012': '02/03/2012',
  'march 2012': '02/03/2012',
  'may, 2011': '27/05/2011',
  'may 2011': '27/05/2011',
  'july, 2010': '23/07/2010',
  'july 2010': '23/07/2010',
  'august, 2009': '14/08/2009',
  'august 2009': '14/08/2009',
  'november, 2008': '28/11/2008',
  'november 2008': '28/11/2008',
  'january, 2006': '20/01/2006',
  'january 2006': '20/01/2006',
  'june, 2005': '24/06/2005',
  'june 2005': '24/06/2005',
  'july, 2004': '23/07/2004',
  'july 2004': '23/07/2004',
  'august, 2003': '29/08/2003',
  'august 2003': '29/08/2003',
};

function toAsciiDigits(str: string): string {
  return String(str || '').replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d);
}

/**
 * Formats any supported date string into strict DD/MM/YYYY format (e.g. "20/01/2026").
 * Accepts:
 *  - "DD/MM/YYYY", "DD-MM-YYYY", "DD.MM.YYYY"
 *  - "DD-MM-YY", "DD/MM/YY", "DD.MM.YY"
 *  - "YYYY-MM-DD" (ISO date)
 *  - "January, 2026", "October 2025", "22 April 2026"
 *  - "2026" (year-only -> "01/01/2026")
 */
export function formatToDDMMYYYY(raw?: string | null): string {
  if (!raw || !String(raw).trim()) return '';
  const cleaned = toAsciiDigits(String(raw).trim()).replace(/^(তারিখ|date)\s*[:ঃ-]\s*/i, '').trim();
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  if (KNOWN_MONTH_YEAR_EXACT_DATES[lower]) {
    return KNOWN_MONTH_YEAR_EXACT_DATES[lower];
  }

  // ISO datetime or YYYY-MM-DD
  let m = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (m) {
    const yyyy = m[1];
    const mm = m[2].padStart(2, '0');
    const dd = m[3].padStart(2, '0');
    return `${dd}/${mm}/${yyyy}`;
  }

  // DD-MM-YYYY or DD/MM/YY or DD.MM.YY
  m = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    let yyyy = m[3];
    if (yyyy.length === 2) yyyy = `20${yyyy}`;
    const dNum = Number(dd);
    const mNum = Number(mm);
    if (dNum >= 1 && dNum <= 31 && mNum >= 1 && mNum <= 12) {
      return `${dd}/${mm}/${yyyy}`;
    }
  }

  // "22 April 2026" or "22 April, 2026"
  m = cleaned.match(/^(\d{1,2})\s+([a-zA-Z]+),?\s*(\d{4})$/);
  if (m) {
    const moIdx = EN_MONTH_INDEX[m[2].toLowerCase()];
    if (moIdx !== undefined) {
      return `${m[1].padStart(2, '0')}/${String(moIdx + 1).padStart(2, '0')}/${m[3]}`;
    }
  }

  // "January, 2026" or "October 2025"
  m = cleaned.match(/^([a-zA-Z]+),?\s*(\d{4})$/);
  if (m) {
    const moIdx = EN_MONTH_INDEX[m[1].toLowerCase()];
    if (moIdx !== undefined) {
      return `01/${String(moIdx + 1).padStart(2, '0')}/${m[2]}`;
    }
  }

  // Year only (e.g. "2001")
  m = cleaned.match(/^(\d{4})$/);
  if (m) {
    return `01/01/${m[1]}`;
  }

  return cleaned;
}

/**
 * Replaces embedded legacy dates inside exam subtitles like:
 *   "তারিখ: January, 2026 • পূর্ণমান: ২০০" -> "তারিখ: 30/01/2026 • পূর্ণমান: ২০০"
 *   "October, 2025" -> "10/10/2025"
 *   "তারিখ: 21-12-26 • সময়: 200 মিনিট" -> "তারিখ: 21/12/2026 • সময়: 200 মিনিট"
 */
export function formatSubtitleDatesToDDMMYYYY(subtitle?: string | null): string {
  if (!subtitle || !String(subtitle).trim()) return '';
  const raw = String(subtitle).trim();

  return raw
    .split(/(\s*[•|·]\s*)/)
    .map((part) => {
      if (/^\s*[•|·]\s*$/.test(part)) return part;
      const trimmed = part.trim();
      if (/^(তারিখ|date)\s*[:ঃ-]/i.test(trimmed)) {
        const prefixMatch = trimmed.match(/^((?:তারিখ|date)\s*[:ঃ-]\s*)/i);
        const prefix = prefixMatch ? prefixMatch[1] : 'তারিখ: ';
        const dateBody = trimmed.slice(prefix.length).trim();
        return `${prefix}${formatToDDMMYYYY(dateBody)}`;
      }
      const lower = toAsciiDigits(trimmed).toLowerCase();
      if (KNOWN_MONTH_YEAR_EXACT_DATES[lower]) {
        return KNOWN_MONTH_YEAR_EXACT_DATES[lower];
      }
      if (/^([a-zA-Z]+),?\s*(\d{4})$/.test(lower)) {
        return formatToDDMMYYYY(trimmed);
      }
      if (/^\d{1,2}[-.]\d{1,2}[-.]\d{2,4}$/.test(toAsciiDigits(trimmed))) {
        return formatToDDMMYYYY(trimmed);
      }
      if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(toAsciiDigits(trimmed))) {
        return formatToDDMMYYYY(trimmed);
      }
      return part;
    })
    .join('');
}

export function getTodayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}
