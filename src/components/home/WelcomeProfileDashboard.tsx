import React from 'react';
import {
  Zap,
  Flame,
  Award,
  Crown,
  Target,
  User as UserIcon,
  Sparkles,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { EditableElement } from '../cms/EditableElement';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';

interface WelcomeProfileDashboardProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
}

export const WelcomeProfileDashboard: React.FC<WelcomeProfileDashboardProps> = ({
  user,
  onNavigate,
}) => {
  // Format user initials
  const userInitial = user?.name ? user.name.trim().charAt(0) : 'হ';

  // Dynamic user role mapping
  const getUserRoleLabel = () => {
    if (!user?.role) return 'Student';
    const roleLower = user.role.toLowerCase();
    if (roleLower === 'teacher') return 'Teacher';
    if (roleLower === 'admin') return 'Admin';
    if (roleLower === 'student') return 'Student';
    return user.role.charAt(0).toUpperCase() + user.role.slice(1);
  };

  const userRole = getUserRoleLabel();

  return (
    <section className="bg-white dark:bg-[#131C31] rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-700/70 shadow-xs hover:shadow-sm transition-all duration-200 p-3 sm:p-4">
      {/* 1. Upper Row: [Left: Welcome Message & Goal] and [Right: Student Profile Info] - Perfectly Centered & Aligned */}
      <EditableElement
        elementKey="home_welcome_header"
        titleBn="হোম স্বাগতম ও প্রোফাইল বার"
        type="card"
      >
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          {/* Left Side: Waving Icon + Welcome Heading & Goal */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-blue-50 to-indigo-50 dark:from-blue-950/60 dark:to-indigo-950/60 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 text-sm shadow-2xs">
              <span className="inline-block select-none transform hover:rotate-12 transition-transform">👋</span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs sm:text-sm md:text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight truncate">
                  Hasib Learn-এ আপনাকে স্বাগতম
                </h2>
                {user?.isPremium && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold shrink-0">
                    <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                    PRO
                  </span>
                )}
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                লক্ষ্য: <span className="font-semibold text-slate-700 dark:text-slate-200">{user?.targetExam || 'বিশ্ববিদ্যালয় ভর্তি'}</span>
              </p>
            </div>
          </div>

        {/* Right Side: [Name + Batch: HSC 2026 + Dynamic Role Badge] + [Squircle Profile Photo] */}
        <div
          onClick={() => onNavigate('profile')}
          className="flex items-center gap-2 sm:gap-2.5 pl-1 py-0.5 rounded-xl hover:bg-slate-50/90 dark:hover:bg-slate-800/70 transition-all cursor-pointer group active:scale-95 shrink-0"
          title="প্রোফাইল বিবরণী দেখুন"
        >
          {/* Identity Info */}
          <div className="text-right leading-tight min-w-0 flex flex-col items-end">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate max-w-[100px] sm:max-w-[140px]">
              {user?.name || 'Hasib Bhai'}
            </h3>
            <div className="flex items-center gap-1 mt-0.5 flex-nowrap justify-end">
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {user?.classLevel ? `Batch: ${user.classLevel}` : 'Batch: HSC 2026'}
              </span>
              {user?.rollNumber && (
                <span className="text-[9px] sm:text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200/80 dark:border-cyan-700/60 text-cyan-800 dark:text-cyan-300 whitespace-nowrap" title="স্থায়ী রোল নম্বর">
                  রোল: {user.rollNumber}
                </span>
              )}
              <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 dark:border-blue-700/60 text-blue-700 dark:text-blue-300 whitespace-nowrap">
                {userRole}
              </span>
            </div>
          </div>

          {/* Squircle Profile Photo */}
          <div className="relative shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-emerald-500/40 dark:border-emerald-400/50 bg-[#04241B] shadow-2xs group-hover:scale-105 transition-transform flex items-center justify-center">
              {sanitizeAvatarSrc(user?.photoURL || user?.avatarUrl) ? (
                <img
                  src={sanitizeAvatarSrc(user?.photoURL || user?.avatarUrl)}
                  alt={user?.name || 'Hasib Bhai'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center">
                  {user?.name ? userInitial : <UserIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </EditableElement>

      {/* 2. Thin Subtle Horizontal Divider */}
      <div className="h-px bg-slate-100/90 dark:bg-slate-800 my-2 sm:my-2.5" />

      {/* 3. Bottom Gamification & Status Badges Row [XP] [Streak] [Rank] ... [Target 🎯] */}
      <EditableElement
        elementKey="home_gamification_bar"
        titleBn="গ্যামিফিকেশন ও স্ট্রিক বার (XP, স্ট্রিক, র‍্যাংক)"
        type="card"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
            {/* ⚡ XP Badge */}
            <div
              onClick={() => onNavigate('progress')}
              className="flex-1 max-w-[120px] flex items-center justify-center gap-1 sm:gap-1.5 py-1 px-1.5 sm:px-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/50 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 border border-amber-200/70 dark:border-amber-700/50 text-amber-800 dark:text-amber-300 text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
              title="মোট অর্জিত পয়েন্ট"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
              <span className="truncate">{user?.points !== undefined ? `${user.points} XP` : '50 XP'}</span>
            </div>

            {/* 🔥 Streak Badge */}
            <div
              onClick={() => onNavigate('progress')}
              className="flex-1 max-w-[120px] flex items-center justify-center gap-1 sm:gap-1.5 py-1 px-1.5 sm:px-2 rounded-xl bg-rose-50/80 dark:bg-rose-950/50 hover:bg-rose-100/80 dark:hover:bg-rose-900/50 border border-rose-200/70 dark:border-rose-700/50 text-rose-800 dark:text-rose-300 text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
              title="পড়ার ধারাবাহিক স্ট্রিক"
            >
              <Flame className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
              <span className="truncate">{user?.streakDays ? `${user.streakDays} দিন` : '1 দিন'}</span>
            </div>

            {/* 🏅 Rank Badge */}
            <div
              onClick={() => onNavigate('leaderboard')}
              className="flex-1 max-w-[120px] flex items-center justify-center gap-1 sm:gap-1.5 py-1 px-1.5 sm:px-2 rounded-xl bg-blue-50/80 dark:bg-blue-950/50 hover:bg-blue-100/80 dark:hover:bg-blue-900/50 border border-blue-200/70 dark:border-blue-700/50 text-blue-800 dark:text-blue-300 text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
              title="জাতীয় লিডারবোর্ড র‍্যাংক"
            >
              <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="truncate">
                {user?.rank ? `র‍্যাংক #${user.rank}` : 'র‍্যাংক #1'}
              </span>
            </div>
          </div>

          {/* 🎯 Target Button at Far Right */}
          <button
            onClick={() => onNavigate('progress')}
            className="relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white dark:bg-slate-800 border border-blue-200/90 dark:border-blue-700/60 text-blue-600 dark:text-blue-400 shadow-2xs hover:border-blue-400 hover:bg-blue-50/60 dark:hover:bg-slate-700 transition-all duration-200 cursor-pointer active:scale-95 group shrink-0 ring-2 ring-blue-500/10"
            title="আপনার লক্ষ্য ও সার্বিক অগ্রগতি দেখুন"
            aria-label="টার্গেট অগ্রগতি"
          >
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </EditableElement>
    </section>
  );
};

