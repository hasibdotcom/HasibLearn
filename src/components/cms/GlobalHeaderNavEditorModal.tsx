import React, { useState, useEffect } from 'react';
import {
  Save,
  CheckCircle2,
  Sliders,
  BookOpen,
  Layers,
  Video,
  Award,
  User,
  Crown,
  Bell,
  Settings,
  Flame,
  RotateCcw,
  Eye,
  EyeOff,
  Navigation,
} from 'lucide-react';
import { UniversalModal } from '../common/UniversalModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { SAFE_CMS_ICON_NAMES, DynamicCmsIcon } from './DynamicCmsIcon';

export interface HeaderNavConfig {
  appTitleBn: string;
  appTitleEn: string;
  appSubtitleBn: string;
  logoIcon: string;
  logoVisible: boolean;
  showProBadge: boolean;
  showStreak: boolean;
  showNotifications: boolean;
  showSettings: boolean;
  showProfile: boolean;
  footerTextBn?: string;
  navTabs: {
    id: string;
    labelBn: string;
    icon: string;
    badge?: string;
    visible: boolean;
  }[];
}

export const DEFAULT_HEADER_NAV_CONFIG: HeaderNavConfig = {
  appTitleBn: 'হাসিব লার্ন',
  appTitleEn: 'Hasib Learn',
  appSubtitleBn: 'স্মার্ট প্রস্তুতি ও অনলাইন পরীক্ষা প্ল্যাটফর্ম',
  logoIcon: 'BookOpen',
  logoVisible: true,
  showProBadge: true,
  showStreak: true,
  showNotifications: true,
  showSettings: true,
  showProfile: true,
  footerTextBn: '© ২০২৬ Hasib Learn. সর্বস্বত্ব সংরক্ষিত।',
  navTabs: [
    { id: 'home', labelBn: 'হোম', icon: 'Home', visible: true },
    { id: 'qbank', labelBn: 'প্রশ্নব্যাংক', icon: 'Layers', visible: true },
    { id: 'classes', labelBn: 'ক্লাস ও কোর্স', icon: 'Video', badge: 'LIVE', visible: true },
    { id: 'exam', labelBn: 'পরীক্ষা', icon: 'Award', visible: true },
    { id: 'learn', labelBn: 'পড়ালেখা', icon: 'BookOpen', visible: true },
    { id: 'profile', labelBn: 'প্রোফাইল', icon: 'User', visible: true },
  ],
};

interface GlobalHeaderNavEditorModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const GlobalHeaderNavEditorModal: React.FC<GlobalHeaderNavEditorModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { isHeaderNavModalOpen, closeHeaderNavModal, triggerRefresh } = useAdminEdit();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isHeaderNavModalOpen;
  const onClose = propOnClose || closeHeaderNavModal;

  const [config, setConfig] = useState<HeaderNavConfig>(DEFAULT_HEADER_NAV_CONFIG);
  const [activeTab, setActiveTab] = useState<'branding' | 'header_actions' | 'bottom_nav' | 'footer'>('branding');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  const loadConfig = async () => {
    try {
      // 1. From local cache
      const stored = localStorage.getItem('hasiblearn_global_header_nav');
      if (stored) {
        setConfig(JSON.parse(stored));
      }

      // 2. From server CMS
      const pageConfig = await cmsService.getPageConfig('global_header_nav');
      if (pageConfig?.overrides?.headerNavConfig) {
        setConfig(pageConfig.overrides.headerNavConfig);
      }
    } catch {}
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSuccessMsg(null);

    // Save to localStorage
    try {
      localStorage.setItem('hasiblearn_global_header_nav', JSON.stringify(config));
    } catch {}

    // Save to CMS server
    try {
      await cmsService.savePageOverride('global_header_nav', 'headerNavConfig', config, {
        pageKey: 'global_header_nav',
        pageTitleBn: 'হেডার ও ন্যাভিগেশন কনফিগারেশন',
        pageType: 'system',
      });
    } catch (err) {
      console.warn('CMS save warning:', err);
    }

    setIsSaving(false);
    setSuccessMsg('হেডার ও ন্যাভিগেশন কনফিগারেশন সংরক্ষিত হয়েছে!');
    triggerRefresh();

    setTimeout(() => {
      setSuccessMsg(null);
      onClose();
    }, 1200);
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_HEADER_NAV_CONFIG);
    try {
      localStorage.removeItem('hasiblearn_global_header_nav');
    } catch {}
    setSuccessMsg('ডিফল্ট কনফিগারেশনে ফিরিয়ে নেওয়া হয়েছে!');
    setTimeout(() => setSuccessMsg(null), 2000);
  };

  const updateNavTab = (index: number, updates: Partial<HeaderNavConfig['navTabs'][0]>) => {
    const updated = [...config.navTabs];
    updated[index] = { ...updated[index], ...updates };
    setConfig({ ...config, navTabs: updated });
  };

  if (!isOpen) return null;

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title="হেডার ও ন্যাভিগেশন এডিটর"
      maxWidth="xl"
    >
      <div className="space-y-5 font-hind text-slate-800 dark:text-slate-100">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'branding'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>লোগো ও শিরোনাম</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('header_actions')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'header_actions'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>হেডার অ্যাকশন</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bottom_nav')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'bottom_nav'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>বটম ন্যাভিগেশন</span>
          </button>
        </div>

        {/* Feedback Banner */}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: BRANDING */}
        {activeTab === 'branding' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* App Title En */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-xs font-bold">অ্যাপের নাম (English Branding)</label>
                <input
                  type="text"
                  value={config.appTitleEn}
                  onChange={(e) => setConfig({ ...config, appTitleEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold font-english"
                  placeholder="Hasib Learn"
                />
              </div>

              {/* App Title Bn */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-xs font-bold">অ্যাপের নাম (বাংলা)</label>
                <input
                  type="text"
                  value={config.appTitleBn}
                  onChange={(e) => setConfig({ ...config, appTitleBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  placeholder="হাসিব লার্ন"
                />
              </div>

              {/* Subtitle Bn */}
              <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-xs font-bold">ট্যাগলাইন / সাবটাইটেল (বাংলা)</label>
                <input
                  type="text"
                  value={config.appSubtitleBn}
                  onChange={(e) => setConfig({ ...config, appSubtitleBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  placeholder="স্মার্ট প্রস্তুতি ও অনলাইন পরীক্ষা প্ল্যাটফর্ম"
                />
              </div>

              {/* Logo Icon & Visibility */}
              <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold">ব্র্যান্ড লোগো আইকন</label>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, logoVisible: !config.logoVisible })}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      config.logoVisible
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {config.logoVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{config.logoVisible ? 'লোগো দৃশ্যমান' : 'লোগো লুকানো'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
                  {SAFE_CMS_ICON_NAMES.slice(0, 24).map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setConfig({ ...config, logoIcon: iconName })}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        config.logoIcon === iconName
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <DynamicCmsIcon iconName={iconName} className="w-4 h-4" />
                      <span>{iconName}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HEADER ACTIONS */}
        {activeTab === 'header_actions' && (
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-500">হেডারে কোন কোন অ্যাকশন বাটন দৃশ্যমান থাকবে:</span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'showProBadge', label: 'PRO / প্রিমিয়াম ব্যাজ', icon: Crown, desc: 'ইউজার প্রিমিয়ামে যাওয়ার শর্টকাট' },
                { key: 'showStreak', label: 'দৈনিক স্ট্রিক ফ্ল্যাম', icon: Flame, desc: 'ধারাবাহিক পড়ার দিন সংখ্যা' },
                { key: 'showNotifications', label: 'বিজ্ঞপ্তি বেল আইকন', icon: Bell, desc: 'নোটিফিকেশন ড্রপডাউন' },
                { key: 'showSettings', label: 'সেটিংস গিয়ার আইকন', icon: Settings, desc: 'অ্যাপ সেটিংস পেইজ' },
                { key: 'showProfile', label: 'প্রোফাইল অ্যাভাটার', icon: User, desc: 'ইউজার প্রোফাইল পিকচার' },
              ].map((item) => {
                const isEnabled = (config as any)[item.key];
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    onClick={() => setConfig({ ...config, [item.key]: !isEnabled })}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border-2 transition-all cursor-pointer select-none active:scale-95 ${
                      isEnabled
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2 rounded-xl text-white ${isEnabled ? 'bg-blue-600' : 'bg-slate-400'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold truncate">{item.label}</div>
                        <div className="text-[10px] text-slate-400">{item.desc}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {isEnabled ? 'সক্রিয়' : 'লুকানো'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: BOTTOM NAVIGATION TABS */}
        {activeTab === 'bottom_nav' && (
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-500">বটম ন্যাভিগেশন বার ট্যাব কনফিগারেশন:</span>

            <div className="space-y-2.5">
              {config.navTabs.map((tab, idx) => (
                <div
                  key={tab.id}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <DynamicCmsIcon iconName={tab.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <input
                        type="text"
                        value={tab.labelBn}
                        onChange={(e) => updateNavTab(idx, { labelBn: e.target.value })}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        placeholder="ট্যাবের নাম"
                      />
                      <span className="text-[10px] text-slate-400 font-mono ml-1.5">ID: {tab.id}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateNavTab(idx, { visible: !tab.visible })}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        tab.visible
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {tab.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{tab.visible ? 'দৃশ্যমান' : 'লুকানো'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Buttons: Save, Reset & Close */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ডিফল্টে রিসেট</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isSaving ? (
                <span>সংরক্ষণ হচ্ছে...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>সংরক্ষণ ও কার্যকর করুন</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </UniversalModal>
  );
};
