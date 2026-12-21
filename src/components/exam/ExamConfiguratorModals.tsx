import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderHeart,
  FolderPlus,
  Trash2,
  Play,
  Sliders,
  Check,
  CheckCircle2,
  BookOpen,
  Clock,
  AlertCircle,
  Search,
  Plus,
  ExternalLink,
  Layers,
  Shuffle,
  Heart,
  ArrowRight,
} from 'lucide-react';
import { UniversalModal } from '../common/UniversalModal';
import { Exam, MCQQuestion, QuestionDifficulty, ScreenType, UserProfile } from '../../types';
import {
  examPortalService,
  PortalCategoryWithCount,
  ChapterSubjectWithCount,
} from '../../services/examPortalService';
import {
  favoriteFolderService,
  ResolvedFavoriteFolder,
} from '../../services/favoriteFolderService';
import { hierarchyService } from '../../services/hierarchyService';
import { authService } from '../../services/authService';
import { toBengaliDigits } from '../../utils/bengali';

// ============================================================================
// SHARED PARAMETER CONTROLS
// ============================================================================

const ExamParamsControlRow: React.FC<{
  maxQuestions: number;
  questionCount: number;
  setQuestionCount: (n: number) => void;
  durationMinutes: number;
  setDurationMinutes: (n: number) => void;
  negativeMarking: number;
  setNegativeMarking: (n: number) => void;
  randomize: boolean;
  setRandomize: (b: boolean) => void;
}> = ({
  maxQuestions,
  questionCount,
  setQuestionCount,
  durationMinutes,
  setDurationMinutes,
  negativeMarking,
  setNegativeMarking,
  randomize,
  setRandomize,
}) => {
  const presets = [5, 10, 20, 30, 50, 100].filter((n) => n <= Math.max(5, maxQuestions));
  if (maxQuestions > 0 && !presets.includes(maxQuestions) && maxQuestions <= 200) {
    presets.push(maxQuestions);
  }
  const uniquePresets = Array.from(new Set(presets)).sort((a, b) => a - b);

  return (
    <div className="space-y-2.5 pt-0.5">
      {/* Question Count */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-bold text-slate-700">প্রশ্ন সংখ্যা নির্বাচন করুন</span>
          <span className="font-black text-emerald-700 tabular-nums">
            {toBengaliDigits(Math.min(questionCount, Math.max(1, maxQuestions || questionCount)))}টি প্রশ্ন
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {uniquePresets.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setQuestionCount(n)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer tabular-nums ${
                questionCount === n
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-emerald-50/60 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {toBengaliDigits(n)}টি
            </button>
          ))}
        </div>
      </div>

      {/* Duration & Negative Mark */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-bold text-slate-700">সময়সীমা (মিনিট)</span>
            <span className="font-black text-emerald-700 tabular-nums">
              {toBengaliDigits(durationMinutes)} মিনিট
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {[5, 10, 15, 20, 30, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDurationMinutes(m)}
                className={`min-h-[30px] px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer tabular-nums ${
                  durationMinutes === m
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                {toBengaliDigits(m)} মি.
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-bold text-slate-700">নেগেটিভ মার্কিং</span>
            <span className="font-black text-rose-600 tabular-nums">
              {negativeMarking === 0 ? 'নেই' : `-${toBengaliDigits(negativeMarking)}`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[
              { val: 0, label: '০ (নেই)' },
              { val: 0.25, label: '০.২৫' },
              { val: 0.5, label: '০.৫০' },
            ].map((item) => (
              <button
                key={item.val}
                type="button"
                onClick={() => setNegativeMarking(item.val)}
                className={`min-h-[30px] px-1.5 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  negativeMarking === item.val
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Randomize toggle */}
      <label className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-100 cursor-pointer">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-950">
          <Shuffle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          প্রশ্নের ক্রম এলোমেলো করুন (Randomize)
        </span>
        <input
          type="checkbox"
          checked={randomize}
          onChange={(e) => setRandomize(e.target.checked)}
          className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
        />
      </label>
    </div>
  );
};

// ============================================================================
// 1. FAVORITE FOLDER MODEL TEST MODAL (SECTION A1)
// ============================================================================

export const FavoriteFolderModelTestModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
  onLaunchExam: (exam: Exam) => void;
  onNavigate: (screen: ScreenType) => void;
}> = ({ isOpen, onClose, currentUser, onLaunchExam, onNavigate }) => {
  const userId = currentUser?.uid || currentUser?.id;
  const [folders, setFolders] = useState<ResolvedFavoriteFolder[]>([]);
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [managingFolderId, setManagingFolderId] = useState<string | null>(null);
  const [questionSearch, setQuestionSearch] = useState('');

  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  const [randomize, setRandomize] = useState(true);

  const refreshFolders = () => {
    const list = favoriteFolderService.getFolders(userId);
    setFolders(list);
    if (selectedFolderIds.length === 0) {
      const firstNonEmpty = list.find((f) => f.questionCount > 0) || list[0];
      if (firstNonEmpty) setSelectedFolderIds([firstNonEmpty.id]);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    refreshFolders();
    const unsub = favoriteFolderService.subscribe(refreshFolders);
    return () => {
      unsub();
    };
  }, [isOpen, userId]);

  const selectedQuestions = useMemo(() => {
    return favoriteFolderService.getQuestionsForFolders(userId, selectedFolderIds);
  }, [folders, selectedFolderIds, userId]);

  const allAvailableQuestions = useMemo(() => {
    if (!managingFolderId) return [];
    const pool = examPortalService.getAllRealQuestions();
    if (!questionSearch.trim()) return pool.slice(0, 30);
    const term = questionSearch.toLowerCase().trim();
    return pool
      .filter(
        (q) =>
          (q.questionText || q.questionBn || '').toLowerCase().includes(term) ||
          (q.subjectNameBn || '').toLowerCase().includes(term) ||
          (q.source || '').toLowerCase().includes(term)
      )
      .slice(0, 30);
  }, [managingFolderId, questionSearch]);

  const toggleFolderSelect = (id: string) => {
    setSelectedFolderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const created = favoriteFolderService.createFolder(userId, newFolderName.trim());
    setNewFolderName('');
    setShowCreateForm(false);
    setSelectedFolderIds((prev) => [...prev, created.id]);
    setManagingFolderId(created.id);
  };

  const handleStart = () => {
    if (selectedQuestions.length === 0) return;
    const chosenNames = folders
      .filter((f) => selectedFolderIds.includes(f.id))
      .map((f) => f.nameBn)
      .join(', ');

    const exam = examPortalService.buildModelTestExam({
      titleBn: chosenNames
        ? `ফেভারিট ফোল্ডার টেস্ট (${chosenNames})`
        : 'ফেভারিট ফোল্ডার মডেল টেস্ট',
      descriptionBn: 'সংরক্ষিত ফেভারিট ফোল্ডার থেকে তৈরি মডেল টেস্ট',
      subjectNameBn: 'ফেভারিট প্রশ্ন',
      category: 'custom_exam',
      tagBn: 'ফেভারিট ফোল্ডার',
      questions: selectedQuestions,
      questionCount: Math.min(questionCount, selectedQuestions.length),
      durationMinutes,
      negativeMarking,
      randomize,
    });
    onClose();
    onLaunchExam(exam);
  };

  const activeManageFolder = folders.find((f) => f.id === managingFolderId);

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title="ফেভারিট ফোল্ডার থেকে মডেল টেস্ট"
      subtitle="ফোল্ডার নির্বাচন করুন অথবা নতুন ফোল্ডারে প্রশ্ন সাজিয়ে পরীক্ষা দিন"
      badge="ফেভারিট ফোল্ডার"
      themeColor="emerald"
      maxWidth="xl"
      icon={<FolderHeart className="w-5 h-5 text-emerald-700" />}
      footer={
        <div className="flex items-center justify-between gap-2.5">
          <div className="text-xs font-bold text-slate-600 tabular-nums">
            নির্বাচিত পুল:{' '}
            <span className="text-emerald-700 font-black">
              {toBengaliDigits(selectedQuestions.length)}টি প্রশ্ন
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              বন্ধ করুন
            </button>
            <button
              type="button"
              disabled={selectedQuestions.length === 0}
              onClick={handleStart}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>মডেল টেস্ট শুরু করুন</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top bar: Create folder button */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">
            আপনার ফোল্ডারসমূহ ({toBengaliDigits(folders.length)}টি)
          </span>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>নতুন ফোল্ডার</span>
          </button>
        </div>

        {/* Create Folder Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateFolder}
            className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="ফোল্ডারের নাম লিখুন (যেমন: বিসিএস ভুল প্রশ্ন)"
              className="flex-1 px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              তৈরি করুন
            </button>
          </form>
        )}

        {/* Folders List */}
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {folders.map((folder) => {
            const isSelected = selectedFolderIds.includes(folder.id);
            return (
              <div
                key={folder.id}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-emerald-50 border-emerald-400 shadow-2xs'
                    : 'bg-white border-slate-200 hover:border-emerald-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFolderSelect(folder.id)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {folder.nameBn}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 tabular-nums">
                      <span>{toBengaliDigits(folder.questionCount)}টি প্রশ্ন</span>
                      {folder.isDefault && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          বুকমার্ক সিঙ্কড
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setManagingFolderId(managingFolderId === folder.id ? null : folder.id)
                    }
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 text-[11px] font-bold cursor-pointer"
                  >
                    প্রশ্ন যোগ/দেখুন
                  </button>
                  {!folder.isDefault && (
                    <button
                      type="button"
                      onClick={() => {
                        favoriteFolderService.deleteFolder(userId, folder.id);
                        setSelectedFolderIds((prev) => prev.filter((id) => id !== folder.id));
                        if (managingFolderId === folder.id) setManagingFolderId(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="ফোল্ডার মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline Question Picker for managing a folder */}
        {activeManageFolder && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-800">
                “{activeManageFolder.nameBn}”-এ প্রশ্ন যুক্ত/পরিচালনা করুন
              </span>
              <button
                type="button"
                onClick={() => setManagingFolderId(null)}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                সম্পন্ন
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                placeholder="প্রশ্ন খুঁজুন..."
                className="w-full text-xs bg-transparent outline-none text-slate-800"
              />
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {allAvailableQuestions.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-600 leading-relaxed">
                  শিগগিরই প্রশ্নব্যাংকে আরও নতুন ও মানসম্মত প্রশ্ন যুক্ত হচ্ছে! হতাশ হবেন না, খুব তাড়াতাড়ি এখানে পর্যাপ্ত প্রশ্ন পেয়ে যাবেন।
                </div>
              ) : (
                allAvailableQuestions.map((q) => {
                  const inFolder = activeManageFolder.questionIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="line-clamp-1 text-slate-800 font-medium flex-1">
                        {q.questionText || q.questionBn}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (inFolder) {
                            favoriteFolderService.removeQuestionFromFolder(
                              userId,
                              activeManageFolder.id,
                              q.id
                            );
                          } else {
                            favoriteFolderService.addQuestionsToFolder(
                              userId,
                              activeManageFolder.id,
                              [q.id]
                            );
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                          inFolder
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700'
                        }`}
                      >
                        {inFolder ? '✓ যুক্ত' : '+ যুক্ত করুন'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Empty Notice if selected folders have 0 questions */}
        {selectedQuestions.length === 0 ? (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>নির্বাচিত ফোল্ডারে এখনো কোনো সংরক্ষিত প্রশ্ন নেই</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              উপরের “প্রশ্ন যোগ/দেখুন” বাটনে ক্লিক করে এই ফোল্ডারে প্রশ্ন যুক্ত করুন অথবা প্রশ্নব্যাংক থেকে পছন্দের প্রশ্ন বুকমার্ক করুন।
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('question_bank');
              }}
              className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 hover:underline cursor-pointer"
            >
              <span>প্রশ্নব্যাংকে যান</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <ExamParamsControlRow
            maxQuestions={selectedQuestions.length}
            questionCount={questionCount}
            setQuestionCount={setQuestionCount}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            negativeMarking={negativeMarking}
            setNegativeMarking={setNegativeMarking}
            randomize={randomize}
            setRandomize={setRandomize}
          />
        )}
      </div>
    </UniversalModal>
  );
};

// ============================================================================
// 2. CUSTOM & PREFERRED MODEL TEST BUILDER MODAL (SECTION A2 & SECTION E)
// ============================================================================

export const CustomModelTestBuilderModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  mode: 'custom' | 'preferred';
  currentUser?: UserProfile | null;
  onLaunchExam: (exam: Exam) => void;
}> = ({ isOpen, onClose, mode, currentUser, onLaunchExam }) => {
  const userId = currentUser?.uid || currentUser?.id;
  const subjectsWithCounts = useMemo(
    () => (isOpen ? examPortalService.getSubjectCategoriesWithCounts() : []),
    [isOpen]
  );

  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [questionType, setQuestionType] = useState<'all' | 'previous' | 'practice' | 'favorites'>(
    mode === 'preferred' ? 'all' : 'all'
  );
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | 'all'>('all');
  const [questionCount, setQuestionCount] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  const [randomize, setRandomize] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setQuestionType(mode === 'preferred' ? 'all' : 'all');
    }
  }, [isOpen, mode]);

  const availableTopics = useMemo(() => {
    const ids =
      selectedSubjectIds.length > 0
        ? selectedSubjectIds
        : subjectsWithCounts.map((s) => s.id);
    const list: Array<{ id: string; nameBn: string; subjectId: string }> = [];
    ids.forEach((sid) => {
      hierarchyService.getTopics(sid).forEach((t) => {
        list.push({ id: t.id, nameBn: t.nameBn, subjectId: sid });
      });
    });
    return list;
  }, [selectedSubjectIds, subjectsWithCounts]);

  const favoriteIds = useMemo(
    () => (isOpen ? favoriteFolderService.getAllFavoriteQuestionIds(userId) : new Set<string>()),
    [isOpen, userId]
  );

  const matchingPool = useMemo(() => {
    if (!isOpen) return [];
    return examPortalService.filterQuestionsForCustomExam({
      subjectIds: selectedSubjectIds.length > 0 ? selectedSubjectIds : undefined,
      topicIds: selectedTopicIds.length > 0 ? selectedTopicIds : undefined,
      questionType,
      difficulty,
      favoriteQuestionIds: favoriteIds,
    });
  }, [isOpen, selectedSubjectIds, selectedTopicIds, questionType, difficulty, favoriteIds]);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setSelectedTopicIds([]);
  };

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleLaunch = () => {
    if (matchingPool.length === 0) return;
    const subjLabels = subjectsWithCounts
      .filter((s) => selectedSubjectIds.includes(s.id))
      .map((s) => s.titleBn);
    const titlePrefix =
      mode === 'preferred' ? 'পছন্দমতো মডেল টেস্ট' : 'কাস্টম মডেল টেস্ট';
    const titleBn =
      subjLabels.length > 0
        ? `${titlePrefix} (${subjLabels.slice(0, 2).join(', ')}${subjLabels.length > 2 ? '...' : ''})`
        : `${titlePrefix} (সমন্বিত)`;

    const exam = examPortalService.buildModelTestExam({
      titleBn,
      descriptionBn: 'বিষয়, অধ্যায় ও প্রশ্নের ধরন সমন্বয় করে তৈরি কাস্টম মডেল টেস্ট',
      subjectNameBn: subjLabels[0] || 'সমন্বিত বিষয়',
      category: 'custom_exam',
      tagBn: mode === 'preferred' ? 'পছন্দমতো টেস্ট' : 'কাস্টম মডেল টেস্ট',
      questions: matchingPool,
      questionCount: Math.min(questionCount, matchingPool.length),
      durationMinutes,
      negativeMarking,
      randomize,
    });
    onClose();
    onLaunchExam(exam);
  };

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'preferred' ? 'পছন্দমতো মডেল টেস্ট তৈরি' : 'কাস্টম মডেল টেস্ট তৈরি'}
      subtitle={
        mode === 'preferred'
          ? 'বিষয়, অধ্যায় এবং ফেভারিট বা অন্যান্য প্রশ্ন দিয়ে নিজের মতো পরীক্ষা সাজান'
          : 'ক্যাটাগরি ও সাবজেক্ট সমন্বয় করে কাস্টম মডেল টেস্ট শুরু করুন'
      }
      badge={mode === 'preferred' ? 'ফ্লেক্সিবল টেস্ট' : 'কাস্টম ক্রিয়েটর'}
      themeColor="emerald"
      maxWidth="xl"
      icon={<Sliders className="w-5 h-5 text-emerald-700" />}
      footer={
        <div className="flex items-center justify-between gap-2.5">
          <div className="text-xs font-bold text-slate-600 tabular-nums">
            উপলব্ধ প্রশ্ন:{' '}
            <span className="text-emerald-700 font-black">
              {toBengaliDigits(matchingPool.length)}টি
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={matchingPool.length === 0}
              onClick={handleLaunch}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>পরীক্ষা শুরু করুন</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Multi-Subject Selection */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">
              ১. বিষয় নির্বাচন করুন (একাধিক বাছাই করা যাবে)
            </span>
            {selectedSubjectIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubjectIds([]);
                  setSelectedTopicIds([]);
                }}
                className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                সব বিষয় (রিসেট)
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
            {subjectsWithCounts.map((sub) => {
              const active = selectedSubjectIds.includes(sub.id);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => toggleSubject(sub.id)}
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <span>{sub.titleBn}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-md tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {toBengaliDigits(sub.questionCount)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Chapter Selection */}
        {availableTopics.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                ২. অধ্যায়/টপিক (ঐচ্ছিক — {toBengaliDigits(selectedTopicIds.length)}টি নির্বাচিত)
              </span>
              {selectedTopicIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds([])}
                  className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  সকল অধ্যায়
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-2xl bg-slate-50 border border-slate-200">
              {availableTopics.slice(0, 36).map((top) => {
                const active = selectedTopicIds.includes(top.id);
                return (
                  <button
                    key={top.id}
                    type="button"
                    onClick={() => toggleTopic(top.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    {top.nameBn}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Question Source / Type Filter */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-800 block">
            ৩. প্রশ্নের ধরন ও উৎস
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'all', label: 'সকল প্রশ্ন' },
              { id: 'previous', label: 'বিগত প্রশ্ন' },
              { id: 'practice', label: 'মডেল প্র্যাকটিস' },
              { id: 'favorites', label: `ফেভারিট (${toBengaliDigits(favoriteIds.size)})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setQuestionType(item.id as any)}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  questionType === item.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Filter */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-800 block">কঠিনতার স্তর</span>
          <div className="grid grid-cols-4 gap-1.5">
            {(['all', 'সহজ', 'মাঝারি', 'কঠিন'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`min-h-[36px] px-2 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  difficulty === lvl
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                {lvl === 'all' ? 'সব স্তর' : lvl}
              </button>
            ))}
          </div>
        </div>

        {matchingPool.length === 0 ? (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">শিগগিরই এই বিভাগে নতুন প্রশ্ন যুক্ত হচ্ছে!</div>
              <div className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                আমাদের শিক্ষকমণ্ডলী এই অংশের প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না—খুব শিগগিরই এখানে প্রশ্ন যুক্ত হবে। আপাতত বিষয়/অধ্যায় বা &ldquo;সকল প্রশ্ন&rdquo; ফিল্টার পরিবর্তন করে অনুশীলন করতে পারেন।
              </div>
            </div>
          </div>
        ) : (
          <ExamParamsControlRow
            maxQuestions={matchingPool.length}
            questionCount={questionCount}
            setQuestionCount={setQuestionCount}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            negativeMarking={negativeMarking}
            setNegativeMarking={setNegativeMarking}
            randomize={randomize}
            setRandomize={setRandomize}
          />
        )}
      </div>
    </UniversalModal>
  );
};

// ============================================================================
// 3. SUBJECT & RECRUITMENT CATEGORY MODEL TEST MODAL (SECTION B & C)
// ============================================================================

export const CategoryModelTestModal: React.FC<{
  category: PortalCategoryWithCount | null;
  sectionKind: 'subject' | 'recruitment';
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
  onLaunchExam: (exam: Exam) => void;
  onNavigate: (screen: ScreenType) => void;
  onOpenFullHub?: (cat: PortalCategoryWithCount) => void;
}> = ({
  category,
  sectionKind,
  isOpen,
  onClose,
  currentUser,
  onLaunchExam,
  onNavigate,
  onOpenFullHub,
}) => {
  const [questionCount, setQuestionCount] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  const [randomize, setRandomize] = useState(true);

  useEffect(() => {
    if (category && category.questionCount > 0) {
      setQuestionCount(Math.min(20, category.questionCount));
      setDurationMinutes(Math.max(5, Math.min(30, category.questionCount)));
    }
  }, [category]);

  if (!category) return null;

  const hasQuestions = category.questions.length > 0;

  const handleStart = () => {
    if (!hasQuestions) return;
    const exam = examPortalService.buildModelTestExam({
      titleBn: `${category.titleBn} - মডেল টেস্ট`,
      descriptionBn: category.subtitleBn,
      subjectId: category.subjectIds[0],
      subjectNameBn: category.titleBn,
      category: sectionKind === 'recruitment' ? 'job_exam' : 'subject_exam',
      tagBn: sectionKind === 'recruitment' ? 'নিয়োগ মডেল টেস্ট' : 'বিষয়ভিত্তিক টেস্ট',
      questions: category.questions,
      questionCount: Math.min(questionCount, category.questions.length),
      durationMinutes,
      negativeMarking,
      randomize,
    });
    onClose();
    onLaunchExam(exam);
  };

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={category.titleBn}
      subtitle={category.subtitleBn}
      badge={sectionKind === 'recruitment' ? 'নিয়োগ প্রস্তুতি' : 'বিষয়ভিত্তিক'}
      themeColor="emerald"
      maxWidth="lg"
      icon={<BookOpen className="w-5 h-5 text-emerald-700" />}
      footer={
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {category.hubScreen && onOpenFullHub ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullHub(category);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>বিস্তারিত ক্যাটাগরি হাব</span>
            </button>
          ) : (
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              মোট প্রশ্ন: {toBengaliDigits(category.questionCount)}টি
            </span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              বন্ধ করুন
            </button>
            <button
              type="button"
              disabled={!hasQuestions}
              onClick={handleStart}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>মডেল টেস্ট শুরু করুন</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-2.5">
        <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-emerald-950">ডাটাবেসে উপলব্ধ প্রশ্ন</div>
            <div className="text-[10.5px] text-emerald-700 truncate">
              {hasQuestions
                ? 'প্রশ্নসংখ্যা ও সময় নির্বাচন করে শুরু করুন'
                : 'শিগগিরই এই ক্যাটাগরিতে নতুন প্রশ্ন যুক্ত হচ্ছে'}
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-black text-xs tabular-nums whitespace-nowrap shrink-0">
            {toBengaliDigits(category.questionCount)} টি
          </span>
        </div>

        {!hasQuestions ? (
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-2.5">
            <BookOpen className="w-8 h-8 text-emerald-600 mx-auto" />
            <div className="text-xs font-bold text-emerald-950">
              শিগগিরই এই বিভাগে প্রশ্ন যুক্ত করা হবে!
            </div>
            <p className="text-[11px] text-emerald-800/90 max-w-sm mx-auto leading-relaxed">
              আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই বিষয়ের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই নিয়মিত প্রশ্ন যুক্ত হলেই এখান থেকে মডেল টেস্ট দিতে পারবেন!
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              {category.hubScreen && onOpenFullHub && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullHub(category);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  সাল ও ফরম্যাট হাব দেখুন
                </button>
              )}
              {authService.isVerifiedAdmin(currentUser) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('admin_panel');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  প্রশ্ন যুক্ত করুন (Admin)
                </button>
              )}
            </div>
          </div>
        ) : (
          <ExamParamsControlRow
            maxQuestions={category.questions.length}
            questionCount={questionCount}
            setQuestionCount={setQuestionCount}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            negativeMarking={negativeMarking}
            setNegativeMarking={setNegativeMarking}
            randomize={randomize}
            setRandomize={setRandomize}
          />
        )}
      </div>
    </UniversalModal>
  );
};

// ============================================================================
// 4. CHAPTER-BASED MULTI-CHAPTER MODEL TEST MODAL (SECTION D)
// ============================================================================

export const ChapterModelTestModal: React.FC<{
  subjectItem: ChapterSubjectWithCount | null;
  isOpen: boolean;
  onClose: () => void;
  onLaunchExam: (exam: Exam) => void;
}> = ({ subjectItem, isOpen, onClose, onLaunchExam }) => {
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(15);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  const [randomize, setRandomize] = useState(true);

  const chapterData = useMemo(() => {
    if (!isOpen || !subjectItem) return null;
    return examPortalService.getChaptersForSubjectWithCounts(subjectItem.subject.id);
  }, [isOpen, subjectItem]);

  useEffect(() => {
    if (isOpen && chapterData) {
      const nonEmptyIds = chapterData.chapters
        .filter((c) => c.questionCount > 0)
        .map((c) => c.topic.id);
      setSelectedChapterIds(nonEmptyIds);
    }
  }, [isOpen, chapterData]);

  const selectedChaptersPool = useMemo(() => {
    if (!chapterData) return [];
    if (selectedChapterIds.length === 0) return chapterData.subjectQuestions;
    const byId = new Map<string, MCQQuestion>();
    chapterData.chapters
      .filter((c) => selectedChapterIds.includes(c.topic.id))
      .forEach((c) => c.questions.forEach((q) => byId.set(q.id, q)));
    return Array.from(byId.values());
  }, [chapterData, selectedChapterIds]);

  if (!subjectItem || !chapterData) return null;

  const effectivePool =
    selectedChaptersPool.length > 0
      ? selectedChaptersPool
      : selectedChapterIds.length === 0
      ? chapterData.subjectQuestions
      : [];

  const toggleChapter = (id: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleStart = () => {
    const pool = effectivePool.length > 0 ? effectivePool : chapterData.subjectQuestions;
    if (pool.length === 0) return;

    const chosenTopicNames = chapterData.chapters
      .filter((c) => selectedChapterIds.includes(c.topic.id))
      .map((c) => c.topic.nameBn);

    const exam = examPortalService.buildModelTestExam({
      titleBn:
        chosenTopicNames.length === 1
          ? `${chosenTopicNames[0]} - অধ্যায় মডেল টেস্ট`
          : `${subjectItem.subject.nameBn} (অধ্যায়ভিত্তিক মডেল টেস্ট)`,
      descriptionBn:
        chosenTopicNames.length > 0
          ? `নির্বাচিত অধ্যায়: ${chosenTopicNames.slice(0, 3).join(', ')}`
          : subjectItem.subject.descriptionBn,
      subjectId: subjectItem.subject.id,
      subjectNameBn: subjectItem.subject.nameBn,
      category: 'topic_exam',
      tagBn: 'অধ্যায় ভিত্তিক মডেল টেস্ট',
      questions: pool,
      questionCount: Math.min(questionCount, pool.length),
      durationMinutes,
      negativeMarking,
      randomize,
    });
    onClose();
    onLaunchExam(exam);
  };

  const canLaunch = effectivePool.length > 0 || (selectedChapterIds.length === 0 && chapterData.subjectQuestions.length > 0);

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={`${subjectItem.subject.nameBn} — অধ্যায় তালিকা`}
      subtitle="একাধিক অধ্যায় নির্বাচন করে অধ্যায়ভিত্তিক মডেল টেস্ট দিন"
      badge="অধ্যায় ভিত্তিক"
      themeColor="emerald"
      maxWidth="xl"
      icon={<Layers className="w-5 h-5 text-emerald-700" />}
      footer={
        <div className="flex items-center justify-between gap-2.5">
          <div className="text-xs font-bold text-slate-600 tabular-nums">
            প্রশ্ন পুল:{' '}
            <span className="text-emerald-700 font-black">
              {toBengaliDigits(effectivePool.length)}টি
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              বন্ধ করুন
            </button>
            <button
              type="button"
              disabled={!canLaunch}
              onClick={handleStart}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>পরীক্ষা শুরু করুন</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Select all / Clear */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">
            মোট অধ্যায়: {toBengaliDigits(chapterData.chapters.length)}টি
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSelectedChapterIds(chapterData.chapters.map((c) => c.topic.id))
              }
              className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              সব নির্বাচন
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => setSelectedChapterIds([])}
              className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
            >
              মুছুন
            </button>
          </div>
        </div>

        {/* Chapters list */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {chapterData.chapters.map((ch, idx) => {
            const isSelected = selectedChapterIds.includes(ch.topic.id);
            return (
              <button
                key={ch.topic.id}
                type="button"
                onClick={() => toggleChapter(ch.topic.id)}
                className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : 'bg-white border-slate-200 hover:border-emerald-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <span className="text-xs font-bold truncate">
                    {toBengaliDigits(idx + 1)}. {ch.topic.nameBn}
                  </span>
                </div>

                <span className="px-2 py-0.5 rounded-lg bg-emerald-100/80 text-emerald-900 text-[11px] font-black tabular-nums shrink-0">
                  {toBengaliDigits(ch.questionCount)} প্রশ্ন
                </span>
              </button>
            );
          })}
        </div>

        {chapterData.subjectQuestions.length === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              শিগগিরই এই বিষয়ের অধ্যায়গুলোতে মানসম্মত নতুন প্রশ্ন যুক্ত হচ্ছে! আমাদের শিক্ষকমণ্ডলী দ্রুত প্রশ্ন প্রস্তুত করছেন, হতাশ হবেন না।
            </span>
          </div>
        ) : effectivePool.length === 0 && selectedChapterIds.length > 0 ? (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
            <div className="font-bold">
              নির্বাচিত অধ্যায়ে খুব শিগগিরই আরও প্রশ্ন যুক্ত হবে (এই বিষয়ের মোট প্রশ্ন: {toBengaliDigits(chapterData.subjectQuestions.length)}টি)।
            </div>
            <button
              type="button"
              onClick={() => setSelectedChapterIds([])}
              className="text-xs font-black text-emerald-700 hover:underline cursor-pointer"
            >
              সব অধ্যায় সমন্বয়ে পরীক্ষা দিন →
            </button>
          </div>
        ) : (
          <ExamParamsControlRow
            maxQuestions={effectivePool.length}
            questionCount={questionCount}
            setQuestionCount={setQuestionCount}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            negativeMarking={negativeMarking}
            setNegativeMarking={setNegativeMarking}
            randomize={randomize}
            setRandomize={setRandomize}
          />
        )}
      </div>
    </UniversalModal>
  );
};
