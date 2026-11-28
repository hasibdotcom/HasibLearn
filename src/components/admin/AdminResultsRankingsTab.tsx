import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Trophy,
  Search,
  CheckCircle,
  AlertTriangle,
  Edit3,
  Download,
  RefreshCw,
  Award,
  X,
  ShieldAlert,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { UserProfile } from '../../types';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminResultsRankingsTabProps {
  user: UserProfile | null;
}

export const AdminResultsRankingsTab: React.FC<AdminResultsRankingsTabProps> = ({ user }) => {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'results' | 'leaderboard'>('results');

  // Correction modal
  const [correctTarget, setCorrectTarget] = useState<any | null>(null);
  const [newScore, setNewScore] = useState<string>('');
  const [isPassedOverride, setIsPassedOverride] = useState<boolean>(true);
  const [reason, setReason] = useState('');
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  const loadResults = async () => {
    setLoading(true);
    try {
      const data = await adminService.fetchAdminResults({
        q: searchQ.trim() || undefined,
        subject: subjectFilter !== 'all' ? subjectFilter : undefined,
      });
      setSubmissions(data.submissions || []);
      setLeaderboard(data.leaderboard || []);
      setSummary(data.summary || {});
    } catch (err: any) {
      setFeedback({ err: err?.message || 'ফলাফল লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [subjectFilter]);

  const uniqueSubjects = Array.from(
    new Set(submissions.map((s) => s.subjectNameBn).filter(Boolean))
  ) as string[];

  const handleOpenCorrect = (sub: any) => {
    setCorrectTarget(sub);
    setNewScore(String(sub.score ?? 0));
    setIsPassedOverride(Boolean(sub.isPassed));
    setReason('');
    setConfirmChecked(false);
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctTarget || !confirmChecked || reason.trim().length < 5) return;
    setSaving(true);
    setFeedback({});
    try {
      await adminService.correctExamResult(correctTarget.id, {
        score: Number(newScore),
        isPassed: isPassedOverride,
        reason: reason.trim(),
      });
      setFeedback({ ok: `ফলাফল সফলভাবে সংশোধিত ও অডিট লগে সংরক্ষিত হয়েছে (${user?.name || 'Admin'})।` });
      setCorrectTarget(null);
      await loadResults();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'ফলাফল সংশোধন ব্যর্থ হয়েছে।' });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const rows =
      viewMode === 'leaderboard'
        ? leaderboard.map((l) => ({
            Rank: l.rank,
            Name: l.name,
            Roll: l.rollNumber || '',
            TotalScore: l.totalScore,
            BestScore: l.bestScore,
            ExamsCount: l.examsCount,
            AvgAccuracy: `${l.avgAccuracy}%`,
          }))
        : submissions.map((s) => ({
            SubmissionID: s.id,
            Student: s.studentName,
            Roll: s.rollNumber || '',
            Exam: s.examTitleBn,
            Subject: s.subjectNameBn || '',
            Score: s.score,
            TotalMarks: s.totalMarks,
            Accuracy: `${s.accuracyPercentage ?? 0}%`,
            Status: s.isPassed ? 'Pass' : 'Fail',
            SubmittedAt: s.submittedAt,
          }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, viewMode === 'leaderboard' ? 'Leaderboard' : 'Results');
    XLSX.writeFile(wb, `hasiblearn-${viewMode}-${new Date().toISOString().slice(0, 10)}.${fmt}`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>ফলাফল, র‍্যাংকিং ও লিডারবোর্ড</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            পরীক্ষাভিত্তিক ফলাফল, সর্বোচ্চ নম্বর, জাতীয় মেধাতালিকা এবং অডিট-লগযুক্ত নিরাপদ নম্বর সংশোধন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('results')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                viewMode === 'results' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              পরীক্ষার ফলাফল
            </button>
            <button
              type="button"
              onClick={() => setViewMode('leaderboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                viewMode === 'leaderboard' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              লিডারবোর্ড
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">মোট সাবমিশন</span>
          <span className="text-xl font-bold text-slate-900 dark:text-white">{summary.totalSubmissions ?? 0}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">গড় পাস রেট</span>
          <span className="text-xl font-bold text-emerald-600">{summary.passRate ?? 0}%</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">গড় নম্বর</span>
          <span className="text-xl font-bold text-indigo-600">{summary.avgScore ?? 0}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">সর্বোচ্চ নম্বর</span>
          <span className="text-xl font-bold text-amber-600">{summary.highestScore ?? 0}</span>
        </div>
      </div>

      {feedback.ok && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" />{feedback.ok}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {feedback.err && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{feedback.err}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadResults()}
            placeholder="শিক্ষার্থীর নাম, রোল বা পরীক্ষার নাম লিখে এন্টার দিন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
        >
          <option value="all">সকল বিষয়</option>
          {uniqueSubjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={loadResults}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>খুঁজুন</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          {viewMode === 'results' ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">শিক্ষার্থী</th>
                  <th className="py-3 px-3">পরীক্ষা ও বিষয়</th>
                  <th className="py-3 px-3">নম্বর</th>
                  <th className="py-3 px-3">নির্ভুলতা</th>
                  <th className="py-3 px-3">স্ট্যাটাস</th>
                  <th className="py-3 px-4 text-right">সংশোধন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      এখনো কোনো পরীক্ষার ফলাফল রেকর্ড হয়নি।
                    </td>
                  </tr>
                ) : (
                  submissions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 dark:text-white">{s.studentName}</p>
                        <span className="text-[10px] text-slate-500">{s.rollNumber || s.studentEmail || '—'}</span>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{s.examTitleBn}</p>
                        <span className="text-[10px] text-slate-500">{s.subjectNameBn || 'সমন্বিত'}</span>
                      </td>
                      <td className="py-3 px-3 font-bold tabular-nums">
                        {s.score} / {s.totalMarks || '—'}
                        {s.lastCorrectedBy && (
                          <span className="block text-[9px] text-amber-600 font-semibold">সংশোধিত</span>
                        )}
                      </td>
                      <td className="py-3 px-3 tabular-nums">{s.accuracyPercentage ?? 0}%</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            s.isPassed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {s.isPassed ? 'উত্তীর্ণ' : 'অনুত্তীর্ণ'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenCorrect(s)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>নম্বর সংশোধন</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">র‍্যাংক</th>
                  <th className="py-3 px-3">শিক্ষার্থী</th>
                  <th className="py-3 px-3">মোট পরীক্ষা</th>
                  <th className="py-3 px-3">সর্বোচ্চ নম্বর</th>
                  <th className="py-3 px-3">গড় নির্ভুলতা</th>
                  <th className="py-3 px-4 text-right">মোট স্কোর</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      লিডারবোর্ড ডেটা এখনো তৈরি হয়নি।
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((row) => (
                    <tr key={row.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 tabular-nums">
                      <td className="py-3 px-4 font-black text-indigo-600">#{row.rank}</td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900 dark:text-white">{row.name}</p>
                        <span className="text-[10px] text-slate-500">{row.rollNumber || '—'}</span>
                      </td>
                      <td className="py-3 px-3">{row.examsCount} টি</td>
                      <td className="py-3 px-3 font-bold text-amber-600">{row.bestScore}</td>
                      <td className="py-3 px-3">{row.avgAccuracy}%</td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-600">{row.totalScore}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Authorized Result Correction Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(correctTarget)}
        onClose={() => setCorrectTarget(null)}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        {correctTarget && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">অনুমোদিত ফলাফল সংশোধন</h3>
                  <p className="text-[11px] text-slate-500">
                    {correctTarget.studentName} • {correctTarget.examTitleBn}
                  </p>
                </div>
              </div>
              <button onClick={() => setCorrectTarget(null)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCorrection} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">নতুন সংশোধিত নম্বর (পূর্বের নম্বর: {correctTarget.score}) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newScore}
                  onChange={(e) => setNewScore(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPassedOverride}
                  onChange={(e) => setIsPassedOverride(e.target.checked)}
                />
                <span className="font-semibold">উত্তীর্ণ (Passed) হিসেবে চিহ্নিত করুন</span>
              </label>

              <div>
                <label className="block font-bold mb-1">সংশোধনের সুনির্দিষ্ট কারণ (বাধ্যতামূলক, কমপক্ষে ৫ অক্ষর) *</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="যেমন: প্রশ্ন #১২-এর ভুল উত্তর কী সংশোধনের ফলে অতিরিক্ত ১ নম্বর প্রদান।"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-[11px] text-amber-900 dark:text-amber-200 font-semibold">
                  আমি নিশ্চিত করছি যে এই নম্বর পরিবর্তনটি অডিট লগে স্থায়ীভাবে লিপিবদ্ধ হবে।
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setCorrectTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving || !confirmChecked || reason.trim().length < 5}
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংশোধন নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
