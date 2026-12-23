import {
  StudentProgress,
  DailyGoal,
  StudyStreak,
  AchievementBadge,
  LeaderboardUser,
  NotificationItem,
  NotificationPreferences,
  LearningActivity,
  PointTransaction,
  UserProfile,
  ScreenType,
  SubjectPerformanceDetail,
} from '../types';
import { safeApiFetch } from './apiConfig';
import { showSystemNotification } from './systemNotificationService';

const PROGRESS_STORAGE_PREFIX = 'hasiblearn_student_progress_v2_';
const GOALS_STORAGE_PREFIX = 'hasiblearn_daily_goal_v2_';
const STREAK_STORAGE_PREFIX = 'hasiblearn_study_streak_v2_';
const ACHIEVEMENTS_STORAGE_PREFIX = 'hasiblearn_achievements_v2_';
const NOTIFICATIONS_STORAGE_PREFIX = 'hasiblearn_notifications_v2_';
const NOTIF_PREFS_STORAGE_PREFIX = 'hasiblearn_notif_prefs_v2_';
const ACTIVITIES_STORAGE_PREFIX = 'hasiblearn_activities_v2_';
const POINT_TRANSACTIONS_STORAGE_PREFIX = 'hasiblearn_point_txns_v2_';

const DAY_NAMES_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const MONTH_NAMES_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

// Clean zero-progress default achievement definitions (unlocked only via real activity)
export const DEFAULT_ACHIEVEMENTS: AchievementBadge[] = [
  {
    id: 'first_exam',
    titleBn: 'প্রথম পরীক্ষা সম্পন্ন',
    descriptionBn: 'প্রথমবারের মতো যেকোনো মডেল টেস্ট বা কুইজ সফলভাবে শেষ করুন',
    icon: 'Award',
    category: 'exam',
    pointsReward: 50,
    requiredThreshold: 1,
    currentProgress: 0,
    metricType: 'exams_count',
    isUnlocked: false,
    badgeLevel: 'bronze',
  },
  {
    id: 'hundred_questions',
    titleBn: '১০০টি প্রশ্ন সমাধান',
    descriptionBn: 'প্রশ্নব্যাংক ও কুইজ মিলিয়ে মোট ১০০টি প্রশ্ন অনুশীলন করুন',
    icon: 'Target',
    category: 'questions',
    pointsReward: 100,
    requiredThreshold: 100,
    currentProgress: 0,
    metricType: 'questions_solved',
    isUnlocked: false,
    badgeLevel: 'silver',
  },
  {
    id: 'five_hundred_questions',
    titleBn: '৫০০ প্রশ্ন মাস্টার',
    descriptionBn: 'সর্বমোট ৫০০টি এমসিকিউ প্রশ্ন সফলভাবে সমাধান করুন',
    icon: 'Zap',
    category: 'questions',
    pointsReward: 250,
    requiredThreshold: 500,
    currentProgress: 0,
    metricType: 'questions_solved',
    isUnlocked: false,
    badgeLevel: 'gold',
  },
  {
    id: 'streak_7_days',
    titleBn: '৭ দিনের স্ট্রিক',
    descriptionBn: 'টানা ৭ দিন নিয়মিত যেকোনো শিক্ষা কার্যক্রমে সক্রিয় থাকুন',
    icon: 'Flame',
    category: 'streak',
    pointsReward: 75,
    requiredThreshold: 7,
    currentProgress: 0,
    metricType: 'streak_days',
    isUnlocked: false,
    badgeLevel: 'bronze',
  },
  {
    id: 'streak_30_days',
    titleBn: '৩০ দিনের স্ট্রিক লেজেন্ড',
    descriptionBn: 'টানা এক মাস নিয়মিত অনুশীলন করে জ্ঞানের ধারাবাহিকতা বজায় রাখুন',
    icon: 'Flame',
    category: 'streak',
    pointsReward: 300,
    requiredThreshold: 30,
    currentProgress: 0,
    metricType: 'streak_days',
    isUnlocked: false,
    badgeLevel: 'diamond',
  },
  {
    id: 'first_course',
    titleBn: 'প্রথম কোর্স সম্পন্ন',
    descriptionBn: 'যেকোনো এনরোল করা কোর্সের ১০০% ক্লাস সফলভাবে সম্পন্ন করুন',
    icon: 'BookOpen',
    category: 'course',
    pointsReward: 150,
    requiredThreshold: 1,
    currentProgress: 0,
    metricType: 'courses_completed',
    isUnlocked: false,
    badgeLevel: 'silver',
  },
  {
    id: 'math_master',
    titleBn: 'গণিত মাস্টার',
    descriptionBn: 'উচ্চতর ও সাধারণ গণিতে ৮০%+ গড় নির্ভুলতা অর্জন করুন',
    icon: 'Sparkles',
    category: 'subject',
    pointsReward: 120,
    requiredThreshold: 80,
    currentProgress: 0,
    metricType: 'accuracy_math',
    isUnlocked: false,
    badgeLevel: 'gold',
  },
  {
    id: 'quiz_master',
    titleBn: 'কুইজ মাস্টার',
    descriptionBn: 'কমপক্ষে ২০টি বিষয়ভিত্তিক ও অধ্যায়ভিত্তিক কুইজে অংশ নিন',
    icon: 'CheckCircle2',
    category: 'exam',
    pointsReward: 200,
    requiredThreshold: 20,
    currentProgress: 0,
    metricType: 'quizzes_count',
    isUnlocked: false,
    badgeLevel: 'silver',
  },
  {
    id: 'points_1000',
    titleBn: '১০০০ এক্সপি ক্লাব',
    descriptionBn: 'সর্বমোট ১০০০ XP বা পয়েন্ট সংগ্রহ করে নিজের স্তর বৃদ্ধি করুন',
    icon: 'Trophy',
    category: 'points',
    pointsReward: 200,
    requiredThreshold: 1000,
    currentProgress: 0,
    metricType: 'points_earned',
    isUnlocked: false,
    badgeLevel: 'silver',
  },
  {
    id: 'ai_explorer',
    titleBn: 'এআই এক্সপ্লোরার',
    descriptionBn: 'Hasib Learn এআই অ্যাসিস্ট্যান্ট থেকে ২০টি প্রশ্নের সমাধান গ্রহণ করুন',
    icon: 'Sparkles',
    category: 'special',
    pointsReward: 100,
    requiredThreshold: 20,
    currentProgress: 0,
    metricType: 'ai_prompts',
    isUnlocked: false,
    badgeLevel: 'bronze',
  },
];

