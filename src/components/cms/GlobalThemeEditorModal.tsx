import React, { useState, useEffect } from 'react';
import {
  Palette,
  Check,
  RotateCcw,
  Sparkles,
  Sun,
  Moon,
  Layers,
  Save,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Type,
  Layout,
  Eye,
} from 'lucide-react';
import { UniversalModal } from '../common/UniversalModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  themeEngineService,
  PRESET_THEME_PALETTES,
  generateHarmonicPalette,
  ColorPalette,
  DesignTokens,
} from '../../services/themeEngineService';
import { cmsService } from '../../services/cmsService';
import { authService } from '../../services/authService';

interface GlobalThemeEditorModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const GlobalThemeEditorModal: React.FC<GlobalThemeEditorModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { isThemeModalOpen, closeThemeModal, triggerRefresh } = useAdminEdit();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isThemeModalOpen;
  const onClose = propOnClose || closeThemeModal;

  // Selected preset or custom
  const [selectedPreset, setSelectedPreset] = useState<string>('blue');
  const [customPrimaryHex, setCustomPrimaryHex] = useState<string>('#2563EB');
  const [palette, setPalette] = useState<ColorPalette>(() =>
    generateHarmonicPalette('#2563EB')
  );

  // Advanced color overrides
  const [accentColor, setAccentColor] = useState<string>('#10B981');
  const [headerBg, setHeaderBg] = useState<string>('#FFFFFF');
  const [cardBg, setCardBg] = useState<string>('#FFFFFF');
  const [textColor, setTextColor] = useState<string>('#0F172A');
  const [buttonBg, setButtonBg] = useState<string>('#2563EB');
  const [buttonTextColor, setButtonTextColor] = useState<string>('#FFFFFF');
  const [borderColor, setBorderColor] = useState<string>('#E2E8F0');
  const [radiusPreset, setRadiusPreset] = useState<'compact' | 'modern' | 'rounded'>('modern');
  const [shadowPreset, setShadowPreset] = useState<'subtle' | 'soft' | 'depth'>('soft');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<'presets' | 'custom' | 'tokens' | 'preview'>('presets');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load existing saved global theme
  useEffect(() => {
    if (isOpen) {
      const current = themeEngineService.getTheme('job_solution');
      if (current) {
        setCustomPrimaryHex(current.primaryHex);
        setPalette(current.palette);
        setButtonBg(current.primaryHex);
        setAccentColor(current.palette.accent || '#10B981');
      }

      // Check for custom stored global theme
      try {
        const storedTheme = localStorage.getItem('hasiblearn_global_theme_custom');
        if (storedTheme) {
          const parsed = JSON.parse(storedTheme);
          if (parsed.customPrimaryHex) setCustomPrimaryHex(parsed.customPrimaryHex);
          if (parsed.accentColor) setAccentColor(parsed.accentColor);
          if (parsed.headerBg) setHeaderBg(parsed.headerBg);
          if (parsed.cardBg) setCardBg(parsed.cardBg);
          if (parsed.textColor) setTextColor(parsed.textColor);
          if (parsed.buttonBg) setButtonBg(parsed.buttonBg);
          if (parsed.buttonTextColor) setButtonTextColor(parsed.buttonTextColor);
          if (parsed.borderColor) setBorderColor(parsed.borderColor);
          if (parsed.radiusPreset) setRadiusPreset(parsed.radiusPreset);
          if (parsed.shadowPreset) setShadowPreset(parsed.shadowPreset);
          if (parsed.isDarkMode !== undefined) setIsDarkMode(parsed.isDarkMode);
        }
      } catch {}
    }
  }, [isOpen]);

  const handleSelectPreset = (key: string, hex: string) => {
    setSelectedPreset(key);
    setCustomPrimaryHex(hex);
    const newPal = generateHarmonicPalette(hex);
    setPalette(newPal);
    setButtonBg(hex);
    setAccentColor(newPal.accent);
  };

  const handleCustomColorChange = (hex: string) => {
    setCustomPrimaryHex(hex);
    const newPal = generateHarmonicPalette(hex);
    setPalette(newPal);
    setButtonBg(hex);
    setAccentColor(newPal.accent);
  };

  const applyCssVariables = (data: {
    primary: string;
    accent: string;
    headerBg: string;
    cardBg: string;
    textColor: string;
    buttonBg: string;
    buttonTextColor: string;
    borderColor: string;
    radiusPreset: string;
    palette: ColorPalette;
    isDark: boolean;
  }) => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', data.primary);
    root.style.setProperty('--color-primary-dark', data.palette.primaryDark);
    root.style.setProperty('--color-primary-light', data.palette.primaryLight);
    root.style.setProperty('--color-accent', data.accent);
    root.style.setProperty('--color-bg-tint', data.palette.bgTint);
    root.style.setProperty('--color-surface-tint', data.palette.surfaceTint);
    root.style.setProperty('--color-border-custom', data.borderColor);
    root.style.setProperty('--color-card-bg-custom', data.cardBg);
    root.style.setProperty('--color-header-bg-custom', data.headerBg);
    root.style.setProperty('--color-button-bg-custom', data.buttonBg);
    root.style.setProperty('--color-button-text-custom', data.buttonTextColor);
    root.style.setProperty('--color-text-custom', data.textColor);

    const radiusMap: Record<string, string> = {
      compact: '8px',
      modern: '16px',
      rounded: '24px',
    };
    root.style.setProperty('--radius-custom', radiusMap[data.radiusPreset] || '16px');

    if (data.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const handleSaveTheme = async () => {
    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    const themePayload = {
      customPrimaryHex,
      palette,
      accentColor,
      headerBg,
      cardBg,
      textColor,
      buttonBg,
      buttonTextColor,
      borderColor,
      radiusPreset,
      shadowPreset,
      isDarkMode,
      updatedAt: new Date().toISOString(),
    };

    try {
      await themeEngineService.updateSectionThemeAsync(
        'job_solution',
        customPrimaryHex,
        true,
        authService.getCurrentUserSync(),
        'গ্লোবাল থিম হালনাগাদ'
      );

      const cmsOk = await cmsService.savePageOverride('global_theme', 'themeConfig', themePayload, {
        pageKey: 'global_theme',
        pageTitleBn: 'গ্লোবাল থিম কনফিগারেশন',
        pageType: 'system',
      });
      if (!cmsOk) {
        throw new Error('সার্ভারে গ্লোবাল থিম সংরক্ষণ করা যায়নি।');
      }

      applyCssVariables({
        primary: customPrimaryHex,
        accent: accentColor,
        headerBg,
        cardBg,
        textColor,
        buttonBg,
        buttonTextColor,
        borderColor,
        radiusPreset,
        palette,
        isDark: isDarkMode,
      });

      try {
        localStorage.setItem('hasiblearn_global_theme_custom', JSON.stringify(themePayload));
      } catch {}

      setSuccessMsg('থিম সফলভাবে সংরক্ষিত ও কার্যকর করা হয়েছে!');
      triggerRefresh();

      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err?.message || 'সার্ভারে থিম সংরক্ষণ ব্যর্থ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    const defaultHex = '#2563EB';
    const defPal = generateHarmonicPalette(defaultHex);
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await themeEngineService.resetToDefaultsAsync(authService.getCurrentUserSync());
      await cmsService.savePageOverride(
        'global_theme',
        'themeConfig',
        {
          customPrimaryHex: defaultHex,
          palette: defPal,
          accentColor: '#10B981',
          headerBg: '#FFFFFF',
          cardBg: '#FFFFFF',
          textColor: '#0F172A',
          buttonBg: defaultHex,
          buttonTextColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          radiusPreset: 'modern',
          shadowPreset: 'soft',
          isDarkMode: false,
          updatedAt: new Date().toISOString(),
        },
        {
          pageKey: 'global_theme',
          pageTitleBn: 'গ্লোবাল থিম কনফিগারেশন',
          pageType: 'system',
        }
      );

      setSelectedPreset('blue');
      setCustomPrimaryHex(defaultHex);
      setPalette(defPal);
      setAccentColor('#10B981');
      setHeaderBg('#FFFFFF');
      setCardBg('#FFFFFF');
      setTextColor('#0F172A');
      setButtonBg(defaultHex);
      setButtonTextColor('#FFFFFF');
      setBorderColor('#E2E8F0');
      setRadiusPreset('modern');
      setShadowPreset('soft');
      setIsDarkMode(false);

      applyCssVariables({
        primary: defaultHex,
        accent: '#10B981',
        headerBg: '#FFFFFF',
        cardBg: '#FFFFFF',
        textColor: '#0F172A',
        buttonBg: defaultHex,
        buttonTextColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        radiusPreset: 'modern',
        palette: defPal,
        isDark: false,
      });

      try {
        localStorage.removeItem('hasiblearn_global_theme_custom');
      } catch {}

      triggerRefresh();
      setSuccessMsg('ডিফল্ট থিমে ফিরিয়ে নেওয়া হয়েছে!');
      setTimeout(() => setSuccessMsg(null), 2000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'ডিফল্ট থিমে রিসেট করতে সমস্যা হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title="অ্যাপ-ওয়াইড থিম ও কালার এডিটর"
      maxWidth="xl"
    >
      <div className="space-y-5 font-hind text-slate-800 dark:text-slate-100">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>প্রিসেট প্যালেট</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'custom'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>কাস্টম রং</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tokens')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'tokens'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Layout className="w-4 h-4" />
            <span>লেআউট ও টোকেন</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>লাইভ প্রিভিউ</span>
          </button>
        </div>

        {/* Feedback Banners */}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700/60 rounded-xl text-rose-800 dark:text-rose-300 text-xs sm:text-sm font-bold animate-fadeIn">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: PRESET PALETTES */}
        {activeTab === 'presets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                যেকোনো প্রস্তুত থিম নির্বাচন করুন:
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                এক ক্লিকে পুরো অ্যাপের রং পরিবর্তিত হবে
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {Object.entries(PRESET_THEME_PALETTES).map(([key, item]) => {
                const isSelected = selectedPreset === key || customPrimaryHex.toLowerCase() === item.hex.toLowerCase();
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key, item.hex)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-2xl border-2 transition-all cursor-pointer text-left active:scale-95 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <div
                      className="w-7 h-7 rounded-xl shadow-xs shrink-0 flex items-center justify-center text-white"
                      style={{ backgroundColor: item.hex }}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.nameBn}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.hex}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CUSTOM COLOR CONTROLS */}
        {activeTab === 'custom' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Primary Color Picker */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-bold">
                  মূল প্রাইমারি রং (Primary Brand Color)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customPrimaryHex}
                    onChange={(e) => handleCustomColorChange(e.target.value)}
                    className="w-12 h-10 rounded-xl cursor-pointer border border-slate-300 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={customPrimaryHex}
                    onChange={(e) => handleCustomColorChange(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    placeholder="#2563EB"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  এই রঙ থেকে স্বয়ংক্রিয়ভাবে ১৪টি হারমোনিক টোন তৈরি হবে (বাটন, ব্যানার, ফোকাস রিং, ইত্যাদি)।
                </p>
              </div>

              {/* Accent Color */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-bold">
                  অ্যাকসেন্ট রং (Accent / Highlight Color)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-12 h-10 rounded-xl cursor-pointer border border-slate-300 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  বিশেষ ব্যাজ, স্ট্রিক, হাইলাইট ও আকর্ষণীয় উপাদানে ব্যবহৃত হয়।
                </p>
              </div>

              {/* Header Background */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-bold">
                  হেডার ব্যাকগ্রাউন্ড রং (Header Background)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={headerBg}
                    onChange={(e) => setHeaderBg(e.target.value)}
                    className="w-12 h-10 rounded-xl cursor-pointer border border-slate-300 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={headerBg}
                    onChange={(e) => setHeaderBg(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Button Background */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-bold">
                  বাটন ব্যাকগ্রাউন্ড রং (Button Color)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={buttonBg}
                    onChange={(e) => setButtonBg(e.target.value)}
                    className="w-12 h-10 rounded-xl cursor-pointer border border-slate-300 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={buttonBg}
                    onChange={(e) => setButtonBg(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Dark Mode Quick Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                {isDarkMode ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
                <div>
                  <div className="text-xs font-bold">ডার্ক মোড মোড প্রিফারেন্স</div>
                  <div className="text-[11px] text-slate-500">রাতের পড়ার উপযোগী গভীর ব্যাকগ্রাউন্ড</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isDarkMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                {isDarkMode ? 'ডার্ক মোড সক্রিয়' : 'লাইট মোড সক্রিয়'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: DESIGN TOKENS & PRESETS */}
        {activeTab === 'tokens' && (
          <div className="space-y-4">
            {/* Border Radius Presets */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="block text-xs font-bold">
                বর্ডার ব্যাসার্ধ (Corner Radius Preset)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['compact', 'modern', 'rounded'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRadiusPreset(r)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      radiusPreset === r
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600'
                    }`}
                  >
                    {r === 'compact' && 'কমপ্যাক্ট (8px)'}
                    {r === 'modern' && 'মডার্ন (16px)'}
                    {r === 'rounded' && 'রাউন্ডেড (24px)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Shadow Elevation Presets */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="block text-xs font-bold">
                ছায়া ও গভীরতা (Elevation / Shadow Preset)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['subtle', 'soft', 'depth'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setShadowPreset(s)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      shadowPreset === s
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600'
                    }`}
                  >
                    {s === 'subtle' && 'সাবটল (মৃদু)'}
                    {s === 'soft' && 'সফট (স্বাভাবিক)'}
                    {s === 'depth' && 'ডেপথ (গভীর)'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LIVE PREVIEW OF COMPONENTS */}
        {activeTab === 'preview' && (
          <div className="p-4 rounded-3xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              কম্পোনেন্ট লাইভ প্রিভিউ:
            </div>

            {/* Mock Header */}
            <div
              className="p-3 rounded-2xl border shadow-sm flex items-center justify-between"
              style={{ backgroundColor: headerBg, borderColor: borderColor }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: customPrimaryHex }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-sm" style={{ color: textColor }}>
                  Hasib Learn
                </span>
              </div>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: accentColor }}
              >
                PRO
              </span>
            </div>

            {/* Mock Card with Button & Badge */}
            <div
              className="p-4 rounded-2xl border shadow-sm space-y-3"
              style={{ backgroundColor: cardBg, borderColor: borderColor }}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold" style={{ color: textColor }}>
                  বিসিএস ও সরকারি চাকরি মডেল টেস্ট
                </h4>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-lg"
                  style={{
                    backgroundColor: palette.bgTint,
                    color: palette.textAccent,
                    borderColor: palette.borderColor,
                  }}
                >
                  নতুন
                </span>
              </div>
              <p className="text-xs text-slate-500">
                বিগত প্রশ্ন ও অধ্যায়ভিত্তিক নির্ভুল সমাধান।
              </p>
              <button
                type="button"
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold shadow-md transition-all"
                style={{ backgroundColor: buttonBg, color: buttonTextColor }}
              >
                অনুশীলন শুরু করুন
              </button>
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
              onClick={handleSaveTheme}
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
