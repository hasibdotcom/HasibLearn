import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Globe,
  Bell,
  Wifi,
  Type,
  Info,
  LogOut,
  Shield,
  HelpCircle,
  ChevronRight,
  HardDrive,
  Trash2,
  Lock,
  User as UserIcon,
  Download,
  MessageSquare,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Copy,
  Check,
  Target,
  Eye,
  RotateCcw,
  Laptop,
  KeyRound,
  CalendarCheck,
  BookOpen,
  Mail,
  Phone,
  Calendar,
  Edit3,
  Glasses,
  Focus,
  Volume2,
  Save,
  Vibrate,
  Activity,
  FileDown,
  Plus,
  Loader2,
  ExternalLink,
  Share2,
  Send,
  Youtube,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  MessageCircle,
  ChevronUp,
  ChevronDown,
  EyeOff,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { sanitizeAvatarSrc, getDefaultAvatarForUser } from '../../constants/defaultAvatars';
import { Button } from '../common/Button';
import { authService } from '../../services/authService';
import { liveUpdateService } from '../../services/liveUpdateService';
import {
  settingsService,
  AppSettings,
  AppFontSize,
  SocialMediaLink,
  SocialPlatform,
  AppGlobalConfig,
} from '../../services/settingsService';
import { getTranslation } from '../../utils/i18n';
import { ALL_WORLD_LANGUAGES } from '../../utils/languagesData';

// Modals
import { ChangePasswordModal } from './settings/ChangePasswordModal';
import { ProfileSettingsModal } from './settings/ProfileSettingsModal';
import { NotificationSettingsModal } from './settings/NotificationSettingsModal';
import { OfflineDownloadsModal } from './settings/OfflineDownloadsModal';
import { FeedbackModal } from './settings/FeedbackModal';
import { HelpSupportModal } from './settings/HelpSupportModal';
import { PrivacyPolicyModal } from './settings/PrivacyPolicyModal';
import { AboutModal } from './settings/AboutModal';
import { LanguageSelectModal } from './settings/LanguageSelectModal';
import { StudyPreferencesModal } from './settings/StudyPreferencesModal';
import { PrivacySettingsModal } from './settings/PrivacySettingsModal';
import { AccountActivityModal } from './settings/AccountActivityModal';
import { ResetSettingsModal } from './settings/ResetSettingsModal';
import { ChangePhoneNumberModal } from './settings/ChangePhoneNumberModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { useAdminEdit } from '../../context/AdminEditContext';
import { EditableElement } from '../cms/EditableElement';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

