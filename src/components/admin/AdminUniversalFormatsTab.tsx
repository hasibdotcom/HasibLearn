import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Search,
  Filter,
  Award,
  BookOpen,
  Bookmark,
  School,
  GraduationCap,
  Sparkles,
  Flame,
  Settings,
  Edit2,
  Trash2,
  RotateCcw,
  Eye,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  FileText,
  Video,
  Upload,
} from 'lucide-react';
import {
  UniversalFormatRecord,
  FormatCategoryGroup,
} from '../../types/universalFormat';
import { universalFormatService } from '../../services/universalFormatService';
import { UniversalFormatEditorModal } from './universal/UniversalFormatEditorModal';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { UserProfile } from '../../types';

interface AdminUniversalFormatsTabProps {
  user: UserProfile | null;
}

export const AdminUniversalFormatsTab: React.FC<AdminUniversalFormatsTabProps> = ({ user }) => {
  const [formats, setFormats] = useState<UniversalFormatRecord[]>([]);
  const [trashFormats, setTrashFormats] = useState<UniversalFormatRecord[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState<'active' | 'trash'>('active');

  // Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedFormatId, setSelectedFormatId] = useState<string | null>(null);

  const loadData = () => {
    setFormats(universalFormatService.getAllFormats(true));
    setTrashFormats(universalFormatService.getTrashFormats());
  };

  useEffect(() => {
    loadData();
    const unsub = universalFormatService.subscribe(loadData);
    return () => unsub();
  }, []);

  const openEditorForFormat = (fmtId?: string | null) => {
    setSelectedFormatId(fmtId || null);
    setIsEditorOpen(true);
  };

  const handleMoveUp = async (idx: number) => {
    if (idx === 0) return;
    const movingId = filteredFormats[idx]?.id;
    const prevId = filteredFormats[idx - 1]?.id;
    if (!movingId || !prevId) return;

    const allIds = formats.map((f) => f.id);
    const fullIdxA = allIds.indexOf(movingId);
    const fullIdxB = allIds.indexOf(prevId);
    if (fullIdxA === -1 || fullIdxB === -1) return;

    [allIds[fullIdxA], allIds[fullIdxB]] = [allIds[fullIdxB], allIds[fullIdxA]];
    await universalFormatService.reorderFormats(allIds);
    loadData();
  };

  const handleMoveDown = async (idx: number) => {
    if (idx >= filteredFormats.length - 1) return;
    const movingId = filteredFormats[idx]?.id;
    const nextId = filteredFormats[idx + 1]?.id;
    if (!movingId || !nextId) return;

    const allIds = formats.map((f) => f.id);
    const fullIdxA = allIds.indexOf(movingId);
    const fullIdxB = allIds.indexOf(nextId);
    if (fullIdxA === -1 || fullIdxB === -1) return;

    [allIds[fullIdxA], allIds[fullIdxB]] = [allIds[fullIdxB], allIds[fullIdxA]];
    await universalFormatService.reorderFormats(allIds);
    loadData();
  };

  const bcsCount = formats.filter((f) => f.id.startsWith('bcs_')).length;
  const jobCount = formats.filter((f) => f.categoryGroup === 'job_solution').length;

  const categoryPills: { id: string; labelBn: string; count: number }[] = [
    { id: 'all', labelBn: `সকল ফরম্যাট (${formats.length})`, count: formats.length },
    { id: 'bcs_preli', labelBn: `বিসিএস প্রিলি (${bcsCount})`, count: bcsCount },
    { id: 'job_solution', labelBn: `জব সমাধান (${jobCount})`, count: jobCount },
    { id: 'subject_prep', labelBn: 'বিষয়ভিত্তিক', count: formats.filter((f) => f.categoryGroup === 'subject_prep').length },
    { id: 'chapter_prep', labelBn: 'অধ্যায়ভিত্তিক', count: formats.filter((f) => f.categoryGroup === 'chapter_prep').length },
    { id: 'board_books', labelBn: 'বোর্ড বই', count: formats.filter((f) => f.categoryGroup === 'board_books').length },
    { id: 'academic', labelBn: 'সিলেবাস স্তর', count: formats.filter((f) => f.categoryGroup === 'academic').length },
    { id: 'study_room', labelBn: 'অনলাইন স্টাডি রুম', count: formats.filter((f) => f.categoryGroup === 'study_room').length },
    { id: 'recent_affairs', labelBn: 'স্পেশাল ফিচার', count: formats.filter((f) => f.categoryGroup === 'recent_affairs').length },
    { id: 'custom', labelBn: 'কাস্টম ফরম্যাট', count: formats.filter((f) => f.categoryGroup === 'custom').length },
  ];

  const filteredFormats = formats
    .filter((f) => {
      if (selectedGroup === 'all') return true;
      if (selectedGroup === 'bcs_preli') return f.id.startsWith('bcs_');
      return f.categoryGroup === selectedGroup;
    })
    .filter(
      (f) =>
        !searchQuery ||
        f.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.key.toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-4 sm:p-6 text-white border border-indigo-900/50 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              Universal Format Architecture (A-to-Z)
            </span>
            <span className="text-xs text-slate-400">মোট সক্রিয় ফরম্যাট: {formats.length}টি</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-white tracking-tight">
            ইউনিভার্সাল ফরম্যাট ও কনটেন্ট ম্যানেজমেন্ট সিস্টেম
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Hasib Learn-এর বিদ্যমান সকল ফরম্যাট ও ভবিষ্যতে তৈরি হওয়া নতুন ফরম্যাটের প্রশ্ন, ব্যাখ্যা, পরীক্ষা, ভিডিও এবং PDF লেকচার শিট এক কেন্দ্রীয় ড্যাশবোর্ড থেকে পরিচালনা করুন।
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => openEditorForFormat(null)}
            className="w-full md:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন ফরম্যাট তৈরি করুন</span>
          </button>
        </div>
      </div>

      {/* View Switcher: Active vs Trash */}
      <div className="flex items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          {categoryPills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setSelectedGroup(pill.id);
                setActiveView('active');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                selectedGroup === pill.id && activeView === 'active'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 border border-slate-200/80 dark:border-slate-700/80'
              }`}
            >
              <span>{pill.labelBn}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setActiveView(activeView === 'active' ? 'trash' : 'active')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer transition-all ${
            activeView === 'trash'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-rose-600'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>রিসাইকেল বিন ({trashFormats.length})</span>
        </button>
      </div>

      {/* Search Input */}
      {activeView === 'active' && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="ফরম্যাটের নাম, ইংরেজি শিরোনাম বা কীওয়ার্ড দিয়ে অনুসন্ধান..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white shadow-2xs"
          />
        </div>
      )}

      {/* Trash Bin View */}
      {activeView === 'trash' && (
        <div className="space-y-3">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between">
            <span>🗑️ <strong>রিসাইকেল বিন:</strong> এখান থেকে মুছে ফেলা ফরম্যাট যেকোনো সময় পুনরায় রিস্টোর করতে পারবেন।</span>
          </div>

          {trashFormats.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-sm font-bold text-slate-500">রিসাইকেল বিনে কোনো ফরম্যাট নেই।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trashFormats.map((tf) => (
                <div key={tf.id} className="p-4 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/60 rounded-2xl flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{tf.titleBn}</h4>
                    <p className="text-[11px] text-slate-400">{tf.key} • {tf.categoryGroup}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await universalFormatService.restoreFormat(tf.id);
                        loadData();
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>রিস্টোর</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm('স্থায়ীভাবে মুছে ফেলবেন?')) {
                          await universalFormatService.deleteFormat(tf.id, true);
                          loadData();
                        }
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-xl cursor-pointer"
                      title="স্থায়ীভাবে মুছে ফেলুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Formats Grid */}
      {activeView === 'active' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredFormats.map((fmt, idx) => (
            <div
              key={fmt.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3 group relative overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0 border border-indigo-100 dark:border-indigo-900/60">
                    <DynamicCmsIcon iconName={fmt.iconName} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 uppercase">
                        {fmt.categoryGroup}
                      </span>
                      {fmt.status === 'published' ? (
                        <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>লাইভ</span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400">
                          {fmt.status}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5" title={fmt.titleBn}>
                      {fmt.titleBn}
                    </h3>
                  </div>
                </div>

                {/* Up / Down Reorder */}
                <div className="flex items-center gap-0.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleMoveUp(idx)}
                    disabled={idx === 0}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 disabled:opacity-20 cursor-pointer"
                    title="উপরে নিন"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveDown(idx)}
                    disabled={idx === filteredFormats.length - 1}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 disabled:opacity-20 cursor-pointer"
                    title="নিচে নিন"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Sub-content Statistics */}
              <div className="grid grid-cols-4 gap-1.5 py-2 px-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl text-center text-[10px]">
                <div>
                  <span className="text-slate-400 block">প্রশ্ন</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    {fmt.questions.filter((q) => !q.isDeleted).length}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">মডেল</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    {fmt.exams.filter((e) => !e.isDeleted).length}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">ভিডিও</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    {fmt.videos.filter((v) => !v.isDeleted).length}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">PDF</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">
                    {fmt.pdfs.filter((p) => !p.isDeleted).length}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[120px]">{fmt.key}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditorForFormat(fmt.id)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>এডিট ও ম্যানেজ</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Central Universal Editor Modal */}
      <UniversalFormatEditorModal
        isOpen={isEditorOpen}
        formatId={selectedFormatId}
        onClose={() => {
          setIsEditorOpen(false);
          setSelectedFormatId(null);
          loadData();
        }}
        onSaved={() => loadData()}
      />
    </div>
  );
};
