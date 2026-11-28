/**
 * HasibLearn Commerce & Orders Engine
 * Handles Course Orders, Coupons, Manual MFS Verification & Gateway Callback Processing
 */

import {
  CourseOrder,
  CouponCode,
  PaymentProvider,
  PaymentGatewayStatus,
  UserProfile,
} from '../types';
import { courseService } from './courseService';

const ORDERS_STORAGE_KEY = 'hasiblearn_orders_v1';
const COUPONS_STORAGE_KEY = 'hasiblearn_coupons_v1';

// Initial coupons
const SEED_COUPONS: CouponCode[] = [
  {
    id: 'coup_eid2026',
    code: 'HASIB50',
    discountType: 'percentage',
    discountValue: 50,
    maxDiscountAmount: 1000,
    minOrderAmount: 400,
    expiryDate: '2026-12-31T23:59:59.000Z',
    usageCount: 14,
    usageLimit: 500,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'coup_student100',
    code: 'STUDENT100',
    discountType: 'fixed',
    discountValue: 100,
    minOrderAmount: 300,
    expiryDate: '2026-12-31T23:59:59.000Z',
    usageCount: 28,
    usageLimit: 1000,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

// Initial seeded orders
const SEED_ORDERS: CourseOrder[] = [
  {
    id: 'ord_seed_01',
    orderNumber: 'HL-ORD-2026-1001',
    userId: 'usr_hasib_01',
    studentRollNumber: 'HL-100002',
    customerName: 'আহমেদ সাদিক',
    customerEmail: 'sadek@example.com',
    customerPhone: '01711223344',
    courseId: 'crs_bcs_preli_01',
    courseTitleBn: 'বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ প্রস্তুতি কোর্স',
    originalAmount: 1500,
    discountAmount: 500,
    finalAmount: 1000,
    currency: 'BDT',
    couponCode: 'HASIB50',
    paymentProvider: 'bkash',
    paymentStatus: 'successful',
    transactionId: 'BK9A87B65C',
    createdAt: '2026-03-20T14:30:00.000Z',
    updatedAt: '2026-03-20T14:32:00.000Z',
  },
  {
    id: 'ord_seed_02',
    orderNumber: 'HL-ORD-2026-1002',
    userId: 'usr_hasib_02',
    studentRollNumber: 'HL-100003',
    customerName: 'ফারজানা আক্তার',
    customerEmail: 'farzana@example.com',
    customerPhone: '01899887766',
    courseId: 'crs_hsc_math_01',
    courseTitleBn: 'এইচএসসি উচ্চতর গণিত সম্পূর্ণ সিলেবাস',
    originalAmount: 800,
    discountAmount: 100,
    finalAmount: 700,
    currency: 'BDT',
    couponCode: 'STUDENT100',
    paymentProvider: 'manual_admin',
    paymentStatus: 'pending',
    transactionId: 'NGD_MANUAL_TXN_8819',
    manualSenderNumber: '01899887766',
    createdAt: '2026-04-02T11:15:00.000Z',
    updatedAt: '2026-04-02T11:15:00.000Z',
  },
];

class CommerceOrderService {
  private orders: CourseOrder[] = [];
  private coupons: CouponCode[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadData();
  }

  private loadData() {
    try {
      if (typeof localStorage !== 'undefined') {
        const storedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
        this.orders = storedOrders ? JSON.parse(storedOrders) : [...SEED_ORDERS];

        const storedCoupons = localStorage.getItem(COUPONS_STORAGE_KEY);
        this.coupons = storedCoupons ? JSON.parse(storedCoupons) : [...SEED_COUPONS];
      } else {
        this.orders = [...SEED_ORDERS];
        this.coupons = [...SEED_COUPONS];
      }
    } catch {
      this.orders = [...SEED_ORDERS];
      this.coupons = [...SEED_COUPONS];
    }
  }

  private saveData() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(this.orders));
        localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(this.coupons));
      }
    } catch {}
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error('[CommerceOrderService notify error]', err);
      }
    });
  }

  public getAllOrders(): CourseOrder[] {
    return [...this.orders];
  }

  public getStudentOrders(userId: string, rollNumber?: string): CourseOrder[] {
    return this.orders.filter(
      (o) =>
        (o.userId && o.userId === userId) ||
        (rollNumber && o.studentRollNumber === rollNumber)
    );
  }

  public getOrderById(orderId: string): CourseOrder | undefined {
    return this.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  }

  public getAllCoupons(): CouponCode[] {
    return [...this.coupons];
  }

  /**
   * Validate a coupon against an order amount and optional course
   */
  public validateCoupon(code: string, originalAmount: number, courseId?: string): {
    valid: boolean;
    discountAmount: number;
    finalAmount: number;
    error?: string;
    coupon?: CouponCode;
  } {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      return { valid: false, discountAmount: 0, finalAmount: originalAmount, error: 'কুপন কোড প্রদান করুন' };
    }

    const coup = this.coupons.find((c) => c.code.toUpperCase() === clean);
    if (!coup || !coup.isActive) {
      return { valid: false, discountAmount: 0, finalAmount: originalAmount, error: 'অবৈধ বা অকার্যকর কুপন কোড' };
    }

    if (new Date(coup.expiryDate) < new Date()) {
      return { valid: false, discountAmount: 0, finalAmount: originalAmount, error: 'কুপনটির মেয়াদ উত্তীর্ণ হয়েছে' };
    }

    if (coup.usageLimit && coup.usageCount >= coup.usageLimit) {
      return { valid: false, discountAmount: 0, finalAmount: originalAmount, error: 'কুপনটির সর্বোচ্চ ব্যবহারের সীমা শেষ' };
    }

    if (coup.minOrderAmount && originalAmount < coup.minOrderAmount) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: originalAmount,
        error: `এই কুপনটি ন্যূনতম ৳${coup.minOrderAmount} টাকার অর্ডারে প্রযোজ্য`,
      };
    }

    if (coup.courseId && courseId && coup.courseId !== courseId) {
      return { valid: false, discountAmount: 0, finalAmount: originalAmount, error: 'এই কুপনটি এই কোর্সের জন্য প্রযোজ্য নয়' };
    }

    let discount = 0;
    if (coup.discountType === 'percentage') {
      discount = Math.round((originalAmount * coup.discountValue) / 100);
      if (coup.maxDiscountAmount && discount > coup.maxDiscountAmount) {
        discount = coup.maxDiscountAmount;
      }
    } else {
      discount = coup.discountValue;
    }

    if (discount > originalAmount) {
      discount = originalAmount;
    }

    const final = Math.max(0, originalAmount - discount);
    return {
      valid: true,
      discountAmount: discount,
      finalAmount: final,
      coupon: coup,
    };
  }

  /**
   * Create a new course order
   */
  public createOrder(params: {
    user: UserProfile;
    courseId: string;
    courseTitleBn: string;
    originalAmount: number;
    couponCode?: string;
    paymentProvider: PaymentProvider;
    manualTxnId?: string;
    manualSenderNumber?: string;
  }): CourseOrder {
    const orderSeq = this.orders.length + 1001;
    const orderNum = `HL-ORD-${new Date().getFullYear()}-${orderSeq}`;

    let discountAmount = 0;
    let finalAmount = params.originalAmount;

    if (params.couponCode) {
      const coupRes = this.validateCoupon(params.couponCode, params.originalAmount, params.courseId);
      if (coupRes.valid) {
        discountAmount = coupRes.discountAmount;
        finalAmount = coupRes.finalAmount;
        if (coupRes.coupon) {
          coupRes.coupon.usageCount += 1;
        }
      }
    }

    // Determine initial status
    // If amount is 0 (100% coupon) or provider is gateway, can be set accordingly
    const isManual = params.paymentProvider === 'manual_admin' || params.paymentProvider === 'rocket' || params.paymentProvider === 'bkash' && params.manualTxnId;
    const initialStatus: PaymentGatewayStatus = finalAmount === 0 ? 'successful' : isManual ? 'pending' : 'successful';

    const newOrder: CourseOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      orderNumber: orderNum,
      userId: params.user.id || params.user.uid || 'usr_unknown',
      studentRollNumber: params.user.rollNumber || 'HL-UNASSIGNED',
      customerName: params.user.name,
      customerEmail: params.user.email,
      customerPhone: params.user.phone || params.user.phoneNumber || 'N/A',
      courseId: params.courseId,
      courseTitleBn: params.courseTitleBn,
      originalAmount: params.originalAmount,
      discountAmount,
      finalAmount,
      currency: 'BDT',
      couponCode: params.couponCode,
      paymentProvider: params.paymentProvider,
      paymentStatus: initialStatus,
      transactionId: params.manualTxnId || `TXN_${Date.now()}`,
      manualSenderNumber: params.manualSenderNumber,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.orders.unshift(newOrder);

    // If order is automatically successful (e.g. 0 amount or mock gateway verification), enroll user right away
    if (initialStatus === 'successful') {
      courseService.enrollCourse(params.courseId, params.user.id || params.user.uid || 'usr_unknown');
    }

    this.saveData();
    return newOrder;
  }

  /**
   * Admin approves a manual transaction or marks order as successful
   */
  public approveOrder(orderId: string, adminId: string, note?: string): boolean {
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;

    const order = this.orders[idx];
    this.orders[idx] = {
      ...order,
      paymentStatus: 'successful',
      adminApprovedBy: adminId,
      manualAdminNote: note || 'অ্যাডমিন কর্তৃক যাচাই ও অনুমোদন সম্পন্ন হয়েছে।',
      updatedAt: new Date().toISOString(),
    };

    // Enroll student in course
    courseService.enrollCourse(order.courseId, order.userId);

    this.saveData();
    return true;
  }

  /**
   * Admin rejects or cancels an order
   */
  public rejectOrder(orderId: string, adminId: string, reason?: string): boolean {
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;

    this.orders[idx] = {
      ...this.orders[idx],
      paymentStatus: 'failed',
      adminApprovedBy: adminId,
      manualAdminNote: reason || 'পেমেন্ট ট্রানজেকশন যাচাইয়ে অসংগতি পাওয়া গেছে।',
      updatedAt: new Date().toISOString(),
    };

    this.saveData();
    return true;
  }

  /**
   * Refund an order
   */
  public refundOrder(orderId: string, adminId: string, reason?: string): boolean {
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;

    this.orders[idx] = {
      ...this.orders[idx],
      paymentStatus: 'refunded',
      adminApprovedBy: adminId,
      manualAdminNote: reason || 'গ্রাহকের অনুরোধে রিফান্ড প্রদান করা হয়েছে।',
      updatedAt: new Date().toISOString(),
    };

    this.saveData();
    return true;
  }

  /**
   * Create or update coupon code
   */
  public saveCoupon(coupon: CouponCode): void {
    const idx = this.coupons.findIndex((c) => c.id === coupon.id || c.code.toUpperCase() === coupon.code.toUpperCase());
    if (idx >= 0) {
      this.coupons[idx] = coupon;
    } else {
      this.coupons.unshift(coupon);
    }
    this.saveData();
  }

  public deleteCoupon(couponId: string): void {
    this.coupons = this.coupons.filter((c) => c.id !== couponId);
    this.saveData();
  }
}

export const commerceOrderService = new CommerceOrderService();
