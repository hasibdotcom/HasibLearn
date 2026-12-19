import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  User as UserIcon,
  Edit3,
  Shield,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  HeaderNavConfig,
  DEFAULT_HEADER_NAV_CONFIG,
} from '../cms/GlobalHeaderNavEditorModal';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { cmsService } from '../../services/cmsService';
import { sanitizeAvatarSrc, getDefaultAvatarForUser } from '../../constants/defaultAvatars';
import { HasibLearnLogo } from './HasibLearnLogo';

interface HeaderProps {
  currentScreen: ScreenType;
  titleBn?: string;
  subtitleBn?: string;
  onBack?: () => void;
  onNavigate: (screen: ScreenType) => void;
  user: UserProfile | null;
  unreadNotificationsCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreen,
  titleBn,
  subtitleBn,
  onBack,
  onNavigate,
  user,
  unreadNotificationsCount = 0,
}) => {
  // Strictly call all hooks at the top before any conditional returns (Rules of Hooks)
  const { isAdmin, isRealAdmin, isEditModeActive, toggleEditMode, openHeaderNavModal, refreshTick } = useAdminEdit();

  const [navConfig, setNavConfig] = useState<HeaderNavConfig>(() => {
    try {
      const stored = localStorage.getItem('hasiblearn_global_header_nav');
      if (stored) return JSON.parse(stored);
    } catch {}
    return DEFAULT_HEADER_NAV_CONFIG;
  });

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('hasiblearn_global_header_nav');
      if (stored) setNavConfig(JSON.parse(stored));
    } catch {}
    cmsService.getPageConfig('global_header_nav').then((cfg) => {
      if (cfg?.overrides?.headerNavConfig) {
        setNavConfig(cfg.overrides.headerNavConfig);
      }
    });
  }, [refreshTick]);

  // Screens with dedicated immersive headers or auth screens
  const isAuthScreen = ['splash', 'login', 'signup', 'forgot_password'].includes(currentScreen);
  const hasCustomImmersiveHeader = [
    'category_hub',
    'bcs_preli',
    'teacher_recruitment',
    'bank_jobs',
    'ministries',
    'edu_officer',
    'judicial',
    'admission',
    'exam',
    'quiz_result',
    'chapters',
    'live_class',
    'certificate_verify',
    'visual_cms_editor',
  ].includes(currentScreen);

  if (isAuthScreen || hasCustomImmersiveHeader) {
    return null;
  }

  const isHome = currentScreen === 'home';
  const showBackArrow = !isHome && Boolean(onBack);

  return (
    <header
      className={`sticky z-40 bg-white/95 dark:bg-[#0D1520]/95 backdrop-blur-md border-b border-[#E1E7EE] dark:border-slate-800 px-3 sm:px-4 pb-2 sm:pb-2.5 shadow-[0_2px_8px_rgba(30,41,59,0.05)] transition-all ${
        isRealAdmin
          ? 'pt-2 sm:pt-2.5'
          : 'pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.5rem)] sm:pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.625rem)]'
      }`}
      style={{
        top: isRealAdmin ? 'var(--hl-admin-loc-bar-h, 0px)' : 0,
      }}
    >
      <div className="flex items-center justify-between gap-2 max-w-5xl mx-auto">
        {/* Left Side: Back button or App Logo */}
        <div className="flex items-center gap-2.5 min-w-0">
          {showBackArrow ? (
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 -ml-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-slate-700/80 rounded-xl transition-all active:scale-90 flex items-center justify-center cursor-pointer shadow-2xs border border-slate-200/60 dark:border-slate-700/60 shrink-0"
              aria-label="পেছনে যান"
              title="পূর্ববর্তী স্ক্রিনে ফিরে যান"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.3]" />
            </button>
          ) : (
            <div
              onClick={() => {
                if (isEditModeActive) {
                  openHeaderNavModal();
                } else {
                  onNavigate('home');
                }
              }}
              className="flex items-center gap-2 cursor-pointer group shrink-0"
              title={isEditModeActive ? 'হেডার ও লোগো এডিট করতে ক্লিক করুন' : 'Hasib Learn হোম'}
            >
              {navConfig.logoVisible !== false && (
                <HasibLearnLogo variant="icon" size="sm" animated />
              )}
              <div className="leading-tight">
                <span className="font-extrabold text-base tracking-tight text-[#1F2937] dark:text-white font-english inline-flex items-baseline gap-1">
                  {navConfig.appTitleEn && navConfig.appTitleEn.trim() !== 'HasibLearn' && navConfig.appTitleEn.trim() !== 'Hasib Learn' ? (
                    navConfig.appTitleEn
                  ) : (
                    <>
                      <span className="transition-colors duration-200 group-hover:text-[#0A5363] dark:group-hover:text-emerald-300">
                        Hasib
                      </span>
                      <span className="hl-color-flow-text">Learn</span>
                    </>
                  )}
                </span>
                {navConfig.appSubtitleBn && isHome && (
                  <p className="text-[10px] text-slate-500 hidden sm:block leading-none truncate max-w-[200px]">
                    {navConfig.appSubtitleBn}
                  </p>
                )}
              </div>
              {isEditModeActive && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded-md">
                  এডিট
                </span>
              )}
            </div>
          )}

          {titleBn && !isHome && (
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[#1F2937] dark:text-white truncate leading-tight">
                {titleBn}
              </h1>
              {subtitleBn && (
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate leading-tight">
                  {subtitleBn}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Side Actions: Clean, compact layout */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">

          {/* Admin Panel Direct Shortcut (Visible to Admins/Owners) */}
          {isAdmin && currentScreen !== 'admin_panel' && (
            <button
              onClick={() => onNavigate('admin_panel')}
              className="flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl text-xs font-bold shadow-xs hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              title="অ্যাডমিন প্যানেলে যান"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>অ্যাডমিন</span>
            </button>
          )}

          {/* Admin Edit Mode Button (Visible ONLY to Admins) */}
          {isAdmin && (
            <button
              onClick={toggleEditMode}
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                isEditModeActive
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs ring-2 ring-blue-400 animate-pulse'
                  : 'bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700 hover:bg-blue-100'
              }`}
              title={isEditModeActive ? 'এডিট মোড চালু রয়েছে (ক্লিক করে বন্ধ করুন)' : 'এই পেজে অ্যাডমিন এডিট মোড চালু করুন'}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEditModeActive ? 'এডিটিং' : 'এডিট'}</span>
            </button>
          )}

          {/* Notifications Button */}
          {navConfig.showNotifications !== false && (
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="relative p-2 text-[#64748B] dark:text-slate-300 hover:text-[#059669] dark:hover:text-emerald-400 hover:bg-[#F2FBF8] dark:hover:bg-slate-800/80 rounded-xl transition-all duration-200 cursor-pointer active:scale-95 group/bell"
              aria-label="বিজ্ঞপ্তি"
              title="বিজ্ঞপ্তি"
            >
              <Bell className={`w-4.5 h-4.5 transition-transform duration-200 group-hover/bell:scale-110 ${unreadNotificationsCount > 0 ? 'hl-bell-ring text-[#059669] dark:text-emerald-400' : ''}`} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full ring-2 ring-white dark:ring-[#0D1520] flex items-center justify-center leading-none tabular-nums shadow-xs">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          )}

          {/* Profile Avatar Shortcut — Clean Edge-to-Edge Squircle */}
          {navConfig.showProfile !== false && (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="relative w-8 h-8 rounded-xl overflow-hidden border border-emerald-500/40 dark:border-emerald-400/50 hover:border-emerald-500 transition-all cursor-pointer active:scale-95 bg-[#04241B] group shrink-0 shadow-xs"
              aria-label="প্রোফাইল"
              title={user?.name ? `${user.name}-এর প্রোফাইল` : 'প্রোফাইল'}
            >
              {(() => {
                const resolvedAvatar =
                  sanitizeAvatarSrc(user?.photoURL || user?.avatarUrl) ||
                  (user?.gender
                    ? getDefaultAvatarForUser(user.gender, user.uid || user.id || user.rollNumber || user.name)
                    : '');
                return resolvedAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt={user?.name || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center font-bold text-xs">
                    {user?.name ? user.name.charAt(0) : <UserIcon className="w-3.5 h-3.5" />}
                  </div>
                );
              })()}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
