import { Entitlement, EntitlementSource, EntitlementStatus, UserProfile } from '../types';
import { entitlementsData } from '../data/mockData';
import { subscriptionPlanService } from './subscriptionPlanService';

const STORAGE_KEY = 'hasiblearn_entitlements_v1';

class EntitlementService {
  private entitlements: Entitlement[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadEntitlements();
  }

  private loadEntitlements() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.entitlements = JSON.parse(stored);
      } else {
        this.entitlements = [...entitlementsData];
        this.saveEntitlements();
      }
    } catch {
      this.entitlements = [...entitlementsData];
    }
  }

  private saveEntitlements() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entitlements));
    } catch {
      // ignore
    }
    this.notify();
  }

  public getAllEntitlements(): Entitlement[] {
    this.checkAndUpdateExpired();
    return [...this.entitlements].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getEntitlementsByUserId(userId: string): Entitlement[] {
    this.checkAndUpdateExpired();
    return this.entitlements.filter((e) => e.userId === userId);
  }

  public getUserActiveEntitlement(userId: string): Entitlement | null {
    this.checkAndUpdateExpired();
    const now = new Date().getTime();
    const active = this.entitlements.find((e) => {
      if (e.userId !== userId) return false;
      if (e.status !== 'Active') return false;
      const start = new Date(e.startAt).getTime();
      const end = new Date(e.endAt).getTime();
      return now >= start && now <= end;
    });
    return active || null;
  }

  public isUserPremium(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    // Admins and Teachers have automatic platform clearance
    if (user.role === 'admin' || user.role === 'teacher') {
      return true;
    }
    // Check server-authoritative profile flags
    if (user.isPremium) {
      if (!user.entitlementExpiry) return true;
      if (new Date(user.entitlementExpiry).getTime() > Date.now()) return true;
    }
    const activeEntitlement = this.getUserActiveEntitlement(user.id);
    return activeEntitlement !== null;
  }

  public recordServerEntitlement(serverEntitlement: Entitlement): Entitlement {
    this.entitlements.forEach((e) => {
      if (e.userId === serverEntitlement.userId && e.status === 'Active' && e.id !== serverEntitlement.id) {
        e.status = 'Cancelled';
        e.updatedAt = new Date().toISOString();
      }
    });

    const existingIdx = this.entitlements.findIndex((e) => e.id === serverEntitlement.id);
    if (existingIdx !== -1) {
      this.entitlements[existingIdx] = serverEntitlement;
    } else {
      this.entitlements.unshift(serverEntitlement);
    }
    this.saveEntitlements();
    return serverEntitlement;
  }

  public getRemainingDays(entitlement: Entitlement): number {
    const now = new Date().getTime();
    const end = new Date(entitlement.endAt).getTime();
    const diff = end - now;
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  public grantEntitlement(params: {
    userId: string;
    userName?: string;
    userEmail?: string;
    planId: string;
    planNameBn?: string;
    durationDays: number;
    source: EntitlementSource;
    adminNote?: string;
    assignedByAdminId?: string;
    paymentId?: string;
  }): Entitlement {
    const plan = subscriptionPlanService.getPlanById(params.planId);
    const planName = params.planNameBn || plan?.nameBn || 'প্রো মেম্বারশিপ প্ল্যান';
    const start = new Date();
    const end = new Date(start.getTime() + params.durationDays * 24 * 60 * 60 * 1000);

    // Cancel existing active entitlements for clean single active entitlement state
    this.entitlements.forEach((e) => {
      if (e.userId === params.userId && e.status === 'Active') {
        e.status = 'Cancelled';
        e.updatedAt = new Date().toISOString();
      }
    });

    const newEntitlement: Entitlement = {
      id: `ent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: params.userId,
      userName: params.userName,
      userEmail: params.userEmail,
      planId: params.planId,
      planNameBn: planName,
      source: params.source,
      status: 'Active',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      createdAt: start.toISOString(),
      updatedAt: start.toISOString(),
      paymentId: params.paymentId,
      adminNote: params.adminNote,
      assignedByAdminId: params.assignedByAdminId,
    };

    this.entitlements.unshift(newEntitlement);
    this.saveEntitlements();
    return newEntitlement;
  }

  public revokeEntitlement(entitlementId: string, reason?: string): boolean {
    const item = this.entitlements.find((e) => e.id === entitlementId);
    if (!item) return false;
    item.status = 'Cancelled';
    item.updatedAt = new Date().toISOString();
    if (reason) {
      item.adminNote = (item.adminNote ? item.adminNote + ' | ' : '') + `Revoked: ${reason}`;
    }
    this.saveEntitlements();
    return true;
  }

  public updateEntitlementStatus(entitlementId: string, status: EntitlementStatus): boolean {
    const item = this.entitlements.find((e) => e.id === entitlementId);
    if (!item) return false;
    item.status = status;
    item.updatedAt = new Date().toISOString();
    this.saveEntitlements();
    return true;
  }

  private checkAndUpdateExpired() {
    const now = new Date().getTime();
    let hasChanges = false;
    this.entitlements.forEach((e) => {
      if (e.status === 'Active') {
        const end = new Date(e.endAt).getTime();
        if (now > end) {
          e.status = 'Expired';
          e.updatedAt = new Date().toISOString();
          hasChanges = true;
        }
      }
    });
    if (hasChanges) {
      this.saveEntitlements();
    }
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

export const entitlementService = new EntitlementService();
