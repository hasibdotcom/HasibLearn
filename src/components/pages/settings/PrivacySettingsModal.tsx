import React, { useState } from 'react';
import { Shield, Eye, Award, Flame, Lock, X, CheckCircle2 } from 'lucide-react';
import { PrivacySettings, settingsService } from '../../../services/settingsService';
import { Button } from '../../common/Button';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface PrivacySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  privacy: PrivacySettings;
  onSave?: (updated: PrivacySettings) => void;
}

export const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  isOpen,
  onClose,
  privacy,
  onSave,
}) => {
  const [profileVisibility, setProfileVisibility] = useState<PrivacySettings['profileVisibility']>(
    privacy.profileVisibility || 'public'
  );
  const [showLeaderboardRank, setShowLeaderboardRank] = useState(privacy.showLeaderboardRank ?? true);
  const [showActivityStreak, setShowActivityStreak] = useState(privacy.showActivityStreak ?? true);
  const [privateDownloads, setPrivateDownloads] = useState(privacy.privateDownloads ?? false);
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    const updated: PrivacySettings = {
      profileVisibility,
      showLeaderboardRank,
      showActivityStreak,
      privateDownloads,
    };
    settingsService.updatePrivacySettings(updated);
    if (onSave) onSave(updated);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 900);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                প্রাইভেসি ও গোপনীয়তা সেটিংস
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                আপনার তথ্যের নিয়ন্ত্রণ সম্পূর্ণ আপনার হাতে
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
          {saved && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>প্রাইভেসি পছন্দসমূহ আপডেট করা হয়েছে!</span>
            </div>
          )}

          {/* 1. Profile Visibility */}
          <EditableElement
            elementKey="privacy_settings_visibility_options"
            titleBn="প্রোফাইল দৃশ্যমানতা ও প্রাইভেসি অপশন"
            type="card"
          >
            <div className="space-y-2">
              <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-emerald-600" />
                প্রোফাইল দৃশ্যমানতা (Profile Visibility)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 'public', label: 'পাবলিক', desc: 'সবাই দেখবে' },
                  { val: 'friends', label: 'সহপাঠী', desc: 'ব্যাচমেট' },
                  { val: 'private', label: 'প্রাইভেট', desc: 'শুধু আমি' },
                ].map((opt) => {
                  const isSelected = profileVisibility === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setProfileVisibility(opt.val as any)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'bg-slate-50 dark:bg-[#182238] border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="block text-xs">{opt.label}</span>
                      <span className="text-[10px] text-slate-400 block">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </EditableElement>

          {/* 2. Toggles */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#27354F]/80">
            {/* Leaderboard */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-500">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">লিডারবোর্ডে র‍্যাংক প্রদর্শন</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">পরীক্ষার সার্বিক মেরিট লিস্টে আপনার নাম ও স্কোর দেখাবে</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={showLeaderboardRank}
                onChange={(e) => setShowLeaderboardRank(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </div>

            {/* Streak */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-500">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">দৈনিক স্টাডি স্ট্রিক প্রদর্শন</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">প্রোফাইল ব্যাজে আপনার সক্রিয় পড়ার স্ট্রিক কাউন্টার প্রকাশ</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={showActivityStreak}
                onChange={(e) => setShowActivityStreak(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </div>

            {/* Private Downloads */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-500">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">ব্যক্তিগত ডাউনলোড মোড</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">ডাউনলোডকৃত হ্যান্ডনোট ও স্টাডি ফাইল ডিভাইসে এনক্রিপ্ট রাখা</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={privateDownloads}
                onChange={(e) => setPrivateDownloads(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#182238] border-t border-slate-100 dark:border-[#27354F] flex gap-2 justify-end shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            বাতিল
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5"
          >
            সংরক্ষণ করুন
          </Button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
