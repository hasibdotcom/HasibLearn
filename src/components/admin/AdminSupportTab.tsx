import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Send,
  RefreshCw,
  ExternalLink,
  Clock,
  X,
  Search,
  Inbox,
  CheckCheck,
  FileWarning,
} from 'lucide-react';
import { SupportTicket, SupportTicketCategory, UserProfile } from '../../types';
import { adminService, DirectMessageThread } from '../../services/adminService';
import { liveUpdateService } from '../../services/liveUpdateService';
import { AdminReportsTab } from './AdminReportsTab';

interface AdminSupportTabProps {
  user: UserProfile | null;
  onOpenQuestionInStudio?: (questionId: string) => void;
}

const CATEGORY_LABELS: Record<SupportTicketCategory | 'all', string> = {
  all: 'সকল টিকিট',
  complaint: 'অভিযোগ',
  feedback: 'মতামত',
  question_report: 'প্রশ্ন রিপোর্ট',
  bug_report: 'বাগ রিপোর্ট',
  support_message: 'সাপোর্ট মেসেজ',
  account_issue: 'অ্যাকাউন্ট সমস্যা',
};

const QUICK_REPLIES = [
  'আপনার বিষয়টি আমরা যাচাই করছি, খুব শীঘ্রই সমাধান জানানো হবে।',
  'আপনার সমস্যাটি সফলভাবে সমাধান করা হয়েছে। অনুগ্রহ করে পুনরায় চেক করুন।',
  'আপনার মূল্যবান মতামতের জন্য আন্তরিক ধন্যবাদ।',
];