function buildEmpty7DayWindow() {
  const questionsHistory: { dayBn: string; correct: number; wrong: number; date: string }[] = [];
  const studyTimeHistory: { dayBn: string; minutes: number }[] = [];
  const weeklyActiveDays: { dayBn: string; date: string; active: boolean; xpEarned: number; isToday?: boolean }[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 86400000);
    const iso = d.toISOString().split('T')[0];
    const dayBn = DAY_NAMES_BN[d.getDay()];
    questionsHistory.push({ dayBn, correct: 0, wrong: 0, date: iso });
    studyTimeHistory.push({ dayBn, minutes: 0 });
    weeklyActiveDays.push({
      dayBn,
      date: iso,
      active: false,
      xpEarned: 0,
      isToday: offset === 0,
    });
  }
  return { questionsHistory, studyTimeHistory, weeklyActiveDays };
}

function buildEmptyWeeklyScoreHistory() {
  const out: { weekBn: string; date: string; score: number; accuracy: number }[] = [];
  for (let w = 4; w >= 0; w--) {
    const endMs = Date.now() - w * 7 * 86400000;
    out.push({
      weekBn: w === 0 ? 'বর্তমান' : `সপ্তাহ ${5 - w}`,
      date: new Date(endMs).toISOString().split('T')[0],
      score: 0,
      accuracy: 0,
    });
  }
  return out;
}

function buildEmptyMonthlyScoreHistory() {
  const out: { monthBn: string; score: number; questions: number; accuracy: number }[] = [];
  const now = new Date();
  for (let m = 3; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    out.push({
      monthBn: MONTH_NAMES_BN[dt.getMonth()],
      score: 0,
      questions: 0,
      accuracy: 0,
    });
  }
  return out;
}

class ProgressGamificationService {
  private activeUid: string | null = null;
  private syncedUids = new Set<string>();
  private syncInFlight = new Map<string, Promise<StudentProgress | null>>();
  private listeners = new Set<() => void>();

