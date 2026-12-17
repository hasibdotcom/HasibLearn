import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Check,
  X,
  RefreshCw,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { questionBankService, BulkValidationResult, BulkValidationRow } from '../../services/questionBankService';
import { universalFormatService } from '../../services/universalFormatService';
import { FormatQuestionItem } from '../../types/universalFormat';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { parseBulkQuestionFile } from '../../utils/bulkQuestionFileParser';
import { questionRoutingService } from '../../services/questionRoutingService';

interface AdminBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (importedCount: number) => void;
  targetFormatId?: string;
  targetFormatTitleBn?: string;
  targetFormatDefaultTag?: string;
}

function buildFormatValidationResult(
  rawRows: Record<string, any>[],
  formatId: string,
  defaultTag: string
): { validation: BulkValidationResult; formatItems: Array<Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'>> } {
  const existingFmt = universalFormatService.getFormatById(formatId);
  const existingTexts = new Set(
    (existingFmt?.questions || [])
      .filter((q) => !q.isDeleted)
      .map((q) => q.questionBn.trim().toLowerCase())
  );
  const batchSeen = new Set<string>();

  const rows: BulkValidationRow[] = [];
  const formatItems: Array<Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'>> = [];

  let validCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  rawRows.forEach((raw, idx) => {
    const errors: string[] = [];
    const qText = String(raw['Question'] || raw.question || raw.questionBn || '').trim();
    const optA = String(raw['Option A'] || raw.optionA || '').trim();
    const optB = String(raw['Option B'] || raw.optionB || '').trim();
    const optC = String(raw['Option C'] || raw.optionC || '').trim();
    const optD = String(raw['Option D'] || raw.optionD || '').trim();
    const ansRaw = String(raw['Correct Answer'] || raw.correctAnswer || 'A').trim().toUpperCase();
    const explanation = String(raw['Explanation'] || raw.explanation || raw.explanationBn || '').trim();
    const referenceBook = String(raw['Reference'] || raw.reference || raw.referenceBook || '').trim();
    const source = String(raw['Source'] || raw.source || raw.examSourceBn || '').trim();
    const tagRaw = String(raw['Subject'] || raw['Subject Tag'] || raw.subject || defaultTag || '').trim();
    const yearRaw = String(raw['BCS Year'] || raw['Year'] || raw.year || '').trim();

    if (!qText) errors.push('প্রশ্নের টেক্সট অনুপস্থিত');
    if (!optA || !optB || !optC || !optD) errors.push('৪টি অপশন (A-D) অবশ্যই থাকতে হবে');

    let correctIndex = 0;
    if (ansRaw === 'A' || ansRaw === 'ক' || ansRaw === '0') correctIndex = 0;
    else if (ansRaw === 'B' || ansRaw === 'খ' || ansRaw === '1' || ansRaw === '2') correctIndex = 1;
    else if (ansRaw === 'C' || ansRaw === 'গ' || ansRaw === '2' || ansRaw === '3') correctIndex = 2;
    else if (ansRaw === 'D' || ansRaw === 'ঘ' || ansRaw === '3' || ansRaw === '4') correctIndex = 3;
    else if (optB && ansRaw === optB.toUpperCase()) correctIndex = 1;
    else if (optC && ansRaw === optC.toUpperCase()) correctIndex = 2;
    else if (optD && ansRaw === optD.toUpperCase()) correctIndex = 3;
    else if (optA && ansRaw === optA.toUpperCase()) correctIndex = 0;
    else errors.push(`অবৈধ উত্তর "${ansRaw}" (A/B/C/D বা ক/খ/গ/ঘ দিন)`);

    const sig = qText.toLowerCase();
    const isDup = Boolean(sig) && (existingTexts.has(sig) || batchSeen.has(sig));
    if (isDup) errors.push('এই সেটে প্রশ্নটি ইতিমধ্যে রয়েছে');
    if (sig) batchSeen.add(sig);

    let status: 'valid' | 'invalid' | 'duplicate' = 'valid';
    if (errors.length > 0) {
      status = isDup ? 'duplicate' : 'invalid';
      if (isDup) duplicateCount++;
      else invalidCount++;
    } else {
      validCount++;
      const optionsBn = [optA, optB, optC, optD];
      formatItems.push({
        questionBn: qText,
        questionType: 'mcq',
        optionsBn,
        correctIndex,
        correctAnswerBn: optionsBn[correctIndex] || optA,
        explanationBn: explanation,
        tags: [tagRaw || defaultTag].filter(Boolean),
        marks: 1,
        negativeMarks: 0.25,
        referenceBook: referenceBook || undefined,
        examSourceBn: source || undefined,
        examAppearances: yearRaw ? [{ examName: source || defaultTag || 'পরীক্ষা', year: yearRaw }] : undefined,
        status: 'published',
        order: (existingFmt?.questions.length || 0) + formatItems.length + 1,
      });
    }

    rows.push({
      rowIndex: idx + 1,
      raw,
      status,
      errors,
    });
  });

  return {
    validation: {
      totalRows: rawRows.length,
      validCount,
      invalidCount,
      duplicateCount,
      rows,
      validQuestions: formatItems as any[],
    },
    formatItems,
  };
}

