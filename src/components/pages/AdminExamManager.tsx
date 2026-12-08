import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Copy,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Filter,
  Sliders,
  Calendar,
  AlertCircle,
  Download,
  Users,
  CheckSquare,
  Square,
  HelpCircle,
  BookOpen,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Check,
  ShieldCheck,
  Zap,
  Play,
  Pause,
  Ban,
} from 'lucide-react';
import {
  Exam,
  ExamType,
  ExamStatus,
  MCQQuestion,
  Subject,
  Topic,
  Subtopic,
  UserProfile,
  ExamSubmission,
  ScreenType,
} from '../../types';
import { examService } from '../../services/examService';
import { adminService } from '../../services/adminService';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { Button } from '../common/Button';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { GlobalExamCard } from '../common/GlobalExamCard';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';

interface AdminExamManagerProps {
  currentUser?: UserProfile | null;
  user?: UserProfile | null;
  onTakeExam?: (exam: Exam) => void;
  onNavigate?: (screen: ScreenType) => void;
}

export const AdminExamManager: React.FC<AdminExamManagerProps> = ({
  currentUser,
  user,
  onTakeExam,
  onNavigate,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'admin_exam_manager',
      pageTitleBn: 'পরীক্ষা ও মডেল টেস্ট কন্ট্রোল',
      pageType: 'admin',
    },
    {
      pageTitleBn: 'পরীক্ষা ও মডেল টেস্ট কন্ট্রোল',
      pageType: 'admin',
    }
  );

  const activeUser = currentUser || user;
  const [exams, setExams] = useState<Exam[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<ExamType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ExamStatus | 'all'>('all');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending_approval' | 'approved' | 'rejected' | 'teacher_created'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [isManualSelectorOpen, setIsManualSelectorOpen] = useState(false);
  const [submissionsModalExam, setSubmissionsModalExam] = useState<Exam | null>(null);
  const [submissionsList, setSubmissionsList] = useState<ExamSubmission[]>([]);
  const [submissionsAnalytics, setSubmissionsAnalytics] = useState<{
    totalSubmitted: number;
    passedCount: number;
    passRate: number;
    highestScore: number;
    lowestScore: number;
    avgScore: number;
    activeAttemptsCount: number;
  } | null>(null);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [rejectModalExam, setRejectModalExam] = useState<Exam | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [scheduleModalExam, setScheduleModalExam] = useState<Exam | null>(null);
  const [scheduleStartAt, setScheduleStartAt] = useState('');
  const [scheduleEndAt, setScheduleEndAt] = useState('');
  const [controllingExamId, setControllingExamId] = useState<string | null>(null);
  const [controlFeedback, setControlFeedback] = useState<{ ok?: string; err?: string }>({});
  const [savingExam, setSavingExam] = useState(false);
  const [modalError, setModalError] = useState('');

  // Hierarchy
  const subjects = hierarchyService.getSubjects();

  // Form State
  const [examForm, setExamForm] = useState({
    titleBn: '',
    descriptionBn: '',
    category: 'model_test' as ExamType,
    subjectId: '',
    topicId: '',
    subtopicId: '',
    durationMinutes: 15,
    totalQuestions: 10,
    marksPerQuestion: 1,
    negativeMark: 0.25,
    passMarks: 5,
    startAt: '',
    endAt: '',
    randomizeQuestions: true,
    randomizeOptions: false,
    status: 'published' as ExamStatus,
    leaderboardEnabled: true,
    tagBn: '',
    selectionMode: 'automatic' as 'manual' | 'automatic',
    autoDifficulty: 'all',
    selectedQuestionIds: [] as string[],
  });

  // Manual Question Bank Selector State
  const [manualSearch, setManualSearch] = useState('');
  const [manualSubjectFilter, setManualSubjectFilter] = useState('all');
  const [availableBankQuestions, setAvailableBankQuestions] = useState<MCQQuestion[]>([]);

  const loadExams = () => {
    const list = examService.getAllExams(activeUser?.role || 'admin');
    setExams(list);
  };

  useEffect(() => {
    loadExams();
    examService.syncAdminExamsFromBackend().then(() => loadExams()).catch(() => {});
    const unsub = examService.subscribe(loadExams);
    return unsub;
  }, [activeUser]);

  // Handle Form Subject / Topic Changes
  const formTopics = examForm.subjectId ? hierarchyService.getTopics(examForm.subjectId) : [];
  const formSubtopics = examForm.topicId ? hierarchyService.getSubtopics(examForm.topicId) : [];

  // Open Create Form
  const handleOpenCreate = () => {
    setEditingExam(null);
    setModalError('');
    setExamForm({
      titleBn: '',
      descriptionBn: '',
      category: 'model_test',
      subjectId: subjects[0]?.id || '',
      topicId: '',
      subtopicId: '',
      durationMinutes: 15,
      totalQuestions: 10,
      marksPerQuestion: 1,
      negativeMark: 0.25,
      passMarks: 5,
      startAt: new Date().toISOString().slice(0, 16),
      endAt: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16),
      randomizeQuestions: true,
      randomizeOptions: false,
      status: 'published',
      leaderboardEnabled: true,
      tagBn: 'মডেল টেস্ট',
      selectionMode: 'automatic',
      autoDifficulty: 'all',
      selectedQuestionIds: [],
    });
    setIsCreateModalOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (exam: Exam) => {
    setEditingExam(exam);
    setModalError('');
    setExamForm({
      titleBn: exam.titleBn,
      descriptionBn: exam.descriptionBn || '',
      category: exam.category,
      subjectId: exam.subjectId || '',
      topicId: exam.topicId || '',
      subtopicId: exam.subtopicId || '',
      durationMinutes: exam.durationMinutes,
      totalQuestions: exam.totalQuestions || 10,
      marksPerQuestion: exam.marksPerQuestion || 1,
      negativeMark: exam.negativeMark !== undefined ? exam.negativeMark : (exam.negativeMarking ?? 0.25),
      passMarks: exam.passMarks || 5,
      startAt: exam.startAt ? exam.startAt.slice(0, 16) : '',
      endAt: exam.endAt ? exam.endAt.slice(0, 16) : '',
      randomizeQuestions: exam.randomizeQuestions ?? true,
      randomizeOptions: exam.randomizeOptions ?? false,
      status: exam.status || 'published',
      leaderboardEnabled: exam.leaderboardEnabled ?? true,
      tagBn: exam.tagBn || '',
      selectionMode: exam.questionIds && exam.questionIds.length > 0 ? 'manual' : 'automatic',
      autoDifficulty: 'all',
      selectedQuestionIds: exam.questionIds || [],
    });
    setIsCreateModalOpen(true);
  };

  // Save Exam Form
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examForm.titleBn.trim() || savingExam) return;

    setSavingExam(true);
    setModalError('');
    setControlFeedback({});
    try {
      if (editingExam) {
        await examService.updateExamAsync(editingExam.id, {
          titleBn: examForm.titleBn,
          descriptionBn: examForm.descriptionBn,
          category: examForm.category,
          subjectId: examForm.subjectId,
          subjectNameBn: hierarchyService.getSubjectById(examForm.subjectId)?.nameBn,
          topicId: examForm.topicId || undefined,
          topicNameBn: hierarchyService.getTopicById(examForm.topicId || '')?.nameBn,
          subtopicId: examForm.subtopicId || undefined,
          subtopicNameBn: hierarchyService.getSubtopicById(examForm.subtopicId || '')?.nameBn,
          durationMinutes: examForm.durationMinutes,
          durationSeconds: examForm.durationMinutes * 60,
          totalQuestions: examForm.selectionMode === 'manual' ? examForm.selectedQuestionIds.length : examForm.totalQuestions,
          marksPerQuestion: examForm.marksPerQuestion,
          totalMarks: (examForm.selectionMode === 'manual' ? examForm.selectedQuestionIds.length : examForm.totalQuestions) * examForm.marksPerQuestion,
          negativeMark: examForm.negativeMark,
          negativeMarking: examForm.negativeMark,
          passMarks: examForm.passMarks,
          passingMarks: examForm.passMarks,
          startAt: examForm.startAt,
          endAt: examForm.endAt,
          randomizeQuestions: examForm.randomizeQuestions,
          randomizeOptions: examForm.randomizeOptions,
          status: examForm.status,
          leaderboardEnabled: examForm.leaderboardEnabled,
          tagBn: examForm.tagBn,
          questionIds: examForm.selectionMode === 'manual' ? examForm.selectedQuestionIds : undefined,
        });
        setControlFeedback({ ok: 'পরীক্ষাটি সফলভাবে আপডেট ও সংরক্ষণ করা হয়েছে।' });
      } else {
        await examService.createExamAsync(
          {
            titleBn: examForm.titleBn,
            descriptionBn: examForm.descriptionBn,
            category: examForm.category,
            subjectId: examForm.subjectId,
            topicId: examForm.topicId || undefined,
            subtopicId: examForm.subtopicId || undefined,
            durationMinutes: examForm.durationMinutes,
            totalQuestions: examForm.totalQuestions,
            marksPerQuestion: examForm.marksPerQuestion,
            negativeMark: examForm.negativeMark,
            negativeMarking: examForm.negativeMark,
            passMarks: examForm.passMarks,
            passingMarks: examForm.passMarks,
            startAt: examForm.startAt,
            endAt: examForm.endAt,
            randomizeQuestions: examForm.randomizeQuestions,
            randomizeOptions: examForm.randomizeOptions,
            status: examForm.status,
            leaderboardEnabled: examForm.leaderboardEnabled,
            tagBn: examForm.tagBn,
            selectionMode: examForm.selectionMode,
            autoDifficulty: examForm.autoDifficulty,
            questionIds: examForm.selectedQuestionIds,
          },
          currentUser?.role || 'admin',
          currentUser?.id || 'admin_hasib'
        );
        setControlFeedback({ ok: 'নতুন পরীক্ষাটি সফলভাবে তৈরি ও সংরক্ষণ করা হয়েছে।' });
      }

      setIsCreateModalOpen(false);
      loadExams();
    } catch (err: any) {
      setModalError(err?.message || 'পরীক্ষা সার্ভারে সংরক্ষণ করতে সমস্যা হয়েছে।');
    } finally {
      setSavingExam(false);
    }
  };

  // Open Manual Question Selector
  const handleOpenManualSelector = () => {
    const published = questionBankService.getQuestions({ status: 'published' });
    setAvailableBankQuestions(published);
    setIsManualSelectorOpen(true);
  };

  const toggleManualQuestionSelection = (qId: string) => {
    setExamForm((prev) => {
      const exists = prev.selectedQuestionIds.includes(qId);
      const updated = exists
        ? prev.selectedQuestionIds.filter((id) => id !== qId)
        : [...prev.selectedQuestionIds, qId];
      return {
        ...prev,
        selectedQuestionIds: updated,
        totalQuestions: updated.length,
      };
    });
  };

  // Duplicate Exam
  const handleDuplicate = async (id: string) => {
    setControlFeedback({});
    try {
      await examService.duplicateExamAsync(id);
      loadExams();
      setControlFeedback({ ok: 'পরীক্ষাটি সফলভাবে ডুপ্লিকেট করা হয়েছে।' });
    } catch (err: any) {
      setControlFeedback({ err: err?.message || 'পরীক্ষা ডুপ্লিকেট করা ব্যর্থ হয়েছে।' });
    }
  };

  // Delete Exam
  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`আপনি কি "${title}" পরীক্ষাটি মুছে ফেলতে চান?`)) return;
    setControlFeedback({});
    try {
      await examService.deleteExamAsync(id);
      loadExams();
      setControlFeedback({ ok: `"${title}" সফলভাবে মুছে ফেলা হয়েছে।` });
    } catch (err: any) {
      setControlFeedback({ err: err?.message || 'পরীক্ষা মুছে ফেলা ব্যর্থ হয়েছে।' });
    }
  };

  // Status Toggle
  const handleStatusChange = async (id: string, status: ExamStatus) => {
    setControlFeedback({});
    try {
      await examService.changeExamStatusAsync(id, status);
      loadExams();
      setControlFeedback({ ok: 'পরীক্ষার স্ট্যাটাস সফলভাবে আপডেট হয়েছে।' });
    } catch (err: any) {
      setControlFeedback({ err: err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' });
    }
  };

  const handleReviewExam = async (
    examId: string,
    action: 'approve' | 'reject' | 'publish' | 'unpublish' | 'toggle_direct_publish',
    options?: { adminReviewNote?: string; directPublishAllowed?: boolean }
  ) => {
    setControlFeedback({});
    try {
      await examService.reviewExamByAdminAsync(examId, action, options);
      loadExams();
      setControlFeedback({ ok: 'পরীক্ষার অনুমোদন/প্রকাশনা সফলভাবে আপডেট হয়েছে।' });
    } catch (err: any) {
      setControlFeedback({ err: err?.message || 'রিভিউ আপডেট ব্যর্থ হয়েছে।' });
    }
  };

  const handleControlExam = async (
    examId: string,
    action: 'start' | 'stop' | 'cancel' | 'schedule',
    payload?: { startAt?: string; endAt?: string }
  ) => {
    setControllingExamId(examId);
    setControlFeedback({});
    try {
      const res = await adminService.controlExam(examId, action, payload);
      await examService.syncAdminExamsFromBackend();
      loadExams();
      setControlFeedback({ ok: res?.message || 'পরীক্ষার অবস্থা সফলভাবে আপডেট হয়েছে।' });
    } catch (err: any) {
      setControlFeedback({ err: err?.message || 'পরীক্ষা নিয়ন্ত্রণ ব্যর্থ হয়েছে।' });
    } finally {
      setControllingExamId(null);
    }
  };

  // View Participants / Submissions
  const handleViewSubmissions = async (exam: Exam) => {
    setSubmissionsModalExam(exam);
    setSubmissionsLoading(true);
    setSubmissionsAnalytics(null);
    try {
      const data = await adminService.fetchExamParticipants(exam.id);
      setSubmissionsList(data.submissions || []);
      setSubmissionsAnalytics({
        totalSubmitted: Number(data.analytics?.totalSubmitted ?? (data.submissions || []).length),
        passedCount: Number(data.analytics?.passedCount ?? 0),
        passRate: Number(data.analytics?.passRate ?? 0),
        highestScore: Number(data.analytics?.highestScore ?? 0),
        lowestScore: Number(data.analytics?.lowestScore ?? 0),
        avgScore: Number(data.analytics?.avgScore ?? 0),
        activeAttemptsCount: Number(data.activeAttemptsCount ?? 0),
      });
    } catch {
      const results = await examService.fetchExamResultsAsync(exam.id);
      setSubmissionsList(results);
      const passedCount = results.filter((r) => r.isPassed).length;
      const scores = results.map((r) => Number(r.score) || 0);
      setSubmissionsAnalytics({
        totalSubmitted: results.length,
        passedCount,
        passRate: results.length > 0 ? Math.round((passedCount / results.length) * 100) : 0,
        highestScore: scores.length > 0 ? Math.max(...scores) : 0,
        lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
        avgScore: scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0,
        activeAttemptsCount: 0,
      });
    } finally {
      setSubmissionsLoading(false);
    }
  };

  // Export Exam Data
  const handleExport = (id: string, title: string) => {
    const data = examService.exportExamData(id);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}_exam.json`;
    a.click();
  };

  const pendingApprovalCount = exams.filter((e) => e.approvalStatus === 'pending_approval').length;

  // Filtered List
  const filteredExams = exams.filter((e) => {
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (approvalFilter === 'pending_approval' && e.approvalStatus !== 'pending_approval') return false;
    if (approvalFilter === 'approved' && e.approvalStatus && e.approvalStatus !== 'approved') return false;
    if (approvalFilter === 'rejected' && e.approvalStatus !== 'rejected') return false;
    if (approvalFilter === 'teacher_created' && e.creatorRole !== 'teacher') return false;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      return (
        e.titleBn.toLowerCase().includes(query) ||
        (e.subjectNameBn && e.subjectNameBn.toLowerCase().includes(query)) ||
        (e.creatorName && e.creatorName.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const getStatusBadge = (status?: ExamStatus) => {
    switch (status) {
      case 'published':
        return <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">✓ প্রকাশিত (Published)</span>;
      case 'scheduled':
        return <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px] border border-blue-200">⏱ সময় নির্ধারিত (Scheduled)</span>;
      case 'archived':
        return <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-[10px] border border-slate-200">📁 সংরক্ষিত (Archived)</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200">✎ ড্রাফট (Draft)</span>;
    }
  };

  const examStats = examService.getExamStats();

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <EditableElement
              elementKey="admin_exam_manager_header"
              titleBn="পরীক্ষা কন্ট্রোল সেন্টার হেডার"
              type="text"
              initialData={{
                titleBn: 'Hasib Learn পরীক্ষা ও মডেল টেস্ট কন্ট্রোল সেন্টার',
                subtitleBn: 'সকল ক্যাটাগরির পরীক্ষা তৈরি, প্রশ্ন ব্যাংক থেকে লিংক, সময়সূচি ও লাইভ স্ট্যাটাস নিয়ন্ত্রণ করুন।',
                icon: 'BookOpen',
              }}
            >
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 shrink-0" />
                  <span className="truncate">Hasib Learn পরীক্ষা ও মডেল টেস্ট কন্ট্রোল সেন্টার</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 break-words">
                  সকল ক্যাটাগরির পরীক্ষা তৈরি, প্রশ্ন ব্যাংক থেকে লিংক, সময়সূচি ও লাইভ স্ট্যাটাস নিয়ন্ত্রণ করুন।
                </p>
              </div>
            </EditableElement>
          </div>

          <EditableElement
            elementKey="admin_exam_create_btn"
            titleBn="নতুন পরীক্ষা তৈরি বাটন"
            type="ui_config"
            initialData={{ titleBn: 'নতুন পরীক্ষা তৈরি করুন', icon: 'Plus' }}
          >
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={handleOpenCreate}
              className="font-bold text-xs bg-blue-600 hover:bg-blue-700 shadow-xs self-start sm:self-auto w-full sm:w-auto justify-center"
            >
              নতুন পরীক্ষা তৈরি করুন
            </Button>
          </EditableElement>
        </div>

        {/* Real-time Exam Statistics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70">
            <span className="text-[10px] text-slate-500 font-semibold block">মোট পরীক্ষা</span>
            <span className="text-base font-bold text-slate-900">{exams.length} টি</span>
          </div>

          <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
            <span className="text-[10px] text-emerald-700 font-semibold block">লাইভ / প্রকাশিত</span>
            <span className="text-base font-bold text-emerald-700">
              {exams.filter((e) => e.status === 'published').length} টি
            </span>
          </div>

          <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-100">
            <span className="text-[10px] text-blue-700 font-semibold block">আসন্ন / শিডিউলড</span>
            <span className="text-base font-bold text-blue-700">
              {exams.filter((e) => e.status === 'scheduled').length} টি
            </span>
          </div>

          <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100">
            <span className="text-[10px] text-amber-700 font-semibold block">ড্রাফট পরীক্ষা</span>
            <span className="text-base font-bold text-amber-700">
              {exams.filter((e) => e.status === 'draft').length} টি
            </span>
          </div>

          <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-100">
            <span className="text-[10px] text-purple-700 font-semibold block">মোট অংশগ্রহণ</span>
            <span className="text-base font-bold text-purple-700">
              {examStats.totalSubmissions} বার
            </span>
          </div>

          <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
            <span className="text-[10px] text-rose-700 font-semibold block">গড় পাস রেট</span>
            <span className="text-base font-bold text-rose-700">
              {examStats.passRate}%
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200 min-w-0">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="পরীক্ষার নাম দিয়ে খুঁজুন..."
              className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 outline-none"
            />
          </div>

          <div className="w-full min-w-0">
            <PremiumSelect
              title="ক্যাটাগরি ফিল্টার"
              value={categoryFilter}
              onChange={(val) => setCategoryFilter(val as any)}
              options={[
                { value: 'all', label: 'সকল ক্যাটাগরি (All Categories)' },
                { value: 'model_test', label: 'মডেল টেস্ট' },
                { value: 'full_mock_test', label: 'পূর্ণাঙ্গ মক টেস্ট' },
                { value: 'subject_exam', label: 'বিষয়ভিত্তিক পরীক্ষা' },
                { value: 'topic_exam', label: 'টপিকভিত্তিক পরীক্ষা' },
                { value: 'subtopic_exam', label: 'সাবটপিক কুইজ' },
                { value: 'previous_year_exam', label: 'বিগত বছরের প্রশ্ন' },
                { value: 'job_exam', label: 'বিসিএস ও চাকরি' },
                { value: 'admission_exam', label: 'ভর্তি পরীক্ষা' },
                { value: 'school_college_exam', label: 'একাডেমিক পরীক্ষা' },
              ]}
              size="sm"
              searchable={false}
            />
          </div>

          <div className="w-full min-w-0">
            <PremiumSelect
              title="স্ট্যাটাস ফিল্টার"
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as any)}
              options={[
                { value: 'all', label: 'সকল স্ট্যাটাস (All Statuses)' },
                { value: 'published', label: 'প্রকাশিত (Published)' },
                { value: 'scheduled', label: 'সময় নির্ধারিত (Scheduled)' },
                { value: 'draft', label: 'ড্রাফট (Draft)' },
                { value: 'archived', label: 'আর্কাইভড (Archived)' },
              ]}
              size="sm"
              searchable={false}
            />
          </div>
        </div>

        {/* Approval Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          {(
            [
              { id: 'all', label: `সকল (${exams.length})` },
              {
                id: 'pending_approval',
                label: `অনুমোদনের অপেক্ষায় (${pendingApprovalCount})`,
              },
              { id: 'teacher_created', label: 'শিক্ষকের তৈরি পরীক্ষা' },
              { id: 'approved', label: 'অনুমোদিত' },
              { id: 'rejected', label: 'প্রত্যাখ্যাত' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setApprovalFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                approvalFilter === pill.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : pill.id === 'pending_approval' && pendingApprovalCount > 0
                    ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {(controlFeedback.ok || controlFeedback.err) && (
        <div
          className={`p-3 rounded-xl text-xs font-bold border flex items-center justify-between gap-2 ${
            controlFeedback.ok
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <span>{controlFeedback.ok || controlFeedback.err}</span>
          <button
            type="button"
            onClick={() => setControlFeedback({})}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Exam List Cards */}
      <div className="space-y-3">
        {filteredExams.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs p-8 text-center text-xs text-slate-500">
            কোনো পরীক্ষা পাওয়া যায়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filteredExams.map((exam, idx) => {
              const totalQ = exam.totalQuestions || exam.questions?.length || 0;
              const fullMarks = exam.totalMarks || totalQ * (exam.marksPerQuestion || 1);
              const negMark = exam.negativeMarking ?? exam.negativeMark ?? 0;

              const approvalBadges: { label: string; tone?: 'emerald' | 'amber' | 'slate' | 'blue' }[] = [];
              if (exam.status && exam.status !== 'published') {
                approvalBadges.push({
                  label:
                    exam.status === 'draft'
                      ? 'ড্রাফট'
                      : exam.status === 'scheduled'
                        ? 'নির্ধারিত'
                        : 'আর্কাইভড',
                  tone: exam.status === 'draft' ? 'amber' : 'slate',
                });
              }
              if (exam.approvalStatus === 'pending_approval') {
                approvalBadges.push({ label: 'অনুমোদনের অপেক্ষায়', tone: 'blue' });
              } else if (exam.approvalStatus === 'rejected') {
                approvalBadges.push({ label: 'প্রত্যাখ্যাত', tone: 'amber' });
              }
              if (exam.directPublishAllowed) {
                approvalBadges.push({ label: 'ডাইরেক্ট পাবলিশ', tone: 'emerald' });
              }

              return (
                <GlobalExamCard
                  key={exam.id}
                  serial={idx + 1}
                  categorySubtitle={`${exam.category}${exam.subjectNameBn ? ` • ${exam.subjectNameBn}` : ''}${exam.creatorName ? ` • ${exam.creatorName}` : ''}`}
                  title={exam.titleBn}
                  description={exam.descriptionBn}
                  badges={approvalBadges.length > 0 ? approvalBadges : undefined}
                  canEdit={true}
                  editTitle="পরীক্ষা সম্পাদনা করুন"
                  onEdit={() => handleOpenEdit(exam)}
                  fullMarks={fullMarks}
                  durationMinutes={exam.durationMinutes}
                  dateLabel={exam.startAt ? exam.startAt.slice(0, 10) : undefined}
                  passMarks={exam.passMarks}
                  negativeMarking={negMark}
                  statsMode="exam"
                  totalQuestions={totalQ}
                  onStartExam={onTakeExam ? () => onTakeExam(exam) : undefined}
                  primaryActionLabel="পরীক্ষা দিন"
                  onResult={() => handleViewSubmissions(exam)}
                  resultLabel="ফলাফল"
                  publishStatus={exam.status || 'published'}
                  canTogglePublish={true}
                  onTogglePublish={() =>
                    handleReviewExam(exam.id, exam.status === 'published' ? 'unpublish' : 'publish')
                  }
                  adminActionsSlot={
                    <div className="space-y-2 w-full">
                      {(exam.creatorRole === 'teacher' || exam.approvalStatus === 'pending_approval' || exam.approvalStatus === 'rejected') && (
                        <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-slate-100">
                          {exam.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleReviewExam(exam.id, 'approve')}
                              className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>অনুমোদন ও প্রকাশ</span>
                            </button>
                          )}
                          {exam.approvalStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModalExam(exam);
                                setRejectNote(exam.adminReviewNote || '');
                              }}
                              className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>প্রত্যাখ্যান</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleReviewExam(exam.id, 'toggle_direct_publish')}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              exam.directPublishAllowed
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            <span>{exam.directPublishAllowed ? 'ডাইরেক্ট চালু' : 'ডাইরেক্ট অনুমতি'}</span>
                          </button>
                        </div>
                      )}

                      {/* Live Exam Control Buttons (Start / Stop / Schedule / Cancel) */}
                      <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-slate-100">
                        <button
                          type="button"
                          disabled={controllingExamId === exam.id}
                          onClick={() => handleControlExam(exam.id, 'start')}
                          className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <Play className="w-3 h-3" />
                          <span>Start</span>
                        </button>
                        <button
                          type="button"
                          disabled={controllingExamId === exam.id}
                          onClick={() => handleControlExam(exam.id, 'stop')}
                          className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <Pause className="w-3 h-3" />
                          <span>Stop</span>
                        </button>
                        <button
                          type="button"
                          disabled={controllingExamId === exam.id}
                          onClick={() => {
                            setScheduleModalExam(exam);
                            setScheduleStartAt(exam.startAt ? exam.startAt.slice(0, 16) : new Date().toISOString().slice(0, 16));
                            setScheduleEndAt(exam.endAt ? exam.endAt.slice(0, 16) : new Date(Date.now() + 86400000).toISOString().slice(0, 16));
                          }}
                          className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <Calendar className="w-3 h-3" />
                          <span>Schedule</span>
                        </button>
                        <button
                          type="button"
                          disabled={controllingExamId === exam.id}
                          onClick={() => {
                            if (window.confirm(`আপনি কি "${exam.titleBn}" পরীক্ষাটি বাতিল (Cancel) করতে চান?`)) {
                              handleControlExam(exam.id, 'cancel');
                            }
                          }}
                          className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <Ban className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 w-full flex-wrap">
                        <div className="w-28 shrink-0">
                          <PremiumSelect
                            title="স্ট্যাটাস পরিবর্তন"
                            value={exam.status || 'published'}
                            onChange={(val) => handleStatusChange(exam.id, val as ExamStatus)}
                            options={[
                              { value: 'published', label: 'Publish' },
                              { value: 'scheduled', label: 'Schedule' },
                              { value: 'draft', label: 'Draft' },
                              { value: 'archived', label: 'Archive' },
                            ]}
                            size="sm"
                            searchable={false}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewSubmissions(exam)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="ফলাফল ও অংশগ্রহণকারী"
                          >
                            <Users className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(exam.id)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="ডুপ্লিকেট কপি করুন"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExport(exam.id, exam.titleBn)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="JSON এক্সপোর্ট"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(exam)}
                            className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="সম্পাদনা করুন"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(exam.id, exam.titleBn)}
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      {/* CREATE / EDIT EXAM MODAL */}
      <AdaptiveModalPortal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/70 backdrop-blur-xs"
      >
        <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-full sm:max-h-[calc(100dvh-4rem)] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="p-3.5 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                {editingExam ? 'পরীক্ষা সম্পাদনা করুন' : 'নতুন পরীক্ষা তৈরি করুন'}
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-600 shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveExam} className="p-3.5 sm:p-5 overflow-y-auto flex-1 space-y-3.5 sm:space-y-4 text-xs">
              {/* Title & Description */}
              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">পরীক্ষার শিরোনাম (Title in Bangla)*</label>
                <input
                  type="text"
                  required
                  value={examForm.titleBn}
                  onChange={(e) => setExamForm({ ...examForm, titleBn: e.target.value })}
                  placeholder="যেমন: উচ্চতর গণিত ১ম পত্র পূর্ণাঙ্গ মডেল টেস্ট - ০১"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">বিবরণ (Description)</label>
                <textarea
                  rows={2}
                  value={examForm.descriptionBn}
                  onChange={(e) => setExamForm({ ...examForm, descriptionBn: e.target.value })}
                  placeholder="পরীক্ষার নিয়মাবলী ও সংক্ষিপ্ত বিবরণ..."
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              {/* Category & Tag */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <PremiumSelect
                    label="পরীক্ষার ক্যাটাগরি (10 Exam Types)*"
                    title="পরীক্ষার ক্যাটাগরি নির্বাচন করুন"
                    value={examForm.category}
                    onChange={(val) => setExamForm({ ...examForm, category: val as ExamType })}
                    options={[
                      { value: 'model_test', label: 'Model Test (মডেল টেস্ট)' },
                      { value: 'full_mock_test', label: 'Full Mock Test (পূর্ণাঙ্গ মক টেস্ট)' },
                      { value: 'subject_exam', label: 'Subject Exam (বিষয়ভিত্তিক পরীক্ষা)' },
                      { value: 'topic_exam', label: 'Topic Exam (টপিকভিত্তিক পরীক্ষা)' },
                      { value: 'subtopic_exam', label: 'Subtopic Exam (সাবটপিক কুইজ)' },
                      { value: 'previous_year_exam', label: 'Previous Year Exam (বিগত প্রশ্ন সমাধান)' },
                      { value: 'job_exam', label: 'Job Exam (বিসিএস ও সরকারি চাকরি)' },
                      { value: 'admission_exam', label: 'Admission Exam (বিশ্ববিদ্যালয় ভর্তি)' },
                      { value: 'school_college_exam', label: 'School/College Exam (একাডেমিক)' },
                      { value: 'custom_exam', label: 'Custom Exam (কাস্টম পরীক্ষা)' },
                    ]}
                    size="sm"
                    searchable={false}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block text-xs">ট্যাগ / ব্যাজ (Badge Text)</label>
                  <input
                    type="text"
                    value={examForm.tagBn}
                    onChange={(e) => setExamForm({ ...examForm, tagBn: e.target.value })}
                    placeholder="যেমন: বিসিএস স্পেশাল, ঢাবি স্ট্যান্ডার্ড"
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Subject ➔ Topic ➔ Subtopic Hierarchy Cascade */}
              <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-3">
                <h4 className="font-black text-blue-900 flex items-center gap-1.5 text-xs">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  হায়ারার্কি নির্বাচন (Subject ➔ Topic ➔ Subtopic)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <PremiumSelect
                      label="বিষয় (Subject)"
                      title="বিষয় নির্বাচন করুন"
                      value={examForm.subjectId}
                      onChange={(val) => setExamForm({ ...examForm, subjectId: String(val), topicId: '', subtopicId: '' })}
                      options={[
                        { value: '', label: 'সকল বিষয়' },
                        ...subjects.map((sub) => ({
                          value: sub.id,
                          label: sub.nameBn,
                          labelEn: sub.nameEn,
                        })),
                      ]}
                      size="sm"
                      searchable={true}
                    />
                  </div>

                  <div>
                    <PremiumSelect
                      label="টপিক (Topic)"
                      title="টপিক নির্বাচন করুন"
                      value={examForm.topicId}
                      onChange={(val) => setExamForm({ ...examForm, topicId: String(val), subtopicId: '' })}
                      options={[
                        { value: '', label: 'সকল টপিক' },
                        ...formTopics.map((top) => ({
                          value: top.id,
                          label: top.nameBn,
                          labelEn: top.nameEn,
                        })),
                      ]}
                      size="sm"
                      searchable={true}
                    />
                  </div>

                  <div>
                    <PremiumSelect
                      label="সাবটপিক (Subtopic)"
                      title="সাবটপিক নির্বাচন করুন"
                      value={examForm.subtopicId}
                      onChange={(val) => setExamForm({ ...examForm, subtopicId: String(val) })}
                      options={[
                        { value: '', label: 'সকল সাবটপিক' },
                        ...formSubtopics.map((sub) => ({
                          value: sub.id,
                          label: sub.nameBn,
                          labelEn: sub.nameEn,
                        })),
                      ]}
                      size="sm"
                      searchable={formSubtopics.length > 5}
                    />
                  </div>
                </div>
              </div>

              {/* Exam Rules & Numerical Configuration */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block text-xs">সময় (মিনিট)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={examForm.durationMinutes}
                    onChange={(e) => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 font-english text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block text-xs">প্রশ্ন সংখ্যা</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={examForm.totalQuestions}
                    onChange={(e) => setExamForm({ ...examForm, totalQuestions: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 font-english text-xs"
                  />
                </div>

                <div>
                  <PremiumSelect
                    label="নেগেটিভ মার্ক"
                    title="নেগেটিভ মার্ক নির্ধারণ করুন"
                    value={examForm.negativeMark}
                    onChange={(val) => setExamForm({ ...examForm, negativeMark: Number(val) })}
                    options={[
                      { value: 0, label: '০.০০ (নেই)' },
                      { value: 0.25, label: '০.২৫ নম্বর' },
                      { value: 0.5, label: '০.৫০ নম্বর' },
                      { value: 1, label: '১.০০ নম্বর' },
                    ]}
                    size="sm"
                    searchable={false}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">পাস মার্কস</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={examForm.passMarks}
                    onChange={(e) => setExamForm({ ...examForm, passMarks: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 font-english"
                  />
                </div>
              </div>

              {/* Start Date & End Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">শুরুর তারিখ ও সময় (Start Date/Time)</label>
                  <input
                    type="datetime-local"
                    value={examForm.startAt}
                    onChange={(e) => setExamForm({ ...examForm, startAt: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">সমাপ্তির তারিখ ও সময় (End Date/Time)</label>
                  <input
                    type="datetime-local"
                    value={examForm.endAt}
                    onChange={(e) => setExamForm({ ...examForm, endAt: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* Question Selection Mode */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                <label className="font-bold text-slate-800 block">প্রশ্ন নির্বাচন পদ্ধতি (Question Selection)</label>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="radio"
                      name="selectionMode"
                      checked={examForm.selectionMode === 'automatic'}
                      onChange={() => setExamForm({ ...examForm, selectionMode: 'automatic' })}
                    />
                    <span>Automatic Selection (স্বয়ংক্রিয়)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="radio"
                      name="selectionMode"
                      checked={examForm.selectionMode === 'manual'}
                      onChange={() => setExamForm({ ...examForm, selectionMode: 'manual' })}
                    />
                    <span>Manual Selection (হাতে নির্বাচন)</span>
                  </label>
                </div>

                {examForm.selectionMode === 'manual' && (
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-600 font-bold">
                      নির্বাচিত প্রশ্ন: {examForm.selectedQuestionIds.length}টি
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenManualSelector}
                      className="text-xs font-bold bg-white w-full sm:w-auto justify-center"
                    >
                      প্রশ্ন নির্বাচন করুন ({examForm.selectedQuestionIds.length})
                    </Button>
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-semibold text-slate-700 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.randomizeQuestions}
                    onChange={(e) => setExamForm({ ...examForm, randomizeQuestions: e.target.checked })}
                  />
                  <span>Random Question Order</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.randomizeOptions}
                    onChange={(e) => setExamForm({ ...examForm, randomizeOptions: e.target.checked })}
                  />
                  <span>Random Option Order</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examForm.leaderboardEnabled}
                    onChange={(e) => setExamForm({ ...examForm, leaderboardEnabled: e.target.checked })}
                  />
                  <span>Leaderboard Enabled</span>
                </label>
              </div>

              {/* Status */}
              <div className="space-y-1 pt-1">
                <label className="font-bold text-slate-800 block">পরীক্ষার অবস্থা (Exam Status)</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {(['draft', 'scheduled', 'published', 'archived'] as ExamStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setExamForm({ ...examForm, status: st })}
                      className={`p-2 rounded-xl border text-xs font-bold capitalize transition-all text-center ${
                        examForm.status === st
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={savingExam}
                  onClick={() => setIsCreateModalOpen(false)}
                  className="font-bold text-xs w-full sm:w-auto justify-center"
                >
                  বাতিল
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={savingExam}
                  className="font-bold text-xs bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto justify-center disabled:opacity-50"
                >
                  {savingExam
                    ? 'সংরক্ষণ হচ্ছে...'
                    : editingExam
                      ? 'আপডেট সংরক্ষণ করুন'
                      : 'পরীক্ষা তৈরি করুন'}
                </Button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* MANUAL QUESTION SELECTOR MODAL */}
      <AdaptiveModalPortal
        isOpen={isManualSelectorOpen}
        onClose={() => setIsManualSelectorOpen(false)}
        baseZIndex={80}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/70 backdrop-blur-xs"
      >
        <div className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full max-h-full sm:max-h-[calc(100dvh-4rem)] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-3.5 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">প্রশ্ন ব্যাংক থেকে প্রশ্ন নির্বাচন করুন</h3>
                <p className="text-[11px] text-slate-500">
                  বর্তমান নির্বাচিত: {examForm.selectedQuestionIds.length}টি প্রশ্ন
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsManualSelectorOpen(false)}
                className="text-xs font-bold bg-blue-600 self-end sm:self-auto"
              >
                সম্পন্ন ({examForm.selectedQuestionIds.length})
              </Button>
            </div>

            {/* Filter Search */}
            <div className="p-2.5 sm:p-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={manualSearch}
                onChange={(e) => setManualSearch(e.target.value)}
                placeholder="প্রশ্ন খুঁজুন..."
                className="p-2 bg-white rounded-xl border border-slate-200 text-xs font-semibold w-full min-w-0"
              />

              <div className="w-full min-w-0">
                <PremiumSelect
                  title="বিষয় ফিল্টার"
                  value={manualSubjectFilter}
                  onChange={(val) => setManualSubjectFilter(String(val))}
                  options={[
                    { value: 'all', label: 'সকল বিষয়' },
                    ...subjects.map((sub) => ({
                      value: sub.id,
                      label: sub.nameBn,
                      labelEn: sub.nameEn,
                    })),
                  ]}
                  size="sm"
                  searchable={subjects.length > 5}
                />
              </div>
            </div>

            {/* Question List */}
            <div className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-2 sm:space-y-2.5">
              {availableBankQuestions
                .filter((q) => {
                  if (manualSubjectFilter !== 'all' && q.subjectId !== manualSubjectFilter) return false;
                  if (manualSearch.trim()) {
                    const term = manualSearch.toLowerCase();
                    return (
                      (q.questionText || q.questionBn || '').toLowerCase().includes(term) ||
                      (q.topicNameBn || '').toLowerCase().includes(term)
                    );
                  }
                  return true;
                })
                .map((q) => {
                  const isChecked = examForm.selectedQuestionIds.includes(q.id);

                  return (
                    <div
                      key={q.id}
                      onClick={() => toggleManualQuestionSelection(q.id)}
                      className={`p-3 sm:p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start gap-2.5 sm:gap-3 ${
                        isChecked
                          ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0 text-blue-600">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 sm:w-5 sm:h-5 fill-blue-600 text-white" />
                        ) : (
                          <Square className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300" />
                        )}
                      </div>

                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <span className="text-[10px] font-bold text-slate-500">
                            {q.subjectNameBn || q.subjectId} • {q.topicNameBn || q.chapterNameBn}
                          </span>
                          {q.difficulty && (
                            <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-700 text-[9px] font-bold">
                              {q.difficulty}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-900 leading-snug font-bangla break-words">
                          {q.questionText || q.questionBn}
                        </p>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
      </AdaptiveModalPortal>

      {/* PARTICIPANTS & SUBMISSIONS MODAL */}
      <AdaptiveModalPortal
        isOpen={Boolean(submissionsModalExam)}
        onClose={() => setSubmissionsModalExam(null)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/70 backdrop-blur-xs"
      >
        {submissionsModalExam && (
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-full sm:max-h-[calc(100dvh-4rem)] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-3.5 sm:p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="min-w-0 flex-1 pr-2">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                  পরীক্ষায় ফলাফল ({submissionsModalExam.titleBn})
                </h3>
                <p className="text-[11px] text-slate-500">
                  মোট অংশগ্রহণ: {submissionsList.length} জন শিক্ষার্থী
                </p>
              </div>
              <button
                onClick={() => setSubmissionsModalExam(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-600 shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-3">
              {submissionsAnalytics && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold block">মোট জমা</span>
                    <span className="text-sm font-black text-slate-900 tabular-nums">{submissionsAnalytics.totalSubmitted}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-blue-50 border border-blue-200">
                    <span className="text-[10px] text-blue-700 font-semibold block">চলমান পরীক্ষা</span>
                    <span className="text-sm font-black text-blue-700 tabular-nums">{submissionsAnalytics.activeAttemptsCount}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] text-emerald-700 font-semibold block">পাস রেট</span>
                    <span className="text-sm font-black text-emerald-700 tabular-nums">{submissionsAnalytics.passRate}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200">
                    <span className="text-[10px] text-indigo-700 font-semibold block">সর্বোচ্চ</span>
                    <span className="text-sm font-black text-indigo-700 tabular-nums">{submissionsAnalytics.highestScore}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-amber-800 font-semibold block">গড় স্কোর</span>
                    <span className="text-sm font-black text-amber-800 tabular-nums">{submissionsAnalytics.avgScore}</span>
                  </div>
                </div>
              )}

              {submissionsLoading ? (
                <div className="p-8 text-center text-xs text-slate-500 font-semibold">
                  ফলাফল লোড হচ্ছে...
                </div>
              ) : submissionsList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  এই পরীক্ষায় এখনো কোনো শিক্ষার্থী অংশগ্রহণ করেনি।
                </div>
              ) : (
                submissionsList.map((sub, idx) => (
                  <div
                    key={sub.id || idx}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="text-[11px] font-black text-slate-400 tabular-nums">#{idx + 1}</span>
                        <span>{sub.userName || 'শিক্ষার্থী'}</span>
                        {sub.rollNumber && (
                          <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold font-english">
                            রোল: {sub.rollNumber}
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-500">{sub.submittedAt}</p>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-blue-700 font-english block tabular-nums">
                        {sub.score}/{sub.totalMarks} ({sub.accuracyPercentage}%)
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          sub.isPassed ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {sub.isPassed ? 'উত্তীর্ণ' : 'অনুত্তীর্ণ'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* SCHEDULE EXAM MODAL */}
      <AdaptiveModalPortal
        isOpen={Boolean(scheduleModalExam)}
        onClose={() => setScheduleModalExam(null)}
        baseZIndex={75}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/70 backdrop-blur-xs"
      >
        {scheduleModalExam && (
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-full overflow-y-auto overscroll-contain p-4 sm:p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-slate-900 truncate">
                সময়সূচি নির্ধারণ: {scheduleModalExam.titleBn}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModalExam(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">শুরুর সময় (Start Time)</label>
                <input
                  type="datetime-local"
                  value={scheduleStartAt}
                  onChange={(e) => setScheduleStartAt(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">শেষের সময় (End Time)</label>
                <input
                  type="datetime-local"
                  value={scheduleEndAt}
                  onChange={(e) => setScheduleEndAt(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleModalExam(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleControlExam(scheduleModalExam.id, 'schedule', {
                    startAt: scheduleStartAt ? new Date(scheduleStartAt).toISOString() : undefined,
                    endAt: scheduleEndAt ? new Date(scheduleEndAt).toISOString() : undefined,
                  });
                  setScheduleModalExam(null);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                শিডিউল সংরক্ষণ করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* REJECT EXAM WITH NOTE MODAL */}
      <AdaptiveModalPortal
        isOpen={Boolean(rejectModalExam)}
        onClose={() => setRejectModalExam(null)}
        baseZIndex={75}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/70 backdrop-blur-xs"
      >
        {rejectModalExam && (
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-full overflow-y-auto overscroll-contain p-4 sm:p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-slate-900 truncate">
                পরীক্ষা প্রত্যাখ্যান: {rejectModalExam.titleBn}
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalExam(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 block">প্রত্যাখ্যানের কারণ (শিক্ষক দেখতে পাবেন)</label>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="যেমন: প্রশ্ন সংখ্যা আরও বৃদ্ধি করুন বা নির্ভুল ব্যাখ্যা যুক্ত করুন..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRejectModalExam(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleReviewExam(rejectModalExam.id, 'reject', {
                    adminReviewNote: rejectNote.trim() || undefined,
                  });
                  setRejectModalExam(null);
                  setRejectNote('');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                প্রত্যাখ্যান নিশ্চিত করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