  private progress: StudentProgress | null = null;
  private dailyGoal: DailyGoal | null = null;
  private streak: StudyStreak | null = null;
  private achievements: AchievementBadge[] = DEFAULT_ACHIEVEMENTS.map((b) => ({ ...b }));
  private notifications: NotificationItem[] = [];
  private preferences: NotificationPreferences = this.getDefaultPreferences('guest');
  private activities: LearningActivity[] = [];
  private pointTransactions: PointTransaction[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      const uid = this.resolveUidFromStorage();
      if (uid !== 'guest') {
        this.activeUid = uid;
        this.loadFromStorageForUid(uid);
      }
    }
  }

  private getDefaultPreferences(uid: string): NotificationPreferences {
    return {
      userId: uid,
      masterEnabled: true,
      examAlerts: true,
      classAlerts: true,
      courseUpdates: true,
      achievementAlerts: true,
      teacherAnnouncements: true,
      studyReminders: true,
      reminderTime: '20:00',
      reminderDays: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'],
      reminderType: 'daily_goal',
      fcmEnabled: false,
      quietHoursEnabled: true,
      quietHoursStart: '23:00',
      quietHoursEnd: '07:00',
    };
  }

  private resolveUidFromStorage(): string {
    if (this.activeUid && this.activeUid !== 'guest') {
      return this.activeUid;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const loggedOut = localStorage.getItem('hasiblearn_user_logged_out_v2') === 'true';
        if (loggedOut) return 'guest';
        const raw = localStorage.getItem('hasiblearn_auth_user_v2');
        if (raw) {
          const parsed = JSON.parse(raw);
          const uid = parsed?.uid || parsed?.id;
          if (uid && typeof uid === 'string') return uid;
        }
      }
    } catch {}
    return 'guest';
  }

  private hasAuthToken(): boolean {
    try {
      return typeof localStorage !== 'undefined' && Boolean((localStorage.getItem('hasiblearn_auth_token') || '').trim());
    } catch {
      return false;
    }
  }

  public setActiveUserId(uid: string | null) {
    const normalized = uid && uid.trim() ? uid.trim() : null;
    if (normalized === this.activeUid) return;
    this.activeUid = normalized;
    if (!normalized || normalized === 'guest') {
      this.resetMemoryToEmpty('guest');
    } else {
      this.loadFromStorageForUid(normalized);
    }
    this.notify();
  }

  public clearSessionCache(nextUid: string | null = null) {
    this.syncedUids.clear();
    this.syncInFlight.clear();
    this.activeUid = nextUid;
    if (!nextUid || nextUid === 'guest') {
      this.resetMemoryToEmpty('guest');
    } else {
      this.loadFromStorageForUid(nextUid);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.warn('[ProgressGamificationService notify error]', err);
      }
    });
  }

  private resetMemoryToEmpty(uid: string) {
    this.progress = this.getDefaultProgress(uid);
    this.dailyGoal = this.getDefaultDailyGoal(uid);
    this.streak = this.getDefaultStreak(uid);
    this.achievements = DEFAULT_ACHIEVEMENTS.map((b) => ({ ...b }));
    this.notifications = [];
    this.preferences = this.getDefaultPreferences(uid);
    this.activities = [];
    this.pointTransactions = [];
  }

  private loadFromStorageForUid(uid: string) {
    if (typeof window === 'undefined' || uid === 'guest') {
      this.resetMemoryToEmpty('guest');
      return;
    }

    this.resetMemoryToEmpty(uid);

    try {
      const storedProgress = localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}${uid}`);
      if (storedProgress) {
        this.progress = JSON.parse(storedProgress);
      }

      const storedGoal = localStorage.getItem(`${GOALS_STORAGE_PREFIX}${uid}`);
      if (storedGoal) {
        const parsedGoal = JSON.parse(storedGoal);
        if (!this.isNewDay(parsedGoal.date)) {
          this.dailyGoal = parsedGoal;
        }
      }

      const storedStreak = localStorage.getItem(`${STREAK_STORAGE_PREFIX}${uid}`);
      if (storedStreak) {
        this.streak = JSON.parse(storedStreak);
      }

      const storedBadges = localStorage.getItem(`${ACHIEVEMENTS_STORAGE_PREFIX}${uid}`);
      if (storedBadges) {
        this.achievements = JSON.parse(storedBadges);
      }

      const storedNotifs = localStorage.getItem(`${NOTIFICATIONS_STORAGE_PREFIX}${uid}`);
      if (storedNotifs) {
        this.notifications = JSON.parse(storedNotifs);
      }

      const storedPrefs = localStorage.getItem(`${NOTIF_PREFS_STORAGE_PREFIX}${uid}`);
      if (storedPrefs) {
        this.preferences = JSON.parse(storedPrefs);
      }

      const storedActs = localStorage.getItem(`${ACTIVITIES_STORAGE_PREFIX}${uid}`);
      if (storedActs) {
        this.activities = JSON.parse(storedActs);
      }

      const storedTxns = localStorage.getItem(`${POINT_TRANSACTIONS_STORAGE_PREFIX}${uid}`);
      if (storedTxns) {
        this.pointTransactions = JSON.parse(storedTxns);
      }
    } catch (e) {
      console.warn('LocalStorage load error in ProgressGamificationService:', e);
    }
  }

  private isNewDay(dateStr: string): boolean {
    const today = new Date().toISOString().split('T')[0];
    return dateStr !== today;
  }

  private getDefaultProgress(uid: string): StudentProgress {
    const { questionsHistory, studyTimeHistory } = buildEmpty7DayWindow();
    return {
      userId: uid,
      totalExams: 0,
      completedExams: 0,
      averageScore: 0,
      totalQuestionsSolved: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      accuracy: 0,
      totalStudyTimeMinutes: 0,
      coursesEnrolled: 0,
      classesCompleted: 0,
      courseCompletionPercentage: 0,
      aiUsageCount: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalPoints: 0,
      achievementCount: 0,
      subjectPerformance: [],
      weeklyScoreHistory: buildEmptyWeeklyScoreHistory(),
      monthlyScoreHistory: buildEmptyMonthlyScoreHistory(),
      questionsHistory,
      studyTimeHistory,
    };
  }

  private getDefaultDailyGoal(uid: string): DailyGoal {
    const today = new Date().toISOString().split('T')[0];
    return {
      id: `goal_${today}`,
      userId: uid,
      date: today,
      targetQuestions: 20,
      completedQuestions: 0,
      targetStudyMinutes: 30,
      completedStudyMinutes: 0,
      targetQuizzes: 1,
      completedQuizzes: 0,
      isCompleted: false,
      completionPercentage: 0,
      bonusPointsClaimed: false,
      bonusPoints: 25,
    };
  }

  private getDefaultStreak(uid: string): StudyStreak {
    const { weeklyActiveDays } = buildEmpty7DayWindow();
    return {
      userId: uid,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      streakStartDate: '',
      weeklyActiveDays,
    };
  }

  private persistForUid(uid: string) {
    if (typeof window === 'undefined' || !uid || uid === 'guest') return;
    try {
      if (this.progress) localStorage.setItem(`${PROGRESS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.progress));
      if (this.dailyGoal) localStorage.setItem(`${GOALS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.dailyGoal));
      if (this.streak) localStorage.setItem(`${STREAK_STORAGE_PREFIX}${uid}`, JSON.stringify(this.streak));
      localStorage.setItem(`${ACHIEVEMENTS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.achievements));
      localStorage.setItem(`${NOTIFICATIONS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.notifications));
      localStorage.setItem(`${NOTIF_PREFS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.preferences));
      localStorage.setItem(`${ACTIVITIES_STORAGE_PREFIX}${uid}`, JSON.stringify(this.activities));
      localStorage.setItem(`${POINT_TRANSACTIONS_STORAGE_PREFIX}${uid}`, JSON.stringify(this.pointTransactions));
    } catch {}
  }

  private applyServerProgress(uid: string, serverData: any): StudentProgress {
    const base = this.getDefaultProgress(uid);
    const mergedProgress: StudentProgress = {
      ...base,
      userId: uid,
      totalExams: Number(serverData.totalExams) || 0,
      completedExams: Number(serverData.completedExams) || 0,
      averageScore: Number(serverData.averageScore) || 0,
      totalQuestionsSolved: Number(serverData.totalQuestionsSolved) || 0,
      correctAnswers: Number(serverData.correctAnswers) || 0,
      wrongAnswers: Number(serverData.wrongAnswers) || 0,
      accuracy: Number(serverData.accuracy) || 0,
      totalStudyTimeMinutes: Number(serverData.totalStudyTimeMinutes) || 0,
      coursesEnrolled: Number(serverData.coursesEnrolled) || 0,
      classesCompleted: Number(serverData.classesCompleted) || 0,
      courseCompletionPercentage: Number(serverData.courseCompletionPercentage) || 0,
      aiUsageCount: Number(serverData.aiUsageCount) || 0,
      currentStreak: Number(serverData.currentStreak) || 0,
      longestStreak: Number(serverData.longestStreak) || 0,
      totalPoints: Number(serverData.totalPoints) || 0,
      achievementCount: Number(serverData.achievementCount) || 0,
      subjectPerformance: Array.isArray(serverData.subjectPerformance) ? serverData.subjectPerformance : [],
      weeklyScoreHistory: Array.isArray(serverData.weeklyScoreHistory) && serverData.weeklyScoreHistory.length > 0
        ? serverData.weeklyScoreHistory
        : base.weeklyScoreHistory,
      monthlyScoreHistory: Array.isArray(serverData.monthlyScoreHistory) && serverData.monthlyScoreHistory.length > 0
        ? serverData.monthlyScoreHistory
        : base.monthlyScoreHistory,
      questionsHistory: Array.isArray(serverData.questionsHistory) && serverData.questionsHistory.length > 0
        ? serverData.questionsHistory
        : base.questionsHistory,
      studyTimeHistory: Array.isArray(serverData.studyTimeHistory) && serverData.studyTimeHistory.length > 0
        ? serverData.studyTimeHistory
        : base.studyTimeHistory,
    };

    this.progress = mergedProgress;

    if (serverData.dailyGoal) {
      this.dailyGoal = {
        ...this.getDefaultDailyGoal(uid),
        ...serverData.dailyGoal,
        userId: uid,
      };
    } else {
      this.dailyGoal = this.getDefaultDailyGoal(uid);
    }

    if (serverData.streak) {
      this.streak = {
        ...this.getDefaultStreak(uid),
        ...serverData.streak,
        userId: uid,
      };
    } else {
      this.streak = this.getDefaultStreak(uid);
    }

    if (Array.isArray(serverData.achievements)) {
      this.achievements = serverData.achievements;
      this.progress.achievementCount = serverData.achievements.filter((a: any) => a.isUnlocked).length;
    }

    if (Array.isArray(serverData.activities)) {
      this.activities = serverData.activities;
    }

    if (Array.isArray(serverData.notifications)) {
      this.notifications = serverData.notifications;
    }

    this.syncedUids.add(uid);
    this.persistForUid(uid);
    this.notify();
    return this.progress;
  }

  public async syncFromBackend(explicitUid?: string | null): Promise<StudentProgress | null> {
    const uid = explicitUid || this.resolveUidFromStorage();
    if (!uid || uid === 'guest' || !this.hasAuthToken()) {
      return null;
    }

    if (this.activeUid !== uid) {
      this.activeUid = uid;
      this.loadFromStorageForUid(uid);
    }

    const existing = this.syncInFlight.get(uid);
    if (existing) return existing;

    const task = (async () => {
      try {
        const res = await safeApiFetch('/api/progress', { timeoutMs: 6000 });
        if (res.ok && res.data?.success && res.data?.progress) {
          return this.applyServerProgress(uid, res.data.progress);
        }
      } catch (e) {
        console.warn('[ProgressGamificationService sync warning]', e);
      } finally {
        this.syncInFlight.delete(uid);
      }
      return this.progress;
    })();

    this.syncInFlight.set(uid, task);
    return task;
  }

  private async ensureUidAndSync(): Promise<string> {
    const uid = this.resolveUidFromStorage();
    if (uid === 'guest') {
      if (this.activeUid !== 'guest') {
        this.activeUid = 'guest';
        this.resetMemoryToEmpty('guest');
      }
      return 'guest';
    }

    if (this.activeUid !== uid) {
      this.activeUid = uid;
      this.loadFromStorageForUid(uid);
    }

    if (this.hasAuthToken() && !this.syncedUids.has(uid)) {
      await this.syncFromBackend(uid);
    }
    return uid;
  }

  // --- Public API Methods ---

  async getProgress(): Promise<StudentProgress> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return this.getDefaultProgress('guest');
    if (!this.progress) {
      this.progress = this.getDefaultProgress(uid);
    }
    return this.progress;
  }

  async getDailyGoal(): Promise<DailyGoal> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return this.getDefaultDailyGoal('guest');
    if (!this.dailyGoal || this.isNewDay(this.dailyGoal.date)) {
      this.dailyGoal = this.getDefaultDailyGoal(uid);
      this.persistForUid(uid);
    }
    return this.dailyGoal;
  }

  async updateDailyGoalTarget(targetQuestions: number, targetStudyMinutes: number, targetQuizzes: number): Promise<DailyGoal> {
    const uid = await this.ensureUidAndSync();
    const goal = await this.getDailyGoal();
    if (uid === 'guest') return goal;

    if (this.hasAuthToken()) {
      try {
        const res = await safeApiFetch('/api/progress/daily-goal', {
          method: 'POST',
          body: JSON.stringify({ targetQuestions, targetStudyMinutes, targetQuizzes }),
        });
        if (res.ok && res.data?.success && res.data?.dailyGoal) {
          this.dailyGoal = { ...goal, ...res.data.dailyGoal };
          this.persistForUid(uid);
          this.notify();
          return this.dailyGoal;
        }
      } catch {}
    }

    goal.targetQuestions = targetQuestions;
    goal.targetStudyMinutes = targetStudyMinutes;
    goal.targetQuizzes = targetQuizzes;
    this.recalculateGoalCompletion(goal);
    this.dailyGoal = goal;
    this.persistForUid(uid);
    this.notify();
    return goal;
  }

  private recalculateGoalCompletion(goal: DailyGoal) {
    const qPct = Math.min(1, goal.completedQuestions / Math.max(1, goal.targetQuestions));
    const mPct = Math.min(1, goal.completedStudyMinutes / Math.max(1, goal.targetStudyMinutes));
    const zPct = Math.min(1, goal.completedQuizzes / Math.max(1, goal.targetQuizzes));

    const avg = Math.round(((qPct + mPct + zPct) / 3) * 100);
    goal.completionPercentage = avg;
    goal.isCompleted = avg >= 100;
  }

  async claimGoalBonus(): Promise<{ success: boolean; pointsAwarded: number; newTotalPoints: number }> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return { success: false, pointsAwarded: 0, newTotalPoints: 0 };

    if (this.hasAuthToken()) {
      try {
        const res = await safeApiFetch('/api/progress/claim-goal-bonus', { method: 'POST' });
        if (res.ok && res.data?.success) {
          await this.syncFromBackend(uid);
          return {
            success: true,
            pointsAwarded: res.data.pointsAwarded || 25,
            newTotalPoints: res.data.newTotalPoints ?? (this.progress?.totalPoints || 0),
          };
        }
        return { success: false, pointsAwarded: 0, newTotalPoints: this.progress?.totalPoints || 0 };
      } catch {}
    }

    const goal = await this.getDailyGoal();
    if (!goal.isCompleted || goal.bonusPointsClaimed) {
      return { success: false, pointsAwarded: 0, newTotalPoints: this.progress?.totalPoints || 0 };
    }

    goal.bonusPointsClaimed = true;
    const result = await this.awardPoints('daily_goal_bonus', goal.bonusPoints, 'দৈনিক অধ্যয়ন লক্ষ্য পূরণের বোনাস', uid);
    await this.addNotification({
      titleBn: 'দৈনিক লক্ষ্য সম্পন্ন হয়েছে!',
      messageBn: `অভিনন্দন! আপনি আজকের সব লক্ষ্য পূরণ করেছেন এবং ${goal.bonusPoints} বোনাস XP পেয়েছেন।`,
      type: 'award',
      targetScreen: 'progress',
    });
    this.persistForUid(uid);
    this.notify();

    return {
      success: true,
      pointsAwarded: goal.bonusPoints,
      newTotalPoints: result.newTotalPoints,
    };
  }

  async getStreak(): Promise<StudyStreak> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return this.getDefaultStreak('guest');
    if (!this.streak) {
      this.streak = this.getDefaultStreak(uid);
    }
    return this.streak;
  }

  async getAchievements(): Promise<AchievementBadge[]> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return DEFAULT_ACHIEVEMENTS.map((b) => ({ ...b }));
    return this.achievements;
  }

  async getActivities(): Promise<LearningActivity[]> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return [];
    return this.activities;
  }

  async getNotifications(): Promise<NotificationItem[]> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return [];
    return this.notifications;
  }

  getUnreadNotificationCountSync(): number {
    const uid = this.resolveUidFromStorage();
    if (uid === 'guest') return 0;
    return this.notifications.filter((n) => !n.read).length;
  }

  async getPreferences(): Promise<NotificationPreferences> {
    const uid = await this.ensureUidAndSync();
    if (uid === 'guest') return this.getDefaultPreferences('guest');
    return this.preferences;
  }

  async updatePreferences(prefs: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const uid = await this.ensureUidAndSync();
    this.preferences = { ...this.preferences, ...prefs, userId: uid };
    this.persistForUid(uid);
    this.notify();
    return this.preferences;
  }

  // --- Authoritative Points & Activity Logging ---

  async recordLearningActivity(payload: {
    type: LearningActivity['type'];
    titleBn: string;
    descriptionBn: string;
    questionsCount?: number;
    correctCount?: number;
    wrongCount?: number;
    studyMinutes?: number;
    scorePercentage?: number;
    subjectId?: string;
    subjectNameBn?: string;
    topicId?: string;
    topicNameBn?: string;
    subtopicId?: string;
    subtopicNameBn?: string;
    alreadyRecordedOnServer?: boolean;
  }): Promise<{
    pointsAwarded: number;
    newTotalPoints: number;
    unlockedBadges: AchievementBadge[];
    streakUpdated: boolean;
    currentStreak: number;
  }> {
    const uid = this.resolveUidFromStorage();
    if (uid === 'guest') {
      return {
        pointsAwarded: 0,
        newTotalPoints: 0,
        unlockedBadges: [],
        streakUpdated: false,
        currentStreak: 0,
      };
    }

    if (this.hasAuthToken()) {
      try {
        const prevUnlocked = new Set(this.achievements.filter((a) => a.isUnlocked).map((a) => a.id));
        const prevStreak = this.streak?.currentStreak || 0;
        const res = await safeApiFetch('/api/gamification/record-activity', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok && res.data?.success && res.data?.progress) {
          this.applyServerProgress(uid, res.data.progress);
          const unlockedBadges = this.achievements.filter((a) => a.isUnlocked && !prevUnlocked.has(a.id));
          const currentStreak = this.progress?.currentStreak || 0;
          return {
            pointsAwarded: Number(res.data.pointsAwarded) || 0,
            newTotalPoints: Number(res.data.totalPoints ?? this.progress?.totalPoints) || 0,
            unlockedBadges,
            streakUpdated: currentStreak > prevStreak,
            currentStreak,
          };
        }
      } catch {}
    }

    // Offline / local fallback for authenticated user when backend unreachable
    await this.ensureUidAndSync();
    let pointsToAdd = 0;
    let txnReason: PointTransaction['reason'] = 'question_solve';

    switch (payload.type) {
      case 'exam_completed':
        pointsToAdd = 20 + Math.floor((payload.correctCount || 0) * 0.5);
        txnReason = 'exam_complete';
        break;
      case 'quiz_completed':
        pointsToAdd = 10 + Math.floor((payload.correctCount || 0) * 0.5);
        txnReason = 'quiz_complete';
        break;
      case 'class_completed':
        pointsToAdd = 15;
        txnReason = 'class_complete';
        break;
      case 'questions_solved':
        pointsToAdd = (payload.correctCount || 0) * 1 + Math.floor((payload.wrongCount || 0) * 0.5);
        txnReason = 'question_solve';
        break;
      case 'ai_consultation':
        pointsToAdd = 2;
        txnReason = 'ai_activity';
        break;
      default:
        pointsToAdd = 5;
    }

    const { newTotalPoints } = payload.alreadyRecordedOnServer
      ? { newTotalPoints: this.progress?.totalPoints || 0 }
      : await this.awardPoints(txnReason, pointsToAdd, payload.titleBn, uid);

    if (this.progress && !payload.alreadyRecordedOnServer) {
      if (payload.type === 'exam_completed') {
        this.progress.completedExams += 1;
        this.progress.totalExams += 1;
      }
      if (payload.questionsCount) {
        this.progress.totalQuestionsSolved += payload.questionsCount;
        this.progress.correctAnswers += payload.correctCount || 0;
        this.progress.wrongAnswers += payload.wrongCount || 0;
        this.progress.accuracy =
          Math.round((this.progress.correctAnswers / Math.max(1, this.progress.totalQuestionsSolved)) * 1000) / 10;
      }
      if (payload.studyMinutes) {
        this.progress.totalStudyTimeMinutes += payload.studyMinutes;
      }
      if (payload.type === 'class_completed') {
        this.progress.classesCompleted += 1;
      }
      if (payload.type === 'ai_consultation') {
        this.progress.aiUsageCount += 1;
      }
      if (payload.subjectId || payload.subjectNameBn) {
        this.updateSubtopicStats(
          payload.subjectId || payload.subjectNameBn || 'general',
          payload.subjectNameBn,
          payload.topicId,
          payload.topicNameBn,
          payload.subtopicId || payload.topicId || 'general',
          payload.subtopicNameBn,
          payload.questionsCount || 0,
          payload.correctCount || 0,
          payload.wrongCount || 0
        );
      }
    }

    const goal = await this.getDailyGoal();
    if (!payload.alreadyRecordedOnServer) {
      if (payload.questionsCount) goal.completedQuestions += payload.questionsCount;
      if (payload.studyMinutes) goal.completedStudyMinutes += payload.studyMinutes;
      if (payload.type === 'quiz_completed' || payload.type === 'exam_completed') goal.completedQuizzes += 1;
      this.recalculateGoalCompletion(goal);
    }

    const isMeaningful =
      payload.type === 'exam_completed' ||
      payload.type === 'quiz_completed' ||
      (payload.questionsCount && payload.questionsCount >= 1) ||
      (payload.studyMinutes && payload.studyMinutes >= 1);

    let streakUpdated = false;
    let currentStreak = this.streak?.currentStreak || 0;

    if (isMeaningful && this.streak && !payload.alreadyRecordedOnServer) {
      const today = new Date().toISOString().split('T')[0];
      if (this.streak.lastActiveDate !== today) {
        this.streak.currentStreak += 1;
        if (this.streak.currentStreak > this.streak.longestStreak) {
          this.streak.longestStreak = this.streak.currentStreak;
        }
        this.streak.lastActiveDate = today;
        if (this.progress) {
          this.progress.currentStreak = this.streak.currentStreak;
          this.progress.longestStreak = this.streak.longestStreak;
        }
        streakUpdated = true;
        currentStreak = this.streak.currentStreak;
      }
    }

    const unlockedBadges = await this.checkAchievementMilestones(uid);

    if (!payload.alreadyRecordedOnServer) {
      const activityItem: LearningActivity = {
        id: `act_${Date.now()}`,
        userId: uid,
        type: payload.type,
        titleBn: payload.titleBn,
        descriptionBn: payload.descriptionBn,
        pointsEarned: pointsToAdd,
        timestamp: 'এখনই',
      };
      this.activities.unshift(activityItem);
      if (this.activities.length > 50) {
        this.activities = this.activities.slice(0, 50);
      }
    }

    this.persistForUid(uid);
    this.notify();

    return {
      pointsAwarded: payload.alreadyRecordedOnServer ? 0 : pointsToAdd,
      newTotalPoints,
      unlockedBadges,
      streakUpdated,
      currentStreak,
    };
  }

  private updateSubtopicStats(
    subjectId: string,
    subjectNameBn: string | undefined,
    topicId: string | undefined,
    topicNameBn: string | undefined,
    subtopicId: string,
    subtopicNameBn: string | undefined,
    questionsCount: number,
    correctCount: number,
    wrongCount: number
  ) {
    if (!this.progress || questionsCount <= 0) return;

    let sub: SubjectPerformanceDetail | undefined = this.progress.subjectPerformance.find(
      (s) => s.subjectId === subjectId
    );
    if (!sub) {
      sub = {
        subjectId,
        subjectNameBn: subjectNameBn || subjectId,
        questionsAttempted: 0,
        correct: 0,
        wrong: 0,
        accuracy: 0,
        averageScore: 0,
        statusBn: 'শুরু হয়েছে',
        color: 'bg-blue-600',
        topics: [],
      };
      this.progress.subjectPerformance.push(sub);
    }

    sub.questionsAttempted += questionsCount;
    sub.correct += correctCount;
    sub.wrong += wrongCount;
    sub.accuracy = Math.round((sub.correct / Math.max(1, sub.questionsAttempted)) * 1000) / 10;
    sub.averageScore = sub.accuracy;
    sub.statusBn = sub.accuracy >= 85 ? 'চমৎকার' : sub.accuracy >= 70 ? 'ভালো' : 'অনুশীলন প্রয়োজন';

    const tId = topicId || `${subjectId}_general`;
    let top = sub.topics.find((t) => t.topicId === tId);
    if (!top) {
      top = {
        topicId: tId,
        topicNameBn: topicNameBn || 'সাধারণ অধ্যায়',
        questionsAttempted: 0,
        correct: 0,
        wrong: 0,
        accuracy: 0,
        averageScore: 0,
        subtopics: [],
      };
      sub.topics.push(top);
    }
    top.questionsAttempted += questionsCount;
    top.correct += correctCount;
    top.wrong += wrongCount;
    top.accuracy = Math.round((top.correct / Math.max(1, top.questionsAttempted)) * 1000) / 10;
    top.averageScore = top.accuracy;

    const stId = subtopicId || tId;
    let st = top.subtopics.find((item) => item.subtopicId === stId);
    if (!st) {
      st = {
        subtopicId: stId,
        subtopicNameBn: subtopicNameBn || topicNameBn || 'সাধারণ অনুশীলন',
        questionsAttempted: 0,
        correct: 0,
        wrong: 0,
        accuracy: 0,
        averageScore: 0,
        isWeak: false,
        recommendedPracticeCount: 15,
      };
      top.subtopics.push(st);
    }
    st.questionsAttempted += questionsCount;
    st.correct += correctCount;
    st.wrong += wrongCount;
    st.accuracy = Math.round((st.correct / Math.max(1, st.questionsAttempted)) * 1000) / 10;
    st.averageScore = st.accuracy;
    st.isWeak = st.accuracy < 70;
  }

  private async awardPoints(
    reason: PointTransaction['reason'],
    amount: number,
    descriptionBn: string,
    uid: string
  ): Promise<{ newTotalPoints: number }> {
    if (!this.progress) {
      this.progress = this.getDefaultProgress(uid);
    }
    this.progress.totalPoints += amount;

    const txn: PointTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: uid,
      amount,
      reason,
      descriptionBn,
      timestamp: new Date().toISOString(),
    };
    this.pointTransactions.unshift(txn);
    this.persistForUid(uid);
    return { newTotalPoints: this.progress.totalPoints };
  }

  private async checkAchievementMilestones(uid: string): Promise<AchievementBadge[]> {
    if (!this.progress) return [];

    const newlyUnlocked: AchievementBadge[] = [];
    const p = this.progress;

    for (const badge of this.achievements) {
      if (badge.isUnlocked) continue;

      let currentVal = 0;
      switch (badge.metricType) {
        case 'exams_count':
          currentVal = p.completedExams;
          break;
        case 'questions_solved':
          currentVal = p.totalQuestionsSolved;
          break;
        case 'streak_days':
          currentVal = this.streak?.currentStreak || p.currentStreak;
          break;
        case 'courses_completed':
          currentVal = Math.floor(p.courseCompletionPercentage / 100);
          break;
        case 'points_earned':
          currentVal = p.totalPoints;
          break;
        case 'accuracy_math': {
          const mathSub = p.subjectPerformance.find((s) => s.subjectId === 'math');
          currentVal = mathSub ? Math.round(mathSub.accuracy) : 0;
          break;
        }
        case 'quizzes_count':
          currentVal = p.completedExams;
          break;
        case 'ai_prompts':
          currentVal = p.aiUsageCount;
          break;
      }

      badge.currentProgress = currentVal;

      if (currentVal >= badge.requiredThreshold) {
        badge.isUnlocked = true;
        badge.unlockedAt = 'আজকে';
        newlyUnlocked.push(badge);
        await this.awardPoints('achievement_unlocked', badge.pointsReward, `অর্জন আনলক: ${badge.titleBn}`, uid);
        p.achievementCount = this.achievements.filter((b) => b.isUnlocked).length;
      }
    }

    if (newlyUnlocked.length > 0) {
      this.persistForUid(uid);
    }
    return newlyUnlocked;
  }

  // --- Real Backend Leaderboards with Privacy Filtering ---

  async getLeaderboard(
    period: 'weekly' | 'monthly' | 'global' | 'exam' | 'course',
    userProfile?: UserProfile | null
  ): Promise<LeaderboardUser[]> {
    const uid = userProfile?.uid || userProfile?.id || this.resolveUidFromStorage();
    const qs = new URLSearchParams({ period });
    if (uid && uid !== 'guest') qs.set('userId', uid);

    try {
      const res = await safeApiFetch(`/api/leaderboard?${qs.toString()}`, { timeoutMs: 6000 });
      if (res.ok && res.data?.success && Array.isArray(res.data.users)) {
        return res.data.users;
      }
    } catch (e) {
      console.warn('[Leaderboard fetch warning]', e);
    }
    return [];
  }

  // --- In-App Notifications ---

  async addNotification(notif: {
    titleBn: string;
    messageBn: string;
    type: NotificationItem['type'];
    targetScreen?: ScreenType;
    actionLabelBn?: string;
  }): Promise<NotificationItem> {
    const uid = this.resolveUidFromStorage();
    const newItem: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      userId: uid,
      titleBn: notif.titleBn,
      messageBn: notif.messageBn,
      type: notif.type,
      timeAgoBn: 'এখনই',
      createdAt: new Date().toISOString(),
      read: false,
      targetScreen: notif.targetScreen,
      actionScreen: notif.targetScreen,
      actionLabelBn: notif.actionLabelBn,
    };
    this.notifications.unshift(newItem);
    this.persistForUid(uid);
    this.notify();

    if (this.preferences.masterEnabled !== false) {
      void showSystemNotification({
        title: newItem.titleBn,
        body: newItem.messageBn,
        tag: `hasiblearn-notif-${newItem.id}`,
        dedupeKey: `notif_${newItem.id}`,
        targetScreen: newItem.targetScreen || 'notifications',
      });
    }
    return newItem;
  }

  async markAsRead(id: string): Promise<void> {
    const uid = this.resolveUidFromStorage();
    const item = this.notifications.find((n) => n.id === id);
    if (item) {
      item.read = true;
      this.persistForUid(uid);
      this.notify();
    }
    if (uid !== 'guest' && this.hasAuthToken()) {
      await safeApiFetch('/api/progress/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ id }),
      }).catch(() => {});
    }
  }

  async markAllAsRead(): Promise<void> {
    const uid = this.resolveUidFromStorage();
    this.notifications.forEach((n) => (n.read = true));
    this.persistForUid(uid);
    this.notify();
    if (uid !== 'guest' && this.hasAuthToken()) {
      await safeApiFetch('/api/progress/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ all: true }),
      }).catch(() => {});
    }
  }

  async deleteNotification(id: string): Promise<void> {
    const uid = this.resolveUidFromStorage();
    this.notifications = this.notifications.filter((n) => n.id !== id);
    this.persistForUid(uid);
    this.notify();
    if (uid !== 'guest' && this.hasAuthToken()) {
      await safeApiFetch(`/api/progress/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  }

  // --- Smart Study Reminders ---

  async checkAndDispatchStudyReminder(): Promise<{ reminderSent: boolean; messageBn?: string }> {
    const prefs = await this.getPreferences();
    if (!prefs.masterEnabled || !prefs.studyReminders) {
      return { reminderSent: false, messageBn: 'বিজ্ঞপ্তি সেটিংস বন্ধ রয়েছে।' };
    }

    const goal = await this.getDailyGoal();
    if (goal.isCompleted) {
      return { reminderSent: false, messageBn: 'আজকের দৈনিক লক্ষ্য ইতোমধ্যে সম্পন্ন হয়েছে।' };
    }

    const remainingQuestions = Math.max(0, goal.targetQuestions - goal.completedQuestions);
    const msg = `আজকের লক্ষ্যপূরণে আর মাত্র ${remainingQuestions}টি প্রশ্ন সমাধান ও ${Math.max(0, goal.targetStudyMinutes - goal.completedStudyMinutes)} মিনিট অধ্যয়ন বাকি আছে।`;

    await this.addNotification({
      titleBn: 'দৈনিক পড়াশোনার রিমাইন্ডার',
      messageBn: msg,
      type: 'study_reminder',
      targetScreen: 'question_bank',
      actionLabelBn: 'অনুশীলন শুরু করুন',
    });

    return { reminderSent: true, messageBn: msg };
  }
}

export const progressGamificationService = new ProgressGamificationService();