export const AdminBulkImportModal: React.FC<AdminBulkImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  targetFormatId,
  targetFormatTitleBn,
  targetFormatDefaultTag,
}) => {
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<BulkValidationResult | null>(null);
  const [formatItemsQueue, setFormatItemsQueue] = useState<
    Array<Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'>>
  >([]);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'invalid' | 'duplicate'>('all');
  const [commitLoading, setCommitLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        'Exam Type': 'BCS',
        'BCS Year': '৪৫তম BCS',
        'Question Type': 'previous',
        'Category': 'BCS Preliminary',
        'Subject': 'বাংলা ১ম ও ২য় পত্র',
        'Chapter': 'বাংলা ব্যাকরণ ও নির্মিতি',
        'Subtopic': 'ধ্বনি, বর্ণ ও উচ্চারণ রীতি',
        'Question': 'কোনটি তালব্য বর্ণ?',
        'Option A': 'ট',
        'Option B': 'চ',
        'Option C': 'ত',
        'Option D': 'প',
        'Correct Answer': 'B',
        'Explanation': 'চ, ছ, জ, ঝ, ঞ—এই বর্ণগুলোর উচ্চারণস্থান তালু হওয়ায় এগুলো তালব্য বর্ণ।',
        'Difficulty': 'সহজ',
        'Question Number': 1,
        'Source': '৪৫তম বিসিএস প্রিলিমিনারি পরীক্ষা (২০২৩)',
        'Reference': 'বাংলা ভাষা ও সাহিত্য জিজ্ঞাসা',
      },
      {
        'Exam Type': 'Practice',
        'BCS Year': '২০২৪',
        'Question Type': 'practice',
        'Category': 'Practice Model Test',
        'Subject': 'উচ্চতর ও সাধারণ গণিত',
        'Chapter': 'শতকরা ও ঐকিক নিয়ম',
        'Subtopic': 'শতকরার মৌলিক ধারণা ও শতকরা থেকে ভগ্নাংশ',
        'Question': 'চিনির মূল্য ২৫% বৃদ্ধি পাওয়ায় ব্যবহার কত শতাংশ কমালে খরচ একই থাকবে?',
        'Option A': '২০%',
        'Option B': '২৫%',
        'Option C': '১৬.৬৭%',
        'Option D': '৩০%',
        'Correct Answer': 'A',
        'Explanation': 'ব্যবহার হ্রাস = (২৫ / ১২৫) × ১০০ = ২০%',
        'Difficulty': 'সহজ',
        'Question Number': 2,
        'Source': 'Hasib Learn মডেল প্র্যাকটিস প্রশ্ন ২০২৪',
        'Reference': 'বোর্ড গণিত ৯ম-১০ম শ্রেণি',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions_Template');
    XLSX.writeFile(wb, 'HasibLearn_Questions_Bulk_Template.xlsx');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);
    setErrorMessage('');
    setValidationResult(null);
    setFormatItemsQueue([]);

    try {
      const jsonRows = await parseBulkQuestionFile(file);

      if (targetFormatId) {
        const { validation, formatItems } = buildFormatValidationResult(
          jsonRows,
          targetFormatId,
          targetFormatDefaultTag || targetFormatTitleBn || 'সাধারণ জ্ঞান'
        );
        setValidationResult(validation);
        setFormatItemsQueue(formatItems);
      } else {
        const result = questionBankService.validateBulkQuestions(jsonRows);
        setValidationResult(result);
      }
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorMessage(err.message || 'ফাইলটি প্রসেস করতে সমস্যা হয়েছে। দয়া করে ফরম্যাট চেক করুন।');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCommit = async () => {
    if (!validationResult) return;

    setCommitLoading(true);
    try {
      if (targetFormatId) {
        if (formatItemsQueue.length === 0) return;
        const inserted = await universalFormatService.bulkAddQuestions(targetFormatId, formatItemsQueue);
        onSuccess(inserted.length);
        handleReset();
        onClose();
      } else {
        if (validationResult.validQuestions.length === 0) return;
        const importedCount = await questionBankService.commitBulkQuestionsAsync(validationResult.validQuestions);
        for (const q of validationResult.validQuestions) {
          if ((q.targetFormatIds && q.targetFormatIds.length > 0) || (q.targetExamIds && q.targetExamIds.length > 0)) {
            await questionRoutingService.syncQuestionToDestinations(q);
          }
        }
        onSuccess(importedCount);
        handleReset();
        onClose();
      }
    } catch (err: any) {
      console.error('Commit error:', err);
      setErrorMessage('ডাটাবেজে যুক্ত করতে সমস্যা হয়েছে: ' + (err?.message || 'সার্ভার ত্রুটি'));
    } finally {
      setCommitLoading(false);
    }
  };

  const handleReset = () => {
    setFileName('');
    setValidationResult(null);
    setFormatItemsQueue([]);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredRows =
    validationResult?.rows.filter((r) => {
      if (previewFilter === 'all') return true;
      return r.status === previewFilter;
    }) || [];

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={90}
      bottomSheetOnMobile
      backdropClassName="bg-slate-950/70 backdrop-blur-xs"
      containerClassName="p-0 sm:p-5"
    >
      <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] rounded-2xl sm:rounded-3xl w-full max-w-4xl max-h-full flex flex-col min-h-0 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#27354F] flex items-center justify-between bg-slate-50 dark:bg-[#0D1526] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-black shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span className="truncate">
                  {targetFormatTitleBn
                    ? `বাল্ক প্রশ্ন আপলোড (${targetFormatTitleBn})`
                    : 'বাল্ক প্রশ্ন আপলোড স্টুডিও'}
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 px-2 py-0.5 rounded-md font-extrabold uppercase shrink-0">
                  Excel · CSV · JSON · TXT
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                স্বয়ংক্রিয় ভ্যালিডেশন, ডুপ্লিকেট চেকার ও একসাথে শত শত প্রশ্ন যুক্ত করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="টেমপ্লেট ডাউনলোড"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">নমুনা টেমপ্লেট</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-5 text-slate-800 dark:text-slate-200 text-xs">
          {!validationResult && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-3xl p-8 sm:p-10 text-center cursor-pointer bg-slate-50/60 dark:bg-slate-800/30 transition-all hover:bg-emerald-50/20"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv, .json, .txt"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="w-14 h-14 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 shadow-inner">
                  <UploadCloud className="w-7 h-7" />
                </div>

                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-1">
                  ক্লিক করে Excel (.xlsx), CSV, JSON বা TXT ফাইল সিলেক্ট করুন
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {targetFormatId
                    ? 'ফাইলে Question, Option A-D এবং Correct Answer থাকলেই সরাসরি এই সেটে যুক্ত হবে।'
                    : 'ফাইলে Subject, Chapter, Subtopic, Question, Option A-D এবং Correct Answer কলাম বা JSON/TXT ব্লক রাখুন।'}
                </p>

                {isProcessing && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-emerald-600 font-bold">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>ফাইল প্রসেসিং ও ভ্যালিডেশন চলছে...</span>
                  </div>
                )}
              </div>

              {/* Guide Card */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <HelpCircle className="w-4 h-4 text-blue-500" />
                  <span>সাপোর্টেড ফাইল ফরম্যাটসমূহ:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li>
                    <strong>Excel / CSV:</strong> ডানপাশের &ldquo;নমুনা টেমপ্লেট&rdquo; ডাউনলোড করে পূরণ করুন।
                  </li>
                  <li>
                    <strong>JSON:</strong> <code className="text-indigo-500">{'[{ question, options: [A,B,C,D], correctAnswer, explanation }]'}</code> ফরম্যাট।
                  </li>
                  <li>
                    <strong>TXT ব্লক:</strong> খালি লাইন দিয়ে আলাদা করে <code className="text-indigo-500">প্রশ্ন: / ক) / খ) / গ) / ঘ) / উত্তর: / ব্যাখ্যা:</code> লিখুন।
                  </li>
                </ul>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-rose-600 hover:text-rose-800 cursor-pointer p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {validationResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span className="font-bold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-sm">
                    {fileName}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    ({validationResult.totalRows} টি প্রশ্ন)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPreviewFilter('all')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      previewFilter === 'all'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    সকল ({validationResult.totalRows})
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewFilter('valid')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      previewFilter === 'valid'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>সঠিক ({validationResult.validCount})</span>
                  </button>

                  {validationResult.invalidCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setPreviewFilter('invalid')}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        previewFilter === 'invalid'
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>ত্রুটিযুক্ত ({validationResult.invalidCount})</span>
                    </button>
                  )}

                  {validationResult.duplicateCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setPreviewFilter('duplicate')}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        previewFilter === 'duplicate'
                          ? 'bg-amber-600 text-white'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>ডুপ্লিকেট ({validationResult.duplicateCount})</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-80 overflow-y-auto">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-2.5 w-10 text-center">নং</th>
                      <th className="p-2.5 w-20">স্ট্যাটাস</th>
                      <th className="p-2.5">প্রশ্ন</th>
                      <th className="p-2.5 w-32">{targetFormatId ? 'বিষয় / ট্যাগ' : 'সিলেবাস ম্যাপিং'}</th>
                      <th className="p-2.5 w-36">ফলাফল</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredRows.map((r) => {
                      const qText =
                        r.raw['Question'] ||
                        r.raw['question'] ||
                        r.raw['Question Text'] ||
                        'প্রশ্ন উল্লেখ নেই';
                      const subName =
                        r.raw['Subtopic'] || r.raw['subtopic'] || r.raw['Subject'] || targetFormatDefaultTag || '-';

                      return (
                        <tr
                          key={r.rowIndex}
                          className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors ${
                            r.status === 'invalid'
                              ? 'bg-rose-50/30 dark:bg-rose-950/10'
                              : r.status === 'duplicate'
                              ? 'bg-amber-50/30 dark:bg-amber-950/10'
                              : ''
                          }`}
                        >
                          <td className="p-2.5 text-center font-bold text-slate-400 tabular-nums">
                            {r.rowIndex}
                          </td>
                          <td className="p-2.5">
                            {r.status === 'valid' && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1 w-fit text-[10px]">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>সঠিক</span>
                              </span>
                            )}
                            {r.status === 'invalid' && (
                              <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 font-bold flex items-center gap-1 w-fit text-[10px]">
                                <XCircle className="w-3 h-3" />
                                <span>ত্রুটি</span>
                              </span>
                            )}
                            {r.status === 'duplicate' && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1 w-fit text-[10px]">
                                <AlertTriangle className="w-3 h-3" />
                                <span>ডুপ্লিকেট</span>
                              </span>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-semibold text-slate-900 dark:text-white line-clamp-2">
                              {qText}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-500">
                            <span className="truncate block font-medium">{subName}</span>
                          </td>
                          <td className="p-2.5">
                            {r.errors.length > 0 ? (
                              <span className="text-rose-600 dark:text-rose-400 font-semibold line-clamp-2">
                                {r.errors.join('; ')}
                              </span>
                            ) : (
                              <span className="text-emerald-600 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> ভ্যালিড
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredRows.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          এই ফিল্টারে কোনো প্রশ্ন নেই
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-[#27354F] flex items-center justify-between bg-slate-50 dark:bg-[#0D1526] shrink-0">
          <div>
            {validationResult && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>অন্য ফাইল আপলোড করুন</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              বাতিল
            </button>

            {validationResult && (
              <button
                type="button"
                onClick={handleCommit}
                disabled={
                  commitLoading ||
                  (targetFormatId
                    ? formatItemsQueue.length === 0
                    : validationResult.validQuestions.length === 0)
                }
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {commitLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>যুক্ত হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {targetFormatId ? formatItemsQueue.length : validationResult.validQuestions.length} টি সঠিক প্রশ্ন যুক্ত করুন
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
