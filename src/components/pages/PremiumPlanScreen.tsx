import React, { useState, useEffect } from 'react';
import {
  Crown,
  CheckCircle,
  Sparkles,
  Zap,
  BookOpen,
  Video,
  FileText,
  TrendingUp,
  Shield,
  Check,
  CreditCard,
  AlertCircle,
  Receipt,
  ArrowRight,
  RefreshCw,
  Phone,
  Lock,
  Calendar,
  X,
  ExternalLink,
} from 'lucide-react';
import { ScreenType, UserProfile, SubscriptionPlan, PaymentProvider, PaymentTransaction, Entitlement } from '../../types';
import { subscriptionPlanService } from '../../services/subscriptionPlanService';
import { paymentService, PaymentInitiationResult } from '../../services/paymentService';
import { entitlementService } from '../../services/entitlementService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface PremiumPlanScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
}

export const PremiumPlanScreen: React.FC<PremiumPlanScreenProps> = ({
  user,
  onNavigate,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'premium',
      pageTitleBn: 'প্রিমিয়াম প্ল্যান ও সাবস্ক্রিপশন',
      pageType: 'premium',
    },
    {
      pageTitleBn: 'প্রিমিয়াম প্ল্যান ও সাবস্ক্রিপশন',
      pageType: 'premium',
    }
  );
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>('bkash');
  const [phoneNumber, setPhoneNumber] = useState<string>(user?.phone || '');
  const [isProcessing, setIsProcessing] = useState(false);

  const [activeEntitlement, setActiveEntitlement] = useState<Entitlement | null>(null);
  const [initResult, setInitResult] = useState<PaymentInitiationResult | null>(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [isVerifyingSandbox, setIsVerifyingSandbox] = useState(false);
  const [verifySuccessMsg, setVerifySuccessMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    loadPlansAndEntitlement();
    const unsubPlans = subscriptionPlanService.subscribe(loadPlansAndEntitlement);
    const unsubEnt = entitlementService.subscribe(loadPlansAndEntitlement);
    return () => {
      unsubPlans();
      unsubEnt();
    };
  }, [user]);

  const loadPlansAndEntitlement = () => {
    const activePlans = subscriptionPlanService.getActivePlans();
    setPlans(activePlans);
    if (activePlans.length > 0 && !selectedPlanId) {
      const popular = activePlans.find((p) => p.isPopular) || activePlans[0];
      setSelectedPlanId(popular.id);
    }
    if (user) {
      const active = entitlementService.getUserActiveEntitlement(user.id);
      setActiveEntitlement(active);
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  const handleStartSubscription = async () => {
    if (!user) {
      onNavigate('login');
      return;
    }
    if (!selectedPlan) return;

    setIsProcessing(true);
    setActionError(null);
    try {
      const result = await paymentService.initiatePayment({
        user,
        plan: selectedPlan,
        provider: selectedProvider,
        userPhone: phoneNumber,
      });

      setInitResult(result);
      setShowCheckoutModal(true);
    } catch (err: any) {
      setActionError(err?.message || 'পেমেন্ট শুরু করতে সমস্যা হয়েছে।');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSandboxVerify = async (paymentId: string) => {
    setIsVerifyingSandbox(true);
    setActionError(null);
    try {
      const res = await paymentService.verifyPayment(paymentId, 'SANDBOX_VERIFY_CODE', user?.id);
      setVerifySuccessMsg(res.messageBn);
      setTimeout(() => {
        setVerifySuccessMsg(null);
        setShowCheckoutModal(false);
        onNavigate('home');
      }, 2000);
    } catch (err: any) {
      setActionError(err.message || 'ভেরিফিকেশন ব্যর্থ হয়েছে');
    } finally {
      setIsVerifyingSandbox(false);
    }
  };

  const paymentProviders: { id: PaymentProvider; nameBn: string; color: string; badge: string }[] = [
    { id: 'bkash', nameBn: 'বিকাশ (bKash)', color: 'border-pink-500 bg-pink-50/20 text-pink-700', badge: 'বিকাশ পেমেন্ট' },
    { id: 'nagad', nameBn: 'নগদ (Nagad)', color: 'border-orange-500 bg-orange-50/20 text-orange-700', badge: 'নগদ পেমেন্ট' },
    { id: 'rocket', nameBn: 'রকেট (Rocket)', color: 'border-purple-500 bg-purple-50/20 text-purple-700', badge: 'ডিবিবিএল' },
    { id: 'upay', nameBn: 'উপায় (Upay)', color: 'border-blue-500 bg-blue-50/20 text-blue-700', badge: 'উপায়' },
    { id: 'sslcommerz', nameBn: 'কার্ড ও ইন্টারনেট ব্যাংকিং (SSLCommerz)', color: 'border-emerald-500 bg-emerald-50/20 text-emerald-700', badge: 'কার্ড/ভিসা' },
  ];

  const comparisonRows = [
    { feature: 'দৈনিক AI স্টাডি অ্যাসিস্ট্যান্ট প্রশ্ন', free: '৫টি / দিন', pro: 'আনলিমিটেড (২৪/৭)' },
    { feature: 'AI Math Solver ও মাল্টিমোডাল ছবি সমাধান', free: 'সীমিত ডেমো', pro: 'আনলিমিটেড ও স্টেপ-বাই-স্টেপ' },
    { feature: 'বোর্ড ও ভর্তি পরীক্ষার প্রশ্নব্যাংক', free: 'মৌলিক সেট', pro: 'সম্পূর্ণ প্রশ্নব্যাংক ও ব্যাখ্যা' },
    { feature: 'বুয়েট ও ঢাবির শিক্ষকদের মাস্টারক্লাস', free: 'ফ্রি ক্লাসসমূহ', pro: 'সকল প্রিমিয়াম ক্লাস ও নোটস' },
    { feature: 'অধ্যায়ভিত্তিক ভেরিফায়েড হ্যান্ডনোট ও PDF', free: 'ভিউ মোড', pro: 'ফুল এক্সেস ও হাই-স্পিড ডাউনলোড' },
    { feature: 'রিয়েল-টাইম জাতীয় মডেল টেস্ট ও র‍্যাংকিং', free: 'সীমিত', pro: 'সকল লাইভ এক্সাম ও বিস্তারিত উইকনেস রিপোর্ট' },
    { feature: 'বিজ্ঞাপন ও বিরতিহীন অভিজ্ঞতা', free: 'না', pro: '১০০% বিজ্ঞাপনমুক্ত ও ফাস্ট' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4 max-w-3xl mx-auto space-y-5">
      {actionError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="text-rose-500 font-black cursor-pointer">
            ✕
          </button>
        </div>
      )}
      {/* Top Gold Banner */}
      <EditableElement elementKey="premium_gold_banner" titleBn="প্রিমিয়াম PRO মেম্বারশিপ ব্যানার" type="banner" disableDirectClick>
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 text-slate-950 p-6 rounded-3xl shadow-lg space-y-3 relative overflow-hidden">
        <div className="flex items-start justify-between gap-2 relative z-10">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2.5 bg-slate-950/15 rounded-2xl shrink-0">
              <Crown className="w-7 h-7 text-slate-950 fill-current" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-slate-950 text-amber-300 px-2.5 py-0.5 rounded-full">
                Hasib Learn PRO
              </span>
              <h1 className="text-xl sm:text-2xl font-black mt-1">আপনার পূর্ণ একাডেমিক প্রস্তুতি নিশ্চিত করুন</h1>
            </div>
          </div>
          <AdminQuickEditToggle tone="dark" compact />
        </div>
        <p className="text-xs font-semibold text-amber-950 leading-relaxed relative z-10 max-w-xl">
          বাংলাদেশের শিক্ষার্থীদের জন্য সেরা এআই-পাওয়ার্ড এডুকেশন মেম্বারশিপ। লাইভ ক্লাস, আনলিমিটেড AI সলভার এবং দেশসেরা প্রশ্নব্যাংক এক ঠিকানায়।
        </p>
      </div>
      </EditableElement>

      {/* Active Entitlement Status Notification if User is already PRO */}
      {activeEntitlement && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 shadow-xs">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-xs">
            <h3 className="font-black text-emerald-950">
              আপনার একাউন্টে বর্তমানে <strong>{activeEntitlement.planNameBn}</strong> সক্রিয় রয়েছে!
            </h3>
            <p className="text-emerald-800">
              মেয়াদ উত্তীর্ণের তারিখ:{' '}
              <strong>
                {new Date(activeEntitlement.endAt).toLocaleDateString('bn-BD', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </strong>{' '}
              ({entitlementService.getRemainingDays(activeEntitlement)} দিন বাকি)
            </p>
          </div>
        </div>
      )}

      {/* Pricing Cards (Configurable from SubscriptionPlanService) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-black text-slate-900">প্ল্যান নির্বাচন করুন:</h2>
          <span className="text-[11px] font-bold text-slate-500">সবচেয়ে জনপ্রিয় প্যাকেজগুলো</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {plans.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id;
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`bg-white rounded-3xl p-4 border-2 transition-all cursor-pointer space-y-3 relative ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-md bg-amber-50/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {plan.badgeBn && (
                  <div
                    className={`absolute -top-2.5 right-3 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-xs ${
                      plan.isPopular ? 'bg-rose-500' : 'bg-emerald-600'
                    }`}
                  >
                    {plan.badgeBn}
                  </div>
                )}

                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500">{plan.nameBn}</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900">৳{plan.price}</span>
                    <span className="text-[11px] text-slate-400 font-medium">/{plan.durationDays} দিন</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">{plan.taglineBn}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  {plan.featuresBn.slice(0, 3).map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                      <Check className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="truncate">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Gateway Selection */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-black text-slate-900">পেমেন্ট মেথড নির্বাচন করুন:</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            নিরাপদ লেনদেনের জন্য যেকোনো মোবাইল ব্যাংকিং অথবা কার্ড বেছে নিন
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {paymentProviders.map((prov) => {
            const isSelected = selectedProvider === prov.id;
            return (
              <button
                type="button"
                key={prov.id}
                onClick={() => setSelectedProvider(prov.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all flex flex-col justify-between h-20 ${
                  isSelected
                    ? prov.color + ' ring-2 ring-blue-500/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[10px] font-black uppercase tracking-wider">{prov.badge}</span>
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs font-bold leading-tight">{prov.nameBn}</span>
              </button>
            );
          })}
        </div>

        {/* Optional phone number input for bKash / Nagad prompt */}
        <div className="pt-1">
          <label className="text-xs font-bold text-slate-700 block mb-1">
            বিকাশ / নগদ নম্বর (ঐচ্ছিক):
          </label>
          <input
            type="text"
            placeholder="01XXXXXXXXX"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="w-full p-2.5 text-xs font-medium rounded-xl border border-slate-200 outline-none focus:border-amber-500 bg-slate-50 font-mono placeholder:text-slate-400/35 placeholder:font-normal"
          />
        </div>
      </div>

      {/* Free vs Pro Comparison Matrix */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
        <h2 className="text-sm font-black text-slate-900">ফ্রি বনাম প্রো ফিচার তুলনা:</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2 font-bold">ফিচার</th>
                <th className="pb-2 font-bold text-center w-24">ফ্রি প্ল্যান</th>
                <th className="pb-2 font-bold text-center w-28 text-amber-600">Hasib Learn PRO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisonRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="py-2.5 font-medium text-slate-700">{row.feature}</td>
                  <td className="py-2.5 text-center text-slate-500">{row.free}</td>
                  <td className="py-2.5 text-center font-bold text-amber-700 bg-amber-50/30 rounded-lg">
                    {row.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CTA Button */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleStartSubscription}
          disabled={isProcessing || !selectedPlan}
          className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-2xl text-sm shadow-md flex items-center justify-center gap-2 active:scale-98 transition-transform disabled:opacity-50"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>পেমেন্ট প্রক্রিয়া শুরু হচ্ছে...</span>
            </>
          ) : (
            <>
              <Crown className="w-4 h-4 fill-current" />
              <span>
                {selectedPlan?.nameBn} সাবস্ক্রিপশন শুরু করুন (৳{selectedPlan?.price})
              </span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-slate-400">
          🔒 নিরাপদ এনক্রিপ্টেড পেমেন্ট • ইনস্ট্যান্ট সাবস্ক্রিপশন অ্যাক্টিভেশন
        </p>
      </div>

      {/* Checkout Modal / Gateway Pending Integration Dialog */}
      <AdaptiveModalPortal
        isOpen={showCheckoutModal && Boolean(initResult)}
        onClose={() => setShowCheckoutModal(false)}
        baseZIndex={80}
        bottomSheetOnMobile
      >
        {initResult && (
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-full overflow-y-auto overscroll-contain p-6 shadow-2xl border border-slate-200 space-y-4 animate-fade-in relative">
            <button
              onClick={() => setShowCheckoutModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900">
                পেমেন্ট ইনভয়েস ও সাবস্ক্রিপশন রিকোয়েস্ট
              </h3>
              <p className="text-xs text-slate-500">
                ইনভয়েস নম্বর: <strong className="font-mono text-slate-800">{initResult.transaction.invoiceNumber}</strong>
              </p>
            </div>

            {/* Pending Gateway Integration Notice */}
            {initResult.isGatewayPending && (
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-black text-blue-950">
                  <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Payment Gateway Pending Integration</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  {initResult.messageBn} পেমেন্ট গেটওয়ে মার্চেন্ট ক্রেডেনশিয়াল লাইভ প্রোডাকশনে সংযুক্ত করা হবে।
                </p>
              </div>
            )}

            {/* Invoice Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">প্ল্যান:</span>
                <span className="font-bold text-slate-900">{initResult.transaction.planNameBn}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">পেমেন্ট মেথড:</span>
                <span className="font-bold text-slate-900 uppercase">{initResult.transaction.paymentProvider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ট্রানজ্যাকশন আইডি:</span>
                <span className="font-mono font-bold text-slate-900">{initResult.transaction.transactionId}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-black text-slate-800">মোট প্রদেয়:</span>
                <span className="font-black text-amber-600">৳{initResult.transaction.amount}</span>
              </div>
            </div>

            {verifySuccessMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{verifySuccessMsg}</span>
              </div>
            )}

            {/* Sandbox verification action button for evaluation/testing */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleSandboxVerify(initResult.transaction.id)}
                disabled={isVerifyingSandbox}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {isVerifyingSandbox ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                <span>স্যান্ডবক্স ভেরিফিকেশন ও প্রিমিয়াম সক্রিয়করণ</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCheckoutModal(false);
                  onNavigate('profile');
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
              >
                আমার সাবস্ক্রিপশন ইতিহাসে যান
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
