import React, { useState, useEffect } from 'react';
import {
  Award,
  Trophy,
  Medal,
  Flame,
  TrendingUp,
  Sparkles,
  MapPin,
  Eye,
  EyeOff,
  ShieldCheck,
  BookOpen,
  HelpCircle,
  Clock,
} from 'lucide-react';
import { LeaderboardUser, ScreenType, UserProfile } from '../../types';
import { progressGamificationService } from '../../services/progressGamificationService';
import { authService } from '../../services/authService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';
import { SafeAvatar } from '../common/SafeAvatar';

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
}> = ({ name, avatarUrl, className, fallbackBgClass = 'bg-blue-600 text-white' }) => (
  <SafeAvatar
    name={name}
    src={avatarUrl}
    className={className}
    fallbackClassName={`${fallbackBgClass} font-black`}
  />
);

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  currentUser,
  onNavigate,
  onUpdateUser,
}) => {
  const { isEditModeActive } = useEditablePage({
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
    <div className="flex-1 bg-slate-50 dark:bg-[#0B1220] pb-24 sm:pb-16 space-y-4">
      {/* Header Banner */}
      <EditableElement
        elementKey="leaderboard_header"
        titleBn="লিডারবোর্ড ব্যানার ও পোডিয়াম"
        type="header"
        initialData={{ titleBn: 'Hasib Learn মেধা তালিকা', subtitleBn: 'সারাদেশের সেরা শিক্ষার্থীদের র‍্যাঙ্কিং ২০২৬' }}
        disableDirectClick
      >
        <div className="relative bg-gradient-to-b from-blue-800 via-indigo-900 to-slate-900 text-white p-5 rounded-b-3xl shadow-md text-center">
          <div className="flex items-center justify-end mb-1 sm:mb-0 sm:absolute sm:top-4 sm:right-4">
            <AdminQuickEditToggle tone="dark" compact />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold text-amber-300 mb-2">
            <Trophy className="w-3.5 h-3.5" />
            <span>সারাদেশের সেরা শিক্ষার্থীদের র‍্যাঙ্কিং ২০২৬</span>
          </div>

          <h2 className="text-xl font-black mb-1">Hasib Learn মেধা তালিকা</h2>
          <p className="text-xs text-blue-200 mb-4 max-w-sm mx-auto">
            প্রতিটি কুইজ, মডেল টেস্ট ও সঠিক উত্তরের মাধ্যমে অর্জিত পয়েন্টের (XP) ভিত্তিতে নিয়মিত আপডেট হয়
          </p>

          {/* Tab Filters */}
          <div className="grid grid-cols-5 gap-1 bg-black/30 p-1 rounded-2xl border border-white/10 max-w-md mx-auto text-xs">
            {[
              { id: 'weekly', label: 'সাপ্তাহিক' },
              { id: 'monthly', label: 'মাসিক' },
              { id: 'global', label: 'সারাদেশে' },
              { id: 'exam', label: 'পরীক্ষা' },
              { id: 'course', label: 'কোর্স' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-blue-500 text-white shadow-xs'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Podium for Top 3 (2nd, 1st, 3rd) */}
          {users.length > 0 && (
            <div className="flex items-end justify-center gap-2 sm:gap-4 pt-7 pb-2">
              {/* 2nd Place */}
              {topThree[1] && (
                <div className="flex flex-col items-center">
                  <div className="relative mb-2">
                    <LeaderboardAvatar
                      name={topThree[1].name}
                      avatarUrl={topThree[1].avatarUrl}
                      className="w-14 h-14 rounded-2xl border-2 border-slate-300 shadow-lg text-base"
                      fallbackBgClass="bg-slate-200 text-slate-900"
                    />
                    <span className="absolute -bottom-2 -right-1 w-6 h-6 rounded-lg bg-slate-300 text-slate-900 font-black text-xs flex items-center justify-center border-2 border-slate-900">
                      ২
                    </span>
                  </div>
                  <span className="text-xs font-bold text-white max-w-[85px] truncate">
                    {topThree[1].name}
                  </span>
                  <span className="text-[11px] font-extrabold text-blue-200 font-english tabular-nums">
                    {topThree[1].points} XP
                  </span>
                  <div className="w-20 h-16 bg-white/10 rounded-t-2xl mt-2 flex items-center justify-center font-black text-slate-300 text-xl border-t border-x border-white/20 shadow-inner">
                    🥈
                  </div>
                </div>
              )}

              {/* 1st Place */}
              {topThree[0] && (
                <div className="flex flex-col items-center -mt-5">
                  <div className="relative mb-2">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-amber-400 text-base">
                      👑
                    </div>
                    <LeaderboardAvatar
                      name={topThree[0].name}
                      avatarUrl={topThree[0].avatarUrl}
                      className="w-18 h-18 rounded-2xl border-4 border-amber-400 shadow-xl ring-4 ring-amber-400/20 text-xl"
                      fallbackBgClass="bg-amber-400 text-amber-950"
                    />
                    <span className="absolute -bottom-2 -right-1 w-6 h-6 rounded-lg bg-amber-400 text-amber-950 font-black text-xs flex items-center justify-center border-2 border-slate-900">
                      ১
                    </span>
                  </div>
                  <span className="text-xs font-bold text-white max-w-[95px] truncate">
                    {topThree[0].name}
                  </span>
                  <span className="text-xs font-extrabold text-amber-300 font-english tabular-nums">
                    {topThree[0].points} XP
                  </span>
                  <div className="w-24 h-22 bg-amber-400/20 rounded-t-2xl mt-2 flex items-center justify-center font-black text-amber-300 text-2xl border-t border-x border-amber-400/40 shadow-inner">
                    🥇
                  </div>
                </div>
              )}

              {/* 3rd Place */}
              {topThree[2] && (
                <div className="flex flex-col items-center">
                  <div className="relative mb-2">
                    <LeaderboardAvatar
                      name={topThree[2].name}
                      avatarUrl={topThree[2].avatarUrl}
                      className="w-14 h-14 rounded-2xl border-2 border-amber-600/70 shadow-lg text-base"
                      fallbackBgClass="bg-amber-700 text-white"
                    />
                    <span className="absolute -bottom-2 -right-1 w-6 h-6 rounded-lg bg-amber-700 text-white font-black text-xs flex items-center justify-center border-2 border-slate-900">
                      ৩
                    </span>
                  </div>
                  <span className="text-xs font-bold text-white max-w-[85px] truncate">
                    {topThree[2].name}
                  </span>
                  <span className="text-[11px] font-extrabold text-blue-200 font-english tabular-nums">
                    {topThree[2].points} XP
                  </span>
                  <div className="w-20 h-12 bg-white/10 rounded-t-2xl mt-2 flex items-center justify-center font-black text-amber-500 text-xl border-t border-x border-white/20 shadow-inner">
                    🥉
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </EditableElement>

      <div className="px-4 space-y-3">
        {/* Privacy Toggle Bar */}
        <EditableElement
          elementKey="leaderboard_privacy_card"
          titleBn="লিডারবোর্ড প্রোফাইল দৃশ্যমানতা কন্ট্রোল"
          type="card"
        >
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                {isPublic ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isPublic ? 'লিডারবোর্ডে প্রোফাইল দৃশ্যমান' : 'গোপনীয় মোড (Anonymous)'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isPublic
                    ? 'আপনার নাম ও জেলা মেধা তালিকায় দেখা যাবে।'
                    : 'আপনার নাম ও ছবি সর্বজনীন তালিকায় লুকানো থাকবে।'}
                </p>
              </div>
            </div>

            <button
              onClick={handleTogglePrivacy}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                isPublic
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {isPublic ? 'পাবলিক' : 'প্রাইভেট'}
            </button>
          </div>
        </EditableElement>

        {/* Remaining Ranked List */}
        <EditableElement
          elementKey="leaderboard_rankings_list"
          titleBn="শিক্ষার্থীদের মেধা তালিকা"
          type="card"
        >
          <div className="space-y-2">
          {loading ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              মেধা তালিকা লোড হচ্ছে...
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <Trophy className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                এখনো কোনো শিক্ষার্থী মেধা তালিকায় পয়েন্ট অর্জন করেনি
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                প্রশ্ন অনুশীলন বা পরীক্ষা শুরু করুন — অর্জিত পয়েন্ট (XP) অনুযায়ী র‍্যাংকিং স্বয়ংক্রিয়ভাবে যুক্ত হবে।
              </p>
            </div>
          ) : (
          remaining.map((user) => (
            <div
              key={user.userId}
              className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                user.isCurrentUser
                  ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 ring-2 ring-blue-400/30 shadow-xs'
                  : 'bg-white dark:bg-[#131C31] border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#18233D]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs tabular-nums shrink-0 ${
                    user.rank <= 10
                      ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {user.rank}
                </span>

                <LeaderboardAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 text-sm"
                />

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user.name}
                    </h4>
                    {user.isCurrentUser && (
                      <span className="px-1.5 py-0.2 rounded bg-blue-600 text-white text-[9px] font-bold">
                        আপনি
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {user.districtBn}
                    </span>
                    <span>•</span>
                    <span>{user.badgeBn}</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-sm font-black font-english tabular-nums text-blue-700 dark:text-sky-400">
                  {user.points} XP
                </span>
                <p className="text-[10px] text-slate-400 font-english tabular-nums">{user.accuracy}% নির্ভুলতা</p>
              </div>
            </div>
          ))
          )}
        </div>
      </EditableElement>

      {/* Fair Play & Points Info Card */}
      <EditableElement
        elementKey="leaderboard_fairplay_card"
        titleBn="পয়েন্ট ও ফেয়ার প্লে পলিসি কার্ড"
        type="card"
      >
        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
          <div className="flex items-center gap-1.5 text-slate-800 dark:text-white font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>পয়েন্ট ও ফেয়ার প্লে পলিসি</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            মডেল টেস্ট শেষ করলে +২০ XP, কুইজে +১০ XP, ক্লাস দেখলে +১৫ XP এবং প্রতিটি সঠিক উত্তরের জন্য
            পয়েন্ট বৃদ্ধি পায়। সার্ভার অ্যালগরিদমের মাধ্যমে স্বয়ংক্রিয়ভাবে মেধা তালিকা হালনাগাদ করা হয়।
          </p>
        </div>
      </EditableElement>
    </div>
  </div>
);
};
