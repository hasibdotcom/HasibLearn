import React from 'react';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Play,
  ShieldCheck,
  FileSpreadsheet,
  LogIn,
  BadgeCheck,
} from 'lucide-react';
import { Exam } from '../../types';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { EditableElement } from '../cms/EditableElement';
import { useAdminEdit } from '../../context/AdminEditContext';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { universalFormatService } from '../../services/universalFormatService';
import { authService } from '../../services/authService';

interface PreExamInstructionsModalProps {
  exam: Exam;
  isOpen: boolean;
  onClose: () => void;
  onStartExam: () => void;
}

export const PreExamInstructionsModal: React.FC<PreExamInstructionsModalProps> = ({
  exam,
  isOpen,
  onClose,
  onStartExam,
}) => {
  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'subject_exam':
      case 'subject_test':
        return 'বিষয়ভিত্তিক পরীক্ষা';
      case 'topic_exam':
      case 'topic_test':
        return 'টপিকভিত্তিক পরীক্ষা';
      case 'subtopic_exam':
      case 'subtopic_test':
        return 'সাবটপিক কুইজ';
      case 'model_test':
        return 'মডেল টেস্ট';
      case 'full_mock_test':
        return 'পূর্ণাঙ্গ মক টেস্ট';
      case 'previous_year_exam':
      case 'previous_year':
        return 'বিগত বছরের প্রশ্ন';
      case 'job_exam':
      case 'job_prep':
        return 'চাকরি ও বিসিএস পরীক্ষা';
      case 'admission_exam':
      case 'admission_prep':
        return 'ভর্তি পরীক্ষা';
      case 'school_college_exam':
        return 'একাডেমিক পরীক্ষা';
      case 'custom_exam':
        return 'কাস্টম সেলফ-টেস্ট';
      default:
        return 'অনলাইন পরীক্ষা';
    }
  };

  const { isAdmin, isPreviewMode } = useAdminEdit();
  const currentUser = authService.getCurrentUserSync();
  const cleanRoll = (currentUser?.rollNumber || '').trim().toUpperCase();
  const hasValidRoll = Boolean(
    cleanRoll && /^HL-[A-Z0-9-]+$/i.test(cleanRoll) && cleanRoll !== 'HL-STUDENT'
  );
  const isVerifiedAdminUser = authService.isVerifiedAdmin(currentUser);
  const rollRequiredBlocked = !isPreviewMode && !isVerifiedAdminUser && (!currentUser || !hasValidRoll);

  const liveFormat = universalFormatService.getFormatById(exam.id) || universalFormatService.getFormatByKey(exam.id);
  const liveQuestions = liveFormat ? liveFormat.questions.filter((q) => !q.isDeleted) : [];
  const marksPerQ = exam.marksPerQuestion || 1;
  const totalQuestions = liveQuestions.length > 0 ? liveQuestions.length : (exam.totalQuestions || exam.questions?.length || 10);
  const totalMarks = exam.totalMarks || totalQuestions * marksPerQ;
  const negativeMark = exam.negativeMark !== undefined ? exam.negativeMark : (exam.negativeMarking ?? 0.25);
  const passMarks = exam.passMarks || exam.passingMarks || Math.ceil(totalMarks * 0.5);

  const handleGoToLogin = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('hasiblearn:navigate', { detail: { screen: 'login' } }));
  };

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={exam.titleBn}
      subtitle={exam.subjectNameBn ? `${exam.subjectNameBn} • নির্দেশিকা` : 'পরীক্ষার নির্দেশিকা'}
      badge={getCategoryLabel(exam.category)}
      themeColor="teal"
      maxWidth="md"
      icon={<FileSpreadsheet className="w-4 h-4 text-teal-700 dark:text-teal-300" />}
      footer={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="flex-1 font-bold text-xs py-2.5 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            পরে দিব
          </Button>

          {rollRequiredBlocked ? (
            <Button
              variant="primary"
              size="sm"
              icon={LogIn}
              onClick={handleGoToLogin}
              className="flex-[1.7] font-bold text-xs py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-sm cursor-pointer active:scale-[0.98] transition-all"
            >
              লগইন করে রোল নিশ্চিত করুন
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              icon={Play}
              onClick={onStartExam}
              className="flex-[1.7] font-bold text-xs py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white shadow-sm cursor-pointer active:scale-[0.98] transition-all"
            >
              পরীক্ষা শুরু করুন
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-2.5">
        {/* Mandatory Student Roll Verification Banner */}
        {rollRequiredBlocked ? (
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200/80 dark:border-rose-800/70 flex items-start gap-2.5 hl-result-rise">
            <div className="p-1.5 bg-rose-100 dark:bg-rose-900/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-600 dark:text-rose-300 shrink-0 mt-0.5">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
            <div className="text-[11px] space-y-0.5 min-w-0">
              <p className="font-bold text-rose-900 dark:text-rose-200">
                রোল নম্বর দিয়ে পরীক্ষা দেওয়া বাধ্যতামূলক
              </p>
              <p className="text-rose-700 dark:text-rose-300 leading-relaxed">
                পরীক্ষায় অংশগ্রহণের জন্য আপনার স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা আবশ্যক।
              </p>
            </div>
          </div>
        ) : (
          hasValidRoll && (
            <div
              className="flex items-center justify-between px-3 py-2 bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 hl-result-rise"
              style={{ '--hl-delay': '20ms' } as React.CSSProperties}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 min-w-0">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">পরীক্ষার্থীর রোল নম্বর:</span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700 text-[11px] font-black text-emerald-700 dark:text-emerald-300 font-english tracking-wide shrink-0">
                {cleanRoll}
              </span>
            </div>
          )
        )}

        {/* Admin Manage Banner */}
        {isAdmin && (
          <div className="flex items-center justify-between gap-2 p-2 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-900/60">
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 block leading-tight">
                অ্যাডমিন এডিটর মোড
              </span>
              <span className="text-[10px] text-blue-700 dark:text-blue-400 truncate block">
                প্রশ্ন, পূর্ণমান ও সময় সম্পাদনা করুন
              </span>
            </div>
            <FormatAdminManageButton formatId={exam.id || 'bcs_prev_46_general'} variant="inline" />
          </div>
        )}

        {/* Compact Exam Quick Meta Grid (4-in-a-row on mobile!) */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div
            className="px-1.5 py-2 bg-blue-50/90 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900/60 hl-result-pop"
            style={{ '--hl-delay': '40ms' } as React.CSSProperties}
          >
            <span className="text-sm font-black text-blue-700 dark:text-blue-400 font-english block leading-tight tabular-nums">
              {totalQuestions}
            </span>
            <span className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5">
              প্রশ্ন
            </span>
          </div>

          <div
            className="px-1.5 py-2 bg-indigo-50/90 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/60 hl-result-pop"
            style={{ '--hl-delay': '80ms' } as React.CSSProperties}
          >
            <span className="text-sm font-black text-indigo-700 dark:text-indigo-400 font-english block leading-tight tabular-nums">
              {exam.durationMinutes} মি.
            </span>
            <span className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5">
              সময়
            </span>
          </div>

          <div
            className="px-1.5 py-2 bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-900/60 hl-result-pop"
            style={{ '--hl-delay': '120ms' } as React.CSSProperties}
          >
            <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-english block leading-tight tabular-nums">
              {totalMarks}
            </span>
            <span className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5">
              পূর্ণমান
            </span>
          </div>

          <div
            className="px-1.5 py-2 bg-rose-50/90 dark:bg-rose-950/40 rounded-xl border border-rose-100 dark:border-rose-900/60 hl-result-pop"
            style={{ '--hl-delay': '160ms' } as React.CSSProperties}
          >
            <span className="text-sm font-black text-rose-600 dark:text-rose-400 font-english block leading-tight tabular-nums">
              {negativeMark > 0 ? `-${negativeMark}` : '0'}
            </span>
            <span className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-400 block mt-0.5">
              নেগেটিভ
            </span>
          </div>
        </div>

        {/* Compact Key Rule Highlight */}
        <div
          className="px-3 py-2 bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-200/80 dark:border-amber-800/60 flex items-center gap-2.5 hl-result-rise"
          style={{ '--hl-delay': '100ms' } as React.CSSProperties}
        >
          <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 border border-amber-300/80 dark:border-amber-700/60 rounded-lg text-amber-700 dark:text-amber-300 shrink-0">
            <AlertTriangle className="w-3.5 h-3.5" />
          </div>
          <p className="text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
            <strong className="font-bold">পাস মার্কস: {passMarks}</strong> • প্রতি সঠিক উত্তরে{' '}
            <strong className="text-emerald-700 dark:text-emerald-300">+{marksPerQ}</strong> এবং ভুলে{' '}
            <strong className="text-rose-700 dark:text-rose-300">-{negativeMark}</strong> কর্তন।
          </p>
        </div>

        {/* Compact Detailed Instructions List */}
        <EditableElement
          elementKey="exam_instructions_rules"
          titleBn="পরীক্ষার নির্দেশনাবলী ও নিয়মাবলী"
          type="text"
          initialData={{
            titleBn: 'পরীক্ষার গুরুত্বপূর্ণ নির্দেশনাবলী',
            subtitleBn: 'টাইমার, অটো-সেভ ও সাবমিশন সংক্রান্ত সাধারণ নিয়ম',
            icon: 'ShieldCheck',
          }}
        >
          <div
            className="space-y-1.5 hl-result-rise"
            style={{ '--hl-delay': '140ms' } as React.CSSProperties}
          >
            <h3 className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              গুরুত্বপূর্ণ নির্দেশনা
            </h3>

            <div className="bg-slate-50/90 dark:bg-slate-900/60 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1.5 text-slate-700 dark:text-slate-300 leading-snug">
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>শুরু করার সাথে সাথে টাইমার চালু হবে এবং উত্তর অটো-সেভ থাকবে।</span>
              </div>
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>যেকোনো প্রশ্ন রিভিউ করার জন্য Mark করে রাখতে পারবেন।</span>
              </div>
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>নির্ধারিত সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।</span>
              </div>
            </div>
          </div>
        </EditableElement>
      </div>
    </UniversalModal>
  );
};
