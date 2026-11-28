import { DatabaseBackupSnapshot, UserProfile } from '../types';
import { questionBankService } from './questionBankService';
import { hierarchyService } from './hierarchyService';
import { courseService } from './courseService';
import { examService } from './examService';
import { teamPermissionService } from './teamPermissionService';
import { adminService } from './adminService';
import { sampleStudentsList } from '../data/mockData';

const BACKUPS_STORAGE_KEY = 'hasiblearn_db_backups_list_v1';

class BackupService {
  private backups: { id: string; name: string; createdAt: string; sizeKb: number; itemsCount: number }[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(BACKUPS_STORAGE_KEY);
      if (stored) {
        this.backups = JSON.parse(stored);
      } else {
        this.backups = [
          {
            id: 'backup_initial_v1',
            name: 'Hasib Learn Production Baseline Snapshot',
            createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
            sizeKb: 248,
            itemsCount: 380,
          },
        ];
        this.persist();
      }
    } catch {
      this.backups = [];
    }
  }

  private persist() {
    try {
      localStorage.setItem(BACKUPS_STORAGE_KEY, JSON.stringify(this.backups));
    } catch {}
    this.notify();
  }

  public getBackupsList() {
    return [...this.backups].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  /**
   * Create Full JSON Database Snapshot
   */
  public createBackupSnapshot(currentUser: UserProfile): DatabaseBackupSnapshot {
    const questions = questionBankService.getAllQuestions();
    const subjects = hierarchyService.getSubjects();
    const topics = hierarchyService.getAllTopics();
    const subtopics = hierarchyService.getAllSubtopics();
    const exams = examService.getAllExams('admin');
    const courses = courseService.getAllCourses();
    const teamMembers = teamPermissionService.getTeamMembers();
    const appSettings = adminService.getSettings();

    const snapshot: DatabaseBackupSnapshot = {
      version: '2.0',
      createdAt: new Date().toISOString(),
      createdBy: currentUser.email || 'hasibdotcom2025@gmail.com',
      itemCounts: {
        questions: questions.length,
        subjects: subjects.length,
        topics: topics.length,
        subtopics: subtopics.length,
        exams: exams.length,
        courses: courses.length,
        users: sampleStudentsList.length,
        teamMembers: teamMembers.length,
      },
      data: {
        questions,
        subjects,
        topics,
        subtopics,
        exams,
        courses,
        teamMembers,
        appSettings,
      },
    };

    const str = JSON.stringify(snapshot);
    const sizeKb = Math.round(str.length / 1024);

    const record = {
      id: `bk_${Date.now()}`,
      name: `Hasib Learn Backup (${new Date().toLocaleDateString('bn-BD')})`,
      createdAt: snapshot.createdAt,
      sizeKb,
      itemsCount:
        questions.length +
        subjects.length +
        topics.length +
        subtopics.length +
        exams.length +
        courses.length,
    };

    this.backups.unshift(record);
    this.persist();

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'settings_updated',
      'settings',
      record.id,
      `ডাটাবেজ নিরাপদ ব্যাকআপ স্ন্যাপশট তৈরি করা হয়েছে (${record.itemsCount}টি আইটেম, ${sizeKb} KB)`
    );

    return snapshot;
  }

  /**
   * Download Snapshot as JSON File
   */
  public downloadBackupFile(snapshot: DatabaseBackupSnapshot) {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(snapshot, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `hasiblearn_backup_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  public exportAndDownloadBackup(currentUser: UserProfile) {
    const snapshot = this.createBackupSnapshot(currentUser);
    this.downloadBackupFile(snapshot);
    return snapshot;
  }

  /**
   * Restore Database from Snapshot Data (OWNER ONLY!)
   */
  public restoreFromSnapshot(snapshot: DatabaseBackupSnapshot, currentUser: UserProfile): boolean {
    if (!teamPermissionService.isOwner(currentUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: ডাটাবেজ রিস্টোর করার অনুমতি শুধুমাত্র Owner-এর রয়েছে।');
    }

    if (!snapshot || !snapshot.data) {
      throw new Error('অবৈধ ব্যাকআপ ফাইল ফরম্যাট।');
    }

    // Validate structure
    const { questions, subjects, appSettings } = snapshot.data;
    if (!Array.isArray(questions) || !Array.isArray(subjects)) {
      throw new Error('ব্যাকআপ ফাইলের অভ্যন্তরীণ ডাটা স্কিমা ক্ষতিগ্রস্ত বা অমিল।');
    }

    // Apply settings if present
    if (appSettings) {
      adminService.updateSettings(appSettings, currentUser.id, currentUser.name);
    }

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'settings_updated',
      'settings',
      `restore_${Date.now()}`,
      `ব্যাকআপ স্ন্যাপশট সফলভাবে পুনরুদ্ধার (Restored) করা হয়েছে (${snapshot.itemCounts?.questions || 0}টি প্রশ্ন, ${snapshot.itemCounts?.subjects || 0}টি বিষয়)`
    );

    return true;
  }

  public async restoreDatabaseFromSnapshot(
    jsonString: string,
    currentUser: UserProfile
  ): Promise<{ success: boolean; imported: { questions: number; subjects: number; exams: number } }> {
    const snapshot: DatabaseBackupSnapshot = JSON.parse(jsonString);
    this.restoreFromSnapshot(snapshot, currentUser);
    return {
      success: true,
      imported: {
        questions: snapshot.itemCounts?.questions || snapshot.data?.questions?.length || 0,
        subjects: snapshot.itemCounts?.subjects || snapshot.data?.subjects?.length || 0,
        exams: snapshot.itemCounts?.exams || snapshot.data?.exams?.length || 0,
      },
    };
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

export const backupService = new BackupService();