const SOCIAL_PLATFORM_OPTIONS: Array<{
  value: SocialPlatform;
  label: string;
  colorClass: string;
}> = [
  { value: 'facebook', label: 'Facebook', colorClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400' },
  { value: 'youtube', label: 'YouTube', colorClass: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
  { value: 'telegram', label: 'Telegram', colorClass: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400' },
  { value: 'whatsapp', label: 'WhatsApp', colorClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
  { value: 'messenger', label: 'Messenger', colorClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' },
  { value: 'instagram', label: 'Instagram', colorClass: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400' },
  { value: 'tiktok', label: 'TikTok', colorClass: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
  { value: 'linkedin', label: 'LinkedIn', colorClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' },
  { value: 'twitter', label: 'X (Twitter)', colorClass: 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white' },
  { value: 'website', label: 'Website', colorClass: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400' },
];

function renderSocialPlatformIcon(platform: SocialPlatform) {
  switch (platform) {
    case 'facebook':
      return <Facebook className="w-4 h-4" />;
    case 'youtube':
      return <Youtube className="w-4 h-4" />;
    case 'instagram':
      return <Instagram className="w-4 h-4" />;
    case 'telegram':
      return <Send className="w-4 h-4" />;
    case 'whatsapp':
    case 'messenger':
      return <MessageCircle className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    case 'twitter':
      return <Twitter className="w-4 h-4" />;
    case 'tiktok':
      return <Share2 className="w-4 h-4" />;
    case 'website':
    default:
      return <Globe className="w-4 h-4" />;
  }
}

function normalizeSocialUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

interface SettingsScreenProps {
  currentUser?: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onLogout: () => void;
  onUpdateUser?: (updated: UserProfile) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  currentUser,
  onNavigate,
  onLogout,
  onUpdateUser,
}) => {
  const { elements, isEditModeActive } = useEditablePage(
    {
      pageKey: 'settings',
      pageTitleBn: 'অ্যাপ সেটিংস ও একাউন্ট',
      pageType: 'settings',
    },
    {
      pageTitleBn: 'অ্যাপ সেটিংস ও একাউন্ট',
      pageType: 'settings',
    }
  );
  const { isAdmin, toggleEditMode } = useAdminEdit();

  const getCmsText = (key: string, defaultTitle: string, defaultSubtitle = '') => {
    const el = elements.find((e) => e.elementKey === key);
    return {
      elem: el,
      title: el?.titleBn || defaultTitle,
      subtitle: el?.subtitleBn ?? defaultSubtitle,
    };
  };

  // Settings service state
  const [settings, setSettings] = useState<AppSettings>(settingsService.getSettings());
  const [globalConfig, setGlobalConfig] = useState<AppGlobalConfig>(() =>
    settingsService.getAppGlobalConfigSync()
  );
  const [showAdminConfigStudio, setShowAdminConfigStudio] = useState(false);
  const [adminConfigDraft, setAdminConfigDraft] = useState<AppGlobalConfig>(() =>
    settingsService.getAppGlobalConfigSync()
  );
  const [applyDefaultsToCurrent, setApplyDefaultsToCurrent] = useState(true);
  const [isSavingAdminConfig, setIsSavingAdminConfig] = useState(false);
  const [adminConfigError, setAdminConfigError] = useState<string | null>(null);
  const [cacheSize, setCacheSize] = useState<string>(() => settingsService.getCacheUsageEstimate());
  const [downloadsCount, setDownloadsCount] = useState<number>(0);

  // Modal Visibility States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPhoneChangeModal, setShowPhoneChangeModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showDownloadsModal, setShowDownloadsModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showStudyModal, setShowStudyModal] = useState(false);
  const [showPrivacySettingsModal, setShowPrivacySettingsModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  // Interaction States
  const [showClearCacheConfirm, setShowClearCacheConfirm] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [rollCopied, setRollCopied] = useState(false);

  // Social Media Links & Admin CRUD States
  const [socialLinks, setSocialLinks] = useState<SocialMediaLink[]>(() => settingsService.getSocialLinksSync());
  const [isManagingSocial, setIsManagingSocial] = useState(false);
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);
  const [socialForm, setSocialForm] = useState<{
    platform: SocialPlatform;
    labelBn: string;
    handleOrDescBn: string;
    url: string;
    enabled: boolean;
  }>({
    platform: 'facebook',
    labelBn: '',
    handleOrDescBn: '',
    url: '',
    enabled: true,
  });
  const [socialBusy, setSocialBusy] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);
  const [pendingDeleteSocialId, setPendingDeleteSocialId] = useState<string | null>(null);

  // Subscribe to settings, global app config & social links changes
  useEffect(() => {
    const unsub = settingsService.subscribe((updated) => {
      setSettings(updated);
    });
    const unsubGlobal = settingsService.subscribeAppGlobalConfig((cfg) => {
      setGlobalConfig(cfg);
      setAdminConfigDraft(cfg);
    });
    const unsubSocial = settingsService.subscribeSocialLinks((links) => {
      setSocialLinks(links);
    });
    setCacheSize(settingsService.getCacheUsageEstimate());
    setDownloadsCount(settingsService.getDownloads().length);
    settingsService.fetchSocialLinks().catch(() => {});
    settingsService.fetchAppGlobalConfig().catch(() => {});

    return () => {
      unsub();
      unsubGlobal();
      unsubSocial();
    };
  }, [currentUser?.id, currentUser?.email]);

  const handleSaveAdminGlobalConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSavingAdminConfig) return;
    setIsSavingAdminConfig(true);
    setAdminConfigError(null);
    const res = await settingsService.saveAppGlobalConfigAdmin(adminConfigDraft, applyDefaultsToCurrent);
    setIsSavingAdminConfig(false);
    if (!res.success) {
      setAdminConfigError(res.error || 'সংরক্ষণ করতে সমস্যা হয়েছে।');
      return;
    }
    setShowAdminConfigStudio(false);
    showToast('অ্যাডমিন গ্লোবাল সেটিংস সফলভাবে সংরক্ষিত হয়েছে');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const t = (key: any): string => getTranslation(key, settings.language);

  const rollNumber = currentUser?.rollNumber || '';
  const registeredEmail = currentUser?.email || 'যুক্ত করা নেই';
  const registeredPhone = currentUser?.phone || currentUser?.phoneNumber || 'যুক্ত করা নেই';

  // Format creation date safely in Bengali
  const formattedCreationDate = (() => {
    const rawDate = currentUser?.createdAt || currentUser?.joinedDate;
    if (!rawDate) return 'অজানা';
    try {
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) return rawDate;
      return d.toLocaleDateString('bn-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return rawDate;
    }
  })();

  const currentLangObj = ALL_WORLD_LANGUAGES.find((l) => l.code === settings.language) || {
    code: settings.language,
    name: 'Bengali',
    nativeName: 'বাংলা',
    flag: '🇧🇩',
  };

  // Roll copy
  const handleCopyRoll = () => {
    if (!rollNumber) return;
    navigator.clipboard.writeText(rollNumber);
    setRollCopied(true);
    showToast(`স্থায়ী রোল নম্বর ${rollNumber} কপি হয়েছে`);
    setTimeout(() => setRollCopied(false), 2000);
  };

  // Dark Mode Toggle
  const handleToggleDarkMode = (enabled: boolean) => {
    settingsService.setDarkMode(enabled);
    showToast(enabled ? 'ডার্ক মোড সক্রিয় করা হয়েছে' : 'লাইট মোড সক্রিয় করা হয়েছে');
  };

  // Language Select
  const handleSelectLanguage = (code: string) => {
    settingsService.setLanguage(code);
    const langName = ALL_WORLD_LANGUAGES.find((l) => l.code === code)?.nativeName || code;
    showToast(`ভাষা পরিবর্তন করা হয়েছে: ${langName}`);
  };

  // Font Size Toggle
  const handleSelectFontSize = (size: AppFontSize) => {
    settingsService.setFontSize(size);
    const label = size === 'small' ? 'ছোট' : size === 'large' ? 'বড়' : 'স্বাভাবিক';
    showToast(`লেখার সাইজ (${label}) সক্রিয় হয়েছে`);
  };

  // Clear Cache Action
  const handleClearCache = async () => {
    try {
      setIsClearingCache(true);
      await new Promise((r) => setTimeout(r, 600));
      const res = settingsService.clearCache();
      setCacheSize(settingsService.getCacheUsageEstimate());
      setShowClearCacheConfirm(false);
      showToast(`ক্যাশ মেমোরি সাফ হয়েছে (${res.freedMB})`);
    } catch {
      showToast('ক্যাশ পরিষ্কার সম্পন্ন হয়েছে');
    } finally {
      setIsClearingCache(false);
    }
  };

  // Trigger Password Reset flow -> Navigate to forgot_password screen so user can apply with their chosen method
  const handleTriggerResetFlow = () => {
    onNavigate('forgot_password');
  };

  // Check update
  const handleCheckUpdate = async () => {
    try {
      setIsCheckingUpdate(true);
      setUpdateMessage(null);
      const res = await settingsService.checkForUpdates();
      setUpdateMessage(res.releaseNotes || 'আপনি সর্বশেষ ভার্সন ব্যবহার করছেন।');
      if (res.hasWebUpdate) {
        setTimeout(() => {
          liveUpdateService.applyLatestWebBuild(res.webBuildId);
        }, 900);
      } else {
        setTimeout(() => setUpdateMessage(null), 5000);
      }
    } catch {
      setUpdateMessage('আপডেট চেক করা সম্ভব হয়নি');
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  // Social Media Links Admin CRUD handlers
  const resetSocialForm = () => {
    setEditingSocialId(null);
    setSocialForm({
      platform: 'facebook',
      labelBn: '',
      handleOrDescBn: '',
      url: '',
      enabled: true,
    });
    setSocialError(null);
  };

  const persistSocialLinks = async (nextLinks: SocialMediaLink[], successMsg: string) => {
    setSocialBusy(true);
    setSocialError(null);
    const normalized = nextLinks.map((item, idx) => ({ ...item, order: idx + 1 }));
    const res = await settingsService.saveSocialLinksAdmin(normalized);
    setSocialBusy(false);
    if (!res.success) {
      setSocialError(res.error || 'সংরক্ষণ ব্যর্থ হয়েছে।');
      return false;
    }
    showToast(successMsg);
    return true;
  };

  const handleSaveSocialLinkForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSocialError(null);

    const cleanLabel = socialForm.labelBn.trim();
    const cleanUrl = normalizeSocialUrl(socialForm.url);

    if (!cleanLabel) {
      setSocialError('প্ল্যাটফর্মের নাম বা শিরোনাম লিখুন।');
      return;
    }
    if (!cleanUrl || (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://'))) {
      setSocialError('সঠিক URL লিংক প্রদান করুন (যেমন: https://facebook.com/...)।');
      return;
    }

    let nextLinks: SocialMediaLink[];
    if (editingSocialId) {
      nextLinks = socialLinks.map((item) =>
        item.id === editingSocialId
          ? {
              ...item,
              platform: socialForm.platform,
              labelBn: cleanLabel,
              handleOrDescBn: socialForm.handleOrDescBn.trim(),
              url: cleanUrl,
              enabled: socialForm.enabled,
            }
          : item
      );
    } else {
      const newLink: SocialMediaLink = {
        id: `soc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        platform: socialForm.platform,
        labelBn: cleanLabel,
        handleOrDescBn: socialForm.handleOrDescBn.trim(),
        url: cleanUrl,
        enabled: socialForm.enabled,
        order: socialLinks.length + 1,
      };
      nextLinks = [...socialLinks, newLink];
    }

    const ok = await persistSocialLinks(
      nextLinks,
      editingSocialId ? 'সামাজিক যোগাযোগ লিংক আপডেট হয়েছে' : 'নতুন সামাজিক যোগাযোগ লিংক যুক্ত হয়েছে'
    );
    if (ok) {
      resetSocialForm();
    }
  };

  const handleToggleSocialEnabled = async (id: string) => {
    if (!isAdmin || socialBusy) return;
    const nextLinks = socialLinks.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    );
    await persistSocialLinks(nextLinks, 'দৃশ্যমানতা পরিবর্তন করা হয়েছে');
  };

  const handleMoveSocialLink = async (id: string, dir: 'up' | 'down') => {
    if (!isAdmin || socialBusy) return;
    const idx = socialLinks.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= socialLinks.length) return;
    const copy = [...socialLinks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await persistSocialLinks(copy, 'ক্রম আপডেট হয়েছে');
  };

  const handleDeleteSocialLink = async (id: string) => {
    if (!isAdmin || socialBusy) return;
    const nextLinks = socialLinks.filter((item) => item.id !== id);
    const ok = await persistSocialLinks(nextLinks, 'লিংক মুছে ফেলা হয়েছে');
    if (ok) {
      setPendingDeleteSocialId(null);
      if (editingSocialId === id) resetSocialForm();
    }
  };

  // Export Safe JSON Backup
  const handleExportDataBackup = () => {
    const res = settingsService.exportUserBackup(currentUser);
    if (res.success) {
      showToast('অ্যাকাউন্ট ও পড়াশোনার ডাটা ব্যাকআপ ডাউনলোড হয়েছে');
    } else {
      showToast('ডাটা ব্যাকআপ ডাউনলোড করা যায়নি');
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await authService.logout();
      onLogout();
    } catch {
      onLogout();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0C1222] pb-24 transition-colors duration-200">
      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[150] bg-slate-900/90 dark:bg-white/95 text-white dark:text-slate-900 px-4 py-2 rounded-full text-xs font-bold shadow-xl flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-[#131C31] border-b border-slate-200 dark:border-[#27354F] px-4 py-3 sticky top-0 z-30 shadow-2xs transition-colors">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <EditableElement
            elementKey="settings_page_header"
            titleBn={getCmsText('settings_page_header', t('settings_title'), t('settings_subtitle')).title}
            type="text"
            initialData={
              getCmsText('settings_page_header', t('settings_title'), t('settings_subtitle')).elem || {
                elementKey: 'settings_page_header',
                titleBn: t('settings_title'),
                subtitleBn: t('settings_subtitle'),
              }
            }
            disableDirectClick={!isEditModeActive}
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                <SettingsIcon className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {getCmsText('settings_page_header', t('settings_title')).title}
                </h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                  {getCmsText('settings_page_header', t('settings_title'), t('settings_subtitle')).subtitle}
                </p>
              </div>
            </div>
          </EditableElement>
          <button
            onClick={() => onNavigate('home')}
            className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
          >
            {t('back')}
          </button>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 pt-3 pb-8 space-y-3">
        {/* ========================================================
            ADMIN-ONLY SETTINGS CONTROL STUDIO (Strictly hidden from students & preview mode)
           ======================================================== */}
        {isAdmin && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-teal-50/70 to-emerald-50/90 dark:from-[#071E24] dark:via-[#09242B] dark:to-[#061A20] border border-emerald-200/90 dark:border-emerald-500/35 shadow-2xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h3 className="text-xs font-extrabold text-emerald-950 dark:text-white">
                    অ্যাডমিন সেটিংস কন্ট্রোল (সবকিছু এডিট করুন)
                  </h3>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                  সেটিংসের শিরোনাম, বিবরণ, সাপোর্ট তথ্য, ভার্সন ও ডিফল্ট কনফিগারেশন পরিবর্তন করুন। (স্থায়ী রোল অপরিবর্তনযোগ্য)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleEditMode}
                  className={`text-[10.5px] font-bold px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1 ${
                    isEditModeActive
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-[#131C31] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <Edit3 className="w-3 h-3" />
                  <span>{isEditModeActive ? 'সারি/কার্ড এডিট চালু ✓' : 'সব সারি/কার্ড এডিট'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdminConfigDraft(settingsService.getAppGlobalConfigSync());
                    setAdminConfigError(null);
                    setShowAdminConfigStudio((v) => !v);
                  }}
                  className="text-[10.5px] font-bold px-2.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <SettingsIcon className="w-3 h-3" />
                  <span>{showAdminConfigStudio ? 'প্যানেল বন্ধ করুন' : 'গ্লোবাল তথ্য ও ডিফল্ট'}</span>
                </button>
              </div>
            </div>

            {showAdminConfigStudio && (
              <form
                onSubmit={handleSaveAdminGlobalConfig}
                className="pt-2.5 border-t border-emerald-200/70 dark:border-emerald-500/25 space-y-3 text-xs"
              >
                {adminConfigError && (
                  <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[11px] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{adminConfigError}</span>
                  </div>
                )}

                {/* App Identity & Version */}
                <div className="p-2.5 rounded-xl bg-white/90 dark:bg-[#131C31]/90 border border-emerald-100 dark:border-[#27354F] space-y-2">
                  <div className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    ১. অ্যাপ পরিচিতি ও ভার্সন
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">অ্যাপের নাম</label>
                      <input
                        type="text"
                        value={adminConfigDraft.appName}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appName: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">অ্যাপ ভার্সন</label>
                      <input
                        type="text"
                        value={adminConfigDraft.appVersion}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appVersion: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ট্যাগলাইন</label>
                    <input
                      type="text"
                      value={adminConfigDraft.appTaglineBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appTaglineBn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">রিলিজ নোট / আপডেট বার্তা</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.releaseNotesBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, releaseNotesBn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Support & Hotline */}
                <div className="p-2.5 rounded-xl bg-white/90 dark:bg-[#131C31]/90 border border-blue-100 dark:border-[#27354F] space-y-2">
                  <div className="text-[11px] font-extrabold text-blue-700 dark:text-sky-300">
                    ২. সাহায্য ও সাপোর্ট তথ্য
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">হটলাইন নম্বর</label>
                      <input
                        type="text"
                        value={adminConfigDraft.supportPhone}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportPhone: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">সাপোর্ট ইমেইল</label>
                      <input
                        type="text"
                        value={adminConfigDraft.supportEmail}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportEmail: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">সাপোর্ট সময়সূচি</label>
                    <input
                      type="text"
                      value={adminConfigDraft.supportHoursBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportHoursBn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* About & Privacy Text */}
                <div className="p-2.5 rounded-xl bg-white/90 dark:bg-[#131C31]/90 border border-blue-100 dark:border-[#27354F] space-y-2">
                  <div className="text-[11px] font-extrabold text-blue-700 dark:text-sky-300">
                    ৩. About ও প্রাইভেসি নীতি টেক্সট
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ভিশন শিরোনাম</label>
                      <input
                        type="text"
                        value={adminConfigDraft.aboutVisionTitleBn}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutVisionTitleBn: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ফুটার কপিরাইট</label>
                      <input
                        type="text"
                        value={adminConfigDraft.aboutFooterBn}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutFooterBn: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">আমাদের ভিশন বিবরণ</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.aboutVisionBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutVisionBn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">প্রাইভেসি নিরাপত্তা বার্তা</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.privacyBadgeBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, privacyBadgeBn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Global Default App Preferences */}
                <div className="p-2.5 rounded-xl bg-white/90 dark:bg-[#131C31]/90 border border-blue-100 dark:border-[#27354F] space-y-2">
                  <div className="text-[11px] font-extrabold text-blue-700 dark:text-sky-300">
                    ৪. গ্লোবাল ডিফল্ট প্রিফারেন্স (রিসেট ও নতুন সেশনের জন্য)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.darkMode}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, darkMode: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">ডিফল্ট ডার্ক মোড</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.wifiOnlyPdf}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, wifiOnlyPdf: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">Wi-Fi অনলি PDF</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.eyeComfortMode}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, eyeComfortMode: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">চোখের সুরক্ষা</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.focusMode}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, focusMode: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">ফোকাস মোড</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.soundEffects}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, soundEffects: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">সাউন্ড ইফেক্ট</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminConfigDraft.defaults.autoSaveExam}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, autoSaveExam: e.target.checked },
                          }))
                        }
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">উত্তর অটো-সেভ</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ডিফল্ট ফন্ট সাইজ</label>
                      <AutoPositionSelect
                        value={adminConfigDraft.defaults.fontSize}
                        onChange={(val) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, fontSize: val as AppFontSize },
                          }))
                        }
                        options={[
                          { value: 'small', label: 'ছোট (Small)' },
                          { value: 'medium', label: 'স্বাভাবিক (Medium)' },
                          { value: 'large', label: 'বড় (Large)' },
                        ]}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs font-semibold text-slate-800 dark:text-slate-100"
                        ariaLabel="ডিফল্ট ফন্ট সাইজ"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ডিফল্ট ভাষা কোড</label>
                      <input
                        type="text"
                        value={adminConfigDraft.defaults.language}
                        onChange={(e) =>
                          setAdminConfigDraft((d) => ({
                            ...d,
                            defaults: { ...d.defaults, language: e.target.value },
                          }))
                        }
                        placeholder="bn"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#0C1428] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-blue-800 dark:text-sky-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyDefaultsToCurrent}
                      onChange={(e) => setApplyDefaultsToCurrent(e.target.checked)}
                      className="accent-blue-600"
                    />
                    <span>সেভ করার সাথে সাথে এই ডিভাইসের বর্তমান প্রিফারেন্সে প্রয়োগ করুন</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdminConfigStudio(false)}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAdminConfig}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer shadow-xs"
                  >
                    {isSavingAdminConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>গ্লোবাল কনফিগারেশন সেভ করুন</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ========================================================
            CARD 1: ACCOUNT & STUDENT PROFILE (অ্যাকাউন্ট ও শিক্ষার্থী পরিচিতি)
            Single source of truth for:
            - Permanent Roll Number (appears ONLY ONCE on page - uneditable)
            - Registered Email & Phone
            - Student identity & Academic details
           ======================================================== */}
        <EditableElement
          elementKey="settings_profile_card"
          titleBn={getCmsText('settings_profile_card', 'অ্যাকাউন্ট ও শিক্ষার্থী পরিচিতি').title}
          type="section"
          initialData={
            getCmsText('settings_profile_card', 'অ্যাকাউন্ট ও শিক্ষার্থী পরিচিতি').elem || {
              elementKey: 'settings_profile_card',
              titleBn: 'অ্যাকাউন্ট ও শিক্ষার্থী পরিচিতি',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-3 transition-colors">
          {/* Header & Edit Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(() => {
                const resolvedAvatar =
                  sanitizeAvatarSrc(currentUser?.photoURL || currentUser?.avatarUrl) ||
                  (currentUser?.gender
                    ? getDefaultAvatarForUser(
                        currentUser.gender,
                        currentUser.uid || currentUser.id || currentUser.rollNumber || currentUser.name
                      )
                    : '');
                return resolvedAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt={currentUser?.name || 'User'}
                    className="w-10 h-10 rounded-xl object-cover border border-emerald-400/70 dark:border-emerald-500/70 shadow-2xs shrink-0 bg-[#04241B]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm border border-emerald-400/70 dark:border-emerald-500/70 shadow-2xs shrink-0">
                    {(currentUser?.name || 'শ').trim().charAt(0)}
                  </div>
                );
              })()}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser?.name || 'শিক্ষার্থী'}
                  </h3>
                  <span className="text-[9px] font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 px-1.5 py-0.2 rounded">
                    {currentUser?.classLevel || 'HSC'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {currentUser?.institution || 'শিক্ষা প্রতিষ্ঠান সেট নেই'} • <span className="text-slate-700 dark:text-slate-300 font-semibold">{currentUser?.targetExam || 'HSC 2026'}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="text-[10px] font-bold px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 hover:bg-purple-100 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Edit3 className="w-3 h-3" />
              <span>সম্পাদনা</span>
            </button>
          </div>

          {/* Permanent Roll Number Badge (Single Global Instance) */}
          <div className="p-2 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-blue-50/90 dark:from-blue-950/40 dark:via-indigo-950/20 dark:to-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-900/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-blue-950 dark:text-blue-200">স্থায়ী রোল নম্বর</span>
                  <span className="text-[8.5px] bg-blue-100 dark:bg-blue-900/70 text-blue-800 dark:text-blue-300 font-semibold px-1 py-0.2 rounded-full">
                    অপরিবর্তনযোগ্য
                  </span>
                </div>
                <div className="font-mono text-xs font-black text-slate-900 dark:text-white tracking-wider truncate">
                  {rollNumber || '—'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyRoll}
              className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 bg-white dark:bg-[#131C31] text-blue-600 dark:text-blue-400 rounded-lg border border-blue-200 dark:border-blue-800/80 hover:bg-blue-50 transition-colors cursor-pointer shadow-2xs shrink-0"
              title="রোল নম্বর কপি করুন"
            >
              {rollCopied ? (
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>{rollCopied ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
          </div>

          {/* Compact Contact & Verification Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-[#27354F]/70 text-xs">
            {/* Primary Email */}
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50/80 dark:bg-[#182238]/80 border border-slate-100 dark:border-[#27354F]/50">
              <div className="min-w-0 pr-1">
                <span className="text-[9.5px] text-slate-400 dark:text-slate-500 block">নিবন্ধিত ইমেইল</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px] truncate block max-w-[170px]">
                  {registeredEmail}
                </span>
              </div>
              <span className="text-[8.5px] bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 font-semibold px-1 py-0.2 rounded shrink-0">
                স্থায়ী
              </span>
            </div>

            {/* Registered Phone */}
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50/80 dark:bg-[#182238]/80 border border-slate-100 dark:border-[#27354F]/50">
              <div className="min-w-0 pr-1">
                <span className="text-[9.5px] text-slate-400 dark:text-slate-500 block">নিবন্ধিত ফোন নম্বর</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px] truncate block">
                  {registeredPhone}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPhoneChangeModal(true)}
                className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
              >
                পরিবর্তন
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 px-0.5">
            <span>যোগদানের তারিখ: <span className="text-slate-600 dark:text-slate-400 font-medium">{formattedCreationDate}</span></span>
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3 h-3" /> একাউন্ট সক্রিয়
            </span>
          </div>
        </div>
        </EditableElement>

        {/* ========================================================
            CARD 2: SECURITY & LOGIN (নিরাপত্তা ও লগইন)
            Pure security actions - zero profile redundancy
           ======================================================== */}
        <EditableElement
          elementKey="settings_security_card"
          titleBn={getCmsText('settings_security_card', 'নিরাপত্তা ও অ্যাক্সেস (Security & Login)').title}
          type="section"
          initialData={
            getCmsText('settings_security_card', 'নিরাপত্তা ও অ্যাক্সেস (Security & Login)').elem || {
              elementKey: 'settings_security_card',
              titleBn: 'নিরাপত্তা ও অ্যাক্সেস (Security & Login)',
              badgeText: 'সুরক্ষিত',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-1 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-500" />
              <span>{getCmsText('settings_security_card', 'নিরাপত্তা ও অ্যাক্সেস (Security & Login)').title}</span>
            </h3>
            <span className="text-[8.5px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold px-1.5 py-0.2 rounded border border-emerald-200 dark:border-emerald-800">
              {getCmsText('settings_security_card', '').elem?.badgeText || 'সুরক্ষিত'}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-[#27354F]/70">
            {/* Change Password */}
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="w-full flex items-center justify-between py-2 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  <KeyRound className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('change_password_btn')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    লগইন পাসওয়ার্ড পরিবর্তন বা আপডেট করুন
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Active Device & Security Sessions */}
            <button
              type="button"
              onClick={() => setShowActivityModal(true)}
              className="w-full flex items-center justify-between py-2 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                  <Laptop className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    সক্রিয় ডিভাইস ও সেশন
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    অন্যান্য ডিভাইস থেকে লগআউট ও সুরক্ষা ট্র্যাকিং
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Password Reset option -> Navigate to forgot_password */}
            <button
              type="button"
              onClick={handleTriggerResetFlow}
              className="w-full flex items-center justify-between py-2.5 px-1 hover:bg-slate-50 dark:hover:bg-[#182238] rounded-xl transition-colors text-left cursor-pointer min-h-[44px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    পাসওয়ার্ড রিসেট বা রিকভারি
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    রোল বা পাসওয়ার্ড ভুলে গেলে ওটিপির মাধ্যমে পুনরুদ্ধার করুন
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
        </EditableElement>

        {/* ========================================================
            CARD 3: APP PREFERENCES & EXPERIENCE (অ্যাপ পছন্দ ও অভিজ্ঞতা)
            Dark mode, Language, Font size, Study target
           ======================================================== */}
        <EditableElement
          elementKey="settings_preferences_card"
          titleBn={getCmsText('settings_preferences_card', 'অ্যাপ পছন্দ ও অভিজ্ঞতা (Preferences)').title}
          type="section"
          initialData={
            getCmsText('settings_preferences_card', 'অ্যাপ পছন্দ ও অভিজ্ঞতা (Preferences)').elem || {
              elementKey: 'settings_preferences_card',
              titleBn: 'অ্যাপ পছন্দ ও অভিজ্ঞতা (Preferences)',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-1 transition-colors">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>{getCmsText('settings_preferences_card', 'অ্যাপ পছন্দ ও অভিজ্ঞতা (Preferences)').title}</span>
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-[#27354F]/70">
            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between py-2 px-1">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  {settings.darkMode ? (
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('dark_mode')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {settings.darkMode ? 'ডার্ক থিম সক্রিয়' : 'লাইট থিম সক্রিয়'}
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.darkMode}
                  onChange={(e) => handleToggleDarkMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Language Selector */}
            <button
              type="button"
              onClick={() => setShowLanguageModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('language')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('language_sub')}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[#27354F]">
                <span>{currentLangObj.flag}</span>
                <span>{currentLangObj.nativeName}</span>
                <ChevronRight className="w-3 h-3 text-slate-400" />
              </div>
            </button>

            {/* Font Size Selector */}
            <div className="flex items-center justify-between py-2 px-1">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                  <Type className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('font_size')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('font_size_sub')}
                  </span>
                </div>
              </div>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-bold gap-0.5 border border-slate-200/60 dark:border-[#27354F]">
                {(['small', 'medium', 'large'] as AppFontSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleSelectFontSize(size)}
                    className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                      settings.fontSize === size
                        ? 'bg-white dark:bg-[#131C31] text-blue-600 dark:text-blue-400 shadow-2xs font-extrabold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                    }`}
                  >
                    {size === 'small' ? 'ছোট' : size === 'medium' ? 'স্বাভাবিক' : 'বড়'}
                  </button>
                ))}
              </div>
            </div>

            {/* Study Preferences Trigger */}
            <button
              type="button"
              onClick={() => setShowStudyModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('sec_study_preferences')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    টার্গেট: {settings.study?.targetExam || 'ভর্তি'} • দৈনিক {settings.study?.dailyTargetMinutes || 60} মি.
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Eye-Comfort Warm Reading Mode */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <Glasses className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    চোখের সুরক্ষা (Eye-Comfort Mode)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    দীর্ঘ সময় পড়ার জন্য স্ক্রিনের উষ্ণ আলো সক্রিয় করে
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.eyeComfortMode}
                  onChange={(e) => {
                    settingsService.setEyeComfortMode(e.target.checked);
                    showToast(e.target.checked ? 'চোখের সুরক্ষা মোড চালু হয়েছে' : 'চোখের সুরক্ষা মোড বন্ধ হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            {/* Focus Study Mode */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                  <Focus className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    মনোযোগ মোড (Focus Study Mode)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    পড়াশোনার সময় বাড়তি ডিস্ট্র্যাকশন কমিয়ে রাখে
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.focusMode}
                  onChange={(e) => {
                    settingsService.setFocusMode(e.target.checked);
                    showToast(e.target.checked ? 'ফোকাস স্টাডি মোড চালু হয়েছে' : 'ফোকাস স্টাডি মোড বন্ধ হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {/* Auto-Save Exam Answers */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                  <Save className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    পরীক্ষার উত্তর অটো-সেভ
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    ইন্টারনেট বিচ্ছিন্ন হলেও পরীক্ষার উত্তর সংরক্ষিত রাখে
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.autoSaveExam}
                  onChange={(e) => {
                    settingsService.setAutoSaveExam(e.target.checked);
                    showToast(e.target.checked ? 'অটো-সেভ সক্রিয় হয়েছে' : 'অটো-সেভ বন্ধ হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Quiz & Exam Sound Effects */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400">
                  <Volume2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    কুইজ ও পরীক্ষার সাউন্ড ইফেক্ট
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    সঠিক বা ভুল উত্তরের অডিও ফিডব্যাক
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.soundEffects}
                  onChange={(e) => {
                    settingsService.setSoundEffects(e.target.checked);
                    showToast(e.target.checked ? 'সাউন্ড ইফেক্ট চালু হয়েছে' : 'সাউন্ড ইফেক্ট বন্ধ হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Haptic Feedback */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400">
                  <Vibrate className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    হ্যাপটিক ভাইব্রেশন
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    কুইজ অপশন সিলেক্ট করার সময় হালকা ভাইব্রেশন
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.hapticFeedback}
                  onChange={(e) => {
                    settingsService.setHapticFeedback(e.target.checked);
                    showToast(e.target.checked ? 'হ্যাপটিক ভাইব্রেশন চালু হয়েছে' : 'হ্যাপটিক ভাইব্রেশন বন্ধ হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-violet-600"></div>
              </label>
            </div>

            {/* Reduce Motion */}
            <div className="flex items-center justify-between py-2 px-1 min-h-[44px]">
              <div className="flex items-center gap-2.5 pr-2">
                <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    কম অ্যানিমেশন (Reduce Motion)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    দ্রুত নেভিগেশন ও ব্যাটারি সাশ্রয়ের জন্য অ্যানিমেশন কমায়
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 p-1">
                <input
                  type="checkbox"
                  checked={settings.reduceMotion}
                  onChange={(e) => {
                    settingsService.setReduceMotion(e.target.checked);
                    showToast(e.target.checked ? 'কম অ্যানিমেশন মোড চালু হয়েছে' : 'স্বাভাবিক অ্যানিমেশন চালু হয়েছে');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[6px] after:left-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* ========================================================
            CARD 4: NOTIFICATIONS & OFFLINE (নোটিফিকেশন ও অফলাইন)
           ======================================================== */}
        <EditableElement
          elementKey="settings_alerts_offline_card"
          titleBn={getCmsText('settings_alerts_offline_card', 'নোটিফিকেশন ও অফলাইন (Alerts & Offline)').title}
          type="section"
          initialData={
            getCmsText('settings_alerts_offline_card', 'নোটিফিকেশন ও অফলাইন (Alerts & Offline)').elem || {
              elementKey: 'settings_alerts_offline_card',
              titleBn: 'নোটিফিকেশন ও অফলাইন (Alerts & Offline)',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-1 transition-colors">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-blue-500" />
            <span>{getCmsText('settings_alerts_offline_card', 'নোটিফিকেশন ও অফলাইন (Alerts & Offline)').title}</span>
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-[#27354F]/70">
            {/* Daily Quiz Reminder Toggle */}
            <div className="flex items-center justify-between py-2 px-1">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  {t('daily_quiz_reminder')}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {t('daily_quiz_sub')}
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifications.dailyQuizReminder}
                  onChange={(e) => settingsService.setNotificationPref('dailyQuizReminder', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Live Class Alert Toggle */}
            <div className="flex items-center justify-between py-2 px-1">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  লাইভ ক্লাসের রিমাইন্ডার
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  ক্লাস শুরুর ১৫ মিনিট আগে অ্যালার্ট
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifications.liveReminders}
                  onChange={(e) => settingsService.setNotificationPref('liveReminders', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Wi-Fi only toggle */}
            <div className="flex items-center justify-between py-2 px-1">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  {t('wifi_only_pdf')}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {t('wifi_only_sub')}
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.wifiOnlyPdf}
                  onChange={(e) => {
                    settingsService.setWifiOnlyPdf(e.target.checked);
                    showToast(e.target.checked ? 'Wi-Fi অনলি ডাউনলোড চালু' : 'সব নেটওয়ার্কে ডাউনলোড অনুমোদিত');
                  }}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* More Notification & Offline Modals Triggers */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNotificationModal(true)}
                className="p-2 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F] text-left hover:border-blue-300 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block truncate">
                    নোটিফিকেশন তালিকা
                  </span>
                  <span className="text-[9.5px] text-slate-400 dark:text-slate-500 truncate block">
                    কাস্টমাইজ করুন
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setShowDownloadsModal(true)}
                className="p-2 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F] text-left hover:border-emerald-300 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                      ডাউনলোড ফাইল
                    </span>
                    {downloadsCount > 0 && (
                      <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[9px] font-black px-1.5 py-0.2 rounded-full">
                        {downloadsCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[9.5px] text-slate-400 dark:text-slate-500 truncate block">
                    অফলাইন সংগ্রহ
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* ========================================================
            CARD 5: STORAGE, PRIVACY, SUPPORT & ABOUT (স্টোরেজ, প্রাইভেসি ও সহায়তা)
           ======================================================== */}
        <EditableElement
          elementKey="settings_support_storage_card"
          titleBn={getCmsText('settings_support_storage_card', 'সিস্টেম ও সহায়তা (Storage & Support)').title}
          type="section"
          initialData={
            getCmsText('settings_support_storage_card', 'সিস্টেম ও সহায়তা (Storage & Support)').elem || {
              elementKey: 'settings_support_storage_card',
              titleBn: 'সিস্টেম ও সহায়তা (Storage & Support)',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-1 transition-colors">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-emerald-500" />
            <span>{getCmsText('settings_support_storage_card', 'সিস্টেম ও সহায়তা (Storage & Support)').title}</span>
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-[#27354F]/70">
            {/* Cache Storage Row */}
            <div className="flex items-center justify-between py-2 px-1">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  ক্যাশ স্টোরেজ ({cacheSize})
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  অস্থায়ী মেমোরি পরিষ্কার করুন (ডাটা অক্ষত থাকবে)
                </span>
              </div>
              {showClearCacheConfirm ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isClearingCache}
                    onClick={() => setShowClearCacheConfirm(false)}
                    className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    না
                  </button>
                  <button
                    type="button"
                    disabled={isClearingCache}
                    onClick={handleClearCache}
                    className="text-[10px] font-bold px-2 py-1 rounded bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                  >
                    {isClearingCache ? 'সাফ হচ্ছে...' : 'সাফ করুন'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowClearCacheConfirm(true)}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  ক্যাশ সাফ
                </button>
              )}
            </div>

            {/* Privacy Settings Trigger */}
            <button
              type="button"
              onClick={() => setShowPrivacySettingsModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                  <Eye className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    প্রাইভেসি ও দৃশ্যমানতা
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    দৃশ্যমানতা: {settings.privacy?.profileVisibility === 'private' ? 'প্রাইভেট' : settings.privacy?.profileVisibility === 'friends' ? 'সহপাঠী' : 'পাবলিক'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Privacy Policy */}
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Shield className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('privacy_policy')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    ব্যবহারকারীর তথ্যের নিরাপত্তা নীতি
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Help & FAQ */}
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  <HelpCircle className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {t('help_support')}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    সচরাচর জিজ্ঞাসা ও সাহায্য কেন্দ্র
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Feedback */}
            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                  <MessageSquare className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    মতামত ও পরামর্শ
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    অ্যাপের মানোন্নয়নে আপনার মতামত লিখুন
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* About & App Version */}
            <div className="flex items-center justify-between py-2 px-1">
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                  <Info className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {getCmsText('settings_about_row', t('about_hasiblearn')).title}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    ভার্সন {globalConfig.appVersion || settings.appVersion}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={handleCheckUpdate}
                disabled={isCheckingUpdate}
                className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer"
                title="আপডেট চেক করুন"
              >
                <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                <span>{isCheckingUpdate ? 'চেক হচ্ছে...' : 'আপডেট'}</span>
              </button>
            </div>

            {updateMessage && (
              <div className="p-2 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-lg text-blue-800 dark:text-blue-200 text-[10.5px] flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-blue-500 shrink-0" />
                <span>{updateMessage}</span>
              </div>
            )}

            {/* Export Account & Study Backup */}
            <button
              type="button"
              onClick={handleExportDataBackup}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-cyan-50 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400">
                  <FileDown className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    অ্যাকাউন্ট ও পড়াশোনার ডাটা ব্যাকআপ
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    প্রোফাইল ও সেটিংসের নিরাপদ JSON ব্যাকআপ ডাউনলোড করুন
                  </span>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Reset Settings to Default */}
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-semibold">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>পছন্দসমূহ ডিফল্ট মানে রিসেট</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
        </EditableElement>

        {/* ========================================================
            CARD 5B: SOCIAL MEDIA LINKS (সামাজিক যোগাযোগ মাধ্যম)
            Visible to all users; Admin-only CRUD management (hidden in Student Preview)
           ======================================================== */}
        <EditableElement
          elementKey="settings_social_media_card"
          titleBn={getCmsText('settings_social_media_card', 'সামাজিক যোগাযোগ মাধ্যম').title}
          type="section"
          initialData={
            getCmsText('settings_social_media_card', 'সামাজিক যোগাযোগ মাধ্যম').elem || {
              elementKey: 'settings_social_media_card',
              titleBn: 'সামাজিক যোগাযোগ মাধ্যম',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-2.5 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-blue-500" />
                <span>{getCmsText('settings_social_media_card', 'সামাজিক যোগাযোগ মাধ্যম').title}</span>
              </h3>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsManagingSocial((v) => !v);
                    resetSocialForm();
                  }}
                  className="text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  {isManagingSocial ? 'বন্ধ করুন' : 'লিংক ম্যানেজ করুন'}
                </button>
              )}
            </div>

            {/* Public Active Links List */}
            {socialLinks.filter((l) => l.enabled && l.url).length === 0 ? (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 py-1.5">
                এখনো কোনো সামাজিক যোগাযোগ মাধ্যম যুক্ত করা হয়নি।
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {socialLinks
                  .filter((l) => l.enabled && l.url)
                  .map((link) => {
                    const meta = SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === link.platform);
                    return (
                      <a
                        key={link.id}
                        href={normalizeSocialUrl(link.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200/80 dark:border-[#27354F] hover:border-blue-400 dark:hover:border-blue-500 transition-all group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              meta?.colorClass || 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                            }`}
                          >
                            {renderSocialPlatformIcon(link.platform)}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                              {link.labelBn}
                            </span>
                            {link.handleOrDescBn && (
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                                {link.handleOrDescBn}
                              </span>
                            )}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0" />
                      </a>
                    );
                  })}
              </div>
            )}

            {/* Admin-Only Management Panel */}
            {isAdmin && isManagingSocial && (
              <div className="pt-2.5 border-t border-slate-100 dark:border-[#27354F] space-y-3">
                {socialError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{socialError}</span>
                  </div>
                )}

                <form onSubmit={handleSaveSocialLinkForm} className="space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0E162B] border border-slate-200/80 dark:border-[#27354F]">
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {editingSocialId ? 'লিংক সম্পাদনা করুন' : 'নতুন সামাজিক লিংক যোগ করুন'}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <AutoPositionSelect
                      value={socialForm.platform}
                      onChange={(val) => setSocialForm((f) => ({ ...f, platform: val as SocialPlatform }))}
                      options={SOCIAL_PLATFORM_OPTIONS.map((p) => ({ value: p.value, label: p.label }))}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#27354F] bg-white dark:bg-[#131C31] text-xs font-semibold text-slate-800 dark:text-slate-100"
                      ariaLabel="প্ল্যাটফর্ম নির্বাচন"
                    />
                    <input
                      type="text"
                      value={socialForm.labelBn}
                      onChange={(e) => setSocialForm((f) => ({ ...f, labelBn: e.target.value }))}
                      placeholder="শিরোনাম (যেমন: অফিসিয়াল পেজ)"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#27354F] bg-white dark:bg-[#131C31] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={socialForm.handleOrDescBn}
                      onChange={(e) => setSocialForm((f) => ({ ...f, handleOrDescBn: e.target.value }))}
                      placeholder="হ্যান্ডেল বা বিবরণ (ঐচ্ছিক)"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#27354F] bg-white dark:bg-[#131C31] text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={socialForm.url}
                      onChange={(e) => setSocialForm((f) => ({ ...f, url: e.target.value }))}
                      placeholder="https://facebook.com/..."
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#27354F] bg-white dark:bg-[#131C31] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={socialForm.enabled}
                        onChange={(e) => setSocialForm((f) => ({ ...f, enabled: e.target.checked }))}
                        className="accent-blue-600"
                      />
                      <span>সকল শিক্ষার্থীর জন্য দৃশ্যমান</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      {editingSocialId && (
                        <button
                          type="button"
                          onClick={resetSocialForm}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                        >
                          বাতিল
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={socialBusy}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {socialBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                        <span>{editingSocialId ? 'আপডেট করুন' : 'যুক্ত করুন'}</span>
                      </button>
                    </div>
                  </div>
                </form>

                {socialLinks.length > 0 && (
                  <div className="space-y-1.5">
                    {socialLinks.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-slate-50/90 dark:bg-[#182238] border border-slate-200/70 dark:border-[#27354F]"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">
                            {renderSocialPlatformIcon(item.platform)}
                          </span>
                          <div className="min-w-0">
                            <span className={`text-xs font-bold block truncate ${item.enabled ? 'text-slate-800 dark:text-white' : 'text-slate-400 line-through'}`}>
                              {item.labelBn}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 block truncate">
                              {item.url}
                            </span>
                          </div>
                        </div>

                        {pendingDeleteSocialId === item.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={socialBusy}
                              onClick={() => handleDeleteSocialLink(item.id)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              নিশ্চিত
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteSocialId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-semibold cursor-pointer"
                            >
                              না
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={socialBusy}
                              onClick={() => handleToggleSocialEnabled(item.id)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                              title={item.enabled ? 'লুকান' : 'প্রকাশ করুন'}
                            >
                              {item.enabled ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3 text-amber-500" />}
                            </button>
                            <button
                              type="button"
                              disabled={socialBusy || idx === 0}
                              onClick={() => handleMoveSocialLink(item.id, 'up')}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                              title="উপরে নিন"
                            >
                              <ChevronUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={socialBusy || idx === socialLinks.length - 1}
                              onClick={() => handleMoveSocialLink(item.id, 'down')}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                              title="নিচে নিন"
                            >
                              <ChevronDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSocialId(item.id);
                                setSocialForm({
                                  platform: item.platform,
                                  labelBn: item.labelBn,
                                  handleOrDescBn: item.handleOrDescBn || '',
                                  url: item.url,
                                  enabled: item.enabled,
                                });
                              }}
                              className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 cursor-pointer"
                              title="সম্পাদনা"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteSocialId(item.id)}
                              className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </EditableElement>

        {/* ========================================================
            CARD 6: LOGOUT (লগআউট)
           ======================================================== */}
        <div className="pt-1">
          {showLogoutConfirm ? (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 shadow-2xs space-y-2 transition-colors">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                <LogOut className="w-4 h-4" />
                <span className="text-xs font-bold">{t('logout_confirm_title')}</span>
              </div>
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                {t('logout_confirm_msg')}
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  disabled={isLoggingOut}
                  onClick={() => setShowLogoutConfirm(false)}
                  className="text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-xs py-1"
                >
                  {t('cancel')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  fullWidth
                  isLoading={isLoggingOut}
                  onClick={handleLogout}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs py-1 font-bold"
                >
                  {t('logout_confirm_yes')}
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#131C31] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('logout_btn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================
          MODALS
         ======================================================== */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        userEmail={currentUser?.email}
        onOpenResetFlow={handleTriggerResetFlow}
      />

      <ProfileSettingsModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        currentUser={currentUser || null}
        onUpdateUser={onUpdateUser}
      />

      <ChangePhoneNumberModal
        isOpen={showPhoneChangeModal}
        onClose={() => setShowPhoneChangeModal(false)}
        currentPhone={currentUser?.phone || currentUser?.phoneNumber}
        onPhoneUpdated={(newPhone) => {
          if (currentUser && onUpdateUser) {
            onUpdateUser({
              ...currentUser,
              phone: newPhone,
              phoneNumber: newPhone,
            });
          }
          showToast('নিবন্ধিত ফোন নম্বর সফলভাবে আপডেট হয়েছে!');
        }}
      />

      <NotificationSettingsModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
        preferences={settings.notifications}
        onUpdatePref={(key, val) => settingsService.setNotificationPref(key, val)}
      />

      <OfflineDownloadsModal
        isOpen={showDownloadsModal}
        onClose={() => setShowDownloadsModal(false)}
      />

      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        userEmail={currentUser?.email}
      />

      <HelpSupportModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        onOpenFeedback={() => setShowFeedbackModal(true)}
      />

      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      <AboutModal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        appVersion={globalConfig.appVersion || settings.appVersion}
      />

      <LanguageSelectModal
        isOpen={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
        currentLanguage={settings.language}
        onSelectLanguage={handleSelectLanguage}
      />

      <StudyPreferencesModal
        isOpen={showStudyModal}
        onClose={() => setShowStudyModal(false)}
        preferences={settings.study}
      />

      <PrivacySettingsModal
        isOpen={showPrivacySettingsModal}
        onClose={() => setShowPrivacySettingsModal(false)}
        privacy={settings.privacy}
      />

      <AccountActivityModal
        isOpen={showActivityModal}
        onClose={() => setShowActivityModal(false)}
        currentUser={currentUser}
      />

      <ResetSettingsModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onResetComplete={() => {
          showToast('সকল পছন্দসমূহ সফলভাবে ডিফল্ট সেটিংসে রিসেট করা হয়েছে');
        }}
      />
    </div>
  );
};
