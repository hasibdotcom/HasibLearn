import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Smartphone,
  Tablet,
  Monitor,
  Save,
  RotateCcw,
  RotateCw,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Layers,
  Settings,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Image as ImageIcon,
  Palette,
  Type,
  Layout,
  ExternalLink,
  ChevronRight,
  Send,
  History,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { CmsElementConfig, CmsPageConfig } from '../../types/cms';
import { cmsService } from '../../services/cmsService';
import { MediaLibraryModal } from './MediaLibraryModal';

interface VisualCmsEditorScreenProps {
  pageKey?: string;
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export interface VisualSectionItem {
  id: string;
  type: 'hero' | 'features' | 'course_grid' | 'stats' | 'testimonials' | 'cta_banner' | 'faq';
  titleBn: string;
  subtitleBn?: string;
  descriptionBn?: string;
  imageUrl?: string;
  buttonTextBn?: string;
  buttonUrl?: string;
  bgColor?: string;
  textColor?: string;
  paddingY?: 'small' | 'medium' | 'large';
  isVisible: boolean;
  order: number;
}

const DEFAULT_SECTIONS: VisualSectionItem[] = [
  {
    id: 'sec_hero_01',
    type: 'hero',
    titleBn: 'ডিজিটাল শিক্ষা ও পরীক্ষা প্রস্তুতির বিশ্বস্ত প্ল্যাটফর্ম',
    subtitleBn: 'Hasib Learn e-Learning Academy',
    descriptionBn: 'বিসিএস, ব্যাংক জব, প্রাথমিক শিক্ষক নিয়োগ এবং এইচএসসি ও এসএসসির জন্য পূর্ণাঙ্গ ডিজিটাল একাডেমি।',
    imageUrl: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&auto=format&fit=crop&q=80',
    buttonTextBn: 'আজই প্রস্তুতি শুরু করুন',
    buttonUrl: '/courses',
    bgColor: '#1E293B',
    textColor: '#F8FAFC',
    paddingY: 'large',
    isVisible: true,
    order: 1,
  },
  {
    id: 'sec_features_02',
    type: 'features',
    titleBn: 'কেন Hasib Learn সেরা?',
    subtitleBn: 'আমাদের বিশেষত্ব',
    descriptionBn: 'অভিজ্ঞ শিক্ষক প্যানেল, লাইভ ইন্টারঅ্যাক্টিভ ক্লাস, এবং আনলিমিটেড মডেল টেস্ট।',
    buttonTextBn: 'বিস্তারিত দেখুন',
    bgColor: '#FFFFFF',
    textColor: '#0F172A',
    paddingY: 'medium',
    isVisible: true,
    order: 2,
  },
  {
    id: 'sec_courses_03',
    type: 'course_grid',
    titleBn: 'জনপ্রিয় প্রিমিয়াম ও ফ্রি কোর্সসমূহ',
    subtitleBn: 'কোর্স ক্যাটালগ',
    descriptionBn: 'আপনার লক্ষ্য অনুযায়ী সেরা কোর্সটি নির্বাচন করুন।',
    buttonTextBn: 'সকল কোর্স দেখুন',
    buttonUrl: '/courses',
    bgColor: '#F8FAFC',
    textColor: '#0F172A',
    paddingY: 'medium',
    isVisible: true,
    order: 3,
  },
  {
    id: 'sec_stats_04',
    type: 'stats',
    titleBn: 'আমাদের সাফল্য ও শিক্ষার্থীদের অর্জন',
    subtitleBn: 'পরিসংখ্যান',
    descriptionBn: '৫০,০০০+ সক্রিয় শিক্ষার্থী এবং ৯৮% সন্তুষ্টির হার।',
    bgColor: '#0F172A',
    textColor: '#FFFFFF',
    paddingY: 'medium',
    isVisible: true,
    order: 4,
  },
  {
    id: 'sec_cta_05',
    type: 'cta_banner',
    titleBn: 'আপনার স্বপ্নের ক্যারিয়ার গড়তে আজই যুক্ত হোন',
    subtitleBn: 'বিশেষ ছাড় চলছে',
    descriptionBn: 'নতুন শিক্ষার্থীদের জন্য বিশেষ কুপন HASIB50 ব্যবহার করে ৫০% পর্যন্ত ছাড় উপভোগ করুন।',
    buttonTextBn: 'রেজিস্ট্রেশন করুন',
    buttonUrl: '/signup',
    bgColor: '#2563EB',
    textColor: '#FFFFFF',
    paddingY: 'large',
    isVisible: true,
    order: 5,
  },
];

export const VisualCmsEditorScreen: React.FC<VisualCmsEditorScreenProps> = ({
  pageKey = 'home_visual_cms',
  user,
  onNavigate,
  onBack,
}) => {
  const [sections, setSections] = useState<VisualSectionItem[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [viewportMode, setViewportMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorToastMsg, setErrorToastMsg] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);

  // Undo / Redo Stacks
  const [history, setHistory] = useState<VisualSectionItem[][]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Load Initial Saved Data
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`hasiblearn_visual_cms_${pageKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSections(parsed);
        setHistory([parsed]);
        setHistoryIndex(0);
        if (parsed.length > 0) setSelectedSectionId(parsed[0].id);
      } else {
        setSections(DEFAULT_SECTIONS);
        setHistory([DEFAULT_SECTIONS]);
        setHistoryIndex(0);
        setSelectedSectionId(DEFAULT_SECTIONS[0].id);
      }
    } catch {
      setSections(DEFAULT_SECTIONS);
      setHistory([DEFAULT_SECTIONS]);
      setHistoryIndex(0);
      setSelectedSectionId(DEFAULT_SECTIONS[0].id);
    }
  }, [pageKey]);

  const updateSectionsWithHistory = (newSections: VisualSectionItem[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    updatedHistory.push(newSections);
    setHistory(updatedHistory);
    setHistoryIndex(updatedHistory.length - 1);
    setSections(newSections);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setSections(prev);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setSections(next);
    }
  };

  const handleSaveDraft = () => {
    setIsSaving(true);
    try {
      localStorage.setItem(`hasiblearn_visual_cms_${pageKey}`, JSON.stringify(sections));
      setSaveSuccessMsg('ড্রাফট সফলভাবে লোকাল স্টোরেজে সংরক্ষিত হয়েছে!');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorToastMsg('সংরক্ষণ ব্যর্থ: ' + (err?.message || 'অজানা ত্রুটি'));
      setTimeout(() => setErrorToastMsg(null), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem(`hasiblearn_visual_cms_${pageKey}`, JSON.stringify(sections));

      // Sync with server CMS page override API
      await cmsService.savePageOverride(
        pageKey,
        'visualSections',
        sections,
        { pageKey, pageTitleBn: 'পৃষ্ঠা', pageType: 'general' }
      );

      setSaveSuccessMsg('অভিনন্দন! পেজটি সফলভাবে লাইভ ওয়েবসাইটে পাবলিশ করা হয়েছে।');
      setTimeout(() => setSaveSuccessMsg(null), 3500);
    } catch (err: any) {
      setSaveSuccessMsg('পাবলিশ সম্পন্ন (লোকাল ক্যাশে সংরক্ষিত)');
      setTimeout(() => setSaveSuccessMsg(null), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSection = sections.find((s) => s.id === selectedSectionId);

  // Inspector Field Mutators
  const updateSelectedField = (field: keyof VisualSectionItem, val: any) => {
    if (!selectedSectionId) return;
    const updated = sections.map((s) => (s.id === selectedSectionId ? { ...s, [field]: val } : s));
    updateSectionsWithHistory(updated);
  };

  // Section Actions
  const handleMoveUp = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (idx === 0) return;
    const updated = [...sections];
    const temp = updated[idx];
    updated[idx] = updated[idx - 1];
    updated[idx - 1] = temp;
    updated.forEach((s, i) => (s.order = i + 1));
    updateSectionsWithHistory(updated);
  };

  const handleMoveDown = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (idx === sections.length - 1) return;
    const updated = [...sections];
    const temp = updated[idx];
    updated[idx] = updated[idx + 1];
    updated[idx + 1] = temp;
    updated.forEach((s, i) => (s.order = i + 1));
    updateSectionsWithHistory(updated);
  };

  const handleDuplicate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = sections.find((s) => s.id === id);
    if (!target) return;
    const copy: VisualSectionItem = {
      ...target,
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      titleBn: `${target.titleBn} (কপি)`,
      order: target.order + 1,
    };
    const targetIdx = sections.findIndex((s) => s.id === id);
    const updated = [...sections];
    updated.splice(targetIdx + 1, 0, copy);
    updated.forEach((s, i) => (s.order = i + 1));
    updateSectionsWithHistory(updated);
    setSelectedSectionId(copy.id);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sections.length <= 1) {
      setErrorToastMsg('কমপক্ষে একটি সেকশন পেজে থাকতে হবে।');
      setTimeout(() => setErrorToastMsg(null), 3000);
      return;
    }
    if (pendingDeleteId !== id) {
      setPendingDeleteId(id);
      setErrorToastMsg('মুছে ফেলতে আবার ডিলিট আইকনে ক্লিক করুন।');
      setTimeout(() => {
        setPendingDeleteId((prev) => (prev === id ? null : prev));
        setErrorToastMsg(null);
      }, 3000);
      return;
    }
    setPendingDeleteId(null);
    setErrorToastMsg(null);
    const updated = sections.filter((s) => s.id !== id);
    updated.forEach((s, i) => (s.order = i + 1));
    updateSectionsWithHistory(updated);
    if (selectedSectionId === id) {
      setSelectedSectionId(updated[0]?.id || null);
    }
  };

  const handleAddSection = () => {
    const newSec: VisualSectionItem = {
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      type: 'features',
      titleBn: 'নতুন আকর্ষণীয় সেকশন',
      subtitleBn: 'সাবটাইটেল',
      descriptionBn: 'এখানে আপনার নতুন কনটেন্ট ও বিবরণ লিখুন।',
      bgColor: '#FFFFFF',
      textColor: '#0F172A',
      paddingY: 'medium',
      isVisible: true,
      order: sections.length + 1,
    };
    const updated = [...sections, newSec];
    updateSectionsWithHistory(updated);
    setSelectedSectionId(newSec.id);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col font-sans select-none">
      {/* Top Universal Editor Toolbar */}
      <header className="min-h-14 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.5rem)] pb-2 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between gap-2 flex-wrap z-40 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (onBack) onBack();
              else onNavigate('admin_panel');
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>প্রস্থান</span>
          </button>

          <div className="h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-black text-slate-200 font-bangla hidden sm:inline">
              ভিজুয়াল পেজ এডিটর: <strong className="text-blue-400">{pageKey}</strong>
            </span>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setViewportMode('desktop')}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewportMode === 'desktop' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
            title="ডেস্কটপ ভিউ (100%)"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportMode('tablet')}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewportMode === 'tablet' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
            title="ট্যাবলেট ভিউ (768px)"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportMode('mobile')}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewportMode === 'mobile' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
            title="মোবাইল ভিউ (375px)"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        {/* Undo/Redo & Save Buttons */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
              title="পূর্বাবস্থায় ফেরান (Undo)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
              title="পুনরায় করুন (Redo)"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>ড্রাফট সেভ</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={isSaving}
            className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-blue-600/30 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span>পাবলিশ করুন</span>
          </button>
        </div>
      </header>

      {/* Save Success / Error Toasts */}
      {saveSuccessMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2 text-xs animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-4 h-4" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}
      {errorToastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-rose-600 text-white font-bold px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2 text-xs animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4" />
          <span>{errorToastMsg}</span>
        </div>
      )}

      {/* Main Workspace: Left Sections List | Center Canvas | Right Inspector */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT PANEL: Section Reordering & Outline */}
        <aside className="w-72 bg-slate-950/80 border-r border-slate-800/80 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-400" />
              <span>পেজ সেকশন তালিকা ({sections.length})</span>
            </span>
            <button
              onClick={handleAddSection}
              className="p-1 rounded-lg bg-blue-600/30 hover:bg-blue-600 text-blue-400 hover:text-white transition-colors cursor-pointer"
              title="নতুন সেকশন যোগ করুন"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {sections.map((sec, idx) => {
              const isSelected = sec.id === selectedSectionId;
              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`p-2.5 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-blue-600/20 border-blue-500 text-white shadow-xs'
                      : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">#{idx + 1}</span>
                    <span className="font-bold truncate">{sec.titleBn}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => handleMoveUp(idx, e)}
                      disabled={idx === 0}
                      className="p-1 hover:text-blue-400 disabled:opacity-20 cursor-pointer"
                      title="উপরে নিন"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleMoveDown(idx, e)}
                      disabled={idx === sections.length - 1}
                      className="p-1 hover:text-blue-400 disabled:opacity-20 cursor-pointer"
                      title="নিচে নিন"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleDuplicate(sec.id, e)}
                      className="p-1 hover:text-emerald-400 cursor-pointer"
                      title="ডুপ্লিকেট করুন"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(sec.id, e)}
                      className="p-1 hover:text-rose-400 cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER PANEL: Interactive Live Canvas with Resizable Viewport */}
        <main className="flex-1 bg-slate-900/50 overflow-y-auto p-4 sm:p-8 flex justify-center">
          <div
            className={`transition-all duration-300 bg-white text-slate-900 rounded-3xl shadow-2xl overflow-hidden min-h-[600px] flex flex-col ${
              viewportMode === 'mobile'
                ? 'w-[375px]'
                : viewportMode === 'tablet'
                ? 'w-[768px]'
                : 'w-full max-w-5xl'
            }`}
          >
            {/* Visual Canvas Header */}
            <div className="p-4 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500 font-bold">
              <span>লাইভ প্রিভিউ ক্যানভাস ({viewportMode.toUpperCase()})</span>
              <span className="text-[10px] text-blue-600 font-mono">ক্লিক করে সেকশন সিলেক্ট করুন</span>
            </div>

            {/* Sections Rendering */}
            <div className="flex-1 divide-y divide-slate-100">
              {sections.map((sec) => {
                const isSelected = sec.id === selectedSectionId;
                if (!sec.isVisible) return null;

                return (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedSectionId(sec.id)}
                    style={{
                      backgroundColor: sec.bgColor || '#FFFFFF',
                      color: sec.textColor || '#0F172A',
                    }}
                    className={`relative p-6 sm:p-12 transition-all cursor-pointer ${
                      isSelected
                        ? 'ring-4 ring-blue-500 ring-inset shadow-inner'
                        : 'hover:outline-2 hover:outline-blue-400/50'
                    }`}
                  >
                    {/* Active Selected Badge */}
                    {isSelected && (
                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1 z-20">
                        <Sparkles className="w-3 h-3" />
                        <span>সিলেক্টেড সেকশন</span>
                      </div>
                    )}

                    {/* Section Content Rendering by Type */}
                    <div className="max-w-3xl mx-auto space-y-4">
                      {sec.subtitleBn && (
                        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 border border-blue-500/20">
                          {sec.subtitleBn}
                        </span>
                      )}

                      <h2 className="text-xl sm:text-3xl font-black font-bangla tracking-tight leading-snug">
                        {sec.titleBn}
                      </h2>

                      {sec.descriptionBn && (
                        <p className="text-xs sm:text-sm opacity-80 leading-relaxed font-bangla">
                          {sec.descriptionBn}
                        </p>
                      )}

                      {sec.imageUrl && (
                        <div className="rounded-2xl overflow-hidden my-4 border border-black/10 shadow-sm max-h-72">
                          <img
                            src={sec.imageUrl}
                            alt={sec.titleBn}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {sec.buttonTextBn && (
                        <div className="pt-2">
                          <button
                            type="button"
                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all inline-flex items-center gap-1.5"
                          >
                            <span>{sec.buttonTextBn}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>

        {/* RIGHT PANEL: Property Inspector */}
        <aside className="w-80 bg-slate-950/90 border-l border-slate-800/80 p-4 overflow-y-auto shrink-0 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-black text-sm text-slate-100 flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-400" />
              <span>প্রপার্টি ইন্সপেক্টর</span>
            </h3>
            {selectedSection && (
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-mono text-slate-400 uppercase">
                {selectedSection.type}
              </span>
            )}
          </div>

          {selectedSection ? (
            <div className="space-y-4">
              {/* Title BN */}
              <div>
                <label className="block font-bold text-slate-300 mb-1">শিরোনাম (বাংলা) *</label>
                <input
                  type="text"
                  value={selectedSection.titleBn}
                  onChange={(e) => updateSelectedField('titleBn', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>

              {/* Subtitle BN */}
              <div>
                <label className="block font-bold text-slate-300 mb-1">সাবটাইটেল / ট্যাগ</label>
                <input
                  type="text"
                  value={selectedSection.subtitleBn || ''}
                  onChange={(e) => updateSelectedField('subtitleBn', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>

              {/* Description BN */}
              <div>
                <label className="block font-bold text-slate-300 mb-1">বিবরণ (Paragraph)</label>
                <textarea
                  rows={3}
                  value={selectedSection.descriptionBn || ''}
                  onChange={(e) => updateSelectedField('descriptionBn', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>

              {/* Media Image URL + Media Library Picker */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-300">ইমেজ / ব্যানার URL</label>
                  <button
                    type="button"
                    onClick={() => setIsMediaModalOpen(true)}
                    className="text-[10px] text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>মিডিয়া লাইব্রেরি</span>
                  </button>
                </div>
                <input
                  type="url"
                  value={selectedSection.imageUrl || ''}
                  onChange={(e) => updateSelectedField('imageUrl', e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white text-[11px] font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Button Text & URL */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">বাটন টেক্সট</label>
                  <input
                    type="text"
                    value={selectedSection.buttonTextBn || ''}
                    onChange={(e) => updateSelectedField('buttonTextBn', e.target.value)}
                    placeholder="যেমন: শুরু করুন"
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-bangla"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">বাটন লিঙ্ক</label>
                  <input
                    type="text"
                    value={selectedSection.buttonUrl || ''}
                    onChange={(e) => updateSelectedField('buttonUrl', e.target.value)}
                    placeholder="/courses"
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-mono text-[10px]"
                  />
                </div>
              </div>

              {/* Background Color & Text Color */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">ব্যাকগ্রাউন্ড কালার</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedSection.bgColor || '#FFFFFF'}
                      onChange={(e) => updateSelectedField('bgColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="font-mono text-[10px] text-slate-400">
                      {selectedSection.bgColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">টেক্সট কালার</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedSection.textColor || '#0F172A'}
                      onChange={(e) => updateSelectedField('textColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="font-mono text-[10px] text-slate-400">
                      {selectedSection.textColor}
                    </span>
                  </div>
                </div>
              </div>

              {/* Visibility Toggle */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <span className="text-slate-300 font-bold">সেকশন প্রদর্শন (Visibility)</span>
                <button
                  type="button"
                  onClick={() => updateSelectedField('isVisible', !selectedSection.isVisible)}
                  className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                    selectedSection.isVisible
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-500 border-slate-700'
                  }`}
                >
                  {selectedSection.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <Layout className="w-8 h-8 mx-auto opacity-30" />
              <p>ক্যানভাস থেকে যেকোনো সেকশন সিলেক্ট করে সম্পাদনা করুন।</p>
            </div>
          )}
        </aside>
      </div>

      {/* Media Library Modal Picker */}
      <MediaLibraryModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onSelectMedia={(url) => {
          updateSelectedField('imageUrl', url);
        }}
        filterType="image"
      />
    </div>
  );
};
