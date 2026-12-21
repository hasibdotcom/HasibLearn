import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Copy,
  ExternalLink,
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
import { UniversalModal } from '../common/UniversalModal';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { questionBankSearchService } from '../../services/questionBankSearchService';
import { questionBankService } from '../../services/questionBankService';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { readDraft } from '../../utils/draftStorage';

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
  const [reportOpen, setReportOpen] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportIssue, setReportIssue] = useState<ReportIssueType>('wrong_answer');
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
    setReportOpen(false);
    setShowReference(false);
  }, [isOpen, question?.id, initialSelectedOption, personalNote, noteKey, setNoteDraft]);

  if (!isOpen || !question) return null;

  const related = questionBankSearchService.getRelatedQuestions(question, allQuestions, 5);

  const handleCopy = async () => {
    const opts = question.optionsBn
      .map((o, i) => `${['ক', 'খ', 'গ', 'ঘ'][i] || i + 1}. ${o}`)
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
      onToast('শেয়ার লিংক/টেক্সট কপি হয়েছে');
    } catch {}
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await questionBankService.reportQuestionAsync({
        questionId: question.sourceId || question.id,
        questionText: question.questionBn,
        userId: user?.id || 'guest',
        userName: user?.name || 'শিক্ষার্থী',
        issueType: reportIssue,
        comment: reportComment,
      });
      setReportOpen(false);
      clearReportDraft('');
      onToast('রিপোর্ট জমা হয়েছে, ধন্যবাদ!');
    } catch (err: any) {
      onToast(err?.message || 'রিপোর্ট পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setReportSubmitting(false);
    }
  };

  const metaItems = Array.from(
    new Set(
      [
        question.questionTypeLabel,
        question.difficultyBn,
        question.classNameBn,
        question.courseNameBn,
        question.subjectNameBn,
        question.chapterNameBn,
        question.topicNameBn,
        question.examNameBn,
        question.boardNameBn,
        question.yearBn,
        question.referenceBn,
        question.bookNameBn,
      ]
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
    )
  );

  return (
    <>
      <UniversalModal
        isOpen={isOpen}
        onClose={onClose}
        title="প্রশ্নের বিস্তারিত ও সমাধান"
        subtitle={[question.subjectNameBn, question.examNameBn].filter(Boolean).join(' · ')}
        badge={question.questionTypeLabel}
        icon={<BookOpen className="w-5 h-5" />}
        maxWidth="2xl"
        themeColor="blue"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>কপি</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>শেয়ার</span>
              </button>
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>ভুল রিপোর্ট</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        }
      >
        {/* Top Action Bar with Collapsible Reference */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            {metaItems.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowReference((v) => !v)}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showReference
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>রেফারেন্স</span>
              </button>
            ) : <div />}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleBookmark(question)}
                className={`min-h-[34px] min-w-[34px] p-1.5 rounded-lg border cursor-pointer flex items-center justify-center ${
                  isBookmarked
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
                title="বুকমার্ক"
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(question)}
                className={`min-h-[34px] min-w-[34px] p-1.5 rounded-lg border cursor-pointer flex items-center justify-center ${
                  isFavorite
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
                title="পছন্দ"
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {showReference && metaItems.length > 0 && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed break-words">
              <strong className="text-slate-800 dark:text-slate-100 mr-1">রেফারেন্স:</strong>
              {metaItems.join(' · ')}
            </div>
          )}
        </div>

        {/* Question Stem */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-3">
          <div className="text-[15px] font-semibold text-slate-900 dark:text-white leading-[1.65] font-hind break-words whitespace-normal">
            {question.questionNumber ? (
              <span className="text-blue-600 dark:text-blue-400 mr-1.5 tabular-nums font-semibold">
                #{question.questionNumber}
              </span>
            ) : null}
            <MathMarkdownRenderer content={question.questionBn} inline />
          </div>
          {question.questionEn && question.questionEn !== question.questionBn && (
            <div className="text-xs text-slate-500 dark:text-slate-400 italic">
              {question.questionEn}
            </div>
          )}

          {question.imageUrl && (
            <div className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <img
                src={question.imageUrl}
                alt={question.imageCaptionBn || 'প্রশ্নের চিত্র'}
                onClick={() => setZoomOpen(true)}
                className="w-full max-h-64 object-contain cursor-zoom-in"
              />
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>জুম করুন</span>
              </button>
            </div>
          )}
        </div>

        {/* Options Interactive */}
        {question.optionsBn.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {question.optionsBn.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isCorrect = idx === question.correctIndex;
              let cls =
                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-400';
              if (selectedIdx !== undefined) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100 font-medium';
                } else if (isPicked) {
                  cls =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 font-medium';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    onSelectOption(question, idx);
                  }}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-[14px] leading-[1.55] font-hind flex items-start justify-between gap-2.5 cursor-pointer transition-colors ${cls}`}
                >
                  <span className="flex items-start gap-2 min-w-0 flex-1">
                    <strong className="shrink-0 font-semibold">{['ক', 'খ', 'গ', 'ঘ'][idx] || idx + 1}.</strong>
                    <span className="min-w-0 flex-1 break-words whitespace-normal">
                      <MathMarkdownRenderer content={opt} inline />
                    </span>
                  </span>
                  {selectedIdx !== undefined && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  {selectedIdx !== undefined && isPicked && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Correct Answer & Explanation */}
        {(question.correctAnswerTextBn ||
          question.explanationBn ||
          question.shortcutFormulaBn ||
          question.stepByStepSolutionBn) && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2.5 text-[14px] leading-[1.65] font-hind">
            {question.correctAnswerTextBn && (
              <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" />
                <span className="min-w-0 flex-1 break-words">
                  সঠিক উত্তর: <MathMarkdownRenderer content={question.correctAnswerTextBn} inline />
                </span>
              </div>
            )}
            {question.explanationBn && (
              <div className="text-slate-700 dark:text-slate-200 leading-[1.65]">
                <div className="font-semibold text-slate-900 dark:text-white mb-0.5 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>বিস্তারিত ব্যাখ্যা:</span>
                </div>
                <MathMarkdownRenderer content={question.explanationBn} />
              </div>
            )}
            {question.shortcutFormulaBn && (
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-[14px] font-medium flex items-start gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="min-w-0 flex-1 break-words">
                  শর্টকাট সূত্র: <MathMarkdownRenderer content={question.shortcutFormulaBn} inline />
                </span>
              </div>
            )}
            {question.stepByStepSolutionBn && (
              <div className="text-[14px] leading-[1.65] text-slate-700 dark:text-slate-300">
                <strong className="font-semibold">ধাপভিত্তিক সমাধান:</strong>
                <MathMarkdownRenderer content={question.stepByStepSolutionBn} />
              </div>
            )}
          </div>
        )}

        {/* Reference / Book / Page / PDF Info */}
        {(question.referenceBn ||
          question.bookNameBn ||
          question.authorBn ||
          question.publisherBn ||
          question.pageNumber ||
          question.pdfUrl) && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-1.5">
            <div className="font-bold text-slate-800 dark:text-slate-100">রেফারেন্স ও উৎস তথ্য</div>
            <div className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {[
                question.referenceBn && `উৎস: ${question.referenceBn}`,
                question.bookNameBn && `বই: ${question.bookNameBn}`,
                question.authorBn && `লেখক: ${question.authorBn}`,
                question.publisherBn && `প্রকাশনী: ${question.publisherBn}`,
                question.pageNumber && `পৃষ্ঠা: ${question.pageNumber}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
            {question.pdfUrl && (
              <a
                href={question.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{question.pdfTitleBn || 'সংযুক্ত PDF দেখুন'}</span>
              </a>
            )}
          </div>
        )}

        {/* Personal Note */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 space-y-2">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <StickyNote className="w-4 h-4 text-amber-500" />
            <span>ব্যক্তিগত নোট (এই প্রশ্নে সার্চযোগ্য)</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="মনে রাখার মতো কোনো টিপস বা নোট লিখুন..."
              className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => {
                onSaveNote(question, noteDraft);
                clearNoteDraft();
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>সেভ</span>
            </button>
          </div>
        </div>

        {/* Inline Report Form */}
        {reportOpen && (
          <form
            onSubmit={handleReportSubmit}
            className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 p-3.5 space-y-2.5"
          >
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
              প্রশ্নে কোনো ভুল থাকলে জানান
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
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
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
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
              placeholder="সঠিক উত্তর বা বিস্তারিত লিখুন..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={reportSubmitting}
                onClick={() => setReportOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 cursor-pointer disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={reportSubmitting}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {reportSubmitting ? 'পাঠানো হচ্ছে...' : 'রিপোর্ট পাঠান'}
              </button>
            </div>
          </form>
        )}

        {/* Related Questions */}
        {related.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              সম্পর্কিত / একই টপিকের প্রশ্ন ({related.length}টি)
            </div>
            <div className="space-y-1.5">
              {related.map((rq) => (
                <button
                  key={rq.id}
                  type="button"
                  onClick={() => onSelectQuestion(rq)}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 text-xs transition-colors cursor-pointer"
                >
                  <div className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2">
                    {rq.questionBn}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {[rq.subjectNameBn, rq.examNameBn].filter(Boolean).join(' · ')}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </UniversalModal>

      {/* Fullscreen Image Zoom Lightbox */}
      <AdaptiveModalPortal isOpen={zoomOpen && Boolean(question.imageUrl)} onClose={() => setZoomOpen(false)}>
        <div className="relative max-w-4xl w-full bg-slate-950 rounded-3xl border border-slate-800 p-3 flex flex-col items-center gap-3">
          <div className="w-full flex items-center justify-between text-white px-2">
            <span className="text-xs font-bold">ছবি জুম ভিউ</span>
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
