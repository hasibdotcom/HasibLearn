import React, { useState, useEffect } from 'react';
import {
  Target,
  CheckCircle2,
  AlertCircle,
  Database,
  RefreshCw,
  Search,
  BookOpen,
  Filter,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Trash2,
  Sparkles,
  Info,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { questionBankService, CoverageDashboardData, DatabaseIntegrityReport } from '../../services/questionBankService';
import { hierarchyService } from '../../services/hierarchyService';
import { UserProfile, Topic } from '../../types';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminCoverageDashboardProps {
  user: UserProfile | null;
  onNavigateToStudio?: () => void;
}

export const AdminCoverageDashboard: React.FC<AdminCoverageDashboardProps> = ({
  user,
  onNavigateToStudio,
}) => {
  const [data, setData] = useState<CoverageDashboardData>(questionBankService.getCoverageDashboardData());
  const [integrity, setIntegrity] = useState<DatabaseIntegrityReport>(questionBankService.verifyDatabaseIntegrity());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'empty' | 'in_progress' | 'target_achieved'>('all');
  const [availableChapters, setAvailableChapters] = useState<Topic[]>([]);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [isSeedModalOpen, setIsSeedModalOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const refreshData = () => {
    setData(questionBankService.getCoverageDashboardData());
    setIntegrity(questionBankService.verifyDatabaseIntegrity());
  };

  useEffect(() => {
    refreshData();
    const unsubscribe = questionBankService.subscribe(refreshData);
    const unsubHierarchy = hierarchyService.subscribe(refreshData);
    return () => {
      unsubscribe();
      unsubHierarchy();
    };
  }, []);

  // Update available chapters whenever subject changes
  useEffect(() => {
    if (selectedSubject === 'all') {
      setAvailableChapters(hierarchyService.getAllTopics());
    } else {
      setAvailableChapters(hierarchyService.getTopics(selectedSubject, true));
    }
    setSelectedChapter('all');
  }, [selectedSubject]);

  const handlePurgeQuestions = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setActionError('');
    try {
      const res = await questionBankService.purgeLegacyAndOldQuestionsAsync();
      refreshData();
      setIsPurgeModalOpen(false);
      setActionSuccess(res.message);
    } catch (err: any) {
      setActionError(err?.message || 'প্রশ্ন মুছতে সমস্যা হয়েছে।');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSeedUniversal = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setActionError('');
    try {
      const res = await questionBankService.seedUniversalQuestionBankAsync();
      refreshData();
      setIsSeedModalOpen(false);
      setActionSuccess(res.message);
    } catch (err: any) {
      setActionError(err?.message || 'প্রশ্নব্যাংক লোড করতে সমস্যা হয়েছে।');
    } finally {
      setIsBusy(false);
    }
  };

  // Filter subtopics list by Subject, Chapter, Status, and Search Query
  const filteredSubtopics = data.subtopicsList.filter((item) => {
    if (selectedSubject !== 'all' && item.subjectId !== selectedSubject) return false;
    if (selectedChapter !== 'all' && item.chapterId !== selectedChapter) return false;
    if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = item.subtopicNameBn.toLowerCase().includes(q);
      const matchChapter = item.chapterNameBn.toLowerCase().includes(q);
      const matchSubject = item.subjectNameBn.toLowerCase().includes(q);
      if (!matchName && !matchChapter && !matchSubject) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Action Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs px-3 py-0.5 rounded-full font-bold flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              QUESTION BANK COVERAGE DASHBOARD
            </span>
            <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Users & Auth Protected
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            প্রশ্ন কভারেজ ও টার্গেট মনিটরিং ড্যাশবোর্ড
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            প্রতিটি সাবটপিকের জন্য ১,০০০টি প্রশ্নের টার্গেট নির্ধারণ করে প্রগ্রেস ট্র্যাক করুন। সিলেবাসের কোনো অধ্যায় বা সাবটপিক বাদ থাকবে না।
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <button
            onClick={() => setIsSeedModalOpen(true)}
            className="flex-1 md:flex-initial px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>ইউনিভার্সাল প্রশ্ন লোড করুন</span>
          </button>

          <button
            onClick={() => setIsPurgeModalOpen(true)}
            className="flex-1 md:flex-initial px-4 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>পুরোনো প্রশ্ন মুছুন (Purge)</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="p-1 cursor-pointer font-bold">×</button>
        </div>
      )}

      {actionError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="p-1 cursor-pointer font-bold">×</button>
        </div>
      )}

      {/* High-Level Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Target */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold">মোট টার্গেট প্রশ্ন</span>
            <Target className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {data.totalTarget.toLocaleString('bn-BD')}টি
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {data.totalSubtopics}টি সাবটপিক × ১,০০০টি
          </p>
        </div>

        {/* Total Added */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold">সংযুক্ত প্রশ্ন</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {data.totalAdded.toLocaleString('bn-BD')}টি
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
            <span>বিগত: {integrity.previousQuestionsCount}টি</span>
            <span>•</span>
            <span>মডেল: {integrity.practiceQuestionsCount}টি</span>
          </div>
        </div>

        {/* Total Remaining */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold">অবশিষ্ট টার্গেট</span>
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-400">
            {data.totalRemaining.toLocaleString('bn-BD')}টি
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            লক্ষ্য অর্জনে প্রয়োজন
          </p>
        </div>

        {/* Overall Completion */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold">সামগ্রিক অগ্রগতি</span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {data.overallPercentage.toFixed(2)}%
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {data.overallPercentage.toFixed(1)}%
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(1, data.overallPercentage))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Database Integrity & Safeguard Audit Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Database Integrity & Safeguard Report
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              নিবন্ধিত ইউজার: <span className="text-white font-bold">{integrity.registeredUsersCount} জন</span> | 
              বর্তমান লগইন: <span className="text-white font-bold">{integrity.authenticatedUserEmail || 'Guest'}</span> | 
              বিষয়: <span className="text-white font-bold">{integrity.subjectsCount}টি</span> | 
              অধ্যায়: <span className="text-white font-bold">{integrity.topicsCount}টি</span> | 
              সাবটপিক: <span className="text-white font-bold">{integrity.subtopicsCount}টি (No Left Behind)</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          <button
            onClick={refreshData}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-xl font-medium flex items-center gap-1.5 cursor-pointer transition-all border border-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>রিফ্রেশ নিরীক্ষা</span>
          </button>
        </div>
      </div>

      {/* Subject-by-Subject Breakdown Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>বিষয়ভিত্তিক টার্গেট ও প্রগ্রেস</span>
          </h3>
          <span className="text-xs text-slate-500">
            মোট বিষয়: {data.subjectsBreakdown.length}টি
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {data.subjectsBreakdown.map((subj) => (
            <div
              key={subj.subjectId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {subj.subjectNameBn}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {subj.totalSubtopics}টি সাবটপিক • টার্গেট: {subj.target.toLocaleString('bn-BD')}টি
                  </p>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {subj.percentage.toFixed(1)}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-500">
                    সংযুক্ত: <strong className="text-slate-800 dark:text-slate-200">{subj.added}টি</strong>
                  </span>
                  <span className="text-slate-400">
                    অবশিষ্ট: {subj.remaining}টি
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(1, subj.percentage))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subtopics Detail Coverage Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              সাবটপিক কভারেজ তালিকা (Target: ১,০০০টি / সাবটপিক)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              প্রতিটি সাবটপিকের বর্তমান প্রশ্ন সংখ্যা ও লক্ষ্যমাত্রা
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            {/* Subject Filter */}
            <div className="w-full sm:w-48 shrink-0">
              <PremiumSelect
                title="বিষয় নির্বাচন করুন"
                value={selectedSubject}
                onChange={(val) => setSelectedSubject(String(val))}
                options={[
                  { value: 'all', label: `সকল বিষয় (${data.subjectsBreakdown.length})` },
                  ...data.subjectsBreakdown.map((s) => ({
                    value: s.subjectId,
                    label: s.subjectNameBn,
                  })),
                ]}
                size="sm"
                searchable={data.subjectsBreakdown.length > 5}
              />
            </div>

            {/* Chapter Filter */}
            <div className="w-full sm:w-48 shrink-0">
              <PremiumSelect
                title="অধ্যায় নির্বাচন করুন"
                value={selectedChapter}
                onChange={(val) => setSelectedChapter(String(val))}
                options={[
                  { value: 'all', label: `সকল অধ্যায় (${availableChapters.length})` },
                  ...availableChapters.map((ch) => ({
                    value: ch.id,
                    label: ch.nameBn,
                  })),
                ]}
                size="sm"
                searchable={availableChapters.length > 5}
              />
            </div>

            {/* Status Filter */}
            <div className="w-full sm:w-44 shrink-0">
              <PremiumSelect
                title="স্ট্যাটাস ফিল্টার"
                value={selectedStatus}
                onChange={(val) => setSelectedStatus(val as any)}
                options={[
                  { value: 'all', label: 'সকল স্ট্যাটাস' },
                  { value: 'empty', label: 'খালি (০টি প্রশ্ন)' },
                  { value: 'in_progress', label: 'চলমান (১–৯৯৯টি)' },
                  { value: 'target_achieved', label: 'টার্গেট সম্পন্ন (১,০০০+টি)' },
                ]}
                size="sm"
                searchable={false}
              />
            </div>

            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="সাবটপিক খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-[460px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 w-10 text-center">নং</th>
                <th className="p-3">সাবটপিক নাম</th>
                <th className="p-3 w-36">অধ্যায় ও বিষয়</th>
                <th className="p-3 w-24 text-center">বিগত পরীক্ষা</th>
                <th className="p-3 w-24 text-center">মডেল টেস্ট</th>
                <th className="p-3 w-24 text-center">মোট যুক্ত</th>
                <th className="p-3 w-20 text-center">অবশিষ্ট</th>
                <th className="p-3 w-28 text-center">স্ট্যাটাস</th>
                <th className="p-3 w-28 text-right">অগ্রগতি</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSubtopics.map((st, idx) => (
                <tr
                  key={st.subtopicId}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="p-3 text-center text-slate-400 font-bold">
                    {idx + 1}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {st.subtopicNameBn}
                    </span>
                  </td>
                  <td className="p-3 text-slate-500">
                    <span className="block font-medium text-slate-700 dark:text-slate-300 truncate">
                      {st.chapterNameBn}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate block">
                      {st.subjectNameBn}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                      {st.previousCount}টি
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-900">
                      {st.practiceCount}টি
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`font-bold px-2 py-0.5 rounded-md ${
                        st.added > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {st.added} / ১,০০০
                    </span>
                  </td>
                  <td className="p-3 text-center font-semibold text-slate-500">
                    {st.remaining}টি
                  </td>
                  <td className="p-3 text-center">
                    {st.status === 'target_achieved' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        সম্পন্ন
                      </span>
                    ) : st.status === 'in_progress' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full">
                        চলমান
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        খালি (০)
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {st.percentage.toFixed(1)}%
                      </span>
                      <div className="w-14 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${Math.min(100, Math.max(0, st.percentage))}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal: Safe Purge Questions */}
      <AdaptiveModalPortal
        isOpen={isPurgeModalOpen}
        onClose={() => setIsPurgeModalOpen(false)}
        baseZIndex={70}
        backdropClassName="bg-slate-950/70 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                পুরোনো প্রশ্ন মুছে ফেলার নিশ্চয়তা
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                আপনি কি প্রশ্নব্যাংক থেকে পূর্বের সকল প্রশ্ন মুছে ফেলতে চান?
              </p>
            </div>

            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-1.5 text-emerald-900 dark:text-emerald-200">
              <div className="font-bold flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>নিরাপত্তা নিশ্চয়তা (Zero-Regression):</span>
              </div>
              <p>• কোনো User Account বা লগইন তথ্য ডিলিট হবে না।</p>
              <p>• Subjects, Chapters এবং Topics/Subtopics সম্পূর্ণ অক্ষত থাকবে।</p>
              <p>• শুধুমাত্র প্রশ্ন কালেকশন রিসেট হবে।</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={isBusy}
                onClick={() => setIsPurgeModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                disabled={isBusy}
                onClick={handlePurgeQuestions}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, প্রশ্নগুলো মুছে ফেলুন'}
              </button>
            </div>
          </div>
      </AdaptiveModalPortal>

      {/* Confirmation Modal: Seed Universal Question Bank */}
      <AdaptiveModalPortal
        isOpen={isSeedModalOpen}
        onClose={() => setIsSeedModalOpen(false)}
        baseZIndex={70}
        backdropClassName="bg-slate-950/70 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                ইউনিভার্সাল কম্পিটিটিভ প্রশ্নব্যাংক লোড
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                BCS, ব্যাংক নিয়োগ, প্রাথমিক সহকারী শিক্ষক, NTRCA এবং বিশ্ববিদ্যালয় ভর্তি পরীক্ষার যাচাইকৃত ও অথেনটিক প্রশ্নব্যাংক লোড করতে চান?
              </p>
            </div>

            <div className="p-3.5 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl text-xs space-y-1 text-blue-900 dark:text-blue-200">
              <p>• প্রতিটি প্রশ্নের জন্য ৪টি অপশন ও বিস্তারিত ব্যাখ্যা অন্তর্ভুক্ত।</p>
              <p>• KaTeX গাণিতিক সমীকরণ ও স্পষ্ট বাংলা ফন্ট সমর্থিত।</p>
              <p>• বিগত পরীক্ষা (Previous) ও মডেল টেস্ট (Practice) স্পষ্টভাবে চিহ্নিত।</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={isBusy}
                onClick={() => setIsSeedModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                disabled={isBusy}
                onClick={handleSeedUniversal}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'লোড হচ্ছে...' : 'প্রশ্নব্যাংক লোড করুন'}
              </button>
            </div>
          </div>
      </AdaptiveModalPortal>
    </div>
  );
};
