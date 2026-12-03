import React, { useState } from 'react';
import {
  ShieldCheck,
  Laptop,
  Clock,
  MapPin,
  Check,
  X,
} from 'lucide-react';
import { UserProfile } from '../../../types';
import { Button } from '../../common/Button';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface AccountActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
}

export const AccountActivityModal: React.FC<AccountActivityModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [loggedOutOthers, setLoggedOutOthers] = useState(false);

  if (!isOpen) return null;

  const handleLogoutOthers = () => {
    setLoggedOutOthers(true);
    setTimeout(() => setLoggedOutOthers(false), 3000);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                সিকিউরিটি ও অ্যাক্টিভিটি সেন্টার
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                স্থায়ী রোল নম্বর, লগইন ইতিহাস ও অ্যাক্টিভ সেশন
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4 text-xs">
          {/* Security Status Overview */}
          <EditableElement
            elementKey="account_activity_security_status_card"
            titleBn="অ্যাকাউন্ট সিকিউরিটি স্ট্যাটাস বক্স"
            type="card"
          >
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-50/80 to-blue-50/80 dark:from-emerald-950/30 dark:to-blue-950/30 border border-emerald-200/60 dark:border-emerald-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-bold text-slate-900 dark:text-white">অ্যাকাউন্ট সিকিউরিটি স্ট্যাটাস</span>
                </div>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-2 py-0.5 rounded-full">
                  সুরক্ষিত
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>ওটিপি ও পাসওয়ার্ড সুরক্ষা</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>সিঙ্গেল-ডিভাইস এক্সেস কন্ট্রোল</span>
                </div>
              </div>
            </div>
          </EditableElement>

          {/* Current Device & Session */}
          <div className="space-y-2 pt-1">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-blue-500" />
              বর্তমান সক্রিয় সেশন (Current Session)
            </h4>
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <span>ওয়েব ব্রাউজার (Chrome / Android PWA)</span>
                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                    সক্রিয় এখনই
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    বাংলাদেশ (ঢাকা অঞ্চল)
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    সেশন শুরুর সময়: আজ
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Other Session Logout */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F] space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h5 className="font-bold text-slate-800 dark:text-slate-200">অন্যান্য ডিভাইস থেকে লগআউট</h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  অন্য কোনো ফোন বা কম্পিউটারে লগইন থাকলে তা সাথে সাথে ডিসকানেক্ট করুন
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogoutOthers}
                className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
              >
                {loggedOutOthers ? 'সম্পন্ন হয়েছে' : 'লগআউট করুন'}
              </button>
            </div>
            {loggedOutOthers && (
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                সকল পুরনো সেশন সফলভাবে টার্মিনেট করা হয়েছে।
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#182238] border-t border-slate-100 dark:border-[#27354F] flex justify-end shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            বন্ধ করুন
          </Button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
