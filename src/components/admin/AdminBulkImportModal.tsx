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
  Layers,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { questionBankService, BulkValidationResult } from '../../services/questionBankService';
import { hierarchyService } from '../../services/hierarchyService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (importedCount: number) => void;
}

export const AdminBulkImportModal: React.FC<AdminBulkImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<BulkValidationResult | null>(null);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'invalid' | 'duplicate'>('all');
  const [commitLoading, setCommitLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Download official sample Excel template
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
      },
      {
        'Exam Type': 'Bank',
        'BCS Year': '২০২৩',
        'Question Type': 'previous',
        'Category': 'Bank Recruitment',
        'Subject': 'ইংরেজি ব্যাকরণ ও সাহিত্য',
        'Chapter': 'Vocabulary, Idioms & Phrases',
        'Subtopic': 'Synonyms & Antonyms Masterclass',
        'Question': 'What is the antonym of the word "EPHEMERAL"?',
        'Option A': 'Transient',
        'Option B': 'Eternal',
        'Option C': 'Fleeting',
        'Option D': 'Momentary',
        'Correct Answer': 'B',
        'Explanation': 'Ephemeral means lasting for a short time; antonym is Eternal.',
        'Difficulty': 'মাঝারি',
        'Question Number': 2,
        'Source': 'বাংলাদেশ ব্যাংক সহকারী পরিচালক (AD) পরীক্ষা ২০২৩',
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
        'Explanation': 'ব্যবহার হ্রাস = (২৫ / ১২৫) * ১০০ = ২০%',
        'Difficulty': 'সহজ',
        'Question Number': 3,
        'Source': 'Hasib Learn মডেল প্র্যাকটিস প্রশ্ন ২০২৪',
      },
      {
        'Exam Type': 'BCS',
        'BCS Year': '৪৫তম BCS',
        'Question Type': 'previous',
        'Category': 'BCS Preliminary',
        'Subject': 'বাংলাদেশ বিষয়াবলি',
        'Chapter': 'মুক্তিযুদ্ধ ও স্বাধীনতা সংগ্রাম',
        'Subtopic': 'মুক্তিযুদ্ধের প্রধান ঘটনাবলি ও সেক্টরসমূহ',
        'Question': '১৯৭১ সালে সমগ্র বাংলাদেশকে কয়টি সেক্টরে বিভক্ত করা হয়েছিল?',
        'Option A': '৯টি',
        'Option B': '১০টি',
        'Option C': '১১টি',
        'Option D': '৬৪টি',
        'Correct Answer': 'C',
        'Explanation': 'মুক্তিযুদ্ধে বাংলাদেশকে ১১টি সেক্টর ও ৬৪টি সাবসেক্টরে ভাগ করা হয়েছিল।',
        'Difficulty': 'সহজ',
        'Question Number': 4,
        'Source': '৪৫তম বিসিএস প্রিলিমিনারি পরীক্ষা (২০২৩)',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions_Template');
    XLSX.writeFile(wb, 'HasibLearn_Questions_Bulk_Template.xlsx');
  };

  // Parse uploaded Excel or CSV file
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Security & DoS check: Validate file extension and size (max 10MB)
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = validExtensions.some(ext => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setErrorMessage('শুধুমাত্র .xlsx, .xls অথবা .csv ফাইল আপলোড করা যাবে।');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('ফাইলের আকার সর্বোচ্চ ১০ মেগাবাইট (10MB) হতে পারে।');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFileName(file.name);
    setIsProcessing(true);
    setErrorMessage('');
    setValidationResult(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('এক্সেল ফাইলে কোনো শিট পাওয়া যায়নি।');
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (jsonRows.length === 0) {
        throw new Error('ফাইলে কোনো ডাটা পাওয়া যায়নি। অনুগ্রহ করে নমুনা টেমপ্লেট অনুযায়ী ফাইল আপলোড করুন।');
      }

      // Perform validation against curriculum hierarchy, 4 options, answer, and duplicate checks
      const result = questionBankService.validateBulkQuestions(jsonRows);
      setValidationResult(result);
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorMessage(err.message || 'ফাইলটি প্রসেস করতে সমস্যা হয়েছে। দয়া করে ফরম্যাট চেক করুন।');
    } finally {
      setIsProcessing(false);
    }
  };

  // Commit valid questions to Question Bank
  const handleCommit = async () => {
    if (!validationResult || validationResult.validQuestions.length === 0) return;

    setCommitLoading(true);
    try {
      const importedCount = await questionBankService.commitBulkQuestionsAsync(validationResult.validQuestions);
      onSuccess(importedCount);
      handleReset();
      onClose();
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
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredRows = validationResult?.rows.filter((r) => {
    if (previewFilter === 'all') return true;
    return r.status === previewFilter;
  }) || [];

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={80}
      bottomSheetOnMobile
      backdropClassName="bg-slate-950/70 backdrop-blur-xs"
      containerClassName="p-0 sm:p-5"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-4xl max-h-full flex flex-col min-h-0 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-black">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>এক্সেলে বাল্ক প্রশ্ন আপলোড</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 px-2 py-0.5 rounded-full font-extrabold uppercase">
                  Excel / CSV
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                স্বয়ংক্রিয় ভ্যালিডেশন, ডুপ্লিকেট চেকার ও সিলেবাস ম্যাপিং
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="টেমপ্লেট ডাউনলোড"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">নমুনা টেমপ্লেট</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-5 text-slate-800 dark:text-slate-200 text-xs">
          {/* File Upload Zone */}
          {!validationResult && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-3xl p-8 sm:p-12 text-center cursor-pointer bg-slate-50/60 dark:bg-slate-800/30 transition-all hover:bg-emerald-50/20"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="w-14 h-14 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 shadow-inner">
                  <UploadCloud className="w-7 h-7" />
                </div>

                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-1">
                  এখানে ক্লিক করে Excel (.xlsx, .xls) বা CSV ফাইল সিলেক্ট করুন
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  ফাইলে অবশ্যই Subject, Chapter, Subtopic, Question, Option A-D এবং Correct Answer কলামগুলো থাকতে হবে।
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
                  <span>বাল্ক আপলোড সহায়িকা ও নিয়মাবলি:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li>
                    <strong>সিলেবাস ম্যাপিং:</strong> Subject, Chapter এবং Subtopic এর নাম Hasib Learn কারিকুলামের সাথে মিলিয়ে লিখুন।
                  </li>
                  <li>
                    <strong>৪টি অপশন:</strong> প্রতিটি প্রশ্নের ৪টি অপশন (Option A, Option B, Option C, Option D) থাকা আবশ্যক।
                  </li>
                  <li>
                    <strong>সঠিক উত্তর:</strong> Correct Answer কলামে A, B, C, D অথবা ক, খ, গ, ঘ অথবা হুবহু অপশনের টেক্সট গ্রহণযোগ্য।
                  </li>
                  <li>
                    <strong>ডুপ্লিকেট প্রতিরোধ:</strong> একই বিষয়ের সাবটপিকে পূর্বের প্রশ্ন থাকলে তা স্বয়ংক্রিয়ভাবে চিহ্নিত করা হবে।
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage('')}
                className="text-rose-600 hover:text-rose-800 cursor-pointer p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Validation Report & Preview */}
          {validationResult && (
            <div className="space-y-4">
              {/* Summary Stats Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span className="font-bold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-sm">
                    {fileName}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    ({validationResult.totalRows} টি সারি)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setPreviewFilter('all')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      previewFilter === 'all'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    সকল ({validationResult.totalRows})
                  </button>

                  <button
                    onClick={() => setPreviewFilter('valid')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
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
                      onClick={() => setPreviewFilter('invalid')}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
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
                      onClick={() => setPreviewFilter('duplicate')}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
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

              {/* Rows Preview Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-80 overflow-y-auto">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-2.5 w-10 text-center">নং</th>
                      <th className="p-2.5 w-20">স্ট্যাটাস</th>
                      <th className="p-2.5 w-24">টাইপ</th>
                      <th className="p-2.5">প্রশ্ন</th>
                      <th className="p-2.5 w-32">সিলেবাস ম্যাপিং</th>
                      <th className="p-2.5 w-36">ত্রুটির কারণ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredRows.map((r) => {
                      const qText =
                        r.raw['Question'] ||
                        r.raw['question'] ||
                        r.raw['Question Text'] ||
                        'প্রশ্ন উল্লেখ নেই';
                      const subName = r.raw['Subtopic'] || r.raw['subtopic'] || '-';
                      const qTypeRaw = (r.raw['Question Type'] || r.raw['questionType'] || r.raw['Type'] || '').toString().toLowerCase();
                      const isPractice = qTypeRaw.includes('practice') || qTypeRaw.includes('মডেল') || qTypeRaw.includes('অনুশীলন');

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
                          <td className="p-2.5 text-center font-bold text-slate-400">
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
                            {isPractice ? (
                              <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-medium text-[10px] whitespace-nowrap">
                                মডেল টেস্ট
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-medium text-[10px] whitespace-nowrap">
                                বিগত পরীক্ষা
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
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80 shrink-0">
          <div>
            {validationResult && (
              <button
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
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              বাতিল
            </button>

            {validationResult && (
              <button
                onClick={handleCommit}
                disabled={commitLoading || validationResult.validQuestions.length === 0}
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
                      {validationResult.validQuestions.length} টি সঠিক প্রশ্ন যুক্ত করুন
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
