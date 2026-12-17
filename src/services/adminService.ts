import {
  AdminAuditLog,
  AdminActionType,
  AppSettings,
  ContentReportItem,
  SystemMonitorEvent,
  UserProfile,
  TeacherProfile,
  UserRole,
  AdvertisementCampaign,
  SupportTicket,
  BackupSnapshotMeta,
  AdminRolePreset,
} from '../types';
import { appSettingsData } from '../data/mockData';
import { courseService } from './courseService';
import { examService } from './examService';
import { questionBankService } from './questionBankService';
import { entitlementService } from './entitlementService';
import { paymentService } from './paymentService';
import { notificationService } from './dataServices';
import { hierarchyService } from './hierarchyService';
import { teacherApplicationService } from './teacherApplicationService';
import { contentService } from './contentService';
import { authService, isSuperAdmin } from './authService';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';
import { isFirebaseConfigured, db } from './firebase';
import { collection, getDocs } from 'firebase/firestore';
import { notifyDeviceEmailOtpDispatched } from '../utils/otpDeviceNotifier';

const STORAGE_KEYS = {
  SETTINGS: 'hasiblearn_app_settings_v1',
  LOGS: 'hasiblearn_admin_logs_v1',
  REPORTS: 'hasiblearn_content_reports_v1',
  STUDENTS: 'hasiblearn_admin_students_v1',
  TEACHERS: 'hasiblearn_admin_teachers_v1',
};

export type UserDateFilter = 'all' | 'today' | 'last_7_days' | 'last_30_days' | 'this_month';

export interface DirectMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'teacher' | 'admin' | string;
  text: string;
  createdAt: string;
}

export interface DirectMessageThread {
  userId: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  userRollNumber?: string;
  userAvatar?: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  unreadByAdmin: number;
  unreadByStudent: number;
  messages: DirectMessageItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalAdmins: number;
  totalStudents: number;
  activeStudents: number;
  suspendedStudents: number;
  premiumStudents: number;
  newUsersCount: number;

  totalTeachers: number;
  teacherApplicantsCount: number;
  pendingTeacherAppsCount: number;
  approvedTeachersCount: number;
  rejectedTeacherAppsCount: number;

  totalQuestions: number;
  totalExams: number;
  totalExamAttempts: number;
  totalQuestionAttempts: number;
  totalCorrectAnswers: number;
  totalWrongAnswers: number;
  overallAccuracyPercentage: number;
  passRate: number;
  avgScore: number;

  totalBooks: number;
  totalVideoClasses: number;
  totalSubjects: number;
  totalTopics: number;
  totalSubtopics: number;

  totalReports: number;
  pendingReportsCount: number;
  resolvedReportsCount: number;
  dismissedReportsCount: number;

  totalRevenue: number;
  activeSubscriptionsCount: number;
  expiredSubscriptionsCount: number;
  broadcastsCount: number;
  totalCourses: number;
  totalClasses: number;
}

class AdminService {
  private settings: AppSettings = { ...appSettingsData };
  private logs: AdminAuditLog[] = [];
  private reports: ContentReportItem[] = [];
  private students: UserProfile[] = [];
  private teachers: TeacherProfile[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadState();
    setTimeout(() => {
      this.syncTeachersFromBackend().catch(() => {});
      this.syncPublicSettingsFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (event.type === 'content_updated' && event.payload?.entity === 'teachers_directory') {
        this.syncTeachersFromBackend().catch(() => {});
      } else if (event.type === 'content_updated' && event.payload?.entity === 'users') {
        const user = authService.getCurrentUserSync();
        if (user && authService.isVerifiedAdmin(user)) {
          this.syncUsersFromBackend().catch(() => {});
        }
      } else if (event.type === 'content_updated' && event.payload?.entity === 'app_settings') {
        this.syncPublicSettingsFromBackend().catch(() => {});
      } else if (event.type === 'full_refresh' || event.type === 'content_version_changed') {
        this.syncTeachersFromBackend().catch(() => {});
        this.syncPublicSettingsFromBackend().catch(() => {});
        const user = authService.getCurrentUserSync();
        if (user && authService.isVerifiedAdmin(user)) {
          this.syncUsersFromBackend().catch(() => {});
        }
      }
    });
  }

