import React, { useState } from 'react';
import { Bell, Video, Award, BookOpen, AlertTriangle, Clock, X, CheckCircle2, Bookmark, CalendarCheck } from 'lucide-react';
import { NotificationPreferences, settingsService } from '../../../services/settingsService';
import {
  getNotificationPermissionState,
  requestDeviceNotificationPermission,
} from '../../../services/systemNotificationService';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: NotificationPreferences;
  onUpdatePref: (key: keyof NotificationPreferences, enabled: boolean) => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
  preferences,
  onUpdatePref,
}) => {
  const [osPerm, setOsPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [requesting, setRequesting] = useState(false);

  if (!isOpen) return null;

  const handleEnableDeviceAlerts = async () => {
    setRequesting(true);
    try {
      const next = await requestDeviceNotificationPermission();
      setOsPerm(next);
    } finally {
      setRequesting(false);
    }
  };

  const items: {
    key: keyof NotificationPreferences;
    title: string;
    desc: string;
    icon: React.ElementType;
    color: string;
  }[] = [
    {
      key: 'classes',
      title: 'ক্লাস ও ভিডিও লেকচার বিজ্ঞপ্তি',
      desc: 'নতুন রেকর্ডেড ক্লাস ও কোর্স মডিউল আপলোড হলে জানান',
      icon: Video,
      color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/30',
    },
    {
      key: 'exams',
      title: 'পরীক্ষা ও ফলাফল সতর্কতা',
      desc: 'পরীক্ষা শুরু ও ফলাফলের বিস্তারিত বিশ্লেষণ বিজ্ঞপ্তি',
      icon: Award,
      color: 'text-amber-500 bg-amber-50 dark:bg-amber-900/30',
    },
    {
      key: 'modelTests',
      title: 'মডেল টেস্ট শিডিউল ও লাইভ টেস্ট',
      desc: 'নতুন মডেল টেস্ট শুরু হওয়ার তাৎক্ষণিক নোটিফিকেশন',
      icon: CalendarCheck,
      color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30',
    },
    {
      key: 'questions',
      title: 'নতুন প্রশ্ন ও সমাধান নোটিফিকেশন',
      desc: 'প্রশ্নব্যাংকে নতুন বিষয় ও বোর্ড প্রশ্ন যোগ হলে নোটিফিকেশন',
      icon: BookOpen,
      color: 'text-cyan-500 bg-cyan-50 dark:bg-cyan-900/30',
    },
    {
      key: 'booksAndNotes',
      title: 'নতুন বোর্ড বই ও হ্যান্ডনোট',
      desc: 'সিলেবাসের নতুন বই ও হ্যান্ডনোট লাইব্রেরিতে যোগ হলে সতর্কতা',
      icon: Bookmark,
      color: 'text-orange-500 bg-orange-50 dark:bg-orange-900/30',
    },
    {
      key: 'announcements',
      title: 'জরুরি অ্যাকাডেমিক নোটিশ ও অফিশিয়াল আপডেট',
      desc: 'সিস্টেম মেইনটেন্যান্স ও গুরুত্বপূর্ণ শিক্ষামূলক নোটিশ',
      icon: AlertTriangle,
      color: 'text-rose-500 bg-rose-50 dark:bg-rose-900/30',
    },
    {
      key: 'liveReminders',
      title: 'লাইভ ক্লাস শুরুর রিমাইন্ডার',
      desc: 'লাইভ সেশন শুরুর ১৫ মিনিট আগে সরাসরি সতর্কতা',
      icon: Clock,
      color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/30',
    },
    {
      key: 'dailyQuizReminder',
      title: 'দৈনিক লাইভ কুইজ রিমাইন্ডার',
      desc: 'প্রতিদিন সকাল ৯টা ও রাত ৮টায় কুইজ খেলার জন্য রিমাইন্ডার',
      icon: Bell,
      color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30',
    },
    {
      key: 'studyReminders',
      title: 'দৈনিক পড়ার লক্ষ্যমাত্রা ও রিভিশন রিমাইন্ডার',
      desc: 'ধারাবাহিক পড়ার অভ্যাস ও স্ট্রিক বজায় রাখতে দৈনিক রিমাইন্ডার',
      icon: Clock,
      color: 'text-teal-500 bg-teal-50 dark:bg-teal-900/30',
    },
  ];

  const handleToggleAll = (enable: boolean) => {
    const updated: Partial<NotificationPreferences> = {};
    items.forEach((item) => {
      updated[item.key] = enable;
      onUpdatePref(item.key, enable);
    });
    settingsService.updateNotificationPreferences(updated);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">নোটিফিকেশন সেন্টার</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">যেসব বিষয়ের বিজ্ঞপ্তি পেতে চান নির্বাচন করুন</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Batch Actions */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-[#182238] border-b border-slate-100 dark:border-[#27354F] flex items-center justify-between text-xs shrink-0">
          <span className="text-slate-500 dark:text-slate-400 font-medium">দ্রুত অ্যাকশন:</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleAll(true)}
              className="text-blue-600 dark:text-blue-400 hover:underline font-bold"
            >
              সব চালু করুন
            </button>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <button
              type="button"
              onClick={() => handleToggleAll(false)}
              className="text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 font-medium"
            >
              সব বন্ধ করুন
            </button>
          </div>
        </div>

        {/* List of Toggles */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-3">
          {osPerm !== 'granted' && osPerm !== 'unsupported' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  মোবাইল / ডিভাইস স্ক্রিন নোটিফিকেশন
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 leading-snug mt-0.5">
                  ফোনে চাপলে ইমেইল অ্যাপ এবং কম্পিউটারে ওয়েব অ্যাপ খুলবে।
                </p>
              </div>
              <button
                type="button"
                disabled={requesting}
                onClick={handleEnableDeviceAlerts}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
              >
                {requesting ? 'চালু হচ্ছে...' : 'অনুমতি দিন'}
              </button>
            </div>
          )}

          <EditableElement
            elementKey="notification_settings_toggles_list"
            titleBn="নোটিফিকেশন প্রেফারেন্স ও টগল তালিকা"
            type="card"
          >
            <div className="space-y-3 divide-y divide-slate-100 dark:divide-[#27354F]/60">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const isChecked = !!preferences[item.key];

                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between gap-3 ${idx !== 0 ? 'pt-3' : ''}`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`p-2 rounded-xl shrink-0 ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate leading-tight">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight mt-0.5">
                          {item.desc}
                        </span>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => onUpdatePref(item.key, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                );
              })}
            </div>
          </EditableElement>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/50 dark:bg-[#182238]/50 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            স্বয়ংক্রিয়ভাবে সংরক্ষিত হচ্ছে
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            সম্পন্ন
          </button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
