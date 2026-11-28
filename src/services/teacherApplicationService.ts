import { auth, db, isFirebaseConfigured, collection, doc, getDocs, setDoc, updateDoc, query, where } from './firebase';
import { UserProfile } from '../types';
import { OWNER_EMAIL } from './teamPermissionService';
import { authService } from './authService';
import { safeApiFetch } from './apiConfig';

export type TeacherApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface TeacherApplication {
  id: string;
  userId: string;
  rollNumber?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantAvatar?: string;
  institutionBn: string;
  titleBn: string;
  subjectsBn: string[];
  reasonBn: string;
  bioBn: string;
  extraInfoBn?: string;
  experienceYears?: number;
  status: TeacherApplicationStatus;
  adminFeedback?: string;
  adminFeedbackBn?: string;
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

const LOCAL_STORAGE_KEY = 'hasiblearn_teacher_applications_v1';

function normalizeApplication(raw: any): TeacherApplication {
  const subjectsRaw = raw.subjectsBn;
  const subjectsBn = Array.isArray(subjectsRaw)
    ? subjectsRaw
    : typeof subjectsRaw === 'string'
      ? subjectsRaw.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];
  return {
    id: raw.id,
    userId: raw.userId,
    rollNumber: raw.rollNumber || '',
    applicantName: raw.applicantName || raw.name || 'শিক্ষার্থী',
    applicantEmail: raw.applicantEmail || raw.email || '',
    applicantPhone: raw.applicantPhone || raw.phone || '',
    applicantAvatar: raw.applicantAvatar || raw.applicantAvatarUrl || '',
    institutionBn: raw.institutionBn || raw.institution || '',
    titleBn: raw.titleBn || 'বিষয়ভিত্তিক শিক্ষক',
    subjectsBn,
    reasonBn: raw.reasonBn || raw.bioBn || '',
    bioBn: raw.bioBn || raw.reasonBn || '',
    extraInfoBn: raw.extraInfoBn || '',
    experienceYears: Number(raw.experienceYears) || 0,
    status: (raw.status as TeacherApplicationStatus) || 'pending',
    adminFeedback: raw.adminFeedback || raw.adminFeedbackBn || '',
    adminFeedbackBn: raw.adminFeedbackBn || raw.adminFeedback || '',
    appliedAt: raw.appliedAt || new Date().toISOString(),
    reviewedAt: raw.reviewedAt,
    reviewedBy: raw.reviewedBy,
  };
}

class TeacherApplicationService {
  private applications: TeacherApplication[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadLocal();
    if (isFirebaseConfigured && db) {
      this.syncFromFirestore();
    }
  }

