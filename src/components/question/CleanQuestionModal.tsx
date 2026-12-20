import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, FilePlus2, Edit3 } from 'lucide-react';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { CleanQuestionComposer, CleanQuestionFormValue } from './CleanQuestionComposer';
import { EMPTY_DESTINATIONS_SELECTION } from './QuestionDestinationsSheet';
import { MCQQuestion, UserProfile } from '../../types';
import { FormatQuestionItem } from '../../types/universalFormat';
import { questionBankService } from '../../services/questionBankService';
import { questionRoutingService } from '../../services/questionRoutingService';
import { universalFormatService } from '../../services/universalFormatService';
import { hierarchyService } from '../../services/hierarchyService';
import { AdminCopyLocationButton, useRegisterModalLocation } from '../cms/AdminCopyLocationButton';

export interface CleanQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  user?: UserProfile | null;
  editMcqQuestion?: MCQQuestion | null;
  currentFormatId?: string;
  currentFormatTitle?: string;
  editFormatQuestion?: Partial<FormatQuestionItem> | null;
  onSaved?: (info: { message: string; questionId?: string }) => void;
  ensureFormatExists?: () => Promise<{ id: string; titleBn: string; questions: FormatQuestionItem[] }>;
}

const OPTION_LETTERS_BN = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ'];

export function buildCleanValueFromMcq(q?: MCQQuestion | null): CleanQuestionFormValue {
  if (!q) {
    return {
      questionText: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
      reference: '',
      destinations: { ...EMPTY_DESTINATIONS_SELECTION },
    };
  }
  const rawOpts =
    q.options && q.options.length >= 2
      ? [...q.options]
      : q.optionsBn && q.optionsBn.length >= 2
      ? [...q.optionsBn]
      : [q.optionA || '', q.optionB || '', q.optionC || '', q.optionD || ''];

  const qTypes =
    q.questionTypes && q.questionTypes.length > 0
      ? q.questionTypes
      : [q.questionType || 'previous'];

  return {
    questionText: q.questionText || q.questionBn || '',
    options: rawOpts,
    correctIndex: Math.min(
      Math.max(0, q.correctAnswer ?? q.correctOptionIndex ?? 0),
      Math.max(0, rawOpts.length - 1)
    ),
    explanation: q.explanation || q.explanationBn || '',
    reference: q.reference || q.referenceBook || q.source || '',
    destinations: {
      includeQuestionBankPrevious: qTypes.includes('previous'),
      includeQuestionBankPractice: qTypes.includes('practice'),
      subjectIds: q.subjectIds ? [...q.subjectIds] : q.subjectId ? [q.subjectId] : [],
      topicIds: q.topicIds ? [...q.topicIds] : q.topicId ? [q.topicId] : [],
      subtopicIds: q.subtopicIds ? [...q.subtopicIds] : q.subtopicId ? [q.subtopicId] : [],
      examCategories: q.examCategories
        ? [...q.examCategories]
        : q.examCategory
        ? [q.examCategory]
        : q.examName
        ? [q.examName]
        : [],
      targetFormatIds: q.targetFormatIds ? [...q.targetFormatIds] : [],
      targetExamIds: q.targetExamIds ? [...q.targetExamIds] : [],
    },
  };
}

