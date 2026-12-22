import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Heart,
  HelpCircle,
  Save,
  Share2,
  Sparkles,
  StickyNote,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ReportIssueType, UnifiedQuestionRecord, UserProfile } from '../../types';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { questionBankSearchService } from '../../services/questionBankSearchService';
import { questionBankService } from '../../services/questionBankService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { readDraft } from '../../utils/draftStorage';
import { extractExamReferenceNames } from '../../utils/questionDedup';

interface QuestionDetailModalProps {
  isOpen: boolean;
  question: UnifiedQuestionRecord | null;
  allQuestions: UnifiedQuestionRecord[];
  user: UserProfile | null;
  isBookmarked: boolean;
  isFavorite: boolean;
  personalNote: string;
  initialSelectedOption?: number;
  onClose: () => void;
  onSelectQuestion: (q: UnifiedQuestionRecord) => void;
  onToggleBookmark: (q: UnifiedQuestionRecord) => void;
  onToggleFavorite: (q: UnifiedQuestionRecord) => void;
  onSelectOption: (q: UnifiedQuestionRecord, optionIdx: number) => void;
  onSaveNote: (q: UnifiedQuestionRecord, note: string) => void;
  onToast: (msg: string) => void;
}

const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ'];

export const QuestionDetailModal: React.FC<QuestionDetailModalProps> = ({
  isOpen,
  question,
  allQuestions,
  user,
  isBookmarked,
  isFavorite,
  personalNote,
  initialSelectedOption,
  onClose,
  onSelectQuestion,
  onToggleBookmark,
  onToggleFavorite,
  onSelectOption,
  onSaveNote,
  onToast,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | undefined>(initialSelectedOption);
  const qDraftId = question?.id || '';
  const noteKey = qDraftId ? `note_q_${qDraftId}` : '';
  const reportKey = qDraftId ? `report_q_${qDraftId}` : '';
  const [noteDraft, setNoteDraft, clearNoteDraft] = usePersistentDraft<string>(
    noteKey,
    personalNote || '',
    { enabled: Boolean(noteKey) }
  );
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [showAnswer, setShowAnswer] = useState(true);
  const [showNote, setShowNote] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportIssue, setReportIssue] = useState<ReportIssueType>('confusion');
  const [reportComment, setReportComment, clearReportDraft] = usePersistentDraft<string>(
    reportKey,
    '',
    { enabled: Boolean(reportKey) }
  );

  useEffect(() => {
    if (!isOpen || !question) return;
    setSelectedIdx(initialSelectedOption);
    if (!noteKey || !readDraft(noteKey).found) {
      setNoteDraft(personalNote || '');
    }
    setZoomOpen(false);
    setZoomScale(1);
    setShowAnswer(true);
    setShowNote(false);
    setReportOpen(false);
    setShowReference(false);
    setReportIssue('confusion');
  }, [isOpen, question?.id, initialSelectedOption, personalNote, noteKey, setNoteDraft]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !zoomOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, zoomOpen, onClose]);

  if (!isOpen || !question || typeof document === 'undefined') return null;

  const related = questionBankSearchService.getRelatedQuestions(question, allQuestions, 4);
  const metaItems = extractExamReferenceNames({
    examNameBn: question.examNameBn,
    examNamesBn: question.examNamesBn,
    formatId: question.formatId,
    formatTitleBn: question.formatTitleBn,
    tags: question.tags,
    subjectNameBn: question.subjectNameBn,
  });

  const handleCopy = async () => {
    const opts = question.optionsBn
      .map((o, i) => `${OPTION_LABELS_BN[i] || i + 1}. ${o}`)
      .join('\n');
    const text = [
      question.questionBn,
      opts,
      question.correctAnswerTextBn ? `সঠিক উত্তর: ${question.correctAnswerTextBn}` : '',
      question.explanationBn ? `ব্যাখ্যা: ${question.explanationBn}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      onToast('প্রশ্ন ও উত্তর কপি হয়েছে');
    } catch {
      onToast('কপি করা সম্ভব হয়নি');
    }
  };

  const handleShare = async () => {
    const shareText = `${question.questionBn}\n${
      question.correctAnswerTextBn ? `উত্তর: ${question.correctAnswerTextBn}` : ''
    }`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: question.subjectNameBn || 'Hasib Learn প্রশ্নব্যাংক',
          text: shareText,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareText);
      onToast('শেয়ার টেক্সট কপি হয়েছে');
    } catch {}
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting || !reportComment.trim()) {
      onToast('অনুগ্রহ করে আপনার কনফিউশন বা মতামত লিখুন।');
      return;
    }
    setReportSubmitting(true);
    try {
      await questionBankService.reportQuestionAsync({
        questionId: question.sourceId || question.id,
        questionText: question.questionBn,
        userId: user?.id || 'guest',
        userName: user?.name || 'শিক্ষার্থী',
        issueType: reportIssue,
        comment: reportComment.trim(),
      });
      setReportOpen(false);
      clearReportDraft('');
      onToast('আপনার কনফিউশন নোট জমা হয়েছে। যাচাই করে সিদ্ধান্ত নেওয়া হবে।');
    } catch (err: any) {
      onToast(err?.message || 'রিপোর্ট পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setReportSubmitting(false);
    }
  };

  const hasSolutionBlock = Boolean(
    question.correctAnswerTextBn ||
      question.explanationBn ||
      question.shortcutFormulaBn ||
      question.stepByStepSolutionBn
  );

  const hasRef = metaItems.length > 0 || Boolean(question.pdfUrl);

  const fullScreenContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="প্রশ্নের বিস্তারিত"
      className="fixed inset-0 z-[115] w-screen h-[100dvh] flex flex-col bg-[#F6F5F0] dark:bg-[#0D1021] text-slate-900 dark:text-slate-100 font-hind overflow-hidden"
    >
      {/* Top Hairline Accent — Distinct Indigo / Plum / Gold Palette */}
      <div className="h-[3px] w-full bg-gradient-to-r from-indigo-900 via-violet-600 to-amber-500 shrink-0" />

      {/* Sticky Full-Screen Header Bar */}
      <header className="shrink-0 bg-white/95 dark:bg-[#141830]/95 backdrop-blur-sm border-b border-indigo-100 dark:border-indigo-900/60 px-2.5 py-2 flex items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="ফিরে যান"
            className="w-8 h-8 rounded-full bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900 text-indigo-800 dark:text-indigo-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold text-indigo-950 dark:text-indigo-50 truncate leading-tight">
              প্রশ্নের বিস্তারিত
            </h2>
            <p className="text-[10.5px] text-slate-500 dark:text-indigo-300/80 truncate leading-tight">
              {[question.subjectNameBn, question.examNameBn || question.formatTitleBn]
                .filter(Boolean)
                .join(' · ') || 'MCQ সমাধান ভিউ'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleBookmark(question)}
            title="বুকমার্ক"
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-300'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(question)}
            title="পছন্দ"
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-rose-100 border-rose-300 text-rose-600 dark:bg-rose-900/40 dark:border-rose-700 dark:text-rose-300'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-rose-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </header>

      {/* Full-Screen Scrollable Editorial Body */}
      <main className="flex-1 min-h-0 overflow-y-auto px-2.5 sm:px-4 py-2.5">
        <div className="w-full max-w-2xl mx-auto space-y-2.5 pb-3">
          {/* Compact Distinct Question Sheet Card */}
          <section className="rounded-xl bg-white dark:bg-[#161B33] border border-indigo-100/90 dark:border-indigo-900/60 border-l-[3px] border-l-indigo-600 dark:border-l-violet-500 p-3 shadow-xs space-y-2.5">
            {/* Compact Meta Row */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-indigo-100 dark:border-indigo-900/50">
              <div className="flex items-center gap-1.5 min-w-0">
                {question.questionNumber ? (
                  <span className="px-2 py-0.5 rounded bg-indigo-900 dark:bg-violet-600 text-white text-[10.5px] font-bold tabular-nums shrink-0">
                    প্রশ্ন {toBengaliDigits(question.questionNumber)}
                  </span>
                ) : null}
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  {question.questionTypeLabel || 'MCQ'}
                </span>
              </div>
              {question.difficultyBn && (
                <span className="text-[10px] font-semibold text-indigo-700/80 dark:text-violet-300/80">
                  {question.difficultyBn}
                </span>
              )}
            </div>

            {/* Question Text (smaller, crisp, readable) */}
            <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-50 leading-[1.58] break-words whitespace-normal">
              <MathMarkdownRenderer content={question.questionBn} inline />
            </div>

            {question.questionEn && question.questionEn !== question.questionBn && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 italic leading-snug">
                {question.questionEn}
              </div>
            )}

            {question.imageUrl && (
              <div className="relative rounded-lg overflow-hidden border border-indigo-100 dark:border-indigo-900/60 bg-[#FAF9F6] dark:bg-slate-950">
                <img
                  src={question.imageUrl}
                  alt={question.imageCaptionBn || 'প্রশ্নের চিত্র'}
                  onClick={() => setZoomOpen(true)}
                  className="w-full max-h-48 object-contain cursor-zoom-in p-1.5"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-indigo-950/85 text-white text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ZoomIn className="w-3 h-3" />
                  <span>বড় করে দেখুন</span>
                </button>
              </div>
            )}

            {/* Compact Stacked Options */}
            {question.optionsBn.length > 0 && (
              <div className="space-y-1.5 pt-0.5">
                {question.optionsBn.map((opt, idx) => {
                  const isPicked = selectedIdx === idx;
                  const isCorrect = idx === question.correctIndex;
                  const revealCorrect = showAnswer || selectedIdx !== undefined;
                  let rowCls =
                    'border-slate-200/90 dark:border-slate-700/80 bg-[#FBFAF7] dark:bg-[#1B213D] text-slate-800 dark:text-slate-100 hover:border-indigo-400';
                  let keyCls =
                    'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-800/70';

                  if (revealCorrect && isCorrect) {
                    rowCls =
                      'border-indigo-600 dark:border-violet-400 bg-indigo-50/90 dark:bg-violet-950/45 text-indigo-950 dark:text-violet-100 font-semibold';
                    keyCls = 'bg-indigo-700 dark:bg-violet-500 text-white border border-transparent';
                  } else if (selectedIdx !== undefined && isPicked && !isCorrect) {
                    rowCls =
                      'border-rose-500 bg-rose-50/90 dark:bg-rose-950/45 text-rose-900 dark:text-rose-100 font-semibold';
                    keyCls = 'bg-rose-600 text-white border border-transparent';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedIdx(idx);
                        onSelectOption(question, idx);
                      }}
                      className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border text-left text-[12px] leading-[1.45] flex items-start justify-between gap-2 cursor-pointer transition-colors ${rowCls}`}
                    >
                      <span className="flex items-start gap-2 min-w-0 flex-1">
                        <span
                          className={`shrink-0 w-5 h-5 rounded text-[10.5px] font-bold flex items-center justify-center mt-0.5 ${keyCls}`}
                        >
                          {OPTION_LABELS_BN[idx] || idx + 1}
                        </span>
                        <span className="min-w-0 flex-1 break-words whitespace-normal">
                          <MathMarkdownRenderer content={opt} inline />
                        </span>
                      </span>
                      {revealCorrect && isCorrect && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-700 dark:text-violet-300 shrink-0 mt-1" />
                      )}
                      {selectedIdx !== undefined && isPicked && !isCorrect && (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Compact Answer Strip (Distinct Warm Sand/Amber + Indigo Accent) */}
          {showAnswer && hasSolutionBlock && (
            <section className="rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/25 px-3 py-2 space-y-1.5 text-[12px] leading-[1.5]">
              {question.correctAnswerTextBn && (
                <div className="font-bold text-indigo-950 dark:text-amber-100 flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1 break-words">
                    সঠিক উত্তর:{' '}
                    <span className="text-indigo-800 dark:text-amber-300">
                      <MathMarkdownRenderer content={question.correctAnswerTextBn} inline />
                    </span>
                  </span>
                </div>
              )}
              {question.explanationBn && (
                <div className="text-slate-700 dark:text-slate-200 pt-1 border-t border-amber-200/80 dark:border-amber-800/40">
                  <div className="font-semibold text-indigo-950 dark:text-white text-[11px] flex items-center gap-1 mb-0.5">
                    <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>ব্যাখ্যা</span>
                  </div>
                  <MathMarkdownRenderer content={question.explanationBn} />
                </div>
              )}
              {question.shortcutFormulaBn && (
                <div className="text-violet-800 dark:text-violet-300 text-[11.5px] font-medium flex items-start gap-1 pt-1 border-t border-amber-200/80 dark:border-amber-800/40">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1 break-words">
                    শর্টকাট: <MathMarkdownRenderer content={question.shortcutFormulaBn} inline />
                  </span>
                </div>
              )}
              {question.stepByStepSolutionBn && (
                <div className="text-[11.5px] text-slate-700 dark:text-slate-300 pt-1 border-t border-amber-200/80 dark:border-amber-800/40">
                  <strong className="font-semibold">ধাপ:</strong>
                  <MathMarkdownRenderer content={question.stepByStepSolutionBn} />
                </div>
              )}
            </section>
          )}

          {/* Collapsible Reference Drawer */}
          {showReference && hasRef && (
            <section className="rounded-xl bg-white dark:bg-[#161B33] border border-indigo-100 dark:border-indigo-900/60 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed space-y-1">
              {metaItems.length > 0 && (
                <div className="break-words">
                  <strong className="text-indigo-900 dark:text-violet-300 mr-1">রেফারেন্স:</strong>
                  {metaItems.join(' · ')}
                </div>
              )}
              {question.pdfUrl && (
                <a
                  href={question.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-700 dark:text-violet-300 font-bold hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{question.pdfTitleBn || 'সংযুক্ত PDF দেখুন'}</span>
                </a>
              )}
            </section>
          )}

          {/* Collapsible Personal Note Drawer */}
          {showNote && (
            <section className="rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-white dark:bg-[#161B33] p-2.5 space-y-1.5">
              <label className="text-[11px] font-bold text-indigo-950 dark:text-indigo-100 flex items-center gap-1">
                <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                <span>ব্যক্তিগত নোট</span>
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="মনে রাখার টিপস লিখুন..."
                  className="flex-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-900 text-[11.5px] outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSaveNote(question, noteDraft);
                    clearNoteDraft();
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-indigo-900 dark:bg-violet-600 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  <span>সেভ</span>
                </button>
              </div>
            </section>
          )}

          {/* Collapsible Student Confusion / Correction Form */}
          {reportOpen && (
            <form
              onSubmit={handleReportSubmit}
              className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/25 p-2.5 space-y-2"
            >
              <div className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                কনফিউশন বা ভুলের তথ্য জানান (যাচাই করে সংশোধন করা হবে)
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['confusion', 'কনফিউশন / সন্দেহ'],
                    ['wrong_answer', 'ভুল উত্তর'],
                    ['wrong_explanation', 'ভুল ব্যাখ্যা'],
                    ['typo', 'বানান ভুল'],
                    ['duplicate', 'ডুপ্লিকেট'],
                  ] as [ReportIssueType, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReportIssue(k)}
                    className={`px-2 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                      reportIssue === k
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reportComment}
                onChange={(e) => setReportComment(e.target.value)}
                placeholder="কেন ভুল মনে হচ্ছে বা আপনার কনফিউশনটি লিখুন..."
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-[11.5px] outline-none focus:border-rose-500"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  disabled={reportSubmitting}
                  onClick={() => setReportOpen(false)}
                  className="px-2.5 py-1 rounded text-[10.5px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {reportSubmitting ? 'পাঠানো হচ্ছে...' : 'জমা দিন'}
                </button>
              </div>
            </form>
          )}

          {/* Compact Related Questions List */}
          {related.length > 0 && (
            <section className="space-y-1.5 pt-1">
              <h3 className="text-[10.5px] font-extrabold text-indigo-900/70 dark:text-indigo-300/80 px-0.5">
                সম্পর্কিত প্রশ্ন ({toBengaliDigits(related.length)}টি)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {related.map((rq) => (
                  <button
                    key={rq.id}
                    type="button"
                    onClick={() => onSelectQuestion(rq)}
                    className="w-full text-left px-2.5 py-2 rounded-lg border border-indigo-100/90 dark:border-indigo-900/60 bg-white dark:bg-[#161B33] hover:border-indigo-400 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 line-clamp-2 cursor-pointer transition-colors"
                  >
                    {rq.questionBn}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Sticky Full-Width Compact Action Bar (All buttons visible side-by-side) */}
      <footer className="shrink-0 bg-white/95 dark:bg-[#141830]/95 backdrop-blur-sm border-t border-indigo-100 dark:border-indigo-900/60 px-2 py-1.5">
        <div className={`max-w-2xl mx-auto grid ${hasRef ? 'grid-cols-6' : 'grid-cols-5'} gap-1`}>
          <button
            type="button"
            onClick={() => setShowAnswer((v) => !v)}
            className={`min-h-[34px] px-0.5 py-1 rounded-lg border text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              showAnswer
                ? 'bg-indigo-800 border-indigo-800 text-white dark:bg-violet-600 dark:border-violet-600'
                : 'bg-[#FAF9F6] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {showAnswer ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{showAnswer ? 'লুকান' : 'উত্তর'}</span>
          </button>

          <button
            type="button"
            onClick={() => setReportOpen((v) => !v)}
            className={`min-h-[34px] px-0.5 py-1 rounded-lg border text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              reportOpen
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-[#FAF9F6] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400'
            }`}
          >
            <Flag className="w-3 h-3" />
            <span>কনফিউশন</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[34px] px-0.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer hover:border-indigo-400"
          >
            <Copy className="w-3 h-3" />
            <span>কপি</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[34px] px-0.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer hover:border-indigo-400"
          >
            <Share2 className="w-3 h-3" />
            <span>শেয়ার</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNote((v) => !v)}
            className={`min-h-[34px] px-0.5 py-1 rounded-lg border text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              showNote
                ? 'bg-amber-500 border-amber-500 text-slate-950'
                : 'bg-[#FAF9F6] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <StickyNote className="w-3 h-3" />
            <span>নোট</span>
          </button>

          {hasRef && (
            <button
              type="button"
              onClick={() => setShowReference((v) => !v)}
              className={`min-h-[34px] px-0.5 py-1 rounded-lg border text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                showReference
                  ? 'bg-slate-900 border-slate-900 text-white dark:bg-indigo-700'
                  : 'bg-[#FAF9F6] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <BookMarked className="w-3 h-3" />
              <span>রেফারেন্স</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );

  return (
    <>
      {createPortal(fullScreenContent, document.body)}

      {/* Fullscreen Image Zoom Lightbox */}
      <AdaptiveModalPortal
        isOpen={zoomOpen && Boolean(question.imageUrl)}
        onClose={() => setZoomOpen(false)}
        baseZIndex={140}
      >
        <div className="relative max-w-4xl w-full bg-slate-950 rounded-2xl border border-slate-800 p-3 flex flex-col items-center gap-3">
          <div className="w-full flex items-center justify-between text-white px-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              ছবি জুম ভিউ
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.max(0.75, s - 0.25))}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.min(2.5, s + 0.25))}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-2 rounded-xl bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="w-full max-h-[75vh] overflow-auto flex items-center justify-center p-2">
            <img
              src={question.imageUrl}
              alt={question.imageCaptionBn || 'জুম ছবি'}
              style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center' }}
              className="max-w-full max-h-[70vh] object-contain transition-transform duration-150"
            />
          </div>
        </div>
      </AdaptiveModalPortal>
    </>
  );
};
