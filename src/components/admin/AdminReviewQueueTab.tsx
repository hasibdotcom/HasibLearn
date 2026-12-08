import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  Clock,
  Check,
  X,
  Eye,
  Edit2,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  User,
  BookOpen,
  Filter,
  MessageSquare,
} from 'lucide-react';
import { MCQQuestion, UserProfile } from '../../types';
import { questionBankService } from '../../services/questionBankService';
import { questionQualityService } from '../../services/questionQualityService';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';

interface AdminReviewQueueTabProps {
  user: UserProfile | null;
  onEditQuestion?: (q: MCQQuestion) => void;
}

export const AdminReviewQueueTab: React.FC<AdminReviewQueueTabProps> = ({
  user,
  onEditQuestion,
}) => {
  const [pendingQuestions, setPendingQuestions] = useState<MCQQuestion[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<MCQQuestion | null>(null);
  const [rejectFeedback, setRejectFeedback] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  const canReview = teamPermissionService.hasPermission(user, 'question_review');

  const refreshList = () => {
    const list = questionBankService.getPendingReviewQuestions();
    setPendingQuestions(list);
    if (list.length > 0 && !selectedQuestion) {
      setSelectedQuestion(list[0]);
    } else if (list.length === 0) {
      setSelectedQuestion(null);
    }
  };

  useEffect(() => {
    refreshList();
    const unsub = questionBankService.subscribe(refreshList);
    return () => unsub();
  }, []);

  const handleApprove = async (q: MCQQuestion) => {
    if (!user || saving) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');
    try {
      const updated = await questionBankService.updateQuestionAsync(q.id, {
        status: 'published',
        updatedAt: new Date().toISOString(),
      });
      if (!updated) {
        throw new Error('প্রশ্নটি অনুমোদন ও সংরক্ষণ করা যায়নি।');
      }

      adminService.logAction(
        user.id,
        user.name,
        'question_published',
        'question',
        q.id,
        `পেন্ডিং প্রশ্ন রিভিউ করে অনুমোদন ও প্রকাশ করা হয়েছে: "${q.questionBn}"`,
        q.questionBn
      );

      teamPermissionService.recordActivity(user, `Approved question: ${q.questionBn.slice(0, 30)}...`);
      setActionSuccess(`প্রশ্নটি সফলভাবে অনুমোদন ও লাইভ প্রকাশ করা হয়েছে।`);
      refreshList();
    } catch (err: any) {
      setActionError(err?.message || 'প্রশ্ন অনুমোদন সার্ভারে সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!selectedQuestion || !user || saving) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');
    try {
      const updated = await questionBankService.updateQuestionAsync(selectedQuestion.id, {
        status: 'rejected',
        updatedAt: new Date().toISOString(),
      });
      if (!updated) {
        throw new Error('প্রশ্ন প্রত্যাখ্যান সংরক্ষণ করা যায়নি।');
      }

      adminService.logAction(
        user.id,
        user.name,
        'settings_updated',
        'question',
        selectedQuestion.id,
        `প্রশ্ন প্রত্যাখ্যান করা হয়েছে। কারণ: ${rejectFeedback || 'তথ্য বা অপশনে অসঙ্গতি'}`,
        selectedQuestion.questionBn
      );

      teamPermissionService.recordActivity(
        user,
        `Rejected question: ${selectedQuestion.questionBn.slice(0, 30)}...`
      );

      setRejectModalOpen(false);
      setRejectFeedback('');
      setActionSuccess(`প্রশ্নটি প্রত্যাখ্যান করে ফিডব্যাক সংরক্ষণ করা হয়েছে।`);
      refreshList();
    } catch (err: any) {
      setActionError(err?.message || 'প্রশ্ন প্রত্যাখ্যান সার্ভারে সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  if (!canReview) {
    return (
      <div className="p-8 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl text-center space-y-3">
        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-amber-900 dark:text-amber-200">
          রিভিউ কিউ পারমিশন প্রয়োজন
        </h3>
        <p className="text-xs text-amber-700 dark:text-amber-300 max-w-md mx-auto">
          পেন্ডিং প্রশ্ন ও কন্টেন্ট অনুমোদন করার জন্য আপনার একাউন্টে "question_review" পারমিশন আবশ্যক।
        </p>
      </div>
    );
  }

  const qualityReport = selectedQuestion
    ? questionQualityService.evaluateQuestion(selectedQuestion, questionBankService.getAllQuestions())
    : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              REVIEW QUEUE
            </span>
            <span className="text-xs text-slate-500">
              মোট পেন্ডিং: {pendingQuestions.length}টি
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            কন্টেন্ট রিভিউ ও অনুমোদন কিউ
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            টিম মেম্বার বা শিক্ষকদের জমা দেওয়া ড্রাফট প্রশ্নগুলো যাচাই করে ১-ক্লিকে লাইভ অনুমোদন করুন।
          </p>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {pendingQuestions.length === 0 ? (
        <div className="p-8 sm:p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3 shadow-xs">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            সব প্রশ্ন অনুমোদিত ও হালনাগাদ!
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            বর্তমানে রিভিউ করার মতো কোনো পেন্ডিং প্রশ্ন নেই। নতুন প্রশ্ন জমা হলে এখানে প্রদর্শিত হবে।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Left Column: List */}
          <div className="lg:col-span-5 space-y-2.5 sm:space-y-3 max-h-[500px] lg:max-h-[700px] overflow-y-auto pr-1">
            {pendingQuestions.map((q) => {
              const isSelected = selectedQuestion?.id === q.id;
              const rep = questionQualityService.evaluateQuestion(q, questionBankService.getAllQuestions());
              return (
                <div
                  key={q.id}
                  onClick={() => setSelectedQuestion(q)}
                  className={`p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[9px] sm:text-[10px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                      পেন্ডিং রিভিউ
                    </span>
                    <span
                      className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        rep.score >= 80
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      কোয়ালিটি: {rep.score}%
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">
                    {q.questionBn}
                  </p>

                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 truncate mr-2">
                      <User className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{q.createdBy || 'টিম মেম্বার'}</span>
                    </span>
                    <span className="shrink-0">{q.difficulty}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Detailed Preview & Moderation Actions */}
          <div className="lg:col-span-7">
            {selectedQuestion && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6 sticky top-4">
                {/* Meta info header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      লেখক: {selectedQuestion.createdBy || 'টিম সদস্য'}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">
                      কঠিনতা: {selectedQuestion.difficulty}
                    </span>
                  </div>

                  {qualityReport && (
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          qualityReport.score >= 80
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        কোয়ালিটি: {qualityReport.score}/100
                      </span>
                    </div>
                  )}
                </div>

                {/* Question Full Text */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    প্রশ্নের বিবরণ:
                  </h4>
                  <div className="font-math text-xs sm:text-sm font-semibold text-slate-900 dark:text-white p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl leading-relaxed break-words">
                    <MathMarkdownRenderer content={selectedQuestion.questionBn} inline />
                  </div>
                </div>

                {/* 4 Options */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    বিকল্পসমূহ (৪টি অপশন):
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                    {selectedQuestion.options.map((opt, idx) => {
                      const isCorrect = selectedQuestion.correctOptionIndex === idx;
                      const labels = ['(ক)', '(খ)', '(গ)', '(ঘ)'];
                      return (
                        <div
                          key={idx}
                          className={`p-2.5 sm:p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 font-bold text-emerald-900 dark:text-emerald-100'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-400 font-mono shrink-0">{labels[idx]}</span>
                            <span className="font-math break-words">
                              <MathMarkdownRenderer content={opt} inline />
                            </span>
                          </span>
                          {isCorrect && (
                            <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold shrink-0">
                              সঠিক উত্তর
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explanation */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    ব্যাখ্যা ও বিশ্লেষণ:
                  </h4>
                  <div className="font-math text-xs text-slate-700 dark:text-slate-300 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl leading-relaxed break-words">
                    {selectedQuestion.explanationBn ? (
                      <MathMarkdownRenderer content={selectedQuestion.explanationBn} />
                    ) : (
                      'কোনো ব্যাখ্যা দেওয়া হয়নি।'
                    )}
                  </div>
                </div>

                {/* Quality issues list if any */}
                {qualityReport && qualityReport.issues.length > 0 && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl space-y-1.5">
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>স্বয়ংক্রিয় গুণমান পর্যবেক্ষণ নোট ({qualityReport.issues.length}টি):</span>
                    </div>
                    <ul className="text-[11px] text-amber-800 dark:text-amber-300 list-disc list-inside space-y-0.5">
                      {qualityReport.issues.map((iss, i) => (
                        <li key={i}>{iss.messageBn}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Moderation Controls */}
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-2 sm:gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {onEditQuestion && (
                    <button
                      onClick={() => onEditQuestion(selectedQuestion)}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>সম্পাদনা করুন</span>
                    </button>
                  )}

                  <button
                    disabled={saving}
                    onClick={() => setRejectModalOpen(true)}
                    className="px-4 py-2 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-semibold hover:bg-rose-100 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>প্রত্যাখ্যান করুন</span>
                  </button>

                  <button
                    disabled={saving}
                    onClick={() => handleApprove(selectedQuestion)}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'অনুমোদন ও প্রকাশ'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(rejectModalOpen && selectedQuestion)}
        onClose={() => setRejectModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        {selectedQuestion && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-md p-4 sm:p-6 shadow-2xl space-y-3 sm:space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              প্রশ্ন প্রত্যাখ্যানের কারণ / ফিডব্যাক
            </h3>
            <p className="text-xs text-slate-500">
              লেখকের সংশোধনের সুবিধার্থে কী কারণে প্রশ্নটি প্রত্যাখ্যান করা হচ্ছে তা উল্লেখ করুন।
            </p>
            <textarea
              rows={3}
              value={rejectFeedback}
              onChange={(e) => setRejectFeedback(e.target.value)}
              placeholder="যেমন: অপশন (খ) এর সমীকরণটি ভুল ছিল অথবা ব্যাখ্যা অসম্পূর্ণ..."
              className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={saving}
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                disabled={saving}
                onClick={handleReject}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'প্রত্যাখ্যান নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