export function buildCleanValueFromFormatItem(
  q?: Partial<FormatQuestionItem> | null,
  currentFormatId?: string
): CleanQuestionFormValue {
  if (!q) {
    return {
      questionText: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
      reference: '',
      destinations: {
        ...EMPTY_DESTINATIONS_SELECTION,
        includeQuestionBankPrevious: false,
      },
    };
  }
  const rawOpts = Array.isArray(q.optionsBn) && q.optionsBn.length >= 2 ? [...q.optionsBn] : ['', '', '', ''];
  const cIdx =
    typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < rawOpts.length
      ? q.correctIndex
      : Math.max(
          0,
          rawOpts.findIndex((o) => o && o === q.correctAnswerBn)
        );
  const existingMcq = q.id ? questionBankService.getQuestionById(q.id) : undefined;
  return {
    questionText: q.questionBn || '',
    options: rawOpts,
    correctIndex: cIdx,
    explanation: q.explanationBn || '',
    reference: q.referenceBook || q.examSourceBn || '',
    destinations: {
      includeQuestionBankPrevious: Boolean(existingMcq && (existingMcq.questionTypes || [existingMcq.questionType]).includes('previous')),
      includeQuestionBankPractice: Boolean(existingMcq && (existingMcq.questionTypes || [existingMcq.questionType]).includes('practice')),
      subjectIds: existingMcq?.subjectIds || [],
      topicIds: existingMcq?.topicIds || [],
      subtopicIds: existingMcq?.subtopicIds || [],
      examCategories: existingMcq?.examCategories || [],
      targetFormatIds: (existingMcq?.targetFormatIds || []).filter((id) => id !== currentFormatId),
      targetExamIds: existingMcq?.targetExamIds || [],
    },
  };
}

