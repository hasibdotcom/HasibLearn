import React, { useState } from 'react';
import {
  Layout,
  Palette,
  Image as ImageIcon,
  Edit3,
  Layers,
  History,
  CheckCircle,
  ExternalLink,
  Sparkles,
  Type,
  Globe,
  Sliders,
  Navigation,
  BookOpen,
  Award,
  HelpCircle,
  FolderTree,
  FileText,
  Users,
  Settings,
} from 'lucide-react';
import { UserProfile, ScreenType } from '../../types';
import { MediaLibraryModal } from '../cms/MediaLibraryModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface AdminVisualCmsTabProps {
  currentUser: UserProfile | null;
  onOpenVisualEditor: (pageKey: string) => void;
  onNavigate: (screen: ScreenType) => void;
}

export const AdminVisualCmsTab: React.FC<AdminVisualCmsTabProps> = ({
  currentUser,
  onOpenVisualEditor,
  onNavigate,
}) => {
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'pages' | 'global_design'>('pages');
  const { setEditMode, openThemeModal, openHeaderNavModal, openFormatModal, openHistoryModal } = useAdminEdit();

  // Global Design State
  const [brandColor, setBrandColor] = useState('#2563EB');
  const [accentColor, setAccentColor] = useState('#10B981');
  const [siteTitle, setSiteTitle] = useState('HasibLearn');
  const [siteLogoUrl, setSiteLogoUrl] = useState('');
  const [fontChoice, setFontChoice] = useState('Hind Siliguri');
  const [saveToast, setSaveToast] = useState(false);

  const managedPages: Array<{
    key: string;
    screen: ScreenType;
    titleBn: string;
    route: string;
    sectionsCount: number;
    lastUpdated: string;
    status: string;
    icon: React.ElementType;
  }> = [
    {
      key: 'home',
      screen: 'home',
      titleBn: 'মূল হোমপেজ (Home Landing)',
      route: '/',
      sectionsCount: 8,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Layout,
    },
    {
      key: 'bcs_preli',
      screen: 'bcs_preli',
      titleBn: 'বিসিএস প্রিলিমিনারি ক্যাটাগরি হাব',
      route: '/bcs-preli',
      sectionsCount: 5,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Award,
    },
    {
      key: 'teacher_recruitment',
      screen: 'teacher_recruitment',
      titleBn: 'শিক্ষক নিয়োগ ক্যাটাগরি হাব (NTRCA/Primary)',
      route: '/teacher-recruitment',
      sectionsCount: 4,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Users,
    },
    {
      key: 'courses',
      screen: 'courses',
      titleBn: 'কোর্স ও ক্লাস ক্যাটালগ (Courses & Marketplace)',
      route: '/courses',
      sectionsCount: 6,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: BookOpen,
    },
    {
      key: 'question_bank',
      screen: 'question_bank',
      titleBn: 'প্রশ্ন ব্যাংক ও প্র্যাকটিস হাব (Question Bank)',
      route: '/question-bank',
      sectionsCount: 5,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: HelpCircle,
    },
    {
      key: 'exam_hub',
      screen: 'exam_hub',
      titleBn: 'মডেল টেস্ট ও লাইভ পরীক্ষা হাব (Exam Center)',
      route: '/exam-hub',
      sectionsCount: 4,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Award,
    },
    {
      key: 'subjects',
      screen: 'subjects',
      titleBn: 'বিষয়ভিত্তিক স্টাডি হাব (Subjects & Chapters)',
      route: '/subjects',
      sectionsCount: 4,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: FolderTree,
    },
    {
      key: 'notes',
      screen: 'notes',
      titleBn: 'নোটস ও শিট PDF সেন্টার (Notes & Resources)',
      route: '/notes',
      sectionsCount: 3,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: FileText,
    },
    {
      key: 'syllabus',
      screen: 'syllabus',
      titleBn: 'সিলেবাস ও পাঠ্যসূচি (Syllabus Guide)',
      route: '/syllabus',
      sectionsCount: 3,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: BookOpen,
    },
    {
      key: 'leaderboard',
      screen: 'leaderboard',
      titleBn: 'লিডারবোর্ড ও রেটিং (Leaderboard)',
      route: '/leaderboard',
      sectionsCount: 3,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Award,
    },
    {
      key: 'progress',
      screen: 'progress',
      titleBn: 'শিক্ষার্থী অগ্রগতি অ্যানালিটিক্স (Student Progress)',
      route: '/progress',
      sectionsCount: 4,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Sliders,
    },
    {
      key: 'settings',
      screen: 'settings',
      titleBn: 'অ্যাপ ও একাউন্ট সেটিংস (Settings Screen)',
      route: '/settings',
      sectionsCount: 4,
      lastUpdated: 'সক্রিয়',
      status: 'published',
      icon: Settings,
    },
  ];

  const handleSaveDesign = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(
        'hasiblearn_global_design_tokens',
        JSON.stringify({
          brandColor,
          accentColor,
          siteTitle,
          siteLogoUrl,
          fontChoice,
          updatedAt: new Date().toISOString(),
        })
      );
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 3000);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-800 to-blue-900 rounded-3xl p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
                <Layout className="w-5 h-5 text-purple-200" />
              </span>
              <h2 className="text-xl font-black font-bangla">ইউনিভার্সাল ভিজ্যুয়াল CMS ও ওয়েবসাইট বিল্ডার</h2>
            </div>
            <p className="text-xs text-purple-100/90 font-medium max-w-xl">
              ওয়েবসাইটের সব পাবলিক পেজ, ব্যানার, সেকশন ড্র্যাগ-অ্যান্ড-ড্রপ পুনর্বিন্যাস এবং ডিজাইন সেটিংস কোনো কোড পরিবর্তন বা ডেভেলপার ছাড়াই পরিচালনা করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openThemeModal}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold text-xs backdrop-blur-md transition-all cursor-pointer"
              title="পুরো অ্যাপের থিম, রং ও ডিজাইন টোকেন পরিবর্তন করুন"
            >
              <Palette className="w-3.5 h-3.5 text-pink-300" />
              <span>থিম ও কালার</span>
            </button>
            <button
              onClick={openHeaderNavModal}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold text-xs backdrop-blur-md transition-all cursor-pointer"
              title="অ্যাপের হেডার, লোগো ও বটম মেনু পরিবর্তন করুন"
            >
              <Navigation className="w-3.5 h-3.5 text-cyan-300" />
              <span>হেডার ও ন্যাভ</span>
            </button>
            <button
              onClick={() => openFormatModal()}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold text-xs backdrop-blur-md transition-all cursor-pointer"
              title="MCQ, লিখিত ও অন্যান্য কনটেন্ট ফরম্যাট পরিচালনা"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-300" />
              <span>ফরম্যাট হাব</span>
            </button>
            <button
              onClick={openHistoryModal}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold text-xs backdrop-blur-md transition-all cursor-pointer"
              title="ইতিহাস ও এক-ক্লিকে পূর্বের অবস্থায় রোলব্যাক"
            >
              <History className="w-3.5 h-3.5 text-amber-300" />
              <span>রোলব্যাক হিস্ট্রি</span>
            </button>
            <button
              onClick={() => setIsMediaModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold text-xs backdrop-blur-md transition-all cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-purple-200" />
              <span>মিডিয়া</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 pt-2 border-t border-white/10">
          <button
            onClick={() => setActiveSubTab('pages')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'pages' ? 'bg-white text-purple-950 shadow-xs' : 'text-purple-200 hover:text-white'
            }`}
          >
            অ্যাপের সকল পেজ ও স্ক্রিন ({managedPages.length})
          </button>
          <button
            onClick={() => setActiveSubTab('global_design')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'global_design' ? 'bg-white text-purple-950 shadow-xs' : 'text-purple-200 hover:text-white'
            }`}
          >
            গ্লোবাল ডিজাইন ও ব্র্যান্ডিং
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>গ্লোবাল ডিজাইন টোকেন ও ব্র্যান্ডিং সফলভাবে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {/* Subtab 1: Pages List */}
      {activeSubTab === 'pages' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {managedPages.map((page) => {
            const PageIcon = page.icon || Layout;
            return (
              <div
                key={page.key}
                className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <PageIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-sm font-bangla">{page.titleBn}</h3>
                        <p className="text-[11px] font-mono text-slate-400">রুট: {page.route} • কি: {page.key}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      সক্রিয়
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span className="flex items-center gap-1 font-medium">
                      <Layers className="w-3.5 h-3.5 text-purple-600" />
                      <span>{page.sectionsCount}+ টি উপাদান</span>
                    </span>
                    <span>স্ট্যাটাস: {page.lastUpdated}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    onClick={() => onNavigate(page.screen)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer transition-colors"
                    title="সাধারণ ব্যবহারকারী ভিউতে পেজটি দেখুন"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>পেজ দেখুন</span>
                  </button>

                  <button
                    onClick={() => {
                      setEditMode(true);
                      onNavigate(page.screen);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                    title="এই পেজে যান এবং সাথে সাথে অ্যাডমিন এডিট মোড চালু করুন"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>লাইভ এডিট করুন</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Subtab 2: Global Design Settings */
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900 font-bangla flex items-center gap-2">
              <Palette className="w-5 h-5 text-purple-600" />
              <span>গ্লোবাল ব্র্যান্ডিং ও থিম টোকেন</span>
            </h3>
            <p className="text-xs text-slate-500">
              সাইট লোগো, ব্র্যান্ড কালার, ফন্ট এবং স্পেসিং প্রিসেট কোড ছাড়া কাস্টমাইজ করুন।
            </p>
          </div>

          <form onSubmit={handleSaveDesign} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">সাইট নেম / ব্র্যান্ড টাইটেল</label>
                <input
                  type="text"
                  value={siteTitle}
                  onChange={(e) => setSiteTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">সাইট লোগো ইমেজ URL</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={siteLogoUrl}
                    onChange={(e) => setSiteLogoUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setIsMediaModalOpen(true)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                  >
                    লাইব্রেরি
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">প্রাইমারি ব্র্যান্ড কালার</label>
                <div className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <span className="font-mono text-xs font-bold text-slate-700">{brandColor}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">অ্যাকসেন্ট / হাইলাইট কালার</label>
                <div className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <span className="font-mono text-xs font-bold text-slate-700">{accentColor}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">বাংলা টাইপোগ্রাফি ফন্ট</label>
                <AutoPositionSelect
                  value={fontChoice}
                  onChange={(val) => setFontChoice(val)}
                  options={[
                    { value: 'Hind Siliguri', label: 'হিন্দ শিলিগুড়ি (Hind Siliguri)' },
                    { value: 'Kalpurush', label: 'কালপুরুষ (Kalpurush)' },
                    { value: 'SolaimanLipi', label: 'সোলায়মান লিপি (SolaimanLipi)' },
                    { value: 'Noto Sans Bengali', label: 'নোটো সান্স বেঙ্গলি (Noto Sans)' },
                  ]}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700 focus:outline-none focus:border-purple-500"
                  ariaLabel="বাংলা টাইপোগ্রাফি ফন্ট"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-black text-xs shadow-md transition-all cursor-pointer"
              >
                ডিজাইন টোকেন সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Library Picker Modal */}
      <MediaLibraryModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onSelectMedia={(url) => setSiteLogoUrl(url)}
        filterType="image"
      />
    </div>
  );
};
