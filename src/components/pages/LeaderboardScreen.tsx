import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Crown,
  MapPin,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LeaderboardUser, ScreenType, UserProfile } from '../../types';
import { progressGamificationService } from '../../services/progressGamificationService';
import { authService } from '../../services/authService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { SafeAvatar } from '../common/SafeAvatar';
import { toBengaliDigits } from '../../utils/bengali';

interface LeaderboardScreenProps {
  currentUser?: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onUpdateUser?: (updated: UserProfile) => void;
}

const LeaderboardAvatar: React.FC<{
  name: string;
  avatarUrl?: string;
  className: string;
  fallbackBgClass?: string;
}> = ({ name, avatarUrl, className, fallbackBgClass = 'bg-emerald-600 text-white' }) => (
  <SafeAvatar
    name={name}
    src={avatarUrl}
    className={className}
    fallbackClassName={`${fallbackBgClass} font-black`}
  />
);

const shortDisplayName = (raw: string): string => {
  const cleaned = (raw || '').trim();
  if (!cleaned) return 'শিক্ষার্থী';
  if (cleaned === 'গোপনীয় শিক্ষার্থী') return 'গোপনীয়';
  const parts = cleaned.split(/\s+/);
  if (cleaned.length <= 14 || parts.length <= 1) return cleaned;
  // Prefer compact 2-token name without ugly mid-word ellipsis on podium
  if (parts[0].toLowerCase() === 'md' || parts[0].toLowerCase() === 'md.') {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts.slice(0, 2).join(' ');
};

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  currentUser,
  onUpdateUser,
}) => {
  useEditablePage({
    pageKey: 'leaderboard',
    pageTitleBn: 'লিডারবোর্ড ও র‍্যাঙ্কিং',
    pageType: 'leaderboard',
  });

  const [activeTab, setActiveTab] = useState<'weekly' | 'monthly' | 'global' | 'exam' | 'course'>('weekly');
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [isPublic, setIsPublic] = useState(currentUser?.showOnPublicLeaderboard ?? true);

  useEffect(() => {
    setIsPublic(currentUser?.showOnPublicLeaderboard ?? true);
  }, [currentUser?.showOnPublicLeaderboard]);

  useEffect(() => {
    loadLeaderboard();
  }, [activeTab, isPublic, currentUser?.id, currentUser?.points]);

  const loadLeaderboard = async () => {
    setLoading(true);
    const list = await progressGamificationService.getLeaderboard(activeTab, currentUser);
    setUsers(list);
    setLoading(false);
  };

  const handleTogglePrivacy = async () => {
    const nextVal = !isPublic;
    setIsPublic(nextVal);
    if (currentUser) {
      try {
        const updated = await authService.updateProfile({ showOnPublicLeaderboard: nextVal });
        if (onUpdateUser) onUpdateUser(updated);
      } catch {
        if (onUpdateUser) onUpdateUser({ ...currentUser, showOnPublicLeaderboard: nextVal });
      }
      await loadLeaderboard();
    }
  };

  const topThree = users.slice(0, 3);
  const remaining = users.slice(3);

  return (
    <div className="flex-1 bg-slate-50 dark:bg-[#0B1220] pb-20 sm:pb-12 space-y-3 w-full max-w-full overflow-x-clip">
      {/* Compact Jewel-Toned Header Banner & Animated Podium */}
      <EditableElement
        elementKey="leaderboard_header"
        titleBn="লিডারবোর্ড ব্যানার ও পোডিয়াম"
        type="header"
        initialData={{ titleBn: 'Hasib Learn মেধা তালিকা', subtitleBn: 'সেরা শিক্ষার্থীদের র‍্যাঙ্কিং ২০২৬' }}
        disableDirectClick
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#0F4C5C] to-[#1E1B4B] text-white px-3.5 pt-3.5 pb-0 rounded-b-[26px] shadow-lg text-center">
          {/* Subtle Ambient Glows (zero-blur GPU-friendly gradients) */}
          <div className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.28)_0%,transparent_70%)]" />
          <div className="pointer-events-none absolute -bottom-8 -right-8 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.22)_0%,transparent_70%)]" />

          <div className="relative flex items-center justify-between gap-2 mb-2">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/15 text-[10.5px] font-bold text-amber-300">
              <Trophy className="w-3 h-3 shrink-0" />
              <span>সেরা র‍্যাঙ্কিং ২০২৬</span>
            </div>
            <AdminQuickEditToggle tone="dark" compact />
          </div>

          <h2 className="relative text-base sm:text-lg font-black tracking-tight leading-tight">
            Hasib Learn মেধা তালিকা
          </h2>
          <p className="relative text-[10.5px] text-emerald-100/85 mt-0.5 mb-3 max-w-xs mx-auto leading-snug">
            মডেল টেস্ট, কুইজ ও সঠিক উত্তরের XP ভিত্তিতে স্বয়ংক্রিয় র‍্যাঙ্কিং
          </p>

          {/* Compact Animated Tab Switcher */}
          <div className="relative grid grid-cols-5 gap-1 bg-black/25 backdrop-blur-sm p-1 rounded-xl border border-white/10 max-w-md mx-auto text-[10.5px]">
            {[
              { id: 'weekly', label: 'সাপ্তাহিক' },
              { id: 'monthly', label: 'মাসিক' },
              { id: 'global', label: 'সারাদেশে' },
              { id: 'exam', label: 'পরীক্ষা' },
              { id: 'course', label: 'কোর্স' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`py-1.5 rounded-lg font-bold transition-all duration-200 cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-950/30'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Compact Animated Top-3 Podium */}
          {users.length > 0 && (
            <div className="relative grid grid-cols-3 items-end gap-2 max-w-sm mx-auto pt-7 pb-0">
              {/* 2nd Place */}
              <div className="flex flex-col items-center">
                {topThree[1] && (
                  <div
                    className="flex flex-col items-center w-full hl-result-rise"
                    style={{ '--hl-delay': '120ms' } as React.CSSProperties}
                  >
                    <div className="relative mb-1.5">
                      <LeaderboardAvatar
                        name={topThree[1].name}
                        avatarUrl={topThree[1].avatarUrl}
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border-2 border-slate-200 shadow-md text-sm"
                        fallbackBgClass="bg-slate-200 text-slate-900"
                      />
                      <span className="absolute -bottom-1.5 -right-1 w-5 h-5 rounded-md bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 font-black text-[10px] flex items-center justify-center border border-[#0F4C5C] shadow-xs">
                        ২
                      </span>
                    </div>
                    <span className="text-[10.5px] font-bold text-white leading-tight text-center line-clamp-1 w-full px-0.5">
                      {shortDisplayName(topThree[1].name)}
                    </span>
                    <span className="text-[10px] font-extrabold text-cyan-200 font-english tabular-nums mt-0.5">
                      {topThree[1].points} XP
                    </span>
                    <div className="w-full h-12 bg-gradient-to-t from-white/10 to-slate-200/20 rounded-t-xl mt-1.5 flex items-center justify-center border-t border-x border-white/25 backdrop-blur-xs">
                      <span className="text-lg">🥈</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 1st Place (Center Highlight with Floating Crown) */}
              <div className="flex flex-col items-center">
                {topThree[0] && (
                  <div
                    className="flex flex-col items-center w-full -mt-3 hl-result-pop"
                    style={{ '--hl-delay': '40ms' } as React.CSSProperties}
                  >
                    <div className="relative mb-1.5">
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 hl-crown-float drop-shadow-md">
                        <Crown className="w-5 h-5 text-amber-300 fill-amber-400" />
                      </div>
                      <LeaderboardAvatar
                        name={topThree[0].name}
                        avatarUrl={topThree[0].avatarUrl}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-[3px] border-amber-300 shadow-xl ring-4 ring-amber-400/25 text-lg"
                        fallbackBgClass="bg-amber-400 text-amber-950"
                      />
                      <span className="absolute -bottom-1.5 -right-1 w-5.5 h-5.5 rounded-md bg-gradient-to-br from-amber-300 to-orange-400 text-amber-950 font-black text-[10.5px] flex items-center justify-center border border-[#0F4C5C] shadow-xs">
                        ১
                      </span>
                    </div>
                    <span className="text-[11px] font-black text-amber-100 leading-tight text-center line-clamp-1 w-full px-0.5">
                      {shortDisplayName(topThree[0].name)}
                    </span>
                    <span className="text-[10.5px] font-black text-amber-300 font-english tabular-nums mt-0.5">
                      {topThree[0].points} XP
                    </span>
                    <div className="relative overflow-hidden w-full h-16 bg-gradient-to-t from-amber-500/20 to-amber-300/35 rounded-t-2xl mt-1.5 flex items-center justify-center border-t-2 border-x border-amber-300/60 shadow-inner">
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent hl-shimmer-sweep" />
                      <span className="relative text-2xl">🥇</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 3rd Place */}
              <div className="flex flex-col items-center">
                {topThree[2] && (
                  <div
                    className="flex flex-col items-center w-full hl-result-rise"
                    style={{ '--hl-delay': '180ms' } as React.CSSProperties}
                  >
                    <div className="relative mb-1.5">
                      <LeaderboardAvatar
                        name={topThree[2].name}
                        avatarUrl={topThree[2].avatarUrl}
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border-2 border-amber-600/80 shadow-md text-sm"
                        fallbackBgClass="bg-amber-700 text-white"
                      />
                      <span className="absolute -bottom-1.5 -right-1 w-5 h-5 rounded-md bg-gradient-to-br from-amber-600 to-orange-700 text-white font-black text-[10px] flex items-center justify-center border border-[#0F4C5C] shadow-xs">
                        ৩
                      </span>
                    </div>
                    <span className="text-[10.5px] font-bold text-white leading-tight text-center line-clamp-1 w-full px-0.5">
                      {shortDisplayName(topThree[2].name)}
                    </span>
                    <span className="text-[10px] font-extrabold text-orange-200 font-english tabular-nums mt-0.5">
                      {topThree[2].points} XP
                    </span>
                    <div className="w-full h-9 bg-gradient-to-t from-white/10 to-amber-500/20 rounded-t-xl mt-1.5 flex items-center justify-center border-t border-x border-amber-500/35 backdrop-blur-xs">
                      <span className="text-base">🥉</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </EditableElement>

      <div className="px-3 sm:px-4 space-y-2.5">
        {/* Compact Privacy Toggle Bar */}
        <EditableElement
          elementKey="leaderboard_privacy_card"
          titleBn="লিডারবোর্ড প্রোফাইল দৃশ্যমানতা কন্ট্রোল"
          type="card"
        >
          <div
            className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5 hl-card-pop"
            style={{ '--hl-delay': '80ms' } as React.CSSProperties}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isPublic
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {isPublic ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <h4 className="text-[11.5px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {isPublic ? 'প্রোফাইল দৃশ্যমান (পাবলিক)' : 'গোপনীয় মোড (Anonymous)'}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {isPublic ? 'নাম ও জেলা মেধা তালিকায় দেখা যাবে' : 'নাম ও ছবি সর্বজনীন তালিকায় লুকানো'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePrivacy}
              className={`px-3 py-1 rounded-lg text-[10.5px] font-black transition-all active:scale-95 cursor-pointer shrink-0 ${
                isPublic
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isPublic ? 'পাবলিক' : 'প্রাইভেট'}
            </button>
          </div>
        </EditableElement>

        {/* Compact Staggered Ranked List */}
        <EditableElement
          elementKey="leaderboard_rankings_list"
          titleBn="শিক্ষার্থীদের মেধা তালিকা"
          type="card"
        >
          <div className="space-y-1.5">
            {loading ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
                <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  মেধা তালিকা লোড হচ্ছে...
                </p>
              </div>
            ) : users.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-center space-y-1.5">
                <Trophy className="w-7 h-7 text-amber-400 mx-auto" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  এখনো কোনো পয়েন্ট অর্জিত হয়নি
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  পরীক্ষা বা কুইজ দিন — অর্জিত XP অনুযায়ী র‍্যাঙ্কিং স্বয়ংক্রিয়ভাবে যুক্ত হবে।
                </p>
              </div>
            ) : remaining.length > 0 ? (
              remaining.map((user, idx) => (
                <div
                  key={user.userId}
                  style={{ '--hl-delay': `${Math.min(idx, 10) * 45}ms` } as React.CSSProperties}
                  className={`hl-card-pop px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                    user.isCurrentUser
                      ? 'bg-gradient-to-r from-emerald-50 to-teal-50/70 dark:from-emerald-950/50 dark:to-teal-950/40 border-emerald-400/70 dark:border-emerald-600/70 shadow-sm'
                      : 'bg-white dark:bg-[#131C31] border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10.5px] tabular-nums shrink-0 ${
                        user.rank <= 10
                          ? 'bg-gradient-to-br from-emerald-500/15 to-teal-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-700/60'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {toBengaliDigits(user.rank)}
                    </span>

                    <LeaderboardAvatar
                      name={user.name}
                      avatarUrl={user.avatarUrl}
                      className="w-8.5 h-8.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 text-xs"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <h4 className="text-[11.5px] font-bold text-slate-900 dark:text-white truncate">
                          {user.name}
                        </h4>
                        {user.isCurrentUser && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-black shrink-0">
                            আপনি
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-0.5 truncate">
                          <MapPin className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                          {user.districtBn}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span className="truncate">{user.badgeBn}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-0.5 text-[12px] font-black font-english tabular-nums text-emerald-700 dark:text-emerald-400">
                      <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                      {user.points} XP
                    </span>
                    <p className="text-[9.5px] text-slate-400 tabular-nums">
                      {toBengaliDigits(user.accuracy)}% সঠিক
                    </p>
                  </div>
                </div>
              ))
            ) : null}
          </div>
        </EditableElement>

        {/* Compact Fair Play Info Strip */}
        <EditableElement
          elementKey="leaderboard_fairplay_card"
          titleBn="পয়েন্ট ও ফেয়ার প্লে পলিসি কার্ড"
          type="card"
        >
          <div className="px-3 py-2.5 rounded-2xl bg-gradient-to-r from-slate-100/90 to-emerald-50/50 dark:from-[#131C31] dark:to-[#0E241C]/60 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-800 dark:text-white text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>পয়েন্ট ও ফেয়ার প্লে নীতিমালা</span>
            </div>
            <p className="text-[10px] leading-relaxed">
              মডেল টেস্টে +২০ XP, কুইজে +১০ XP এবং প্রতিটি সঠিক উত্তরে বোনাস পয়েন্ট যুক্ত হয়ে র‍্যাঙ্কিং স্বয়ংক্রিয়ভাবে হালনাগাদ হয়।
            </p>
          </div>
        </EditableElement>
      </div>
    </div>
  );
};
