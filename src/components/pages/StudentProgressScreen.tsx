import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Flame,
  Award,
  Clock,
  Target,
  CheckCircle2,
  AlertTriangle,
  Zap,
  BarChart3,
  Calendar,
  Sparkles,
  BookOpen,
  ChevronDown,
  ChevronRight,
  PlayCircle,
  HelpCircle,
  Trophy,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sliders,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  UserProfile,
  ScreenType,
  StudentProgress,
  SubjectPerformanceDetail,
  DailyGoal,
  StudyStreak,
} from '../../types';
import { progressGamificationService } from '../../services/progressGamificationService';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { safeApiFetch } from '../../services/apiConfig';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface StudentProgressScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType, params?: Record<string, any>) => void;
}

export const StudentProgressScreen: React.FC<StudentProgressScreenProps> = ({
  user,
  onNavigate,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'progress',
      pageTitleBn: 'শিক্ষার্থী অগ্রগতি ও অ্যানালিটিক্স',
      pageType: 'progress',
    },
    {
      pageTitleBn: 'শিক্ষার্থী অগ্রগতি ও অ্যানালিটিক্স',
      pageType: 'progress',
    }
  );
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [streak, setStreak] = useState<StudyStreak | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'subjects' | 'charts' | 'ai_analysis'>('overview');
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  
  // AI analysis state
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Daily goal modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalTargetQ, setGoalTargetQ] = useState(20);
  const [goalTargetMin, setGoalTargetMin] = useState(30);
  const [claimingBonus, setClaimingBonus] = useState(false);
  const [bonusClaimedMessage, setBonusClaimedMessage] = useState<string | null>(null);

  useEffect(() => {
    void loadAllData();
    return progressGamificationService.subscribe(() => {
      void loadAllData();
    });
  }, [user?.id, user?.uid]);

  const loadAllData = async () => {
    const [p, g, s] = await Promise.all([
      progressGamificationService.getProgress(),
      progressGamificationService.getDailyGoal(),
      progressGamificationService.getStreak(),
    ]);
    setProgress(p);
    setDailyGoal(g);
    setStreak(s);
    setGoalTargetQ(g.targetQuestions);
    setGoalTargetMin(g.targetStudyMinutes);
    setExpandedSubjectId((prev) => prev || p.subjectPerformance[0]?.subjectId || null);
    setExpandedTopicId((prev) => prev || p.subjectPerformance[0]?.topics?.[0]?.topicId || null);
  };

  const handleClaimBonus = async () => {
    setClaimingBonus(true);
    const result = await progressGamificationService.claimGoalBonus();
    setClaimingBonus(false);
    if (result.success) {
      setBonusClaimedMessage(`+${result.pointsAwarded} XP বোনাস যুক্ত হয়েছে! 🎉`);
      await loadAllData();
      setTimeout(() => setBonusClaimedMessage(null), 3500);
    }
  };

  const handleSaveGoal = async () => {
    const updated = await progressGamificationService.updateDailyGoalTarget(goalTargetQ, goalTargetMin, 1);
    setDailyGoal(updated);
    setShowGoalModal(false);
  };

  const handleRunAiAnalysis = async () => {
    if (!progress) return;
    setIsAnalyzing(true);
    try {
      const res = await safeApiFetch('/api/progress/ai-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentProgress: progress,
          subjectPerformance: progress.subjectPerformance,
          targetExam: user?.targetExam || 'HSC / Admission / BCS',
        }),
      });
      if (res.ok && res.data?.analysis) {
        setAiAnalysis(res.data.analysis);
      }
    } catch (e) {
      console.warn('Progress analysis fetch error:', e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStartPracticeSubtopic = (subjectId: string, subtopicId: string) => {
    onNavigate('question_bank', { subjectId, subtopicId });
  };

  if (!progress) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 dark:bg-[#0B1220]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">শিক্ষার্থীর অগ্রগতি লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  const studyHours = Math.floor(progress.totalStudyTimeMinutes / 60);
  const studyMinutesRemainder = progress.totalStudyTimeMinutes % 60;

  return (
    <div className="flex-1 bg-slate-50 dark:bg-[#0B1220] pb-24 sm:pb-16 space-y-4">
      {/* Top Banner Header */}
      <EditableElement elementKey="progress_top_banner" titleBn="পারফর্মেন্স ও অগ্রগতি ড্যাশবোর্ড হেডার" type="banner" disableDirectClick>
      <div className="bg-gradient-to-r from-blue-800 via-indigo-900 to-slate-900 text-white p-5 rounded-b-3xl shadow-md">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold mb-0.5">
                <Sparkles className="w-3 h-3" />
                <span>পারফর্মেন্স ও অগ্রগতি ড্যাশবোর্ড</span>
              </div>
              <h2 className="text-lg font-black">{user?.name || 'শিক্ষার্থী'}</h2>
              <p className="text-xs text-blue-200">{user?.targetExam || 'লক্ষ্য নির্ধারিত নেই'}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <AdminQuickEditToggle tone="dark" compact />
            <button
              onClick={() => onNavigate('leaderboard')}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-amber-950 font-bold text-xs flex items-center gap-1.5 shadow-md hover:bg-amber-300 transition-all shrink-0 tabular-nums cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>{user?.rank && user.rank > 0 ? `#${user.rank} র‍্যাংক` : 'র‍্যাংকিং নেই'}</span>
            </button>
          </div>
        </div>

        {/* 4 Core Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
            <span className="text-2xl font-black font-english text-white">
              {progress.accuracy}%
            </span>
            <p className="text-[11px] font-semibold text-blue-200 mt-0.5">গড় নির্ভুলতা</p>
            <span className="text-[10px] text-emerald-300 font-medium">
              {progress.correctAnswers}টি সঠিক / {progress.wrongAnswers}টি ভুল
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
            <span className="text-2xl font-black font-english text-amber-300 flex items-center justify-center gap-1">
              <Flame className="w-5 h-5 fill-amber-300" />
              {streak?.currentStreak || progress.currentStreak} দিন
            </span>
            <p className="text-[11px] font-semibold text-blue-200 mt-0.5">বর্তমান স্ট্রিক</p>
            <span className="text-[10px] text-amber-200 font-medium">
              সর্বোচ্চ {streak?.longestStreak || progress.longestStreak} দিন 🔥
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
            <span className="text-2xl font-black font-english text-cyan-300">
              {progress.completedExams}
            </span>
            <p className="text-[11px] font-semibold text-blue-200 mt-0.5">মডেল টেস্ট সম্পন্ন</p>
            <span className="text-[10px] text-cyan-200 font-medium">
              গড় স্কোর: {progress.averageScore}%
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
            <span className="text-2xl font-black font-english text-emerald-300">
              {progress.totalPoints}
            </span>
            <p className="text-[11px] font-semibold text-blue-200 mt-0.5">মোট পয়েন্ট (XP)</p>
            <span className="text-[10px] text-emerald-200 font-medium">
              {progress.achievementCount}টি অর্জন আনলক 🏆
            </span>
          </div>
        </div>
      </div>
      </EditableElement>

      <div className="px-4 space-y-4">
        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-200/80 dark:bg-slate-800/90 rounded-2xl text-xs font-bold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 rounded-xl transition-all ${
              activeTab === 'overview'
                ? 'bg-white text-blue-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            সারসংক্ষেপ
          </button>
          <button
            onClick={() => setActiveTab('subjects')}
            className={`py-2 rounded-xl transition-all ${
              activeTab === 'subjects'
                ? 'bg-white text-blue-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            বিষয়ভিত্তিক
          </button>
          <button
            onClick={() => setActiveTab('charts')}
            className={`py-2 rounded-xl transition-all ${
              activeTab === 'charts'
                ? 'bg-white text-blue-800 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            গ্রাফ ও ট্রেন্ড
          </button>
          <button
            onClick={() => {
              setActiveTab('ai_analysis');
              if (!aiAnalysis) handleRunAiAnalysis();
            }}
            className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
              activeTab === 'ai_analysis'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-indigo-700 hover:text-indigo-950 dark:text-indigo-300 dark:hover:text-indigo-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>এআই রিপোর্ট</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Daily Goal Card */}
            {dailyGoal && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5 overflow-hidden">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <div className="p-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                      <Target className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          আজকের অধ্যয়ন লক্ষ্য (Daily Goal)
                        </h3>
                        <button
                          onClick={() => setShowGoalModal(true)}
                          className="text-[10.5px] font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0"
                        >
                          <Sliders className="w-3 h-3" />
                          লক্ষ্য পরিবর্তন
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                        {dailyGoal.completedQuestions}/{dailyGoal.targetQuestions}টি প্রশ্ন •{' '}
                        {dailyGoal.completedStudyMinutes}/{dailyGoal.targetStudyMinutes} মিনিট পড়াশোনা
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] font-black font-english px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 shrink-0">
                    {dailyGoal.completionPercentage}%
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        dailyGoal.completionPercentage >= 100
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                      }`}
                      style={{ width: `${Math.min(100, dailyGoal.completionPercentage)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span>শুরু: ০%</span>
                    <span>
                      {dailyGoal.isCompleted ? '🎉 লক্ষ্য অর্জিত!' : `আর ${100 - dailyGoal.completionPercentage}% বাকি`}
                    </span>
                    <span>টার্গেট: ১০০%</span>
                  </div>
                </div>

                {/* Claim bonus button */}
                {dailyGoal.isCompleted && !dailyGoal.bonusPointsClaimed && (
                  <div className="pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleClaimBonus}
                      disabled={claimingBonus}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Trophy className="w-4 h-4 text-amber-300" />
                      <span>+{dailyGoal.bonusPoints} XP বোনাস ক্লেইম করুন</span>
                    </Button>
                  </div>
                )}

                {bonusClaimedMessage && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold text-center animate-fade-in">
                    {bonusClaimedMessage}
                  </div>
                )}
              </div>
            )}

            {/* Weekly Study Streak Visual Tracker */}
            {streak && (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                      <Flame className="w-4 h-4 fill-amber-500" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">সাপ্তাহিক স্ট্রিক ও লার্নিং অ্যাক্টিভিটি</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">প্রতিদিন পরীক্ষা বা কুইজ দিয়ে স্ট্রিক ধরে রাখুন</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                    টানা {streak.currentStreak} দিন সক্রিয় 🔥
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 pt-1 text-center">
                  {streak.weeklyActiveDays.map((d, i) => (
                    <div
                      key={i}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-between gap-1 transition-all ${
                        d.isToday
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : d.active
                          ? 'bg-amber-50/80 dark:bg-amber-950/45 border-amber-200 dark:border-amber-700/60 text-slate-800 dark:text-amber-100'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-bold">{d.dayBn}</span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                          d.isToday
                            ? 'bg-[#FFFFFF] text-blue-700'
                            : d.active
                            ? 'bg-amber-400 text-amber-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {d.active ? '✓' : '•'}
                      </span>
                      <span className="text-[9px] font-medium opacity-80 font-english">{d.xpEarned}xp</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Extended Metric Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                  <span>মোট পড়ার সময়</span>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {studyHours} ঘণ্টা {studyMinutesRemainder} মিনিট
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>কোর্স ও ক্লাস সম্পন্ন</span>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {progress.classesCompleted}টি ক্লাস ({progress.courseCompletionPercentage}%)
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-1 col-span-2 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>এআই ব্যবহার</span>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white font-english tabular-nums">
                  {progress.aiUsageCount}টি ডাউট সমাধান
                </p>
              </div>
            </div>

            {/* Dynamic Weak Subtopics Recommendation Banner (Derived from Real Performance) */}
            {(() => {
              const weakSubtopics: {
                subjectId: string;
                subjectNameBn: string;
                subtopicId: string;
                subtopicNameBn: string;
                accuracy: number;
              }[] = [];
              (progress.subjectPerformance || []).forEach((subj) => {
                (subj.topics || []).forEach((topic) => {
                  (topic.subtopics || []).forEach((st) => {
                    if (st.questionsAttempted > 0 && st.accuracy < 70) {
                      weakSubtopics.push({
                        subjectId: subj.subjectId,
                        subjectNameBn: subj.subjectNameBn,
                        subtopicId: st.subtopicId,
                        subtopicNameBn: st.subtopicNameBn,
                        accuracy: st.accuracy,
                      });
                    }
                  });
                });
              });
              weakSubtopics.sort((a, b) => a.accuracy - b.accuracy);

              if (weakSubtopics.length === 0) {
                return (
                  <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 space-y-2">
                    <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
                      <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <h4 className="text-xs font-bold">অনুশীলনের পরামর্শ</h4>
                    </div>
                    <p className="text-xs text-blue-800 dark:text-blue-200/90">
                      {progress.totalQuestionsSolved > 0
                        ? 'চমৎকার! আপনার অনুশীলনকৃত বিষয়গুলোতে কোনো দুর্বল অধ্যায় (৭০%-এর নিচে) পাওয়া যায়নি।'
                        : 'আপনার প্রকৃত দুর্বল ও শক্তিশালী বিষয় নির্ণয় করতে প্রশ্নব্যাংক থেকে অনুশীলন শুরু করুন।'}
                    </p>
                    <div className="pt-1">
                      <button
                        onClick={() => onNavigate('question_bank')}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        প্রশ্নব্যাংকে অনুশীলন করুন
                      </button>
                    </div>
                  </div>
                );
              }

              const topWeak = weakSubtopics.slice(0, 2);
              return (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/45 dark:to-orange-950/40 border border-amber-200 dark:border-amber-800/60 space-y-2">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <h4 className="text-xs font-bold">দুর্বল বিষয়ে তাৎক্ষণিক অনুশীলন</h4>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-100/90">
                    {topWeak.map((w, idx) => (
                      <React.Fragment key={`${w.subjectId}_${w.subtopicId}`}>
                        {idx > 0 && ' এবং '}
                        {w.subjectNameBn} বিষয়ের{' '}
                        <span className="font-bold">"{w.subtopicNameBn}"</span> ({w.accuracy}%)
                      </React.Fragment>
                    ))}{' '}
                    অধ্যায়ে আরও অনুশীলন প্রয়োজন।
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    {topWeak.map((w, idx) => (
                      <button
                        key={`${w.subjectId}_${w.subtopicId}`}
                        onClick={() => handleStartPracticeSubtopic(w.subjectId, w.subtopicId)}
                        className={
                          idx === 0
                            ? 'px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs cursor-pointer'
                            : 'px-3 py-1.5 rounded-xl bg-white border border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200 font-bold text-xs hover:bg-amber-100/50 dark:hover:bg-amber-950/60 cursor-pointer'
                        }
                      >
                        {w.subtopicNameBn} প্র্যাকটিস
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 2: SUBJECT HIERARCHY PERFORMANCE */}
        {activeTab === 'subjects' && (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>
                  <strong>Subject ➔ Topic ➔ Subtopic</strong> নির্ভুলতা অনুযায়ী দুর্বল অংশ শনাক্ত করে
                  অনুশীলন করুন।
                </span>
              </div>
            </div>

            {progress.subjectPerformance.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-2.5">
                <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  এখনো কোনো বিষয়ে প্রশ্ন অনুশীলন বা পরীক্ষা দেওয়া হয়নি
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  পরীক্ষা বা প্রশ্নব্যাংক থেকে প্রশ্ন সমাধান করলে বিষয়ভিত্তিক বিশ্লেষণ এখানে যুক্ত হবে।
                </p>
                <button
                  onClick={() => onNavigate('question_bank')}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  প্রশ্নব্যাংক শুরু করুন
                </button>
              </div>
            ) : (
            progress.subjectPerformance.map((subj) => {
              const isSubjExpanded = expandedSubjectId === subj.subjectId;
              return (
                <div
                  key={subj.subjectId}
                  className="bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden"
                >
                  {/* Level 1: Subject Header */}
                  <div
                    onClick={() => setExpandedSubjectId(isSubjExpanded ? null : subj.subjectId)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-[#18233D] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-8 rounded-full ${subj.color}`} />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{subj.subjectNameBn}</h4>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{subj.statusBn}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {subj.questionsAttempted}টি প্রশ্ন • {subj.correct} সঠিক • {subj.wrong} ভুল
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-sm font-black font-english text-slate-900 dark:text-white">
                          {subj.accuracy}%
                        </span>
                        <p className="text-[10px] text-slate-400">নির্ভুলতা</p>
                      </div>
                      {isSubjExpanded ? (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Level 2: Topics Hierarchy */}
                  {isSubjExpanded && (
                    <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1528] p-3 space-y-2.5">
                      {subj.topics.map((topic) => {
                        const isTopExpanded = expandedTopicId === topic.topicId;
                        return (
                          <div
                            key={topic.topicId}
                            className="bg-white dark:bg-[#131C31] rounded-xl border border-slate-200/90 dark:border-slate-800 overflow-hidden"
                          >
                            <div
                              onClick={() => setExpandedTopicId(isTopExpanded ? null : topic.topicId)}
                              className="p-3 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 dark:hover:bg-[#18233D]"
                            >
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                <div>
                                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100">{topic.topicNameBn}</h5>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {topic.questionsAttempted}টি প্রশ্ন সমাধান
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold font-english text-slate-700 dark:text-slate-200">
                                  {topic.accuracy}%
                                </span>
                                {isTopExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-slate-400" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                            </div>

                            {/* Level 3: Subtopics Breakdown */}
                            {isTopExpanded && (
                              <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-2 bg-slate-50/40 dark:bg-[#0E172A]">
                                {topic.subtopics.map((st) => (
                                  <div
                                    key={st.subtopicId}
                                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
                                      st.isWeak
                                        ? 'bg-rose-50/50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/60'
                                        : 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-800'
                                    }`}
                                  >
                                    <div className="space-y-0.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-bold text-slate-800">
                                          {st.subtopicNameBn}
                                        </span>
                                        {st.isWeak && (
                                          <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                                            দুর্বল অধ্যায়
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-slate-500">
                                        সমাধান: {st.questionsAttempted}টি ({st.correct} সঠিক, {st.wrong} ভুল)
                                      </p>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0">
                                      <div className="text-right">
                                        <span
                                          className={`text-xs font-black font-english ${
                                            st.accuracy >= 80
                                              ? 'text-emerald-600'
                                              : st.accuracy >= 70
                                              ? 'text-indigo-600'
                                              : 'text-rose-600'
                                          }`}
                                        >
                                          {st.accuracy}%
                                        </span>
                                        <p className="text-[9px] text-slate-400">Accuracy</p>
                                      </div>

                                      <button
                                        onClick={() =>
                                          handleStartPracticeSubtopic(subj.subjectId, st.subtopicId)
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
                                      >
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        <span>অনুশীলন শুরু করুন</span>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
            )}
          </div>
        )}

        {/* TAB 3: PERFORMANCE CHARTS */}
        {activeTab === 'charts' && (
          <div className="space-y-4">
            {/* Weekly Accuracy & Score Trend Chart */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">সাপ্তাহিক স্কোর ও নির্ভুলতার অগ্রগতি</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">বিগত ৫ সপ্তাহের ধারাবাহিক পারফর্মেন্স গ্রাফ</p>
              </div>

              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={progress.weeklyScoreHistory}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="weekBn" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      name="গড় স্কোর (%)"
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#scoreGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="accuracy"
                      name="নির্ভুলতা (%)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#accGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Questions Solved (Correct vs Wrong) */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">দৈনিক প্রশ্ন সমাধানের অনুপাত</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">চলতি সপ্তাহের সঠিক ও ভুল উত্তরের পরিসংখ্যান</p>
              </div>

              <div className="h-52 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progress.questionsHistory}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="dayBn" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                    <Bar dataKey="correct" name="সঠিক উত্তর" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="wrong" name="ভুল উত্তর" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Progress Bar Chart */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">মাসিক প্রশ্ন অনুশীলন ও স্কোর</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">মাস অনুযায়ী অনুশীলন করা মোট প্রশ্নের সংখ্যা</p>
              </div>

              <div className="h-48 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progress.monthlyScoreHistory}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="monthBn" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="questions" name="প্রশ্ন সমাধান" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AI PERFORMANCE ANALYSIS */}
        {activeTab === 'ai_analysis' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  <h3 className="text-base font-bold">Hasib Learn এআই পারফর্মেন্স ডায়াগনস্টিকস</h3>
                </div>
                <button
                  onClick={handleRunAiAnalysis}
                  disabled={isAnalyzing}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  <span>পুনরায় বিশ্লেষণ</span>
                </button>
              </div>
              <p className="text-xs text-blue-200">
                আপনার প্রকৃত পরীক্ষার ফলাফল ও নির্ভুলতার ডেটা বিশ্লেষণ করে এই রিপোর্ট তৈরি করা হয়েছে।
              </p>
            </div>

            {isAnalyzing ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  এআই আপনার দুর্বলতা ও শক্তির পয়েন্টগুলো বিশ্লেষণ করছে...
                </p>
              </div>
            ) : aiAnalysis ? (
              <div className="space-y-4">
                {/* Strengths & Weaknesses Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>শক্তিশালী বিষয় ও টপিক (Strong Areas)</span>
                    </div>
                    <ul className="space-y-1 text-xs text-emerald-950 dark:text-emerald-100 font-medium">
                      {(aiAnalysis.strongSubjectsBn || []).map((s: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <span className="text-emerald-600 dark:text-emerald-400">✔</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 space-y-2">
                    <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold text-xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      <span>দুর্বল বিষয় ও টপিক (Weak Areas)</span>
                    </div>
                    <ul className="space-y-1 text-xs text-rose-950 dark:text-rose-100 font-medium">
                      {(aiAnalysis.weakSubjectsBn || []).map((s: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <span className="text-rose-600 dark:text-rose-400">✖</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Concrete Recommendations List */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>নির্দিষ্ট দুর্বল অধ্যায়ের অ্যাকশন প্ল্যান (Actionable Suggestions)</span>
                  </h4>

                  <div className="space-y-2">
                    {(aiAnalysis.specificRecommendations || []).map((rec: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {rec.subtopicNameBn}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 font-english">
                              {rec.accuracy}% Accuracy
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{rec.recommendationBn}</p>
                        </div>

                        <button
                          onClick={() => onNavigate('question_bank')}
                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shrink-0 self-start sm:self-auto shadow-xs"
                        >
                          প্র্যাকটিস করুন
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Detailed Advice */}
                <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 space-y-2">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 font-bold text-xs">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>এআই একাডেমিক কাউন্সিলর মন্তব্য</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {aiAnalysis.actionableAdviceBn}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Daily Goal Target Edit Universal Modal */}
      <UniversalModal
        isOpen={showGoalModal}
        onClose={() => setShowGoalModal(false)}
        title="দৈনিক অধ্যয়ন লক্ষ্য নির্ধারণ"
        subtitle="প্রতিদিনের প্রস্তুতি আরও সুশৃঙ্খল করতে লক্ষ্য সেট করুন"
        badge="স্টাডি গোল"
        themeColor="blue"
        footer={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowGoalModal(false)}
              className="w-1/2"
            >
              বাতিল
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveGoal}
              className="w-1/2 bg-blue-600 text-white"
            >
              সংরক্ষণ করুন
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              প্রতিদিন প্রশ্ন সমাধানের টার্গেট (সংখ্যা)
            </label>
            <input
              type="number"
              min="5"
              max="100"
              value={goalTargetQ}
              onChange={(e) => setGoalTargetQ(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 focus:outline-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              প্রতিদিন পড়ার সময় (মিনিট)
            </label>
            <input
              type="number"
              min="15"
              max="300"
              value={goalTargetMin}
              onChange={(e) => setGoalTargetMin(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 focus:outline-blue-600"
            />
          </div>
        </div>
      </UniversalModal>
    </div>
  );
};
