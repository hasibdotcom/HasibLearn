import React, { useState, useEffect, useRef } from 'react';
import {
  Award,
  PlusCircle,
  Sparkles,
  Search,
  Filter,
  BarChart3,
  Eye,
  Trash2,
  Edit,
  Clock,
  CheckCircle,
  HelpCircle,
  ChevronRight,
  Send,
  X,
  Layers,
  BookOpen,
  Calendar,
  AlertCircle,
  Check,
  ShieldCheck,
  TrendingUp,
  FileCheck,
  Users,
  Lock,
  XCircle,
} from 'lucide-react';
import { ScreenType, UserProfile, Exam, ExamType, ExamStatus, MCQQuestion, ExamSubmission } from '../../types';
import { examService } from '../../services/examService';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { useAdminEdit } from '../../context/AdminEditContext';
import { EditableElement } from '../cms/EditableElement';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { GlobalExamCard } from '../common/GlobalExamCard';
import { MathSymbolToolbar, MathTargetField } from '../common/MathSymbolToolbar';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface TeacherDashboardScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
}

export const TeacherDashboardScreen: React.FC<TeacherDashboardScreenProps> = ({
  user,
  onNavigate,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'teacher_dashboard',
      pageTitleBn: 'শিক্ষক ড্যাশবোর্ড ও এক্সাম ম্যানেজমেন্ট',
      pageType: 'teacher_dashboard',
    },
    {
      pageTitleBn: 'শিক্ষক ড্যাশবোর্ড ও এক্সাম ম্যানেজমেন্ট',
      pageType: 'teacher_dashboard',
    }
  );
  const { isPreviewMode } = useAdminEdit();
  const [exams, setExams] = useState<Exam[]>([]);
  const [activeTab, setActiveTab] = usePersistentDraft<'exams' | 'results' | 'create'>(
    'teacher_active_tab',
    'exams'
  );
  const [searchQuery, setSearchQuery] = usePersistentDraft<string>('teacher_search_query', '');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Exam Edit / Manage Questions / Results Modals
  const [selectedExamForEdit, setSelectedExamForEdit] = useState<Exam | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [selectedExamForQuestions, setSelectedExamForQuestions] = useState<Exam | null>(null);
  const [resultsModalExam, setResultsModalExam] = useState<Exam | null>(null);
  const [examResultsList, setExamResultsList] = useState<ExamSubmission[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);

  // New Exam Form
  const [newExamTitle, setNewExamTitle, clearNewExamTitle] = usePersistentDraft<string>(
    'teacher_new_exam_title',
    ''
  );
  const [newExamCategory, setNewExamCategory] = usePersistentDraft<ExamType>(
    'teacher_new_exam_cat',
    'model_test'
  );
  const [newExamSubject, setNewExamSubject] = usePersistentDraft<string>(
    'teacher_new_exam_sub',
    'math'
  );
  const [newExamTopic, setNewExamTopic] = usePersistentDraft<string>('teacher_new_exam_topic', '');
  const [newExamDuration, setNewExamDuration] = usePersistentDraft<number>(
    'teacher_new_exam_dur',
    15
  );
  const [newExamTotalQ, setNewExamTotalQ] = usePersistentDraft<number>('teacher_new_exam_totalq', 10);
  const [newExamPassMarks, setNewExamPassMarks] = usePersistentDraft<number>(
    'teacher_new_exam_pass',
    5
  );
  const [newExamNegativeMark, setNewExamNegativeMark] = usePersistentDraft<number>(
    'teacher_new_exam_neg',
    0.25
  );
  const [newExamDesc, setNewExamDesc, clearNewExamDesc] = usePersistentDraft<string>(
    'teacher_new_exam_desc',
    ''
  );

  // Manual Question Addition to Exam
  const [newQText, setNewQText, clearNewQText] = usePersistentDraft<string>('teacher_new_q_text', '');
  const [newQOptions, setNewQOptions, clearNewQOptions] = usePersistentDraft<string[]>(
    'teacher_new_q_opts',
    ['', '', '', '']
  );
  const [newQCorrect, setNewQCorrect] = usePersistentDraft<number>('teacher_new_q_correct', 0);
  const [newQExplanation, setNewQExplanation, clearNewQExp] = usePersistentDraft<string>(
    'teacher_new_q_exp',
    ''
  );

  // MathSymbolToolbar refs
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const qTextRef = useRef<HTMLTextAreaElement | null>(null);
  const qOpt0Ref = useRef<HTMLInputElement | null>(null);
  const qOpt1Ref = useRef<HTMLInputElement | null>(null);
  const qOpt2Ref = useRef<HTMLInputElement | null>(null);
  const qOpt3Ref = useRef<HTMLInputElement | null>(null);
  const qExpRef = useRef<HTMLTextAreaElement | null>(null);

  // Toast / Status Feedback
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  const subjects = hierarchyService.getSubjects();
  const currentTopics = hierarchyService.getTopics(newExamSubject);
  const teacherUid = user?.uid || user?.id || '';
  const canDirectPublish = user?.role === 'admin' || Boolean(user?.canDirectPublish);
  const isTeacherSuspended =
    user?.teacherStatus === 'suspended' || user?.teacherStatus === 'revoked';

  const loadExams = () => {
    const all = examService.getAllExams(user?.role || 'teacher');
    if (user?.role === 'teacher' && !isPreviewMode) {
      // Strictly isolate to exams owned by this teacher (no fallback leak of Admin exams)
      const owned = examService.getTeacherOwnedExams(teacherUid);
      const emailLower = user?.email?.toLowerCase();
      const filtered = owned.length > 0
        ? owned
        : all.filter((e) => e.createdBy === teacherUid || (emailLower && e.createdBy === emailLower));
      setExams(filtered);
    } else if (isPreviewMode) {
      setExams(
        all.filter(
          (e) => e.createdBy === teacherUid || e.creatorRole === 'teacher'
        )
      );
    } else {
      setExams(all);
    }
  };

  useEffect(() => {
    loadExams();
    if (teacherUid && (user?.role === 'teacher' || user?.role === 'admin')) {
      examService.syncTeacherExamsFromBackend(teacherUid).then(() => loadExams()).catch(() => {});
    }
    const unsub = examService.subscribe(loadExams);
    return () => unsub();
  }, [user, isPreviewMode]);

  const showToast = (msg: string, isError = false) => {
    setFeedbackIsError(isError);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const guardEditableAction = (): boolean => {
    if (isPreviewMode) {
      showToast('প্রিভিউ মোডে নতুন তৈরি বা সম্পাদনা বন্ধ রয়েছে। অ্যাডমিন মোডে ফিরে যান।');
      return false;
    }
    if (user?.role === 'teacher' && isTeacherSuspended) {
      showToast('আপনার শিক্ষক অ্যাকাউন্ট বর্তমানে স্থগিত বা বাতিল রয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।');
      return false;
    }
    return true;
  };

  // Role Access Guard
  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center px-4 py-8 text-center max-w-md mx-auto w-full">
        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-emerald-100 text-emerald-700 rounded-2xl sm:rounded-3xl flex items-center justify-center mb-4 shrink-0 shadow-xs">
          <Award className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>
        <h2 className="text-lg sm:text-xl font-black text-slate-900 mb-2">শিক্ষক ড্যাশবোর্ড অ্যাক্সেস</h2>
        <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
          এই ড্যাশবোর্ডটি শুধুমাত্র অ্যাডমিন অনুমোদিত শিক্ষকদের জন্য। আপনার বর্তমান রোল:{' '}
          <span className="font-bold text-slate-900 uppercase">{user?.role || 'student'}</span>
          {user?.teacherStatus === 'revoked' && (
            <span className="block mt-2 text-rose-600 font-bold">
              অ্যাডমিন কর্তৃক আপনার শিক্ষক অনুমতি বাতিল করা হয়েছে।
            </span>
          )}
        </p>
        <button
          onClick={() => onNavigate('home')}
          className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all"
        >
          হোমে ফিরে যান
        </button>
      </div>
    );
  }

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardEditableAction() || saving) return;
    if (!newExamTitle.trim()) return;

    const sub = subjects.find((s) => s.id === newExamSubject);
    const top = currentTopics.find((t) => t.id === newExamTopic);

    const questionsPool = questionBankService.getQuestions({
      subjectId: newExamSubject,
      topicId: newExamTopic || undefined,
      status: 'published',
    });

    const chosenQuestions =
      questionsPool.length >= newExamTotalQ
        ? questionsPool.slice(0, newExamTotalQ)
        : questionBankService.getRandomQuestions(newExamTotalQ);

    setSaving(true);
    try {
      const created = await examService.createExamAsync(
        {
          titleBn: newExamTitle.trim(),
          descriptionBn: newExamDesc.trim() || 'শিক্ষক কর্তৃক প্রণীত পরীক্ষা।',
          category: newExamCategory,
          subjectId: newExamSubject,
          subjectNameBn: sub?.nameBn || 'উচ্চতর গণিত',
          topicId: newExamTopic || undefined,
          topicNameBn: top?.nameBn || undefined,
          durationMinutes: Number(newExamDuration) || 15,
          totalQuestions: chosenQuestions.length,
          passMarks: Number(newExamPassMarks) || Math.ceil(chosenQuestions.length * 0.5),
          negativeMark: Number(newExamNegativeMark) || 0.25,
          status: canDirectPublish ? 'published' : 'draft',
          approvalStatus: canDirectPublish ? 'approved' : 'pending_approval',
          directPublishAllowed: canDirectPublish,
          leaderboardEnabled: true,
        },
        (user?.role || 'teacher') as any,
        teacherUid || 'teacher_id',
        {
          creatorName: user?.name,
          directPublishAllowed: canDirectPublish,
        }
      );

      showToast(
        canDirectPublish
          ? `"${created.titleBn}" পরীক্ষা সফলভাবে তৈরি ও প্রকাশিত হয়েছে!`
          : `"${created.titleBn}" পরীক্ষাটি তৈরি হয়েছে এবং অ্যাডমিনের অনুমোদনের জন্য পাঠানো হয়েছে!`
      );
      setActiveTab('exams');
      clearNewExamTitle('');
      clearNewExamDesc('');
    } catch (err: any) {
      showToast(err?.message || 'পরীক্ষা তৈরি ও সংরক্ষণ ব্যর্থ হয়েছে।', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (exam: Exam) => {
    if (!guardEditableAction()) return;
    const nextStatus: ExamStatus = exam.status === 'published' ? 'draft' : 'published';
    if (
      nextStatus === 'published' &&
      user?.role === 'teacher' &&
      !canDirectPublish &&
      !exam.directPublishAllowed &&
      exam.approvalStatus !== 'approved'
    ) {
      showToast('অ্যাডমিনের অনুমোদন ছাড়া পরীক্ষাটি লাইভ প্রকাশ করা যাবে না। অনুগ্রহ করে অ্যাডমিন অনুমোদনের অপেক্ষা করুন।', true);
      return;
    }
    try {
      await examService.changeExamStatusAsync(exam.id, nextStatus);
      showToast(nextStatus === 'published' ? 'পরীক্ষা প্রকাশিত হয়েছে।' : 'পরীক্ষা অপ্রকাশিত (ড্রাফট) করা হয়েছে।');
      loadExams();
    } catch (err: any) {
      showToast(err?.message || 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।', true);
    }
  };

  const handleDeleteExam = async (examId: string, title: string) => {
    if (!guardEditableAction()) return;
    if (!confirm(`আপনি কি নিশ্চিত যে "${title}" পরীক্ষাটি মুছে ফেলতে চান?`)) return;
    try {
      await examService.deleteExamAsync(examId);
      showToast('পরীক্ষা সফলভাবে মুছে ফেলা হয়েছে।');
      loadExams();
    } catch (err: any) {
      showToast(err?.message || 'পরীক্ষা মুছে ফেলা ব্যর্থ হয়েছে।', true);
    }
  };

  const handleOpenExamResults = async (exam: Exam) => {
    setResultsModalExam(exam);
    setResultsLoading(true);
    try {
      const results = await examService.fetchExamResultsAsync(exam.id);
      setExamResultsList(results);
    } finally {
      setResultsLoading(false);
    }
  };

  const handleSaveExamSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardEditableAction() || saving) return;
    if (!selectedExamForEdit) return;

    setSaving(true);
    try {
      await examService.updateExamAsync(selectedExamForEdit.id, {
        titleBn: selectedExamForEdit.titleBn,
        durationMinutes: selectedExamForEdit.durationMinutes,
        durationSeconds: selectedExamForEdit.durationMinutes * 60,
        passMarks: selectedExamForEdit.passMarks,
        negativeMark: selectedExamForEdit.negativeMark,
        negativeMarking: selectedExamForEdit.negativeMark,
        descriptionBn: selectedExamForEdit.descriptionBn,
      });

      showToast('পরীক্ষার সেটিংস সফলভাবে সংরক্ষিত হয়েছে।');
      setShowEditModal(false);
      loadExams();
    } catch (err: any) {
      showToast(err?.message || 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।', true);
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestionToExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardEditableAction() || saving) return;
    if (!selectedExamForQuestions || !newQText.trim()) return;

    const newQuestion: MCQQuestion = {
      id: `q_teacher_${Date.now()}`,
      questionBn: newQText.trim(),
      optionsBn: [
        newQOptions[0]?.trim() || 'অপশন ১',
        newQOptions[1]?.trim() || 'অপশন ২',
        newQOptions[2]?.trim() || 'অপশন ৩',
        newQOptions[3]?.trim() || 'অপশন ৪',
      ] as [string, string, string, string],
      correctAnswer: newQCorrect,
      explanationBn: newQExplanation.trim() || 'শিক্ষক কর্তৃক প্রদত্ত ব্যাখ্যা।',
      subjectId: selectedExamForQuestions.subjectId || 'math',
      topicId: selectedExamForQuestions.topicId || 'general_topic',
      difficulty: 'মাঝারি',
      status: 'published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedQuestions = [...(selectedExamForQuestions.questions || []), newQuestion];
    setSaving(true);
    try {
      await examService.updateExamAsync(selectedExamForQuestions.id, {
        questions: updatedQuestions,
        totalQuestions: updatedQuestions.length,
        questionCount: updatedQuestions.length,
        totalMarks: updatedQuestions.length * (selectedExamForQuestions.marksPerQuestion || 1),
      });

      setSelectedExamForQuestions({
        ...selectedExamForQuestions,
        questions: updatedQuestions,
        totalQuestions: updatedQuestions.length,
      });

      showToast('নতুন প্রশ্ন যুক্ত হয়েছে!');
      clearNewQText('');
      clearNewQOptions(['', '', '', '']);
      clearNewQExp('');
      loadExams();
    } catch (err: any) {
      showToast(err?.message || 'প্রশ্ন সংরক্ষণ ব্যর্থ হয়েছে।', true);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveQuestionFromExam = async (qId: string) => {
    if (!guardEditableAction()) return;
    if (!selectedExamForQuestions) return;
    const filtered = (selectedExamForQuestions.questions || []).filter((q) => q.id !== qId);
    try {
      await examService.updateExamAsync(selectedExamForQuestions.id, {
        questions: filtered,
        totalQuestions: filtered.length,
        questionCount: filtered.length,
        totalMarks: filtered.length * (selectedExamForQuestions.marksPerQuestion || 1),
      });

      setSelectedExamForQuestions({
        ...selectedExamForQuestions,
        questions: filtered,
        totalQuestions: filtered.length,
      });
      showToast('প্রশ্ন অপসারণ করা হয়েছে।');
      loadExams();
    } catch (err: any) {
      showToast(err?.message || 'প্রশ্ন অপসারণ ব্যর্থ হয়েছে।', true);
    }
  };

  // Filtered Exams
  const filteredExams = exams.filter((e) => {
    const matchesSearch =
      e.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.subjectNameBn && e.subjectNameBn.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || e.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const totalExamsCount = exams.length;
  const publishedCount = exams.filter((e) => e.status === 'published').length;
  const draftCount = exams.filter((e) => e.status === 'draft').length;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-5 pb-28 space-y-4 sm:space-y-5">
      {feedbackMsg && (
        <div
          className={`fixed top-4 right-4 z-[95] px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2 border ${
            feedbackIsError
              ? 'bg-rose-700 text-white border-rose-500/40'
              : 'bg-slate-900 text-white border-emerald-500/40'
          }`}
        >
          {feedbackIsError ? (
            <AlertCircle className="w-4 h-4 text-rose-200 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Status & Preview Banners */}
      {isPreviewMode && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-amber-900 font-semibold">
          <Eye className="w-4 h-4 text-amber-600 shrink-0" />
          <span>শিক্ষক প্রিভিউ মোড চালু রয়েছে — এখানে শুধুমাত্র শিক্ষক ইন্টারফেস দেখতে পারবেন (পরিবর্তন সংরক্ষিত হবে না)।</span>
        </div>
      )}

      {isTeacherSuspended && user?.role === 'teacher' && !isPreviewMode && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center gap-2.5 text-xs text-rose-900 font-bold">
          <Lock className="w-4 h-4 text-rose-600 shrink-0" />
          <span>আপনার শিক্ষক অ্যাকাউন্ট বর্তমানে স্থগিত রয়েছে। নতুন পরীক্ষা তৈরি বা প্রকাশ করা সাময়িকভাবে বন্ধ আছে।</span>
        </div>
      )}

      {!isPreviewMode && !canDirectPublish && user?.role === 'teacher' && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-blue-900 font-medium">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            নতুন তৈরি করা পরীক্ষা অ্যাডমিনের অনুমোদনের (Pending Approval) পর শিক্ষার্থীদের জন্য লাইভ প্রকাশিত হবে।
          </span>
        </div>
      )}

      {/* 1. Header Profile & Exam Stats */}
      <EditableElement elementKey="teacher_dash_header" titleBn="শিক্ষক ড্যাশবোর্ড হেডার ও পরিসংখ্যান">
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-sm space-y-3 sm:space-y-4 relative overflow-hidden border border-indigo-900/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 shrink-0 text-emerald-300">
              <Award className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <div className="inline-block">
                <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/20">
                  শিক্ষক ও পরীক্ষা ব্যবস্থাপনা প্যানেল
                </span>
              </div>
              <h1 className="text-base sm:text-xl font-black mt-0.5 text-white truncate">
                {user?.name || 'শিক্ষক প্যানেল'}
              </h1>
              <p className="text-xs text-slate-300 truncate">
                মডেল টেস্ট, কুইজ ও প্রশ্ন ব্যবস্থাপনা
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('create')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>নতুন পরীক্ষা তৈরি করুন</span>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs border border-white/10">
            <div className="text-slate-300 text-[10px] sm:text-xs font-medium">মোট পরীক্ষা</div>
            <div className="text-sm sm:text-lg font-black text-white mt-0.5">{totalExamsCount}টি</div>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs border border-white/10">
            <div className="text-slate-300 text-[10px] sm:text-xs font-medium">প্রকাশিত লাইভ</div>
            <div className="text-sm sm:text-lg font-black text-emerald-300 mt-0.5">{publishedCount}টি</div>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs border border-white/10">
            <div className="text-slate-300 text-[10px] sm:text-xs font-medium">ড্রাফট / খসড়া</div>
            <div className="text-sm sm:text-lg font-black text-amber-300 mt-0.5">{draftCount}টি</div>
          </div>
        </div>
      </div>
      </EditableElement>

      {/* 2. Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('exams')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'exams'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>আমার পরীক্ষাসমূহ ({exams.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('create')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'create'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5 text-emerald-500" />
          <span>নতুন পরীক্ষা প্রণয়ন</span>
        </button>

        <button
          onClick={() => setActiveTab('results')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'results'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
          <span>পরীক্ষার ফলাফল ও বিশ্লেষণ</span>
        </button>
      </div>

      {/* 3. Tab: Exams List */}
      {activeTab === 'exams' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">তৈরিকৃত পরীক্ষাসমূহ</h2>
              <p className="text-xs text-slate-500">প্রশ্ন সেট, সময়, নেগেটিভ মার্কিং ও প্রকাশনা নিয়ন্ত্রণ করুন</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="পরীক্ষা খুঁজুন..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="w-36 shrink-0">
                <PremiumSelect
                  title="স্ট্যাটাস ফিল্টার"
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(String(val))}
                  options={[
                    { value: 'all', label: 'সকল স্ট্যাটাস' },
                    { value: 'published', label: 'প্রকাশিত' },
                    { value: 'draft', label: 'ড্রাফট' },
                  ]}
                  size="sm"
                  searchable={false}
                />
              </div>
            </div>
          </div>

          {filteredExams.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Award className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-600">কোনো পরীক্ষা পাওয়া যায়নি</p>
              <p className="text-[11px] text-slate-400 mt-0.5">নতুন পরীক্ষা তৈরি করতে 'নতুন পরীক্ষা প্রণয়ন' বাটনে যান।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredExams.map((exam, idx) => {
                const totalQ = exam.totalQuestions || exam.questions?.length || 0;
                const fullMarks = exam.totalMarks || totalQ * (exam.marksPerQuestion || 1);
                const negMark = exam.negativeMark ?? exam.negativeMarking ?? 0.25;
                const approvalBadge =
                  exam.approvalStatus === 'pending_approval'
                    ? { label: 'অনুমোদনের অপেক্ষায়', tone: 'blue' as const }
                    : exam.approvalStatus === 'rejected'
                      ? { label: 'প্রত্যাখ্যাত', tone: 'amber' as const }
                      : { label: 'অ্যাডমিন অনুমোদিত', tone: 'emerald' as const };
                const statusBadge = {
                  label: exam.status === 'published' ? 'লাইভ প্রকাশিত' : 'ড্রাফট (খসড়া)',
                  tone: (exam.status === 'published' ? 'emerald' : 'amber') as 'emerald' | 'amber',
                };

                return (
                  <div key={exam.id} className="space-y-1.5">
                    <GlobalExamCard
                      serial={idx + 1}
                      categorySubtitle={exam.subjectNameBn || 'বিষয়ভিত্তিক পরীক্ষা'}
                      title={exam.titleBn}
                      badges={[
                        statusBadge,
                        approvalBadge,
                        ...(exam.directPublishAllowed
                          ? [{ label: 'ডাইরেক্ট পাবলিশ', tone: 'slate' as const }]
                          : []),
                      ]}
                      canEdit={!isPreviewMode}
                      editTitle="পরীক্ষার সময় ও নিয়ম সম্পাদনা"
                      onEdit={() => {
                        if (!guardEditableAction()) return;
                        setSelectedExamForEdit(exam);
                        setShowEditModal(true);
                      }}
                      fullMarks={fullMarks}
                      durationMinutes={exam.durationMinutes}
                      passMarks={exam.passMarks}
                      negativeMarking={negMark}
                      statsMode="exam"
                      totalQuestions={totalQ}
                      onStartExam={() => {
                        setSelectedExamForQuestions(exam);
                        setShowQuestionModal(true);
                      }}
                      primaryActionLabel={`প্রশ্ন ব্যবস্থাপনা (${exam.questions?.length || 0})`}
                      onResult={() => handleOpenExamResults(exam)}
                      resultLabel="ফলাফল ও অংশগ্রহণকারী"
                      publishStatus={exam.status || 'draft'}
                      canTogglePublish={!isPreviewMode}
                      onTogglePublish={() => handleTogglePublish(exam)}
                      adminActionsSlot={
                        <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (!guardEditableAction()) return;
                                setSelectedExamForEdit(exam);
                                setShowEditModal(true);
                              }}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                              title="পরীক্ষার সময় ও নিয়ম সম্পাদনা"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>সেটিংস</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePublish(exam)}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                exam.status === 'published'
                                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {exam.status === 'published' ? 'স্থগিত করুন' : 'প্রকাশ করুন'}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteExam(exam.id, exam.titleBn)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                            title="পরীক্ষা মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      }
                    />
                    {exam.approvalStatus === 'rejected' && exam.adminReviewNote && (
                      <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-semibold flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>অ্যাডমিন নোট: {exam.adminReviewNote}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Tab: Create Exam */}
      {activeTab === 'create' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">নতুন পরীক্ষা প্রণয়ন</h2>
            <p className="text-xs text-slate-500">
              মডেল টেস্ট বা কুইজের নিয়মাবলী ও প্রশ্ন সেট নির্ধারণ করুন
            </p>
          </div>

          <form onSubmit={handleCreateExam} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">পরীক্ষার নাম *</label>
              <input
                type="text"
                required
                value={newExamTitle}
                onChange={(e) => setNewExamTitle(e.target.value)}
                placeholder="যেমন: উচ্চতর গণিত গতিবিদ্যা স্পেশাল মডেল টেস্ট"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <PremiumSelect
                  label="পরীক্ষার ক্যাটাগরি"
                  title="পরীক্ষার ক্যাটাগরি নির্বাচন করুন"
                  value={newExamCategory}
                  onChange={(val) => setNewExamCategory(val as ExamType)}
                  options={[
                    { value: 'model_test', label: 'মডেল টেস্ট' },
                    { value: 'full_mock_test', label: 'পূর্ণাঙ্গ মক টেস্ট' },
                    { value: 'subject_exam', label: 'সাবজেক্ট টেস্ট' },
                    { value: 'topic_exam', label: 'টপিক এক্সাম' },
                    { value: 'custom_exam', label: 'কাস্টম প্র্যাকটিস টেস্ট' },
                  ]}
                  size="sm"
                  searchable={false}
                />
              </div>

              <div>
                <PremiumSelect
                  label="বিষয়"
                  title="বিষয় নির্বাচন করুন"
                  value={newExamSubject}
                  onChange={(val) => setNewExamSubject(String(val))}
                  options={subjects.map((sub) => ({
                    value: sub.id,
                    label: sub.nameBn,
                    labelEn: sub.nameEn,
                  }))}
                  size="sm"
                  searchable={true}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">মোট প্রশ্ন</label>
                <input
                  type="number"
                  min="5"
                  max="100"
                  value={newExamTotalQ}
                  onChange={(e) => setNewExamTotalQ(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">সময় (মিনিট)</label>
                <input
                  type="number"
                  min="3"
                  max="180"
                  value={newExamDuration}
                  onChange={(e) => setNewExamDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">পাস মার্ক</label>
                <input
                  type="number"
                  min="1"
                  max={newExamTotalQ}
                  value={newExamPassMarks}
                  onChange={(e) => setNewExamPassMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div>
                <PremiumSelect
                  label="নেগেটিভ মার্ক"
                  title="নেগেটিভ মার্ক নির্ধারণ করুন"
                  value={newExamNegativeMark}
                  onChange={(val) => setNewExamNegativeMark(Number(val))}
                  options={[
                    { value: 0, label: '০ (কোনো নেগেটিভ নেই)' },
                    { value: 0.25, label: '০.২৫ নম্বর' },
                    { value: 0.5, label: '০.৫০ নম্বর' },
                  ]}
                  size="sm"
                  searchable={false}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">বিবরণ ও নির্দেশিকা</label>
              <textarea
                rows={2}
                value={newExamDesc}
                onChange={(e) => setNewExamDesc(e.target.value)}
                placeholder="পরীক্ষার্থীদের জন্য বিশেষ নির্দেশনা..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('exams')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isPreviewMode || (user?.role === 'teacher' && isTeacherSuspended)}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                {canDirectPublish ? 'পরীক্ষা তৈরি ও প্রকাশ করুন' : 'অনুমোদনের জন্য জমা দিন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. Tab: Results & Analytics */}
      {activeTab === 'results' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">আমার পরীক্ষার ফলাফল ও অংশগ্রহণকারী ডাটা</h2>
          <p className="text-xs text-slate-500">আপনার তৈরিকৃত পরীক্ষায় অংশ নেওয়া শিক্ষার্থীদের স্কোর ও ফলাফল দেখুন</p>

          {exams.length === 0 ? (
            <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
              এখনো আপনার তৈরি কোনো পরীক্ষা নেই।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {exams.map((ex, idx) => (
                <GlobalExamCard
                  key={ex.id}
                  serial={idx + 1}
                  categorySubtitle={ex.subjectNameBn || 'বিষয়ভিত্তিক পরীক্ষা'}
                  title={ex.titleBn}
                  fullMarks={ex.totalMarks || ex.totalQuestions}
                  durationMinutes={ex.durationMinutes}
                  passMarks={ex.passMarks}
                  statsMode="exam"
                  totalQuestions={ex.totalQuestions}
                  onStartExam={() => handleOpenExamResults(ex)}
                  primaryActionLabel="ফলাফল ও অংশগ্রহণকারী"
                  onResult={() => handleOpenExamResults(ex)}
                  resultLabel="তালিকা দেখুন"
                  publishStatus={ex.status || 'draft'}
                  showPublishBadgeReadOnly={true}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Edit Exam Settings */}
      <AdaptiveModalPortal
        isOpen={showEditModal && Boolean(selectedExamForEdit)}
        onClose={() => setShowEditModal(false)}
        baseZIndex={80}
        bottomSheetOnMobile
      >
        {selectedExamForEdit && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-5 max-w-lg w-full max-h-full overflow-y-auto overscroll-contain shadow-xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">পরীক্ষার সেটিংস সম্পাদনা</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExamSettings} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">পরীক্ষার শিরোনাম</label>
                <input
                  type="text"
                  value={selectedExamForEdit.titleBn}
                  onChange={(e) =>
                    setSelectedExamForEdit({ ...selectedExamForEdit, titleBn: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">সময় (মিনিট)</label>
                  <input
                    type="number"
                    value={selectedExamForEdit.durationMinutes}
                    onChange={(e) =>
                      setSelectedExamForEdit({
                        ...selectedExamForEdit,
                        durationMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">পাস মার্ক</label>
                  <input
                    type="number"
                    value={selectedExamForEdit.passMarks}
                    onChange={(e) =>
                      setSelectedExamForEdit({
                        ...selectedExamForEdit,
                        passMarks: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">নেগেটিভ মার্ক</label>
                  <input
                    type="number"
                    step="0.05"
                    value={selectedExamForEdit.negativeMark ?? 0.25}
                    onChange={(e) =>
                      setSelectedExamForEdit({
                        ...selectedExamForEdit,
                        negativeMark: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-3.5 py-2 bg-slate-100 rounded-xl text-slate-700 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Modal: Manage Exam Questions */}
      <AdaptiveModalPortal
        isOpen={showQuestionModal && Boolean(selectedExamForQuestions)}
        onClose={() => setShowQuestionModal(false)}
        baseZIndex={80}
        bottomSheetOnMobile
      >
        {selectedExamForQuestions && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 max-w-2xl w-full shadow-xl space-y-4 max-h-full flex flex-col min-h-0 overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 shrink-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedExamForQuestions.titleBn} - প্রশ্ন তালিকা
                </h3>
                <p className="text-xs text-slate-500">
                  মোট প্রশ্ন: {selectedExamForQuestions.questions?.length || 0}টি
                </p>
              </div>
              <button
                onClick={() => setShowQuestionModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Questions list */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-2.5 pr-1 text-xs">
              {selectedExamForQuestions.questions?.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 flex-1">
                    <p className="font-bold text-slate-900">
                      {idx + 1}. {q.questionBn}
                    </p>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 pt-1">
                      {q.optionsBn.map((opt, oIdx) => (
                        <span
                          key={oIdx}
                          className={`font-math px-2 py-0.5 rounded-md ${
                            oIdx === q.correctAnswer
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}. <MathMarkdownRenderer content={opt} inline />
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemoveQuestionFromExam(q.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg shrink-0 cursor-pointer"
                    title="প্রশ্ন সরান"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add New Question to this Exam Form */}
            <form
              onSubmit={handleAddQuestionToExam}
              className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 space-y-2.5 text-xs"
            >
              <h4 className="font-bold text-indigo-900 dark:text-indigo-200">নতুন প্রশ্ন যোগ করুন</h4>

              <MathSymbolToolbar
                compact
                activeTargetId={activeMathTarget}
                onSelectTargetId={setActiveMathTarget}
                targets={[
                  {
                    id: 'question',
                    label: 'প্রশ্ন',
                    value: newQText,
                    onChange: setNewQText,
                    elementRef: qTextRef,
                  },
                  ...[0, 1, 2, 3].map((idx) => ({
                    id: `opt${idx}`,
                    label: `অপশন ${['ক', 'খ', 'গ', 'ঘ'][idx]}`,
                    value: newQOptions[idx] || '',
                    onChange: (val: string) => {
                      const copy = [...newQOptions];
                      copy[idx] = val;
                      setNewQOptions(copy);
                    },
                    elementRef: [qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx],
                  })),
                  {
                    id: 'explanation',
                    label: 'ব্যাখ্যা',
                    value: newQExplanation,
                    onChange: setNewQExplanation,
                    elementRef: qExpRef,
                  },
                ] satisfies MathTargetField[]}
              />

              <textarea
                ref={qTextRef}
                rows={2}
                placeholder="প্রশ্নের বিষয়বস্তু বা সমীকরণ লিখুন..."
                value={newQText}
                onFocus={() => setActiveMathTarget('question')}
                onChange={(e) => setNewQText(e.target.value)}
                className="font-math w-full px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {newQOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={newQCorrect === i}
                      onChange={() => setNewQCorrect(i)}
                    />
                    <input
                      ref={[qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][i]}
                      type="text"
                      placeholder={`অপশন ${['ক', 'খ', 'গ', 'ঘ'][i]}`}
                      value={opt}
                      onFocus={() => setActiveMathTarget(`opt${i}`)}
                      onChange={(e) => {
                        const copy = [...newQOptions];
                        copy[i] = e.target.value;
                        setNewQOptions(copy);
                      }}
                      className="font-math w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>

              <textarea
                ref={qExpRef}
                rows={2}
                placeholder="বিস্তারিত ব্যাখ্যা ও সমাধান (ঐচ্ছিক)..."
                value={newQExplanation}
                onFocus={() => setActiveMathTarget('explanation')}
                onChange={(e) => setNewQExplanation(e.target.value)}
                className="font-math w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  পরীক্ষায় প্রশ্ন যোগ করুন
                </button>
              </div>
            </form>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Modal: Per-Exam Participants & Results */}
      <AdaptiveModalPortal
        isOpen={Boolean(resultsModalExam)}
        onClose={() => setResultsModalExam(null)}
        baseZIndex={85}
        bottomSheetOnMobile
      >
        {resultsModalExam && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 max-w-2xl w-full shadow-2xl space-y-4 max-h-full flex flex-col min-h-0 overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <div className="min-w-0 pr-2">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  অংশগ্রহণকারী ও ফলাফল: {resultsModalExam.titleBn}
                </h3>
                <p className="text-xs text-slate-500">
                  মোট অংশগ্রহণকারী: {examResultsList.length} জন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResultsModalExam(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {resultsLoading ? (
                <div className="py-10 text-center text-xs text-slate-500 font-semibold">
                  ফলাফল লোড হচ্ছে...
                </div>
              ) : examResultsList.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
                  এই পরীক্ষায় এখনো কোনো শিক্ষার্থী অংশগ্রহণ করেনি।
                </div>
              ) : (
                examResultsList.map((sub, idx) => (
                  <div
                    key={sub.id || idx}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                        <span className="text-slate-400 font-english">#{idx + 1}</span>
                        <span>{sub.userName || 'শিক্ষার্থী'}</span>
                        {sub.rollNumber && (
                          <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold font-english">
                            রোল: {sub.rollNumber}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        সঠিক: {sub.correctAnswersCount ?? 0} • ভুল: {sub.incorrectAnswersCount ?? 0} • সময়: {sub.timeSpentSeconds ?? sub.timeTakenSeconds ?? 0}s
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-black text-indigo-700 font-english">
                        {sub.score} / {sub.totalMarks} ({sub.accuracyPercentage}%)
                      </p>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          sub.isPassed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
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
    </div>
  );
};