export async function saveCleanQuestion(params: {
  form: CleanQuestionFormValue;
  user?: UserProfile | null;
  editMcqQuestion?: MCQQuestion | null;
  currentFormatId?: string;
  editFormatQuestion?: Partial<FormatQuestionItem> | null;
  ensureFormatExists?: () => Promise<{ id: string; titleBn: string; questions: FormatQuestionItem[] }>;
}): Promise<{ message: string; questionId?: string }> {
  const { form, user, editMcqQuestion, currentFormatId, editFormatQuestion, ensureFormatExists } = params;
  const cleanQuestion = form.questionText.trim();
  if (!cleanQuestion) {
    throw new Error('অনুগ্রহ করে প্রশ্নটি লিখুন।');
  }

  const filledOptions = form.options.map((o, idx) => o.trim() || `অপশন ${OPTION_LETTERS_BN[idx] || idx + 1}`);
  if (filledOptions.length < 2) {
    throw new Error('কমপক্ষে ২টি অপশন দিন।');
  }
  const safeCorrectIdx = Math.min(Math.max(0, form.correctIndex), filledOptions.length - 1);
  const correctAnswerBn = filledOptions[safeCorrectIdx];
  const cleanExplanation = form.explanation.trim();
  const cleanRef = form.reference.trim();
  const dest = form.destinations;

  const qTypes: ('previous' | 'practice')[] = [];
  if (dest.includeQuestionBankPrevious) qTypes.push('previous');
  if (dest.includeQuestionBankPractice) qTypes.push('practice');

  const allSubjects = hierarchyService.getSubjects(undefined, true);
  const primarySubjectId =
    dest.subjectIds[0] ||
    editMcqQuestion?.subjectId ||
    allSubjects[0]?.id ||
    'gk';
  const primaryTopicId =
    dest.topicIds[0] ||
    editMcqQuestion?.topicId ||
    hierarchyService.getTopics(primarySubjectId, true)[0]?.id ||
    '';

  const shouldSaveInQuestionBank =
    Boolean(editMcqQuestion) ||
    !currentFormatId ||
    qTypes.length > 0 ||
    dest.subjectIds.length > 0 ||
    dest.topicIds.length > 0 ||
    dest.examCategories.length > 0;

  let activeFormatId = currentFormatId;
  let savedFormatOrder = 1;
  if (ensureFormatExists && (currentFormatId || !editMcqQuestion)) {
    const ensured = await ensureFormatExists();
    activeFormatId = ensured.id;
    savedFormatOrder = ensured.questions.length + 1;
  }

  const combinedFormatIds = Array.from(
    new Set([...(activeFormatId ? [activeFormatId] : []), ...dest.targetFormatIds])
  );

  let savedQuestionId = editMcqQuestion?.id || editFormatQuestion?.id;
  if (activeFormatId) {
    const fmtPayload = {
      questionBn: cleanQuestion,
      questionType: 'mcq' as const,
      optionsBn: filledOptions,
      correctIndex: safeCorrectIdx,
      correctAnswerBn,
      explanationBn: cleanExplanation,
      referenceBook: cleanRef || undefined,
      examSourceBn: cleanRef || undefined,
      status: 'published' as const,
    };
    if (editFormatQuestion?.id) {
      await universalFormatService.updateQuestion(activeFormatId, editFormatQuestion.id, fmtPayload);
      savedQuestionId = editFormatQuestion.id;
    } else {
      const createdFmtQ = await universalFormatService.addQuestion(activeFormatId, {
        ...fmtPayload,
        marks: 1,
        negativeMarks: 0.25,
        order:
          universalFormatService.getFormatById(activeFormatId)?.questions.length
            ? universalFormatService.getFormatById(activeFormatId)!.questions.length + 1
            : savedFormatOrder,
      });
      savedQuestionId = createdFmtQ?.id || savedQuestionId;
    }
  }

  if (shouldSaveInQuestionBank || dest.targetFormatIds.length > 0 || dest.targetExamIds.length > 0) {
    const effectiveTypes: ('previous' | 'practice')[] =
      qTypes.length > 0 ? qTypes : ['previous'];

    const mcqFields: Partial<MCQQuestion> = {
      subjectId: primarySubjectId,
      subjectIds: dest.subjectIds.length > 0 ? dest.subjectIds : [primarySubjectId],
      topicId: primaryTopicId,
      topicIds: dest.topicIds,
      subtopicId: dest.subtopicIds[0] || undefined,
      subtopicIds: dest.subtopicIds,
      questionText: cleanQuestion,
      questionBn: cleanQuestion,
      options: filledOptions,
      optionsBn: filledOptions,
      optionA: filledOptions[0] || '',
      optionB: filledOptions[1] || '',
      optionC: filledOptions[2] || '',
      optionD: filledOptions[3] || '',
      correctAnswer: safeCorrectIdx,
      correctOptionIndex: safeCorrectIdx,
      explanation: cleanExplanation,
      explanationBn: cleanExplanation,
      reference: cleanRef || undefined,
      referenceBook: cleanRef || undefined,
      source: cleanRef || undefined,
      questionType: effectiveTypes[0],
      questionTypes: effectiveTypes,
      examCategory: dest.examCategories[0] || editMcqQuestion?.examCategory || 'BCS',
      examCategories: dest.examCategories,
      examNames: dest.examCategories,
      examTypes: dest.examCategories,
      targetFormatIds: combinedFormatIds,
      targetExamIds: dest.targetExamIds,
      difficulty: editMcqQuestion?.difficulty || 'মাঝারি',
      status: 'published',
    };

    let savedMcq: MCQQuestion | null = null;
    if (editMcqQuestion?.id) {
      savedMcq = await questionBankService.updateQuestionAsync(editMcqQuestion.id, mcqFields);
      savedQuestionId = editMcqQuestion.id;
    } else if (savedQuestionId && questionBankService.getQuestionById(savedQuestionId)) {
      savedMcq = await questionBankService.updateQuestionAsync(savedQuestionId, mcqFields);
    } else {
      savedMcq = await questionBankService.addQuestionAsync(
        {
          ...mcqFields,
          subjectId: primarySubjectId,
          topicId: primaryTopicId,
          difficulty: 'মাঝারি',
          status: 'published',
        },
        user?.role || 'admin',
        user?.name || user?.id || user?.uid || 'admin'
      );
      savedQuestionId = savedMcq?.id || savedQuestionId;
    }

    if (savedMcq) {
      const extraFormatsOnly = combinedFormatIds.filter((fid) => fid !== activeFormatId);
      const prevFormats = (editMcqQuestion?.targetFormatIds || []).filter((fid) => fid !== activeFormatId);
      const syncResult = await questionRoutingService.syncQuestionToDestinations(
        { ...savedMcq, targetFormatIds: extraFormatsOnly },
        prevFormats,
        editMcqQuestion?.targetExamIds || []
      );
      const totalExtra = syncResult.syncedFormats + syncResult.syncedExams;
      if (totalExtra > 0) {
        return {
          message: `প্রশ্ন সংরক্ষিত হয়েছে এবং আরও ${totalExtra}টি জায়গায় একসাথে যুক্ত হয়েছে!`,
          questionId: savedQuestionId,
        };
      }
    }
  }

  return {
    message: editMcqQuestion || editFormatQuestion?.id ? 'প্রশ্নটি সফলভাবে আপডেট হয়েছে।' : 'নতুন প্রশ্নটি সফলভাবে সংরক্ষিত হয়েছে।',
    questionId: savedQuestionId,
  };
}

