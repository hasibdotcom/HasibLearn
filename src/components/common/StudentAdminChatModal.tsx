import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Send, ShieldCheck, MessageCircle, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { AdaptiveModalPortal } from './AdaptiveModalPortal';
import { adminService, DirectMessageItem } from '../../services/adminService';
import { authService } from '../../services/authService';
import { liveUpdateService } from '../../services/liveUpdateService';

interface StudentAdminChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminName?: string;
}

export const StudentAdminChatModal: React.FC<StudentAdminChatModalProps> = ({
  isOpen,
  onClose,
  adminName = 'অ্যাডমিন সাপোর্ট',
}) => {
  const currentUser = authService.getCurrentUserSync();
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async (quiet = false) => {
    if (!authService.getCurrentUserSync()) return;
    if (!quiet) setLoading(true);
    try {
      const res = await adminService.fetchMyDirectThread(true);
      setMessages(res.messages || []);
      setError('');
    } catch (err: any) {
      if (!quiet) setError(err?.message || 'মেসেজ লোড করা যায়নি।');
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadMessages(false);

    const unsub = liveUpdateService.subscribeToContentUpdates((evt) => {
      if (evt.type === 'content_updated' && evt.payload?.entity === 'direct_messages') {
        loadMessages(true);
      }
    });
    const timer = setInterval(() => loadMessages(true), 8000);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [isOpen, loadMessages]);

  useEffect(() => {
    if (isOpen && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await adminService.sendDirectMessageToAdmin(clean);
      setMessages(res.thread?.messages || []);
      setDraft('');
    } catch (err: any) {
      setError(err?.message || 'মেসেজ পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={120}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/65 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#0D1520] border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] sm:h-[600px]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#0D9488] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5 text-emerald-100" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold truncate flex items-center gap-1.5">
                <span>অ্যাডমিনের সাথে সরাসরি কথা বলুন</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
              </h3>
              <p className="text-[11px] text-emerald-100/90 truncate">
                {adminName} · আপনার বার্তা সরাসরি অ্যাডমিন ইনবক্সে পৌঁছাবে
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => loadMessages(false)}
              title="রিফ্রেশ করুন"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!currentUser ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
              মেসেজ পাঠাতে লগইন প্রয়োজন
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
              অ্যাডমিনকে সরাসরি মেসেজ পাঠাতে এবং উত্তর দেখতে অনুগ্রহ করে আপনার অ্যাকাউন্টে লগইন করুন।
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              ঠিক আছে
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div className="mx-4 mt-3 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2 shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3 bg-slate-50/70 dark:bg-[#090F1A]">
              {loading && messages.length === 0 ? (
                <div className="h-full flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>কথোপকথন লোড হচ্ছে...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    এখনো কোনো মেসেজ নেই
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs">
                    আপনার প্রশ্ন, পরামর্শ বা কোনো সমস্যা নিচে লিখে সরাসরি অ্যাডমিনকে পাঠান।
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isAdminMsg = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdminMsg ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          isAdminMsg
                            ? 'bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-md'
                            : 'bg-emerald-600 text-white rounded-tr-md'
                        }`}
                      >
                        <div
                          className={`flex items-center gap-1.5 text-[10px] font-bold mb-1 ${
                            isAdminMsg ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-100'
                          }`}
                        >
                          {isAdminMsg && <ShieldCheck className="w-3 h-3 shrink-0" />}
                          <span>{isAdminMsg ? m.senderName || 'অ্যাডমিন' : 'আপনি'}</span>
                        </div>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      </div>
                      <span className="text-[9.5px] text-slate-400 mt-1 px-1 tabular-nums">
                        {m.createdAt
                          ? new Date(m.createdAt).toLocaleString('bn-BD', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: 'numeric',
                              month: 'short',
                            })
                          : ''}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="p-3 bg-white dark:bg-[#0D1520] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="অ্যাডমিনকে আপনার মেসেজ লিখুন..."
                maxLength={2000}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>পাঠান</span>
              </button>
            </form>
          </>
        )}
      </div>
    </AdaptiveModalPortal>
  );
};
