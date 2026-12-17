import React, { useState, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Search,
  ArrowLeft,
  Download,
  Share2,
  Printer,
  ShieldCheck,
  Calendar,
  User,
  Hash,
  BookOpen,
} from 'lucide-react';
import { Certificate, ScreenType, UserProfile } from '../../types';
import { certificateService } from '../../services/certificateService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface CertificateVerifyScreenProps {
  initialCode?: string;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
  user: UserProfile | null;
}

export const CertificateVerifyScreen: React.FC<CertificateVerifyScreenProps> = ({
  initialCode = '',
  onNavigate,
  onBack,
  user,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'certificate_verify',
      pageTitleBn: 'সনদপত্র যাচাইকরণ',
      pageType: 'certificate_verify',
    },
    {
      pageTitleBn: 'সনদপত্র যাচাইকরণ',
      pageType: 'certificate_verify',
    }
  );
  const [query, setQuery] = usePersistentDraft<string>('cert_verify_query', initialCode);
  const [verifiedCert, setVerifiedCert] = useState<Certificate | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialCode) {
      setQuery(initialCode);
      handleVerify(initialCode);
    }
  }, [initialCode]);

  const handleVerify = (inputQuery?: string) => {
    const q = (inputQuery !== undefined ? inputQuery : query).trim();
    if (!q) {
      setErrorMsg('সার্টিফিকেট নম্বর বা কোড প্রদান করুন');
      setVerifiedCert(null);
      return;
    }

    setHasSearched(true);
    const result = certificateService.verifyCertificate(q);
    if (result.isValid && result.certificate) {
      setVerifiedCert(result.certificate);
      setErrorMsg(null);
    } else {
      setVerifiedCert(result.certificate || null);
      setErrorMsg(result.error || 'সার্টিফিকেট খুঁজে পাওয়া যায়নি');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-20">
      {/* Top Header */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.875rem)] pb-3.5 flex items-center justify-between shadow-xs">
        <button
          onClick={() => (onBack ? onBack() : onNavigate('home'))}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ফিরে যান</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[11px] font-black">
            <Award className="w-3.5 h-3.5" />
            <span>অফিসিয়াল সার্টিফিকেট ভেরিফিকেশন</span>
          </div>
          <AdminQuickEditToggle tone="light" compact />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Title Box */}
        <EditableElement elementKey="cert_title_box" titleBn="সার্টিফিকেট যাঁচাইকরণ পোর্টাল শিরোনাম">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-gradient-to-tr from-amber-500 to-yellow-400 text-white rounded-2xl shadow-lg shadow-amber-500/20">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-bangla">
            Hasib Learn সনদপত্র যাঁচাইকরণ পোর্টাল
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            শিক্ষার্থীর সার্টিফিকেট নম্বর বা ভেরিফিকেশন কোড দিয়ে আসল সনদপত্র যাচাই করুন।
          </p>
        </div>
        </EditableElement>

        {/* Verification Input Box */}
        <EditableElement
          elementKey="cert_verify_input_box"
          titleBn="সার্টিফিকেট যাচাইকরণ ফর্ম"
          type="card"
          disableDirectClick
        >
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="উদাহরণ: HLC-2026-10001 অথবা ভেরিফিকেশন কোড"
                className="w-full pl-10 pr-4 py-3 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none transition-all font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-2xl text-xs sm:text-sm font-black shadow-md shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
            >
              যাচাই করুন
            </button>
          </form>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 animate-in fade-in">
              <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="text-xs font-black">সার্টিফিকেট যাচাই ব্যর্থ হয়েছে</p>
                <p className="text-xs mt-0.5 opacity-90">{errorMsg}</p>
              </div>
            </div>
          )}
        </div>
        </EditableElement>

        {/* Verified Certificate Display (Printable) */}
        {verifiedCert && verifiedCert.status === 'valid' && (
          <div className="bg-white rounded-3xl border-4 border-amber-400/80 p-6 sm:p-10 shadow-2xl relative overflow-hidden space-y-6 print:m-0 print:border-none print:shadow-none">
            {/* Watermark Pattern */}
            <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
              <Award className="w-96 h-96 text-slate-900" />
            </div>

            {/* Top Certificate Header */}
            <div className="flex items-start justify-between border-b-2 border-amber-200 pb-6 relative z-10">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                  Government Registered e-Learning Platform
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  Hasib <span className="text-blue-600">Learn</span>
                </h2>
                <p className="text-xs text-slate-500 font-bold">
                  ডিজিটাল শিক্ষা ও পরীক্ষা একাডেমি
                </p>
              </div>

              <div className="text-right space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-black border border-emerald-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>অফিসিয়ালি ভেরিফাইড</span>
                </div>
                <p className="text-[11px] font-mono text-slate-400">
                  আইডি: {verifiedCert.certificateNumber}
                </p>
              </div>
            </div>

            {/* Certificate Body */}
            <div className="text-center py-6 space-y-4 relative z-10">
              <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-50 px-4 py-1.5 rounded-full border border-amber-200">
                সাফল্য ও মেধার সনদপত্র
              </span>

              <p className="text-xs sm:text-sm text-slate-600 pt-2">
                এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,
              </p>

              <h3 className="text-2xl sm:text-4xl font-black text-slate-900 font-bangla tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-indigo-800 to-blue-900 py-1">
                {verifiedCert.studentName}
              </h3>

              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-700">
                <span className="px-3 py-1 bg-slate-100 rounded-lg font-mono">
                  স্থায়ী রোল নম্বর: {verifiedCert.studentRollNumber}
                </span>
                {verifiedCert.grade && (
                  <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-lg">
                    গ্রেড: {verifiedCert.grade} ({verifiedCert.scorePercentage}%)
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed pt-2">
                সফলতার সাথে{' '}
                <strong className="text-slate-900 font-black">
                  "{verifiedCert.titleBn}"
                </strong>{' '}
                সম্পন্ন করে কৃতিত্বের স্বাক্ষর রেখেছেন।
              </p>
            </div>

            {/* Bottom Certificate Meta & Signatures */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10 items-end">
              <div className="space-y-1 text-xs text-slate-500">
                <p className="flex items-center gap-1.5 font-bold text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>ইস্যুর তারিখ: {new Date(verifiedCert.issueDate).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  ভেরিফিকেশন কোড: {verifiedCert.verificationCode}
                </p>
                <p className="text-[11px] text-slate-400">
                  কর্তৃপক্ষ: {verifiedCert.issuerNameBn}
                </p>
              </div>

              <div className="text-right space-y-2">
                <div className="inline-block border-b-2 border-slate-400 pb-1 px-8">
                  <span className="font-serif italic font-bold text-slate-800 text-sm">
                    Hasibul Hasan
                  </span>
                </div>
                <p className="text-[11px] font-black text-slate-700">
                  প্রধান উপদেষ্টা ও কোর্স পরিচালক
                </p>
                <p className="text-[10px] text-slate-400">Hasib Learn একাডেমিক কাউন্সিল</p>
              </div>
            </div>

            {/* Action Buttons (Hidden on Print) */}
            <div className="pt-4 flex items-center justify-center gap-3 print:hidden border-t border-slate-100">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black shadow-sm transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>প্রিন্ট / PDF সংরক্ষণ</span>
              </button>
            </div>
          </div>
        )}

        {/* Revoked Status Box */}
        {verifiedCert && verifiedCert.status === 'revoked' && (
          <div className="bg-rose-50 rounded-3xl p-6 sm:p-8 border-2 border-rose-300 text-center space-y-3">
            <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
            <h3 className="text-lg font-black text-rose-900">সনদপত্রটি বাতিল (REVOKED) করা হয়েছে</h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">
              সার্টিফিকেট নম্বর: <strong className="font-mono">{verifiedCert.certificateNumber}</strong>
            </p>
            {verifiedCert.revokedReason && (
              <p className="text-xs text-rose-800 bg-rose-100/60 p-3 rounded-xl max-w-md mx-auto font-bold">
                বাতিলের কারণ: {verifiedCert.revokedReason}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
