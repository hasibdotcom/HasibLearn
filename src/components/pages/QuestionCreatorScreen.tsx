import React, { useState, useEffect, useRef } from 'react';
import {
  PlusCircle,
  Save,
  BookOpen,
  Layers,
  HelpCircle,
  Check,
  CheckCircle2,
  ListTree,
  Image as ImageIcon,
  Video,
  FileText,
  Tag,
  Sparkles,
  AlertCircle,
  ArrowLeft,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import {
  ScreenType,
  Subject,
  Topic,
  Subtopic,
  UserProfile,
  QuestionDifficulty,
  QuestionStatus,
  MCQQuestion,
  QuestionExamAppearance,
} from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { authService } from '../../services/authService';
import { useAdminEdit } from '../../context/AdminEditContext';
import { MathSymbolToolbar, MathTargetField, SubjectToolbarMode } from '../common/MathSymbolToolbar';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { clearDraftsByPrefix } from '../../utils/draftStorage';
import {
  EMPTY_MULTI_DESTINATION,
  MultiDestinationSelector,
  MultiDestinationValue,
} from '../question/MultiDestinationSelector';
import { questionRoutingService } from '../../services/questionRoutingService';
import { ExamAppearancesEditor } from '../question/ExamAppearancesEditor';
import { AdminBulkImportModal } from '../admin/AdminBulkImportModal';
import { uploadQuestionImageFile } from '../../utils/questionImageUploader';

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
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'question_creator',
      pageTitleBn: 'প্রশ্ন নির্মাতা ও MCQ স্টুডিও',
      pageType: 'question_creator',
    },
    {
      pageTitleBn: 'প্রশ্ন নির্মাতা ও MCQ স্টুডিও',
      pageType: 'question_creator',
    }
  );
  const { isPreviewMode } = useAdminEdit();
  const isTeacherInactive = user?.role === 'teacher' && (user?.teacherStatus === 'suspended' || user?.teacherStatus === 'revoked');
  const [launchPreset, setLaunchPreset] = useState<string | null>(() => {
    try {
      const p = sessionStorage.getItem('hl_qcreator_preset');
      if (p) {
        sessionStorage.removeItem('hl_qcreator_preset');
        return p;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });
  // Hierarchy dropdown states
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);

  const isCreateMode = !editQuestionData;

  const [subjectId, setSubjectId] = usePersistentDraft<string>(
    'q_creator_subject',
    editQuestionData?.subjectId || 'math',
    { enabled: isCreateMode }
  );
  const [topicId, setTopicId] = usePersistentDraft<string>(
    'q_creator_topic',
    editQuestionData?.topicId || '',
    { enabled: isCreateMode }
  );
  const [subtopicId, setSubtopicId] = usePersistentDraft<string>(
    'q_creator_subtopic',
    editQuestionData?.subtopicId || '',
    { enabled: isCreateMode }
  );

  // Question content
  const [questionText, setQuestionText] = usePersistentDraft<string>(
    'q_creator_text',
    editQuestionData?.questionText || editQuestionData?.questionBn || '',
    { enabled: isCreateMode }
  );
  const [questionImage, setQuestionImage] = usePersistentDraft<string>(
    'q_creator_image',
    editQuestionData?.questionImage || editQuestionData?.imageUrl || '',
    { enabled: isCreateMode }
  );

  const [optionA, setOptionA] = usePersistentDraft<string>(
    'q_creator_opt_a',
    editQuestionData?.options?.[0] || editQuestionData?.optionsBn?.[0] || '',
    { enabled: isCreateMode }
  );
  const [optionB, setOptionB] = usePersistentDraft<string>(
    'q_creator_opt_b',
    editQuestionData?.options?.[1] || editQuestionData?.optionsBn?.[1] || '',
    { enabled: isCreateMode }
  );
  const [optionC, setOptionC] = usePersistentDraft<string>(
    'q_creator_opt_c',
    editQuestionData?.options?.[2] || editQuestionData?.optionsBn?.[2] || '',
    { enabled: isCreateMode }
  );
  const [optionD, setOptionD] = usePersistentDraft<string>(
    'q_creator_opt_d',
    editQuestionData?.options?.[3] || editQuestionData?.optionsBn?.[3] || '',
    { enabled: isCreateMode }
  );

  const [correctAnswer, setCorrectAnswer] = usePersistentDraft<number>(
    'q_creator_correct',
    editQuestionData?.correctAnswer ?? editQuestionData?.correctOptionIndex ?? 0,
    { enabled: isCreateMode }
  );

  const [explanation, setExplanation] = usePersistentDraft<string>(
    'q_creator_explanation',
    editQuestionData?.explanation || editQuestionData?.explanationBn || '',
    { enabled: isCreateMode }
  );

  // Math Symbol Toolbar target & refs
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const questionRef = useRef<HTMLTextAreaElement | null>(null);
  const optARef = useRef<HTMLInputElement | null>(null);
  const optBRef = useRef<HTMLInputElement | null>(null);
  const optCRef = useRef<HTMLInputElement | null>(null);
  const optDRef = useRef<HTMLInputElement | null>(null);
  const explanationRef = useRef<HTMLTextAreaElement | null>(null);

  // Metadata
  const [difficulty, setDifficulty] = usePersistentDraft<QuestionDifficulty>(
    'q_creator_difficulty',
    editQuestionData?.difficulty || 'মাঝারি',
    { enabled: isCreateMode }
  );
  const [examName, setExamName] = usePersistentDraft<string>(
    'q_creator_exam_name',
    editQuestionData?.examName || editQuestionData?.examCategory || 'SSC',
    { enabled: isCreateMode }
  );
  const [examYear, setExamYear] = usePersistentDraft<string>(
    'q_creator_exam_year',
    editQuestionData?.examYear || editQuestionData?.year || '২০২৪',
    { enabled: isCreateMode }
  );
  const [bcsYear, setBcsYear] = usePersistentDraft<string>(
    'q_creator_bcs_year',
    editQuestionData?.bcsYear || '',
    { enabled: isCreateMode }
  );
  const [questionType, setQuestionType] = usePersistentDraft<'previous' | 'practice'>(
    'q_creator_type',
    editQuestionData?.questionType || 'previous',
    { enabled: isCreateMode }
  );
  const [source, setSource] = usePersistentDraft<string>(
    'q_creator_source',
    editQuestionData?.source || editQuestionData?.previousExamTag || 'Hasib Learn Faculty',
    { enabled: isCreateMode }
  );
  const [tagsInput, setTagsInput] = usePersistentDraft<string>(
    'q_creator_tags',
    editQuestionData?.tags?.join(', ') || '',
    { enabled: isCreateMode }
  );
  const [reference, setReference] = usePersistentDraft<string>(
    'q_creator_ref',
    editQuestionData?.reference || '',
    { enabled: isCreateMode }
  );
  const [videoSolution, setVideoSolution] = usePersistentDraft<string>(
    'q_creator_video',
    editQuestionData?.videoSolution || '',
    { enabled: isCreateMode }
  );
  const [notePdfRef, setNotePdfRef] = usePersistentDraft<string>(
    'q_creator_pdf',
    editQuestionData?.notePdfRef || '',
    { enabled: isCreateMode }
  );
  const [examAppearances, setExamAppearances] = usePersistentDraft<QuestionExamAppearance[]>(
    'q_creator_exam_appearances',
    editQuestionData?.examAppearances || [],
    { enabled: isCreateMode }
  );
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Multi-destination routing rules (Subjects, Chapters, Exams, Years, App Sections, Live Exams)
  const [multiDest, setMultiDest] = usePersistentDraft<MultiDestinationValue>(
    'q_creator_multi_dest',
    editQuestionData
      ? {
          questionTypes:
            editQuestionData.questionTypes && editQuestionData.questionTypes.length > 0
              ? editQuestionData.questionTypes
              : [editQuestionData.questionType || 'previous'],
          subjectIds: editQuestionData.subjectIds || (editQuestionData.subjectId ? [editQuestionData.subjectId] : []),
          topicIds: editQuestionData.topicIds || (editQuestionData.topicId ? [editQuestionData.topicId] : []),
          subtopicIds: editQuestionData.subtopicIds || (editQuestionData.subtopicId ? [editQuestionData.subtopicId] : []),
          examCategories:
            editQuestionData.examCategories ||
            (editQuestionData.examCategory || editQuestionData.examName
              ? [editQuestionData.examCategory || editQuestionData.examName || '']
              : []),
          bcsYears: editQuestionData.bcsYears || (editQuestionData.bcsYear ? [editQuestionData.bcsYear] : []),
          examYears:
            editQuestionData.examYears || (editQuestionData.examYear ? [editQuestionData.examYear] : []),
          targetFormatIds: editQuestionData.targetFormatIds || [],
          targetExamIds: editQuestionData.targetExamIds || [],
        }
      : EMPTY_MULTI_DESTINATION,
    { enabled: isCreateMode }
  );

  // Admin controls
  const [status, setStatus] = useState<QuestionStatus>(
    editQuestionData?.status || (user?.role === 'teacher' ? 'pending_review' : 'published')
  );

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Reusable selection options
  const subjectOptions = subjects.map((s) => ({
    value: s.id,
    label: s.nameBn,
    labelEn: s.nameEn,
  }));

  const topicOptions = topics.map((t) => ({
    value: t.id,
    label: t.nameBn,
    sublabel: subjectId === 'math' && (t.division || t.branchBn) ? (t.division || t.branchBn) : undefined,
    category: subjectId === 'math' && (t.division || t.branchBn) ? (t.division || t.branchBn) : undefined,
  }));

  const subtopicOptions = subtopics.map((st) => ({
    value: st.id,
    label: st.nameBn,
  }));

  const difficultyOptions = [
    { value: 'সহজ', label: 'সহজ (Easy)' },
    { value: 'মাঝারি', label: 'মাঝারি (Medium)' },
    { value: 'কঠিন', label: 'কঠিন (Hard)' },
  ];

  const examNameOptions = [
    { value: 'BCS', label: 'বিসিএস পরীক্ষা (BCS)' },
    { value: 'Primary', label: 'প্রাইমারি শিক্ষক (Primary)' },
    { value: 'Judicial', label: 'জুডিশিয়াল সার্ভিস (BJS)' },
    { value: 'Bank', label: 'ব্যাংক নিয়োগ (Bank)' },
    { value: 'NTRCA', label: 'শিক্ষক নিবন্ধন (NTRCA)' },
    { value: 'Ministries', label: 'মন্ত্রণালয় ও অধিদপ্তর' },
    { value: 'Edu Officer', label: 'শিক্ষা অফিসার (ATEO)' },
    { value: 'Admission', label: 'ভর্তি পরীক্ষা (Admission)' },
    { value: 'SSC', label: 'এসএসসি (SSC)' },
    { value: 'HSC', label: 'এইচএসসি (HSC)' },
    { value: 'Job', label: 'অন্যান্য চাকরি (Job)' },
  ];

  const statusOptions = [
    { value: 'published', label: 'প্রকাশিত (Published)' },
    { value: 'draft', label: 'ড্রাফট (Draft)' },
    { value: 'pending_review', label: 'রিভিউ কিউ (Pending Review)' },
  ];

  // Load Hierarchy & stay synced with live admin updates
  useEffect(() => {
    const loadSubjects = () => {
      const subs = hierarchyService.getSubjects(undefined, true);
      setSubjects(subs);
      if (!subjectId && subs.length > 0) {
        setSubjectId(subs[0].id);
      }
    };
    loadSubjects();
    const unsub = hierarchyService.subscribe(() => {
      loadSubjects();
      if (subjectId) {
        setTopics(hierarchyService.getTopics(subjectId, true));
      }
      if (topicId) {
        setSubtopics(hierarchyService.getSubtopics(topicId, true));
      }
    });
    return () => unsub();
  }, [subjectId, topicId]);

  useEffect(() => {
    if (subjectId) {
      const topList = hierarchyService.getTopics(subjectId, true);
      setTopics(topList);
      if (topList.length > 0 && !topList.some((t) => t.id === topicId)) {
        setTopicId(topList[0].id);
      }
    } else {
      setTopics([]);
    }
  }, [subjectId]);

  useEffect(() => {
    if (topicId) {
      const subList = hierarchyService.getSubtopics(topicId, true);
      setSubtopics(subList);
      if (subList.length > 0 && !subList.some((st) => st.id === subtopicId)) {
        setSubtopicId(subList[0].id);
      }
    } else {
      setSubtopics([]);
    }
  }, [topicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (isPreviewMode || isTeacherInactive || isSaving) {
      return;
    }
    if (!questionText.trim() || !optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim()) {
      setFormError('অনুগ্রহ করে প্রশ্ন এবং ৪টি অপশন সঠিকভাবে পূরণ করুন');
      return;
    }

    if (!subtopicId) {
      setFormError('অনুগ্রহ করে একটি সাবটপিক নির্বাচন করুন');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const combinedQuestionTypes = Array.from(
      new Set<'previous' | 'practice'>(
        [questionType, ...(multiDest.questionTypes || [])]
      )
    );
    const primaryQuestionType = questionType || combinedQuestionTypes[0] || 'previous';
    const combinedSubjectIds = Array.from(new Set([subjectId, ...multiDest.subjectIds].filter(Boolean)));
    const combinedTopicIds = Array.from(new Set([topicId, ...multiDest.topicIds].filter(Boolean)));
    const combinedSubtopicIds = Array.from(new Set([subtopicId, ...multiDest.subtopicIds].filter(Boolean)));
    const combinedExamCategories = Array.from(new Set([examName, ...multiDest.examCategories].filter(Boolean)));
    const combinedExamYears = Array.from(new Set([examYear, ...multiDest.examYears].filter(Boolean)));
    const combinedBcsYears = Array.from(new Set([bcsYear.trim(), ...multiDest.bcsYears].filter(Boolean)));

    const questionPayload: Partial<MCQQuestion> = {
      subjectId,
      subjectIds: combinedSubjectIds,
      topicId,
      topicIds: combinedTopicIds,
      subtopicId,
      subtopicIds: combinedSubtopicIds,
      questionType: primaryQuestionType,
      questionTypes: combinedQuestionTypes,
      questionText: questionText.trim(),
      questionImage: questionImage.trim() || undefined,
      options: [optionA.trim(), optionB.trim(), optionC.trim(), optionD.trim()],
      correctAnswer,
      explanation: explanation.trim() || 'কোনো ব্যাখ্যা দেওয়া হয়নি।',
      difficulty,
      examName,
      examNames: combinedExamCategories,
      examCategory: combinedExamCategories[0] || examName,
      examCategories: combinedExamCategories,
      examTypes: combinedExamCategories,
      examType: combinedExamCategories[0] || examName,
      examYear,
      examYears: combinedExamYears,
      examAppearances: examAppearances.length > 0 ? examAppearances : undefined,
      bcsYear: bcsYear.trim() || combinedBcsYears[0] || editQuestionData?.bcsYear,
      bcsYears: combinedBcsYears,
      targetFormatIds: multiDest.targetFormatIds,
      targetExamIds: multiDest.targetExamIds,
      source: source.trim(),
      tags,
      reference: reference.trim() || undefined,
      referenceBook: reference.trim() || undefined,
      videoSolution: videoSolution.trim() || undefined,
      notePdfRef: notePdfRef.trim() || undefined,
      status: user?.role === 'teacher' ? 'pending_review' : status,
    };

    setIsSaving(true);
    try {
      if (editQuestionData) {
        const updated = await questionBankService.updateQuestionAsync(editQuestionData.id, questionPayload);
        if (updated) {
          await questionRoutingService.syncQuestionToDestinations(
            updated,
            editQuestionData.targetFormatIds || [],
            editQuestionData.targetExamIds || []
          );
        }
        setSuccessMessage('প্রশ্নটি এবং এর সব নির্ধারিত সেকশন সফলভাবে আপডেট করা হয়েছে!');
        setSavedSuccess(true);
        setTimeout(() => {
          if (onDoneEditing) onDoneEditing();
          else onNavigate('question_bank');
        }, 1200);
      } else {
        const created = await questionBankService.addQuestionAsync(
          questionPayload,
          user?.role || 'admin',
          user?.name || 'Hasib Learn Contributor'
        );

        const syncSummary = await questionRoutingService.syncQuestionToDestinations(created);

        if (user?.role === 'teacher') {
          setSuccessMessage('আপনার প্রশ্নটি সফলভাবে জমা হয়েছে এবং এডমিন রিভিউ কিউতে পাঠানো হয়েছে!');
        } else if (syncSummary.syncedFormats > 0 || syncSummary.syncedExams > 0) {
          setSuccessMessage(
            `প্রশ্নটি প্রশ্নব্যাংকসহ নির্বাচিত সব নিয়ম, ${syncSummary.syncedFormats}টি সেকশন ও ${syncSummary.syncedExams}টি পরীক্ষায় যুক্ত হয়েছে!`
          );
        } else {
          setSuccessMessage('প্রশ্নটি সফলভাবে প্রশ্নব্যাংকে ও নির্বাচিত সব নিয়মে যুক্ত হয়েছে!');
        }

        setSavedSuccess(true);

        setTimeout(() => {
          // Reset form for next question after creation succeeds
          clearDraftsByPrefix('q_creator_text');
          clearDraftsByPrefix('q_creator_image');
          clearDraftsByPrefix('q_creator_opt_');
          clearDraftsByPrefix('q_creator_explanation');
          clearDraftsByPrefix('q_creator_tags');
          clearDraftsByPrefix('q_creator_ref');
          clearDraftsByPrefix('q_creator_video');
          clearDraftsByPrefix('q_creator_pdf');
          clearDraftsByPrefix('q_creator_exam_appearances');
          setQuestionText('');
          setQuestionImage('');
          setOptionA('');
          setOptionB('');
          setOptionC('');
          setOptionD('');
          setExplanation('');
          setTagsInput('');
          setReference('');
          setVideoSolution('');
          setNotePdfRef('');
          setExamAppearances([]);
          setSavedSuccess(false);
        }, 1500);
      }
    } catch (err: any) {
      setSavedSuccess(false);
      setFormError(err?.message || 'সার্ভারে প্রশ্ন সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsSaving(false);
    }
  };

  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    return (
      <div className="min-h-[600px] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-3xl flex items-center justify-center mb-4">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">অনুমোদন প্রয়োজন</h2>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          শুধুমাত্র অনুমোদিত শিক্ষক ও অ্যাডমিনিস্ট্রেটররা নতুন প্রশ্ন তৈরি বা সম্পাদনা করতে পারেন। আপনার বর্তমান রোল: <span className="font-bold text-slate-900 uppercase">{user?.role || 'student'}</span>
        </p>
        <button
          onClick={() => onNavigate('question_bank')}
          className="py-2.5 px-6 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-all"
        >
          প্রশ্নব্যাংকে ফিরে যান
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1220] pb-24 p-2.5 sm:p-4 max-w-4xl mx-auto space-y-3">
      {/* COMPACT HEADER BANNER */}
      <EditableElement elementKey="qcreator_header" titleBn="প্রশ্ন নির্মাতা হেডার ও পরিচিতি">
      <div className="bg-gradient-to-br from-teal-700 via-emerald-800 to-slate-900 text-white p-3.5 sm:p-4 rounded-2xl shadow-sm space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-white/10 rounded-xl shrink-0">
              <PlusCircle className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black truncate">
                {editQuestionData ? 'প্রশ্ন সম্পাদনা স্টুডিও' : 'নতুন প্রশ্ন যুক্ত করুন'}
              </h1>
              <p className="text-[11px] text-emerald-100/90 truncate">
                বিষয় ➔ টপিক ➔ সাবটপিক, সাল, রেফারেন্স ও মাল্টি-সেকশন রাউটিং
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsBulkImportOpen(true)}
              className="px-3 py-1.5 bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/35 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
              <span className="hidden sm:inline">বাল্ক আপলোড</span>
            </button>
            <button
              type="button"
              onClick={() => (onDoneEditing ? onDoneEditing() : onNavigate('question_bank'))}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ফিরে যান</span>
            </button>
          </div>
        </div>

        {launchPreset === 'add_option' && (
          <div className="px-3 py-1.5 bg-teal-500/20 border border-teal-300/35 rounded-xl text-[11px] text-teal-100 flex items-center justify-between gap-2">
            <span>
              <strong>অপশন যুক্ত ও MCQ বিল্ডার মোড:</strong> নিচের প্রশ্ন ও ক/খ/গ/ঘ অপশনগুলো পূরণ করে একসাথে একাধিক সেকশনে প্রকাশ করুন।
            </span>
            <button
              type="button"
              onClick={() => setLaunchPreset(null)}
              className="text-white/80 hover:text-white font-bold cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}
        {launchPreset === 'edit_mode' && (
          <div className="px-3 py-1.5 bg-sky-500/20 border border-sky-300/35 rounded-xl text-[11px] text-sky-100 flex items-center justify-between gap-2">
            <span>
              <strong>প্রশ্ন এডিট ও নোট স্টুডিও:</strong> নতুন প্রশ্ন তৈরি অথবা প্রশ্নব্যাংকের যেকোনো প্রশ্নে গিয়ে দ্রুত সংশোধন করতে পারেন।
            </span>
            <button
              type="button"
              onClick={() => setLaunchPreset(null)}
              className="text-white/80 hover:text-white font-bold cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {user?.role === 'teacher' && (
          <div className="px-3 py-1.5 bg-amber-500/20 border border-amber-300/30 rounded-xl text-[11px] text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span>
              শিক্ষক হিসেবে প্রশ্নটি জমার পর এডমিন পর্যালোচনার জন্য <strong>Review Queue</strong>-তে যাবে।
            </span>
          </div>
        )}
      </div>
      </EditableElement>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-[#111A2E] rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {formError && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {savedSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* 1. COMPACT HIERARCHY & CLASSIFICATION GRID */}
        <div className="bg-slate-50/90 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/90 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ListTree className="w-3.5 h-3.5 text-teal-600" />
              <span>১. বিষয়, টপিক, সাবটপিক ও পরীক্ষার তথ্য</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <PremiumSelect
              label="বিষয় (Subject)*"
              title="বিষয় নির্বাচন করুন"
              value={subjectId}
              options={subjectOptions}
              onChange={(val) => setSubjectId(String(val))}
              searchable={true}
              size="sm"
            />
            <PremiumSelect
              label="টপিক / অধ্যায় (Topic)*"
              title="টপিক নির্বাচন করুন"
              value={topicId}
              options={topicOptions}
              onChange={(val) => setTopicId(String(val))}
              searchable={true}
              size="sm"
            />
            <PremiumSelect
              label="সাবটপিক (Subtopic)*"
              title="সাবটপিক নির্বাচন করুন"
              value={subtopicId}
              options={subtopicOptions}
              onChange={(val) => setSubtopicId(String(val))}
              searchable={true}
              size="sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <PremiumSelect
              label="প্রশ্নের ধরন"
              title="প্রশ্নের ধরন"
              value={questionType}
              options={[
                { value: 'previous', label: 'বিগত পরীক্ষা' },
                { value: 'practice', label: 'মডেল অনুশীলন' },
              ]}
              onChange={(val) => setQuestionType(val as 'previous' | 'practice')}
              searchable={false}
              size="sm"
            />
            <PremiumSelect
              label="পরীক্ষার ক্যাটাগরি"
              title="পরীক্ষার ক্যাটাগরি নির্বাচন করুন"
              value={examName}
              options={examNameOptions}
              onChange={(val) => setExamName(String(val))}
              searchable={true}
              size="sm"
            />
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">পরীক্ষার সাল</label>
              <input
                type="text"
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                placeholder="যেমন: ২০২৪"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder:opacity-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">বিসিএস ব্যাচ</label>
              <input
                type="text"
                value={bcsYear}
                onChange={(e) => setBcsYear(e.target.value)}
                placeholder="যেমন: ৪৬তম BCS"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder:opacity-50"
              />
            </div>
            <PremiumSelect
              label="কঠিন্য মাত্রা"
              title="কঠিন্য মাত্রা নির্ধারণ করুন"
              value={difficulty}
              options={difficultyOptions}
              onChange={(val) => setDifficulty(val as QuestionDifficulty)}
              searchable={false}
              size="sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">উৎস / বোর্ড</label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="যেমন: ঢাকা বোর্ড ২০২৩ / PSC"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder:opacity-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">রেফারেন্স বই / অধ্যায়</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="যেমন: উচ্চতর গণিত ৯ম অধ্যায়, পৃ. ৪৫"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder:opacity-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">ট্যাগসমূহ (কমা দিয়ে)</label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="যেমন: অনুসিদ্ধান্ত, বীজগণিত, BCS"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
              />
            </div>
          </div>

          <ExamAppearancesEditor
            appearances={examAppearances}
            onChangeAppearances={setExamAppearances}
            referenceBook={reference}
            onChangeReferenceBook={setReference}
            compact
          />
        </div>

        {/* 1.5 MULTI-DESTINATION PLACEMENT RULES (Compact 3-Tab Drawer) */}
        <MultiDestinationSelector
          value={multiDest}
          onChange={setMultiDest}
          primarySubjectId={subjectId}
          primaryTopicId={topicId}
          primarySubtopicId={subtopicId}
          primaryQuestionType={questionType}
          primaryExamCategory={examName}
          primaryExamYear={examYear}
          defaultExpanded={false}
        />

        {/* MATH & SYMBOL PALETTE */}
        <MathSymbolToolbar
          activeTargetId={activeMathTarget}
          onSelectTargetId={setActiveMathTarget}
          defaultSubjectMode={
            (subjectId.includes('english')
              ? 'english'
              : subjectId.includes('bangla')
              ? 'bangla'
              : subjectId.includes('science') || subjectId.includes('ict')
              ? 'science_ict'
              : 'math') as SubjectToolbarMode
          }
          targets={[
            {
              id: 'question',
              label: 'প্রশ্ন',
              value: questionText,
              onChange: setQuestionText,
              elementRef: questionRef,
            },
            {
              id: 'optA',
              label: 'অপশন ক',
              value: optionA,
              onChange: setOptionA,
              elementRef: optARef,
            },
            {
              id: 'optB',
              label: 'অপশন খ',
              value: optionB,
              onChange: setOptionB,
              elementRef: optBRef,
            },
            {
              id: 'optC',
              label: 'অপশন গ',
              value: optionC,
              onChange: setOptionC,
              elementRef: optCRef,
            },
            {
              id: 'optD',
              label: 'অপশন ঘ',
              value: optionD,
              onChange: setOptionD,
              elementRef: optDRef,
            },
            {
              id: 'explanation',
              label: 'ব্যাখ্যা ও সমাধান',
              value: explanation,
              onChange: setExplanation,
              elementRef: explanationRef,
            },
          ] satisfies MathTargetField[]}
        />

        {/* 2. QUESTION STATEMENT */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            ২. প্রশ্নের মূল বক্তব্য (Question Statement)*
          </label>
          <textarea
            ref={questionRef}
            value={questionText}
            onFocus={() => setActiveMathTarget('question')}
            onChange={(e) => setQuestionText(e.target.value)}
            rows={2}
            placeholder="প্রশ্নের মূল বক্তব্য লিখুন (যেমন: নিচের কোনটি অমূলদ সংখ্যা?)..."
            className="font-math w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 placeholder:opacity-50"
            required
          />
        </div>

        {/* 3. FOUR OPTIONS IN COMPACT 2x2 GRID */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              ৩. ৪টি অপশন ও সঠিক উত্তর*
            </label>
            <span className="text-[10.5px] text-teal-700 dark:text-teal-400 font-bold">
              অক্ষর বাটনে ক্লিক করে সঠিক উত্তর চিহ্নিত করুন
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { val: optionA, setVal: setOptionA, label: 'ক', idx: 0, targetId: 'optA', inputRef: optARef },
              { val: optionB, setVal: setOptionB, label: 'খ', idx: 1, targetId: 'optB', inputRef: optBRef },
              { val: optionC, setVal: setOptionC, label: 'গ', idx: 2, targetId: 'optC', inputRef: optCRef },
              { val: optionD, setVal: setOptionD, label: 'ঘ', idx: 3, targetId: 'optD', inputRef: optDRef },
            ].map((item) => (
              <div
                key={item.idx}
                className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all ${
                  correctAnswer === item.idx
                    ? 'bg-emerald-50/85 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCorrectAnswer(item.idx)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black transition-colors shrink-0 cursor-pointer ${
                    correctAnswer === item.idx
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300'
                  }`}
                  title="এই অপশনটিকে সঠিক উত্তর হিসেবে নির্বাচন করুন"
                >
                  {item.label}
                </button>
                <input
                  ref={item.inputRef}
                  type="text"
                  value={item.val}
                  onFocus={() => setActiveMathTarget(item.targetId)}
                  onChange={(e) => item.setVal(e.target.value)}
                  placeholder={`অপশন (${item.label})`}
                  className="font-math flex-1 bg-transparent text-xs font-semibold text-slate-900 dark:text-white outline-none placeholder:opacity-50"
                  required
                />
              </div>
            ))}
          </div>
        </div>

        {/* 4. DETAILED EXPLANATION */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            ৪. বিস্তারিত ব্যাখ্যা ও সমাধান (Explanation)*
          </label>
          <textarea
            ref={explanationRef}
            value={explanation}
            onFocus={() => setActiveMathTarget('explanation')}
            onChange={(e) => setExplanation(e.target.value)}
            rows={2}
            placeholder="সঠিক উত্তরের পেছনে সূত্র, প্রমাণ বা যুক্তি লিখুন..."
            className="font-math w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 placeholder:opacity-50"
            required
          />
        </div>

        {/* 5. OPTIONAL MEDIA & PDF LINKS */}
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={questionImage}
                  onChange={(e) => setQuestionImage(e.target.value)}
                  placeholder="প্রশ্নের ছবির URL (ঐচ্ছিক)"
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                />
              </div>
              <label className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingImage ? '...' : 'আপলোড'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={isUploadingImage}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = '';
                    if (!file) return;
                    setIsUploadingImage(true);
                    try {
                      const url = await uploadQuestionImageFile(file);
                      setQuestionImage(url);
                    } catch (err: any) {
                      setFormError(err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে');
                    } finally {
                      setIsUploadingImage(false);
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
            <div className="relative">
              <Video className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={videoSolution}
                onChange={(e) => setVideoSolution(e.target.value)}
                placeholder="ভিডিও সমাধান URL (ঐচ্ছিক)"
                className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
              />
            </div>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={notePdfRef}
                onChange={(e) => setNotePdfRef(e.target.value)}
                placeholder="নোট / PDF রেফারেন্স (ঐচ্ছিক)"
                className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
              />
            </div>
          </div>
          {questionImage && (
            <div className="relative inline-block">
              <img
                src={questionImage}
                alt="প্রশ্নের ছবি প্রিভিউ"
                className="max-h-28 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
              />
              <button
                type="button"
                onClick={() => setQuestionImage('')}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                title="ছবি সরান"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* 6. PUBLISHING STATUS & ACTIONS */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-t border-slate-100 dark:border-slate-800">
          {authService.isVerifiedAdmin(user) ? (
            <div className="w-full sm:w-56">
              <PremiumSelect
                title="প্রকাশের অবস্থা"
                value={status}
                options={statusOptions}
                onChange={(val) => setStatus(val as QuestionStatus)}
                searchable={false}
                size="sm"
              />
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 flex-1 sm:justify-end">
            <button
              type="button"
              onClick={() => (onDoneEditing ? onDoneEditing() : onNavigate('question_bank'))}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPreviewMode || isTeacherInactive || isSaving}
              className="flex-1 sm:flex-initial px-6 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-700 hover:from-teal-500 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center gap-1.5 active:scale-98 transition-transform cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {isPreviewMode
                  ? 'প্রিভিউ মোড'
                  : isSaving
                  ? 'সংরক্ষণ হচ্ছে...'
                  : editQuestionData
                  ? 'আপডেট সংরক্ষণ'
                  : 'প্রশ্ন সংরক্ষণ করুন'}
              </span>
            </button>
          </div>
        </div>
      </form>

      <AdminBulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onSuccess={(count) => {
          setSuccessMessage(`অভিনন্দন! ফাইল থেকে ${count}টি প্রশ্ন সফলভাবে প্রশ্নব্যাংকে যুক্ত হয়েছে।`);
          setSavedSuccess(true);
        }}
      />
    </div>
  );
};
