import * as XLSX from 'xlsx';

export interface ParsedRawQuestionRow {
  [key: string]: any;
}

const MAX_BULK_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit

function mapOptionArrayToColumns(row: Record<string, any>): Record<string, any> {
  const mapped: Record<string, any> = { ...row };
  const opts = Array.isArray(row.options)
    ? row.options
    : Array.isArray(row.optionsBn)
    ? row.optionsBn
    : null;

  if (opts && opts.length >= 4) {
    mapped['Option A'] = mapped['Option A'] || mapped.optionA || opts[0] || '';
    mapped['Option B'] = mapped['Option B'] || mapped.optionB || opts[1] || '';
    mapped['Option C'] = mapped['Option C'] || mapped.optionC || opts[2] || '';
    mapped['Option D'] = mapped['Option D'] || mapped.optionD || opts[3] || '';
  }

  mapped['Question'] =
    mapped['Question'] ||
    mapped.question ||
    mapped.questionText ||
    mapped.questionBn ||
    mapped['Question Text'] ||
    mapped['প্রশ্ন'] ||
    '';

  if (mapped.correctAnswer === undefined && mapped.correctOptionIndex !== undefined) {
    mapped['Correct Answer'] = String(mapped.correctOptionIndex);
  } else if (mapped.correctIndex !== undefined && mapped['Correct Answer'] === undefined) {
    mapped['Correct Answer'] = String(mapped.correctIndex);
  } else if (mapped.correctAnswerBn !== undefined && mapped['Correct Answer'] === undefined) {
    mapped['Correct Answer'] = mapped.correctAnswerBn;
  } else if (typeof mapped.correctAnswer === 'number') {
    mapped['Correct Answer'] = String(mapped.correctAnswer);
  }

  mapped['Explanation'] =
    mapped['Explanation'] ||
    mapped.explanation ||
    mapped.explanationBn ||
    mapped['ব্যাখ্যা'] ||
    '';

  mapped['Subject'] = mapped['Subject'] || mapped.subject || mapped.subjectNameBn || mapped.subjectId || '';
  mapped['Chapter'] = mapped['Chapter'] || mapped.chapter || mapped.topic || mapped.topicNameBn || mapped.topicId || '';
  mapped['Subtopic'] = mapped['Subtopic'] || mapped.subtopic || mapped.subtopicNameBn || mapped.subtopicId || '';
  mapped['Source'] = mapped['Source'] || mapped.source || mapped.examSourceBn || '';
  mapped['Reference'] = mapped['Reference'] || mapped.reference || mapped.referenceBook || '';

  return mapped;
}

/**
 * Parses intuitive Bangla/English plain text question blocks.
 * Supports:
 * 1) Q: / প্রশ্ন: / 1. Question text
 *    A) / ক) / (ক) / A. Option text
 *    B) / খ) / (খ) / B. Option text
 *    C) / গ) / (গ) / C. Option text
 *    D) / ঘ) / (ঘ) / D. Option text
 *    Ans: / উত্তর: A | ক | option text
 *    Exp: / ব্যাখ্যা: ...
 *    Ref: / রেফারেন্স: ...
 * 2) Tab-separated lines (`Question\tA\tB\tC\tD\tAns\tExplanation`)
 */
