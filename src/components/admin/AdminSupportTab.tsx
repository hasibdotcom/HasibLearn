import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Send,
  RefreshCw,
  ExternalLink,
  Clock,
  X,
} from 'lucide-react';
import { SupportTicket, SupportTicketCategory, UserProfile } from '../../types';
import { adminService } from '../../services/adminService';
import { AdminReportsTab } from './AdminReportsTab';

interface AdminSupportTabProps {
  user: UserProfile | null;
  onOpenQuestionInStudio?: (questionId: string) => void;
}

const CATEGORY_LABELS: Record<SupportTicketCategory | 'all', string> = {
  all: 'সকল টিকিট',
  complaint: 'অভিযোগ (Complaints)',
  feedback: 'মতামত (Feedback)',
  question_report: 'প্রশ্ন রিপোর্ট',
  bug_report: 'বাগ রিপোর্ট',
  support_message: 'সাপোর্ট মেসেজ',
  account_issue: 'অ্যাকাউন্ট সমস্যা',
};

export const AdminSupportTab: React.FC<AdminSupportTabProps> = ({ user, onOpenQuestionInStudio }) => {
  const [section, setSection] = useState<'tickets' | 'question_reports'>('tickets');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState<SupportTicketCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await adminService.fetchSupportTickets();
      setTickets(res.tickets || []);
      if (selectedTicket) {
        const refreshed = (res.tickets || []).find((t) => t.id === selectedTicket.id);
        if (refreshed) setSelectedTicket(refreshed);
      }
    } catch (err: any) {
      setFeedback({ err: err?.message || 'সাপোর্ট টিকিট লোড ব্যর্থ হয়েছে।' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const filteredTickets = tickets.filter((t) => {
    if (catFilter !== 'all' && t.category !== catFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const updated = await adminService.replySupportTicket(selectedTicket.id, replyText.trim());
      setSelectedTicket(updated);
      setReplyText('');
      setFeedback({ ok: 'উত্তর সফলভাবে পাঠানো হয়েছে।' });
      await loadTickets();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'উত্তর পাঠানো যায়নি।' });
    } finally {
      setSendingReply(false);
    }
  };

  const handleStatusChange = async (ticketId: string, status: string) => {
    try {
      const updated = await adminService.updateSupportTicketStatus(ticketId, { status });
      if (selectedTicket?.id === ticketId) setSelectedTicket(updated);
      await loadTickets();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' });
    }
  };

  const handlePriorityChange = async (ticketId: string, priority: string) => {
    try {
      const updated = await adminService.updateSupportTicketStatus(ticketId, { priority });
      if (selectedTicket?.id === ticketId) setSelectedTicket(updated);
      await loadTickets();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'প্রায়োরিটি পরিবর্তন ব্যর্থ হয়েছে।' });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Section Toggle */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <span>অভিযোগ, মতামত ও প্রশ্ন রিপোর্ট সেন্টার</span>
          </h2>
          <p className="text-xs text-slate-500">
            শিক্ষার্থীদের সাপোর্ট টিকিট, বাগ রিপোর্ট, মতামত এবং প্রশ্ন-ত্রুটি রিপোর্ট পরিচালনা করুন।
          </p>
        </div>

        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setSection('tickets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              section === 'tickets' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            সাপোর্ট ও অভিযোগ ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('question_reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              section === 'question_reports' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            প্রশ্ন রিপোর্ট কিউ
          </button>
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

      {section === 'question_reports' ? (
        <AdminReportsTab user={user} onOpenQuestionInStudio={onOpenQuestionInStudio} />
      ) : (
        <div className="space-y-4">
          {/* Category & Status Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(Object.keys(CATEGORY_LABELS) as Array<SupportTicketCategory | 'all'>).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    catFilter === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              >
                <option value="all">সকল স্ট্যাটাস</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="reopened">Reopened</option>
              </select>
              <button
                type="button"
                onClick={loadTickets}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Ticket List */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
                {filteredTickets.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    কোনো সাপোর্ট টিকিট পাওয়া যায়নি।
                  </div>
                ) : (
                  filteredTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                        selectedTicket?.id === t.id
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {CATEGORY_LABELS[t.category] || t.category}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : t.priority === 'urgent' || t.priority === 'high'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {t.subjectBn}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {t.userName} {t.userRollNumber ? `(${t.userRollNumber})` : ''}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Ticket Thread Detail */}
            <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[380px]">
              {!selectedTicket ? (
                <div className="flex-1 flex flex-col items-center justify-center text-xs text-slate-400 py-12">
                  <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                  বিস্তারিত দেখতে বাম পাশ থেকে একটি টিকিট নির্বাচন করুন।
                </div>
              ) : (
                <div className="space-y-4 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{selectedTicket.subjectBn}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        প্রেরক: {selectedTicket.userName} ({selectedTicket.userEmail || '—'}) •{' '}
                        {new Date(selectedTicket.createdAt).toLocaleString('bn-BD')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={selectedTicket.priority}
                        onChange={(e) => handlePriorityChange(selectedTicket.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                      <select
                        value={selectedTicket.status}
                        onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="reopened">Reopened</option>
                      </select>
                    </div>
                  </div>

                  {selectedTicket.relatedContentId && onOpenQuestionInStudio && (
                    <button
                      type="button"
                      onClick={() => onOpenQuestionInStudio(selectedTicket.relatedContentId!)}
                      className="self-start px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>প্রশ্ন স্টুডিওতে দেখুন ({selectedTicket.relatedContentId})</span>
                    </button>
                  )}

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {selectedTicket.messageBn}
                  </div>

                  {/* Replies */}
                  <div className="flex-1 space-y-2 max-h-56 overflow-y-auto">
                    {selectedTicket.replies.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 text-xs"
                      >
                        <div className="flex items-center justify-between text-[10px] text-indigo-600 dark:text-indigo-300 font-bold mb-1">
                          <span>{r.senderName} ({r.senderRole})</span>
                          <span>{new Date(r.createdAt).toLocaleString('bn-BD')}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200">{r.messageBn}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleReply} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="শিক্ষার্থীকে উত্তর লিখুন..."
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>উত্তর পাঠান</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
