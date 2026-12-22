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
  ShieldCheck,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { sanitizeAvatarSrc, getDefaultAvatarForUser } from '../../constants/defaultAvatars';
import { Button } from '../common/Button';
import { SafeAvatar } from '../common/SafeAvatar';
import { authService } from '../../services/authService';
import { liveUpdateService } from '../../services/liveUpdateService';
import {
  settingsService,
  AppSettings,
  AppFontSize,
  SocialMediaLink,
  SocialPlatform,
  AppGlobalConfig,
  PublicAdminProfile,
} from '../../services/settingsService';
import {
  PublicAdminProfileModal,
  sanitizeExternalSocialHref,
} from '../common/PublicAdminProfileModal';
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
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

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
  { value: 'email', label: 'Email', colorClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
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
    case 'email':
      return <Mail className="w-4 h-4" />;
    case 'website':
    default:
      return <Globe className="w-4 h-4" />;
  }
}

function normalizeSocialUrl(raw: string): string {
  const safe = sanitizeExternalSocialHref(raw);
  return safe === '#' ? '' : safe;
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
  const [showAdminProfileModal, setShowAdminProfileModal] = useState(false);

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
  const [publicAdminProfile, setPublicAdminProfile] = useState<PublicAdminProfile>(() =>
    settingsService.getPublicAdminProfileSync()
  );
  const [isManagingSocial, setIsManagingSocial] = useState(false);
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);
  const [socialForm, setSocialForm, clearSocialFormDraft] = usePersistentDraft<{
    platform: SocialPlatform;
    labelBn: string;
    handleOrDescBn: string;
    url: string;
    enabled: boolean;
  }>('settings_social_form', {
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
    const unsubAdminProfile = settingsService.subscribePublicAdminProfile((prof) => {
      setPublicAdminProfile(prof);
    });
    setCacheSize(settingsService.getCacheUsageEstimate());
    setDownloadsCount(settingsService.getDownloads().length);
    settingsService.fetchSocialLinks().catch(() => {});
    settingsService.fetchPublicAdminProfile().catch(() => {});
    settingsService.fetchAppGlobalConfig().catch(() => {});

    try {
      const autoAction = sessionStorage.getItem('hl_settings_auto_action');
      if (autoAction) {
        sessionStorage.removeItem('hl_settings_auto_action');
        if (autoAction === 'profile') {
          setShowProfileModal(true);
        } else if (autoAction === 'social') {
          setIsManagingSocial(true);
        }
      }
    } catch {}

    return () => {
      unsub();
      unsubGlobal();
      unsubSocial();
      unsubAdminProfile();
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
    clearSocialFormDraft({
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
    const rawUrl = socialForm.url.trim();
    const isRawEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawUrl);
    const cleanUrl = isRawEmail
      ? `mailto:${rawUrl}`
      : /^(mailto:|tel:)/i.test(rawUrl)
      ? rawUrl
      : normalizeSocialUrl(rawUrl);

    if (!cleanLabel) {
      setSocialError('প্ল্যাটফর্মের নাম বা শিরোনাম লিখুন।');
      return;
    }
    if (
      !cleanUrl ||
      !(
        cleanUrl.startsWith('http://') ||
        cleanUrl.startsWith('https://') ||
        cleanUrl.startsWith('mailto:') ||
        cleanUrl.startsWith('tel:')
      )
    ) {
      setSocialError('সঠিক URL, ইমেইল অথবা ফোন লিংক প্রদান করুন (যেমন: https://facebook.com/...)।');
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

  const toggleTrackCls =
    'w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500/40 rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[\'\'] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300/80 after:border after:rounded-full after:h-5 after:w-5 after:shadow-xs after:transition-transform after:duration-200 peer-checked:bg-[#059669]';

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#090F1D] pb-24 transition-colors duration-200">
      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[150] bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Clean Sticky Page Header */}
      <div className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 py-3 sticky top-0 z-30 shadow-2xs transition-colors">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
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
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center shadow-xs shrink-0">
                <SettingsIcon className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                  {getCmsText('settings_page_header', t('settings_title')).title}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                  {getCmsText('settings_page_header', t('settings_title'), t('settings_subtitle')).subtitle}
                </p>
              </div>
            </div>
          </EditableElement>
          <div className="flex items-center gap-1.5 shrink-0">
            <AdminQuickEditToggle tone="light" compact />
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="min-h-[38px] text-xs font-bold px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              {t('back')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 pb-10 space-y-5">
        {/* ========================================================
            ADMIN-ONLY SETTINGS CONTROL STUDIO (Strictly hidden from students & preview mode)
           ======================================================== */}
        {isAdmin && (
          <div className="hl-premier-stagger p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-teal-50/70 to-white dark:from-[#071E24] dark:via-[#09242B] dark:to-[#0B1524] border border-emerald-200/90 dark:border-emerald-500/35 shadow-xs space-y-3" style={{ '--hl-stagger': 0 } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h3 className="text-xs font-extrabold text-emerald-950 dark:text-white">
                    অ্যাডমিন সেটিংস কন্ট্রোল (সবকিছু এডিট করুন)
                  </h3>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  সেটিংসের শিরোনাম, বিবরণ, সাপোর্ট তথ্য, ভার্সন ও ডিফল্ট কনফিগারেশন পরিবর্তন করুন। (স্থায়ী রোল অপরিবর্তনযোগ্য)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleEditMode}
                  className={`min-h-[36px] text-[11px] font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                    isEditModeActive
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-[#131C31] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditModeActive ? 'সারি/কার্ড এডিট চালু ✓' : 'সব সারি/কার্ড এডিট'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdminConfigDraft(settingsService.getAppGlobalConfigSync());
                    setAdminConfigError(null);
                    setShowAdminConfigStudio((v) => !v);
                  }}
                  className="min-h-[36px] text-[11px] font-bold px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95"
                >
                  <SettingsIcon className="w-3.5 h-3.5" />
                  <span>{showAdminConfigStudio ? 'প্যানেল বন্ধ করুন' : 'গ্লোবাল তথ্য ও ডিফল্ট'}</span>
                </button>
              </div>
            </div>

            {showAdminConfigStudio && (
              <form
                onSubmit={handleSaveAdminGlobalConfig}
                className="pt-3 border-t border-emerald-200/70 dark:border-emerald-500/25 space-y-3 text-xs"
              >
                {adminConfigError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[11px] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{adminConfigError}</span>
                  </div>
                )}

                {/* App Identity & Version */}
                <div className="p-3 rounded-xl bg-white/95 dark:bg-[#111A2E] border border-emerald-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    ১. অ্যাপ পরিচিতি ও ভার্সন
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">অ্যাপের নাম</label>
                      <input
                        type="text"
                        value={adminConfigDraft.appName}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appName: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">অ্যাপ ভার্সন</label>
                      <input
                        type="text"
                        value={adminConfigDraft.appVersion}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appVersion: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">ট্যাগলাইন</label>
                    <input
                      type="text"
                      value={adminConfigDraft.appTaglineBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, appTaglineBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">রিলিজ নোট / আপডেট বার্তা</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.releaseNotesBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, releaseNotesBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Support & Hotline */}
                <div className="p-3 rounded-xl bg-white/95 dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-extrabold text-teal-700 dark:text-teal-300">
                    ২. সাহায্য ও সাপোর্ট তথ্য
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">হটলাইন নম্বর</label>
                      <input
                        type="text"
                        value={adminConfigDraft.supportPhone}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportPhone: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">সাপোর্ট ইমেইল</label>
                      <input
                        type="text"
                        value={adminConfigDraft.supportEmail}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportEmail: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">সাপোর্ট সময়সূচি</label>
                    <input
                      type="text"
                      value={adminConfigDraft.supportHoursBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, supportHoursBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* About & Privacy Text */}
                <div className="p-3 rounded-xl bg-white/95 dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-extrabold text-teal-700 dark:text-teal-300">
                    ৩. About ও প্রাইভেসি নীতি টেক্সট
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">ভিশন শিরোনাম</label>
                      <input
                        type="text"
                        value={adminConfigDraft.aboutVisionTitleBn}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutVisionTitleBn: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">ফুটার কপিরাইট</label>
                      <input
                        type="text"
                        value={adminConfigDraft.aboutFooterBn}
                        onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutFooterBn: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">আমাদের ভিশন বিবরণ</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.aboutVisionBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, aboutVisionBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">প্রাইভেসি নিরাপত্তা বার্তা</label>
                    <textarea
                      rows={2}
                      value={adminConfigDraft.privacyBadgeBn}
                      onChange={(e) => setAdminConfigDraft((d) => ({ ...d, privacyBadgeBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Global Default App Preferences */}
                <div className="p-3 rounded-xl bg-white/95 dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-extrabold text-teal-700 dark:text-teal-300">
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
                        className="accent-emerald-600"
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
                        className="accent-emerald-600"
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
                        className="accent-emerald-600"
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
                        className="accent-emerald-600"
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
                        className="accent-emerald-600"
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
                        className="accent-emerald-600"
                      />
                      <span className="text-slate-700 dark:text-slate-300">উত্তর অটো-সেভ</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">ডিফল্ট ফন্ট সাইজ</label>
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
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs font-semibold text-slate-800 dark:text-slate-100"
                        ariaLabel="ডিফল্ট ফন্ট সাইজ"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">ডিফল্ট ভাষা কোড</label>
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
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1221] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyDefaultsToCurrent}
                      onChange={(e) => setApplyDefaultsToCurrent(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <span>সেভ করার সাথে সাথে এই ডিভাইসের বর্তমান প্রিফারেন্সে প্রয়োগ করুন</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdminConfigStudio(false)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAdminConfig}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer shadow-xs"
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
            SECTION 1: ACCOUNT & STUDENT PROFILE (অ্যাকাউন্ট ও পরিচিতি)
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
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 1 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>অ্যাকাউন্ট ও পরিচিতি</span>
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> সক্রিয়
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
              {/* Top Profile Summary Row */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {(() => {
                    const resolvedAvatar =
                      sanitizeAvatarSrc(currentUser?.photoURL || currentUser?.avatarUrl) ||
                      (currentUser
                        ? getDefaultAvatarForUser(
                            currentUser.gender,
                            currentUser.uid || currentUser.id || currentUser.rollNumber || currentUser.name
                          )
                        : '');
                    return resolvedAvatar ? (
                      <img
                        src={resolvedAvatar}
                        alt={currentUser?.name || 'User'}
                        className="w-12 h-12 rounded-2xl object-cover border border-emerald-400/60 dark:border-emerald-500/50 shadow-xs shrink-0 bg-[#04241B]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center font-black text-base shadow-xs shrink-0">
                        {(currentUser?.name || 'শ').trim().charAt(0)}
                      </div>
                    );
                  })()}
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {currentUser?.name || 'শিক্ষার্থী'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {currentUser?.classLevel || 'HSC'} · {currentUser?.targetExam || 'HSC 2026'}
                      {currentUser?.institution ? ` · ${currentUser.institution}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 active:scale-95 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>সম্পাদনা</span>
                </button>
              </div>

              {/* Permanent Roll Number & Contact Hairline Grid */}
              <div className="border-t border-slate-100 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/90">
                {/* Roll Number Row */}
                <div className="px-4 py-3 bg-emerald-50/45 dark:bg-emerald-950/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100/90 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        স্থায়ী রোল নম্বর · অপরিবর্তনযোগ্য
                      </span>
                      <span className="font-mono text-sm font-black text-slate-900 dark:text-white tracking-wider truncate block tabular-nums">
                        {rollNumber || '—'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyRoll}
                    className="min-h-[36px] flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-white dark:bg-[#182238] text-emerald-700 dark:text-emerald-300 rounded-xl border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 active:scale-95 transition-all cursor-pointer shadow-2xs shrink-0"
                    title="রোল নম্বর কপি করুন"
                  >
                    {rollCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{rollCopied ? 'কপি হয়েছে' : 'কপি'}</span>
                  </button>
                </div>

                {/* Email & Phone Compact 2-Col Split */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/90">
                  <div className="px-4 py-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 block">
                        নিবন্ধিত ইমেইল
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs truncate block">
                        {registeredEmail}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      স্থায়ী
                    </span>
                  </div>

                  <div className="px-4 py-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 block">
                        নিবন্ধিত ফোন নম্বর
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs truncate block">
                        {registeredPhone}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPhoneChangeModal(true)}
                      className="min-h-[32px] text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer shrink-0"
                    >
                      পরিবর্তন
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-4 py-2 bg-slate-50/70 dark:bg-[#0D1526] border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>যোগদান: <strong className="text-slate-700 dark:text-slate-300">{formattedCreationDate}</strong></span>
                <span className="font-mono text-[10.5px]">v{globalConfig.appVersion || settings.appVersion}</span>
              </div>
            </div>
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 2: DISPLAY, THEME & READING COMFORT (ডিসপ্লে ও পড়ার অভিজ্ঞতা)
           ======================================================== */}
        <EditableElement
          elementKey="settings_preferences_card"
          titleBn={getCmsText('settings_preferences_card', 'ডিসপ্লে ও পড়ার অভিজ্ঞতা').title}
          type="section"
          initialData={
            getCmsText('settings_preferences_card', 'ডিসপ্লে ও পড়ার অভিজ্ঞতা').elem || {
              elementKey: 'settings_preferences_card',
              titleBn: 'ডিসপ্লে ও পড়ার অভিজ্ঞতা',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 2 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{getCmsText('settings_preferences_card', 'ডিসপ্লে ও পড়ার অভিজ্ঞতা').title}</span>
              </h2>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden">
              {/* Dark Mode */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    {settings.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('dark_mode')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      {settings.darkMode ? 'ডার্ক থিম সক্রিয় রয়েছে' : 'লাইট থিম সক্রিয় রয়েছে'}
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.darkMode}
                    onChange={(e) => handleToggleDarkMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Eye-Comfort Warm Reading Mode */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Glasses className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      চোখের সুরক্ষা (Eye-Comfort Mode)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      দীর্ঘ সময় পড়ার জন্য স্ক্রিনের উষ্ণ আলো সক্রিয় করে
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.eyeComfortMode}
                    onChange={(e) => {
                      settingsService.setEyeComfortMode(e.target.checked);
                      showToast(e.target.checked ? 'চোখের সুরক্ষা মোড চালু হয়েছে' : 'চোখের সুরক্ষা মোড বন্ধ হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Focus Study Mode */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Focus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      মনোযোগ মোড (Focus Study Mode)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      পড়াশোনার সময় বাড়তি ডিস্ট্র্যাকশন কমিয়ে রাখে
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.focusMode}
                    onChange={(e) => {
                      settingsService.setFocusMode(e.target.checked);
                      showToast(e.target.checked ? 'ফোকাস স্টাডি মোড চালু হয়েছে' : 'ফোকাস স্টাডি মোড বন্ধ হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Reduce Motion */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      কম অ্যানিমেশন (Reduce Motion)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      দ্রুত নেভিগেশন ও ব্যাটারি সাশ্রয়ের জন্য অ্যানিমেশন কমায়
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.reduceMotion}
                    onChange={(e) => {
                      settingsService.setReduceMotion(e.target.checked);
                      showToast(e.target.checked ? 'কম অ্যানিমেশন মোড চালু হয়েছে' : 'স্বাভাবিক অ্যানিমেশন চালু হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Font Size Selector */}
              <div className="flex flex-wrap items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Type className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('font_size')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {t('font_size_sub')}
                    </span>
                  </div>
                </div>
                <div className="flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl text-[11px] font-bold gap-0.5 border border-slate-200/70 dark:border-slate-700/70">
                  {(['small', 'medium', 'large'] as AppFontSize[]).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleSelectFontSize(size)}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        settings.fontSize === size
                          ? 'bg-[#059669] text-white shadow-xs font-extrabold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {size === 'small' ? 'ছোট' : size === 'medium' ? 'স্বাভাবিক' : 'বড়'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Language Selector */}
              <button
                type="button"
                onClick={() => setShowLanguageModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('language')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      {t('language_sub')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700 shrink-0">
                  <span>{currentLangObj.flag}</span>
                  <span>{currentLangObj.nativeName}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 3: STUDY, AUDIO & NOTIFICATIONS (পড়াশোনা ও নোটিফিকেশন)
           ======================================================== */}
        <EditableElement
          elementKey="settings_alerts_offline_card"
          titleBn={getCmsText('settings_alerts_offline_card', 'পড়াশোনা, নোটিফিকেশন ও অফলাইন').title}
          type="section"
          initialData={
            getCmsText('settings_alerts_offline_card', 'পড়াশোনা, নোটিফিকেশন ও অফলাইন').elem || {
              elementKey: 'settings_alerts_offline_card',
              titleBn: 'পড়াশোনা, নোটিফিকেশন ও অফলাইন',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 3 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{getCmsText('settings_alerts_offline_card', 'পড়াশোনা, নোটিফিকেশন ও অফলাইন').title}</span>
              </h2>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden">
              {/* Study Preferences */}
              <button
                type="button"
                onClick={() => setShowStudyModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('sec_study_preferences')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      টার্গেট: {settings.study?.targetExam || 'ভর্তি'} · দৈনিক {settings.study?.dailyTargetMinutes || 60} মি.
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Auto-Save Exam Answers */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Save className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      পরীক্ষার উত্তর অটো-সেভ
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      ইন্টারনেট বিচ্ছিন্ন হলেও পরীক্ষার উত্তর সংরক্ষিত রাখে
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.autoSaveExam}
                    onChange={(e) => {
                      settingsService.setAutoSaveExam(e.target.checked);
                      showToast(e.target.checked ? 'অটো-সেভ সক্রিয় হয়েছে' : 'অটো-সেভ বন্ধ হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Quiz & Exam Sound Effects */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      কুইজ ও পরীক্ষার সাউন্ড ইফেক্ট
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      সঠিক বা ভুল উত্তরের অডিও ফিডব্যাক
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.soundEffects}
                    onChange={(e) => {
                      settingsService.setSoundEffects(e.target.checked);
                      showToast(e.target.checked ? 'সাউন্ড ইফেক্ট চালু হয়েছে' : 'সাউন্ড ইফেক্ট বন্ধ হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Haptic Feedback */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Vibrate className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      হ্যাপটিক ভাইব্রেশন
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      কুইজ অপশন সিলেক্ট করার সময় হালকা ভাইব্রেশন
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.hapticFeedback}
                    onChange={(e) => {
                      settingsService.setHapticFeedback(e.target.checked);
                      showToast(e.target.checked ? 'হ্যাপটিক ভাইব্রেশন চালু হয়েছে' : 'হ্যাপটিক ভাইব্রেশন বন্ধ হয়েছে');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Daily Quiz Reminder */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('daily_quiz_reminder')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {t('daily_quiz_sub')}
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.notifications.dailyQuizReminder}
                    onChange={(e) => settingsService.setNotificationPref('dailyQuizReminder', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Live Class Alert */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      লাইভ ক্লাসের রিমাইন্ডার
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      ক্লাস শুরুর ১৫ মিনিট আগে অ্যালার্ট
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.notifications.liveReminders}
                    onChange={(e) => settingsService.setNotificationPref('liveReminders', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Wi-Fi only toggle */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Wifi className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('wifi_only_pdf')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {t('wifi_only_sub')}
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.wifiOnlyPdf}
                    onChange={(e) => {
                      settingsService.setWifiOnlyPdf(e.target.checked);
                      showToast(e.target.checked ? 'Wi-Fi অনলি ডাউনলোড চালু' : 'সব নেটওয়ার্কে ডাউনলোড অনুমোদিত');
                    }}
                    className="sr-only peer"
                  />
                  <div className={toggleTrackCls} />
                </label>
              </div>

              {/* Notification Details & Offline Files */}
              <div className="p-3 bg-slate-50/70 dark:bg-[#0D1526] grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowNotificationModal(true)}
                  className="min-h-[48px] px-3 py-2 rounded-xl bg-white dark:bg-[#131D33] border border-slate-200/80 dark:border-slate-700/80 text-left hover:border-emerald-400 transition-all cursor-pointer flex items-center justify-between gap-2 group"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate">
                      নোটিফিকেশন তালিকা
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                      কাস্টমাইজ করুন
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowDownloadsModal(true)}
                  className="min-h-[48px] px-3 py-2 rounded-xl bg-white dark:bg-[#131D33] border border-slate-200/80 dark:border-slate-700/80 text-left hover:border-emerald-400 transition-all cursor-pointer flex items-center justify-between gap-2 group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        ডাউনলোড ফাইল
                      </span>
                      {downloadsCount > 0 && (
                        <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black px-1.5 rounded-md tabular-nums">
                          {downloadsCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                      অফলাইন সংগ্রহ
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              </div>
            </div>
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 4: SECURITY & PRIVACY (নিরাপত্তা ও প্রাইভেসি)
           ======================================================== */}
        <EditableElement
          elementKey="settings_security_card"
          titleBn={getCmsText('settings_security_card', 'নিরাপত্তা ও প্রাইভেসি').title}
          type="section"
          initialData={
            getCmsText('settings_security_card', 'নিরাপত্তা ও প্রাইভেসি').elem || {
              elementKey: 'settings_security_card',
              titleBn: 'নিরাপত্তা ও প্রাইভেসি',
              badgeText: 'সুরক্ষিত',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 4 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{getCmsText('settings_security_card', 'নিরাপত্তা ও অ্যাক্সেস').title}</span>
              </h2>
              <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-800/70">
                {getCmsText('settings_security_card', '').elem?.badgeText || 'সুরক্ষিত'}
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden">
              {/* Change Password */}
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('change_password_btn')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      লগইন পাসওয়ার্ড পরিবর্তন বা আপডেট করুন
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Active Device & Security Sessions */}
              <button
                type="button"
                onClick={() => setShowActivityModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      সক্রিয় ডিভাইস ও সেশন
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      অন্যান্য ডিভাইস থেকে লগআউট ও সুরক্ষা ট্র্যাকিং
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Password Reset option */}
              <button
                type="button"
                onClick={handleTriggerResetFlow}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      পাসওয়ার্ড রিসেট বা রিকভারি
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      রোল বা পাসওয়ার্ড ভুলে গেলে ওটিপির মাধ্যমে পুনরুদ্ধার করুন
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Privacy Settings */}
              <button
                type="button"
                onClick={() => setShowPrivacySettingsModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Eye className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      প্রাইভেসি ও দৃশ্যমানতা
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      দৃশ্যমানতা: {settings.privacy?.profileVisibility === 'private' ? 'প্রাইভেট' : settings.privacy?.profileVisibility === 'friends' ? 'সহপাঠী' : 'পাবলিক'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 5: DATA, STORAGE & SUPPORT (ডাটা, সহায়তা ও অ্যাপ তথ্য)
           ======================================================== */}
        <EditableElement
          elementKey="settings_support_storage_card"
          titleBn={getCmsText('settings_support_storage_card', 'ডাটা, সহায়তা ও অ্যাপ তথ্য').title}
          type="section"
          initialData={
            getCmsText('settings_support_storage_card', 'ডাটা, সহায়তা ও অ্যাপ তথ্য').elem || {
              elementKey: 'settings_support_storage_card',
              titleBn: 'ডাটা, সহায়তা ও অ্যাপ তথ্য',
            }
          }
          disableDirectClick={!isEditModeActive}
        >
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 5 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{getCmsText('settings_support_storage_card', 'সিস্টেম ও সহায়তা').title}</span>
              </h2>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden">
              {/* Cache Storage Row */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      ক্যাশ স্টোরেজ ({cacheSize})
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      অস্থায়ী মেমোরি পরিষ্কার করুন (ডাটা অক্ষত থাকবে)
                    </span>
                  </div>
                </div>
                {showClearCacheConfirm ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isClearingCache}
                      onClick={() => setShowClearCacheConfirm(false)}
                      className="min-h-[34px] text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      না
                    </button>
                    <button
                      type="button"
                      disabled={isClearingCache}
                      onClick={handleClearCache}
                      className="min-h-[34px] text-xs font-bold px-3 py-1 rounded-lg bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                    >
                      {isClearingCache ? 'সাফ হচ্ছে...' : 'সাফ করুন'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowClearCacheConfirm(true)}
                    className="min-h-[34px] text-xs font-bold px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors shrink-0"
                  >
                    ক্যাশ সাফ
                  </button>
                )}
              </div>

              {/* Export Account & Study Backup */}
              <button
                type="button"
                onClick={handleExportDataBackup}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <FileDown className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      অ্যাকাউন্ট ও পড়াশোনার ডাটা ব্যাকআপ
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      প্রোফাইল ও সেটিংসের নিরাপদ JSON ব্যাকআপ ডাউনলোড করুন
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Privacy Policy */}
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('privacy_policy')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      ব্যবহারকারীর তথ্যের নিরাপত্তা নীতি
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Help & FAQ */}
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      {t('help_support')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      সচরাচর জিজ্ঞাসা ও সাহায্য কেন্দ্র
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* Feedback */}
              <button
                type="button"
                onClick={() => setShowFeedbackModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[56px] text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block">
                      মতামত ও পরামর্শ
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      অ্যাপের মানোন্নয়নে আপনার মতামত লিখুন
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              {/* About & App Version */}
              <div className="flex items-center justify-between px-4 py-3 min-h-[56px] gap-3">
                <button
                  type="button"
                  onClick={() => setShowAboutModal(true)}
                  className="flex items-center gap-3 text-left cursor-pointer min-w-0"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Info className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block truncate">
                      {getCmsText('settings_about_row', t('about_hasiblearn')).title}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      ভার্সন {globalConfig.appVersion || settings.appVersion}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleCheckUpdate}
                  disabled={isCheckingUpdate}
                  className="min-h-[34px] flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer shrink-0"
                  title="আপডেট চেক করুন"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdate ? 'চেক হচ্ছে...' : 'আপডেট'}</span>
                </button>
              </div>

              {updateMessage && (
                <div className="px-4 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{updateMessage}</span>
                </div>
              )}

              {/* Reset Settings to Default */}
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="w-full flex items-center justify-between px-4 py-3 min-h-[52px] text-left hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400 text-[13px] font-bold">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <span>পছন্দসমূহ ডিফল্ট মানে রিসেট</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 6: SOCIAL MEDIA LINKS (সামাজিক যোগাযোগ মাধ্যম)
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
          <section className="hl-premier-stagger space-y-2" style={{ '--hl-stagger': 6 } as React.CSSProperties}>
            <div className="flex items-center justify-between px-1 gap-2">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{getCmsText('settings_social_media_card', 'সামাজিক যোগাযোগ মাধ্যম').title}</span>
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAdminProfileModal(true)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400 transition-colors cursor-pointer"
                >
                  প্রোফাইল দেখুন
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsManagingSocial((v) => !v);
                      resetSocialForm();
                    }}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    {isManagingSocial ? 'বন্ধ করুন' : 'লিংক ম্যানেজ করুন'}
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200/85 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
              {/* Public Founder & Admin Profile Banner */}
              <button
                type="button"
                onClick={() => setShowAdminProfileModal(true)}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-gradient-to-r from-emerald-50/85 via-teal-50/50 to-slate-50 dark:from-emerald-950/35 dark:via-[#142235] dark:to-[#111A2E] border border-emerald-200/75 dark:border-emerald-800/50 hover:border-emerald-400 transition-all text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeAvatar
                    name={publicAdminProfile.name}
                    src={sanitizeAvatarSrc(publicAdminProfile.avatarUrl)}
                    className="w-10 h-10 rounded-xl border border-emerald-200 dark:border-emerald-700 shrink-0"
                    fallbackClassName="bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-black text-sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {publicAdminProfile.name}
                      </span>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300 truncate">
                      {publicAdminProfile.titleBn} · প্রোফাইল ও সব লিংক দেখুন
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              {/* Public Active Links List */}
              {socialLinks.filter((l) => l.enabled && l.url).length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 py-1">
                  এখনো কোনো সামাজিক যোগাযোগ মাধ্যম যুক্ত করা হয়নি।
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                          className="hl-premier-card flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#162038] border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-400 dark:hover:border-emerald-500 transition-all group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                meta?.colorClass || 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                              }`}
                            >
                              {renderSocialPlatformIcon(link.platform)}
                            </span>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                {link.labelBn}
                              </span>
                              {link.handleOrDescBn && (
                                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                                  {link.handleOrDescBn}
                                </span>
                              )}
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 shrink-0" />
                        </a>
                      );
                    })}
                </div>
              )}

              {/* Admin-Only Management Panel */}
              {isAdmin && isManagingSocial && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  {socialError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{socialError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveSocialLinkForm} className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#0B1221] border border-slate-200/80 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {editingSocialId ? 'লিংক সম্পাদনা করুন' : 'নতুন সামাজিক লিংক যোগ করুন'}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <AutoPositionSelect
                        value={socialForm.platform}
                        onChange={(val) => setSocialForm((f) => ({ ...f, platform: val as SocialPlatform }))}
                        options={SOCIAL_PLATFORM_OPTIONS.map((p) => ({ value: p.value, label: p.label }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs font-semibold text-slate-800 dark:text-slate-100"
                        ariaLabel="প্ল্যাটফর্ম নির্বাচন"
                      />
                      <input
                        type="text"
                        value={socialForm.labelBn}
                        onChange={(e) => setSocialForm((f) => ({ ...f, labelBn: e.target.value }))}
                        placeholder="শিরোনাম (যেমন: অফিসিয়াল পেজ)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={socialForm.handleOrDescBn}
                        onChange={(e) => setSocialForm((f) => ({ ...f, handleOrDescBn: e.target.value }))}
                        placeholder="হ্যান্ডেল বা বিবরণ (ঐচ্ছিক)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                      <input
                        type="text"
                        value={socialForm.url}
                        onChange={(e) => setSocialForm((f) => ({ ...f, url: e.target.value }))}
                        placeholder="https://facebook.com/..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={socialForm.enabled}
                          onChange={(e) => setSocialForm((f) => ({ ...f, enabled: e.target.checked }))}
                          className="accent-emerald-600"
                        />
                        <span>সকল শিক্ষার্থীর জন্য দৃশ্যমান</span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        {editingSocialId && (
                          <button
                            type="button"
                            onClick={resetSocialForm}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                          >
                            বাতিল
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={socialBusy}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                        >
                          {socialBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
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
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#162038] border border-slate-200/70 dark:border-slate-700/70"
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
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                নিশ্চিত
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteSocialId(null)}
                                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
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
                                {item.enabled ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-amber-500" />}
                              </button>
                              <button
                                type="button"
                                disabled={socialBusy || idx === 0}
                                onClick={() => handleMoveSocialLink(item.id, 'up')}
                                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                title="উপরে নিন"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={socialBusy || idx === socialLinks.length - 1}
                                onClick={() => handleMoveSocialLink(item.id, 'down')}
                                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                title="নিচে নিন"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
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
                                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 cursor-pointer"
                                title="সম্পাদনা"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteSocialId(item.id)}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
          </section>
        </EditableElement>

        {/* ========================================================
            SECTION 7: LOGOUT (লগআউট)
           ======================================================== */}
        <div className="pt-1">
          {showLogoutConfirm ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 shadow-xs space-y-3 transition-colors">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                <LogOut className="w-4 h-4" />
                <span className="text-xs font-bold">{t('logout_confirm_title')}</span>
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                {t('logout_confirm_msg')}
              </p>
              <div className="flex items-center gap-2.5 pt-0.5">
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  disabled={isLoggingOut}
                  onClick={() => setShowLogoutConfirm(false)}
                  className="min-h-[42px] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-xs"
                >
                  {t('cancel')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  fullWidth
                  isLoading={isLoggingOut}
                  onClick={handleLogout}
                  className="min-h-[42px] bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  {t('logout_confirm_yes')}
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl border border-rose-200/90 dark:border-rose-900/60 bg-white dark:bg-[#111A2E] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-[0.99] font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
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

      <PublicAdminProfileModal
        isOpen={showAdminProfileModal}
        onClose={() => setShowAdminProfileModal(false)}
        isAdmin={isAdmin}
        onOpenSettings={() => setIsManagingSocial(true)}
        onOpenOwnProfile={() => setShowProfileModal(true)}
      />
    </div>
  );
};
