import { formatToDDMMYYYY } from './dateFormat';

export interface ExamMetaParts {
  examDate: string;
  year: string;
  fullMarks: string;
  durationMinutes: string;
  negativeMarking: string;
  noteBn: string;
}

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

const EN_TO_BN_DIGITS: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

export function normalizeAsciiNumber(value: string): string {
  return String(value || '')
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
    .replace(/[^\d.]/g, '')
    .trim();
}

export function formatBnDigits(value: string | number): string {
  return String(value ?? '').replace(/[0-9]/g, (d) => EN_TO_BN_DIGITS[d] || d);
}

/**
 * Parses legacy combined subtitles like:
 *   "তারিখ: January, 2026 • পূর্ণমান: ২০০"
 *   "তারিখ: 22/04/2026 • সময়: ৬০ মিনিট • পূর্ণমান: ১০০"
 * into cleanly separated structured fields while preferring explicit metadata keys if saved.
 */
export function parseExamSubtitleParts(
  subtitleBn?: string,
  metadata?: Record<string, unknown>,
  defaults?: Partial<ExamMetaParts>
): ExamMetaParts {
  const raw = String(subtitleBn || '').trim();
  const segments = raw
    .split(/[•|·]/g)
    .map((s) => s.trim())
    .filter(Boolean);

  let examDate = '';
  let year = '';
  let fullMarks = '';
  let durationMinutes = '';
  let negativeMarking = '';
  const extraNotes: string[] = [];

  for (const seg of segments) {
    if (/^(তারিখ|date)\s*[:ঃ-]/i.test(seg)) {
      examDate = seg.replace(/^(তারিখ|date)\s*[:ঃ-]\s*/i, '').trim();
    } else if (/^(সাল|year)\s*[:ঃ-]/i.test(seg)) {
      year = normalizeAsciiNumber(seg.replace(/^(সাল|year)\s*[:ঃ-]\s*/i, '').trim());
    } else if (/^(পূর্ণমান|মার্ক|মোট\s*নম্বর|marks?)\s*[:ঃ-]/i.test(seg)) {
      fullMarks = normalizeAsciiNumber(
        seg.replace(/^(পূর্ণমান|মার্ক|মোট\s*নম্বর|marks?)\s*[:ঃ-]\s*/i, '').trim()
      );
    } else if (/^(সময়|সময়|time|duration)\s*[:ঃ-]/i.test(seg)) {
      durationMinutes = normalizeAsciiNumber(
        seg.replace(/^(সময়|সময়|time|duration)\s*[:ঃ-]\s*/i, '').trim()
      );
    } else if (/^(নেগেটিভ|নেগেটিভ\s*মার্ক|negative)\s*[:ঃ-]/i.test(seg)) {
      negativeMarking = normalizeAsciiNumber(
        seg.replace(/^(নেগেটিভ|নেগেটিভ\s*মার্ক|negative)\s*[:ঃ-]\s*/i, '').trim()
      );
    } else {
      extraNotes.push(seg);
    }
  }

  // Fallback year detection from examDate if year wasn't explicit
  const normalizedExamDate = formatToDDMMYYYY(examDate);
  if (!year && normalizedExamDate) {
    const yearMatch = normalizedExamDate.match(/\b(19\d{2}|20\d{2})\b/);
    if (yearMatch) year = yearMatch[1];
  }

  const metaDate =
    typeof metadata?.examDate === 'string' ? formatToDDMMYYYY(metadata.examDate) : '';
  const metaYear = metadata?.examYear != null ? String(metadata.examYear) : '';
  const metaMarks = metadata?.fullMarks != null ? String(metadata.fullMarks) : '';
  const metaDuration = metadata?.durationMinutes != null ? String(metadata.durationMinutes) : '';
  const metaNegative = metadata?.negativeMarking != null ? String(metadata.negativeMarking) : '';
  const metaNote = typeof metadata?.noteBn === 'string' ? metadata.noteBn : '';

  return {
    examDate: metaDate || normalizedExamDate || formatToDDMMYYYY(defaults?.examDate) || '',
    year: metaYear || year || defaults?.year || '',
    fullMarks: metaMarks || fullMarks || defaults?.fullMarks || '',
    durationMinutes: metaDuration || durationMinutes || defaults?.durationMinutes || '',
    negativeMarking: metaNegative || negativeMarking || defaults?.negativeMarking || '',
    noteBn: metaNote || extraNotes.join(' • ') || defaults?.noteBn || '',
  };
}

/**
 * Reconstructs clean subtitleBn from separate form inputs with standardized DD/MM/YYYY date.
 */
export function buildExamSubtitleBn(parts: Partial<ExamMetaParts>): string {
  const chunks: string[] = [];
  const rawExamDate = String(parts.examDate || '').trim();
  const examDate = rawExamDate ? formatToDDMMYYYY(rawExamDate) : '';
  const year = String(parts.year || '').trim();
  const fullMarks = normalizeAsciiNumber(String(parts.fullMarks || ''));
  const durationMinutes = normalizeAsciiNumber(String(parts.durationMinutes || ''));
  const negativeMarking = normalizeAsciiNumber(String(parts.negativeMarking || ''));
  const noteBn = String(parts.noteBn || '').trim();

  if (examDate) {
    chunks.push(`তারিখ: ${examDate}`);
  } else if (year) {
    chunks.push(`সাল: ${formatBnDigits(year)}`);
  }

  if (fullMarks) {
    chunks.push(`পূর্ণমান: ${formatBnDigits(fullMarks)}`);
  }

  if (durationMinutes) {
    chunks.push(`সময়: ${formatBnDigits(durationMinutes)} মিনিট`);
  }

  if (negativeMarking && Number(negativeMarking) > 0) {
    chunks.push(`নেগেটিভ: ${formatBnDigits(negativeMarking)}`);
  }

  if (noteBn) {
    chunks.push(noteBn);
  }

  return chunks.join(' • ');
}

export const PREMIER_INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-hidden focus:bg-white dark:focus:bg-[#131C31] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all';

export const PREMIER_LABEL_CLASS =
  'block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5 tracking-wide';
