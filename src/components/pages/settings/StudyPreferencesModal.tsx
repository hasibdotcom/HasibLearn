import React, { useState } from 'react';
import { BookOpen, Target, Clock, Zap, X, Check, CheckCircle2 } from 'lucide-react';
import { StudyPreferences, settingsService } from '../../../services/settingsService';
import { Button } from '../../common/Button';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface StudyPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: StudyPreferences;
  onSave?: (updated: StudyPreferences) => void;
}

const AVAILABLE_SUBJECTS = [
  'পদার্থবিজ্ঞান',
  'রসায়ন',
  'উচ্চতর গণিত',
  'জীববিজ্ঞান',
  'বাংলা',
  'English',
  'তথ্য ও যোগাযোগ প্রযুক্তি (ICT)',
  'সাধারণ জ্ঞান',
  'বাংলাদেশ ও আন্তর্জাতিক বিষয়াবলি',
  'মানসিক দক্ষতা ও গাণিতিক যুক্তি',
];

const TARGET_EXAMS = [
  'HSC 2026',
  'HSC 2025 (Revision)',
  'SSC 2026',
  'বিশ্ববিদ্যালয় ভর্তি (ক, খ, গ ইউনিট)',
  'মেডিকেল ও ডেন্টাল ভর্তি',
  'বুয়েট ও ইঞ্জিনিয়ারিং ভর্তি',
  'BCS ও সরকারি চাকরি প্রস্তুতি',
  'প্রাথমিক শিক্ষক ও শিক্ষক নিবন্ধন (NTRCA)',
];

const DAILY_TARGETS = [
  { minutes: 30, label: '৩০ মিনিট' },
  { minutes: 60, label: '১ ঘণ্টা' },
  { minutes: 120, label: '২ ঘণ্টা' },
  { minutes: 180, label: '৩ ঘণ্টা' },
  { minutes: 240, label: '৪+ ঘণ্টা' },
];

const DIFFICULTIES: { value: StudyPreferences['difficultyPreference']; label: string; desc: string }[] = [
  { value: 'easy', label: 'সহজ', desc: 'মৌলিক সূত্র ও সহজ বহুনির্বাচনী' },
  { value: 'medium', label: 'মাঝারি', desc: 'বোর্ড স্ট্যান্ডার্ড ও সাধারণ প্রশ্ন' },
  { value: 'hard', label: 'কঠিন', desc: 'উচ্চতর দক্ষতা ও ভর্তি পরীক্ষার স্তর' },
  { value: 'adaptive', label: 'অ্যাডাপটিভ (মিশ্র)', desc: 'আপনার পারফরম্যান্স অনুযায়ী স্বয়ংক্রিয়' },
];

export const StudyPreferencesModal: React.FC<StudyPreferencesModalProps> = ({
  isOpen,
  onClose,
  preferences,
  onSave,
}) => {
  const [targetExam, setTargetExam] = useState(preferences.targetExam || 'বিশ্ববিদ্যালয় ভর্তি');
  const [focusSubjects, setFocusSubjects] = useState<string[]>(preferences.focusSubjects || []);
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(preferences.dailyTargetMinutes || 60);
  const [difficultyPreference, setDifficultyPreference] = useState<StudyPreferences['difficultyPreference']>(
    preferences.difficultyPreference || 'adaptive'
  );
  const [savedMessage, setSavedMessage] = useState(false);

  if (!isOpen) return null;

  const toggleSubject = (sub: string) => {
    if (focusSubjects.includes(sub)) {
      setFocusSubjects(focusSubjects.filter((s) => s !== sub));
    } else {
      setFocusSubjects([...focusSubjects, sub]);
    }
  };

  const handleSave = () => {
    const updated: StudyPreferences = {
      targetExam,
      focusSubjects,
      dailyTargetMinutes,
      difficultyPreference,
    };
    settingsService.updateStudyPreferences(updated);
    if (onSave) onSave(updated);
    setSavedMessage(true);
    setTimeout(() => {
      setSavedMessage(false);
      onClose();
    }, 900);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                পড়াশোনা ও প্রস্তুতি পছন্দ
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                আপনার লক্ষ্য অনুযায়ী স্টাডি কনটেন্ট ও প্রশ্ন সাজান
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-5 text-xs">
          {savedMessage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>আপনার পছন্দসমূহ সফলভাবে সংরক্ষিত হয়েছে!</span>
            </div>
          )}

          {/* 1. Target Exam */}
          <EditableElement
            elementKey="study_preferences_target_exam_options"
            titleBn="টার্গেট পরীক্ষা নির্বাচন অপশন"
            type="card"
          >
            <div className="space-y-2">
              <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-purple-500" />
                টার্গেট পরীক্ষা (Primary Target Exam)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TARGET_EXAMS.map((exam) => {
                  const isSelected = targetExam === exam;
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => setTargetExam(exam)}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-500 text-purple-700 dark:text-purple-300'
                          : 'bg-slate-50 dark:bg-[#182238] border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-300 hover:border-purple-300'
                      }`}
                    >
                      <span>{exam}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </EditableElement>

          {/* 2. Focus Subjects */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#27354F]/80">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-blue-500" />
              প্রধান ফোকাস বিষয়সমূহ (Primary Subjects)
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              হোম স্ক্রিনে এই বিষয়গুলোর আপডেট ও সাজেস্টেড কুইজ প্রাধান্য পাবে
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {AVAILABLE_SUBJECTS.map((sub) => {
                const isSelected = focusSubjects.includes(sub);
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => toggleSubject(sub)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F] hover:border-blue-300'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                    <span>{sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Daily Target Minutes */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#27354F]/80">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-500" />
              দৈনিক পড়ার লক্ষ্যমাত্রা (Daily Study Target)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {DAILY_TARGETS.map((t) => {
                const isSelected = dailyTargetMinutes === t.minutes;
                return (
                  <button
                    key={t.minutes}
                    type="button"
                    onClick={() => setDailyTargetMinutes(t.minutes)}
                    className={`py-2 px-1 text-center rounded-xl border font-bold text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Question Difficulty */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#27354F]/80">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              প্রশ্ন অনুশীলনের কঠিনতার মাত্রা (Difficulty Mode)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DIFFICULTIES.map((d) => {
                const isSelected = difficultyPreference === d.value;
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setDifficultyPreference(d.value)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-[#182238] border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-300 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{d.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                      {d.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-50 dark:bg-[#182238] border-t border-slate-100 dark:border-[#27354F] flex gap-2 justify-end shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            বাতিল
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-5"
          >
            পছন্দসমূহ সংরক্ষণ করুন
          </Button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
