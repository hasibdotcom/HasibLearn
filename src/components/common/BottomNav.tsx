import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Home, BookOpen, Layers, Video, User, Award } from 'lucide-react';
import { BottomNavTab, ScreenType } from '../../types';
import { settingsService } from '../../services/settingsService';
import { translations } from '../../utils/i18n';

import {
  HeaderNavConfig,
  DEFAULT_HEADER_NAV_CONFIG,
} from '../cms/GlobalHeaderNavEditorModal';
import { cmsService } from '../../services/cmsService';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';

interface BottomNavProps {
  currentTab: BottomNavTab;
  currentScreen: ScreenType;
  onTabChange: (tab: BottomNavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  currentScreen,
  onTabChange,
}) => {
  const [lang, setLang] = useState(settingsService.getSettings().language);
  const [navConfig, setNavConfig] = useState<HeaderNavConfig>(() => {
    try {
      const stored = localStorage.getItem('hasiblearn_global_header_nav');
      if (stored) return JSON.parse(stored);
    } catch {}
    return DEFAULT_HEADER_NAV_CONFIG;
  });

  useEffect(() => {
    const unsub = settingsService.subscribe((s) => {
      setLang(s.language);
    });
    try {
      const stored = localStorage.getItem('hasiblearn_global_header_nav');
      if (stored) setNavConfig(JSON.parse(stored));
    } catch {}
    cmsService.getPageConfig('global_header_nav').then((cfg) => {
      if (cfg?.overrides?.headerNavConfig) {
        setNavConfig(cfg.overrides.headerNavConfig);
      }
    });
    return () => unsub();
  }, []);

  const t = translations[lang] || translations.bn;

  // Hide bottom nav on full-screen modes like active exam, splash or auth
  const hideNav = ['splash', 'login', 'signup', 'forgot_password', 'exam'].includes(currentScreen);

  if (hideNav) return null;

  const defaultTabs: { id: BottomNavTab; label: string; icon: React.ElementType; iconName: string; badge?: string }[] = [
    { id: 'home', label: t.nav_home, icon: Home, iconName: 'Home' },
    { id: 'qbank', label: t.nav_qbank, icon: Layers, iconName: 'Layers' },
    { id: 'classes', label: t.nav_classes, icon: Video, iconName: 'Video', badge: t.nav_live_badge },
    { id: 'exam', label: t.nav_exam, icon: Award, iconName: 'Award' },
    { id: 'learn', label: t.nav_learn, icon: BookOpen, iconName: 'BookOpen' },
    { id: 'profile', label: t.nav_profile, icon: User, iconName: 'User' },
  ];

  // Merge with navConfig tabs (only apply labelBn override in Bengali mode)
  const tabs = defaultTabs
    .map((tab) => {
      const override = navConfig.navTabs?.find((nt) => nt.id === tab.id);
      if (override) {
        return {
          ...tab,
          label: lang === 'bn' ? (override.labelBn || tab.label) : tab.label,
          iconName: override.icon || tab.iconName,
          badge: override.badge !== undefined ? override.badge : tab.badge,
          visible: override.visible !== false,
        };
      }
      return { ...tab, visible: true };
    })
    .filter((tab) => tab.visible);

  return (
    <nav
      id="global-bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1520]/95 backdrop-blur-md border-t border-[#E1E7EE] dark:border-slate-800 shadow-[0_-2px_10px_rgba(30,41,59,0.05)]"
      style={{
        paddingBottom: 'var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div className="w-full max-w-[440px] md:max-w-3xl mx-auto px-2 py-1">
        <div className="grid grid-cols-6 gap-0.5 items-center">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`bottom-nav-tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] py-1.5 px-0.5 rounded-xl transition-colors duration-150 active:scale-95 cursor-pointer select-none ${
                  isActive
                    ? 'text-[#059669] dark:text-emerald-400 font-bold'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#1F2937] dark:hover:text-slate-100 font-medium'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-bottom-pill"
                    className="absolute inset-0 bg-[#E6F7F1]/95 dark:bg-emerald-950/60 border border-[#A7F3D0] dark:border-emerald-800/60 rounded-xl shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <div className="relative z-10">
                  <div
                    className={`p-1 rounded-xl transition-transform duration-200 ease-out ${
                      isActive ? 'scale-110 -translate-y-0.5' : ''
                    }`}
                  >
                    <DynamicCmsIcon iconName={tab.iconName} defaultIcon={Icon} className="w-4.5 h-4.5" />
                  </div>
                  {tab.badge && (
                    <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[8px] font-extrabold px-1 rounded-full shadow-xs">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="relative z-10 text-[10px] mt-0.5 tracking-tight truncate max-w-[56px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