export const AdminSupportTab: React.FC<AdminSupportTabProps> = ({ user, onOpenQuestionInStudio }) => {
  const [section, setSection] = useState<'tickets' | 'direct_messages' | 'question_reports'>('tickets');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState<SupportTicketCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ticketQuery, setTicketQuery] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  // Student <-> Admin Direct Messaging inbox state
  const [dmThreads, setDmThreads] = useState<DirectMessageThread[]>([]);
  const [dmTotalUnread, setDmTotalUnread] = useState(0);
  const [dmLoading, setDmLoading] = useState(false);
  const [dmQuery, setDmQuery] = useState('');
  const [selectedThread, setSelectedThread] = useState<DirectMessageThread | null>(null);
  const [dmReplyText, setDmReplyText] = useState('');
  const [dmSending, setDmSending] = useState(false);

  const loadDirectThreads = async (quiet = false) => {
    if (!quiet) setDmLoading(true);
    try {
      const res = await adminService.fetchAdminDirectThreads();
      setDmThreads(res.threads || []);
      setDmTotalUnread(res.totalUnread || 0);
      if (selectedThread) {
        const refreshed = (res.threads || []).find((th) => th.userId === selectedThread.userId);
        if (refreshed) setSelectedThread(refreshed);
      }
    } catch (err: any) {
      if (!quiet) setFeedback({ err: err?.message || 'সরাসরি মেসেজ লোড ব্যর্থ হয়েছে।' });
    } finally {
      if (!quiet) setDmLoading(false);
    }
  };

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
    loadDirectThreads(true);
    const unsub = liveUpdateService.subscribeToContentUpdates((evt) => {
      if (evt.type === 'content_updated' && evt.payload?.entity === 'direct_messages') {
        loadDirectThreads(true);
      }
    });
    return () => unsub();
  }, []);

  const handleSelectDirectThread = async (th: DirectMessageThread) => {
    setSelectedThread(th);
    if ((th.unreadByAdmin || 0) > 0) {
      const updated = await adminService.markAdminDirectThreadRead(th.userId).catch(() => null);
      if (updated) {
        setSelectedThread(updated);
        loadDirectThreads(true);
      }
    }
  };

  const handleSendDmReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !dmReplyText.trim() || dmSending) return;
    setDmSending(true);
    try {
      const res = await adminService.replyAdminDirectThread(selectedThread.userId, dmReplyText.trim());
      setSelectedThread(res.thread);
      setDmReplyText('');
      setFeedback({ ok: 'সরাসরি উত্তর পাঠানো হয়েছে।' });
      await loadDirectThreads(true);
    } catch (err: any) {
      setFeedback({ err: err?.message || 'উত্তর পাঠানো যায়নি।' });
    } finally {
      setDmSending(false);
    }
  };

  const filteredTickets = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.subjectBn || ''} ${t.userName || ''} ${t.userRollNumber || ''} ${t.messageBn || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, catFilter, statusFilter, ticketQuery]);

  const filteredDmThreads = useMemo(() => {
    const q = dmQuery.trim().toLowerCase();
    if (!q) return dmThreads;
    return dmThreads.filter((th) => {
      const hay = `${th.userName || ''} ${th.userRollNumber || ''} ${th.userEmail || ''} ${th.lastMessageText || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [dmThreads, dmQuery]);

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status === 'open' || t.status === 'in_progress' || t.status === 'reopened').length,
    [tickets]
  );
  const resolvedTicketsCount = useMemo(
    () => tickets.filter((t) => t.status === 'resolved').length,
    [tickets]
  );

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
      {/* Executive Midnight Petrol-Teal Hero Header */}
      <div className="rounded-2xl bg-gradient-to-br from-[#071E22] via-[#0D3338] to-[#0A4E4A] border border-teal-400/20 p-4 sm:p-5 shadow-md text-white space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-300 via-emerald-300 to-teal-400 text-teal-950 flex items-center justify-center shadow-sm shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-white">
                অভিযোগ, মতামত ও সাপোর্ট সেন্টার
              </h2>
              <p className="text-xs text-teal-100/80 mt-0.5">
                শিক্ষার্থীদের টিকিট, সরাসরি মেসেজ এবং প্রশ্ন-ত্রুটি রিপোর্ট দ্রুত সমাধান করুন।
              </p>
            </div>
          </div>

          {/* Clean Segmented Workspace Switcher */}
          <div className="flex flex-wrap bg-black/25 p-1 rounded-xl border border-white/10 shrink-0 gap-1">
            <button
              type="button"
              onClick={() => setSection('tickets')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                section === 'tickets'
                  ? 'bg-amber-300 text-teal-950 shadow-xs'
                  : 'text-teal-50/90 hover:bg-white/10'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>টিকিট ({tickets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSection('direct_messages');
                loadDirectThreads(false);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                section === 'direct_messages'
                  ? 'bg-emerald-400 text-teal-950 shadow-xs'
                  : 'text-teal-50/90 hover:bg-white/10'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>সরাসরি মেসেজ ({dmThreads.length})</span>
              {dmTotalUnread > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums">
                  {dmTotalUnread}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSection('question_reports')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                section === 'question_reports'
                  ? 'bg-white text-teal-950 shadow-xs'
                  : 'text-teal-50/90 hover:bg-white/10'
              }`}
            >
              <FileWarning className="w-3.5 h-3.5" />
              <span>প্রশ্ন রিপোর্ট কিউ</span>
            </button>
          </div>
        </div>

        {/* 4-Card Executive KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-teal-100/75">মোট টিকিট</p>
              <p className="text-xl font-black text-white tabular-nums leading-tight mt-0.5">{tickets.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-white/10 text-teal-100 flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-amber-100/80">চলমান / ওপেন</p>
              <p className="text-xl font-black text-amber-300 tabular-nums leading-tight mt-0.5">{openTicketsCount}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-emerald-100/80">সমাধানকৃত</p>
              <p className="text-xl font-black text-emerald-300 tabular-nums leading-tight mt-0.5">{resolvedTicketsCount}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-rose-100/80">অপঠিত মেসেজ</p>
              <p className="text-xl font-black text-rose-300 tabular-nums leading-tight mt-0.5">{dmTotalUnread}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-rose-400/20 text-rose-300 flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {feedback.ok && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 shrink-0" />{feedback.ok}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {feedback.err && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs font-semibold text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />{feedback.err}</span>
          <button onClick={() => setFeedback({})} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {section === 'question_reports' ? (
        <AdminReportsTab user={user} onOpenQuestionInStudio={onOpenQuestionInStudio} />
      ) : section === 'direct_messages' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Student Threads List */}
          <div className="lg:col-span-2 bg-white dark:bg-[#0D1C20] border border-teal-900/10 dark:border-teal-400/10 rounded-2xl overflow-hidden flex flex-col">
            <div className="p-3.5 border-b border-slate-100 dark:border-teal-900/40 space-y-2.5 bg-[#F8FBFA] dark:bg-[#0A1619]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0B2A2D] dark:text-teal-100">
                  শিক্ষার্থীদের ইনবক্স ({filteredDmThreads.length})
                </span>
                <button
                  type="button"
                  onClick={() => loadDirectThreads(false)}
                  className="p-1.5 rounded-lg bg-white dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 text-teal-700 dark:text-teal-200 hover:bg-teal-50 cursor-pointer"
                  title="রিফ্রেশ"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dmLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-teal-600/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={dmQuery}
                  onChange={(e) => setDmQuery(e.target.value)}
                  placeholder="নাম, রোল বা বার্তা খুঁজুন..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-teal-900/30 max-h-[520px] overflow-y-auto">
              {filteredDmThreads.length === 0 ? (
                <div className="px-6 py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/50 text-teal-700 dark:text-emerald-300 flex items-center justify-center mb-3">
                    <Send className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">কোনো সরাসরি মেসেজ নেই</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[230px]">
                    শিক্ষার্থীরা সরাসরি বার্তা পাঠালে তাৎক্ষণিকভাবে এখানে যুক্ত হবে।
                  </p>
                </div>
              ) : (
                filteredDmThreads.map((th) => {
                  const isActive = selectedThread?.userId === th.userId;
                  return (
                    <button
                      key={th.userId}
                      type="button"
                      onClick={() => handleSelectDirectThread(th)}
                      className={`w-full p-3.5 text-left transition-all cursor-pointer flex items-start gap-3 ${
                        isActive
                          ? 'bg-teal-50/90 dark:bg-teal-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                        {(th.userName || 'S').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {th.userName}
                          </span>
                          {(th.unreadByAdmin || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums shrink-0">
                              {th.unreadByAdmin} নতুন
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">
                          {th.lastMessageText || 'কোনো বার্তা নেই'}
                        </p>
                        <div className="text-[10.5px] text-slate-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
                          {th.userRollNumber && <span>{th.userRollNumber}</span>}
                          {th.userRollNumber && th.lastMessageAt && <span>·</span>}
                          {th.lastMessageAt && <span>{new Date(th.lastMessageAt).toLocaleString('bn-BD')}</span>}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Conversation Detail & Admin Reply */}
          <div className="lg:col-span-3 bg-white dark:bg-[#0D1C20] border border-teal-900/10 dark:border-teal-400/10 rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[460px]">
            {!selectedThread ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950/60 dark:to-emerald-950/50 border border-teal-200/70 dark:border-teal-800/50 flex items-center justify-center mb-3.5 shadow-xs">
                  <MessageSquare className="w-7 h-7 text-teal-700 dark:text-emerald-300" />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">কথোপকথন নির্বাচন করুন</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                  বিস্তারিত বার্তা পড়তে এবং সরাসরি উত্তর পাঠাতে বাম পাশের তালিকা থেকে একজন শিক্ষার্থী নির্বাচন করুন।
                </p>
              </div>
            ) : (
              <div className="flex flex-col flex-1 min-h-0 space-y-3">
                <div className="pb-3 border-b border-slate-100 dark:border-teal-900/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white text-sm font-black flex items-center justify-center shrink-0">
                      {(selectedThread.userName || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {selectedThread.userName}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {[selectedThread.userRollNumber, selectedThread.userEmail || selectedThread.userPhone].filter(Boolean).join(' · ') || selectedThread.userId}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-teal-700 dark:text-emerald-300 shrink-0 tabular-nums">
                    {(selectedThread.messages || []).length} টি বার্তা
                  </span>
                </div>

                <div className="flex-1 max-h-[340px] overflow-y-auto space-y-2.5 pr-1">
                  {(selectedThread.messages || []).map((m) => {
                    const isAdminReply = m.senderRole === 'admin';
                    return (
                      <div key={m.id} className={`flex flex-col ${isAdminReply ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                            isAdminReply
                              ? 'bg-gradient-to-r from-teal-700 to-emerald-700 text-white rounded-tr-sm'
                              : 'bg-[#F1F6F5] dark:bg-[#13282D] text-slate-800 dark:text-slate-100 rounded-tl-sm border border-teal-900/5 dark:border-teal-400/10'
                          }`}
                        >
                          <div className={`text-[10px] font-bold mb-0.5 ${isAdminReply ? 'text-emerald-100' : 'text-teal-700 dark:text-emerald-300'}`}>
                            {isAdminReply ? m.senderName || 'অ্যাডমিন' : selectedThread.userName}
                          </div>
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5 px-1 tabular-nums">
                          {m.createdAt ? new Date(m.createdAt).toLocaleString('bn-BD') : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Reply Templates */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-teal-900/40">
                  {QUICK_REPLIES.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setDmReplyText(tpl)}
                      className="px-2.5 py-1 rounded-lg bg-[#F2F7F6] dark:bg-[#112428] hover:bg-teal-100 dark:hover:bg-teal-900/50 text-[10.5px] font-semibold text-teal-900 dark:text-teal-200 border border-teal-900/10 dark:border-teal-400/15 transition-colors cursor-pointer"
                    >
                      {tpl.slice(0, 26)}...
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendDmReply} className="flex gap-2">
                  <input
                    type="text"
                    value={dmReplyText}
                    onChange={(e) => setDmReplyText(e.target.value)}
                    placeholder="শিক্ষার্থীকে সরাসরি উত্তর লিখুন..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4F8F7] dark:bg-[#112428] border border-teal-900/12 dark:border-teal-400/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={dmSending || !dmReplyText.trim()}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-600 hover:to-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>উত্তর পাঠান</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Category & Status Filters */}
          <div className="bg-white dark:bg-[#0D1C20] border border-teal-900/10 dark:border-teal-400/10 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(Object.keys(CATEGORY_LABELS) as Array<SupportTicketCategory | 'all'>).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                    catFilter === cat
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-[#F2F7F6] dark:bg-[#112428] text-slate-700 dark:text-teal-100/80 hover:bg-teal-50 dark:hover:bg-teal-900/40'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#F2F7F6] dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 text-xs font-semibold text-slate-800 dark:text-teal-100"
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
                className="p-2 rounded-xl bg-[#F2F7F6] dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 text-teal-700 dark:text-teal-200 hover:bg-teal-50 cursor-pointer"
                title="রিফ্রেশ"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Ticket List */}
            <div className="lg:col-span-2 bg-white dark:bg-[#0D1C20] border border-teal-900/10 dark:border-teal-400/10 rounded-2xl overflow-hidden flex flex-col">
              <div className="p-3.5 border-b border-slate-100 dark:border-teal-900/40 bg-[#F8FBFA] dark:bg-[#0A1619]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-teal-600/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ticketQuery}
                    onChange={(e) => setTicketQuery(e.target.value)}
                    placeholder="টিকিটের বিষয়, নাম বা রোল খুঁজুন..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-teal-900/30 max-h-[520px] overflow-y-auto">
                {filteredTickets.length === 0 ? (
                  <div className="px-6 py-16 flex flex-col items-center justify-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/50 text-teal-700 dark:text-emerald-300 flex items-center justify-center mb-3">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">কোনো সাপোর্ট টিকিট নেই</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[230px]">
                      এই ফিল্টারে কোনো পেন্ডিং অভিযোগ, বাগ রিপোর্ট বা মতামত পাওয়া যায়নি।
                    </p>
                  </div>
                ) : (
                  filteredTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                        selectedTicket?.id === t.id
                          ? 'bg-teal-50/90 dark:bg-teal-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-bold text-teal-700 dark:text-emerald-300">
                          {CATEGORY_LABELS[t.category] || t.category}
                        </span>
                        <span
                          className={`font-bold ${
                            t.status === 'resolved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : t.priority === 'urgent' || t.priority === 'high'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 mt-1">
                        {t.subjectBn}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {[t.userName, t.userRollNumber].filter(Boolean).join(' · ')}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Ticket Thread Detail */}
            <div className="lg:col-span-3 bg-white dark:bg-[#0D1C20] border border-teal-900/10 dark:border-teal-400/10 rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[440px]">
              {!selectedTicket ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-amber-50/70 dark:from-teal-950/60 dark:to-amber-950/30 border border-teal-200/70 dark:border-teal-800/50 flex items-center justify-center mb-3.5 shadow-xs">
                    <Inbox className="w-7 h-7 text-teal-700 dark:text-emerald-300" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">বিস্তারিত দেখতে একটি টিকিট বেছে নিন</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                    বাম পাশের তালিকা থেকে যেকোনো টিকিটে ক্লিক করলে সম্পূর্ণ বার্তা, স্ট্যাটাস নিয়ন্ত্রণ ও উত্তর দেওয়ার ফর্ম এখানে খুলবে।
                  </p>
                </div>
              ) : (
                <div className="space-y-4 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-teal-900/40">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{selectedTicket.subjectBn}</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {selectedTicket.userName} · {selectedTicket.userEmail || '—'} ·{' '}
                        {new Date(selectedTicket.createdAt).toLocaleString('bn-BD')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={selectedTicket.priority}
                        onChange={(e) => handlePriorityChange(selectedTicket.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-[#F2F7F6] dark:bg-[#112428] border border-teal-900/10 dark:border-teal-400/15 font-semibold"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                      <select
                        value={selectedTicket.status}
                        onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-emerald-300 font-bold"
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
                      className="self-start px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>প্রশ্ন স্টুডিওতে দেখুন ({selectedTicket.relatedContentId})</span>
                    </button>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#F4F8F7] dark:bg-[#112428] border border-teal-900/8 dark:border-teal-400/10 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {selectedTicket.messageBn}
                  </div>

                  {/* Replies */}
                  <div className="flex-1 space-y-2 max-h-56 overflow-y-auto">
                    {selectedTicket.replies.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-teal-50/75 dark:bg-teal-950/35 border border-teal-200/60 dark:border-teal-800/40 text-xs"
                      >
                        <div className="flex items-center justify-between text-[10.5px] text-teal-800 dark:text-emerald-300 font-bold mb-1">
                          <span>{r.senderName} ({r.senderRole})</span>
                          <span className="tabular-nums">{new Date(r.createdAt).toLocaleString('bn-BD')}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200">{r.messageBn}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Reply Templates */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-teal-900/40">
                    {QUICK_REPLIES.map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setReplyText(tpl)}
                        className="px-2.5 py-1 rounded-lg bg-[#F2F7F6] dark:bg-[#112428] hover:bg-teal-100 dark:hover:bg-teal-900/50 text-[10.5px] font-semibold text-teal-900 dark:text-teal-200 border border-teal-900/10 dark:border-teal-400/15 transition-colors cursor-pointer"
                      >
                        {tpl.slice(0, 26)}...
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleReply} className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="শিক্ষার্থীকে উত্তর লিখুন..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4F8F7] dark:bg-[#112428] border border-teal-900/12 dark:border-teal-400/15 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-600 hover:to-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs shrink-0"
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
