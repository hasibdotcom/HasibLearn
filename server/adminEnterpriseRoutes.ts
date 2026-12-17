import type express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Firestore as AdminFirestore } from 'firebase-admin/firestore';

export type AdminRolePreset = 'super_admin' | 'admin' | 'moderator' | 'content_manager';

export interface RbacMemberRecord {
  id: string;
  userId: string;
  email: string;
  name: string;
  phone?: string;
  rolePreset: AdminRolePreset;
  status: 'active' | 'disabled';
  permissions: string[];
  addedAt: string;
  addedBy: string;
  updatedAt?: string;
  lastActivityAt?: string;
  lastAction?: string;
}

export interface LoginSessionRecord {
  id: string;
  userId: string;
  email?: string;
  name?: string;
  role: string;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AdminEnterpriseDeps {
  DATA_DIR: string;
  UPLOADS_DIR: string;
  ADMIN_UID: string;
  SUPER_ADMIN_EMAIL: string;
  requireAuth: express.RequestHandler;
  requireAdmin: express.RequestHandler;
  getAdminFirestore: () => AdminFirestore | null;
  getAdminAuth: () => any;
  firebasePersistence: any;
  atomicWriteFileSync: (filePath: string, data: string) => void;
  listAllUsersMerged: () => Promise<any[]>;
  listAllTeacherApplicationsMerged: () => Promise<any[]>;
  listAllRoleExamsMerged: () => Promise<any[]>;
  findUserByAnyIdentifier: (params: { uid?: string; email?: string; phone?: string; rollNumber?: string }) => Promise<any>;
  saveAdminUserUpdate: (user: any, updates: Record<string, any>) => Promise<any>;
  saveUserDocument: (user: any, extraFields?: Record<string, any>) => Promise<void>;
  getStoredUsers: () => any[];
  saveStoredUsers: (users: any[]) => void;
  sanitizeUserForResponse: (user: any) => any;
  hashPassword: (password: string, salt?: string) => { hash: string; salt: string };
  allocateRollNumber: (uid: string) => Promise<string>;
  normalizeEmail: (email?: string) => string;
  normalizePhoneNumber: (phone: string) => string;
  examSubmissionsStore: Map<string, any>;
  persistExamSubmissions: () => void;
  activeExamAttemptsStore: Map<string, any>;
  roleManagedExamsStore: Map<string, any>;
  persistRoleManagedExams: () => void;
  userProgressStore: Map<string, any>;
  persistUserProgress: (uid: string, rec: any) => Promise<void>;
  adminActivityLogsStore: any[];
  systemEventsStore: any[];
  recordAdminActivity: (params: {
    action: string;
    actorUid: string;
    actorEmail?: string;
    actorName?: string;
    targetType?: string;
    targetId?: string;
    targetName?: string;
    detailsBn: string;
    metadata?: Record<string, any>;
  }) => Promise<any>;
  recordSystemEvent: (params: {
    category: 'api' | 'auth' | 'exam' | 'teacher_app' | 'database' | 'client' | 'system';
    severity: 'info' | 'warning' | 'error' | 'critical';
    moduleName: string;
    messageBn: string;
    detail?: string;
    endpoint?: string;
    statusCode?: number;
    userId?: string;
  }) => Promise<any>;
  loadLiveNotices: () => any[];
  saveLiveNotices: (notices: any[]) => void;
  loadAppVersionConfig: () => any;
  saveAppVersionConfig: (cfg: any) => void;
  broadcastLiveAppUpdate: (evt: { type: 'notice_published' | 'notice_deleted' | 'content_updated' | 'app_version_updated' | 'cms_updated'; payload?: any }) => void;
  liveStreamClients: Set<express.Response>;
  loadNotesPdfFromDisk: () => any[];
  loadHomeTabItemsFromDisk: () => any[];
  universalFormatsStore: Map<string, any>;
  ensureFirebaseHydrated: () => Promise<void>;
  studyTrackerStore: Map<string, any>;
  isFirestoreQuotaCooldownActive?: () => boolean;
  handleFirestoreReadError?: (context: string, err: any) => void;
}

export const ROLE_PRESET_DEFAULTS: Record<AdminRolePreset, string[]> = {
  super_admin: ['*'],
  admin: [
    'dashboard_view', 'students_view', 'students_edit', 'students_status', 'students_import',
    'study_manage', 'question_view', 'question_add', 'question_edit', 'question_delete',
    'answer_edit', 'explanation_add', 'explanation_edit', 'question_publish', 'question_unpublish', 'question_review',
    'video_view', 'video_add', 'video_edit', 'video_delete', 'video_publish', 'video_unpublish',
    'note_add', 'note_edit', 'note_delete', 'note_publish',
    'subject_add', 'subject_edit', 'subject_delete', 'topic_add', 'topic_edit', 'topic_delete',
    'subtopic_add', 'subtopic_edit', 'subtopic_delete', 'syllabus_add', 'syllabus_edit', 'syllabus_delete',
    'exam_create', 'exam_edit', 'exam_delete', 'exam_publish', 'exam_unpublish', 'exam_results_view', 'result_correct',
    'notifications_manage', 'ads_manage', 'support_manage', 'report_view', 'report_review', 'report_resolve',
    'reports_export', 'settings_manage', 'security_view',
  ],
  moderator: [
    'dashboard_view', 'students_view', 'students_status',
    'question_view', 'question_review', 'exam_results_view',
    'report_view', 'report_review', 'report_resolve', 'support_manage', 'notifications_manage',
  ],
  content_manager: [
    'dashboard_view', 'study_manage',
    'question_view', 'question_add', 'question_edit', 'answer_edit', 'explanation_add', 'explanation_edit',
    'video_view', 'video_add', 'video_edit', 'note_add', 'note_edit',
    'subject_add', 'subject_edit', 'topic_add', 'topic_edit', 'subtopic_add', 'subtopic_edit',
  ],
};

function readJsonFileSafe<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
    }
  } catch {}
  return fallback;
}

function isSafeHttpOrUploadUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('screen:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createEnterpriseSecurityState(DATA_DIR: string, atomicWriteFileSync: (p: string, d: string) => void) {
  const RBAC_FILE = path.join(DATA_DIR, 'admin_rbac.json');
  const SESSIONS_FILE = path.join(DATA_DIR, 'login_sessions.json');

  interface RbacState {
    members: RbacMemberRecord[];
    revokedBeforeByUid: Record<string, number>;
  }

  function loadRbacState(): RbacState {
    const data = readJsonFileSafe<RbacState>(RBAC_FILE, { members: [], revokedBeforeByUid: {} });
    return {
      members: Array.isArray(data.members) ? data.members : [],
      revokedBeforeByUid: data.revokedBeforeByUid && typeof data.revokedBeforeByUid === 'object' ? data.revokedBeforeByUid : {},
    };
  }

  function saveRbacState(state: RbacState): void {
    atomicWriteFileSync(RBAC_FILE, JSON.stringify(state, null, 2));
  }

  function isTokenRevoked(uid: string, iatSeconds: number): boolean {
    if (!uid) return false;
    const state = loadRbacState();
    const revokedMs = state.revokedBeforeByUid[uid];
    if (!revokedMs) return false;
    return iatSeconds * 1000 < revokedMs;
  }

  function recordLoginSession(entry: Omit<LoginSessionRecord, 'id' | 'createdAt'>): void {
    try {
      const list = readJsonFileSafe<LoginSessionRecord[]>(SESSIONS_FILE, []);
      const record: LoginSessionRecord = {
        id: `sess_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        createdAt: new Date().toISOString(),
        ...entry,
      };
      list.unshift(record);
      if (list.length > 250) list.length = 250;
      atomicWriteFileSync(SESSIONS_FILE, JSON.stringify(list, null, 2));
    } catch {}
  }

  function getLoginSessions(): LoginSessionRecord[] {
    return readJsonFileSafe<LoginSessionRecord[]>(SESSIONS_FILE, []);
  }

  return {
    loadRbacState,
    saveRbacState,
    isTokenRevoked,
    recordLoginSession,
    getLoginSessions,
  };
}

export function registerEnterpriseAdminRoutes(
  app: express.Express,
  deps: AdminEnterpriseDeps,
  securityState: ReturnType<typeof createEnterpriseSecurityState>
) {
  const {
    DATA_DIR,
    ADMIN_UID,
    SUPER_ADMIN_EMAIL,
    requireAuth,
    requireAdmin,
    getAdminFirestore,
    firebasePersistence,
    atomicWriteFileSync,
    listAllUsersMerged,
    listAllTeacherApplicationsMerged,
    listAllRoleExamsMerged,
    findUserByAnyIdentifier,
    saveAdminUserUpdate,
    saveUserDocument,
    getStoredUsers,
    saveStoredUsers,
    sanitizeUserForResponse,
    hashPassword,
    allocateRollNumber,
    normalizeEmail,
    normalizePhoneNumber,
    examSubmissionsStore,
    persistExamSubmissions,
    activeExamAttemptsStore,
    roleManagedExamsStore,
    persistRoleManagedExams,
    userProgressStore,
    adminActivityLogsStore,
    systemEventsStore,
    recordAdminActivity,
    loadLiveNotices,
    saveLiveNotices,
    loadAppVersionConfig,
    saveAppVersionConfig,
    broadcastLiveAppUpdate,
    liveStreamClients,
    loadNotesPdfFromDisk,
    loadHomeTabItemsFromDisk,
    universalFormatsStore,
    ensureFirebaseHydrated,
    studyTrackerStore,
    isFirestoreQuotaCooldownActive,
    handleFirestoreReadError,
  } = deps;

  let cachedFsSubmissions: { list: any[]; expiresAt: number } | null = null;

  const ADS_FILE = path.join(DATA_DIR, 'advertisements.json');
  const TICKETS_FILE = path.join(DATA_DIR, 'support_tickets.json');
  const DIRECT_MESSAGES_FILE = path.join(DATA_DIR, 'direct_messages.json');
  const QUESTION_REPORTS_FILE = path.join(DATA_DIR, 'question_reports.json');
  const SETTINGS_FILE = path.join(DATA_DIR, 'app_settings_full.json');
  const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
  const BACKUPS_META_FILE = path.join(DATA_DIR, 'backups_meta.json');

  function loadDirectThreads(): any[] {
    const raw = readJsonFileSafe<any[]>(DIRECT_MESSAGES_FILE, []);
    return Array.isArray(raw) ? raw : [];
  }

  function saveDirectThreads(threads: any[]): void {
    atomicWriteFileSync(DIRECT_MESSAGES_FILE, JSON.stringify(threads, null, 2));
  }

  if (!fs.existsSync(BACKUPS_DIR)) {
    try {
      fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    } catch {}
  }

  function getDefaultAppSettings() {
    return {
      appName: 'Hasib Learn',
      logoUrl: '/assets/branding/hasiblearn-logo-icon.png',
      supportEmail: 'support@hasiblearn.com',
      supportPhone: '+880 1700-123456',
      freeDailyAiLimit: 5,
      premiumDailyAiLimit: 100,
      allowFreeExamRetakes: true,
      requireEmailVerification: false,
      paymentGatewaySandbox: true,
      bkashEnabled: true,
      nagadEnabled: true,
      sslcommerzEnabled: true,
      leaderboardEnabled: true,
      maintenanceMode: false,
      maintenanceMessageBn: 'সিস্টেম রক্ষণাবেক্ষণ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      announcementBannerBn: '',
      announcementBannerActive: false,
      themeDefault: 'light' as 'light' | 'dark' | 'system',
      splashEnabled: true,
      splashDurationSeconds: 10,
      otpRegistrationEnabled: true,
      rollLoginEnabled: true,
      privacyPolicyBn: 'Hasib Learn শিক্ষার্থীদের ব্যক্তিগত তথ্য, রোল নম্বর এবং পরীক্ষার রেকর্ড সর্বোচ্চ নিরাপত্তার সাথে সংরক্ষণ করে। কোনো তৃতীয় পক্ষের সাথে অনুমতি ছাড়া ব্যক্তিগত তথ্য শেয়ার করা হয় না।',
      termsConditionsBn: 'Hasib Learn প্ল্যাটফর্মের সকল প্রশ্ন, নোট ও কোর্স কনটেন্ট শিক্ষামূলক ব্যবহারের জন্য। অননুমোদিত পুনঃবিতরণ বা পরীক্ষায় অসদুপায় অবলম্বন করলে অ্যাকাউন্ট স্থগিত হতে পারে।',
      appVersion: loadAppVersionConfig()?.latestNativeVersion || '1.2.0',
      examDefaults: {
        marksPerQuestion: 1,
        negativeMark: 0.25,
        passPercentage: 40,
      },
      updatedAt: new Date().toISOString(),
    };
  }

  function loadAppSettings(): any {
    const defaults = getDefaultAppSettings();
    const saved = readJsonFileSafe<Record<string, any>>(SETTINGS_FILE, {});
    return { ...defaults, ...saved };
  }

  function saveAppSettings(next: any): void {
    atomicWriteFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2));
  }

  const DESIGNATED_ADMIN_EMAILS = new Set([
    'hasibdotcom2025@gmail.com',
    'hasiburrahman839089@gmail.com',
    'hasibbhaiadmin@gmail.com',
    'hasibdotcomadmin@gmail.com',
    'hasiblearnsupport@gmail.com',
  ]);

  function checkAdminCapability(req: any, capability: string): boolean {
    const auth = req.auth;
    if (!auth) return false;
    const authEmailLower = (auth.email || '').trim().toLowerCase();
    if (
      auth.isSuperAdmin ||
      auth.uid === ADMIN_UID ||
      authEmailLower === SUPER_ADMIN_EMAIL.toLowerCase() ||
      DESIGNATED_ADMIN_EMAILS.has(authEmailLower)
    ) {
      return true;
    }
    const rbac = securityState.loadRbacState();
    const rec = rbac.members.find(
      (m) => m.userId === auth.uid || (auth.email && m.email?.toLowerCase() === auth.email.toLowerCase())
    );
    if (!rec) {
      // Existing verified admin accounts without custom restriction record have default 'admin' capabilities
      return auth.isAdmin && ROLE_PRESET_DEFAULTS.admin.includes(capability);
    }
    if (rec.status !== 'active') return false;
    if (rec.rolePreset === 'super_admin' || rec.permissions.includes('*')) return true;
    return rec.permissions.includes(capability);
  }

  function requireCapability(capability: string): express.RequestHandler {
    return (req: any, res, next) => {
      if (!checkAdminCapability(req, capability)) {
        return res.status(403).json({
          success: false,
          error: `এই কাজের জন্য প্রয়োজনীয় অনুমতি (${capability}) আপনার অ্যাকাউন্টে নেই।`,
          code: 'forbidden_missing_permission',
        });
      }
      next();
    };
  }

  function resolveDateRange(query: any): { startMs: number; endMs: number; prevStartMs: number; prevEndMs: number; rangeKey: string } {
    const now = new Date();
    const endOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    const rangeKey = String(query?.range || '30d');
    let startMs = endOfTodayMs - 30 * 86400000 + 1;
    let endMs = endOfTodayMs;

    if (rangeKey === 'today') {
      startMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
    } else if (rangeKey === '7d') {
      startMs = endOfTodayMs - 7 * 86400000 + 1;
    } else if (rangeKey === '30d') {
      startMs = endOfTodayMs - 30 * 86400000 + 1;
    } else if (rangeKey === 'this_month') {
      startMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    } else if (rangeKey === 'prev_month') {
      startMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      endMs = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
    } else if (rangeKey === 'custom' && query?.from && query?.to) {
      const f = new Date(String(query.from)).getTime();
      const t = new Date(String(query.to)).getTime();
      if (!isNaN(f) && !isNaN(t) && t >= f) {
        startMs = f;
        endMs = t + 86399999;
      }
    } else if (rangeKey === 'all') {
      startMs = 0;
    }

    const span = Math.max(86400000, endMs - startMs);
    const prevEndMs = startMs - 1;
    const prevStartMs = prevEndMs - span;
    return { startMs, endMs, prevStartMs, prevEndMs, rangeKey };
  }

  function pctDelta(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  // =========================================================================
  // 1. REAL ENTERPRISE DASHBOARD SUMMARY & ANALYTICS
  // =========================================================================
  app.get('/api/admin/dashboard-summary', requireAdmin, async (req: any, res) => {
    try {
      await ensureFirebaseHydrated();
      const { startMs, endMs, prevStartMs, prevEndMs, rangeKey } = resolveDateRange(req.query);
      const users = await listAllUsersMerged();
      const apps = await listAllTeacherApplicationsMerged();
      const exams = await listAllRoleExamsMerged();
      const submissions = Array.from(examSubmissionsStore.values());
      const notes = loadNotesPdfFromDisk().filter((n) => !n.isDeleted);
      const homeTabItems = loadHomeTabItemsFromDisk();
      const universalFormats = Array.from(universalFormatsStore.values()).filter((f: any) => !f.isDeleted);
      const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
      const backupsMeta = readJsonFileSafe<any[]>(BACKUPS_META_FILE, []);
      const appSettings = loadAppSettings();

      const students = users.filter((u) => (u.role || 'student') === 'student');
      const totalStudents = students.length;
      const totalTeachers = users.filter((u) => u.role === 'teacher').length;
      const totalAdmins = users.filter((u) => u.role === 'admin').length;
      const activeStudents = students.filter((u) => u.status !== 'suspended' && !u.isSuspended).length;

      const todayStartMs = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime();
      const yesterdayStartMs = todayStartMs - 86400000;

      const todaysNewStudents = students.filter((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        return !isNaN(ts) && ts >= todayStartMs;
      }).length;
      const yesterdaysNewStudents = students.filter((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        return !isNaN(ts) && ts >= yesterdayStartMs && ts < todayStartMs;
      }).length;

      const periodNewStudents = students.filter((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        return !isNaN(ts) && ts >= startMs && ts <= endMs;
      }).length;
      const prevPeriodNewStudents = students.filter((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        return !isNaN(ts) && ts >= prevStartMs && ts <= prevEndMs;
      }).length;

      const periodSubmissions = submissions.filter((s) => {
        const ts = new Date(s.submittedAtIso || s.createdAt || s.startedAt || s.submittedAt || 0).getTime();
        return rangeKey === 'all' || (!isNaN(ts) && ts >= startMs && ts <= endMs);
      });
      const prevPeriodSubmissions = submissions.filter((s) => {
        const ts = new Date(s.submittedAtIso || s.createdAt || s.startedAt || s.submittedAt || 0).getTime();
        return !isNaN(ts) && ts >= prevStartMs && ts <= prevEndMs;
      });

      const passedSubmissions = periodSubmissions.filter((s) => Boolean(s.isPassed)).length;
      const passRate = periodSubmissions.length > 0 ? Math.round((passedSubmissions / periodSubmissions.length) * 100) : 0;
      const avgScore =
        periodSubmissions.length > 0
          ? Number((periodSubmissions.reduce((acc, s) => acc + (Number(s.score) || 0), 0) / periodSubmissions.length).toFixed(1))
          : 0;

      // Real Questions count across Exams + Universal Formats
      const examQuestionsCount = exams.reduce(
        (sum, e) => sum + (Array.isArray(e.questions) ? e.questions.length : Number(e.totalQuestions) || 0),
        0
      );
      const formatQuestionsCount = universalFormats.reduce(
        (sum, f: any) => sum + (Array.isArray(f.questions) ? f.questions.length : Number(f.questionCount) || 0),
        0
      );
      const totalQuestions = examQuestionsCount + formatQuestionsCount;

      const publishedNotes = notes.filter((n) => n.status !== 'draft' && n.status !== 'archived').length;
      const publishedFormats = universalFormats.filter((f: any) => f.status !== 'draft' && f.status !== 'archived').length;
      const publishedStudyMaterials = publishedNotes + publishedFormats + homeTabItems.length;

      // Active students in window (logged in or submitted exam or study tracker activity)
      const activeStudentUids = new Set<string>();
      students.forEach((u) => {
        const lastActive = new Date(u.lastLoginAt || u.updatedAt || 0).getTime();
        if (!isNaN(lastActive) && lastActive >= startMs && lastActive <= endMs) {
          activeStudentUids.add(u.uid || u.id);
        }
      });
      periodSubmissions.forEach((s) => s.userId && activeStudentUids.add(s.userId));

      // Build daily buckets for charts (up to 14 or 30 days depending on window)
      const daysSpan = rangeKey === 'today' ? 1 : rangeKey === '7d' ? 7 : 14;
      const dailySeries: Array<{
        date: string;
        label: string;
        registrations: number;
        activeUsers: number;
        examSubmissions: number;
        questionsAdded: number;
      }> = [];

      const baseEnd = Math.min(endMs, Date.now());
      for (let i = daysSpan - 1; i >= 0; i--) {
        const d = new Date(baseEnd - i * 86400000);
        const dayStr = d.toISOString().slice(0, 10);
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
        const dayEnd = dayStart + 86399999;

        const regs = students.filter((u) => {
          const ts = new Date(u.createdAt || 0).getTime();
          return !isNaN(ts) && ts >= dayStart && ts <= dayEnd;
        }).length;

        const subsOnDay = submissions.filter((s) => {
          const ts = new Date(s.submittedAtIso || s.createdAt || s.startedAt || s.submittedAt || 0).getTime();
          return !isNaN(ts) && ts >= dayStart && ts <= dayEnd;
        });

        const activeOnDay = new Set<string>();
        students.forEach((u) => {
          const ts = new Date(u.lastLoginAt || 0).getTime();
          if (!isNaN(ts) && ts >= dayStart && ts <= dayEnd) activeOnDay.add(u.uid || u.id);
        });
        subsOnDay.forEach((s) => s.userId && activeOnDay.add(s.userId));

        const qAdded = exams
          .filter((e) => {
            const ts = new Date(e.createdAt || 0).getTime();
            return !isNaN(ts) && ts >= dayStart && ts <= dayEnd;
          })
          .reduce((acc, e) => acc + (Array.isArray(e.questions) ? e.questions.length : Number(e.totalQuestions) || 0), 0);

        dailySeries.push({
          date: dayStr,
          label: d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' }),
          registrations: regs,
          activeUsers: activeOnDay.size,
          examSubmissions: subsOnDay.length,
          questionsAdded: qAdded,
        });
      }

      // Subject-wise real performance from submissions + userProgressStore
      const subjectMap = new Map<string, { subjectNameBn: string; attempts: number; totalAccuracy: number; examsCount: number }>();
      submissions.forEach((s) => {
        const subName = s.subjectNameBn || 'সমন্বিত বিষয়';
        const cur = subjectMap.get(subName) || { subjectNameBn: subName, attempts: 0, totalAccuracy: 0, examsCount: 0 };
        cur.attempts += 1;
        cur.totalAccuracy += Number(s.accuracyPercentage) || 0;
        subjectMap.set(subName, cur);
      });
      exams.forEach((e) => {
        const subName = e.subjectNameBn || 'সমন্বিত বিষয়';
        const cur = subjectMap.get(subName) || { subjectNameBn: subName, attempts: 0, totalAccuracy: 0, examsCount: 0 };
        cur.examsCount += 1;
        subjectMap.set(subName, cur);
      });
      const subjectStats = Array.from(subjectMap.values())
        .map((s) => ({
          subjectNameBn: s.subjectNameBn,
          attempts: s.attempts,
          examsCount: s.examsCount,
          avgAccuracy: s.attempts > 0 ? Math.round(s.totalAccuracy / s.attempts) : 0,
        }))
        .sort((a, b) => b.attempts - a.attempts || b.examsCount - a.examsCount)
        .slice(0, 8);

      const cooldownActive = isFirestoreQuotaCooldownActive ? isFirestoreQuotaCooldownActive() : false;
      const adminFs = cooldownActive ? null : getAdminFirestore();
      let firestoreConnected = false;
      if (adminFs) {
        try {
          await adminFs.collection('appSettings').limit(1).get();
          firestoreConnected = true;
        } catch (err: any) {
          handleFirestoreReadError?.('HasibLearn Dashboard Summary', err);
          firestoreConnected = false;
        }
      }

      const activeExams = exams.filter((e) => e.status === 'published' && !e.isDeleted).length;
      const pendingTeacherApps = apps.filter((a) => a.status === 'pending').length;
      const pendingApprovalExams = exams.filter((e) => e.approvalStatus === 'pending_approval').length;
      const openTicketsCount = tickets.filter((t) => t.status === 'open' || t.status === 'in_progress' || t.status === 'reopened').length;
      const directThreads = loadDirectThreads();
      const unreadDirectMessagesCount = directThreads.reduce(
        (acc, th) => acc + (Number(th?.unreadByAdmin) || 0),
        0
      );
      const recentErrorsCount = systemEventsStore.filter((e) => e.severity === 'error' || e.severity === 'critical').length;

      return res.json({
        success: true,
        rangeKey,
        summary: {
          totalUsers: users.length,
          totalStudents,
          totalTeachers,
          totalAdmins,
          activeUsers: activeStudents,
          activeStudentsInPeriod: activeStudentUids.size,
          todaysNewStudents,
          todaysNewDelta: pctDelta(todaysNewStudents, yesterdaysNewStudents),
          newStudents: periodNewStudents,
          newStudentsDelta: pctDelta(periodNewStudents, prevPeriodNewStudents),
          pendingTeacherApps,
          approvedTeacherApps: apps.filter((a) => a.status === 'approved').length,
          rejectedTeacherApps: apps.filter((a) => a.status === 'rejected').length,
          totalExams: exams.filter((e) => !e.isDeleted).length,
          activeExams,
          pendingApprovalExams,
          completedExamSubmissions: periodSubmissions.length,
          submissionsDelta: pctDelta(periodSubmissions.length, prevPeriodSubmissions.length),
          passRate,
          avgScore,
          totalQuestions,
          publishedStudyMaterials,
          totalNotesCount: notes.length,
          openTicketsCount,
          unreadDirectMessagesCount,
          recentErrorsCount,
        },
        charts: {
          dailySeries,
          subjectStats,
        },
        recentActivities: adminActivityLogsStore.slice(0, 12),
        systemStatus: {
          backendServer: 'healthy',
          firestoreConfigured: Boolean(adminFs),
          firestoreConnected,
          authService: 'operational',
          storageMode: firebasePersistence.isCloudEnabled() ? 'Firebase Cloud + Local Cache' : 'Local Persistent Store',
          uptimeSeconds: Math.floor(process.uptime()),
          lastBackupAt: backupsMeta[0]?.createdAt || null,
          appVersion: appSettings.appVersion || '1.2.0',
          maintenanceMode: Boolean(appSettings.maintenanceMode),
          sseClientsConnected: liveStreamClients.size,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ড্যাশবোর্ড পরিসংখ্যান লোড করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 2. STUDENTS MANAGEMENT (EDIT, DETAILS, BULK IMPORT)
  // =========================================================================
  app.put('/api/admin/users/:uid', requireAdmin, requireCapability('students_edit'), async (req: any, res) => {
    try {
      const targetUid = req.params.uid;
      const user = await findUserByAnyIdentifier({ uid: targetUid });
      if (!user) {
        return res.status(404).json({ error: 'শিক্ষার্থী খুঁজে পাওয়া যায়নি।' });
      }
      if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && req.auth!.uid !== ADMIN_UID) {
        return res.status(403).json({ error: 'সুপার অ্যাডমিনের তথ্য পরিবর্তন করা যাবে না।' });
      }

      const body = req.body || {};
      const allowedFields = [
        'name', 'email', 'phone', 'phoneNumber', 'classLevel', 'department',
        'targetExam', 'institution', 'district', 'address', 'gender',
        'dateOfBirth', 'learningGoal', 'preferredLanguage',
      ];
      const updates: Record<string, any> = {};
      for (const f of allowedFields) {
        if (body[f] !== undefined) {
          updates[f] = typeof body[f] === 'string' ? body[f].trim() : body[f];
        }
      }

      if (updates.email) {
        updates.email = normalizeEmail(updates.email);
        const allUsers = await listAllUsersMerged();
        const dup = allUsers.find((u) => (u.uid || u.id) !== targetUid && u.email && u.email.toLowerCase() === updates.email);
        if (dup) {
          return res.status(409).json({ error: 'এই ইমেইলটি অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।' });
        }
      }
      if (updates.phone) {
        updates.phone = normalizePhoneNumber(updates.phone);
        updates.phoneNumber = updates.phone;
        const allUsers = await listAllUsersMerged();
        const dup = allUsers.find((u) => (u.uid || u.id) !== targetUid && (u.phone === updates.phone || u.phoneNumber === updates.phone));
        if (dup) {
          return res.status(409).json({ error: 'এই মোবাইল নম্বরটি অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।' });
        }
      }

      const saved = await saveAdminUserUpdate(user, updates);
      await recordAdminActivity({
        action: 'USER_UPDATED',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'user',
        targetId: targetUid,
        targetName: saved.name || targetUid,
        detailsBn: `শিক্ষার্থীর প্রোফাইল তথ্য আপডেট করা হয়েছে: ${saved.name} (${saved.rollNumber || targetUid})`,
      });

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'users', action: 'profile_updated', uid: targetUid },
      });

      return res.json({ success: true, user: sanitizeUserForResponse(saved) });
    } catch {
      return res.status(500).json({ error: 'শিক্ষার্থীর তথ্য আপডেট করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/admin/users/:uid/details', requireAdmin, async (req: any, res) => {
    try {
      const targetUid = req.params.uid;
      const user = await findUserByAnyIdentifier({ uid: targetUid });
      if (!user) {
        return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      }
      const submissions = Array.from(examSubmissionsStore.values())
        .filter((s) => s.userId === targetUid)
        .sort(
          (a, b) =>
            new Date(b.submittedAtIso || b.createdAt || b.startedAt || b.submittedAt || 0).getTime() -
            new Date(a.submittedAtIso || a.createdAt || a.startedAt || a.submittedAt || 0).getTime()
        );

      const progress = userProgressStore.get(targetUid) || null;
      const studyTracker = studyTrackerStore.get(targetUid) || null;

      return res.json({
        success: true,
        user: sanitizeUserForResponse(user),
        submissions,
        progress,
        studyTracker,
      });
    } catch {
      return res.status(500).json({ error: 'শিক্ষার্থীর বিস্তারিত লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/users/bulk-import', requireAdmin, requireCapability('students_import'), async (req: any, res) => {
    try {
      const { students } = req.body || {};
      if (!Array.isArray(students) || students.length === 0) {
        return res.status(400).json({ error: 'ইম্পোর্ট করার জন্য শিক্ষার্থীর তালিকা প্রদান করুন।' });
      }
      if (students.length > 500) {
        return res.status(400).json({ error: 'একবারে সর্বোচ্চ ৫০০ জন শিক্ষার্থী ইম্পোর্ট করা যাবে।' });
      }

      const existingUsers = await listAllUsersMerged();
      const existingEmails = new Set(existingUsers.map((u) => (u.email || '').toLowerCase()).filter(Boolean));
      const existingPhones = new Set(existingUsers.map((u) => normalizePhoneNumber(u.phone || u.phoneNumber || '')).filter(Boolean));

      const imported: any[] = [];
      const skipped: Array<{ row: number; reason: string; identifier: string }> = [];
      const failed: Array<{ row: number; reason: string }> = [];
      const diskUsers = getStoredUsers();

      for (let i = 0; i < students.length; i++) {
        const row = students[i] || {};
        const name = String(row.name || '').trim();
        const email = row.email ? normalizeEmail(String(row.email)) : '';
        const phone = row.phone ? normalizePhoneNumber(String(row.phone)) : '';

        if (!name || (!email && !phone)) {
          failed.push({ row: i + 1, reason: 'নাম এবং ইমেইল অথবা মোবাইল নম্বর আবশ্যক।' });
          continue;
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          failed.push({ row: i + 1, reason: `অবৈধ ইমেইল: ${email}` });
          continue;
        }
        if ((email && existingEmails.has(email)) || (phone && existingPhones.has(phone))) {
          skipped.push({ row: i + 1, reason: 'ডুপ্লিকেট ইমেইল বা মোবাইল নম্বর', identifier: email || phone });
          continue;
        }

        const newUid = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const rollNumber = await allocateRollNumber(newUid);
        const rawPassword = String(row.password || crypto.randomBytes(8).toString('hex'));
        const { hash: passwordHash, salt: passwordSalt } = hashPassword(rawPassword);
        const nowIso = new Date().toISOString();

        const newUser = {
          id: newUid,
          uid: newUid,
          rollNumber,
          name,
          email,
          phone,
          phoneNumber: phone,
          classLevel: String(row.classLevel || 'HSC 2026').trim(),
          department: String(row.department || '').trim(),
          targetExam: String(row.targetExam || 'HSC 2026').trim(),
          institution: String(row.institution || '').trim(),
          role: 'student',
          status: 'active',
          provider: 'admin_import',
          isPremium: false,
          points: 0,
          rank: 0,
          streakDays: 0,
          examsTaken: 0,
          questionsSolved: 0,
          avgAccuracy: 0,
          joinedDate: 'আজ',
          createdAt: nowIso,
          updatedAt: nowIso,
          lastLoginAt: nowIso,
          passwordHash,
          passwordSalt,
        };

        await saveUserDocument(newUser);
        diskUsers.push(newUser);
        if (email) existingEmails.add(email);
        if (phone) existingPhones.add(phone);
        imported.push(sanitizeUserForResponse(newUser));
      }

      if (imported.length > 0) {
        saveStoredUsers(diskUsers);
        await recordAdminActivity({
          action: 'bulk_users_imported',
          actorUid: req.auth!.uid,
          actorEmail: req.auth!.email,
          targetType: 'user',
          targetId: 'bulk_import',
          targetName: `${imported.length} students`,
          detailsBn: `বাল্ক ইম্পোর্টের মাধ্যমে ${imported.length} জন শিক্ষার্থী যুক্ত করা হয়েছে (স্কিপ: ${skipped.length}, ব্যর্থ: ${failed.length})।`,
        });
      }

      return res.json({
        success: true,
        totalRows: students.length,
        importedCount: imported.length,
        skippedCount: skipped.length,
        failedCount: failed.length,
        imported,
        skipped,
        failed,
      });
    } catch {
      return res.status(500).json({ error: 'বাল্ক শিক্ষার্থী ইম্পোর্ট করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 3. EXAM CONTROL (START / STOP / CANCEL) & PARTICIPANTS REPORT
  // =========================================================================
  app.post('/api/admin/exams/:id/control', requireAdmin, async (req: any, res) => {
    try {
      const examId = req.params.id;
      const { action, startAt, endAt } = req.body || {};
      const all = await listAllRoleExamsMerged();
      const existing = all.find((e) => e.id === examId);
      if (!existing) {
        return res.status(404).json({ error: 'পরীক্ষাটি খুঁজে পাওয়া যায়নি।' });
      }

      const nowIso = new Date().toISOString();
      const updates: Record<string, any> = { updatedAt: nowIso };
      let detailsBn = '';

      if (action === 'start') {
        updates.status = 'published';
        updates.approvalStatus = 'approved';
        updates.startAt = startAt || nowIso;
        if (endAt) updates.endAt = endAt;
        detailsBn = `পরীক্ষা চালু (Start) করা হয়েছে: ${existing.titleBn}`;
      } else if (action === 'stop') {
        updates.status = 'draft';
        updates.endAt = nowIso;
        detailsBn = `পরীক্ষা বন্ধ (Stop) করা হয়েছে: ${existing.titleBn}`;
      } else if (action === 'cancel') {
        updates.status = 'archived';
        updates.isCancelled = true;
        detailsBn = `পরীক্ষা বাতিল (Cancel) করা হয়েছে: ${existing.titleBn}`;
      } else if (action === 'schedule') {
        if (!startAt || !endAt) {
          return res.status(400).json({ error: 'শুরুর ও শেষের সময় (Start/End) নির্ধারণ করুন।' });
        }
        updates.status = 'scheduled';
        updates.startAt = startAt;
        updates.endAt = endAt;
        detailsBn = `পরীক্ষার সময়সূচি নির্ধারণ করা হয়েছে: ${existing.titleBn}`;
      } else {
        return res.status(400).json({ error: 'অবৈধ কন্ট্রোল অ্যাকশন।' });
      }

      const updated = { ...existing, ...updates };
      roleManagedExamsStore.set(examId, updated);
      persistRoleManagedExams();
      const adminFs = getAdminFirestore();
      if (adminFs) {
        try {
          await adminFs.collection('exams').doc(examId).set(updated, { merge: true });
        } catch {}
      }

      await recordAdminActivity({
        action: `EXAM_CONTROL_${String(action).toUpperCase()}`,
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'exam',
        targetId: examId,
        targetName: existing.titleBn,
        detailsBn,
      });

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'exams', action, examId },
      });

      return res.json({ success: true, exam: updated, message: detailsBn });
    } catch {
      return res.status(500).json({ error: 'পরীক্ষার অবস্থা পরিবর্তন করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/admin/exams/:id/participants', requireAdmin, async (req: any, res) => {
    try {
      const examId = req.params.id;
      const submissions = Array.from(examSubmissionsStore.values())
        .filter((s) => s.examId === examId)
        .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));

      const activeAttempts = Array.from(activeExamAttemptsStore.values()).filter(
        (a) => a.examId === examId && a.expiresAtMs > Date.now()
      );

      const scores = submissions.map((s) => Number(s.score) || 0);
      const passedCount = submissions.filter((s) => Boolean(s.isPassed)).length;

      return res.json({
        success: true,
        submissions,
        activeAttemptsCount: activeAttempts.length,
        analytics: {
          totalSubmitted: submissions.length,
          passedCount,
          passRate: submissions.length > 0 ? Math.round((passedCount / submissions.length) * 100) : 0,
          highestScore: scores.length > 0 ? Math.max(...scores) : 0,
          lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
          avgScore: scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0,
        },
      });
    } catch {
      return res.status(500).json({ error: 'অংশগ্রহণকারীর তালিকা লোড করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 4. RESULTS, RANKINGS & AUTHORIZED RESULT CORRECTION
  // =========================================================================
  app.get('/api/admin/results', requireAdmin, async (req: any, res) => {
    try {
      const { examId, subject, search, q: queryText } = req.query || {};
      const searchStr = String(search || queryText || '').trim();
      const map = new Map<string, any>();
      for (const s of examSubmissionsStore.values()) {
        if (s?.id) map.set(s.id, s);
      }
      const cooldownActive = isFirestoreQuotaCooldownActive ? isFirestoreQuotaCooldownActive() : false;
      const adminFs = cooldownActive ? null : getAdminFirestore();
      const now = Date.now();
      if (cachedFsSubmissions && (cachedFsSubmissions.expiresAt > now || !adminFs)) {
        cachedFsSubmissions.list.forEach((val) => {
          if (val?.id) map.set(val.id, val);
        });
      } else if (adminFs) {
        try {
          const snap = await adminFs.collection('exam_submissions').orderBy('submittedAt', 'desc').limit(300).get();
          const fsList: any[] = [];
          snap.docs.forEach((d) => {
            const val = d.data();
            const item = { ...val, id: val.id || d.id };
            fsList.push(item);
            map.set(item.id, item);
          });
          cachedFsSubmissions = { list: fsList, expiresAt: now + 30_000 };
        } catch (err: any) {
          handleFirestoreReadError?.('HasibLearn Results Sync', err);
          if (cachedFsSubmissions?.list) {
            cachedFsSubmissions.list.forEach((val) => {
              if (val?.id) map.set(val.id, val);
            });
          }
        }
      }

      let results = Array.from(map.values());
      if (examId && examId !== 'all') {
        results = results.filter((r) => r.examId === examId);
      }
      if (subject && subject !== 'all') {
        results = results.filter((r) => (r.subjectNameBn || '').includes(String(subject)));
      }
      if (searchStr) {
        const q = searchStr.toLowerCase();
        results = results.filter(
          (r) =>
            (r.userName || r.studentName || '').toLowerCase().includes(q) ||
            (r.rollNumber || '').toLowerCase().includes(q) ||
            (r.examTitleBn || '').toLowerCase().includes(q)
        );
      }

      results.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || (Number(a.timeSpentSeconds) || 0) - (Number(b.timeSpentSeconds) || 0));
      const ranked = results.map((r, idx) => ({
        ...r,
        studentName: r.userName || r.studentName || 'শিক্ষার্থী',
        computedRank: idx + 1,
      }));

      // Aggregate leaderboard from ranked submissions
      const leaderMap = new Map<string, { uid: string; name: string; rollNumber?: string; totalScore: number; bestScore: number; examsCount: number; accuracySum: number }>();
      ranked.forEach((r) => {
        const uid = r.userId || r.rollNumber || r.studentName;
        const cur = leaderMap.get(uid) || {
          uid,
          name: r.studentName,
          rollNumber: r.rollNumber || '',
          totalScore: 0,
          bestScore: 0,
          examsCount: 0,
          accuracySum: 0,
        };
        const sc = Number(r.score) || 0;
        cur.totalScore += sc;
        cur.bestScore = Math.max(cur.bestScore, sc);
        cur.examsCount += 1;
        cur.accuracySum += Number(r.accuracyPercentage) || 0;
        leaderMap.set(uid, cur);
      });

      const leaderboard = Array.from(leaderMap.values())
        .sort((a, b) => b.totalScore - a.totalScore || b.bestScore - a.bestScore)
        .map((l, idx) => ({
          ...l,
          rank: idx + 1,
          avgAccuracy: l.examsCount > 0 ? Math.round(l.accuracySum / l.examsCount) : 0,
        }));

      const passedCount = ranked.filter((r) => Boolean(r.isPassed)).length;
      const scores = ranked.map((r) => Number(r.score) || 0);
      const summary = {
        totalSubmissions: ranked.length,
        passRate: ranked.length > 0 ? Math.round((passedCount / ranked.length) * 100) : 0,
        avgScore: scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0,
      };

      return res.json({
        success: true,
        submissions: ranked,
        results: ranked,
        leaderboard,
        summary,
        total: ranked.length,
      });
    } catch {
      return res.status(500).json({ error: 'ফলাফল তালিকা লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/results/:submissionId/correct', requireAdmin, requireCapability('result_correct'), async (req: any, res) => {
    try {
      const submissionId = req.params.submissionId;
      const { score, correctAnswersCount, incorrectAnswersCount, reason, isPassed: isPassedBody } = req.body || {};

      if (!reason || String(reason).trim().length < 5) {
        return res.status(400).json({ error: 'ফলাফল সংশোধনের সুস্পষ্ট কারণ (কমপক্ষে ৫ অক্ষর) উল্লেখ করা বাধ্যতামূলক।' });
      }
      const numericScore = Number(score);
      if (isNaN(numericScore)) {
        return res.status(400).json({ error: 'সঠিক নম্বর প্রদান করুন।' });
      }

      let sub = examSubmissionsStore.get(submissionId);
      const adminFs = getAdminFirestore();
      if (!sub && adminFs) {
        try {
          const snap = await adminFs.collection('exam_submissions').doc(submissionId).get();
          if (snap.exists) sub = snap.data();
        } catch {}
      }
      if (!sub) {
        return res.status(404).json({ error: 'সাবমিশন রেকর্ডটি পাওয়া যায়নি।' });
      }

      const prevScore = sub.score;
      const totalQuestions = Math.max(1, Number(sub.totalQuestions) || 1);
      const totalMarks = Math.max(1, Number(sub.totalMarks) || totalQuestions);
      const passMarks = Number(sub.passingMarks ?? sub.passMarks ?? Math.ceil(totalMarks * 0.4));
      const boundedScore = Math.max(-totalMarks, Math.min(totalMarks, numericScore));

      const nextCorrect = correctAnswersCount !== undefined ? Math.max(0, Math.min(totalQuestions, Number(correctAnswersCount))) : sub.correctAnswersCount;
      const nextIncorrect = incorrectAnswersCount !== undefined ? Math.max(0, Math.min(totalQuestions, Number(incorrectAnswersCount))) : sub.incorrectAnswersCount;
      const accuracyPercentage = Math.round((nextCorrect / totalQuestions) * 100);
      const isPassed = typeof isPassedBody === 'boolean' ? isPassedBody : boundedScore >= passMarks;

      const correctionEntry = {
        correctedAt: new Date().toISOString(),
        correctedByUid: req.auth!.uid,
        correctedByEmail: req.auth!.email,
        previousScore: prevScore,
        newScore: boundedScore,
        reason: String(reason).trim(),
      };

      const updated = {
        ...sub,
        score: boundedScore,
        correctAnswersCount: nextCorrect,
        incorrectAnswersCount: nextIncorrect,
        accuracyPercentage,
        isPassed,
        correctionHistory: [...(Array.isArray(sub.correctionHistory) ? sub.correctionHistory : []), correctionEntry],
        updatedAt: new Date().toISOString(),
      };

      examSubmissionsStore.set(submissionId, updated);
      persistExamSubmissions();
      if (adminFs) {
        try {
          await adminFs.collection('exam_submissions').doc(submissionId).set(updated, { merge: true });
        } catch {}
      }

      await recordAdminActivity({
        action: 'result_corrected',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'result',
        targetId: submissionId,
        targetName: `${sub.userName || sub.userId} - ${sub.examTitleBn}`,
        detailsBn: `ফলাফল সংশোধন: ${prevScore} → ${boundedScore} (কারণ: ${String(reason).trim()})`,
        metadata: correctionEntry,
      });

      return res.json({ success: true, submission: updated, message: 'ফলাফল সফলভাবে সংশোধিত ও অডিট লগে সংরক্ষিত হয়েছে।' });
    } catch {
      return res.status(500).json({ error: 'ফলাফল সংশোধন করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 5. NOTIFICATIONS (SCHEDULED, AUDIENCE TARGETING, CANCEL & HISTORY)
  // =========================================================================
  app.get('/api/admin/notifications', requireAdmin, async (_req, res) => {
    const notices = loadLiveNotices();
    const publishedCount = notices.filter((n) => n.status === 'published' || (n.active !== false && n.status !== 'cancelled' && n.status !== 'scheduled')).length;
    const scheduledCount = notices.filter((n) => n.status === 'scheduled').length;
    const cancelledCount = notices.filter((n) => n.status === 'cancelled' || n.active === false).length;
    return res.json({
      success: true,
      notices,
      summary: {
        publishedCount,
        scheduledCount,
        cancelledCount,
        liveStreamConnectedClients: liveStreamClients.size,
      },
      deliveryCapabilities: {
        inAppLiveSse: true,
        connectedSseClients: liveStreamClients.size,
        fcmPushConfigured: false,
      },
    });
  });

  app.post('/api/admin/notifications', requireAdmin, requireCapability('notifications_manage'), async (req: any, res) => {
    try {
      const { titleBn, messageBn, priority, targetGroup, targetValue, category, noticeType, actionUrl, scheduledAt } = req.body || {};
      if (!titleBn || !String(titleBn).trim() || !messageBn || !String(messageBn).trim()) {
        return res.status(400).json({ error: 'নোটিশের শিরোনাম ও বিবরণ উভয়ই আবশ্যক।' });
      }
      if (actionUrl && !isSafeHttpOrUploadUrl(String(actionUrl))) {
        return res.status(400).json({ error: 'অবৈধ অ্যাকশন লিংক ফরম্যাট।' });
      }

      const schedMs = scheduledAt ? new Date(scheduledAt).getTime() : 0;
      const isFutureSchedule = schedMs > Date.now() + 15000;
      const nowIso = new Date().toISOString();

      const notice = {
        id: `notice_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        titleBn: String(titleBn).trim(),
        messageBn: String(messageBn).trim(),
        priority: priority === 'urgent' || priority === 'info' ? priority : 'normal',
        category: category || noticeType || 'general',
        noticeType: noticeType || category || 'general',
        targetGroup: targetGroup || 'all',
        targetValue: targetValue ? String(targetValue).trim() : undefined,
        actionUrl: actionUrl ? String(actionUrl).trim() : undefined,
        scheduledAt: scheduledAt || undefined,
        status: isFutureSchedule ? 'scheduled' : 'published',
        active: !isFutureSchedule,
        createdAt: nowIso,
        updatedAt: nowIso,
        publishedBy: req.auth!.email || req.auth!.uid,
        deliveredSseCount: isFutureSchedule ? 0 : liveStreamClients.size,
      };

      const notices = loadLiveNotices();
      notices.unshift(notice);
      saveLiveNotices(notices);
      await firebasePersistence.writeDoc('app_notices', notice.id, notice, true);

      if (!isFutureSchedule) {
        broadcastLiveAppUpdate({ type: 'notice_published', payload: notice });
      }

      await recordAdminActivity({
        action: 'broadcast_sent',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'settings',
        targetId: notice.id,
        targetName: notice.titleBn,
        detailsBn: isFutureSchedule
          ? `নির্ধারিত সময়ের জন্য নোটিশ শিডিউল করা হয়েছে: "${notice.titleBn}"`
          : `নোটিশ প্রকাশ ও লাইভ ব্রডকাস্ট করা হয়েছে: "${notice.titleBn}"`,
      });

      return res.json({ success: true, notice, broadcastCount: liveStreamClients.size });
    } catch {
      return res.status(500).json({ error: 'নোটিশ সংরক্ষণ করতে সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/admin/notifications/:id', requireAdmin, requireCapability('notifications_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      const notices = loadLiveNotices();
      const idx = notices.findIndex((n) => n.id === id);
      if (idx === -1) return res.status(404).json({ error: 'নোটিশ পাওয়া যায়নি।' });

      const { titleBn, messageBn, priority, targetGroup, targetValue, category, actionUrl, scheduledAt, active, status } = req.body || {};
      if (actionUrl && !isSafeHttpOrUploadUrl(String(actionUrl))) {
        return res.status(400).json({ error: 'অবৈধ অ্যাকশন লিংক।' });
      }

      notices[idx] = {
        ...notices[idx],
        ...(titleBn !== undefined ? { titleBn: String(titleBn).trim() } : {}),
        ...(messageBn !== undefined ? { messageBn: String(messageBn).trim() } : {}),
        ...(priority !== undefined ? { priority } : {}),
        ...(targetGroup !== undefined ? { targetGroup } : {}),
        ...(targetValue !== undefined ? { targetValue } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(actionUrl !== undefined ? { actionUrl: String(actionUrl).trim() || undefined } : {}),
        ...(scheduledAt !== undefined ? { scheduledAt } : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
        ...(status !== undefined ? { status } : {}),
        updatedAt: new Date().toISOString(),
      };
      saveLiveNotices(notices);
      await firebasePersistence.writeDoc('app_notices', id, notices[idx], true);

      return res.json({ success: true, notice: notices[idx] });
    } catch {
      return res.status(500).json({ error: 'নোটিশ আপডেট করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/notifications/:id/cancel', requireAdmin, requireCapability('notifications_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      const notices = loadLiveNotices();
      const idx = notices.findIndex((n) => n.id === id);
      if (idx === -1) return res.status(404).json({ error: 'নোটিশ পাওয়া যায়নি।' });

      notices[idx].active = false;
      notices[idx].status = 'cancelled';
      notices[idx].updatedAt = new Date().toISOString();
      saveLiveNotices(notices);
      await firebasePersistence.writeDoc('app_notices', id, notices[idx], true);
      broadcastLiveAppUpdate({ type: 'notice_deleted', payload: { id } });

      return res.json({ success: true, notice: notices[idx] });
    } catch {
      return res.status(500).json({ error: 'নোটিশ বাতিল করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 6. ADVERTISEMENTS MANAGEMENT & REAL TRACKING
  // =========================================================================
  app.get('/api/ads/active', async (_req, res) => {
    const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
    const now = Date.now();
    const active = ads.filter((ad) => {
      if (ad.status !== 'active') return false;
      if (ad.startAt && new Date(ad.startAt).getTime() > now) return false;
      if (ad.endAt && new Date(ad.endAt).getTime() < now) return false;
      return true;
    });
    return res.json({ success: true, ads: active });
  });

  app.post('/api/ads/:id/track', async (req, res) => {
    try {
      const id = req.params.id;
      const event = req.body?.event === 'click' ? 'click' : 'impression';
      const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
      const idx = ads.findIndex((a) => a.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Ad not found' });

      if (event === 'click') ads[idx].clicksCount = (Number(ads[idx].clicksCount) || 0) + 1;
      else ads[idx].impressionsCount = (Number(ads[idx].impressionsCount) || 0) + 1;

      atomicWriteFileSync(ADS_FILE, JSON.stringify(ads, null, 2));
      return res.json({ success: true });
    } catch {
      return res.status(500).json({ success: false });
    }
  });

  app.get('/api/admin/ads', requireAdmin, async (_req, res) => {
    const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
    return res.json({ success: true, ads });
  });

  app.post('/api/admin/ads', requireAdmin, requireCapability('ads_manage'), async (req: any, res) => {
    try {
      const { titleBn, subtitleBn, imageUrl, targetUrl, placement, status, startAt, endAt } = req.body || {};
      if (!titleBn || !String(titleBn).trim()) {
        return res.status(400).json({ error: 'বিজ্ঞাপনের শিরোনাম আবশ্যক।' });
      }
      if (!imageUrl || !isSafeHttpOrUploadUrl(String(imageUrl))) {
        return res.status(400).json({ error: 'বৈধ বিজ্ঞাপন ছবির URL বা আপলোডকৃত ছবি প্রদান করুন।' });
      }
      if (targetUrl && !isSafeHttpOrUploadUrl(String(targetUrl))) {
        return res.status(400).json({ error: 'নিরাপত্তার কারণে শুধুমাত্র https://, http:// অথবা screen: লিংক অনুমোদিত।' });
      }

      const nowIso = new Date().toISOString();
      const ad = {
        id: `ad_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        titleBn: String(titleBn).trim(),
        subtitleBn: subtitleBn ? String(subtitleBn).trim() : '',
        imageUrl: String(imageUrl).trim(),
        targetUrl: targetUrl ? String(targetUrl).trim() : '',
        placement: placement || 'home_banner',
        status: status || 'active',
        startAt: startAt || undefined,
        endAt: endAt || undefined,
        impressionsCount: 0,
        clicksCount: 0,
        createdBy: req.auth!.email || req.auth!.uid,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
      ads.unshift(ad);
      atomicWriteFileSync(ADS_FILE, JSON.stringify(ads, null, 2));
      await firebasePersistence.writeDoc('advertisements', ad.id, ad, true);

      await recordAdminActivity({
        action: 'ad_created',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'advertisement',
        targetId: ad.id,
        targetName: ad.titleBn,
        detailsBn: `নতুন বিজ্ঞাপন ক্যাম্পেইন তৈরি করা হয়েছে: "${ad.titleBn}"`,
      });

      return res.json({ success: true, ad });
    } catch {
      return res.status(500).json({ error: 'বিজ্ঞাপন তৈরি করতে সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/admin/ads/:id', requireAdmin, requireCapability('ads_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
      const idx = ads.findIndex((a) => a.id === id);
      if (idx === -1) return res.status(404).json({ error: 'বিজ্ঞাপন খুঁজে পাওয়া যায়নি।' });

      const { titleBn, subtitleBn, imageUrl, targetUrl, placement, status, startAt, endAt } = req.body || {};
      if (imageUrl && !isSafeHttpOrUploadUrl(String(imageUrl))) {
        return res.status(400).json({ error: 'অবৈধ ছবির URL।' });
      }
      if (targetUrl && !isSafeHttpOrUploadUrl(String(targetUrl))) {
        return res.status(400).json({ error: 'অবৈধ টার্গেট URL।' });
      }

      ads[idx] = {
        ...ads[idx],
        ...(titleBn !== undefined ? { titleBn: String(titleBn).trim() } : {}),
        ...(subtitleBn !== undefined ? { subtitleBn: String(subtitleBn).trim() } : {}),
        ...(imageUrl !== undefined ? { imageUrl: String(imageUrl).trim() } : {}),
        ...(targetUrl !== undefined ? { targetUrl: String(targetUrl).trim() } : {}),
        ...(placement !== undefined ? { placement } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(startAt !== undefined ? { startAt } : {}),
        ...(endAt !== undefined ? { endAt } : {}),
        updatedAt: new Date().toISOString(),
      };
      atomicWriteFileSync(ADS_FILE, JSON.stringify(ads, null, 2));
      await firebasePersistence.writeDoc('advertisements', id, ads[idx], true);

      await recordAdminActivity({
        action: 'ad_updated',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'advertisement',
        targetId: id,
        targetName: ads[idx].titleBn,
        detailsBn: `বিজ্ঞাপন ক্যাম্পেইন আপডেট করা হয়েছে: "${ads[idx].titleBn}" (${ads[idx].status})`,
      });

      return res.json({ success: true, ad: ads[idx] });
    } catch {
      return res.status(500).json({ error: 'বিজ্ঞাপন আপডেট করতে সমস্যা হয়েছে।' });
    }
  });

  app.delete('/api/admin/ads/:id', requireAdmin, requireCapability('ads_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      let ads = readJsonFileSafe<any[]>(ADS_FILE, []);
      const target = ads.find((a) => a.id === id);
      if (!target) return res.status(404).json({ error: 'বিজ্ঞাপন পাওয়া যায়নি।' });
      ads = ads.filter((a) => a.id !== id);
      atomicWriteFileSync(ADS_FILE, JSON.stringify(ads, null, 2));
      await firebasePersistence.deleteDoc('advertisements', id);

      await recordAdminActivity({
        action: 'ad_deleted',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'advertisement',
        targetId: id,
        targetName: target.titleBn,
        detailsBn: `বিজ্ঞাপন মুছে ফেলা হয়েছে: "${target.titleBn}"`,
      });

      return res.json({ success: true });
    } catch {
      return res.status(500).json({ error: 'বিজ্ঞাপন মুছে ফেলতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 7. FEEDBACK, SUPPORT TICKETS & QUESTION REPORTS
  // =========================================================================
  app.post('/api/support/tickets', requireAuth, async (req: any, res) => {
    try {
      const { category, priority, subjectBn, messageBn, relatedContentId, relatedContentTitle } = req.body || {};
      if (!subjectBn || !String(subjectBn).trim() || !messageBn || !String(messageBn).trim()) {
        return res.status(400).json({ error: 'বিষয় এবং বিস্তারিত বিবরণ প্রদান করুন।' });
      }
      const user = await findUserByAnyIdentifier({ uid: req.auth!.uid });
      const nowIso = new Date().toISOString();
      const ticket = {
        id: `tkt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        userId: req.auth!.uid,
        userName: user?.name || req.auth!.email || 'শিক্ষার্থী',
        userEmail: user?.email || req.auth!.email || '',
        userRollNumber: user?.rollNumber || req.auth!.rollNumber || '',
        category: category || 'support_message',
        priority: priority || 'medium',
        subjectBn: String(subjectBn).trim(),
        messageBn: String(messageBn).trim(),
        relatedContentId: relatedContentId || undefined,
        relatedContentTitle: relatedContentTitle || undefined,
        status: 'open',
        replies: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
      tickets.unshift(ticket);
      atomicWriteFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2));
      await firebasePersistence.writeDoc('support_tickets', ticket.id, ticket, true);

      return res.json({ success: true, ticket });
    } catch {
      return res.status(500).json({ error: 'সাপোর্ট টিকেট জমা দিতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/support/my-tickets', requireAuth, async (req: any, res) => {
    const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []).filter((t) => t.userId === req.auth!.uid);
    return res.json({ success: true, tickets });
  });

  app.get('/api/admin/support/tickets', requireAdmin, async (_req, res) => {
    const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
    const questionReports = readJsonFileSafe<any[]>(QUESTION_REPORTS_FILE, []);
    return res.json({ success: true, tickets, questionReports });
  });

  app.post('/api/admin/support/tickets/:id/reply', requireAdmin, requireCapability('support_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      const { messageBn, message } = req.body || {};
      const replyContent = String(messageBn || message || '').trim();
      if (!replyContent) {
        return res.status(400).json({ error: 'উত্তরের বার্তা লিখুন।' });
      }
      const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
      const idx = tickets.findIndex((t) => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });

      const actor = await findUserByAnyIdentifier({ uid: req.auth!.uid });
      const reply = {
        id: `rep_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        senderId: req.auth!.uid,
        senderName: actor?.name || req.auth!.email || 'Admin',
        senderRole: 'admin',
        messageBn: replyContent,
        createdAt: new Date().toISOString(),
      };
      tickets[idx].replies = [...(tickets[idx].replies || []), reply];
      if (tickets[idx].status === 'open' || tickets[idx].status === 'reopened') {
        tickets[idx].status = 'in_progress';
      }
      tickets[idx].updatedAt = new Date().toISOString();
      atomicWriteFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2));
      await firebasePersistence.writeDoc('support_tickets', id, tickets[idx], true);

      await recordAdminActivity({
        action: 'ticket_replied',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'ticket',
        targetId: id,
        targetName: tickets[idx].subjectBn,
        detailsBn: `টিকেট #${id}-এ অ্যাডমিন উত্তর প্রদান করেছেন।`,
      });

      return res.json({ success: true, ticket: tickets[idx] });
    } catch {
      return res.status(500).json({ error: 'উত্তর পাঠাতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/support/tickets/:id/status', requireAdmin, requireCapability('support_manage'), async (req: any, res) => {
    try {
      const id = req.params.id;
      const { status, priority, assignedToUid, assignedToName } = req.body || {};
      const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
      const idx = tickets.findIndex((t) => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });

      if (status) {
        tickets[idx].status = status;
        if (status === 'resolved' || status === 'closed') {
          tickets[idx].resolvedAt = new Date().toISOString();
        }
      }
      if (priority) tickets[idx].priority = priority;
      if (assignedToUid !== undefined) tickets[idx].assignedToUid = assignedToUid;
      if (assignedToName !== undefined) tickets[idx].assignedToName = assignedToName;
      tickets[idx].updatedAt = new Date().toISOString();

      atomicWriteFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2));
      await firebasePersistence.writeDoc('support_tickets', id, tickets[idx], true);

      await recordAdminActivity({
        action: 'ticket_status_changed',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'ticket',
        targetId: id,
        targetName: tickets[idx].subjectBn,
        detailsBn: `টিকেট স্ট্যাটাস পরিবর্তন: ${tickets[idx].status}`,
      });

      return res.json({ success: true, ticket: tickets[idx] });
    } catch {
      return res.status(500).json({ error: 'টিকেটের অবস্থা পরিবর্তন করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 7b. STUDENT <-> ADMIN DIRECT MESSAGING (INBOX & LIVE THREADS)
  // =========================================================================
  app.get('/api/messages/my-thread', requireAuth, async (req: any, res) => {
    try {
      const uid = req.auth!.uid;
      const threads = loadDirectThreads();
      let thread = threads.find((t) => t.userId === uid) || null;
      if (thread && req.query.markRead === '1' && (thread.unreadByStudent || 0) > 0) {
        thread.unreadByStudent = 0;
        saveDirectThreads(threads);
        await firebasePersistence.writeDoc('direct_messages', uid, thread, true).catch(() => {});
      }
      return res.json({
        success: true,
        thread: thread || {
          userId: uid,
          userName: req.auth!.email || 'শিক্ষার্থী',
          messages: [],
          unreadByStudent: 0,
          unreadByAdmin: 0,
        },
        messages: thread?.messages || [],
        unreadByStudent: Number(thread?.unreadByStudent) || 0,
      });
    } catch {
      return res.status(500).json({ error: 'মেসেজ লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/messages/my-thread/read', requireAuth, async (req: any, res) => {
    try {
      const uid = req.auth!.uid;
      const threads = loadDirectThreads();
      const idx = threads.findIndex((t) => t.userId === uid);
      if (idx !== -1 && threads[idx].unreadByStudent !== 0) {
        threads[idx].unreadByStudent = 0;
        saveDirectThreads(threads);
        await firebasePersistence.writeDoc('direct_messages', uid, threads[idx], true).catch(() => {});
      }
      return res.json({ success: true });
    } catch {
      return res.status(500).json({ error: 'মেসেজ স্ট্যাটাস আপডেট করা যায়নি।' });
    }
  });

  app.post('/api/messages/send', requireAuth, async (req: any, res) => {
    try {
      const uid = req.auth!.uid;
      const rawText = String(req.body?.text || req.body?.message || req.body?.messageBn || '').trim();
      if (!rawText) {
        return res.status(400).json({ error: 'অনুগ্রহ করে আপনার বার্তা লিখুন।' });
      }
      if (rawText.length > 2000) {
        return res.status(400).json({ error: 'বার্তা সর্বোচ্চ ২০০০ অক্ষরের হতে পারবে।' });
      }

      const user = await findUserByAnyIdentifier({ uid });
      const nowIso = new Date().toISOString();
      const threads = loadDirectThreads();
      let idx = threads.findIndex((t) => t.userId === uid);

      const newMsg = {
        id: `dmsg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        senderId: uid,
        senderName: user?.name || req.auth!.email || 'শিক্ষার্থী',
        senderRole: user?.role || 'student',
        text: rawText,
        createdAt: nowIso,
      };

      if (idx === -1) {
        const createdThread = {
          userId: uid,
          userName: user?.name || req.auth!.email || 'শিক্ষার্থী',
          userEmail: user?.email || req.auth!.email || '',
          userPhone: user?.phone || user?.phoneNumber || '',
          userRollNumber: user?.rollNumber || req.auth!.rollNumber || '',
          userAvatar: user?.avatarUrl || user?.photoURL || '',
          lastMessageText: rawText,
          lastMessageAt: nowIso,
          unreadByAdmin: 1,
          unreadByStudent: 0,
          messages: [newMsg],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        threads.unshift(createdThread);
        idx = 0;
      } else {
        const cur = threads[idx];
        cur.userName = user?.name || cur.userName || 'শিক্ষার্থী';
        cur.userEmail = user?.email || cur.userEmail || '';
        cur.userRollNumber = user?.rollNumber || cur.userRollNumber || '';
        cur.messages = [...(Array.isArray(cur.messages) ? cur.messages : []), newMsg];
        cur.lastMessageText = rawText;
        cur.lastMessageAt = nowIso;
        cur.unreadByAdmin = (Number(cur.unreadByAdmin) || 0) + 1;
        cur.updatedAt = nowIso;
      }

      const updatedThread = threads[idx];
      saveDirectThreads(threads);
      await firebasePersistence.writeDoc('direct_messages', uid, updatedThread, true).catch(() => {});

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'direct_messages', userId: uid, action: 'student_message' },
      });

      return res.json({ success: true, thread: updatedThread, message: newMsg });
    } catch {
      return res.status(500).json({ error: 'মেসেজ পাঠাতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/admin/messages/threads', requireAdmin, async (_req, res) => {
    try {
      const threads = loadDirectThreads().sort(
        (a, b) => new Date(b.lastMessageAt || b.updatedAt || 0).getTime() - new Date(a.lastMessageAt || a.updatedAt || 0).getTime()
      );
      const totalUnread = threads.reduce((acc, t) => acc + (Number(t.unreadByAdmin) || 0), 0);
      return res.json({ success: true, threads, totalUnread });
    } catch {
      return res.status(500).json({ error: 'সরাসরি মেসেজ তালিকা লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/messages/:userId/read', requireAdmin, async (req: any, res) => {
    try {
      const userId = String(req.params.userId || '').trim();
      const threads = loadDirectThreads();
      const idx = threads.findIndex((t) => t.userId === userId);
      if (idx === -1) return res.status(404).json({ error: 'কথোপকথন পাওয়া যায়নি।' });
      threads[idx].unreadByAdmin = 0;
      saveDirectThreads(threads);
      await firebasePersistence.writeDoc('direct_messages', userId, threads[idx], true).catch(() => {});
      return res.json({ success: true, thread: threads[idx] });
    } catch {
      return res.status(500).json({ error: 'মেসেজ পঠিত হিসেবে চিহ্নিত করা যায়নি।' });
    }
  });

  app.post('/api/admin/messages/:userId/reply', requireAdmin, requireCapability('support_manage'), async (req: any, res) => {
    try {
      const userId = String(req.params.userId || '').trim();
      const rawText = String(req.body?.text || req.body?.message || req.body?.messageBn || '').trim();
      if (!rawText) {
        return res.status(400).json({ error: 'অনুগ্রহ করে উত্তর লিখুন।' });
      }
      if (rawText.length > 2000) {
        return res.status(400).json({ error: 'বার্তা সর্বোচ্চ ২০০০ অক্ষরের হতে পারবে।' });
      }

      const actor = await findUserByAnyIdentifier({ uid: req.auth!.uid });
      const nowIso = new Date().toISOString();
      const threads = loadDirectThreads();
      let idx = threads.findIndex((t) => t.userId === userId);

      const replyMsg = {
        id: `dmsg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        senderId: req.auth!.uid,
        senderName: actor?.name || req.auth!.email || 'অ্যাডমিন',
        senderRole: 'admin',
        text: rawText,
        createdAt: nowIso,
      };

      if (idx === -1) {
        const student = await findUserByAnyIdentifier({ uid: userId });
        if (!student) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
        threads.unshift({
          userId,
          userName: student.name || 'শিক্ষার্থী',
          userEmail: student.email || '',
          userRollNumber: student.rollNumber || '',
          lastMessageText: rawText,
          lastMessageAt: nowIso,
          unreadByAdmin: 0,
          unreadByStudent: 1,
          messages: [replyMsg],
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        idx = 0;
      } else {
        const cur = threads[idx];
        cur.messages = [...(Array.isArray(cur.messages) ? cur.messages : []), replyMsg];
        cur.lastMessageText = rawText;
        cur.lastMessageAt = nowIso;
        cur.unreadByAdmin = 0;
        cur.unreadByStudent = (Number(cur.unreadByStudent) || 0) + 1;
        cur.updatedAt = nowIso;
      }

      const updatedThread = threads[idx];
      saveDirectThreads(threads);
      await firebasePersistence.writeDoc('direct_messages', userId, updatedThread, true).catch(() => {});

      await recordAdminActivity({
        action: 'direct_message_replied',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'user',
        targetId: userId,
        targetName: updatedThread.userName,
        detailsBn: `শিক্ষার্থী ${updatedThread.userName}-এর সরাসরি মেসেজে অ্যাডমিন উত্তর পাঠিয়েছেন।`,
      });

      broadcastLiveAppUpdate({
        type: 'content_updated',
        payload: { entity: 'direct_messages', userId, action: 'admin_reply' },
      });

      return res.json({ success: true, thread: updatedThread, message: replyMsg });
    } catch {
      return res.status(500).json({ error: 'উত্তর পাঠাতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 8. RBAC MEMBERS, LOGIN HISTORY & SESSION REVOCATION
  // =========================================================================
  app.get('/api/admin/rbac/members', requireAdmin, async (_req, res) => {
    const state = securityState.loadRbacState();
    return res.json({
      success: true,
      members: state.members,
      presets: ROLE_PRESET_DEFAULTS,
      rolePresetDefaults: ROLE_PRESET_DEFAULTS,
    });
  });

  app.post('/api/admin/rbac/members', requireAdmin, async (req: any, res) => {
    try {
      if (!req.auth!.isSuperAdmin) {
        return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন টিম রোল ও পারমিশন বরাদ্দ করতে পারেন।' });
      }
      const { userId, email, name, phone, rolePreset, permissions } = req.body || {};
      if (!userId && !email) {
        return res.status(400).json({ error: 'ব্যবহারকারীর UID অথবা ইমেইল প্রদান করুন।' });
      }
      const preset: AdminRolePreset = (['super_admin', 'admin', 'moderator', 'content_manager'].includes(rolePreset)
        ? rolePreset
        : 'moderator') as AdminRolePreset;
      const finalPerms = Array.isArray(permissions) && permissions.length > 0 ? permissions : ROLE_PRESET_DEFAULTS[preset];

      const state = securityState.loadRbacState();
      const idx = state.members.findIndex((m) => (userId && m.userId === userId) || (email && m.email?.toLowerCase() === String(email).toLowerCase()));
      const nowIso = new Date().toISOString();

      if (idx !== -1) {
        state.members[idx] = {
          ...state.members[idx],
          rolePreset: preset,
          permissions: finalPerms,
          updatedAt: nowIso,
        };
      } else {
        state.members.unshift({
          id: `tm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
          userId: userId || '',
          email: String(email || '').toLowerCase(),
          name: String(name || email || 'Admin Member'),
          phone: phone || '',
          rolePreset: preset,
          status: 'active',
          permissions: finalPerms,
          addedAt: nowIso,
          addedBy: req.auth!.email || req.auth!.uid,
          updatedAt: nowIso,
        });
      }
      securityState.saveRbacState(state);

      // If assigning 'admin' or 'moderator' or 'content_manager', also keep user role synchronized if target exists
      if (userId && userId !== ADMIN_UID) {
        const targetUser = await findUserByAnyIdentifier({ uid: userId });
        if (targetUser && targetUser.role !== 'admin' && (preset === 'admin' || preset === 'super_admin')) {
          await saveAdminUserUpdate(targetUser, { role: 'admin' });
        }
      }

      await recordAdminActivity({
        action: 'RBAC_UPDATED',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'security',
        targetId: userId || email,
        targetName: name || email,
        detailsBn: `RBAC রোল (${preset}) ও ${finalPerms.length}টি পারমিশন নির্ধারণ করা হয়েছে।`,
      });

      return res.json({ success: true, members: state.members });
    } catch {
      return res.status(500).json({ error: 'পারমিশন সংরক্ষণ করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/rbac/members/:id/status', requireAdmin, async (req: any, res) => {
    if (!req.auth!.isSuperAdmin) {
      return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন স্ট্যাটাস পরিবর্তন করতে পারেন।' });
    }
    const id = req.params.id;
    const state = securityState.loadRbacState();
    const idx = state.members.findIndex((m) => m.id === id || m.userId === id);
    if (idx === -1) return res.status(404).json({ error: 'সদস্য পাওয়া যায়নি।' });

    state.members[idx].status = state.members[idx].status === 'active' ? 'disabled' : 'active';
    state.members[idx].updatedAt = new Date().toISOString();
    securityState.saveRbacState(state);
    return res.json({ success: true, member: state.members[idx] });
  });

  app.delete('/api/admin/rbac/members/:id', requireAdmin, async (req: any, res) => {
    if (!req.auth!.isSuperAdmin) {
      return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন সদস্য অপসারণ করতে পারেন।' });
    }
    const id = req.params.id;
    const state = securityState.loadRbacState();
    state.members = state.members.filter((m) => m.id !== id && m.userId !== id);
    securityState.saveRbacState(state);
    return res.json({ success: true });
  });

  app.get('/api/admin/security/sessions', requireAdmin, async (_req, res) => {
    const sessions = securityState.getLoginSessions();
    const rbac = securityState.loadRbacState();
    return res.json({
      success: true,
      sessions,
      revokedBeforeByUid: rbac.revokedBeforeByUid,
    });
  });

  app.post('/api/admin/security/revoke-sessions/:uid', requireAdmin, async (req: any, res) => {
    try {
      if (!req.auth!.isSuperAdmin) {
        return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন সেশন বাতিল করতে পারেন।' });
      }
      const targetUid = req.params.uid;
      if (!targetUid) return res.status(400).json({ error: 'UID আবশ্যক।' });

      const state = securityState.loadRbacState();
      state.revokedBeforeByUid[targetUid] = Date.now();
      securityState.saveRbacState(state);

      await recordAdminActivity({
        action: 'session_revoked',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'security',
        targetId: targetUid,
        targetName: targetUid,
        detailsBn: `ব্যবহারকারীর (${targetUid}) পূর্ববর্তী সকল সক্রিয় সেশন টোকেন বাতিল করা হয়েছে।`,
      });

      return res.json({ success: true, revokedAt: state.revokedBeforeByUid[targetUid] });
    } catch {
      return res.status(500).json({ error: 'সেশন বাতিল করতে সমস্যা হয়েছে।' });
    }
  });

  // =========================================================================
  // 9. APP SETTINGS, MAINTENANCE MODE, LEGAL PAGES & BACKUPS
  // =========================================================================
  app.get('/api/app/public-settings', async (_req, res) => {
    const s = loadAppSettings();
    return res.json({
      success: true,
      settings: {
        appName: s.appName,
        logoUrl: s.logoUrl,
        supportEmail: s.supportEmail,
        supportPhone: s.supportPhone,
        maintenanceMode: Boolean(s.maintenanceMode),
        maintenanceMessageBn: s.maintenanceMessageBn,
        splashEnabled: s.splashEnabled !== false,
        splashDurationSeconds: Number(s.splashDurationSeconds) || 10,
        privacyPolicyBn: s.privacyPolicyBn,
        termsConditionsBn: s.termsConditionsBn,
        appVersion: s.appVersion || '1.2.0',
        leaderboardEnabled: Boolean(s.leaderboardEnabled),
      },
    });
  });

  app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
    return res.json({ success: true, settings: loadAppSettings() });
  });

  app.put('/api/admin/settings', requireAdmin, requireCapability('settings_manage'), async (req: any, res) => {
    try {
      const current = loadAppSettings();
      const body = req.body || {};
      if (body.logoUrl && !isSafeHttpOrUploadUrl(String(body.logoUrl))) {
        return res.status(400).json({ error: 'অবৈধ লোগো URL।' });
      }
      const next = {
        ...current,
        ...body,
        updatedAt: new Date().toISOString(),
        updatedBy: req.auth!.email || req.auth!.uid,
      };
      saveAppSettings(next);
      await firebasePersistence.writeDoc('appSettings', 'platform_config', next, true);
      broadcastLiveAppUpdate({ type: 'content_updated', payload: { entity: 'app_settings', settings: next } });

      await recordAdminActivity({
        action: 'settings_updated',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'settings',
        targetId: 'platform_config',
        targetName: next.appName,
        detailsBn: `অ্যাপ্লিকেশন সেটিংস আপডেট করা হয়েছে (Maintenance Mode: ${next.maintenanceMode ? 'ON' : 'OFF'})।`,
      });

      return res.json({ success: true, settings: next });
    } catch {
      return res.status(500).json({ error: 'সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/admin/backups', requireAdmin, async (_req, res) => {
    const list = readJsonFileSafe<any[]>(BACKUPS_META_FILE, []);
    return res.json({ success: true, backups: list });
  });

  app.post('/api/admin/backups/create', requireAdmin, async (req: any, res) => {
    try {
      if (!req.auth!.isSuperAdmin) {
        return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন ব্যাকআপ স্ন্যাপশট তৈরি করতে পারেন।' });
      }
      const users = (await listAllUsersMerged()).map((u) => sanitizeUserForResponse(u));
      const exams = await listAllRoleExamsMerged();
      const submissions = Array.from(examSubmissionsStore.values());
      const notes = loadNotesPdfFromDisk();
      const ads = readJsonFileSafe<any[]>(ADS_FILE, []);
      const tickets = readJsonFileSafe<any[]>(TICKETS_FILE, []);
      const notices = loadLiveNotices();
      const settings = loadAppSettings();
      const universalFormats = Array.from(universalFormatsStore.values());

      const bundle = {
        version: '3.2.0',
        createdAt: new Date().toISOString(),
        createdBy: req.auth!.email || req.auth!.uid,
        data: {
          users,
          exams,
          submissions,
          notes,
          ads,
          tickets,
          notices,
          settings,
          universalFormats,
        },
      };

      const rawJson = JSON.stringify(bundle, null, 2);
      const id = `bkp_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
      const filePath = path.join(BACKUPS_DIR, `${id}.json`);
      atomicWriteFileSync(filePath, rawJson);

      const meta = {
        id,
        createdAt: bundle.createdAt,
        createdBy: bundle.createdBy,
        sizeBytes: Buffer.byteLength(rawJson, 'utf8'),
        type: 'manual' as const,
        checksum: crypto.createHash('sha256').update(rawJson).digest('hex').slice(0, 16),
        collectionsSummary: {
          users: users.length,
          exams: exams.length,
          submissions: submissions.length,
          notes: notes.length,
          ads: ads.length,
          tickets: tickets.length,
        },
      };

      const list = readJsonFileSafe<any[]>(BACKUPS_META_FILE, []);
      list.unshift(meta);
      if (list.length > 25) list.length = 25;
      atomicWriteFileSync(BACKUPS_META_FILE, JSON.stringify(list, null, 2));

      await recordAdminActivity({
        action: 'backup_created',
        actorUid: req.auth!.uid,
        actorEmail: req.auth!.email,
        targetType: 'backup',
        targetId: id,
        targetName: `${id}.json`,
        detailsBn: `সিস্টেম ব্যাকআপ স্ন্যাপশট তৈরি হয়েছে (${Math.round(meta.sizeBytes / 1024)} KB)।`,
      });

      return res.json({ success: true, backup: meta, bundle });
    } catch {
      return res.status(500).json({ error: 'ব্যাকআপ তৈরি করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/admin/backups/:id/download', requireAdmin, async (req: any, res) => {
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) {
      return res.status(400).json({ error: 'অবৈধ ব্যাকআপ আইডি।' });
    }
    const resolvedBase = path.resolve(BACKUPS_DIR);
    const resolvedFile = path.resolve(BACKUPS_DIR, `${id}.json`);
    if (!resolvedFile.startsWith(resolvedBase + path.sep)) {
      return res.status(400).json({ error: 'অবৈধ ফাইল পাথ।' });
    }
    if (!fs.existsSync(resolvedFile)) {
      return res.status(404).json({ error: 'ব্যাকআপ ফাইল পাওয়া যায়নি।' });
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="hasiblearn-backup-${id}.json"`);
    return res.sendFile(resolvedFile);
  });

  // =========================================================================
  // 10. REPORTS & ANALYTICS AGGREGATOR FOR CSV / EXCEL / PDF EXPORT
  // =========================================================================
  app.get('/api/admin/reports/analytics', requireAdmin, requireCapability('reports_export'), async (req: any, res) => {
    try {
      const reportType = String(req.query?.type || 'registrations');
      const { startMs, endMs, rangeKey } = resolveDateRange(req.query);
      const users = await listAllUsersMerged();
      const exams = await listAllRoleExamsMerged();
      const submissions = Array.from(examSubmissionsStore.values());
      const universalFormats = Array.from(universalFormatsStore.values()).filter((f: any) => !f.isDeleted);

      let rows: any[] = [];
      let titleBn = '';

      if (reportType === 'registrations' || reportType === 'daily' || reportType === 'monthly') {
        titleBn = 'শিক্ষার্থী নিবন্ধন ও সক্রিয়তা রিপোর্ট';
        rows = users
          .filter((u) => {
            const ts = new Date(u.createdAt || 0).getTime();
            return rangeKey === 'all' || (!isNaN(ts) && ts >= startMs && ts <= endMs);
          })
          .map((u) => ({
            rollNumber: u.rollNumber || '',
            name: u.name || '',
            email: u.email || '',
            phone: u.phone || '',
            classLevel: u.classLevel || '',
            institution: u.institution || '',
            role: u.role || 'student',
            status: u.status || 'active',
            examsTaken: u.examsTaken || 0,
            points: u.points || 0,
            createdAt: u.createdAt || '',
          }));
      } else if (reportType === 'exams' || reportType === 'progress') {
        titleBn = 'পরীক্ষা অংশগ্রহণ ও ফলাফল রিপোর্ট';
        rows = submissions
          .filter((s) => {
            const ts = new Date(s.submittedAtIso || s.createdAt || s.startedAt || s.submittedAt || 0).getTime();
            return rangeKey === 'all' || (!isNaN(ts) && ts >= startMs && ts <= endMs);
          })
          .map((s) => ({
            submissionId: s.id,
            examTitleBn: s.examTitleBn,
            subjectNameBn: s.subjectNameBn || '',
            studentName: s.userName || '',
            rollNumber: s.rollNumber || '',
            score: s.score,
            totalMarks: s.totalMarks,
            accuracyPercentage: s.accuracyPercentage,
            isPassed: s.isPassed ? 'উত্তীর্ণ' : 'অনুত্তীর্ণ',
            submittedAt: s.submittedAt,
          }));
      } else if (reportType === 'subjects') {
        titleBn = 'বিষয়ভিত্তিক পারফরম্যান্স রিপোর্ট';
        const subMap = new Map<string, any>();
        submissions.forEach((s) => {
          const k = s.subjectNameBn || 'সমন্বিত';
          const cur = subMap.get(k) || { subjectNameBn: k, participants: 0, passed: 0, sumAccuracy: 0, sumScore: 0 };
          cur.participants += 1;
          if (s.isPassed) cur.passed += 1;
          cur.sumAccuracy += Number(s.accuracyPercentage) || 0;
          cur.sumScore += Number(s.score) || 0;
          subMap.set(k, cur);
        });
        rows = Array.from(subMap.values()).map((s) => ({
          subjectNameBn: s.subjectNameBn,
          participants: s.participants,
          passed: s.passed,
          passRate: s.participants > 0 ? Math.round((s.passed / s.participants) * 100) : 0,
          avgAccuracy: s.participants > 0 ? Math.round(s.sumAccuracy / s.participants) : 0,
          avgScore: s.participants > 0 ? Number((s.sumScore / s.participants).toFixed(1)) : 0,
        }));
      } else if (reportType === 'question_bank') {
        titleBn = 'প্রশ্ন ব্যাংক পরিসংখ্যান রিপোর্ট';
        rows = [
          ...exams.map((e) => ({
            source: 'Exam Set',
            titleBn: e.titleBn,
            subjectNameBn: e.subjectNameBn || 'সমন্বিত',
            questionCount: Array.isArray(e.questions) ? e.questions.length : Number(e.totalQuestions) || 0,
            status: e.status || 'published',
          })),
          ...universalFormats.map((f: any) => ({
            source: 'Universal Format',
            titleBn: f.titleBn || f.nameBn || f.id,
            subjectNameBn: f.subjectNameBn || f.category || '',
            questionCount: Array.isArray(f.questions) ? f.questions.length : Number(f.questionCount) || 0,
            status: f.status || 'published',
          })),
        ];
      } else {
        titleBn = 'সিস্টেম ও অ্যাডমিন অ্যাক্টিভিটি রিপোর্ট';
        rows = adminActivityLogsStore.slice(0, 200).map((l) => ({
          id: l.id,
          action: l.action,
          actorEmail: l.actorEmail || l.adminName || '',
          targetType: l.targetType || '',
          targetName: l.targetName || l.targetTitle || '',
          detailsBn: l.detailsBn,
          timestamp: l.timestamp,
        }));
      }

      // Full structured analytics report payload for AdminAnalyticsReportsTab
      const studentsOnly = users.filter((u) => (u.role || 'student') === 'student');
      const newStudentsInPeriod = studentsOnly.filter((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        return rangeKey === 'all' || (!isNaN(ts) && ts >= startMs && ts <= endMs);
      }).length;
      const periodSubs = submissions.filter((s) => {
        const ts = new Date(s.submittedAtIso || s.createdAt || s.startedAt || s.submittedAt || 0).getTime();
        return rangeKey === 'all' || (!isNaN(ts) && ts >= startMs && ts <= endMs);
      });
      const notesList = loadNotesPdfFromDisk();
      const activeStudyLearners = Array.from(userProgressStore.values()).filter(
        (p: any) => (p?.studyTimeMinutes || 0) > 0 || (p?.totalQuestionsSolved || 0) > 0
      ).length;

      const examMap = new Map<string, { examId: string; titleBn: string; subjectNameBn: string; participants: number; sumScore: number; highestScore: number; passedCount: number }>();
      exams.filter((e) => !e.isDeleted).forEach((e) => {
        examMap.set(e.id, {
          examId: e.id,
          titleBn: e.titleBn || e.id,
          subjectNameBn: e.subjectNameBn || 'সমন্বিত',
          participants: 0,
          sumScore: 0,
          highestScore: 0,
          passedCount: 0,
        });
      });
      periodSubs.forEach((s) => {
        const cur = examMap.get(s.examId) || {
          examId: s.examId,
          titleBn: s.examTitleBn || s.examId,
          subjectNameBn: s.subjectNameBn || 'সমন্বিত',
          participants: 0,
          sumScore: 0,
          highestScore: 0,
          passedCount: 0,
        };
        const sc = Number(s.score) || 0;
        cur.participants += 1;
        cur.sumScore += sc;
        cur.highestScore = Math.max(cur.highestScore, sc);
        if (s.isPassed) cur.passedCount += 1;
        examMap.set(s.examId, cur);
      });
      const examStats = Array.from(examMap.values())
        .map((e) => ({
          examId: e.examId,
          titleBn: e.titleBn,
          subjectNameBn: e.subjectNameBn,
          participants: e.participants,
          avgScore: e.participants > 0 ? Number((e.sumScore / e.participants).toFixed(1)) : 0,
          highestScore: e.highestScore,
          passRate: e.participants > 0 ? Math.round((e.passedCount / e.participants) * 100) : 0,
        }))
        .sort((a, b) => b.participants - a.participants);

      const subjMap = new Map<string, { subjectNameBn: string; attempts: number; sumAccuracy: number }>();
      periodSubs.forEach((s) => {
        const k = s.subjectNameBn || 'সমন্বিত';
        const cur = subjMap.get(k) || { subjectNameBn: k, attempts: 0, sumAccuracy: 0 };
        cur.attempts += 1;
        cur.sumAccuracy += Number(s.accuracyPercentage) || 0;
        subjMap.set(k, cur);
      });
      const subjectStats = Array.from(subjMap.values())
        .map((s) => ({
          subjectNameBn: s.subjectNameBn,
          attempts: s.attempts,
          avgAccuracy: s.attempts > 0 ? Math.round(s.sumAccuracy / s.attempts) : 0,
        }))
        .sort((a, b) => b.attempts - a.attempts);

      const regDayMap = new Map<string, number>();
      studentsOnly.forEach((u) => {
        const ts = new Date(u.createdAt || 0).getTime();
        if (!isNaN(ts) && (rangeKey === 'all' || (ts >= startMs && ts <= endMs))) {
          const day = new Date(ts).toISOString().slice(0, 10);
          regDayMap.set(day, (regDayMap.get(day) || 0) + 1);
        }
      });
      const registrationsByDay = Array.from(regDayMap.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => b.date.localeCompare(a.date));

      const report = {
        totals: {
          totalStudents: studentsOnly.length,
          newStudentsInPeriod,
          totalExams: exams.filter((e) => !e.isDeleted).length,
          submissionsInPeriod: periodSubs.length,
          activeStudyLearners,
          totalNotes: notesList.length,
        },
        examStats,
        subjectStats,
        registrationsByDay,
        recentActivities: adminActivityLogsStore.slice(0, 60),
      };

      return res.json({ success: true, reportType, titleBn, rangeKey, totalRows: rows.length, rows, report });
    } catch {
      return res.status(500).json({ error: 'রিপোর্ট তৈরি করতে সমস্যা হয়েছে।' });
    }
  });
}