export const CleanQuestionModal: React.FC<CleanQuestionModalProps> = ({
  isOpen,
  onClose,
  title,
  user,
  editMcqQuestion,
  currentFormatId,
  currentFormatTitle,
  editFormatQuestion,
  onSaved,
  ensureFormatExists,
}) => {
  const [form, setForm] = useState<CleanQuestionFormValue>({
    questionText: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
    reference: '',
    destinations: { ...EMPTY_DESTINATIONS_SELECTION },
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editMcqQuestion) {
      setForm(buildCleanValueFromMcq(editMcqQuestion));
    } else if (editFormatQuestion !== undefined && currentFormatId) {
      setForm(buildCleanValueFromFormatItem(editFormatQuestion, currentFormatId));
    } else {
      setForm({
        questionText: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: '',
        reference: '',
        destinations: {
          ...EMPTY_DESTINATIONS_SELECTION,
          includeQuestionBankPrevious: !currentFormatId,
        },
      });
    }
  }, [isOpen, editMcqQuestion, editFormatQuestion, currentFormatId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const result = await saveCleanQuestion({
        form,
        user,
        editMcqQuestion,
        currentFormatId,
        editFormatQuestion,
        ensureFormatExists,
      });
      onSaved?.(result);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'প্রশ্ন সংরক্ষণে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const isEdit = Boolean(editMcqQuestion || editFormatQuestion?.id);
  const resolvedTitle = title || (isEdit ? 'প্রশ্ন সম্পাদনা করুন' : 'নতুন প্রশ্ন যোগ করুন');
  const modalLocationMeta = {
    modalKey: 'clean_question_modal',
    modalTitleBn: currentFormatTitle ? `${resolvedTitle} (${currentFormatTitle})` : resolvedTitle,
    formatId: currentFormatId,
    componentPath: 'src/components/question/CleanQuestionModal.tsx',
  };
  useRegisterModalLocation(isOpen, modalLocationMeta);

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      containerClassName="p-2 sm:p-4"
      backdropClassName="bg-slate-950/65 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg max-h-[94dvh] flex flex-col rounded-2xl bg-white dark:bg-[#0D1726] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_24px_60px_-14px_rgba(10,77,104,0.42)] overflow-hidden"
      >
        {/* Premier Compact Gradient Header */}
        <div className="relative overflow-hidden px-4 py-3 bg-gradient-to-r from-[#0A4D68] via-[#0F766E] to-[#059669] text-white flex items-center justify-between gap-2.5 shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-6 w-28 h-28 rounded-full bg-emerald-300/20 blur-xl"
          />
          <div className="relative flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
              {isEdit ? <Edit3 className="w-4 h-4 text-emerald-100" /> : <FilePlus2 className="w-4 h-4 text-emerald-100" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-[14.5px] sm:text-base font-bold leading-tight truncate">
                {resolvedTitle}
              </h2>
              {currentFormatTitle && (
                <p className="text-[11px] text-emerald-100/90 truncate mt-0.5">
                  {currentFormatTitle}
                </p>
              )}
            </div>
          </div>

          <div className="relative flex items-center gap-1.5 shrink-0">
            <AdminCopyLocationButton modalLocation={modalLocationMeta} variant="gradient" />
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="relative w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Direct Single-Layer Body (Zero Double Border / Zero Clipping) */}
        <div className="flex-1 min-h-0 min-w-0 overflow-hidden flex flex-col">
          <CleanQuestionComposer
            value={form}
            onChange={setForm}
            onSubmit={handleSubmit}
            onCancel={onClose}
            submitLabel={isEdit ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
            isSaving={saving}
            errorMsg={errorMsg}
            lockedFormatId={currentFormatId}
            currentFormatTitle={currentFormatTitle}
            embeddedInModal
          />
        </div>
      </motion.div>
    </AdaptiveModalPortal>
  );
};
