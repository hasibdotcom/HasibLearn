import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Layers,
  ListTree,
  Briefcase,
  Layout,
  HelpCircle,
  Clock,
  Target,
  ClipboardCheck,
  GraduationCap,
  ShieldAlert,
} from 'lucide-react';
import {
  AdminEnterpriseModuleId,
  ScreenType,
  UserProfile,
} from '../../types';
import { adminService, AdminDashboardStats } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { questionBankService } from '../../services/questionBankService';
import { teacherApplicationService } from '../../services/teacherApplicationService';
import { examService } from '../../services/examService';
import { trashService } from '../../services/trashService';
import { securityAlertService } from '../../services/securityAlertService';
import { useAdminEdit } from '../../context/AdminEditContext';

// Enterprise Shell
import {
  AdminDashboardShell,
  ADMIN_MODULES,
  AdminNavBadgeMap,
  GlobalSearchCandidate,
} from '../admin/layout/AdminDashboardShell';

// Module Screens
import { AdminOverviewTab } from '../admin/AdminOverviewTab';
import { AdminUsersTab } from '../admin/AdminUsersTab';
import { AdminHierarchyTab } from '../admin/AdminHierarchyTab';
import { AdminContentTab } from '../admin/AdminContentTab';
import { AdminCoursesTab } from '../admin/AdminCoursesTab';
import { AdminUniversalFormatsTab } from '../admin/AdminUniversalFormatsTab';
import { AdminSubjectPrepTab } from '../admin/AdminSubjectPrepTab';
import { AdminJobSolutionTab } from '../admin/AdminJobSolutionTab';
import { AdminHomeContentCMS } from '../admin/AdminHomeContentCMS';
import { AdminVisualCmsTab } from '../admin/AdminVisualCmsTab';
import { AdminQuestionStudioTab } from '../admin/AdminQuestionStudioTab';
import { AdminReviewQueueTab } from '../admin/AdminReviewQueueTab';
import { AdminCoverageDashboard } from '../admin/AdminCoverageDashboard';
import { AdminExamManager } from './AdminExamManager';
import { AdminTeachersTab } from '../admin/AdminTeachersTab';
import { AdminResultsRankingsTab } from '../admin/AdminResultsRankingsTab';
import { AdminBroadcastTab } from '../admin/AdminBroadcastTab';
import { AdminAdsTab } from '../admin/AdminAdsTab';
import { AdminSupportTab } from '../admin/AdminSupportTab';
import { AdminSecurityRbacTab } from '../admin/AdminSecurityRbacTab';
import { AdminAnalyticsReportsTab } from '../admin/AdminAnalyticsReportsTab';
import { AdminAppSettingsTab } from '../admin/AdminAppSettingsTab';

interface AdminPanelScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onLogout?: () => void;
  onOpenVisualEditor?: (pageKey: string) => void;
  onSelectCourse?: (course: any) => void;
  onViewCertificate?: (code: string) => void;
  initialModule?: string;
  initialSubTab?: string;
  onLocationChange?: (moduleId: string, subTab?: string, labelBn?: string) => void;
}

export type AdminTabType = AdminEnterpriseModuleId;

type StudySubTab =
  | 'hierarchy'
  | 'content'
  | 'courses'
  | 'universal_formats'
  | 'subject_prep'
  | 'job_solution'
  | 'visual_cms';

type QuestionBankSubTab = 'questions' | 'review_queue' | 'coverage';
type ExamSubTab = 'exams' | 'teachers';
type SecuritySubTab = 'rbac' | 'sessions' | 'audit' | 'monitoring' | 'trash';

const ALL_MODULE_IDS = new Set<AdminEnterpriseModuleId>(ADMIN_MODULES.map((m) => m.id));

