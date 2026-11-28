import { SubscriptionPlan } from '../types';
import { subscriptionPlansData } from '../data/mockData';

const STORAGE_KEY = 'hasiblearn_subscription_plans_v1';

class SubscriptionPlanService {
  private plans: SubscriptionPlan[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadPlans();
  }

  private loadPlans() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.plans = JSON.parse(stored);
      } else {
        this.plans = [...subscriptionPlansData];
        this.savePlans();
      }
    } catch {
      this.plans = [...subscriptionPlansData];
    }
  }

  private savePlans() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plans));
    } catch {
      // ignore
    }
    this.notify();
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

  public createPlan(planData: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): SubscriptionPlan {
    const newPlan: SubscriptionPlan = {
      ...planData,
      id: `plan_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.plans.push(newPlan);
    this.savePlans();
    return newPlan;
  }

  public updatePlan(id: string, updates: Partial<SubscriptionPlan>): SubscriptionPlan {
    const idx = this.plans.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Plan not found');
    this.plans[idx] = {
      ...this.plans[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.savePlans();
    return this.plans[idx];
  }

  public deletePlan(id: string): boolean {
    const initialLen = this.plans.length;
    this.plans = this.plans.filter((p) => p.id !== id);
    if (this.plans.length !== initialLen) {
      this.savePlans();
      return true;
    }
    return false;
  }

  public togglePlanStatus(id: string): boolean {
    const plan = this.getPlanById(id);
    if (plan) {
      plan.isActive = !plan.isActive;
      plan.updatedAt = new Date().toISOString();
      this.savePlans();
      return plan.isActive;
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
    this.listeners.forEach((l) => l());
  }
}

export const subscriptionPlanService = new SubscriptionPlanService();