  private loadLocal() {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (data) {
        this.applications = (JSON.parse(data) || []).map(normalizeApplication);
      }
    } catch {
      this.applications = [];
    }
  }

  private saveLocal() {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.applications));
    } catch {}
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private async syncFromFirestore() {
    if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
    try {
      const currentUser = authService.getCurrentUserSync();
      if (!currentUser) return;
      const isAdm = currentUser.role === 'admin' || authService.isSuperAdmin(currentUser.uid, currentUser.email);
      const colRef = collection(db, 'teacherApplications');

      const snap = isAdm
        ? await getDocs(colRef)
        : await getDocs(query(colRef, where('userId', '==', currentUser.uid)));

      if (!snap.empty) {
        const list: TeacherApplication[] = [];
        snap.forEach((d) => {
          list.push(normalizeApplication({ id: d.id, ...d.data() }));
        });
        if (list.length > 0) {
          if (isAdm) {
            this.applications = list;
          } else {
            const others = this.applications.filter((a) => a.userId !== currentUser.uid);
            this.applications = [...others, ...list];
          }
          this.saveLocal();
        }
      }
    } catch (e: any) {
      const code = e?.code || '';
      const msg = String(e?.message || '');
      if (code === 'permission-denied' || code === 'resource-exhausted' || msg.includes('Missing or insufficient permissions')) {
        return;
      }
      console.warn('[TeacherApplicationService] sync note:', e);
    }
  }

  public async fetchAllForAdmin(): Promise<TeacherApplication[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/admin/teacher-applications');
      if (ok && data?.success && Array.isArray(data.applications)) {
        const normalized = data.applications.map(normalizeApplication);
        this.applications = normalized;
        this.saveLocal();
        return normalized;
      }
    } catch {}
    await this.syncFromFirestore();
    return this.getApplications('all');
  }

  public async submitApplication(params: {
    user: UserProfile;
    applicantName?: string;
    applicantPhone?: string;
    applicantEmail?: string;
    institutionBn: string;
    titleBn: string;
    subjectsBn: string[];
    reasonBn: string;
    bioBn: string;
    extraInfoBn?: string;
    experienceYears?: number;
  }): Promise<{ success: boolean; application: TeacherApplication; message: string }> {
    const {
      user,
      applicantName,
      applicantPhone,
      applicantEmail,
      institutionBn,
      titleBn,
      subjectsBn,
      reasonBn,
      bioBn,
      extraInfoBn,
      experienceYears,
    } = params;

    if (!user || !user.id) {
      throw new Error('ব্যবহারকারী লগইন করা নেই।');
    }

    if (!institutionBn.trim() || subjectsBn.length === 0 || !reasonBn.trim()) {
      throw new Error('শিক্ষাপ্রতিষ্ঠান/যোগ্যতা, বিষয় এবং শিক্ষক হওয়ার কারণ পূরণ করা আবশ্যক।');
    }

    // Backend authoritative submission first
    const { ok, status, data } = await safeApiFetch('/api/teacher-applications', {
      method: 'POST',
      body: JSON.stringify({
        applicantName: (applicantName || user.name || 'শিক্ষার্থী').trim(),
        applicantPhone: (applicantPhone || user.phoneNumber || user.phone || '').trim(),
        applicantEmail: (applicantEmail || user.email || '').trim(),
        institutionBn: institutionBn.trim(),
        titleBn: (titleBn || 'বিষয়ভিত্তিক শিক্ষক').trim(),
        subjectsBn: subjectsBn.join(', '),
        experienceYears: Number(experienceYears) || 0,
        reasonBn: reasonBn.trim(),
        bioBn: (bioBn || reasonBn).trim(),
        extraInfoBn: (extraInfoBn || '').trim(),
      }),
    });

    if (ok && data?.success && data?.application) {
      const normalized = normalizeApplication(data.application);
      this.applications = [normalized, ...this.applications.filter((a) => a.id !== normalized.id)];
      this.saveLocal();
      return {
        success: true,
        application: normalized,
        message: 'আপনার শিক্ষক আবেদন সফলভাবে জমা হয়েছে! অ্যাডমিন পর্যালোচনার পর ফলাফল জানানো হবে।',
      };
    }

    if (status >= 400 && status < 500 && data?.error) {
      throw new Error(data.error);
    }

    // Fallback when offline/unconfigured
    const existing = this.applications.find(
      (a) => a.userId === (user.uid || user.id) && a.status === 'pending'
    );
    if (existing) {
      return {
        success: true,
        application: existing,
        message: 'আপনার একটি শিক্ষক আবেদন ইতিমধ্যে পর্যালোচনায় রয়েছে।',
      };
    }

    const newAppId = `tapp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newApp: TeacherApplication = {
      id: newAppId,
      userId: user.uid || user.id,
      rollNumber: user.rollNumber || '',
      applicantName: (applicantName || user.name || 'শিক্ষার্থী').trim(),
      applicantEmail: (applicantEmail || user.email || '').trim(),
      applicantPhone: (applicantPhone || user.phoneNumber || user.phone || '').trim(),
      applicantAvatar: user.avatarUrl || user.photoURL,
      institutionBn: institutionBn.trim(),
      titleBn: (titleBn || 'বিষয়ভিত্তিক শিক্ষক').trim(),
      subjectsBn,
      reasonBn: reasonBn.trim(),
      bioBn: (bioBn || reasonBn).trim(),
      extraInfoBn: (extraInfoBn || '').trim(),
      experienceYears: Number(experienceYears) || 0,
      status: 'pending',
      appliedAt: new Date().toISOString(),
    };

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'teacherApplications', newAppId), newApp);
      } catch (err: any) {
        console.warn('Firestore application save error:', err);
      }
    }

    this.applications = [newApp, ...this.applications.filter((a) => a.id !== newAppId)];
    this.saveLocal();

    return {
      success: true,
      application: newApp,
      message: 'আপনার শিক্ষক আবেদন সফলভাবে জমা হয়েছে! অ্যাডমিন পর্যালোচনার পর ফলাফল জানানো হবে।',
    };
  }

  public async getMyApplication(userId: string, email?: string): Promise<TeacherApplication | null> {
    try {
      const { ok, data } = await safeApiFetch('/api/teacher-applications/my');
      if (ok && data?.success) {
        if (data.latest) {
          const latest = normalizeApplication(data.latest);
          this.applications = [latest, ...this.applications.filter((a) => a.id !== latest.id)];
          this.saveLocal();
          return latest;
        }
        if (Array.isArray(data.applications) && data.applications.length === 0) {
          return null;
        }
      }
    } catch {}

    const cleanEmail = (email || '').toLowerCase().trim();
    const found = this.applications.find(
      (a) => a.userId === userId || (cleanEmail && a.applicantEmail.toLowerCase() === cleanEmail)
    );
    if (found) return found;

    if (isFirebaseConfigured && db) {
      try {
        const colRef = collection(db, 'teacherApplications');
        const q = query(colRef, where('userId', '==', userId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return normalizeApplication({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch (err) {
        console.warn('Query my application error:', err);
      }
    }
    return null;
  }

  public getApplications(statusFilter?: TeacherApplicationStatus | 'all'): TeacherApplication[] {
    if (!statusFilter || statusFilter === 'all') {
      return [...this.applications].sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
    }
    return this.applications
      .filter((a) => a.status === statusFilter)
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  }

  public async approveApplication(
    applicationId: string,
    adminUser: UserProfile,
    feedback?: string
  ): Promise<{ success: boolean; message: string }> {
    const isAdm = (adminUser.email || '').toLowerCase() === OWNER_EMAIL.toLowerCase() || adminUser.role === 'admin';
    if (!isAdm) {
      throw new Error('শুধুমাত্র অ্যাডমিন শিক্ষক আবেদন অনুমোদন করতে পারেন।');
    }

    const { ok, status, data } = await safeApiFetch(`/api/admin/teacher-applications/${encodeURIComponent(applicationId)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ feedbackBn: feedback }),
    });

    if (ok && data?.success && data?.application) {
      const updated = normalizeApplication(data.application);
      this.applications = this.applications.map((a) => (a.id === applicationId ? updated : a));
      this.saveLocal();
      return {
        success: true,
        message: `${updated.applicantName}-এর শিক্ষক আবেদন অনুমোদিত হয়েছে এবং রোল 'teacher' নির্ধারণ করা হয়েছে।`,
      };
    }

    if (status >= 400 && status < 500 && data?.error) {
      throw new Error(data.error);
    }

    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) {
      throw new Error('আবেদনটি পাওয়া যায়নি।');
    }

    const now = new Date().toISOString();
    const updatedApp: TeacherApplication = {
      ...app,
      status: 'approved',
      adminFeedback: feedback || 'আপনার শিক্ষক আবেদন অনুমোদিত হয়েছে। স্বাগতম Hasib Learn ফ্যাকাল্টিতে!',
      adminFeedbackBn: feedback || 'আপনার শিক্ষক আবেদন অনুমোদিত হয়েছে। স্বাগতম Hasib Learn ফ্যাকাল্টিতে!',
      reviewedAt: now,
      reviewedBy: adminUser.email || 'Admin',
    };

    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, 'teacherApplications', applicationId), {
          status: 'approved',
          adminFeedback: updatedApp.adminFeedback,
          reviewedAt: now,
          reviewedBy: updatedApp.reviewedBy,
        });
        await updateDoc(doc(db, 'users', app.userId), {
          role: 'teacher',
          teacherStatus: 'active',
          institution: app.institutionBn,
          updatedAt: now,
        });
      } catch (err: any) {
        console.warn('Firestore update on approve error:', err);
      }
    }

    this.applications = this.applications.map((a) => (a.id === applicationId ? updatedApp : a));
    this.saveLocal();

    return {
      success: true,
      message: `${app.applicantName}-এর শিক্ষক আবেদন অনুমোদিত হয়েছে এবং রোল 'teacher' নির্ধারণ করা হয়েছে।`,
    };
  }

  public async rejectApplication(
    applicationId: string,
    adminUser: UserProfile,
    feedback?: string
  ): Promise<{ success: boolean; message: string }> {
    const isAdm = (adminUser.email || '').toLowerCase() === OWNER_EMAIL.toLowerCase() || adminUser.role === 'admin';
    if (!isAdm) {
      throw new Error('শুধুমাত্র অ্যাডমিন শিক্ষক আবেদন প্রত্যাখ্যান করতে পারেন।');
    }

    const { ok, status, data } = await safeApiFetch(`/api/admin/teacher-applications/${encodeURIComponent(applicationId)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ feedbackBn: feedback }),
    });

    if (ok && data?.success && data?.application) {
      const updated = normalizeApplication(data.application);
      this.applications = this.applications.map((a) => (a.id === applicationId ? updated : a));
      this.saveLocal();
      return {
        success: true,
        message: `${updated.applicantName}-এর আবেদন প্রত্যাখ্যান করা হয়েছে। রোল অপরিবর্তিত রয়েছে।`,
      };
    }

    if (status >= 400 && status < 500 && data?.error) {
      throw new Error(data.error);
    }

    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) {
      throw new Error('আবেদনটি পাওয়া যায়নি।');
    }

    const now = new Date().toISOString();
    const updatedApp: TeacherApplication = {
      ...app,
      status: 'rejected',
      adminFeedback: feedback || 'দুঃখিত, এই মুহূর্তে আবেদনটি গ্রহণ করা সম্ভব হয়নি।',
      adminFeedbackBn: feedback || 'দুঃখিত, এই মুহূর্তে আবেদনটি গ্রহণ করা সম্ভব হয়নি।',
      reviewedAt: now,
      reviewedBy: adminUser.email || 'Admin',
    };

    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, 'teacherApplications', applicationId), {
          status: 'rejected',
          adminFeedback: updatedApp.adminFeedback,
          reviewedAt: now,
          reviewedBy: updatedApp.reviewedBy,
        });
      } catch (err: any) {
        console.warn('Firestore update on reject error:', err);
      }
    }

    this.applications = this.applications.map((a) => (a.id === applicationId ? updatedApp : a));
    this.saveLocal();

    return {
      success: true,
      message: `${app.applicantName}-এর আবেদন প্রত্যাখ্যান করা হয়েছে। রোল অপরিবর্তিত রয়েছে।`,
    };
  }
}

export const teacherApplicationService = new TeacherApplicationService();
