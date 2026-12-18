import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Sparkles,
  Check,
  X,
  Copy,
  Eye,
  SlidersHorizontal,
  RefreshCw,
  HelpCircle,
  Layers,
  FileSpreadsheet,
  Image as ImageIcon,
  Video,
  FileText,
  Upload,
} from 'lucide-react';
import {
  MCQQuestion,
  Subject,
  Topic,
  Subtopic,
  UserProfile,
  QuestionStatus,
  QuestionDifficulty,
  QuestionExamAppearance,
} from '../../types';
import { questionBankService } from '../../services/questionBankService';
import { hierarchyService } from '../../services/hierarchyService';
import { questionQualityService } from '../../services/questionQualityService';
import { trashService } from '../../services/trashService';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { AdminBulkImportModal } from './AdminBulkImportModal';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { MathSymbolToolbar, MathTargetField, SubjectToolbarMode } from '../common/MathSymbolToolbar';
import {
  EMPTY_MULTI_DESTINATION,
  MultiDestinationSelector,
  MultiDestinationValue,
} from '../question/MultiDestinationSelector';
import { questionRoutingService } from '../../services/questionRoutingService';
import { ExamAppearancesEditor } from '../question/ExamAppearancesEditor';
import { uploadQuestionImageFile } from '../../utils/questionImageUploader';
import { CleanQuestionModal } from '../question/CleanQuestionModal';

interface AdminQuestionStudioTabProps {
  user: UserProfile | null;
  autoOpenAddModal?: boolean;
}

