const BN_TO_EN_DIGITS_MAP: Record<string, string> = {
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

export function normalizeQuestionFragment(input?: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS_MAP[d] || d)
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates a stable content-based deduplication key so identical questions
 * appearing in both "বিগত পরীক্ষা" and "বিষয়গুলো" (or multiple formats/exams)
 * are counted ONLY ONCE across the entire application.
 */
export function getQuestionDedupKey(q: {
  id?: string;
  questionBn?: string;
  questionText?: string;
  optionsBn?: string[];
  options?: string[];
}): string {
  const stem = normalizeQuestionFragment(q.questionBn || q.questionText || '');
  if (!stem) {
    return `id:${q.id || ''}`;
  }
  const rawOpts = Array.isArray(q.optionsBn)
    ? q.optionsBn
    : Array.isArray(q.options)
    ? q.options
    : [];
  const optsSig = rawOpts
    .map((o) => normalizeQuestionFragment(o))
    .filter(Boolean)
    .join('|');
  return optsSig ? `q:${stem}||${optsSig}` : `q:${stem}`;
}

const EXAM_KEYWORD_RE =
  /bcs|বিসিএস|exam|পরীক্ষা|test|টেস্ট|bank|ব্যাংক|ntrca|নিবন্ধন|primary|প্রাইমারি|hsc|ssc|psc|jsc|admission|ভর্তি|বিশ্ববিদ্যালয়|বিশ্ববিদ্যালয়|university|বোর্ড|board|নিয়োগ|নিয়োগ|মন্ত্রণালয়|মন্ত্রণালয়|অধিদপ্তর|বার কাউন্সিল|জুডিশিয়াল|জুডিশিয়াল|judicial|শিক্ষা অফিসার|মডেল|model|du\b|ru\b|cu\b|ju\b|gst|\b\d{1,2}(?:th|st|nd|rd)\b|[০-৯]{1,2}\s*তম/i;

const GENERIC_GROUP_LABELS = new Set([
  'বিসিএস প্রিলিমিনারি',
  'bcs preliminary',
  'চাকরি ও বিসিএস',
  'জব সমাধান',
  'job solution',
  'বিষয়ভিত্তিক প্রশ্নব্যাংক',
  'বিষয়ভিত্তিক প্রশ্নব্যাংক',
  'সাধারণ জ্ঞান',
  'প্রশ্নব্যাংক',
  'question bank',
  'মডেল টেস্ট',
  'model test',
  'স্পেশাল মডেল টেস্ট',
]);

export function isLikelyExamName(val?: unknown): boolean {
  if (typeof val !== 'string') return false;
  const clean = val.trim();
  if (!clean) return false;
  if (GENERIC_GROUP_LABELS.has(normalizeQuestionFragment(clean))) return false;
  return EXAM_KEYWORD_RE.test(clean);
}

/**
 * Extracts ONLY the exam name(s) where a question appeared, cleanly deduplicated.
 * Never mixes in subject, chapter, topic, difficulty, book, or unrelated tags.
 */
export function extractExamReferenceNames(input: {
  examAppearances?: Array<{ examName?: string; year?: string; boardOrSet?: string }>;
  examSourceBn?: string;
  examNameBn?: string;
  examNamesBn?: string[];
  formatId?: string;
  formatTitleBn?: string;
  tags?: string[];
  subjectNameBn?: string;
}): string[] {
  const candidates: string[] = [];

  // 1. Explicit examAppearances (highest priority — ONLY examName)
  if (Array.isArray(input.examAppearances)) {
    input.examAppearances.forEach((app) => {
      const name = (app?.examName || '').trim();
      if (name) candidates.push(name);
    });
  }

  // 2. Explicit examSourceBn
  if (typeof input.examSourceBn === 'string' && input.examSourceBn.trim()) {
    candidates.push(input.examSourceBn.trim());
  }

  // 3. Previous exam format title (e.g. "50th BCS General")
  if (
    input.formatId &&
    (input.formatId.startsWith('bcs_prev_') || input.formatId.includes('_prev_')) &&
    input.formatTitleBn?.trim()
  ) {
    candidates.push(input.formatTitleBn.trim());
  }

  // 4. examNameBn / examNamesBn (only if it genuinely looks like an exam name)
  const rawExamNames = [
    ...(input.examNameBn ? [input.examNameBn] : []),
    ...(Array.isArray(input.examNamesBn) ? input.examNamesBn : []),
  ];
  const subjectNorm = normalizeQuestionFragment(input.subjectNameBn || '');
  rawExamNames.forEach((nm) => {
    const clean = typeof nm === 'string' ? nm.trim() : '';
    if (!clean) return;
    if (subjectNorm && normalizeQuestionFragment(clean) === subjectNorm && !isLikelyExamName(clean)) {
      return;
    }
    if (isLikelyExamName(clean)) {
      candidates.push(clean);
    }
  });

  // 5. Fallback to exam-like tags if nothing else was found
  if (candidates.length === 0 && Array.isArray(input.tags)) {
    input.tags.forEach((t) => {
      const clean = typeof t === 'string' ? t.trim() : '';
      if (clean && isLikelyExamName(clean)) {
        candidates.push(clean);
      }
    });
  }

  // Deduplicate exact and near-duplicate names (e.g. keep "50th BCS General" over plain "50th BCS" / "৫০তম বিসিএস")
  const uniqueByNorm = new Map<string, string>();
  candidates.forEach((c) => {
    const norm = normalizeQuestionFragment(c);
    if (!norm) return;
    if (!uniqueByNorm.has(norm)) {
      uniqueByNorm.set(norm, c);
    }
  });

  const list = Array.from(uniqueByNorm.values());
  // If we have a specific "50th BCS General", drop redundant generic "50th BCS" or "৫০তম বিসিএস"
  const filtered = list.filter((item) => {
    const normItem = normalizeQuestionFragment(item);
    const numMatch = normItem.match(/\b(\d{1,2})(?:th|st|nd|rd|তম|\s*তম)\s*(?:bcs|বিসিএস)\b/);
    if (!numMatch) return true;
    const isShortForm = normItem.replace(/\s+/g, '') === `${numMatch[1]}thbcs` ||
      normItem.replace(/\s+/g, '') === `${numMatch[1]}তমবিসিএস` ||
      normItem.replace(/\s+/g, '') === `${numMatch[1]}stbc` ||
      normItem.replace(/\s+/g, '') === `${numMatch[1]}ndbc` ||
      normItem.replace(/\s+/g, '') === `${numMatch[1]}rdbc`;
    if (!isShortForm) return true;
    // Check if a longer more specific name with the same BCS number exists
    const hasMoreSpecific = list.some((other) => {
      if (other === item) return false;
      const normOther = normalizeQuestionFragment(other);
      return (
        normOther.length > normItem.length &&
        (normOther.includes(`${numMatch[1]}th bcs`) || normOther.includes(`${numMatch[1]}তম বিসিএস`))
      );
    });
    return !hasMoreSpecific;
  });

  return filtered;
}
