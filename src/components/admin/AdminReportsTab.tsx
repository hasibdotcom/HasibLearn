import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Check,
  X,
  Eye,
  MessageSquare,
  Filter,
  Search,
  BookOpen,
  Clock,
  ShieldAlert,
  ThumbsUp,
  SlidersHorizontal,
  ExternalLink,
  Copy,
} from 'lucide-react';
import { QuestionReport, UserProfile } from '../../types';
import { questionBankService } from '../../services/questionBankService';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { PremiumSelect } from '../common/PremiumSelect';

interface AdminReportsTabProps {
  user: UserProfile | null;
  onOpenQuestionInStudio?: (questionId: string) => void;
}

export const AdminReportsTab: React.FC<AdminReportsTabProps> = ({
  user,
  onOpenQuestionInStudio,
}) => {
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const canResolve = teamPermissionService.hasPermission(user, 'report_resolve');

  const loadData = () => {
    setReports(questionBankService.getAllReports());
  };

  const copyAllReportsToClipboard = async () => {
    if (reports.length === 0) {
      setActionSuccess('কপি করার জন্য কোনো রিপোর্ট নেই।');
      return;
    }
    const reportText = [
      `=== Hasib Learn Content Reports Summary ===`,
      `Total Reports: ${reports.length}`,
      `Pending: ${pendingCount}`,
      `Resolved: ${resolvedCount}`,
      `Generated: ${new Date().toLocaleString('bn-BD')}`,
      `----------------------------------------`,
      ...reports.map((r, i) =>
        `[${i + 1}] Status: ${r.status.toUpperCase()} | By: ${r.userName || 'Student'} | Date: ${new Date(r.reportedAt || (r as any).createdAt || Date.now()).toLocaleDateString('bn-BD')}\n` +
        `Question: ${r.questionText || 'N/A'}\n` +
        `Observation: ${r.comment || (r as any).description || 'N/A'}\n`
      ),
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(reportText);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = reportText;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setIsCopied(true);
      setActionSuccess('সকল রিপোর্ট সফলভাবে ক্লিপবোর্ডে কপি করা হয়েছে!');
      setTimeout(() => setIsCopied(false), 2500);
    } catch (err) {
      setActionSuccess('রিপোর্ট কপি করা সম্ভব হয়নি।');
    }
  };

  useEffect(() => {
    loadData();
    const unsub = questionBankService.subscribe(loadData);
    return () => unsub();
  }, []);

  const handleUpdateReportStatus = async (
    reportId: string,
    status: 'pending' | 'resolved' | 'dismissed' | 'reviewed'
  ) => {
    if (!user || updatingId) return;
    setUpdatingId(reportId);
    setActionError('');
    setActionSuccess('');
    try {
      await questionBankService.updateReportStatusAsync(reportId, status as any, user.name || 'Admin');
      adminService.logAction(
        user.id,
        user.name,
        'settings_updated',
        'settings',
        reportId,
        `প্রশ্নের রিপোর্ট স্ট্যাটাস "${status}" করা হয়েছে।`,
        'Question Report'
      );
      setActionSuccess(`রিপোর্টটি সফলভাবে "${status}" হিসেবে চিহ্নিত করা হয়েছে।`);
      loadData();
    } catch (err: any) {
      setActionError(err?.message || 'রিপোর্ট স্ট্যাটাস সার্ভারে আপডেট করতে সমস্যা হয়েছে।');
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = reports.filter((r) => r.status === 'pending').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;
  const dismissedCount = reports.filter((r) => r.status === 'dismissed').length;
  const resolutionRate = reports.length > 0 ? Math.round((resolvedCount / reports.length) * 100) : 100;

  const filteredReports = reports.filter((r) => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchDesc = (r.comment || (r as any).description || '').toLowerCase().includes(q);
      const matchQText = (r.questionText || '').toLowerCase().includes(q);
      const matchUser = (r.userName || (r as any).userEmail || '').toLowerCase().includes(q);
      if (!matchDesc && !matchQText && !matchUser) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              CONTENT ISSUE TRACKER
            </span>
            <span className="text-xs text-slate-500">মোট রিপোর্ট: {reports.length}টি</span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            Hasib Learn কনটেন্ট রিপোর্ট ও ইস্যু ট্র্যাকার
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            ভুল উত্তর, বানান ত্রুটি, অস্পষ্ট ব্যাখ্যা বা আউটডেটেড ডাটা সংক্রান্ত শিক্ষার্থীদের রিপোর্ট পর্যালোচনা ও সমাধান করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={copyAllReportsToClipboard}
          className="w-full sm:w-auto px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
          title="সকল রিপোর্ট টেক্সট আকারে কপি করুন"
        >
          {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
          <span>{isCopied ? 'কপি সম্পন্ন হয়েছে!' : 'সকল রিপোর্ট কপি করুন (Copy All Report)'}</span>
        </button>
      </div>

      {/* Report Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট রিপোর্ট</span>
            <MessageSquare className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {reports.length} টি
          </p>
          <span className="text-[10px] text-slate-400">সর্বমোট জমা অভিযোগ</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>অমীমাংসিত (Pending)</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {pendingCount} টি
          </p>
          <span className="text-[10px] text-amber-600 font-bold">রিভিউ অপেক্ষমান</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>সমাধানকৃত (Resolved)</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {resolvedCount} টি
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">সংশোধিত ও ফিক্সড</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>সমাধান হার</span>
            <ThumbsUp className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {resolutionRate}%
          </p>
          <span className="text-[10px] text-purple-600 font-bold">বাতিল: {dismissedCount}টি</span>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="রিপোর্টের বিবরণ, প্রশ্ন টেক্সট বা শিক্ষার্থীর নাম দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="w-full sm:w-56 shrink-0">
          <PremiumSelect
            title="স্ট্যাটাস ফিল্টার"
            value={filterStatus}
            onChange={(val) => setFilterStatus(String(val))}
            options={[
              { value: 'all', label: 'সকল স্ট্যাটাস (All Status)' },
              { value: 'pending', label: 'অমীমাংসিত (Pending)' },
              { value: 'reviewed', label: 'পর্যালোচিত (Reviewed)' },
              { value: 'resolved', label: 'সমাধানকৃত (Resolved)' },
              { value: 'dismissed', label: 'বাতিলকৃত (Dismissed)' },
            ]}
            size="sm"
            searchable={false}
          />
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {filteredReports.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-slate-500 text-xs sm:text-sm">
            কোনো অভিযোগ বা রিপোর্ট পাওয়া যায়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredReports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 sm:p-5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                        rep.status === 'pending'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : rep.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {rep.status}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      অভিযোগকারী: {rep.userName || 'শিক্ষার্থী'}
                    </span>
                  </div>

                  <span className="text-[10px] sm:text-[11px] text-slate-400">
                    {new Date(rep.reportedAt || (rep as any).createdAt || Date.now()).toLocaleString('bn-BD')}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                  <div className="text-[11px] text-slate-500 font-semibold">সংশ্লিষ্ট প্রশ্ন:</div>
                  <div className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed break-words">
                    {rep.questionText || 'প্রশ্নের টেক্সট'}
                  </div>
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300 break-words">
                  <strong>শিক্ষার্থীর পর্যবেক্ষণ:</strong> {rep.comment || (rep as any).description}
                </div>

                {/* Moderation actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {onOpenQuestionInStudio && rep.questionId && (
                    <button
                      onClick={() => onOpenQuestionInStudio(rep.questionId)}
                      className="w-full sm:w-auto px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>প্রশ্ন স্টুডিওতে খুলুন</span>
                    </button>
                  )}

                  {canResolve && rep.status !== 'resolved' && (
                    <button
                      disabled={updatingId === rep.id}
                      onClick={() => handleUpdateReportStatus(rep.id, 'resolved')}
                      className="w-full sm:w-auto px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{updatingId === rep.id ? 'আপডেট হচ্ছে...' : 'সমাধান হিসেবে মার্ক করুন'}</span>
                    </button>
                  )}

                  {canResolve && rep.status !== 'dismissed' && (
                    <button
                      disabled={updatingId === rep.id}
                      onClick={() => handleUpdateReportStatus(rep.id, 'dismissed')}
                      className="w-full sm:w-auto px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-semibold hover:bg-slate-300 cursor-pointer text-center disabled:opacity-50"
                    >
                      বাতিল (Dismiss)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