export const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({
  user,
  onNavigate,
  onLogout,
  onOpenVisualEditor,
  onSelectCourse,
  onViewCertificate,
  initialModule,
  initialSubTab,
  onLocationChange,
}) => {
  const isOwner = teamPermissionService.isOwner(user);
  const { setPreviewMode, setCurrentPageContext } = useAdminEdit();

  const resolvedInitMod: AdminEnterpriseModuleId =
    initialModule && ALL_MODULE_IDS.has(initialModule as AdminEnterpriseModuleId)
      ? (initialModule as AdminEnterpriseModuleId)
      : 'dashboard';

  const [activeModule, setActiveModule] = useState<AdminEnterpriseModuleId>(resolvedInitMod);
  const [studySubTab, setStudySubTab] = useState<StudySubTab>(
    resolvedInitMod === 'study_management' &&
      ['hierarchy', 'content', 'courses', 'universal_formats', 'subject_prep', 'job_solution', 'visual_cms'].includes(String(initialSubTab))
      ? (initialSubTab as StudySubTab)
      : 'hierarchy'
  );
  const [qbSubTab, setQbSubTab] = useState<QuestionBankSubTab>(
    resolvedInitMod === 'question_bank' &&
      ['questions', 'review_queue', 'coverage'].includes(String(initialSubTab))
      ? (initialSubTab as QuestionBankSubTab)
      : 'questions'
  );
  const [examSubTab, setExamSubTab] = useState<ExamSubTab>(
    resolvedInitMod === 'exam_management' &&
      ['exams', 'teachers'].includes(String(initialSubTab))
      ? (initialSubTab as ExamSubTab)
      : 'exams'
  );
  const [securitySubTab, setSecuritySubTab] = useState<SecuritySubTab>(
    resolvedInitMod === 'admin_security' &&
      ['rbac', 'sessions', 'audit', 'monitoring', 'trash'].includes(String(initialSubTab))
      ? (initialSubTab as SecuritySubTab)
      : 'rbac'
  );
  const [cmsViewMode, setCmsViewMode] = useState<'home_cms' | 'detailed_papers'>('home_cms');

  const [stats, setStats] = useState<AdminDashboardStats>(() => adminService.getDashboardStats());
  const [backendPayload, setBackendPayload] = useState<any>(null);
  const [rbacMembers, setRbacMembers] = useState<any[]>([]);

  // Badge & Alert counters
  const [pendingReviewCount, setPendingReviewCount] = useState<number>(0);
  const [pendingTeacherAppsCount, setPendingTeacherAppsCount] = useState<number>(0);
  const [pendingTeacherExamsCount, setPendingTeacherExamsCount] = useState<number>(0);
  const [recentErrorsCount, setRecentErrorsCount] = useState<number>(0);
  const [trashCount, setTrashCount] = useState<number>(0);
  const [unresolvedAlertsCount, setUnresolvedAlertsCount] = useState<number>(0);
  const [reportsCount, setReportsCount] = useState<number>(0);
  const [openTicketsCount, setOpenTicketsCount] = useState<number>(0);

  // Content & Studio quick modal routing triggers
  const [contentSubTab, setContentSubTab] = useState<'books' | 'pdfs' | 'classes' | 'hierarchy'>('books');
  const [contentAutoOpenModal, setContentAutoOpenModal] = useState<'note' | 'class' | undefined>(undefined);
  const [questionAutoOpenModal, setQuestionAutoOpenModal] = useState<boolean>(false);

  const refreshCounters = useCallback(() => {
    setStats(adminService.getDashboardStats());
    setPendingReviewCount(questionBankService.getPendingReviewQuestions().length);
    setPendingTeacherAppsCount(teacherApplicationService.getApplications('pending').length);
    setPendingTeacherExamsCount(
      examService.getAllExams('admin').filter((e) => e.approvalStatus === 'pending_approval').length
    );
    setTrashCount(trashService.getTrashCount());
    setUnresolvedAlertsCount(securityAlertService.getUnresolvedCount());
    setReportsCount(questionBankService.getPendingReportsCount());
  }, []);

  useEffect(() => {
    setPreviewMode('admin');
  }, [setPreviewMode]);

  useEffect(() => {
    const activeSub =
      activeModule === 'study_management'
        ? studySubTab
        : activeModule === 'question_bank'
        ? qbSubTab
        : activeModule === 'exam_management'
        ? examSubTab
        : activeModule === 'admin_security'
        ? securitySubTab
        : '';
    const modMeta = ADMIN_MODULES.find((m) => m.id === activeModule);
    const labelBn = modMeta?.labelBn || 'অ্যাডমিন প্যানেল';
    const pageKey = activeSub ? `admin_${activeModule}_${activeSub}` : `admin_${activeModule}`;
    setCurrentPageContext({
      pageKey,
      pageTitleBn: labelBn,
      pageType: 'admin',
    });
    onLocationChange?.(activeModule, activeSub || undefined, labelBn);
  }, [activeModule, studySubTab, qbSubTab, examSubTab, securitySubTab, setCurrentPageContext, onLocationChange]);

  useEffect(() => {
    refreshCounters();
    Promise.all([
      adminService.syncUsersFromBackend(),
      teacherApplicationService.fetchAllForAdmin(),
      examService.syncAdminExamsFromBackend(),
      adminService.fetchRbacMembers().then((res) => setRbacMembers(res.members || [])).catch(() => {}),
      adminService.fetchDashboardSummary('30d').then((payload) => {
        if (payload) {
          setBackendPayload(payload);
          const s = payload.summary || payload;
          setRecentErrorsCount(Number(s?.recentErrorsCount) || 0);
          setOpenTicketsCount((Number(s?.openTicketsCount) || 0) + (Number(s?.unreadDirectMessagesCount) || 0));
        }
      }),
    ])
      .then(() => refreshCounters())
      .catch(() => {});

    const interval = setInterval(refreshCounters, 8000);
    return () => clearInterval(interval);
  }, [refreshCounters]);

  // Compute RBAC module gating
  const allowedModules = useMemo<Set<AdminEnterpriseModuleId>>(() => {
    if (isOwner) return ALL_MODULE_IDS;

    const myUid = user?.id || '';
    const myEmail = (user?.email || '').toLowerCase();
    const myRbac = rbacMembers.find(
      (m) =>
        m.status !== 'disabled' &&
        m.isActive !== false &&
        ((myUid && (m.userId === myUid || m.uid === myUid)) ||
          (myEmail && String(m.email || '').toLowerCase() === myEmail))
    );

    if (!myRbac) {
      return user?.role === 'admin' ? ALL_MODULE_IDS : new Set<AdminEnterpriseModuleId>(['dashboard']);
    }

    const preset = myRbac.rolePreset as string;
    if (preset === 'super_admin' || preset === 'admin') return ALL_MODULE_IDS;

    const set = new Set<AdminEnterpriseModuleId>(['dashboard']);
    if (preset === 'moderator') {
      ['question_bank', 'exam_management', 'results_rankings', 'feedback_support', 'notifications', 'reports_analytics'].forEach(
        (id) => set.add(id as AdminEnterpriseModuleId)
      );
    } else if (preset === 'content_manager') {
      ['study_management', 'question_bank', 'advertisements', 'notifications'].forEach((id) =>
        set.add(id as AdminEnterpriseModuleId)
      );
    }

    const perms: string[] = Array.isArray(myRbac.permissions) ? myRbac.permissions : [];
    if (perms.includes('manage_users')) set.add('students');
    if (perms.includes('manage_content')) set.add('study_management');
    if (perms.includes('manage_questions')) set.add('question_bank');
    if (perms.includes('manage_exams')) {
      set.add('exam_management');
      set.add('results_rankings');
    }
    if (perms.includes('view_analytics')) set.add('reports_analytics');
    if (perms.includes('manage_team')) set.add('admin_security');
    if (perms.includes('manage_settings')) set.add('app_settings');

    return set;
  }, [isOwner, rbacMembers, user]);

  // Navigate helper from overview quick actions or deep cards
  const handleNavigateModule = useCallback(
    (mod: AdminEnterpriseModuleId, subTab?: string) => {
      if (!allowedModules.has(mod)) return;
      setActiveModule(mod);
      if (mod === 'study_management' && subTab) {
        if (['hierarchy', 'content', 'courses', 'universal_formats', 'subject_prep', 'job_solution', 'visual_cms'].includes(subTab)) {
          setStudySubTab(subTab as StudySubTab);
        }
      } else if (mod === 'question_bank' && subTab) {
        if (['questions', 'review_queue', 'coverage'].includes(subTab)) {
          setQbSubTab(subTab as QuestionBankSubTab);
        }
      } else if (mod === 'exam_management' && subTab) {
        if (['exams', 'teachers'].includes(subTab)) {
          setExamSubTab(subTab as ExamSubTab);
        }
      } else if (mod === 'admin_security' && subTab) {
        if (['rbac', 'sessions', 'audit', 'monitoring', 'trash'].includes(subTab)) {
          setSecuritySubTab(subTab as SecuritySubTab);
        }
      }
    },
    [allowedModules]
  );

  // Quick Action triggers from Overview
  const handleOpenCreateQuestion = () => {
    setQuestionAutoOpenModal(true);
    setActiveModule('question_bank');
    setQbSubTab('questions');
  };

  const handleOpenUploadPdf = () => {
    setContentSubTab('pdfs');
    setContentAutoOpenModal('note');
    setActiveModule('study_management');
    setStudySubTab('content');
  };

  const handleOpenUploadVideo = () => {
    setContentSubTab('classes');
    setContentAutoOpenModal('class');
    setActiveModule('study_management');
    setStudySubTab('content');
  };

  // Real sidebar badges
  const badges: AdminNavBadgeMap = {
    question_bank: pendingReviewCount > 0 ? pendingReviewCount : undefined,
    exam_management:
      pendingTeacherExamsCount + pendingTeacherAppsCount > 0
        ? pendingTeacherExamsCount + pendingTeacherAppsCount
        : undefined,
    feedback_support:
      openTicketsCount + reportsCount > 0 ? openTicketsCount + reportsCount : undefined,
    admin_security:
      unresolvedAlertsCount + recentErrorsCount + trashCount > 0
        ? unresolvedAlertsCount + recentErrorsCount
        : undefined,
  };

  // Real notification bell alerts
  const pendingAlerts = useMemo(() => {
    const list: Array<{ id: string; title: string; detail: string; moduleId: AdminEnterpriseModuleId }> = [];
    if (pendingReviewCount > 0) {
      list.push({
        id: 'alert_review',
        title: `${pendingReviewCount}টি প্রশ্ন অনুমোদনের অপেক্ষায়`,
        detail: 'প্রশ্ন ব্যাংক অনুমোদন কিউ পর্যালোচনা করুন।',
        moduleId: 'question_bank',
      });
    }
    if (pendingTeacherAppsCount > 0 || pendingTeacherExamsCount > 0) {
      list.push({
        id: 'alert_teacher',
        title: `${pendingTeacherAppsCount} আবেদন ও ${pendingTeacherExamsCount}টি পরীক্ষা পেন্ডিং`,
        detail: 'শিক্ষক আবেদন ও মডেল টেস্ট যাচাই করুন।',
        moduleId: 'exam_management',
      });
    }
    if (openTicketsCount + reportsCount > 0) {
      list.push({
        id: 'alert_support',
        title: `${openTicketsCount}টি টিকিট ও ${reportsCount}টি প্রশ্ন রিপোর্ট`,
        detail: 'অভিযোগ ও সাপোর্ট মডিউল দেখুন।',
        moduleId: 'feedback_support',
      });
    }
    if (unresolvedAlertsCount + recentErrorsCount > 0) {
      list.push({
        id: 'alert_sec',
        title: `${unresolvedAlertsCount} সিকিউরিটি সতর্কতা ও ${recentErrorsCount} সিস্টেম ত্রুটি`,
        detail: 'অ্যাডমিন ও সিকিউরিটি লগ পরীক্ষা করুন।',
        moduleId: 'admin_security',
      });
    }
    return list;
  }, [
    pendingReviewCount,
    pendingTeacherAppsCount,
    pendingTeacherExamsCount,
    openTicketsCount,
    reportsCount,
    unresolvedAlertsCount,
    recentErrorsCount,
  ]);

  // Global search candidates (students + exams)
  const searchCandidates = useMemo<GlobalSearchCandidate[]>(() => {
    const studentsList = adminService.getAllStudents().slice(0, 60).map((s) => ({
      id: `st_${s.id}`,
      label: `${s.name || 'শিক্ষার্থী'}${s.rollNumber ? ` (রোল: ${s.rollNumber})` : ''}`,
      sublabel: s.email || s.phoneNumber || 'শিক্ষার্থী',
      moduleId: 'students' as AdminEnterpriseModuleId,
      category: 'student' as const,
    }));
    const examsList = examService.getAllExams('admin').slice(0, 40).map((ex) => ({
      id: `ex_${ex.id}`,
      label: ex.titleBn,
      sublabel: `${ex.subjectNameBn || ex.category} • ${ex.status || 'published'}`,
      moduleId: 'exam_management' as AdminEnterpriseModuleId,
      category: 'exam' as const,
    }));
    return [...studentsList, ...examsList];
  }, [stats, activeModule]);

  const handlePreviewMode = (mode: 'teacher' | 'student') => {
    setPreviewMode(mode);
    onNavigate(mode === 'teacher' ? 'teacher_dashboard' : 'home');
  };

  // Module Gate Guard
  const isModulePermitted = allowedModules.has(activeModule);

  return (
    <AdminDashboardShell
      activeModule={activeModule}
      onSelectModule={(mod) => setActiveModule(mod)}
      user={user}
      isOwner={isOwner}
      allowedModules={allowedModules}
      badges={badges}
      searchCandidates={searchCandidates}
      pendingAlerts={pendingAlerts}
      onNavigateApp={onNavigate}
      onPreviewMode={handlePreviewMode}
      onLogout={onLogout}
    >
      {!isModulePermitted ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            এই মডিউলে আপনার প্রবেশাধিকার সীমাবদ্ধ
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            আপনার অ্যাসাইন করা ভূমিকা (RBAC Role) অনুযায়ী এই অংশটি অনুমোদিত নয়। প্রয়োজনে Super Admin-এর সঙ্গে যোগাযোগ করুন।
          </p>
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            ড্যাশবোর্ডে ফিরে যান
          </button>
        </div>
      ) : (
        <>
          {/* 1. DASHBOARD */}
          {activeModule === 'dashboard' && (
            <AdminOverviewTab
              stats={stats}
              user={user}
              backendPayload={backendPayload}
              onNavigateModule={handleNavigateModule}
              onOpenCreateQuestion={handleOpenCreateQuestion}
              onOpenUploadPdf={handleOpenUploadPdf}
              onOpenUploadVideo={handleOpenUploadVideo}
            />
          )}

          {/* 2. STUDENTS */}
          {activeModule === 'students' && <AdminUsersTab currentUser={user} />}

          {/* 3. STUDY MANAGEMENT */}
          {activeModule === 'study_management' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'hierarchy', label: 'সিলেবাস হায়ারার্কি', icon: ListTree },
                    { id: 'content', label: 'বই, PDF ও ক্লাস', icon: Layers },
                    { id: 'courses', label: 'কোর্স ও LMS', icon: BookOpen },
                    { id: 'universal_formats', label: 'ইউনিভার্সাল ফরম্যাট', icon: Layers },
                    { id: 'subject_prep', label: 'বিষয় ও অধ্যায় প্রস্তুতি', icon: BookOpen },
                    { id: 'job_solution', label: 'জব সমাধান CMS', icon: Briefcase },
                    { id: 'visual_cms', label: 'ভিজ্যুয়াল CMS', icon: Layout },
                  ] as const
                ).map((sub) => {
                  const Icon = sub.icon;
                  const active = studySubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setStudySubTab(sub.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>

              {studySubTab === 'hierarchy' && <AdminHierarchyTab user={user} />}
              {studySubTab === 'content' && (
                <AdminContentTab
                  user={user}
                  initialSubTab={contentSubTab}
                  autoOpenModal={contentAutoOpenModal}
                />
              )}
              {studySubTab === 'courses' && (
                <AdminCoursesTab
                  currentUser={user}
                  onSelectCourse={(course) => {
                    if (onSelectCourse) onSelectCourse(course);
                    else onNavigate('course_detail');
                  }}
                />
              )}
              {studySubTab === 'universal_formats' && <AdminUniversalFormatsTab user={user} />}
              {studySubTab === 'subject_prep' && <AdminSubjectPrepTab user={user} />}
              {studySubTab === 'job_solution' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCmsViewMode('home_cms')}
                      className={`w-full sm:flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                        cmsViewMode === 'home_cms'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      হোম ক্যাটাগরি ও ফরম্যাট CMS (জব, বিষয় ও অধ্যায়)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCmsViewMode('detailed_papers')}
                      className={`w-full sm:flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                        cmsViewMode === 'detailed_papers'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      বিস্তারিত প্রশ্নপত্র ও মডেল টেস্ট স্টুডিও
                    </button>
                  </div>
                  {cmsViewMode === 'home_cms' ? (
                    <AdminHomeContentCMS user={user} />
                  ) : (
                    <AdminJobSolutionTab user={user} />
                  )}
                </div>
              )}
              {studySubTab === 'visual_cms' && (
                <AdminVisualCmsTab
                  currentUser={user}
                  onOpenVisualEditor={(pageKey) => {
                    if (onOpenVisualEditor) onOpenVisualEditor(pageKey);
                    else onNavigate('visual_cms_editor');
                  }}
                  onNavigate={onNavigate}
                />
              )}
            </div>
          )}

          {/* 4. QUESTION BANK */}
          {activeModule === 'question_bank' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setQbSubTab('questions')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    qbSubTab === 'questions'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>প্রশ্ন স্টুডিও</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQbSubTab('review_queue')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    qbSubTab === 'review_queue'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>অনুমোদন কিউ</span>
                  {pendingReviewCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums">
                      {pendingReviewCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setQbSubTab('coverage')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    qbSubTab === 'coverage'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>টার্গেট কভারেজ</span>
                </button>
              </div>

              {qbSubTab === 'questions' && (
                <AdminQuestionStudioTab user={user} autoOpenAddModal={questionAutoOpenModal} />
              )}
              {qbSubTab === 'review_queue' && <AdminReviewQueueTab user={user} />}
              {qbSubTab === 'coverage' && (
                <AdminCoverageDashboard user={user} onNavigateToStudio={() => setQbSubTab('questions')} />
              )}
            </div>
          )}

          {/* 5. EXAM MANAGEMENT */}
          {activeModule === 'exam_management' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setExamSubTab('exams')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    examSubTab === 'exams'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>পরীক্ষা ও মডেল টেস্ট</span>
                  {pendingTeacherExamsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black tabular-nums">
                      {pendingTeacherExamsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setExamSubTab('teachers')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    examSubTab === 'teachers'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>শিক্ষক তালিকা ও আবেদন</span>
                  {pendingTeacherAppsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums">
                      {pendingTeacherAppsCount}
                    </span>
                  )}
                </button>
              </div>

              {examSubTab === 'exams' && <AdminExamManager user={user} onNavigate={onNavigate} />}
              {examSubTab === 'teachers' && <AdminTeachersTab currentUser={user} />}
            </div>
          )}

          {/* 6. RESULTS & RANKINGS */}
          {activeModule === 'results_rankings' && <AdminResultsRankingsTab user={user} />}

          {/* 7. NOTIFICATIONS */}
          {activeModule === 'notifications' && <AdminBroadcastTab user={user} />}

          {/* 8. ADVERTISEMENTS */}
          {activeModule === 'advertisements' && <AdminAdsTab />}

          {/* 9. FEEDBACK & SUPPORT */}
          {activeModule === 'feedback_support' && (
            <AdminSupportTab
              user={user}
              onOpenQuestionInStudio={() => {
                setActiveModule('question_bank');
                setQbSubTab('questions');
              }}
            />
          )}

          {/* 10. ADMIN & SECURITY */}
          {activeModule === 'admin_security' && (
            <AdminSecurityRbacTab user={user} initialSubTab={securitySubTab} />
          )}

          {/* 11. REPORTS & ANALYTICS */}
          {activeModule === 'reports_analytics' && <AdminAnalyticsReportsTab />}

          {/* 12. APP SETTINGS */}
          {activeModule === 'app_settings' && (
            <AdminAppSettingsTab
              user={user}
              onViewCertificate={(code) => {
                if (onViewCertificate) onViewCertificate(code);
                else onNavigate('certificate_verify');
              }}
            />
          )}
        </>
      )}
    </AdminDashboardShell>
  );
};
