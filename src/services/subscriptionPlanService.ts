import { SubscriptionPlan } from '../types';
import { subscriptionPlansData } from '../data/mockData';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';

const STORAGE_KEY = 'hasiblearn_subscription_plans_v1';

class SubscriptionPlanService {
  private plans: SubscriptionPlan[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress = false;

  constructor() {
    this.loadPlans();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' && event.payload?.entity === 'subscription_plans')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  private loadPlans() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.plans = Array.isArray(parsed) ? parsed : [...subscriptionPlansData];
      } else {
        this.plans = [...subscriptionPlansData];
        this.savePlansToLocal();
      }
    } catch {
      this.plans = [...subscriptionPlansData];
    }
  }

  private savePlansToLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plans));
    } catch {
      // ignore
    }
    this.notify();
  }

  public async syncFromBackend(): Promise<SubscriptionPlan[]> {
    if (this.syncInProgress) return this.getAllPlans();
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/subscription-plans', { timeoutMs: 4000 });
      if (res.ok && res.data?.success && res.data.initialized && Array.isArray(res.data.plans)) {
        this.plans = res.data.plans;
        this.savePlansToLocal();
      }
    } catch {
      // keep cache
    } finally {
      this.syncInProgress = false;
    }
    return this.getAllPlans();
  }

  private async persistAllToBackend(previousSnapshot: SubscriptionPlan[]): Promise<void> {
    const res = await safeApiFetch('/api/admin/subscription-plans', {
      method: 'PUT',
      body: JSON.stringify({ plans: this.plans }),
    });
    if (!res.ok || !res.data?.success) {
      this.plans = previousSnapshot;
      this.savePlansToLocal();
      throw new Error(res.data?.error || 'সাবস্ক্রিপশন প্ল্যান সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }
    if (Array.isArray(res.data.plans)) {
      this.plans = res.data.plans;
      this.savePlansToLocal();
    }
  }

  public getAllPlans(): SubscriptionPlan[] {
    return [...this.plans].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getActivePlans(): SubscriptionPlan[] {
    return this.getAllPlans().filter((p) => p.isActive);
  }

  public getPlanById(id: string): SubscriptionPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public async createPlanAsync(planData: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<SubscriptionPlan> {
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    const newPlan: SubscriptionPlan = {
      ...planData,
      id: `plan_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.plans.push(newPlan);
    this.savePlansToLocal();
    await this.persistAllToBackend(snapshot);
    return newPlan;
  }

  public createPlan(planData: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): SubscriptionPlan {
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    const newPlan: SubscriptionPlan = {
      ...planData,
      id: `plan_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.plans.push(newPlan);
    this.savePlansToLocal();
    this.persistAllToBackend(snapshot).catch((err) => {
      console.error('[SubscriptionPlanService createPlan sync failed]', err);
    });
    return newPlan;
  }

  public async updatePlanAsync(id: string, updates: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const idx = this.plans.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('প্ল্যান খুঁজে পাওয়া যায়নি।');
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    this.plans[idx] = {
      ...this.plans[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.savePlansToLocal();
    await this.persistAllToBackend(snapshot);
    return this.plans.find((p) => p.id === id) || this.plans[idx];
  }

  public updatePlan(id: string, updates: Partial<SubscriptionPlan>): SubscriptionPlan {
    const idx = this.plans.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Plan not found');
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    this.plans[idx] = {
      ...this.plans[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.savePlansToLocal();
    this.persistAllToBackend(snapshot).catch((err) => {
      console.error('[SubscriptionPlanService updatePlan sync failed]', err);
    });
    return this.plans[idx];
  }

  public async deletePlanAsync(id: string): Promise<boolean> {
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    const initialLen = this.plans.length;
    this.plans = this.plans.filter((p) => p.id !== id);
    if (this.plans.length === initialLen) return false;
    this.savePlansToLocal();
    await this.persistAllToBackend(snapshot);
    return true;
  }

  public deletePlan(id: string): boolean {
    const snapshot: SubscriptionPlan[] = JSON.parse(JSON.stringify(this.plans));
    const initialLen = this.plans.length;
    this.plans = this.plans.filter((p) => p.id !== id);
    if (this.plans.length !== initialLen) {
      this.savePlansToLocal();
      this.persistAllToBackend(snapshot).catch((err) => {
        console.error('[SubscriptionPlanService deletePlan sync failed]', err);
      });
      return true;
    }
    return false;
  }

  public async togglePlanStatusAsync(id: string): Promise<boolean> {
    const plan = this.getPlanById(id);
    if (!plan) throw new Error('প্ল্যান খুঁজে পাওয়া যায়নি।');
    const updated = await this.updatePlanAsync(id, { isActive: !plan.isActive });
    return updated.isActive;
  }

  public togglePlanStatus(id: string): boolean {
    const plan = this.getPlanById(id);
    if (plan) {
      const next = !plan.isActive;
      this.updatePlan(id, { isActive: next });
      return next;
    }
    return false;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try { l(); } catch {}
    });
  }
}

export const subscriptionPlanService = new SubscriptionPlanService();
