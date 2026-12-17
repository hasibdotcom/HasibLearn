import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  UserCheck,
  Award,
  HelpCircle,
  BookOpen,
  Layers,
  FileText,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Activity,
  Shield,
  Trash2,
  Plus,
  Video,
  RefreshCw,
  Calendar,
  CheckCircle2,
  Server,
  HardDrive,
  Radio,
  MessageSquare,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AdminDashboardStats, adminService } from '../../services/adminService';
import { UserProfile, AdminAuditLog, AdminEnterpriseModuleId } from '../../types';
import { teamPermissionService } from '../../services/teamPermissionService';
import { trashService } from '../../services/trashService';
import { securityAlertService } from '../../services/securityAlertService';

interface AdminOverviewTabProps {
  stats: AdminDashboardStats;
  user: UserProfile | null;
  backendPayload?: any;
  onNavigateModule: (mod: AdminEnterpriseModuleId, subTab?: string) => void;
  onOpenCreateQuestion?: () => void;
  onOpenUploadPdf?: () => void;
  onOpenUploadVideo?: () => void;
}

type DateRangeKey = 'today' | '7d' | '30d' | 'this_month' | 'prev_month' | 'custom';

const MiniSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const safe = values.length >= 2 ? values : [0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = Math.max(1, max - min);
  const w = 72;
  const h = 24;
  const pts = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * w;
      const y = h - ((v - min) / span) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
};

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  user,
  backendPayload,
  onNavigateModule,
  onOpenCreateQuestion,
  onOpenUploadPdf,
  onOpenUploadVideo,
}) => {
  const isOwner = teamPermissionService.isOwner(user);
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState(() => new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10));
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [liveData, setLiveData] = useState<any>(backendPayload || null);
  const [loading, setLoading] = useState(false);

  const loadRangeData = useCallback(async (key: DateRangeKey, from?: string, to?: string) => {
    setLoading(true);
    try {
      const res = await adminService.fetchDashboardSummary(key, from, to);
      if (res) setLiveData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  const initialPayloadSkippedRef = React.useRef(false);

  useEffect(() => {
    if (backendPayload && !liveData) {
      setLiveData(backendPayload);
    }
  }, [backendPayload, liveData]);

  useEffect(() => {
    if (!initialPayloadSkippedRef.current && rangeKey === '30d' && backendPayload) {
      initialPayloadSkippedRef.current = true;
      return;
    }
    initialPayloadSkippedRef.current = true;
    if (rangeKey === 'custom') {
      loadRangeData('custom', customFrom, customTo);
    } else {
      loadRangeData(rangeKey);
    }
  }, [rangeKey, customFrom, customTo, loadRangeData, backendPayload]);

  const sum = liveData?.summary || {};
  const charts = liveData?.charts || {};
  const dailySeries: Array<{
    date: string;
    label: string;
    registrations: number;
    activeUsers: number;
    examSubmissions: number;
    questionsAdded: number;
  }> = Array.isArray(charts.dailySeries) ? charts.dailySeries : [];
  const subjectStats: Array<{
    subjectNameBn: string;
    attempts: number;
    examsCount: number;
    avgAccuracy: number;
  }> = Array.isArray(charts.subjectStats) ? charts.subjectStats : [];

  const recentActivities: any[] = Array.isArray(liveData?.recentActivities)
    ? liveData.recentActivities
    : adminService.getAuditLogs().slice(0, 8);
  const sys = liveData?.systemStatus || {};

  const totalStudents = sum.totalStudents ?? stats.totalStudents;
  const totalTeachers = sum.totalTeachers ?? stats.totalTeachers;
  const totalAdmins = sum.totalAdmins ?? stats.totalAdmins ?? 0;
  const todaysNew = sum.todaysNewStudents ?? 0;
  const activeStudents = sum.activeUsers ?? stats.activeStudents;
  const totalExams = sum.totalExams ?? stats.totalExams;
  const totalQuestions = sum.totalQuestions ?? stats.totalQuestions;
  const totalCourses = stats.totalCourses;
  const totalSubjects = stats.totalSubjects;
  const publishedMaterials = sum.publishedStudyMaterials ?? (stats.totalBooks + stats.totalTopics);

  const pendingTeacherApps = sum.pendingTeacherApps ?? stats.pendingTeacherAppsCount;
  const openTickets = sum.openTicketsCount ?? stats.pendingReportsCount;
  const unreadDirectMessages = sum.unreadDirectMessagesCount ?? 0;
  const unresAlertsCount = securityAlertService.getUnresolvedCount();
  const trashCount = trashService.getTrashCount();

  const regSpark = dailySeries.slice(-7).map((d) => d.registrations);
  const activeSpark = dailySeries.slice(-7).map((d) => d.activeUsers);
  const subSpark = dailySeries.slice(-7).map((d) => d.examSubmissions);
  const qSpark = dailySeries.slice(-7).map((d) => d.questionsAdded);

  const kpiCards: Array<{
    id: string;
    title: string;
    value: number;
    suffix: string;
    delta?: number | null;
    deltaLabel?: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
    sparkColor: string;
    sparkValues: number[];
    moduleId: AdminEnterpriseModuleId;
  }> = [
    {
      id: 'total_students',
      title: 'মোট শিক্ষার্থী (Total Students)',
      value: totalStudents,
      suffix: 'জন',
      delta: sum.newStudentsDelta ?? null,
      deltaLabel: `+${sum.newStudents ?? 0} পিরিয়ডে`,
      icon: Users,
      accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
      sparkColor: '#2563EB',
      sparkValues: regSpark,
      moduleId: 'students',
    },
    {
      id: 'today_new',
      title: 'আজকের নতুন শিক্ষার্থী',
      value: todaysNew,
      suffix: 'জন',
      delta: sum.todaysNewDelta ?? null,
      deltaLabel: 'গতকালের তুলনায়',
      icon: UserPlus,
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
      sparkColor: '#059669',
      sparkValues: regSpark,
      moduleId: 'students',
    },
    {
      id: 'active_students',
      title: 'সক্রিয় শিক্ষার্থী (Active)',
      value: activeStudents,
      suffix: 'জন',
      delta: null,
      deltaLabel: `পিরিয়ডে সক্রিয়: ${sum.activeStudentsInPeriod ?? 0}`,
      icon: UserCheck,
      accent: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50',
      sparkColor: '#4F46E5',
      sparkValues: activeSpark,
      moduleId: 'students',
    },
    {
      id: 'total_exams',
      title: 'মোট পরীক্ষা (Total Exams)',
      value: totalExams,
      suffix: 'টি',
      delta: sum.submissionsDelta ?? null,
      deltaLabel: `সক্রিয়: ${sum.activeExams ?? 0} টি`,
      icon: Award,
      accent: 'text-violet-600 bg-violet-50 dark:bg-violet-950/50',
      sparkColor: '#7C3AED',
      sparkValues: subSpark,
      moduleId: 'exam_management',
    },
    {
      id: 'total_questions',
      title: 'মোট প্রশ্ন সংখ্যা',
      value: totalQuestions,
      suffix: 'টি',
      delta: null,
      deltaLabel: 'MCQ প্রশ্ন ব্যাংক',
      icon: HelpCircle,
      accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50',
      sparkColor: '#0891B2',
      sparkValues: qSpark,
      moduleId: 'question_bank',
    },
    {
      id: 'total_courses',
      title: 'মোট কোর্স (Courses)',
      value: totalCourses,
      suffix: 'টি',
      delta: null,
      deltaLabel: `ক্লাস: ${stats.totalVideoClasses}`,
      icon: BookOpen,
      accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
      sparkColor: '#D97706',
      sparkValues: [totalCourses, totalCourses],
      moduleId: 'study_management',
    },
    {
      id: 'total_subjects',
      title: 'মোট বিষয় (Subjects)',
      value: totalSubjects,
      suffix: 'টি',
      delta: null,
      deltaLabel: `${stats.totalTopics} টপিক • ${stats.totalSubtopics} সাবটপিক`,
      icon: Layers,
      accent: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50',
      sparkColor: '#9333EA',
      sparkValues: [totalSubjects, totalSubjects],
      moduleId: 'study_management',
    },
    {
      id: 'published_materials',
      title: 'প্রকাশিত স্টাডি ম্যাটেরিয়াল',
      value: publishedMaterials,
      suffix: 'টি',
      delta: null,
      deltaLabel: `PDF/নোট: ${sum.totalNotesCount ?? stats.totalBooks}`,
      icon: FileText,
      accent: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50',
      sparkColor: '#0D9488',
      sparkValues: [publishedMaterials, publishedMaterials],
      moduleId: 'study_management',
    },
  ];

  const passRate = sum.passRate ?? stats.passRate ?? 0;
  const avgScore = sum.avgScore ?? stats.avgScore ?? 0;
  const completedSubs = sum.completedExamSubmissions ?? stats.totalExamAttempts ?? 0;

  return (
    <div className="space-y-5">
      {/* 1. Date Range & Refresh Control Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {isOwner ? 'Hasib Learn এন্টারপ্রাইজ ওভারভিউ' : 'অ্যাডমিন পারফরম্যান্স ওভারভিউ'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            সার্ভার, ফায়ারস্টোর ও অ্যাক্টিভিটি লগ থেকে সরাসরি রিয়েল-টাইম পরিসংখ্যান।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="w-4 h-4 text-slate-400 mr-1 hidden sm:block" />
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'this_month', label: 'This Month' },
              { id: 'prev_month', label: 'Previous Month' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRangeKey(r.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                rangeKey === r.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => loadRangeData(rangeKey, customFrom, customTo)}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {rangeKey === 'custom' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300">কাস্টম তারিখ:</span>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <span className="text-slate-400">থেকে</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>
      )}

      {/* 1.5 Explicit 3-Role Breakdown Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateModule('students')}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/30 dark:to-slate-900 border border-purple-200/80 dark:border-purple-800/60 hover:border-purple-400 text-left transition-all cursor-pointer shadow-xs"
        >
          <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300 block truncate">
            মোট অ্যাডমিন
          </span>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {totalAdmins.toLocaleString('en-US')}{' '}
            <span className="text-[11px] font-semibold text-slate-400">জন</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('exam_management', 'teachers')}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-400 text-left transition-all cursor-pointer shadow-xs"
        >
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block truncate">
            মোট শিক্ষক
          </span>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {totalTeachers.toLocaleString('en-US')}{' '}
            <span className="text-[11px] font-semibold text-slate-400">জন</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('students')}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/30 dark:to-slate-900 border border-blue-200/80 dark:border-blue-800/60 hover:border-blue-400 text-left transition-all cursor-pointer shadow-xs"
        >
          <span className="text-[11px] font-bold text-blue-700 dark:text-blue-300 block truncate">
            মোট শিক্ষার্থী
          </span>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {totalStudents.toLocaleString('en-US')}{' '}
            <span className="text-[11px] font-semibold text-slate-400">জন</span>
          </p>
        </button>
      </div>

      {/* 2. 8 Real KPI Cards with Sparklines & Deltas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const hasDelta = typeof card.delta === 'number';
          const positive = (card.delta || 0) >= 0;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateModule(card.moduleId)}
              className="text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs hover:border-indigo-400 dark:hover:border-indigo-600 transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {card.title}
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {card.value.toLocaleString('en-US')}{' '}
                    <span className="text-xs font-semibold text-slate-400">{card.suffix}</span>
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 min-w-0">
                  {hasDelta && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums whitespace-nowrap ${
                        positive
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {positive ? '+' : ''}
                      {card.delta}%
                    </span>
                  )}
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {card.deltaLabel}
                  </span>
                </div>
                <MiniSparkline values={card.sparkValues} color={card.sparkColor} />
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Action Queue Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateModule('exam_management', 'teachers')}
          className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 truncate">শিক্ষক আবেদন কিউ</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {pendingTeacherApps} টি পেন্ডিং
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-600 whitespace-nowrap">যাচাই &rarr;</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('feedback_support')}
          className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-400 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 truncate">সাপোর্ট, মেসেজ ও রিপোর্ট</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {openTickets} টিকিট · {unreadDirectMessages} নতুন মেসেজ
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-rose-600 whitespace-nowrap">সমাধান &rarr;</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('admin_security')}
          className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-400 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 truncate">সিকিউরিটি অ্যালার্ট</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {unresAlertsCount > 0 ? `${unresAlertsCount} টি অ্যালার্ট` : 'সুরক্ষিত'}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-purple-600 whitespace-nowrap">নিরীক্ষা &rarr;</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('admin_security', 'trash')}
          className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 truncate">রিসাইকেল বিন</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {trashCount} টি আইটেম
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">রিস্টোর &rarr;</span>
        </button>
      </div>

      {/* 4. Recharts Analytics Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Daily Activity & Registrations Area Chart */}
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                দৈনিক রেজিস্ট্রেশন, সক্রিয়তা ও পরীক্ষা অংশগ্রহণ
              </h3>
              <p className="text-[11px] text-slate-500">
                নির্বাচিত সময়সীমার প্রকৃত ডেটা ট্রেন্ড (Real Backend Timeseries)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-bold text-emerald-600">পাস রেট: {passRate}%</span>
              <span className="font-bold text-indigo-600">গড় স্কোর: {avgScore}</span>
              <span className="font-bold text-slate-600 dark:text-slate-300">জমা: {completedSubs}</span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            {dailySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                নির্বাচিত পিরিয়ডে কোনো টাইমলাইন ডেটা পাওয়া যায়নি।
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="subGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.35} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F8FAFC',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="registrations"
                    name="নতুন শিক্ষার্থী"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#regGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="activeUsers"
                    name="সক্রিয় ইউজার"
                    stroke="#0EA5E9"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    type="monotone"
                    dataKey="examSubmissions"
                    name="পরীক্ষা জমা"
                    stroke="#059669"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#subGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Subject-wise Performance Bar Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              বিষয়ভিত্তিক পরীক্ষা ও গড় নির্ভুলতা
            </h3>
            <p className="text-[11px] text-slate-500">সাবমিশন ও পরীক্ষার সংখ্যা অনুযায়ী</p>
          </div>

          <div className="h-[260px] w-full">
            {subjectStats.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 text-center px-4">
                এখনো কোনো বিষয়ভিত্তিক পরীক্ষার ডেটা রেকর্ড হয়নি।
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectStats} layout="vertical" margin={{ top: 5, right: 16, left: 8, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.3} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis
                    dataKey="subjectNameBn"
                    type="category"
                    width={95}
                    tick={{ fontSize: 10, fill: '#64748B' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F8FAFC',
                    }}
                  />
                  <Bar dataKey="examsCount" name="মোট পরীক্ষা" fill="#6366F1" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="attempts" name="অংশগ্রহণ" fill="#10B981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 5. Quick Actions + Recent Activities + Verifiable System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick Actions */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            দ্রুত অ্যাডমিন অ্যাকশন (Quick Actions)
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => (onOpenCreateQuestion ? onOpenCreateQuestion() : onNavigateModule('question_bank'))}
              className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 text-left cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 text-indigo-600 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">নতুন প্রশ্ন</p>
              <span className="text-[10px] text-slate-500">প্রশ্ন স্টুডিও</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('exam_management')}
              className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 text-left cursor-pointer transition-colors"
            >
              <Award className="w-4 h-4 text-emerald-600 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">নতুন পরীক্ষা</p>
              <span className="text-[10px] text-slate-500">মডেল টেস্ট</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenUploadPdf ? onOpenUploadPdf() : onNavigateModule('study_management', 'content'))}
              className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/60 border border-amber-100 dark:border-amber-900/50 text-left cursor-pointer transition-colors"
            >
              <FileText className="w-4 h-4 text-amber-600 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">PDF / নোট</p>
              <span className="text-[10px] text-slate-500">স্টাডি লাইব্রেরি</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenUploadVideo ? onOpenUploadVideo() : onNavigateModule('study_management', 'content'))}
              className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-950/60 border border-purple-100 dark:border-purple-900/50 text-left cursor-pointer transition-colors"
            >
              <Video className="w-4 h-4 text-purple-600 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">ভিডিও ক্লাস</p>
              <span className="text-[10px] text-slate-500">কোর্স লেকচার</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('notifications')}
              className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-950/60 border border-sky-100 dark:border-sky-900/50 text-left cursor-pointer transition-colors"
            >
              <Radio className="w-4 h-4 text-sky-600 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">নোটিশ পাঠান</p>
              <span className="text-[10px] text-slate-500">লাইভ ব্রডকাস্ট</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('reports_analytics')}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left cursor-pointer transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-slate-700 dark:text-slate-300 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">রিপোর্ট এক্সপোর্ট</p>
              <span className="text-[10px] text-slate-500">CSV / Excel</span>
            </button>
          </div>
        </div>

        {/* Real Recent Activities */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              <span>সাম্প্রতিক অ্যাক্টিভিটি লগ</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateModule('admin_security')}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer whitespace-nowrap"
            >
              সব দেখুন &rarr;
            </button>
          </div>

          <div className="space-y-2 max-h-[240px] overflow-y-auto">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                এখনো কোনো অ্যাডমিন অ্যাক্টিভিটি রেকর্ড হয়নি।
              </p>
            ) : (
              recentActivities.map((log: any) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-2">
                      {log.detailsBn}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {log.actorName || log.adminName || log.actorEmail || 'Admin'} •{' '}
                      {log.timestamp ? new Date(log.timestamp).toLocaleString('bn-BD') : ''}
                    </p>
                  </div>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold shrink-0 whitespace-nowrap">
                    {log.action}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Verifiable System Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-600" />
              <span>সিস্টেম হেলথ ও স্ট্যাটাস</span>
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
              {sys.backendServer === 'healthy' ? 'Operational' : 'Active'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <span className="text-slate-500">Firestore Database</span>
              <span className={`font-bold flex items-center gap-1 ${sys.firestoreConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {sys.firestoreConnected ? 'Connected' : sys.firestoreConfigured ? 'Configured (Offline)' : 'Local Store'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <span className="text-slate-500">Storage Engine</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                {sys.storageMode || 'Persistent Store'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <span className="text-slate-500">App Version & Live SSE</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                v{sys.appVersion || '1.2.0'} • {sys.sseClientsConnected ?? 0} clients
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5" /> শেষ ব্যাকআপ
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {sys.lastBackupAt ? new Date(sys.lastBackupAt).toLocaleDateString('bn-BD') : 'ব্যাকআপ নেওয়া হয়নি'}
              </span>
            </div>
            {sys.maintenanceMode && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>মেইনটেন্যান্স মোড বর্তমানে চালু রয়েছে</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
