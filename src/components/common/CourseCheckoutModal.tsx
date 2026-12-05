import React, { useState } from 'react';
import {
  CreditCard,
  CheckCircle,
  Tag,
  ShieldCheck,
  X,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Wallet,
  Smartphone,
  Copy,
  Check,
} from 'lucide-react';
import { Course, UserProfile, PaymentProvider } from '../../types';
import { commerceOrderService } from '../../services/commerceOrderService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { clearDraftsByPrefix } from '../../utils/draftStorage';

interface CourseCheckoutModalProps {
  course: Course;
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CourseCheckoutModal: React.FC<CourseCheckoutModalProps> = ({
  course,
  user,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const originalPrice = course.priceAmount || (course.isPremium ? 499 : 0);
  const checkoutPrefix = `checkout_${course.id}_`;
  const [couponInput, setCouponInput] = usePersistentDraft<string>(`${checkoutPrefix}coupon`, '');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [finalPrice, setFinalPrice] = useState<number>(originalPrice);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  const [selectedProvider, setSelectedProvider] = usePersistentDraft<PaymentProvider>(
    `${checkoutPrefix}provider`,
    'bkash'
  );
  const [manualTxnId, setManualTxnId] = usePersistentDraft<string>(`${checkoutPrefix}txn`, '');
  const [manualSenderNumber, setManualSenderNumber] = usePersistentDraft<string>(
    `${checkoutPrefix}sender`,
    ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCompleteMessage, setOrderCompleteMessage] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);

    const res = commerceOrderService.validateCoupon(couponInput, originalPrice, course.id);
    if (res.valid) {
      setAppliedCoupon(couponInput.trim().toUpperCase());
      setDiscountAmount(res.discountAmount);
      setFinalPrice(res.finalAmount);
      setCouponSuccess(`কুপন প্রয়োগ সফল! ৳${res.discountAmount} ছাড় পেয়েছেন।`);
    } else {
      setCouponError(res.error || 'কুপন প্রযোজ্য নয়');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setIsSubmitting(true);

    try {
      const order = commerceOrderService.createOrder({
        user,
        courseId: course.id,
        courseTitleBn: course.titleBn,
        originalAmount: originalPrice,
        couponCode: appliedCoupon || undefined,
        paymentProvider: selectedProvider,
        manualTxnId: manualTxnId.trim() || undefined,
        manualSenderNumber: manualSenderNumber.trim() || undefined,
      });

      clearDraftsByPrefix(checkoutPrefix);
      if (order.paymentStatus === 'successful') {
        setOrderCompleteMessage(
          `অভিনন্দন! আপনার অর্ডার সফল হয়েছে (অর্ডার নম্বর: ${order.orderNumber})। কোর্সে আপনার এনরোলমেন্ট সম্পূর্ণ হয়েছে।`
        );
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      } else {
        setOrderCompleteMessage(
          `আপনার পেমেন্ট ট্রানজেকশন সাবমিট হয়েছে (অর্ডার: ${order.orderNumber})। অ্যাডমিন ভেরিফিকেশন সম্পন্ন হলে আপনার কোর্সে অ্যাক্সেস চালু হয়ে যাবে।`
        );
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2200);
      }
    } catch (err: any) {
      setCheckoutError('অর্ডার তৈরিতে সমস্যা হয়েছে: ' + (err?.message || 'আবার চেষ্টা করুন'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={80} bottomSheetOnMobile>
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-full shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-7 sm:py-5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 font-bangla">কোর্স চেকআউট ও পেমেন্ট</h3>
              <p className="text-[11px] text-slate-400">নিরাপদ পেমেন্ট ও তাত্ক্ষণিক অ্যাক্সেস</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
        {/* Success State */}
        {orderCompleteMessage ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-black text-slate-900">অর্ডার প্রক্রিয়াজাতকরণ</h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              {orderCompleteMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="space-y-4 text-xs">
            {/* Course Summary Card */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-black text-slate-900 text-xs sm:text-sm line-clamp-1">
                    {course.titleBn}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    শিক্ষক: {course.teacherNameBn}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm sm:text-base font-black text-blue-600 font-mono">
                    ৳{originalPrice}
                  </span>
                </div>
              </div>

              {/* Student Roll Badge */}
              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">নিবন্ধিত শিক্ষার্থী ও রোল:</span>
                <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {user.name} ({user.rollNumber || 'HL-UNASSIGNED'})
                </span>
              </div>
            </div>

            {/* Coupon Code Input */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700 text-xs">ডিসকাউন্ট কুপন কোড</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="যেমন: HASIB50"
                    disabled={Boolean(appliedCoupon)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 uppercase font-mono text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setDiscountAmount(0);
                      setFinalPrice(originalPrice);
                      setCouponSuccess(null);
                    }}
                    className="px-3 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl font-bold text-xs cursor-pointer"
                  >
                    মুছে ফেলুন
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer"
                  >
                    প্রয়োগ
                  </button>
                )}
              </div>
              {couponError && <p className="text-[11px] text-rose-600 font-bold">{couponError}</p>}
              {couponSuccess && <p className="text-[11px] text-emerald-600 font-bold">{couponSuccess}</p>}
            </div>

            {/* Price Breakdown */}
            <div className="p-3 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>মূল কোর্স ফি:</span>
                <span className="font-mono">৳{originalPrice}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>কুপন ছাড় ({appliedCoupon}):</span>
                  <span className="font-mono">- ৳{discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-900 font-black pt-1 border-t border-blue-200/60 text-sm">
                <span>সর্বমোট পরিশোধযোগ্য:</span>
                <span className="text-blue-700 font-mono">৳{finalPrice} BDT</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            {finalPrice > 0 && (
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 text-xs">
                  পেমেন্ট পদ্ধতি নির্বাচন করুন
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider('bkash')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === 'bkash'
                        ? 'border-pink-500 bg-pink-50/60 text-pink-900 ring-2 ring-pink-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-pink-600 text-white font-black text-[10px] flex items-center justify-center">
                      বিকাশ
                    </div>
                    <div>
                      <p className="font-bold text-xs">bKash</p>
                      <p className="text-[10px] text-slate-400">অটো ও সেন্ড মানি</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProvider('nagad')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === 'nagad'
                        ? 'border-orange-500 bg-orange-50/60 text-orange-900 ring-2 ring-orange-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-orange-600 text-white font-black text-[10px] flex items-center justify-center">
                      নগদ
                    </div>
                    <div>
                      <p className="font-bold text-xs">Nagad</p>
                      <p className="text-[10px] text-slate-400">তাত্ক্ষণিক পেমেন্ট</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProvider('rocket')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === 'rocket'
                        ? 'border-purple-500 bg-purple-50/60 text-purple-900 ring-2 ring-purple-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-600 text-white font-black text-[10px] flex items-center justify-center">
                      রকেট
                    </div>
                    <div>
                      <p className="font-bold text-xs">Rocket</p>
                      <p className="text-[10px] text-slate-400">ডিবিবিএল এমএফএস</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProvider('manual_admin')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === 'manual_admin'
                        ? 'border-blue-500 bg-blue-50/60 text-blue-900 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-[10px] flex items-center justify-center">
                      ম্যানুয়াল
                    </div>
                    <div>
                      <p className="font-bold text-xs">ম্যানুয়াল ট্রানজেকশন</p>
                      <p className="text-[10px] text-slate-400">Txn ID দিন</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Manual MFS Transaction ID Input */}
            {selectedProvider === 'manual_admin' && finalPrice > 0 && (
              <div className="p-3.5 bg-amber-50/80 rounded-2xl border border-amber-200 space-y-2.5 animate-in fade-in">
                <p className="text-[11px] text-amber-900 font-bold">
                  📌 আমাদের অফিসিয়াল বিকাশ/নগদ মার্চেন্ট নম্বরে <strong>৳{finalPrice}</strong> সেন্ড মানি করে নিচের বক্সে ট্রানজেকশন আইডি প্রদান করুন:
                </p>
                <div className="flex items-center justify-between bg-white p-2 rounded-xl border border-amber-200 text-xs font-mono">
                  <span>মার্চেন্ট নম্বর: <strong>01700-000000</strong></span>
                  <span className="text-amber-700 text-[10px] font-bold">ব্যক্তিগত নয়</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={manualSenderNumber}
                    onChange={(e) => setManualSenderNumber(e.target.value)}
                    placeholder="প্রেরক নম্বর (Sender No)"
                    className="px-3 py-2 bg-white rounded-xl border border-amber-200 text-xs font-mono focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={manualTxnId}
                    onChange={(e) => setManualTxnId(e.target.value)}
                    placeholder="TrxID (যেমন: BK9X82...)"
                    className="px-3 py-2 bg-white rounded-xl border border-amber-200 text-xs font-mono focus:outline-none uppercase"
                  />
                </div>
              </div>
            )}

            {checkoutError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Action Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl font-black text-sm shadow-md shadow-emerald-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {finalPrice === 0
                    ? 'ফ্রি এনরোলমেন্ট সম্পূর্ণ করুন'
                    : `৳${finalPrice} পরিশোধ ও এনরোল নিশ্চিত করুন`}
                </span>
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