function parseTxtQuestions(rawText: string): ParsedRawQuestionRow[] {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  // Check if tab-separated lines
  const lines = normalized.split('\n').filter((l) => l.trim().length > 0);
  const tabCountFirst = (lines[0]?.match(/\t/g) || []).length;
  if (lines.length > 0 && tabCountFirst >= 5) {
    const startIdx = /^(question|প্রশ্ন)/i.test(lines[0].trim()) ? 1 : 0;
    const tsvRows: ParsedRawQuestionRow[] = [];
    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split('\t').map((c) => c.trim());
      if (cols.length < 6) continue;
      tsvRows.push({
        Question: cols[0] || '',
        'Option A': cols[1] || '',
        'Option B': cols[2] || '',
        'Option C': cols[3] || '',
        'Option D': cols[4] || '',
        'Correct Answer': cols[5] || '',
        Explanation: cols[6] || '',
        Source: cols[7] || '',
        Reference: cols[8] || '',
      });
    }
    if (tsvRows.length > 0) return tsvRows;
  }

  // Block-based parsing separated by blank lines OR new question markers
  const blocks = normalized.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  const parsed: ParsedRawQuestionRow[] = [];

  for (const block of blocks) {
    const bLines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (bLines.length < 2) continue;

    let question = '';
    let optA = '';
    let optB = '';
    let optC = '';
    let optD = '';
    let ans = '';
    let explanation = '';
    let source = '';
    let reference = '';
    let subject = '';
    let chapter = '';
    let subtopic = '';
    let examType = '';
    let year = '';

    for (const line of bLines) {
      const optAMatch = line.match(/^(?:\(?[Aaক]\)?[).:\-\s]+)(.+)$/);
      const optBMatch = line.match(/^(?:\(?[Bbখ]\)?[).:\-\s]+)(.+)$/);
      const optCMatch = line.match(/^(?:\(?[Ccগ]\)?[).:\-\s]+)(.+)$/);
      const optDMatch = line.match(/^(?:\(?[Ddঘ]\)?[).:\-\s]+)(.+)$/);
      const ansMatch = line.match(/^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|উত্তর|সঠিক\s*উত্তর)\s*[:\-]\s*(.+)$/i);
      const expMatch = line.match(/^(?:Exp(?:lanation)?|ব্যাখ্যা|সমাধান)\s*[:\-]\s*(.+)$/i);
      const refMatch = line.match(/^(?:Ref(?:erence)?|রেফারেন্স|বই)\s*[:\-]\s*(.+)$/i);
      const srcMatch = line.match(/^(?:Source|Exam|উৎস|পরীক্ষা)\s*[:\-]\s*(.+)$/i);
      const subMatch = line.match(/^(?:Subject|বিষয়)\s*[:\-]\s*(.+)$/i);
      const chapMatch = line.match(/^(?:Chapter|Topic|অধ্যায়|টপিক)\s*[:\-]\s*(.+)$/i);
      const subtopMatch = line.match(/^(?:Subtopic|সাবটপিক)\s*[:\-]\s*(.+)$/i);
      const yearMatch = line.match(/^(?:Year|BCS Year|সাল|ব্যাচ)\s*[:\-]\s*(.+)$/i);

      if (ansMatch) {
        ans = ansMatch[1].trim();
      } else if (expMatch) {
        explanation = expMatch[1].trim();
      } else if (refMatch) {
        reference = refMatch[1].trim();
      } else if (srcMatch) {
        source = srcMatch[1].trim();
        if (!examType) examType = source;
      } else if (subMatch) {
        subject = subMatch[1].trim();
      } else if (chapMatch) {
        chapter = chapMatch[1].trim();
      } else if (subtopMatch) {
        subtopic = subtopMatch[1].trim();
      } else if (yearMatch) {
        year = yearMatch[1].trim();
      } else if (!optA && optAMatch && !/^(?:Q|প্রশ্ন)/i.test(line)) {
        optA = optAMatch[1].trim();
      } else if (!optB && optBMatch) {
        optB = optBMatch[1].trim();
      } else if (!optC && optCMatch) {
        optC = optCMatch[1].trim();
      } else if (!optD && optDMatch) {
        optD = optDMatch[1].trim();
      } else if (!question) {
        question = line.replace(/^(?:Q\d*|প্রশ্ন\s*\d*|\d+[).])\s*[:\-]?\s*/i, '').trim();
      } else if (!optA) {
        question = `${question} ${line}`.trim();
      }
    }

    if (question) {
      parsed.push({
        Question: question,
        'Option A': optA,
        'Option B': optB,
        'Option C': optC,
        'Option D': optD,
        'Correct Answer': ans || 'A',
        Explanation: explanation,
        Source: source,
        Reference: reference,
        Subject: subject,
        Chapter: chapter,
        Subtopic: subtopic,
        'Exam Type': examType || 'BCS',
        'BCS Year': year,
      });
    }
  }

  return parsed;
}

export async function parseBulkQuestionFile(file: File): Promise<ParsedRawQuestionRow[]> {
  if (!file) throw new Error('কোনো ফাইল নির্বাচন করা হয়নি।');

  const validExtensions = ['.xlsx', '.xls', '.csv', '.json', '.txt'];
  const lowerName = file.name.toLowerCase();
  const hasValidExt = validExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error('শুধুমাত্র .xlsx, .xls, .csv, .json অথবা .txt ফাইল আপলোড করা যাবে।');
  }

  if (file.size > MAX_BULK_FILE_SIZE_BYTES) {
    throw new Error('ফাইলের আকার সর্বোচ্চ ১০ মেগাবাইট (10MB) হতে পারে।');
  }

  if (lowerName.endsWith('.json')) {
    const text = await file.text();
    const parsedJson = JSON.parse(text);
    const arr = Array.isArray(parsedJson)
      ? parsedJson
      : Array.isArray(parsedJson?.questions)
      ? parsedJson.questions
      : [];
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error('JSON ফাইলে কোনো প্রশ্ন তালিকা পাওয়া যায়নি।');
    }
    return arr.map((item) => mapOptionArrayToColumns(item || {}));
  }

  if (lowerName.endsWith('.txt')) {
    const text = await file.text();
    const rows = parseTxtQuestions(text);
    if (rows.length === 0) {
      throw new Error('TXT ফাইল থেকে প্রশ্ন পার্স করা যায়নি। নমুনা ফরম্যাট অনুযায়ী লিখুন।');
    }
    return rows;
  }

  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('এক্সেল ফাইলে কোনো শিট পাওয়া যায়নি।');
  }
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });
  if (!Array.isArray(jsonRows) || jsonRows.length === 0) {
    throw new Error('ফাইলে কোনো ডাটা পাওয়া যায়নি। অনুগ্রহ করে নমুনা টেমপ্লেট অনুযায়ী আপলোড করুন।');
  }
  return jsonRows.map((row) => mapOptionArrayToColumns(row));
}