export const AdminQuestionStudioTab: React.FC<AdminQuestionStudioTabProps> = ({
  user,
  autoOpenAddModal,
}) => {
  const [questions, setQuestions] = useState<MCQQuestion[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);

  // Filter States
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterTopic, setFilterTopic] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterQuestionType, setFilterQuestionType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Add / Edit Modal States
  const [isModalOpen, setIsModalOpen] = useState(Boolean(autoOpenAddModal));
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<MCQQuestion | null>(null);

  const [formSubjectId, setFormSubjectId] = useState('');
  const [formTopicId, setFormTopicId] = useState('');
  const [formSubtopicId, setFormSubtopicId] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<QuestionDifficulty>('মাঝারি');
  const [formQuestionType, setFormQuestionType] = useState<'previous' | 'practice'>('previous');
  const [formExamCategory, setFormExamCategory] = useState<string>('BCS Preliminary');
  const [formExamYear, setFormExamYear] = useState<string>('২০২৪');
  const [formBcsYear, setFormBcsYear] = useState<string>('');
  const [formSource, setFormSource] = useState<string>('');
  const [formReference, setFormReference] = useState<string>('');
  const [formTagsInput, setFormTagsInput] = useState<string>('');
  const [formQuestionImage, setFormQuestionImage] = useState<string>('');
  const [formVideoSolution, setFormVideoSolution] = useState<string>('');
  const [formNotePdfRef, setFormNotePdfRef] = useState<string>('');
  const [formQuestionBn, setFormQuestionBn] = useState('');
  const [formOptions, setFormOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [formCorrectIndex, setFormCorrectIndex] = useState<number>(0);
  const [formExplanationBn, setFormExplanationBn] = useState('');
  const [formStatus, setFormStatus] = useState<QuestionStatus>('published');
  const [formMultiDest, setFormMultiDest] = useState<MultiDestinationValue>(EMPTY_MULTI_DESTINATION);
  const [formExamAppearances, setFormExamAppearances] = useState<QuestionExamAppearance[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  // Cursor refs & active target for MathSymbolToolbar
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);
  const option0InputRef = useRef<HTMLInputElement | null>(null);
  const option1InputRef = useRef<HTMLInputElement | null>(null);
  const option2InputRef = useRef<HTMLInputElement | null>(null);
  const option3InputRef = useRef<HTMLInputElement | null>(null);
  const explanationInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Permissions
  const canAdd = teamPermissionService.hasPermission(user, 'question_add');
  const canEdit = teamPermissionService.hasPermission(user, 'question_edit');
  const canDelete = teamPermissionService.hasPermission(user, 'question_delete');
  const canPublish = teamPermissionService.hasPermission(user, 'question_publish');
  const canEditAnswer = teamPermissionService.hasPermission(user, 'answer_edit');
  const canEditExplanation = teamPermissionService.hasPermission(user, 'explanation_edit');

  const loadData = () => {
    setQuestions(questionBankService.getAllQuestions());
    setSubjects(hierarchyService.getSubjects());
    setTopics(hierarchyService.getAllTopics());
    setSubtopics(hierarchyService.getAllSubtopics());
  };

  useEffect(() => {
    loadData();
    const unsub = questionBankService.subscribe(loadData);
    const unsubH = hierarchyService.subscribe(loadData);
    return () => {
      unsub();
      unsubH();
    };
  }, []);

  // Filtered Topics & Subtopics based on Subject selection in Form
  const formAvailableTopics = topics.filter((t) => !formSubjectId || t.subjectId === formSubjectId);
  const formAvailableSubtopics = subtopics.filter((s) => !formTopicId || s.topicId === formTopicId);

  const resetForm = () => {
    setEditingQuestion(null);
    setFormSubjectId(subjects[0]?.id || '');
    setFormTopicId('');
    setFormSubtopicId('');
    setFormDifficulty('মাঝারি');
    setFormQuestionType('previous');
    setFormExamCategory('BCS Preliminary');
    setFormExamYear('২০২৪');
    setFormBcsYear('');
    setFormSource('');
    setFormReference('');
    setFormTagsInput('');
    setFormQuestionImage('');
    setFormVideoSolution('');
    setFormNotePdfRef('');
    setFormQuestionBn('');
    setFormOptions(['', '', '', '']);
    setFormCorrectIndex(0);
    setFormExplanationBn('');
    setFormStatus(canPublish ? 'published' : 'pending_review');
    setFormMultiDest(EMPTY_MULTI_DESTINATION);
    setFormExamAppearances([]);
  };

  const openAddModal = () => {
    resetForm();
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = (q: MCQQuestion) => {
    setModalError('');
    setEditingQuestion(q);
    setFormSubjectId(q.subjectId || '');
    setFormTopicId(q.topicId || '');
    setFormSubtopicId(q.subtopicId || '');
    setFormDifficulty(q.difficulty || 'মাঝারি');
    setFormQuestionType(q.questionType || 'previous');
    setFormExamCategory(q.examCategory || q.examType || 'BCS Preliminary');
    setFormExamYear(q.examYear || q.year || '২০২৪');
    setFormBcsYear(q.bcsYear || q.bcsYears?.[0] || '');
    setFormSource(q.source || '');
    setFormReference(q.referenceBook || q.reference || '');
    setFormTagsInput((q.tags || []).join(', '));
    setFormQuestionImage(q.questionImage || q.imageUrl || '');
    setFormVideoSolution(q.videoSolution || '');
    setFormNotePdfRef(q.notePdfRef || '');
    setFormQuestionBn(q.questionBn || q.questionText || '');
    setFormOptions([
      q.options?.[0] || '',
      q.options?.[1] || '',
      q.options?.[2] || '',
      q.options?.[3] || '',
    ]);
    setFormCorrectIndex(q.correctOptionIndex ?? 0);
    setFormExplanationBn(q.explanationBn || q.explanation || '');
    setFormStatus(q.status || 'published');
    setFormExamAppearances(q.examAppearances || []);
    setFormMultiDest({
      questionTypes:
        q.questionTypes && q.questionTypes.length > 0
          ? q.questionTypes
          : [q.questionType || 'previous'],
      subjectIds: q.subjectIds || (q.subjectId ? [q.subjectId] : []),
      topicIds: q.topicIds || (q.topicId ? [q.topicId] : []),
      subtopicIds: q.subtopicIds || (q.subtopicId ? [q.subtopicId] : []),
      examCategories: q.examCategories || (q.examCategory ? [q.examCategory] : []),
      bcsYears: q.bcsYears || (q.bcsYear ? [q.bcsYear] : []),
      examYears: q.examYears || (q.examYear ? [q.examYear] : []),
      targetFormatIds: q.targetFormatIds || [],
      targetExamIds: q.targetExamIds || [],
    });
    setIsModalOpen(true);
  };

  // Real-time quality evaluation of current form draft
  const currentQualityReport = questionQualityService.evaluateQuestion(
    {
      id: editingQuestion?.id,
      questionBn: formQuestionBn,
      options: formOptions,
      correctOptionIndex: formCorrectIndex,
      explanationBn: formExplanationBn,
    },
    questions
  );

  // Save / Update Form Submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;

    if (currentQualityReport.issues.some((i) => i.type === 'error')) {
      const msg = 'প্রশ্নে মৌলিক ত্রুটি রয়েছে। অনুগ্রহ করে লাল চিহ্নিত ত্রুটিগুলো সমাধান করুন।';
      setModalError(msg);
      setActionError(msg);
      return;
    }

    setSaving(true);
    setModalError('');
    setActionError('');
    setActionSuccess('');
    try {
      const finalStatus: QuestionStatus = canPublish
        ? formStatus
        : 'pending_review';

      const mergedQuestionTypes = Array.from(
        new Set<'previous' | 'practice'>([formQuestionType, ...(formMultiDest.questionTypes || [])])
      );
      const mergedSubjectIds = Array.from(new Set([formSubjectId, ...formMultiDest.subjectIds].filter(Boolean)));
      const mergedTopicIds = Array.from(new Set([formTopicId, ...formMultiDest.topicIds].filter(Boolean)));
      const mergedSubtopicIds = Array.from(new Set([formSubtopicId, ...formMultiDest.subtopicIds].filter(Boolean)));
      const mergedExamCategories = Array.from(new Set([formExamCategory, ...formMultiDest.examCategories].filter(Boolean)));
      const mergedBcsYears = Array.from(new Set([formBcsYear.trim(), ...formMultiDest.bcsYears].filter(Boolean)));
      const mergedExamYears = Array.from(new Set([formExamYear.trim(), ...formMultiDest.examYears].filter(Boolean)));
      const parsedTags = formTagsInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      if (editingQuestion) {
        if (!canEdit) {
          throw new Error('আপনার একাউন্টে প্রশ্ন সম্পাদনা (question_edit) পারমিশন নেই।');
        }

        const updated = await questionBankService.updateQuestionAsync(editingQuestion.id, {
          subjectId: formSubjectId,
          subjectIds: mergedSubjectIds,
          topicId: formTopicId,
          topicIds: mergedTopicIds,
          subtopicId: formSubtopicId,
          subtopicIds: mergedSubtopicIds,
          difficulty: formDifficulty,
          questionType: formQuestionType,
          questionTypes: mergedQuestionTypes,
          examCategory: formExamCategory,
          examCategories: mergedExamCategories,
          examNames: mergedExamCategories,
          examTypes: mergedExamCategories,
          bcsYear: formBcsYear.trim() || mergedBcsYears[0] || editingQuestion.bcsYear,
          bcsYears: mergedBcsYears,
          examYear: formExamYear.trim() || mergedExamYears[0] || editingQuestion.examYear,
          examYears: mergedExamYears,
          examAppearances: formExamAppearances.length > 0 ? formExamAppearances : undefined,
          targetFormatIds: formMultiDest.targetFormatIds,
          targetExamIds: formMultiDest.targetExamIds,
          source: formSource.trim(),
          reference: formReference.trim() || undefined,
          referenceBook: formReference.trim() || undefined,
          tags: parsedTags,
          questionImage: formQuestionImage.trim() || undefined,
          videoSolution: formVideoSolution.trim() || undefined,
          notePdfRef: formNotePdfRef.trim() || undefined,
          questionBn: formQuestionBn,
          questionText: formQuestionBn,
          options: formOptions,
          correctOptionIndex: formCorrectIndex,
          explanationBn: formExplanationBn,
          explanation: formExplanationBn,
          status: finalStatus,
        });

        if (updated) {
          await questionRoutingService.syncQuestionToDestinations(
            updated,
            editingQuestion.targetFormatIds || [],
            editingQuestion.targetExamIds || []
          );
        }

        adminService.logAction(
          user.id,
          user.name,
          'question_status_changed',
          'question',
          editingQuestion.id,
          `প্রশ্ন সম্পাদনা সম্পন্ন হয়েছে: "${formQuestionBn}"`,
          formQuestionBn
        );

        teamPermissionService.recordActivity(user, `Edited question: ${formQuestionBn.slice(0, 30)}...`);
        setActionSuccess('প্রশ্নটি এবং এর সব নির্ধারিত সেকশন সফলভাবে আপডেট করা হয়েছে।');
      } else {
        if (!canAdd) {
          throw new Error('আপনার একাউন্টে প্রশ্ন তৈরি (question_add) পারমিশন নেই।');
        }

        const newQ = await questionBankService.addQuestionAsync(
          {
            subjectId: formSubjectId,
            subjectIds: mergedSubjectIds,
            topicId: formTopicId,
            topicIds: mergedTopicIds,
            subtopicId: formSubtopicId,
            subtopicIds: mergedSubtopicIds,
            difficulty: formDifficulty,
            questionType: formQuestionType,
            questionTypes: mergedQuestionTypes,
            examCategory: formExamCategory,
            examCategories: mergedExamCategories,
            examNames: mergedExamCategories,
            examTypes: mergedExamCategories,
            bcsYear: formBcsYear.trim() || mergedBcsYears[0],
            bcsYears: mergedBcsYears,
            examYear: formExamYear.trim() || mergedExamYears[0],
            examYears: mergedExamYears,
            examAppearances: formExamAppearances.length > 0 ? formExamAppearances : undefined,
            targetFormatIds: formMultiDest.targetFormatIds,
            targetExamIds: formMultiDest.targetExamIds,
            source: formSource.trim(),
            reference: formReference.trim() || undefined,
            referenceBook: formReference.trim() || undefined,
            tags: parsedTags,
            questionImage: formQuestionImage.trim() || undefined,
            videoSolution: formVideoSolution.trim() || undefined,
            notePdfRef: formNotePdfRef.trim() || undefined,
            questionBn: formQuestionBn,
            questionText: formQuestionBn,
            options: formOptions,
            correctOptionIndex: formCorrectIndex,
            explanationBn: formExplanationBn,
            explanation: formExplanationBn,
            status: finalStatus,
          },
          user.role || 'admin',
          user.name || 'Admin'
        );

        const syncSummary = await questionRoutingService.syncQuestionToDestinations(newQ);

        adminService.logAction(
          user.id,
          user.name,
          'question_created',
          'question',
          newQ.id,
          `নতুন প্রশ্ন তৈরি করা হয়েছে: "${formQuestionBn}" (স্ট্যাটাস: ${finalStatus})`,
          formQuestionBn
        );

        teamPermissionService.recordActivity(user, `Created question: ${formQuestionBn.slice(0, 30)}...`);
        setActionSuccess(
          canPublish
            ? syncSummary.syncedFormats > 0 || syncSummary.syncedExams > 0
              ? `প্রশ্নটি প্রকাশিত হয়েছে এবং ${syncSummary.syncedFormats}টি সেকশন ও ${syncSummary.syncedExams}টি পরীক্ষায় যুক্ত হয়েছে।`
              : 'প্রশ্নটি সফলভাবে তৈরি ও লাইভ প্রকাশ করা হয়েছে।'
            : 'প্রশ্নটি তৈরি হয়েছে এবং রিভিউ ও অনুমোদনের জন্য কিউ-তে জমা রয়েছে।'
        );
      }

      setIsModalOpen(false);
      resetForm();
    } catch (err: any) {
      const msg = err?.message || 'প্রশ্ন সংরক্ষণ ব্যর্থ হয়েছে।';
      setModalError(msg);
      setActionError(msg);
    } finally {
      setSaving(false);
    }
  };

  // Soft Delete to Trash
  const handleDeleteToTrash = async (q: MCQQuestion) => {
    if (!user) return;
    if (!canDelete) {
      setActionError('আপনার একাউন্টে প্রশ্ন মোছার (question_delete) পারমিশন নেই।');
      return;
    }

    if (
      !window.confirm(
        `আপনি কি "${q.questionBn}" প্রশ্নটি রিসাইকেল বিন / ট্র্যাশে পাঠাতে চান? এটি পরবর্তীতে ট্র্যাশ থেকে রিস্টোর করা যাবে।`
      )
    ) {
      return;
    }

    try {
      // 1. Save in Trash repository
      await trashService.moveToTrash(
        'question',
        q.id,
        q.questionBn,
        q,
        user,
        'Question deleted from Question Bank Studio'
      );

      // 2. Remove from active Question Bank & persist
      await questionBankService.deleteQuestionAsync(q.id);

      setActionSuccess(`প্রশ্নটি রিসাইকেল বিন / ট্র্যাশে পাঠানো হয়েছে।`);
    } catch (err: any) {
      setActionError(err.message || 'প্রশ্ন মুছতে সমস্যা হয়েছে।');
    }
  };

  // Filter Logic (supports multi-destination arrays)
  const filteredQuestions = questions.filter((q) => {
    if (
      filterQuestionType !== 'all' &&
      q.questionType !== filterQuestionType &&
      !q.questionTypes?.includes(filterQuestionType as 'previous' | 'practice')
    ) {
      return false;
    }
    if (filterSubject !== 'all' && q.subjectId !== filterSubject && !q.subjectIds?.includes(filterSubject)) {
      return false;
    }
    if (
      filterTopic !== 'all' &&
      q.topicId !== filterTopic &&
      q.chapterId !== filterTopic &&
      !q.topicIds?.includes(filterTopic)
    ) {
      return false;
    }
    if (filterStatus !== 'all' && q.status !== filterStatus) return false;
    if (filterDifficulty !== 'all' && q.difficulty !== filterDifficulty) return false;
    if (searchQuery) {
      const cleanQ = searchQuery.toLowerCase();
      const matchText = (q.questionBn || '').toLowerCase().includes(cleanQ);
      const matchOpts = (q.options || []).some((o: any) => String(o || '').toLowerCase().includes(cleanQ));
      const matchTags = [
        ...(q.tags || []),
        ...(q.examCategories || []),
        ...(q.bcsYears || []),
        ...(q.examYears || []),
        q.source || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(cleanQ);
      if (!matchText && !matchOpts && !matchTags) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Main Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              QUESTION BANK STUDIO
            </span>
            <span className="text-xs text-slate-500">
              মোট প্রশ্ন: {questions.length}টি
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            Hasib Learn প্রশ্ন ব্যাংক ও কনটেন্ট স্টুডিও
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            KaTeX সমীকরণ সাপোর্ট, AI জেনারেটর অ্যাসিস্ট্যান্ট, ৪টি অপশন ও স্বয়ংক্রিয় কোয়ালিটি চেকার দিয়ে নির্ভুল প্রশ্ন তৈরি করুন।
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {canAdd && (
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>বাল্ক আপলোড (Excel/CSV)</span>
            </button>
          )}

          {canAdd && (
            <button
              onClick={openAddModal}
              className="w-full sm:w-auto px-4 sm:px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন প্রশ্ন যুক্ত করুন</span>
            </button>
          )}
        </div>
      </div>

      {/* Question Database Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট প্রশ্ন</span>
            <BookOpen className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {questions.length} টি
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">MCQ প্রশ্ন ব্যাংক</span>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>বিষয় কভারেজ</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {subjects.length} বিষয়
          </p>
          <span className="text-[10px] text-slate-400">{topics.length} টপিক</span>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>বিগত প্রশ্ন</span>
            <BookOpen className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl font-bold text-indigo-600 mt-1">
            {questions.filter((q) => q.questionType === 'previous').length} টি
          </p>
          <span className="text-[10px] text-indigo-500 font-medium">পূর্ববর্তী পরীক্ষা</span>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>প্র্যাকটিস প্রশ্ন</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {questions.filter((q) => q.questionType !== 'previous').length} টি
          </p>
          <span className="text-[10px] text-amber-500 font-medium">মডেল টেস্ট</span>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>পেন্ডিং রিভিউ</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold text-rose-600 mt-1">
            {questions.filter((q) => q.status === 'pending_review').length} টি
          </p>
          <span className="text-[10px] text-rose-500 font-bold">অনুমোদন অপেক্ষমান</span>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>প্রকাশিত (Live)</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {questions.filter((q) => q.status === 'published').length} টি
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">শিক্ষার্থীদের জন্য উন্মুক্ত</span>
        </div>
      </div>

      {/* Global Alerts */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1 shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1 shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="প্রশ্নের টেক্সট বা অপশন দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="w-full sm:w-48 shrink-0">
          <PremiumSelect
            title="প্রশ্নের ধরন ফিল্টার"
            value={filterQuestionType}
            onChange={(val) => setFilterQuestionType(String(val))}
            options={[
              { value: 'all', label: 'সকল ধরন (All Types)' },
              { value: 'previous', label: 'বিগত পরীক্ষা (Previous)' },
              { value: 'practice', label: 'মডেল অনুশীলন (Practice)' },
            ]}
            size="sm"
            searchable={false}
          />
        </div>

        <div className="w-full sm:w-48 shrink-0">
          <PremiumSelect
            title="বিষয় নির্বাচন করুন"
            value={filterSubject}
            onChange={(val) => {
              setFilterSubject(String(val));
              setFilterTopic('all');
            }}
            options={[
              { value: 'all', label: 'সকল বিষয় (All Subjects)' },
              ...subjects.map((s) => ({
                value: s.id,
                label: s.nameBn,
                labelEn: s.nameEn,
              })),
            ]}
            size="sm"
            searchable={subjects.length > 5}
          />
        </div>

        <div className="w-full sm:w-48 shrink-0">
          <PremiumSelect
            title="স্ট্যাটাস ফিল্টার"
            value={filterStatus}
            onChange={(val) => setFilterStatus(String(val))}
            options={[
              { value: 'all', label: 'সকল স্ট্যাটাস (All Status)' },
              { value: 'published', label: 'প্রকাশিত (Published)' },
              { value: 'pending_review', label: 'পেন্ডিং রিভিউ (Pending)' },
              { value: 'draft', label: 'ড্রাফট (Draft)' },
              { value: 'rejected', label: 'প্রত্যাখ্যাত (Rejected)' },
              { value: 'unpublished', label: 'অপ্রকাশিত (Unpublished)' },
            ]}
            size="sm"
            searchable={false}
          />
        </div>

        <div className="w-full sm:w-44 shrink-0">
          <PremiumSelect
            title="কঠিনতা ফিল্টার"
            value={filterDifficulty}
            onChange={(val) => setFilterDifficulty(String(val))}
            options={[
              { value: 'all', label: 'সকল কঠিনতা (All Levels)' },
              { value: 'সহজ', label: 'সহজ (Easy)' },
              { value: 'মাঝারি', label: 'মাঝারি (Medium)' },
              { value: 'কঠিন', label: 'কঠিন (Hard)' },
            ]}
            size="sm"
            searchable={false}
          />
        </div>
      </div>

      {/* Questions Table / List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            ফিল্টারকৃত প্রশ্ন ({filteredQuestions.length}টি)
          </span>
          <span className="text-[10px] sm:text-[11px] text-slate-500">
            ডিলিট করলে রিসাইকেল বিনে চলে যাবে
          </span>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-slate-500 text-xs">
            কোনো প্রশ্ন পাওয়া যায়নি। ফিল্টার রিসেট করুন অথবা নতুন প্রশ্ন যুক্ত করুন।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredQuestions.map((q, index) => {
              const quality = questionQualityService.evaluateQuestion(q, questions);
              const subjectObj = subjects.find((s) => s.id === q.subjectId);
              const topicObj = topics.find((t) => t.id === q.topicId);

              return (
                <div
                  key={q.id}
                  className="p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0 w-full">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-xs font-mono text-slate-400">#{index + 1}</span>
                      {q.questionType === 'practice' ? (
                        <span className="text-[10px] bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 px-2 py-0.5 rounded-md font-bold">
                          মডেল অনুশীলন
                        </span>
                      ) : (
                        <span className="text-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 px-2 py-0.5 rounded-md font-bold">
                          বিগত পরীক্ষা {q.bcsYear ? `(${q.bcsYear})` : q.source ? `(${q.source})` : ''}
                        </span>
                      )}
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-semibold">
                        {subjectObj?.nameBn || 'বিষয়'}
                      </span>
                      {topicObj && (
                        <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md font-medium">
                          {topicObj.nameBn}
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          q.status === 'published'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : q.status === 'pending_review'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {q.status}
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md">
                        {q.difficulty}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                          quality.score >= 85
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}
                      >
                        গুণমান: {quality.score}%
                      </span>
                      {questionRoutingService.summarizeDestinations(q).map((badge, bIdx) => (
                        <span
                          key={bIdx}
                          className="text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 px-2 py-0.5 rounded-md font-bold"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-relaxed break-words">
                      {q.questionBn || q.questionText}
                    </p>
                    {((q.examAppearances && q.examAppearances.length > 0) || q.referenceBook || q.reference) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        {(q.examAppearances || []).map((app, aIdx) => (
                          <span key={aIdx} className="font-semibold text-amber-700 dark:text-amber-300">
                            {app.examName} · {app.year}
                            {app.boardOrSet ? ` (${app.boardOrSet})` : ''}
                          </span>
                        ))}
                        {(q.referenceBook || q.reference) && (
                          <span className="text-slate-500 dark:text-slate-400">
                            · সূত্র: {q.referenceBook || q.reference}
                          </span>
                        )}
                      </div>
                    )}

                    {/* 4 options mini view */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-1.5 text-[11px] pt-1">
                      {q.options?.map((opt, oIdx) => (
                        <span
                          key={oIdx}
                          className={`px-2 py-1 rounded-md border truncate ${
                            q.correctOptionIndex === oIdx
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-200 font-bold'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                          title={opt}
                        >
                          {['(ক)', '(খ)', '(গ)', '(ঘ)'][oIdx]} {opt}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                    {canEdit && (
                      <button
                        onClick={() => openEditModal(q)}
                        title="সম্পাদনা করুন"
                        className="p-2 text-slate-600 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => handleDeleteToTrash(q)}
                        title="রিসাইকেল বিনে স্থানান্তর করুন"
                        className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal (Clean Minimal Format) */}
      <CleanQuestionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        user={user}
        editMcqQuestion={editingQuestion}
        onSaved={({ message }) => {
          setActionSuccess(message);
          loadData();
        }}
      />

      {/* Bulk Excel / CSV Import Modal */}
      <AdminBulkImportModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onSuccess={(count) => {
          setActionSuccess(`অভিনন্দন! সফলভাবে ${count}টি প্রশ্ন বাল্ক আপলোডের মাধ্যমে যুক্ত করা হয়েছে।`);
          loadData();
        }}
      />
    </div>
  );
};
