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
      themeColor="blue"
      maxWidth="lg"
      icon={<FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
      footer={
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            className="flex-1 font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            পরে দিব
          </Button>

          {rollRequiredBlocked ? (
            <Button
              variant="primary"
              size="md"
              icon={LogIn}
              onClick={handleGoToLogin}
              className="flex-2 font-bold text-xs bg-amber-600 hover:bg-amber-700 text-white shadow-md cursor-pointer"
            >
              লগইন করে রোল নম্বর নিশ্চিত করুন
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              icon={Play}
              onClick={onStartExam}
              className="flex-2 font-bold text-xs bg-blue-600 hover:bg-blue-700 text-white shadow-md cursor-pointer"
            >
              পরীক্ষা শুরু করুন (Start Exam)
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Mandatory Student Roll Verification Banner */}
        {rollRequiredBlocked ? (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-800/70 flex items-start gap-3">
            <div className="p-1.5 bg-rose-100 dark:bg-rose-900/60 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-600 dark:text-rose-300 shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-rose-900 dark:text-rose-200">
                রোল নম্বর দিয়ে পরীক্ষা দেওয়া বাধ্যতামূলক
              </p>
              <p className="text-rose-700 dark:text-rose-300 text-[11px] leading-relaxed">
                পরীক্ষায় অংশগ্রহণের জন্য আপনার স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক। অনুগ্রহ করে অ্যাকাউন্টে লগইন অথবা সাইন আপ করুন।
              </p>
            </div>
          </div>
        ) : (
          hasValidRoll && (
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>পরীক্ষার্থীর স্থায়ী রোল নম্বর:</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700 text-xs font-black text-emerald-700 dark:text-emerald-300 font-english tracking-wide">
                {cleanRoll}
              </span>
            </div>
          )
        )}

        {/* Admin Manage Banner */}
        {isAdmin && (
          <div className="flex items-center justify-between p-2.5 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-900/60 shadow-2xs">
            <div>
              <span className="text-xs font-bold text-blue-900 dark:text-blue-200 block">
                অ্যাডমিন এডিটর মোড
              </span>
              <span className="text-[10px] text-blue-700 dark:text-blue-400">
                এই পরীক্ষার প্রশ্ন, পূর্ণমান, পাস মার্কস ও ব্যাখ্যা সম্পাদনা করুন
              </span>
            </div>
            <FormatAdminManageButton formatId={exam.id || 'bcs_prev_46_general'} variant="inline" />
          </div>
        )}

        {/* Exam Quick Meta Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-100 dark:border-blue-900/60">
            <span className="text-base font-black text-blue-700 dark:text-blue-400 font-english block">
              {totalQuestions}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">মোট প্রশ্ন</span>
          </div>

          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900/60">
            <span className="text-base font-black text-indigo-700 dark:text-indigo-400 font-english block">
              {exam.durationMinutes} মি.
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">নির্ধারিত সময়</span>
          </div>

          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-100 dark:border-emerald-900/60">
            <span className="text-base font-black text-emerald-700 dark:text-emerald-400 font-english block">
              {totalMarks}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">পূর্ণমান</span>
          </div>

          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-100 dark:border-rose-900/60">
            <span className="text-base font-black text-rose-600 dark:text-rose-400 font-english block">
              {negativeMark > 0 ? `-${negativeMark}` : '০.০০'}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">নেগেটিভ মার্ক</span>
          </div>
        </div>

        {/* Key Rule Highlights */}
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
          <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700/60 rounded-xl text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-1">
            <p className="font-bold text-amber-900 dark:text-amber-300">পাস মার্কস: {passMarks} নম্বর</p>
            <p className="text-amber-800 dark:text-amber-200/90 text-[11px] leading-relaxed">
              প্রতিটি সঠিক উত্তরের জন্য <strong className="font-bold text-emerald-700 dark:text-emerald-300">+{marksPerQ}</strong> এবং ভুল উত্তরের জন্য{' '}
              <strong className="font-bold text-rose-700 dark:text-rose-300">-{negativeMark}</strong> নম্বর কর্তন করা হবে।
            </p>
          </div>
        </div>

        {/* Detailed Instructions List */}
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
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              পরীক্ষার গুরুত্বপূর্ণ নির্দেশনাবলী:
            </h3>

            <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 text-xs space-y-2 text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900 dark:text-slate-100">“পরীক্ষা শুরু করুন”</strong> বাটনে ক্লিক করার সাথে সাথে টাইমার চালু হবে।
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  প্রতিটি উত্তর স্বয়ংক্রিয়ভাবে সেভ হবে। পেজ রিফ্রেশ বা সংযোগ বিচ্ছিন্ন হলেও আপনার উত্তর মুছে যাবে না।
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  যে কোনো প্রশ্ন পরবর্তীতে পর্যালোচনার জন্য <strong className="text-slate-900 dark:text-slate-100">“Mark for Review”</strong> করে রাখতে পারেন।
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  নির্ধারিত সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে ফাইনাল সাবমিট হয়ে যাবে।
                </span>
              </div>
            </div>
          </div>
        </EditableElement>
      </div>
    </UniversalModal>
  );
};
