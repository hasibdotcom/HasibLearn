import { SecurityAlert, SecurityAlertSeverity, SecurityAlertType } from '../types';
import { auth, db, isFirebaseConfigured, doc, setDoc, updateDoc, collection, getDocs } from './firebase';
import { authService } from './authService';

const STORAGE_KEY = 'hasiblearn_security_alerts_v1';

class SecurityAlertService {
  private alerts: SecurityAlert[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.alerts = JSON.parse(stored);
      } else {
        // Seed with sample initial security logs for demonstration
        this.alerts = [
          {
            id: 'sec_sample_1',
            type: 'unauthorized_admin_route_attempt',
            severity: 'warning',
            titleBn: 'অননুমোদিত অ্যাডমিন প্যানেল অ্যাক্সেস রোধ',
            descriptionBn: 'একজন সাধারণ শিক্ষার্থী একাউন্ট থেকে অ্যাডমিন প্যানেলে প্রবেশের চেষ্টা করা হয়েছিল। সিস্টেমে অ্যাক্সেস স্বয়ংক্রিয়ভাবে ব্লক করা হয়েছে।',
            userEmail: 'student.unknown@gmail.com',
            timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
            status: 'resolved',
            resolvedAt: new Date().toISOString(),
            resolvedBy: 'hasibdotcom2025@gmail.com',
          },
          {
            id: 'sec_sample_2',
            type: 'multiple_failed_logins',
            severity: 'info',
            titleBn: 'একাধিক ভুল পাসওয়ার্ড দিয়ে লগইন চেষ্টা',
            descriptionBn: 'একই আইপি ও ডিভাইস থেকে ৪ বার ভুল পাসওয়ার্ড দিয়ে লগইন চেষ্টার পর ওটিপি রেট লিমিট সক্রিয় হয়েছে।',
            timestamp: new Date(Date.now() - 3 * 3600000).toISOString(),
            status: 'investigated',
            resolvedAt: new Date().toISOString(),
            resolvedBy: 'hasibdotcom2025@gmail.com',
          },
        ];
        this.persist();
      }
    } catch {
      this.alerts = [];
    }

    if (isFirebaseConfigured && db) {
      this.syncFromFirestore();
    }
  }

  public async syncFromFirestore() {
    if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
    const currentUser = authService.getCurrentUserSync();
    if (!currentUser || (currentUser.role !== 'admin' && !authService.isSuperAdmin(currentUser.uid, currentUser.email))) {
      return;
    }
    try {
      const colRef = collection(db, 'securityAlerts');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list: SecurityAlert[] = [];
        snap.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as SecurityAlert);
        });
        this.alerts = list;
        this.persist();
      }
    } catch (e: any) {
      const code = e?.code || '';
      const msg = String(e?.message || '');
      if (code === 'permission-denied' || code === 'resource-exhausted' || msg.includes('Missing or insufficient permissions')) {
        return;
      }
      console.warn('Firestore securityAlerts sync note:', e);
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.alerts));
    } catch {}
    this.notify();
  }

  public getAlerts(): SecurityAlert[] {
    return [...this.alerts].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  public getUnresolvedCount(): number {
    return this.alerts.filter((a) => a.status === 'active').length;
  }

  /**
   * Log Security Alert (Self-escalation, unauthorized routes, failed logins, etc.)
   */
  public async logSecurityAlert(params: {
    type: SecurityAlertType;
    severity?: SecurityAlertSeverity;
    titleBn: string;
    descriptionBn: string;
    userEmail?: string;
    userId?: string;
    ipAddress?: string;
  }): Promise<SecurityAlert> {
    const alert: SecurityAlert = {
      id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: params.type,
      severity: params.severity || (params.type === 'permission_escalation_attempt' ? 'critical' : 'warning'),
      titleBn: params.titleBn,
      descriptionBn: params.descriptionBn,
      userEmail: params.userEmail,
      userId: params.userId,
      ipAddress: params.ipAddress,
      timestamp: new Date().toISOString(),
      status: 'active',
    };

    this.alerts.unshift(alert);
    this.persist();

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await setDoc(doc(db, 'securityAlerts', alert.id), alert);
      } catch (e: any) {
        if (e?.code !== 'permission-denied' && e?.code !== 'resource-exhausted') {
          console.warn('Firestore security alert note:', e);
        }
      }
    }

    return alert;
  }

  /**
   * Resolve / Update Alert Status
   */
  public async resolveAlert(
    alertId: string,
    status: 'investigated' | 'resolved',
    resolvedByEmail: string
  ): Promise<boolean> {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (!alert) return false;

    alert.status = status;
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedBy = resolvedByEmail;
    this.persist();

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await updateDoc(doc(db, 'securityAlerts', alertId), {
          status,
          resolvedAt: new Date().toISOString(),
          resolvedBy: resolvedByEmail,
        });
      } catch (e: any) {
        if (e?.code !== 'permission-denied' && e?.code !== 'resource-exhausted') {
          console.warn('Firestore update security alert note:', e);
        }
      }
    }

    return true;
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

export const securityAlertService = new SecurityAlertService();
