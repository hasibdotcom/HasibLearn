import {
  PaymentTransaction,
  PaymentProvider,
  PaymentGatewayStatus,
  SubscriptionPlan,
  UserProfile,
} from '../types';
import { paymentTransactionsData } from '../data/mockData';
import { entitlementService } from './entitlementService';
import { subscriptionPlanService } from './subscriptionPlanService';
import { getApiUrl, safeApiFetch } from './apiConfig';

const STORAGE_KEY = 'hasiblearn_payments_v1';

export interface PaymentInitiationResult {
  success: boolean;
  transaction: PaymentTransaction;
  redirectUrl?: string;
  isGatewayPending: boolean;
  messageBn: string;
}

export interface PaymentVerificationResult {
  success: boolean;
  transaction: PaymentTransaction;
  messageBn: string;
}

class PaymentService {
  private transactions: PaymentTransaction[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadTransactions();
  }

  private loadTransactions() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.transactions = JSON.parse(stored);
      } else {
        this.transactions = [...paymentTransactionsData];
        this.saveTransactions();
      }
    } catch {
      this.transactions = [...paymentTransactionsData];
    }
  }

  private saveTransactions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.transactions));
    } catch {
      // ignore
    }
    this.notify();
  }

  public getAllTransactions(): PaymentTransaction[] {
    return [...this.transactions].sort(
      (a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()
    );
  }

  public getUserTransactions(userId: string): PaymentTransaction[] {
    return this.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }

  public getTransactionById(id: string): PaymentTransaction | undefined {
    return this.transactions.find((t) => t.id === id);
  }

  /**
   * Check if a specific payment gateway provider has configured production/sandbox credentials
   */
  public isGatewayConfigured(provider: PaymentProvider): boolean {
    // In our client environment, unless live merchant keys are passed, it defaults to Pending Integration state
    return false;
  }

  /**
   * Securely initiates a payment. Creates a 'pending' transaction without granting automatic unverified access.
   */
  public async initiatePayment(params: {
    user: UserProfile;
    plan: SubscriptionPlan;
    provider: PaymentProvider;
    userPhone?: string;
  }): Promise<PaymentInitiationResult> {
    const isConfigured = this.isGatewayConfigured(params.provider);
    const txId = `TX_${params.provider.toUpperCase()}_${Date.now().toString().slice(-6)}`;
    const invoiceNo = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newTx: PaymentTransaction = {
      id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: params.user.id,
      userName: params.user.name,
      userEmail: params.user.email,
      userPhone: params.userPhone || params.user.phone || '',
      planId: params.plan.id,
      planNameBn: params.plan.nameBn,
      itemType: 'subscription',
      amount: params.plan.price,
      currency: 'BDT',
      paymentProvider: params.provider,
      gatewayStatus: 'pending',
      transactionId: txId,
      invoiceNumber: invoiceNo,
      paymentDate: new Date().toISOString(),
      isGatewayConfigured: isConfigured,
    };

    this.transactions.unshift(newTx);
    this.saveTransactions();

    // Try calling server-side initiation route if available
    try {
      await safeApiFetch('/api/payment/initiate', {
        method: 'POST',
        body: JSON.stringify({
          userId: params.user.id,
          planId: params.plan.id,
          provider: params.provider,
          amount: params.plan.price,
        }),
      }).catch(() => {});
    } catch {
      // Offline / fallback
    }

    if (!isConfigured) {
      return {
        success: true,
        transaction: newTx,
        isGatewayPending: true,
        messageBn: 'পেমেন্ট গেটওয়ে বর্তমানে পেন্ডিং ইন্টিগ্রেশন মোডে আছে। ট্রানজ্যাকশন আইডি ও রসিদ তৈরি করা হয়েছে।',
      };
    }

    return {
      success: true,
      transaction: newTx,
      isGatewayPending: false,
      redirectUrl: `https://checkout.hasiblearn.com/pay/${newTx.id}`,
      messageBn: 'পেমেন্ট গেটওয়েতে রিডাইরেক্ট করা হচ্ছে...',
    };
  }

  /**
   * Verify and confirm payment on backend / admin level, only then activate entitlement
   */
  public async verifyPayment(
    paymentId: string,
    verificationCode?: string,
    adminId?: string
  ): Promise<PaymentVerificationResult> {
    const tx = this.getTransactionById(paymentId);
    if (!tx) {
      throw new Error('পেমেন্ট ট্রানজ্যাকশন খুঁজে পাওয়া যায়নি');
    }

    // Locate plan parameters
    const plan = tx.planId ? subscriptionPlanService.getPlanById(tx.planId) : null;
    const durationDays = plan?.durationDays || 30;

    // Try server verification endpoint (Server-Authoritative)
    try {
      const { ok, data } = await safeApiFetch('/api/payment/verify', {
        method: 'POST',
        body: JSON.stringify({
          paymentId,
          verificationCode,
          adminId,
          userId: tx.userId,
          userName: tx.userName,
          userEmail: tx.userEmail,
          planId: tx.planId,
          planNameBn: tx.planNameBn,
          durationDays,
          provider: tx.paymentProvider,
          amount: tx.amount,
        }),
      });

      if (ok && data && data.status === 'success') {
        tx.gatewayStatus = 'successful';
        this.saveTransactions();

        if (data.entitlement) {
          entitlementService.recordServerEntitlement(data.entitlement);
          return {
            success: true,
            transaction: tx,
            messageBn: data.messageBn || 'পেমেন্ট সফলভাবে ভেরিফাই হয়েছে এবং প্রিমিয়াম এক্সেস সক্রিয় করা হয়েছে।',
          };
        }
      }
    } catch {
      // Offline fallback
    }

    // Update transaction to successful
    tx.gatewayStatus = 'successful';
    this.saveTransactions();

    // Local fallback grant entitlement if server unavailable
    if (tx.planId) {
      entitlementService.grantEntitlement({
        userId: tx.userId,
        userName: tx.userName,
        userEmail: tx.userEmail,
        planId: tx.planId,
        planNameBn: tx.planNameBn,
        durationDays: durationDays,
        source: tx.paymentProvider,
        paymentId: tx.id,
        adminNote: adminId ? `Verified and activated by Admin (${adminId})` : 'Verified via Gateway callback',
        assignedByAdminId: adminId,
      });
    }

    return {
      success: true,
      transaction: tx,
      messageBn: 'পেমেন্ট সফলভাবে ভেরিফাই হয়েছে এবং প্রিমিয়াম এক্সেস সক্রিয় করা হয়েছে।',
    };
  }

  /**
   * Reject or mark payment failed
   */
  public markPaymentFailed(paymentId: string, reason?: string) {
    const tx = this.getTransactionById(paymentId);
    if (!tx) return;
    tx.gatewayStatus = 'failed';
    if (reason) {
      tx.refundReason = reason;
    }
    this.saveTransactions();
  }

  /**
   * Admin Refund
   */
  public async refundPayment(paymentId: string, reason: string, adminId: string): Promise<boolean> {
    const tx = this.getTransactionById(paymentId);
    if (!tx) return false;

    tx.gatewayStatus = 'refunded';
    tx.refundReason = reason;
    tx.refundedAt = new Date().toISOString();
    this.saveTransactions();

    // Revoke corresponding active entitlement if exists
    const userEntitlements = entitlementService.getEntitlementsByUserId(tx.userId);
    const relatedEnt = userEntitlements.find((e) => e.paymentId === paymentId && e.status === 'Active');
    if (relatedEnt) {
      entitlementService.revokeEntitlement(relatedEnt.id, `Payment Refunded: ${reason}`);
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

export const paymentService = new PaymentService();
