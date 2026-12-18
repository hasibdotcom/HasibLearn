import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, FilePlus2, ShieldAlert } from 'lucide-react';
import { MCQQuestion, ScreenType, UserProfile } from '../../types';
import { CleanQuestionComposer, CleanQuestionFormValue } from '../question/CleanQuestionComposer';
import { buildCleanValueFromMcq, saveCleanQuestion } from '../question/CleanQuestionModal';
import { EMPTY_DESTINATIONS_SELECTION } from '../question/QuestionDestinationsSheet';

interface QuestionCreatorScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  editQuestionData?: MCQQuestion | null;
  onDoneEditing?: () => void;
}

export const QuestionCreatorScreen: React.FC<QuestionCreatorScreenProps> = ({
  user,
  onNavigate,
  editQuestionData,
  onDoneEditing,
}) => {
  const isTeacherInactive =
    user?.role === 'teacher' &&
    (user?.teacherStatus === 'suspended' || user?.teacherStatus === 'revoked');

  const [form, setForm] = useState<CleanQuestionFormValue>(() =>
    editQuestionData
      ? buildCleanValueFromMcq(editQuestionData)
      : {
          questionText: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          explanation: '',
          reference: '',
          destinations: { ...EMPTY_DESTINATIONS_SELECTION },
        }
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(
      editQuestionData
        ? buildCleanValueFromMcq(editQuestionData)
        : {
            questionText: '',
            options: ['', '', '', ''],
            correctIndex: 0,
            explanation: '',
            reference: '',
            destinations: { ...EMPTY_DESTINATIONS_SELECTION },
          }
    );
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [editQuestionData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || isTeacherInactive) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await saveCleanQuestion({
        form,
        user,
        editMcqQuestion: editQuestionData,
      });
      setSuccessMsg(res.message);
      if (editQuestionData && onDoneEditing) {
        window.setTimeout(() => onDoneEditing(), 650);
      } else {
        setForm({
          questionText: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          explanation: '',
          reference: '',
          destinations: { ...EMPTY_DESTINATIONS_SELECTION },
        });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'প্রশ্ন সংরক্ষণে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  if (isTeacherInactive) {
    return (
      <div className="flex-1 bg-slate-50 dark:bg-[#070E1A] p-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#0D1726] border border-rose-200 dark:border-rose-800 p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            প্রশ্ন যোগ করার অনুমতি স্থগিত রয়েছে
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-gradient-to-b from-slate-100 via-teal-50/35 to-slate-50 dark:from-[#070E1A] dark:via-[#0B1726] dark:to-[#070E1A] text-slate-900 dark:text-slate-100 pb-20 transition-colors duration-200 overflow-x-hidden">
      <div className="max-w-xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5 space-y-2.5">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="relative overflow-hidden rounded-2xl px-3.5 py-2.5 bg-gradient-to-r from-[#0A4D68] via-[#0F766E] to-[#059669] text-white flex items-center gap-2.5 shadow-md shadow-teal-900/20"
        >
          <button
            type="button"
            onClick={() => {
              if (onDoneEditing) onDoneEditing();
              else onNavigate('home');
            }}
            aria-label="পিছনে যান"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <FilePlus2 className="w-4 h-4 text-emerald-100 shrink-0" />
            <h1 className="text-[15px] font-bold tracking-tight truncate">
              {editQuestionData ? 'প্রশ্ন সম্পাদনা' : 'নতুন প্রশ্ন যোগ করুন'}
            </h1>
          </div>
        </motion.div>

        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}

        <CleanQuestionComposer
          value={form}
          onChange={setForm}
          onSubmit={handleSubmit}
          onCancel={onDoneEditing ? onDoneEditing : undefined}
          submitLabel={editQuestionData ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
          isSaving={saving}
          errorMsg={errorMsg}
        />
      </div>
    </div>
  );
};
