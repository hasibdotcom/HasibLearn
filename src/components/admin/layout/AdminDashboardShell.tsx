import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  HelpCircle,
  ClipboardCheck,
  Trophy,
  Bell,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  BarChart3,
  Settings,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  LogOut,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User as UserIcon,
  Shield,
  GraduationCap,
  Home,
  ArrowLeft,
} from 'lucide-react';
import { AdminEnterpriseModuleId, ScreenType, UserProfile } from '../../../types';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { HasibLearnLogo } from '../../common/HasibLearnLogo';

export interface AdminNavBadgeMap {
  students?: number;
  question_bank?: number;
  exam_management?: number;
  feedback_support?: number;
  admin_security?: number;
}

export interface GlobalSearchCandidate {
  id: string;
  label: string;
  sublabel?: string;
  moduleId: AdminEnterpriseModuleId;
  category: 'module' | 'student' | 'exam';
}

interface AdminDashboardShellProps {
  activeModule: AdminEnterpriseModuleId;
  onSelectModule: (mod: AdminEnterpriseModuleId) => void;
  user: UserProfile | null;
  isOwner: boolean;
  allowedModules: Set<AdminEnterpriseModuleId>;
  badges?: AdminNavBadgeMap;
  searchCandidates?: GlobalSearchCandidate[];
  pendingAlerts?: Array<{ id: string; title: string; detail: string; moduleId: AdminEnterpriseModuleId }>;
  onNavigateApp: (screen: ScreenType) => void;
  onPreviewMode: (mode: 'student') => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

export const ADMIN_MODULES: Array<{
  id: AdminEnterpriseModuleId;
  label: string;
  labelBn: string;
  group: 'core' | 'academics' | 'engagement' | 'system';
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', labelBn: 'ড্যাশবোর্ড ওভারভিউ', group: 'core', icon: LayoutDashboard },
  { id: 'students', label: 'Students', labelBn: 'শিক্ষার্থী ব্যবস্থাপনা', group: 'core', icon: Users },
  { id: 'reports_analytics', label: 'Reports & Analytics', labelBn: 'রিপোর্ট ও এনালিটিক্স', group: 'core', icon: BarChart3 },
  { id: 'study_management', label: 'Study Management', labelBn: 'স্টাডি ও সিলেবাস CMS', group: 'academics', icon: BookOpen },
  { id: 'question_bank', label: 'Question Bank', labelBn: 'প্রশ্ন ব্যাংক স্টুডিও', group: 'academics', icon: HelpCircle },
  { id: 'exam_management', label: 'Exam Management', labelBn: 'পরীক্ষা প্যানেল', group: 'academics', icon: ClipboardCheck },
  { id: 'results_rankings', label: 'Results & Rankings', labelBn: 'ফলাফল ও লিডারবোর্ড', group: 'academics', icon: Trophy },
  { id: 'feedback_support', label: 'Feedback & Support', labelBn: 'অভিযোগ ও সাপোর্ট', group: 'engagement', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', labelBn: 'নোটিফিকেশন ও ব্রডকাস্ট', group: 'engagement', icon: Bell },
  { id: 'advertisements', label: 'Advertisements', labelBn: 'বিজ্ঞাপন ও ব্যানার', group: 'engagement', icon: Megaphone },
  { id: 'admin_security', label: 'Admin & Security', labelBn: 'অ্যাডমিন ও সিকিউরিটি', group: 'system', icon: ShieldCheck },
  { id: 'app_settings', label: 'App Settings', labelBn: 'অ্যাপ সেটিংস ও ব্যাকআপ', group: 'system', icon: Settings },
];

const ADMIN_NAV_GROUPS: Array<{ id: 'core' | 'academics' | 'engagement' | 'system'; labelBn: string }> = [
  { id: 'core', labelBn: 'মূল পরিচালনা' },
  { id: 'academics', labelBn: 'শিক্ষা ও প্রশ্নব্যাংক' },
  { id: 'engagement', labelBn: 'যোগাযোগ ও বিজ্ঞাপন' },
  { id: 'system', labelBn: 'সিস্টেম ও নিয়ন্ত্রণ' },
];

const ADMIN_THEME_KEY = 'hasiblearn_admin_theme_v1';

export const AdminDashboardShell: React.FC<AdminDashboardShellProps> = ({
  activeModule,
  onSelectModule,
  user,
  isOwner,
  allowedModules,
  badges = {},
  searchCandidates = [],
  pendingAlerts = [],
  onNavigateApp,
  onPreviewMode,
  onLogout,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [adminTheme, setAdminTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });

  // Scoped Light/Dark mode: apply to html while inside Admin Dashboard, restore Student theme on exit
  useEffect(() => {
    const root = document.documentElement;
    const isDark = adminTheme === 'dark';
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(ADMIN_THEME_KEY, adminTheme);
    } catch {}
    try {
      const bridge = (window as any)?.HasibSystemBar;
      if (bridge && typeof bridge.setTheme === 'function') {
        bridge.setTheme(isDark, isDark ? '#0F172A' : '#FFFFFF', isDark ? '#0F172A' : '#FFFFFF');
      }
    } catch {}
  }, [adminTheme]);

  useEffect(() => {
    return () => {
      try {
        const studentRaw = localStorage.getItem('hasiblearn_app_settings_v2');
        let restoreDark = false;
        if (studentRaw) {
          const parsed = JSON.parse(studentRaw);
          restoreDark = Boolean(parsed?.darkMode);
        }
        const root = document.documentElement;
        root.classList.toggle('dark', restoreDark);
        root.style.colorScheme = restoreDark ? 'dark' : 'light';
        const bridge = (window as any)?.HasibSystemBar;
        if (bridge && typeof bridge.setTheme === 'function') {
          bridge.setTheme(restoreDark, restoreDark ? '#0D1520' : '#FFFFFF', restoreDark ? '#0D1520' : '#FFFFFF');
        }
      } catch {}
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const visibleModules = useMemo(
    () => ADMIN_MODULES.filter((m) => allowedModules.has(m.id)),
    [allowedModules]
  );

  const activeModuleMeta = useMemo(
    () => ADMIN_MODULES.find((m) => m.id === activeModule) || ADMIN_MODULES[0],
    [activeModule]
  );

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const moduleHits: GlobalSearchCandidate[] = visibleModules
      .filter((m) => m.label.toLowerCase().includes(q) || m.labelBn.toLowerCase().includes(q))
      .map((m) => ({
        id: `mod_${m.id}`,
        label: m.label,
        sublabel: m.labelBn,
        moduleId: m.id,
        category: 'module',
      }));
    const recordHits = searchCandidates
      .filter((c) => allowedModules.has(c.moduleId))
      .filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          (c.sublabel && c.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 8);
    return [...moduleHits, ...recordHits].slice(0, 10);
  }, [globalSearch, visibleModules, searchCandidates, allowedModules]);

  const totalAlertsCount = pendingAlerts.length;

  const renderSidebarNav = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#061316] via-[#0B1E22] to-[#051013] text-slate-100 select-none">
      {/* Brand Block */}
      <div className={`px-4 border-b border-teal-300/[0.09] bg-teal-950/25 flex items-center justify-between gap-2 shrink-0 ${isMobile ? 'pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1rem)] pb-4' : 'py-4'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-0.5 rounded-xl bg-gradient-to-br from-emerald-400/50 via-teal-400/30 to-amber-300/25 shadow-sm shadow-black/40 shrink-0">
            <HasibLearnLogo variant="icon" size="md" animated />
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm tracking-wide text-white whitespace-nowrap font-english">
                  HASIB LEARN
                </span>
              </div>
              <p className="text-[10.5px] font-semibold tracking-wider text-teal-200/75 truncate mt-0.5">
                অ্যাডমিন কন্ট্রোল সেন্টার
              </p>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="p-1.5 rounded-lg text-teal-200/70 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-teal-200/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Grouped Navigation Modules */}
      <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-2.5 py-3 space-y-4">
        {ADMIN_NAV_GROUPS.map((grp) => {
          const groupMods = visibleModules.filter((m) => m.group === grp.id);
          if (groupMods.length === 0) return null;
          return (
            <div key={grp.id} className="space-y-1">
              {(!sidebarCollapsed || isMobile) && (
                <p className="px-3 pb-1 text-[10px] font-bold tracking-wide text-teal-300/60">
                  {grp.labelBn}
                </p>
              )}
              {groupMods.map((mod) => {
                const Icon = mod.icon;
                const isActive = activeModule === mod.id;
                const badgeCount = (badges as Record<string, number | undefined>)[mod.id];

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      onSelectModule(mod.id);
                      if (isMobile) setMobileDrawerOpen(false);
                    }}
                    title={sidebarCollapsed && !isMobile ? `${mod.label} — ${mod.labelBn}` : undefined}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer group ${
                      isActive
                        ? 'bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-950/60 ring-1 ring-emerald-300/35'
                        : 'text-slate-200/85 hover:bg-teal-400/[0.08] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-white/18 text-white shadow-inner'
                            : 'bg-white/[0.04] text-teal-200/75 group-hover:bg-teal-400/15 group-hover:text-emerald-200'
                        }`}
                      >
                        <Icon className="w-[16px] h-[16px] shrink-0" />
                      </div>
                      {(!sidebarCollapsed || isMobile) && (
                        <div className="min-w-0">
                          <span className="block text-[12.5px] font-bold leading-tight truncate">
                            {mod.labelBn}
                          </span>
                          <span
                            className={`block text-[10px] leading-tight truncate mt-0.5 font-english ${
                              isActive ? 'text-emerald-100/85' : 'text-slate-400/90'
                            }`}
                          >
                            {mod.label}
                          </span>
                        </div>
                      )}
                    </div>

                    {(!sidebarCollapsed || isMobile) && badgeCount !== undefined && badgeCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-extrabold rounded-full tabular-nums shrink-0 ${
                          isActive
                            ? 'bg-amber-300 text-teal-950'
                            : 'bg-rose-500 text-white'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Return to App Home Button */}
      <div className="px-2.5 pt-2 pb-1.5 border-t border-teal-300/[0.09] shrink-0">
        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileDrawerOpen(false);
            onNavigateApp('home');
          }}
          title={sidebarCollapsed && !isMobile ? 'অ্যাপের হোম পেজে ফিরুন' : undefined}
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-xl bg-amber-400/12 hover:bg-amber-400 text-amber-200 hover:text-slate-950 border border-amber-300/25 transition-all cursor-pointer font-bold"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && (
            <span className="text-xs truncate">অ্যাপের হোম পেজে ফিরুন</span>
          )}
        </button>
      </div>

      {/* Bottom Admin Role Card */}
      <div className={`px-3 pt-2.5 border-t border-teal-300/[0.09] shrink-0 ${isMobile ? 'pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+1rem)]' : 'pb-3'}`}>
        {!sidebarCollapsed || isMobile ? (
          <div className="p-2.5 rounded-xl bg-gradient-to-r from-teal-900/45 to-emerald-950/35 border border-teal-300/15 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 via-emerald-400 to-teal-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Admin'}</p>
              <p className="text-[10px] font-medium text-amber-200/90 truncate flex items-center gap-1">
                <Shield className="w-2.5 h-2.5 shrink-0" />
                <span>{isOwner ? 'Primary Super Admin' : 'Admin Team'}</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 via-emerald-400 to-teal-500 text-slate-950 font-black text-xs flex items-center justify-center shadow-xs">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-0 w-full bg-[#F2F6F5] dark:bg-[#071012] text-slate-900 dark:text-slate-100 flex overflow-hidden">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-full border-r border-teal-950/20 dark:border-teal-400/10 transition-all duration-200 z-40 ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Slide-in Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-2xl border-r border-slate-800">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Top Utility Header */}
        <header className="shrink-0 relative z-30 bg-white/95 dark:bg-[#0B171A]/95 border-b border-teal-900/[0.08] dark:border-teal-400/10 px-3 sm:px-5 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.625rem)] pb-2.5 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_1px_12px_rgba(7,19,22,0.04)]">
          {/* Left: Mobile drawer button + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60 cursor-pointer shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                <span className="hidden sm:inline font-english font-medium">Hasib Learn Admin</span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
                <span className="font-semibold text-teal-700 dark:text-emerald-300 font-english truncate">
                  {activeModuleMeta.label}
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#0B2326] dark:text-white truncate tracking-tight">
                {activeModuleMeta.labelBn}
              </h1>
            </div>
          </div>

          {/* Center: Global Search */}
          <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-teal-600/70 dark:text-teal-300/70 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                placeholder="মডিউল, শিক্ষার্থী, রোল বা পরীক্ষা খুঁজুন..."
                className="w-full pl-9 pr-8 py-2 bg-[#F2F7F6] dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchFocused && globalSearch.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50">
                {searchResults.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">কোনো ফলাফল পাওয়া যায়নি।</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                    {searchResults.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => {
                          onSelectModule(hit.moduleId);
                          setSearchFocused(false);
                          setGlobalSearch('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {hit.label}
                          </p>
                          {hit.sublabel && (
                            <p className="text-[11px] text-slate-500 truncate">{hit.sublabel}</p>
                          )}
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0 whitespace-nowrap uppercase">
                          {hit.category}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Return to App Home (Always visible on mobile & desktop) */}
            <button
              type="button"
              onClick={() => onNavigateApp('home')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="অ্যাপের হোম পেজে ফিরে যান"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>অ্যাপ হোম</span>
            </button>

            {/* Preview Switcher (Student Only) */}
            <div className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onPreviewMode('student')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>শিক্ষার্থী প্রিভিউ</span>
              </button>
            </div>

            {/* Scoped Admin Theme Toggle */}
            <button
              type="button"
              onClick={() => setAdminTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-amber-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
              title={adminTheme === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
            >
              {adminTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                title="অ্যাডমিন বিজ্ঞপ্তি ও কিউ"
              >
                <Bell className="w-4 h-4" />
                {totalAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                    {totalAlertsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      অ্যাকশন কিউ ও বিজ্ঞপ্তি
                    </span>
                    <span className="text-[10px] font-bold text-indigo-600 tabular-nums">
                      {totalAlertsCount} টি আইটেম
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {pendingAlerts.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        কোনো পেন্ডিং অ্যাকশন নেই।
                      </p>
                    ) : (
                      pendingAlerts.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectModule(item.moduleId);
                            setNotifOpen(false);
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.detail}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden sm:block text-left max-w-[120px]">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {user?.name || 'Admin'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {isOwner ? 'Owner' : 'Admin'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user?.name || 'Admin'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email || ''}</p>
                    <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                      <Shield className="w-3 h-3" />
                      {isOwner ? 'Primary Owner' : 'Authorized Admin'}
                    </span>
                  </div>
                  <div className="p-1.5 space-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onNavigateApp('home');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 font-bold cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>অ্যাপের হোম পেজে ফিরুন</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileModalOpen(true);
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>অ্যাডমিন প্রোফাইল</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onPreviewMode('student');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer xl:hidden"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>শিক্ষার্থী প্রিভিউ</span>
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>সিকিউর লগআউট</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="hl-admin-workspace flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5 lg:p-6 pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+2.75rem)] max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Admin Profile Modal */}
      <AdaptiveModalPortal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        baseZIndex={80}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">অ্যাডমিন অ্যাকাউন্ট তথ্য</h3>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              {user?.photoURL || user?.avatarUrl ? (
                <img
                  src={user.photoURL || user.avatarUrl}
                  alt={user?.name || 'Admin'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white text-lg font-bold flex items-center justify-center shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{user?.name || 'Admin'}</p>
                <p className="text-slate-500 truncate">{user?.email || 'N/A'}</p>
                {user?.rollNumber && (
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    স্থায়ী রোল (অপরিবর্তনীয়): {user.rollNumber}
                  </span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-[10px] text-slate-400 block">অ্যাক্সেস লেভেল</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {isOwner ? 'Primary Owner' : 'Authorized Admin'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-[10px] text-slate-400 block">সেশন স্ট্যাটাস</span>
                <span className="font-bold text-emerald-600">Verified & Active</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setProfileModalOpen(false);
                onNavigateApp('profile');
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              প্রোফাইল সম্পাদনা করুন
            </button>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      </AdaptiveModalPortal>
    </div>
  );
};