  public async syncTeachersFromBackend(): Promise<TeacherProfile[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/teachers-directory', { timeoutMs: 5000 });
      if (ok && data?.success && data.initialized && Array.isArray(data.teachers)) {
        this.teachers = data.teachers;
        this.saveState();
      }
    } catch {}
    return [...this.teachers];
  }

  public async syncPublicSettingsFromBackend(): Promise<AppSettings> {
    try {
      const { ok, data } = await safeApiFetch('/api/app/public-settings', { timeoutMs: 5000 });
      if (ok && data?.success && data.settings) {
        this.settings = { ...this.settings, ...data.settings };
        this.saveState();
      }
    } catch {}
    return { ...this.settings };
  }

  private loadState() {
    try {
      const sSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      this.settings = sSettings ? JSON.parse(sSettings) : { ...appSettingsData };

      const sLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
      this.logs = sLogs ? JSON.parse(sLogs) : [];

      const sReports = localStorage.getItem(STORAGE_KEYS.REPORTS);
      this.reports = sReports ? JSON.parse(sReports) : [];

      const sStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      this.students = sStudents ? JSON.parse(sStudents) : [];

      const sTeachers = localStorage.getItem(STORAGE_KEYS.TEACHERS);
      this.teachers = sTeachers ? JSON.parse(sTeachers) : [];
    } catch {
      this.settings = { ...appSettingsData };
      this.logs = [];
      this.reports = [];
      this.students = [];
      this.teachers = [];
    }
  }

  public async syncUsersFromBackend(): Promise<UserProfile[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/admin/users');
      if (ok && data?.success && Array.isArray(data.users)) {
        const backendUsers: UserProfile[] = data.users.map((d: any) => ({
          ...d,
          id: d.uid || d.id,
          uid: d.uid || d.id,
          name: d.name || 'শিক্ষার্থী',
          email: d.email || '',
          role: (d.role || 'student') as UserRole,
          classLevel: d.classLevel || '',
          targetExam: d.targetExam || '',
          institution: d.institution || d.teacherInstitution || '',
          isPremium: Boolean(d.isPremium),
          status: d.status || (d.isSuspended ? 'suspended' : 'active'),
          isSuspended: d.status === 'suspended' || Boolean(d.isSuspended),
          points: Number(d.points) || 0,
          rank: Number(d.rank) || 0,
          streakDays: Number(d.streakDays) || 0,
          examsTaken: Number(d.examsTaken) || 0,
          questionsSolved: Number(d.questionsSolved) || 0,
          avgAccuracy: Number(d.avgAccuracy) || 0,
          joinedDate: d.joinedDate || d.createdAt || '',
        }));

        this.students = backendUsers;
        this.saveState();
        return this.students;
      }
    } catch {}
    await this.syncFirestoreUsersIfAvailable();
    return this.students;
  }

  public async fetchDashboardSummary(range: string = '30d', from?: string, to?: string): Promise<any | null> {
    try {
      const params = new URLSearchParams({ range });
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const { ok, data } = await safeApiFetch(`/api/admin/dashboard-summary?${params.toString()}`);
      if (ok && data?.success) return data;
    } catch {}
    return null;
  }

  public async fetchActivityLogs(): Promise<AdminAuditLog[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/admin/activity-logs');
      if (ok && data?.success && Array.isArray(data.logs)) {
        const mapped: AdminAuditLog[] = data.logs.map((l: any) => ({
          id: l.id,
          adminId: l.actorUid || 'admin',
          adminName: l.actorName || l.actorEmail || 'অ্যাডমিন',
          action: (String(l.action || 'settings_updated').toLowerCase()) as AdminActionType,
          targetType: (l.targetType || 'settings') as AdminAuditLog['targetType'],
          targetId: l.targetId || '',
          targetTitle: l.targetName || '',
          detailsBn: l.detailsBn || '',
          timestamp: l.timestamp || new Date().toISOString(),
        }));
        const ids = new Set(mapped.map((m) => m.id));
        const merged = [...mapped, ...this.logs.filter((x) => !ids.has(x.id))].slice(0, 250);
        this.logs = merged;
        this.saveState();
        return merged;
      }
    } catch {}
    return this.getAuditLogs();
  }

  public async fetchSystemMonitoring(): Promise<{
    health: {
      backendServer: string;
      localStoreWritable: boolean;
      firestoreConfigured: boolean;
      firestoreConnected: boolean;
      uptimeSeconds: number;
      timestamp: string;
    };
    summary: {
      totalEvents: number;
      criticalCount: number;
      errorCount: number;
      warningCount: number;
      byCategory: Record<string, number>;
    };
    events: SystemMonitorEvent[];
  } | null> {
    try {
      const { ok, data } = await safeApiFetch('/api/admin/system-monitoring');
      if (ok && data?.success) return data;
    } catch {}
    return null;
  }

  public async manageTeacherPermission(
    targetUid: string,
    action: 'suspend' | 'activate' | 'revoke' | 'restore' | 'enable_direct_publish' | 'disable_direct_publish'
  ): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
    const { ok, status, data } = await safeApiFetch(`/api/admin/teachers/${encodeURIComponent(targetUid)}/permission`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    if (ok && data?.success) {
      if (data.user) {
        const idx = this.students.findIndex((s) => s.id === targetUid || s.uid === targetUid);
        if (idx !== -1) {
          this.students[idx] = { ...this.students[idx], ...data.user };
        }
      }
      this.saveState();
      return { success: true, user: data.user, message: data.message };
    }
    throw new Error(data?.error || `অনুমতি পরিবর্তনে ব্যর্থ (HTTP ${status})`);
  }

  public async syncFirestoreUsersIfAvailable() {
    if (!isFirebaseConfigured || !db) return;
    const currentUser = authService.getCurrentUserSync();
    if (!currentUser || (currentUser.role !== 'admin' && !isSuperAdmin(currentUser.email, currentUser.uid))) {
      return;
    }
    try {
      const snap = await getDocs(collection(db, 'users'));
      if (!snap.empty) {
        const firestoreUsers: UserProfile[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as UserProfile;
          firestoreUsers.push({
            id: docSnap.id,
            uid: docSnap.id,
            name: d.name || 'শিক্ষার্থী',
            email: d.email,
            role: d.role || 'student',
            classLevel: d.classLevel || 'HSC 2026',
            targetExam: d.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
            institution: d.institution || '',
            isPremium: Boolean(d.isPremium),
            status: d.status || (d.isSuspended ? 'suspended' : 'active'),
            isSuspended: Boolean(d.isSuspended),
            points: Number(d.points) || 0,
            rank: Number(d.rank) || 0,
            streakDays: Number(d.streakDays) || 0,
            examsTaken: Number(d.examsTaken) || 0,
            questionsSolved: Number(d.questionsSolved) || 0,
            avgAccuracy: Number(d.avgAccuracy) || 0,
            joinedDate: d.joinedDate || d.createdAt || '',
            createdAt: d.createdAt || new Date().toISOString(),
          });
        });

        // Merge without duplicates
        const existingIds = new Set(this.students.map((s) => s.id));
        firestoreUsers.forEach((fu) => {
          if (!existingIds.has(fu.id)) {
            this.students.push(fu);
          }
        });
        this.saveState();
      }
    } catch (e) {
      console.warn('Firestore users sync non-fatal warning:', e);
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(this.logs));
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(this.reports));
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(this.students));
      localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(this.teachers));
    } catch {
      // ignore
    }
    this.notify();
  }

  // --- Real Dynamic Statistics Calculated from Active Services ---
  public getDashboardStats(): AdminDashboardStats {
    const allCourses = courseService.getAllCourses();
    const allExams = examService.getAllExams('admin');
    const allQuestions = questionBankService.getAllQuestions();
    const allEntitlements = entitlementService.getAllEntitlements();
    const allPayments = paymentService.getAllTransactions();

    const activeEnts = allEntitlements.filter((e) => e.status === 'Active');
    const expiredEnts = allEntitlements.filter((e) => e.status === 'Expired');
    const successfulPayments = allPayments.filter((p) => p.gatewayStatus === 'successful');
    const totalRev = successfulPayments.reduce((sum, p) => sum + p.amount, 0);

    // User calculations
    const activeStudents = this.students.filter((s) => s.status !== 'suspended' && !s.isSuspended).length;
    const suspendedStudents = this.students.filter((s) => s.status === 'suspended' || s.isSuspended).length;
    const premiumStudents = this.students.filter(
      (s) => s.isPremium || allEntitlements.some((e) => e.userId === s.id && e.status === 'Active')
    ).length;

    // Teacher Applications
    const teacherApps = teacherApplicationService.getApplications('all');
    const pendingTeacherApps = teacherApps.filter((a) => a.status === 'pending').length;
    const approvedTeacherApps = teacherApps.filter((a) => a.status === 'approved').length;
    const rejectedTeacherApps = teacherApps.filter((a) => a.status === 'rejected').length;

    // Exam Submissions & Attempts (Real values only, 0 when empty)
    const examSubmissions = examService.getAllSubmissions();
    const passedExams = examSubmissions.filter((s) => s.isPassed).length;
    const passRate = examSubmissions.length > 0
      ? Math.round((passedExams / examSubmissions.length) * 100)
      : 0;
    const avgScore = examSubmissions.length > 0
      ? +(examSubmissions.reduce((acc, s) => acc + (s.score || 0), 0) / examSubmissions.length).toFixed(1)
      : 0;

    // Question Attempts (Real values only, 0 when empty)
    const questionAttempts = questionBankService.getAllAttempts();
    const correctAnswers = questionAttempts.filter((a) => a.isCorrect).length;
    const wrongAnswers = questionAttempts.filter((a) => !a.isCorrect && !a.isSkipped).length;
    const overallAccuracy = questionAttempts.length > 0
      ? Math.round((correctAnswers / questionAttempts.length) * 100)
      : 0;

    // Content: Books, Notes, Videos, Subjects, Topics
    const contentStats = contentService.getContentStats();
    const subjects = hierarchyService.getSubjects();
    const topics = hierarchyService.getAllTopics();
    const subtopics = hierarchyService.getAllSubtopics();

    // Classes
    let totalClassesCount = 0;
    allCourses.forEach((c) => {
      totalClassesCount += courseService.getClassesByCourse(c.id).length;
    });

    // Reports
    const allReports = this.getAllReports();
    const pendingReports = allReports.filter((r) => r.status === 'pending' || r.status === 'under_review').length;
    const resolvedReports = allReports.filter((r) => r.status === 'resolved').length;
    const dismissedReports = allReports.filter((r) => r.status === 'rejected').length;

    // New users in last 7 days
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const newUsers = this.students.filter((s) => {
      if (!s.createdAt) return false;
      return new Date(s.createdAt).getTime() >= sevenDaysAgo;
    }).length;

    return {
      totalUsers: this.students.length,
      totalAdmins: this.students.filter((s) => s.role === 'admin').length,
      totalStudents: this.students.filter((s) => (s.role || 'student') === 'student').length,
      activeStudents,
      suspendedStudents,
      premiumStudents,
      newUsersCount: newUsers,

      totalTeachers: this.students.filter((s) => s.role === 'teacher').length,
      teacherApplicantsCount: teacherApps.length,
      pendingTeacherAppsCount: pendingTeacherApps,
      approvedTeachersCount: approvedTeacherApps,
      rejectedTeacherAppsCount: rejectedTeacherApps,

      totalQuestions: allQuestions.length,
      totalExams: allExams.length,
      totalExamAttempts: examSubmissions.length,
      totalQuestionAttempts: questionAttempts.length,
      totalCorrectAnswers: correctAnswers,
      totalWrongAnswers: wrongAnswers,
      overallAccuracyPercentage: overallAccuracy,
      passRate,
      avgScore,

      totalBooks: contentStats.totalBooks,
      totalVideoClasses: totalClassesCount || contentStats.totalVideoClasses || 0,
      totalSubjects: subjects.length,
      totalTopics: topics.length,
      totalSubtopics: subtopics.length,

      totalReports: allReports.length,
      pendingReportsCount: pendingReports,
      resolvedReportsCount: resolvedReports,
      dismissedReportsCount: dismissedReports,

      totalRevenue: totalRev,
      activeSubscriptionsCount: activeEnts.length,
      expiredSubscriptionsCount: expiredEnts.length,
      broadcastsCount: 0,
      totalCourses: allCourses.length,
      totalClasses: totalClassesCount,
    };
  }

  // --- Date-based Filtered Users ---
  public getUsersByDateFilter(filter: UserDateFilter): UserProfile[] {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOf7Days = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const startOf30Days = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    if (filter === 'all') return this.getAllStudents();

    return this.students.filter((s) => {
      const createdTime = s.createdAt ? new Date(s.createdAt).getTime() : startOf30Days;
      if (filter === 'today') return createdTime >= startOfToday;
      if (filter === 'last_7_days') return createdTime >= startOf7Days;
      if (filter === 'last_30_days') return createdTime >= startOf30Days;
      if (filter === 'this_month') return createdTime >= startOfMonth;
      return true;
    });
  }

  // --- Audit Logging ---
  public logAction(
    adminId: string,
    adminName: string,
    action: AdminActionType,
    targetType: AdminAuditLog['targetType'],
    targetId: string,
    detailsBn: string,
    targetTitle?: string
  ): AdminAuditLog {
    const newLog: AdminAuditLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      adminId,
      adminName,
      action,
      targetType,
      targetId,
      targetTitle,
      detailsBn,
      timestamp: new Date().toISOString(),
    };
    this.logs.unshift(newLog);
    this.saveState();
    return newLog;
  }

  public getAuditLogs(): AdminAuditLog[] {
    return [...this.logs].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  // --- User / Student Management ---
  public getAllStudents(): UserProfile[] {
    return [...this.students];
  }

  public getStudentById(id: string): UserProfile | undefined {
    return this.students.find((s) => s.id === id);
  }

  public updateUserStatus(
    userId: string,
    status: 'active' | 'suspended' | 'pending' | string,
    adminName: string,
    adminId: string
  ): boolean {
    const student = this.getStudentById(userId);
    if (!student) return false;
    const prevSnapshot = this.students.map((s) => ({ ...s }));
    student.status = status as any;
    student.isSuspended = status === 'suspended';
    this.saveState();

    safeApiFetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Status update failed');
        if (data.user) {
          const idx = this.students.findIndex((s) => s.id === userId || s.uid === userId);
          if (idx !== -1) {
            this.students[idx] = { ...this.students[idx], ...data.user };
            this.saveState();
          }
        }
      })
      .catch(() => {
        this.students = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'user_status_changed',
      'user',
      userId,
      `শিক্ষার্থীর একাউন্ট স্ট্যাটাস "${status}" করা হয়েছে।`,
      student.name
    );
    return true;
  }

  public async updateUserStatusAsync(
    userId: string,
    status: 'active' | 'suspended' | 'pending' | string,
    adminName: string,
    adminId: string
  ): Promise<UserProfile> {
    const student = this.getStudentById(userId);
    if (!student) throw new Error('ব্যবহারকারী পাওয়া যায়নি।');
    const prevSnapshot = this.students.map((s) => ({ ...s }));
    student.status = status as any;
    student.isSuspended = status === 'suspended';
    this.saveState();
    try {
      const { ok, data } = await safeApiFetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      if (!ok || !data?.success) {
        throw new Error(data?.error || 'ব্যবহারকারীর স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
      }
      if (data.user) {
        const idx = this.students.findIndex((s) => s.id === userId || s.uid === userId);
        if (idx !== -1) this.students[idx] = { ...this.students[idx], ...data.user };
      }
      this.saveState();
      this.logAction(
        adminId,
        adminName,
        'user_status_changed',
        'user',
        userId,
        `শিক্ষার্থীর একাউন্ট স্ট্যাটাস "${status}" করা হয়েছে।`,
        student.name
      );
      return data.user || student;
    } catch (err) {
      this.students = prevSnapshot;
      this.saveState();
      throw err;
    }
  }

  public toggleUserSuspension(userId: string, adminId: string, adminName: string): boolean {
    const student = this.getStudentById(userId);
    if (!student) return false;
    const prevSnapshot = this.students.map((s) => ({ ...s }));
    const isNowSuspended = student.status !== 'suspended';
    student.status = isNowSuspended ? 'suspended' : 'active';
    student.isSuspended = isNowSuspended;
    this.saveState();

    safeApiFetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: student.status }),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Status update failed');
      })
      .catch(() => {
        this.students = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'user_status_changed',
      'user',
      userId,
      isNowSuspended
        ? `শিক্ষার্থীর একাউন্ট সাসপেন্ড (স্থগিত) করা হয়েছে।`
        : `শিক্ষার্থীর একাউন্ট পুনরায় সক্রিয় (Reactivated) করা হয়েছে।`,
      student.name
    );
    return isNowSuspended;
  }

  public async toggleUserSuspensionAsync(userId: string, adminId: string, adminName: string): Promise<boolean> {
    const student = this.getStudentById(userId);
    if (!student) throw new Error('ব্যবহারকারী পাওয়া যায়নি।');
    const isNowSuspended = student.status !== 'suspended';
    await this.updateUserStatusAsync(userId, isNowSuspended ? 'suspended' : 'active', adminName, adminId);
    return isNowSuspended;
  }

  public updateUserRole(userId: string, newRole: UserRole, adminId: string, adminName: string): boolean {
    const student = this.getStudentById(userId);
    if (!student) return false;
    const prevSnapshot = this.students.map((s) => ({ ...s }));
    const prevRole = student.role;
    student.role = newRole;
    if (newRole === 'teacher') student.teacherStatus = 'active';
    if (prevRole === 'teacher' && newRole === 'student') student.teacherStatus = 'revoked';
    this.saveState();

    safeApiFetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'POST',
      body: JSON.stringify({ role: newRole }),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Role update failed');
      })
      .catch(() => {
        this.students = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'user_role_changed',
      'user',
      userId,
      `ব্যবহারকারীর ভূমিকা পরিবর্তন করা হয়েছে: ${prevRole} ➔ ${newRole}`,
      student.name
    );
    return true;
  }

  public async requestAdminGrantOtp(
    userId: string
  ): Promise<{ maskedEmail: string; expiresInSeconds: number; message: string }> {
    const { ok, data } = await safeApiFetch(
      `/api/admin/users/${encodeURIComponent(userId)}/request-admin-grant-otp`,
      {
        method: 'POST',
        body: JSON.stringify({}),
      }
    );
    if (!ok || !data?.success) {
      throw new Error(data?.error || 'অ্যাডমিন অনুমোদন ওটিপি পাঠানো ব্যর্থ হয়েছে।');
    }
    const actorEmail = authService.getCurrentUserSync()?.email || data.maskedEmail || '';
    if (actorEmail) {
      void notifyDeviceEmailOtpDispatched({ emailOrMasked: actorEmail, purpose: 'admin_grant' });
    }
    return {
      maskedEmail: String(data.maskedEmail || ''),
      expiresInSeconds: Number(data.expiresInSeconds || 300),
      message: String(data.message || 'অ্যাডমিন ইমেইলে ওটিপি পাঠানো হয়েছে।'),
    };
  }

  public async requestCreateAdminOtp(): Promise<{ maskedEmail: string; expiresInSeconds: number; message: string }> {
    const { ok, data } = await safeApiFetch('/api/admin/users/request-create-admin-otp', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (!ok || !data?.success) {
      throw new Error(data?.error || 'নতুন অ্যাডমিন অনুমোদন ওটিপি পাঠানো ব্যর্থ হয়েছে।');
    }
    const actorEmail = authService.getCurrentUserSync()?.email || data.maskedEmail || '';
    if (actorEmail) {
      void notifyDeviceEmailOtpDispatched({ emailOrMasked: actorEmail, purpose: 'admin_grant' });
    }
    return {
      maskedEmail: String(data.maskedEmail || ''),
      expiresInSeconds: Number(data.expiresInSeconds || 300),
      message: String(data.message || 'অ্যাডমিন ইমেইলে ওটিপি পাঠানো হয়েছে।'),
    };
  }

  public async createUserAsync(payload: {
    name: string;
    email?: string;
    phone?: string;
    password: string;
    role: UserRole;
    classLevel?: string;
    targetExam?: string;
    institution?: string;
    district?: string;
    isPremium?: boolean;
    otpCode?: string;
  }): Promise<UserProfile> {
    const { ok, data } = await safeApiFetch('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) {
      throw new Error(data?.error || 'নতুন ব্যবহারকারী তৈরি ব্যর্থ হয়েছে।');
    }
    await this.syncUsersFromBackend();
    return data.user;
  }

  public async deleteUserAsync(uid: string, adminId: string, adminName: string): Promise<void> {
    const target = this.getStudentById(uid);
    const { ok, data } = await safeApiFetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: 'DELETE',
    });
    if (!ok || !data?.success) {
      throw new Error(data?.error || 'ব্যবহারকারী মুছে ফেলা ব্যর্থ হয়েছে।');
    }
    this.students = this.students.filter((u) => u.id !== uid && u.uid !== uid);
    this.saveState();
    this.logAction(
      adminId,
      adminName,
      'user_deleted',
      'user',
      uid,
      `অ্যাডমিন কর্তৃক অ্যাকাউন্ট (${target?.name || uid}) মুছে ফেলা হয়েছে।`,
      target?.name || uid
    );
  }

  public async updateUserRoleAsync(
    userId: string,
    newRole: UserRole,
    adminId: string,
    adminName: string,
    options?: { otpCode?: string }
  ): Promise<UserProfile> {
    const student = this.getStudentById(userId);
    if (!student) throw new Error('ব্যবহারকারী পাওয়া যায়নি।');
    const prevSnapshot = this.students.map((s) => ({ ...s }));
    const prevRole = student.role;

    if (newRole !== 'admin') {
      student.role = newRole;
      if (newRole === 'teacher') student.teacherStatus = 'active';
      if (prevRole === 'teacher' && newRole === 'student') student.teacherStatus = 'revoked';
      this.saveState();
    }

    try {
      const { ok, data } = await safeApiFetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'POST',
        body: JSON.stringify({
          role: newRole,
          ...(options?.otpCode ? { otpCode: options.otpCode } : {}),
        }),
      });
      if (!ok || !data?.success) {
        throw new Error(data?.error || 'ব্যবহারকারীর ভূমিকা পরিবর্তন ব্যর্থ হয়েছে।');
      }
      if (data.user) {
        const idx = this.students.findIndex((s) => s.id === userId || s.uid === userId);
        if (idx !== -1) {
          this.students[idx] = { ...this.students[idx], ...data.user };
        }
      } else {
        student.role = newRole;
        if (newRole === 'admin') student.isPremium = true;
      }
      this.saveState();
      this.logAction(
        adminId,
        adminName,
        'user_role_changed',
        'user',
        userId,
        `ব্যবহারকারীর ভূমিকা পরিবর্তন করা হয়েছে: ${prevRole} ➔ ${newRole}`,
        student.name
      );
      return data.user || student;
    } catch (err) {
      this.students = prevSnapshot;
      this.saveState();
      throw err;
    }
  }

  // --- Teacher Management ---
  public getAllTeachers(): TeacherProfile[] {
    return [...this.teachers];
  }

  public addTeacher(
    teacherData: Partial<TeacherProfile> & { name: string; titleBn?: string },
    adminId: string,
    adminName: string
  ): TeacherProfile {
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    const newTeacher: TeacherProfile = {
      titleBn: '',
      institutionBn: '',
      bioBn: '',
      avatarUrl: '',
      email: '',
      phone: '',
      specializationBn: '',
      subjectsBn: [],
      ...teacherData,
      id: `t_${Date.now()}`,
      name: teacherData.name,
      rating: teacherData.rating ?? 5.0,
      reviewCount: teacherData.reviewCount ?? 0,
      studentCount: teacherData.studentCount ?? 0,
      coursesCount: teacherData.coursesCount ?? 0,
      classesCount: teacherData.classesCount ?? 0,
      isVerified: teacherData.isVerified ?? true,
    };
    this.teachers.unshift(newTeacher);
    this.saveState();

    safeApiFetch('/api/admin/teachers-directory', {
      method: 'POST',
      body: JSON.stringify(newTeacher),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Add teacher failed');
        if (Array.isArray(data.teachers)) {
          this.teachers = data.teachers;
          this.saveState();
        }
      })
      .catch(() => {
        this.teachers = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'teacher_added',
      'teacher',
      newTeacher.id,
      `নতুন শিক্ষক যুক্ত করা হয়েছে: ${newTeacher.name} (${newTeacher.institutionBn || 'Hasib Learn'})`,
      newTeacher.name
    );
    return newTeacher;
  }

  public async addTeacherAsync(
    teacherData: Partial<TeacherProfile> & { name: string; titleBn?: string },
    adminId: string,
    adminName: string
  ): Promise<TeacherProfile> {
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    const newTeacher: TeacherProfile = {
      titleBn: '',
      institutionBn: '',
      bioBn: '',
      avatarUrl: '',
      email: '',
      phone: '',
      specializationBn: '',
      subjectsBn: [],
      ...teacherData,
      id: `t_${Date.now()}`,
      name: teacherData.name,
      rating: teacherData.rating ?? 5.0,
      reviewCount: teacherData.reviewCount ?? 0,
      studentCount: teacherData.studentCount ?? 0,
      coursesCount: teacherData.coursesCount ?? 0,
      classesCount: teacherData.classesCount ?? 0,
      isVerified: teacherData.isVerified ?? true,
    };
    this.teachers.unshift(newTeacher);
    this.saveState();
    try {
      const { ok, data } = await safeApiFetch('/api/admin/teachers-directory', {
        method: 'POST',
        body: JSON.stringify(newTeacher),
      });
      if (!ok || !data?.success) {
        throw new Error(data?.error || 'শিক্ষক সংরক্ষণ ব্যর্থ হয়েছে।');
      }
      if (Array.isArray(data.teachers)) this.teachers = data.teachers;
      this.saveState();
      this.logAction(
        adminId,
        adminName,
        'teacher_added',
        'teacher',
        newTeacher.id,
        `নতুন শিক্ষক যুক্ত করা হয়েছে: ${newTeacher.name} (${newTeacher.institutionBn || 'Hasib Learn'})`,
        newTeacher.name
      );
      return data.teacher || newTeacher;
    } catch (err) {
      this.teachers = prevSnapshot;
      this.saveState();
      throw err;
    }
  }

  public createTeacherProfile(
    teacherData: Partial<TeacherProfile> & { name: string; titleBn?: string },
    adminName: string,
    adminId: string
  ): TeacherProfile {
    return this.addTeacher(teacherData, adminId, adminName);
  }

  public updateTeacher(
    id: string,
    updates: Partial<TeacherProfile>,
    adminId: string,
    adminName: string
  ): TeacherProfile {
    const idx = this.teachers.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Teacher not found');
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    this.teachers[idx] = { ...this.teachers[idx], ...updates };
    this.saveState();

    safeApiFetch(`/api/admin/teachers-directory/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Update teacher failed');
        if (Array.isArray(data.teachers)) {
          this.teachers = data.teachers;
          this.saveState();
        }
      })
      .catch(() => {
        this.teachers = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'settings_updated',
      'teacher',
      id,
      `শিক্ষকের প্রোফাইল ও তথ্য হালনাগাদ করা হয়েছে।`,
      this.teachers[idx].name
    );
    return this.teachers[idx];
  }

  public async updateTeacherAsync(
    id: string,
    updates: Partial<TeacherProfile>,
    adminId: string,
    adminName: string
  ): Promise<TeacherProfile> {
    const idx = this.teachers.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('শিক্ষক খুঁজে পাওয়া যায়নি।');
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    this.teachers[idx] = { ...this.teachers[idx], ...updates };
    this.saveState();
    try {
      const { ok, data } = await safeApiFetch(`/api/admin/teachers-directory/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      if (!ok || !data?.success) {
        throw new Error(data?.error || 'শিক্ষকের তথ্য হালনাগাদ ব্যর্থ হয়েছে।');
      }
      if (Array.isArray(data.teachers)) this.teachers = data.teachers;
      this.saveState();
      this.logAction(
        adminId,
        adminName,
        'settings_updated',
        'teacher',
        id,
        `শিক্ষকের প্রোফাইল ও তথ্য হালনাগাদ করা হয়েছে।`,
        this.teachers[idx]?.name
      );
      return data.teacher || this.teachers[idx];
    } catch (err) {
      this.teachers = prevSnapshot;
      this.saveState();
      throw err;
    }
  }

  public updateTeacherProfile(
    id: string,
    updates: Partial<TeacherProfile>,
    adminName?: string,
    adminId?: string
  ): TeacherProfile {
    return this.updateTeacher(id, updates, adminId || 'admin', adminName || 'Admin');
  }

  public deleteTeacherProfile(id: string, adminName?: string, adminId?: string): boolean {
    const idx = this.teachers.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    const removedName = this.teachers[idx].name;
    this.teachers.splice(idx, 1);
    this.saveState();

    safeApiFetch(`/api/admin/teachers-directory/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Delete teacher failed');
      })
      .catch(() => {
        this.teachers = prevSnapshot;
        this.saveState();
      });

    this.logAction(
      adminId || 'admin',
      adminName || 'Admin',
      'settings_updated',
      'teacher',
      id,
      `শিক্ষক প্রোফাইল মুছে ফেলা হয়েছে: ${removedName}`,
      removedName
    );
    return true;
  }

  public async deleteTeacherProfileAsync(id: string, adminName?: string, adminId?: string): Promise<boolean> {
    const idx = this.teachers.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    const prevSnapshot = this.teachers.map((t) => ({ ...t }));
    const removedName = this.teachers[idx].name;
    this.teachers.splice(idx, 1);
    this.saveState();
    try {
      const { ok, data } = await safeApiFetch(`/api/admin/teachers-directory/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!ok || !data?.success) {
        throw new Error(data?.error || 'শিক্ষক মুছতে ব্যর্থ হয়েছে।');
      }
      this.logAction(
        adminId || 'admin',
        adminName || 'Admin',
        'settings_updated',
        'teacher',
        id,
        `শিক্ষক প্রোফাইল মুছে ফেলা হয়েছে: ${removedName}`,
        removedName
      );
      return true;
    } catch (err) {
      this.teachers = prevSnapshot;
      this.saveState();
      throw err;
    }
  }

  // --- Content Reports Management ---
  public getAllReports(): ContentReportItem[] {
    return [...this.reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public resolveReport(
    reportId: string,
    action: 'resolved' | 'rejected' | 'under_review',
    notes: string,
    adminId: string,
    adminName: string
  ): boolean {
    const rep = this.reports.find((r) => r.id === reportId);
    if (!rep) return false;

    rep.status = action;
    rep.internalNotes = notes;
    rep.assignedToAdminId = adminId;
    if (action === 'resolved') {
      rep.resolvedAt = new Date().toISOString();
    }
    this.saveState();

    this.logAction(
      adminId,
      adminName,
      action === 'resolved' ? 'report_resolved' : 'report_rejected',
      'report',
      reportId,
      `রিপোর্ট স্ট্যাটাস পরিবর্তন: ${action} | নোট: ${notes}`,
      rep.contentTitleBn
    );
    return true;
  }

  // --- App Settings Management ---
  public getSettings(): AppSettings {
    return { ...this.settings };
  }

  public updateSettings(
    newSettings: Partial<AppSettings>,
    adminId: string,
    adminName: string
  ): AppSettings {
    const prevSettings = { ...this.settings };
    this.settings = { ...this.settings, ...newSettings };
    this.saveState();

    safeApiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(this.settings),
    })
      .then(({ ok, data }) => {
        if (!ok || !data?.success) throw new Error('Settings update failed');
        if (data.settings) {
          this.settings = { ...this.settings, ...data.settings };
          this.saveState();
        }
      })
      .catch(() => {
        this.settings = prevSettings;
        this.saveState();
      });

    this.logAction(
      adminId,
      adminName,
      'settings_updated',
      'settings',
      'global_settings',
      `সিস্টেম সেটিংস ও কনফিগারেশন আপডেট করা হয়েছে।`
    );
    return { ...this.settings };
  }

  // --- Admin Broadcast Notifications ---
  public async sendAdminBroadcast(params: {
    titleBn: string;
    messageBn: string;
    targetAudience: 'all' | 'free' | 'premium' | 'teachers' | 'course' | 'exam';
    targetId?: string;
    targetScreen?: any;
    adminId: string;
    adminName: string;
  }): Promise<boolean> {
    await notificationService.broadcastNotification({
      titleBn: params.titleBn,
      messageBn: params.messageBn,
      type: 'system',
    });

    this.logAction(
      params.adminId,
      params.adminName,
      'broadcast_sent',
      'settings',
      `broadcast_${Date.now()}`,
      `ব্রডকাস্ট নোটিফিকেশন প্রেরণ: "${params.titleBn}" (অডিয়েন্স: ${params.targetAudience})`
    );
    return true;
  }

  // --- Enterprise Admin API Methods ---
  public async updateStudentProfile(uid: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const { ok, data } = await safeApiFetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'শিক্ষার্থীর তথ্য হালনাগাদ ব্যর্থ হয়েছে।');
    await this.syncUsersFromBackend();
    return data.user;
  }

  public async fetchStudentDetails(uid: string): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/users/${encodeURIComponent(uid)}/details`);
    if (!ok || !data?.success) throw new Error(data?.error || 'বিস্তারিত তথ্য লোড করা যায়নি।');
    return data;
  }

  public async bulkImportStudents(rows: any[]): Promise<{ importedCount: number; skippedCount: number; errors: any[]; created: any[] }> {
    const { ok, data } = await safeApiFetch('/api/admin/users/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'বাল্ক ইমপোর্ট ব্যর্থ হয়েছে।');
    await this.syncUsersFromBackend();
    return data;
  }

  public async controlExam(
    examId: string,
    action: 'start' | 'stop' | 'cancel' | 'schedule',
    payload?: { startAt?: string; endAt?: string }
  ): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/exams/${encodeURIComponent(examId)}/control`, {
      method: 'POST',
      body: JSON.stringify({ action, ...payload }),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'পরীক্ষা নিয়ন্ত্রণ ব্যর্থ হয়েছে।');
    return data;
  }

  public async fetchExamParticipants(examId: string): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/exams/${encodeURIComponent(examId)}/participants`);
    if (!ok || !data?.success) throw new Error(data?.error || 'অংশগ্রহণকারীর তালিকা লোড ব্যর্থ হয়েছে।');
    return data;
  }

  public async fetchAdminResults(params?: { examId?: string; subject?: string; q?: string }): Promise<any> {
    const qs = new URLSearchParams();
    if (params?.examId) qs.set('examId', params.examId);
    if (params?.subject) qs.set('subject', params.subject);
    if (params?.q) qs.set('q', params.q);
    const { ok, data } = await safeApiFetch(`/api/admin/results?${qs.toString()}`);
    if (!ok || !data?.success) throw new Error(data?.error || 'ফলাফল লোড ব্যর্থ হয়েছে।');
    return data;
  }

  public async correctExamResult(submissionId: string, payload: { score: number; reason: string; isPassed?: boolean }): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/results/${encodeURIComponent(submissionId)}/correct`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'ফলাফল সংশোধন ব্যর্থ হয়েছে।');
    return data;
  }

  public async fetchAdminNotifications(): Promise<{ notices: any[]; summary: any }> {
    const { ok, data } = await safeApiFetch('/api/admin/notifications');
    if (!ok || !data?.success) throw new Error(data?.error || 'নোটিফিকেশন লোড ব্যর্থ হয়েছে।');
    return { notices: data.notices || [], summary: data.summary || {} };
  }

  public async createAdminNotification(payload: any): Promise<any> {
    const { ok, data } = await safeApiFetch('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'নোটিশ তৈরি ব্যর্থ হয়েছে।');
    return data.notice;
  }

  public async updateAdminNotification(id: string, payload: any): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/notifications/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'নোটিশ হালনাগাদ ব্যর্থ হয়েছে।');
    return data.notice;
  }

  public async cancelAdminNotification(id: string): Promise<void> {
    const { ok, data } = await safeApiFetch(`/api/admin/notifications/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'নোটিশ বাতিল ব্যর্থ হয়েছে।');
  }

  public async fetchAds(): Promise<AdvertisementCampaign[]> {
    const { ok, data } = await safeApiFetch('/api/admin/ads');
    if (!ok || !data?.success) throw new Error(data?.error || 'বিজ্ঞাপন লোড ব্যর্থ হয়েছে।');
    return data.ads || [];
  }

  public async saveAd(ad: Partial<AdvertisementCampaign>): Promise<AdvertisementCampaign> {
    const isUpdate = Boolean(ad.id);
    const { ok, data } = await safeApiFetch(isUpdate ? `/api/admin/ads/${encodeURIComponent(ad.id!)}` : '/api/admin/ads', {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(ad),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'বিজ্ঞাপন সংরক্ষণ ব্যর্থ হয়েছে।');
    return data.ad;
  }

  public async deleteAd(id: string): Promise<void> {
    const { ok, data } = await safeApiFetch(`/api/admin/ads/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!ok || !data?.success) throw new Error(data?.error || 'বিজ্ঞাপন মুছে ফেলা ব্যর্থ হয়েছে।');
  }

  public async fetchSupportTickets(): Promise<{ tickets: SupportTicket[]; questionReports: any[] }> {
    const { ok, data } = await safeApiFetch('/api/admin/support/tickets');
    if (!ok || !data?.success) throw new Error(data?.error || 'সাপোর্ট টিকিট লোড ব্যর্থ হয়েছে।');
    return { tickets: data.tickets || [], questionReports: data.questionReports || [] };
  }

  public async replySupportTicket(id: string, message: string): Promise<SupportTicket> {
    const { ok, data } = await safeApiFetch(`/api/admin/support/tickets/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'উত্তর পাঠানো ব্যর্থ হয়েছে।');
    return data.ticket;
  }

  public async updateSupportTicketStatus(id: string, payload: { status?: string; priority?: string; assignedTo?: string }): Promise<SupportTicket> {
    const { ok, data } = await safeApiFetch(`/api/admin/support/tickets/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।');
    return data.ticket;
  }

  // --- Student <-> Admin Direct Messaging ---
  public async fetchMyDirectThread(markRead = false): Promise<{ thread: DirectMessageThread; messages: DirectMessageItem[]; unreadByStudent: number }> {
    const qs = markRead ? '?markRead=1' : '';
    const { ok, data } = await safeApiFetch(`/api/messages/my-thread${qs}`);
    if (!ok || !data?.success) throw new Error(data?.error || 'মেসেজ লোড ব্যর্থ হয়েছে।');
    return {
      thread: data.thread,
      messages: data.messages || [],
      unreadByStudent: Number(data.unreadByStudent) || 0,
    };
  }

  public async sendDirectMessageToAdmin(text: string): Promise<{ thread: DirectMessageThread; message: DirectMessageItem }> {
    const { ok, data } = await safeApiFetch('/api/messages/send', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'মেসেজ পাঠানো ব্যর্থ হয়েছে।');
    return { thread: data.thread, message: data.message };
  }

  public async fetchAdminDirectThreads(): Promise<{ threads: DirectMessageThread[]; totalUnread: number }> {
    const { ok, data } = await safeApiFetch('/api/admin/messages/threads');
    if (!ok || !data?.success) throw new Error(data?.error || 'সরাসরি মেসেজ তালিকা লোড ব্যর্থ হয়েছে।');
    return {
      threads: data.threads || [],
      totalUnread: Number(data.totalUnread) || 0,
    };
  }

  public async markAdminDirectThreadRead(userId: string): Promise<DirectMessageThread | null> {
    const { ok, data } = await safeApiFetch(`/api/admin/messages/${encodeURIComponent(userId)}/read`, {
      method: 'POST',
    });
    if (!ok || !data?.success) return null;
    return data.thread || null;
  }

  public async replyAdminDirectThread(userId: string, text: string): Promise<{ thread: DirectMessageThread; message: DirectMessageItem }> {
    const { ok, data } = await safeApiFetch(`/api/admin/messages/${encodeURIComponent(userId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'উত্তর পাঠানো ব্যর্থ হয়েছে।');
    return { thread: data.thread, message: data.message };
  }

  public async fetchRbacMembers(): Promise<{ members: any[]; presets: Record<AdminRolePreset, string[]> }> {
    const { ok, data } = await safeApiFetch('/api/admin/rbac/members');
    if (!ok || !data?.success) throw new Error(data?.error || 'টিম রোল লোড ব্যর্থ হয়েছে।');
    return { members: data.members || [], presets: data.presets || {} };
  }

  public async saveRbacMember(payload: { email?: string; userId?: string; rolePreset: AdminRolePreset; permissions: string[] }): Promise<any> {
    const { ok, data } = await safeApiFetch('/api/admin/rbac/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'টিম মেম্বার সংরক্ষণ ব্যর্থ হয়েছে।');
    return data.member;
  }

  public async toggleRbacMemberStatus(id: string): Promise<any> {
    const { ok, data } = await safeApiFetch(`/api/admin/rbac/members/${encodeURIComponent(id)}/status`, { method: 'POST' });
    if (!ok || !data?.success) throw new Error(data?.error || 'মেম্বার স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।');
    return data.member;
  }

  public async removeRbacMember(id: string): Promise<void> {
    const { ok, data } = await safeApiFetch(`/api/admin/rbac/members/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!ok || !data?.success) throw new Error(data?.error || 'টিম মেম্বার অপসারণ ব্যর্থ হয়েছে।');
  }

  public async fetchSecuritySessions(): Promise<{ sessions: any[]; revokedBeforeByUid: Record<string, number> }> {
    const { ok, data } = await safeApiFetch('/api/admin/security/sessions');
    if (!ok || !data?.success) throw new Error(data?.error || 'সেশন তথ্য লোড ব্যর্থ হয়েছে।');
    return { sessions: data.sessions || [], revokedBeforeByUid: data.revokedBeforeByUid || {} };
  }

  public async revokeUserSessions(uid: string): Promise<void> {
    const { ok, data } = await safeApiFetch(`/api/admin/security/revoke-sessions/${encodeURIComponent(uid)}`, { method: 'POST' });
    if (!ok || !data?.success) throw new Error(data?.error || 'সেশন বাতিল ব্যর্থ হয়েছে।');
  }

  public async fetchAppSettingsFromBackend(): Promise<AppSettings> {
    const { ok, data } = await safeApiFetch('/api/admin/settings');
    if (!ok || !data?.success) throw new Error(data?.error || 'সেটিংস লোড ব্যর্থ হয়েছে।');
    this.settings = { ...this.settings, ...data.settings };
    this.saveState();
    return this.settings;
  }

  public async saveAppSettingsToBackend(updates: Partial<AppSettings>): Promise<AppSettings> {
    const { ok, data } = await safeApiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (!ok || !data?.success) throw new Error(data?.error || 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।');
    this.settings = { ...this.settings, ...data.settings };
    this.saveState();
    return this.settings;
  }

  public async fetchBackups(): Promise<BackupSnapshotMeta[]> {
    const { ok, data } = await safeApiFetch('/api/admin/backups');
    if (!ok || !data?.success) throw new Error(data?.error || 'ব্যাকআপ তালিকা লোড ব্যর্থ হয়েছে।');
    return data.backups || [];
  }

  public async createBackupSnapshot(): Promise<BackupSnapshotMeta> {
    const { ok, data } = await safeApiFetch('/api/admin/backups/create', { method: 'POST' });
    if (!ok || !data?.success) throw new Error(data?.error || 'স্ন্যাপশট তৈরি ব্যর্থ হয়েছে।');
    return data.backup;
  }

  public async fetchAnalyticsReport(range: string = '30d', from?: string, to?: string): Promise<any> {
    const params = new URLSearchParams({ range });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const { ok, data } = await safeApiFetch(`/api/admin/reports/analytics?${params.toString()}`);
    if (!ok || !data?.success) throw new Error(data?.error || 'রিপোর্ট লোড ব্যর্থ হয়েছে।');
    return data.report;
  }

  public async uploadAdminMedia(file: File, kind: 'image' | 'pdf' | 'video' = 'image'): Promise<string> {
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'));
      reader.readAsDataURL(file);
    });
    const { ok, data } = await safeApiFetch('/api/admin/cms/upload', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        dataBase64,
        kind,
      }),
    });
    if (!ok || !data?.success || !data?.url) {
      throw new Error(data?.error || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
    }
    return data.url;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const adminService = new AdminService();
