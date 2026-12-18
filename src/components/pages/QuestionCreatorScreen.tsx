import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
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
      <div className="flex-1 bg-slate-50 dark:bg-slate-950 p-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 p-6 text-center space-y-3">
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
    <div className="flex-1 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24 transition-colors duration-200">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 sm:pt-7 space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (onDoneEditing) onDoneEditing();
              else onNavigate('home');
            }}
            aria-label="পিছনে যান"
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {editQuestionData ? 'প্রশ্ন সম্পাদনা' : 'নতুন প্রশ্ন যোগ করুন'}
          </h1>
        </div>

        {successMsg && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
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
