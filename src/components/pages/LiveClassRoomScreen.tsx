import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  MessageCircle,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { LiveClassItem, ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { liveUpdateService } from '../../services/liveUpdateService';
import { safeApiFetch } from '../../services/apiConfig';
import { getDefaultAvatarForUser, sanitizeAvatarSrc } from '../../constants/defaultAvatars';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface LiveClassRoomScreenProps {
  liveClass: LiveClassItem;
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

interface QaChatMessage {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  role: 'student' | 'teacher' | 'admin';
  text: string;
  replyToId?: string;
  replyToUser?: string;
  replyToText?: string;
  reactions?: Record<string, string[]>;
  createdAt: string;
}

const QUICK_REACTIONS = ['👍', '❤️', '✅', '🤔', '😂'];
const QUICK_EMOJIS = ['😊', '👍', '❤️', '🙏', '✅', '❓', '📚', '💡', '🔥', '👏'];

function formatMsgTimeBn(iso?: string): string {
  if (!iso) return 'এখনই';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'এখনই';
    return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'এখনই';
  }
}

export const LiveClassRoomScreen: React.FC<LiveClassRoomScreenProps> = ({
  liveClass,
  user,
  onNavigate,
  onBack,
}) => {
  const isAdmin = authService.isVerifiedAdmin(user);
  const currentUid = user?.uid || user?.id || '';
  const currentAvatar =
    sanitizeAvatarSrc(user?.photoURL || user?.avatarUrl) ||
    getDefaultAvatarForUser(user?.gender, currentUid || user?.name || 'student');

  const [messages, setMessages] = useState<QaChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [replyTo, setReplyTo] = useState<QaChatMessage | null>(null);
  const [activeReactMsgId, setActiveReactMsgId] = useState<string | null>(null);
  const [showEmojiRow, setShowEmojiRow] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const scrollToBottom = useCallback((smooth = true) => {
    requestAnimationFrame(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'end' });
    });
  }, []);

  const fetchMessages = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await safeApiFetch('/api/study-room/live-qa/messages', { timeoutMs: 5000 });
      if (res && res.ok && Array.isArray(res.data?.messages)) {
        setMessages(res.data.messages);
        if (!quiet) scrollToBottom(false);
      }
    } catch {
      // keep existing messages
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    fetchMessages(false);
    const unsub = liveUpdateService.subscribeToContentUpdates((evt) => {
      if (evt.type === 'content_updated' && evt.payload?.entity === 'live_qa_messages') {
        const { action, message, id } = evt.payload;
        if (action === 'message_added' && message) {
          setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
          scrollToBottom(true);
        } else if (action === 'message_updated' && message) {
          setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
        } else if (action === 'message_deleted' && id) {
          setMessages((prev) => prev.filter((m) => m.id !== id));
        } else {
          fetchMessages(true);
        }
      }
    });
    return () => unsub();
  }, [fetchMessages, scrollToBottom]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || sending) return;
    if (!user) {
      showToast('মেসেজ পাঠাতে আগে লগইন করুন।');
      return;
    }

    setSending(true);
    try {
      const res = await safeApiFetch('/api/study-room/live-qa/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          userName: user.name || 'শিক্ষার্থী',
          userAvatar: currentAvatar,
          ...(replyTo
            ? {
                replyToId: replyTo.id,
                replyToUser: replyTo.userName,
                replyToText: replyTo.text.slice(0, 140),
              }
            : {}),
        }),
      });
      if (res && res.ok && res.data?.message) {
        const saved: QaChatMessage = res.data.message;
        setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
        setChatInput('');
        setReplyTo(null);
        setShowEmojiRow(false);
        scrollToBottom(true);
      } else {
        showToast(res?.data?.error || 'মেসেজ পাঠানো যায়নি।');
      }
    } catch {
      showToast('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন।');
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (msgId: string, emoji: string) => {
    setActiveReactMsgId(null);
    if (!user) {
      showToast('রিঅ্যাকশন দিতে আগে লগইন করুন।');
      return;
    }
    try {
      const res = await safeApiFetch(`/api/study-room/live-qa/messages/${msgId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji }),
      });
      if (res && res.ok && res.data?.message) {
        setMessages((prev) => prev.map((m) => (m.id === msgId ? res.data.message : m)));
      }
    } catch {}
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!isAdmin) return;
    try {
      const res = await safeApiFetch(`/api/admin/study-room/live-qa/messages/${msgId}`, {
        method: 'DELETE',
      });
      if (res && res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        showToast('বার্তা মুছে ফেলা হয়েছে।');
      }
    } catch {
      showToast('বার্তা মুছতে সমস্যা হয়েছে।');
    }
  };

  const handleBackClick = () => {
    if (onBack) onBack();
    else onNavigate('home');
  };

  return (
    <div className="h-[calc(100dvh-64px)] sm:h-[calc(100dvh-0px)] bg-[#F2FAF7] dark:bg-[#071311] text-[#0F2A24] dark:text-[#ECFDF5] flex flex-col max-w-2xl mx-auto w-full border-x border-[#CBE6DD]/60 dark:border-[#1E3D38]/60">
      {/* Messenger-style Top Chat Header */}
      <header className="bg-gradient-to-r from-[#0F172A] via-[#0F4C4C] to-[#0F766E] text-white px-3 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.6rem)] pb-2.5 shadow-md flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleBackClick}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="পেছনে যান"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-sm border-2 border-white/30">
              <MessageCircle className="w-4.5 h-4.5 text-slate-950" />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0F4C4C]" />
          </div>

          <div className="min-w-0">
            <h1 className="text-[13.5px] font-extrabold leading-tight truncate">
              লাইভ প্রশ্নোত্তর
            </h1>
            <p className="text-[10.5px] text-teal-100/90 flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block" />
              <span>সক্রিয় • {liveClass.subjectNameBn || 'সবার জন্য উন্মুক্ত গ্রুপ চ্যাট'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchMessages(false)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
            title="রিফ্রেশ"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <AdminQuickEditToggle tone="dark" compact />
        </div>
      </header>

      {toastMsg && (
        <div className="mx-auto mt-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-bold shadow-lg shrink-0">
          {toastMsg}
        </div>
      )}

      {/* Messages Feed */}
      <div
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5"
        onClick={() => activeReactMsgId && setActiveReactMsgId(null)}
      >
        {/* Welcome / Empty Info Strip */}
        <div className="flex justify-center">
          <div className="max-w-[90%] rounded-2xl bg-white/85 dark:bg-[#0E221E] border border-[#CBE6DD] dark:border-[#1E3D38] px-3.5 py-2 text-center shadow-2xs">
            <p className="text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              Hasib Learn লাইভ প্রশ্নোত্তর রুম
            </p>
            <p className="text-[10.5px] text-[#4B6B63] dark:text-[#8FB8AE] mt-0.5 leading-snug">
              যেকোনো প্রশ্ন, কনফিউশন বা পড়াশোনার বিষয়ে এখানে সরাসরি মেসেজ করুন।
            </p>
          </div>
        </div>

        {loading && messages.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#4B6B63] dark:text-[#8FB8AE]">
            বার্তা লোড হচ্ছে...
          </div>
        ) : messages.length === 0 ? (
          <div className="py-14 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-teal-600/15 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center">
              <MessageCircle className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-[#0F2A24] dark:text-[#ECFDF5]">
              এখনো কোনো মেসেজ নেই
            </p>
            <p className="text-[11px] text-[#4B6B63] dark:text-[#8FB8AE]">
              প্রথম মেসেজটি পাঠিয়ে আলোচনা শুরু করুন!
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = Boolean(currentUid && m.userId === currentUid);
            const avatar =
              sanitizeAvatarSrc(m.userAvatar) ||
              getDefaultAvatarForUser(undefined, m.userId || m.userName);
            const reactionEntries = Object.entries(m.reactions || {}).filter(
              ([, users]) => Array.isArray(users) && users.length > 0
            );
            return (
              <div
                key={m.id}
                className={`flex items-end gap-2 group ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                {!isMine && (
                  <img
                    src={avatar}
                    alt={m.userName}
                    className="w-7 h-7 rounded-full object-cover border border-[#CBE6DD] dark:border-[#1E3D38] shrink-0 mb-0.5 bg-slate-200"
                  />
                )}

                <div className={`max-w-[78%] flex flex-col ${isMine ? 'items-end' : 'items-start'} relative`}>
                  {/* Sender name & badge for others */}
                  {!isMine && (
                    <div className="flex items-center gap-1 px-1 mb-0.5">
                      <span className="text-[10px] font-bold text-[#4B6B63] dark:text-[#8FB8AE]">
                        {m.userName}
                      </span>
                      {m.role === 'admin' && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-slate-900 text-amber-300 text-[8.5px] font-extrabold">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          অ্যাডমিন
                        </span>
                      )}
                      {m.role === 'teacher' && (
                        <span className="px-1.5 py-[1px] rounded bg-teal-600 text-white text-[8.5px] font-extrabold">
                          মেন্টর
                        </span>
                      )}
                    </div>
                  )}

                  {/* Quick reaction picker popover */}
                  {activeReactMsgId === m.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-9 ${isMine ? 'right-0' : 'left-0'} z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-[#112420] border border-[#CBE6DD] dark:border-[#244741] shadow-lg`}
                    >
                      {QUICK_REACTIONS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => handleReact(m.id, em)}
                          className="text-sm hover:scale-125 transition-transform px-0.5 cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={`rounded-2xl px-3 py-2 text-[13px] leading-[1.45] break-words shadow-2xs ${
                      isMine
                        ? 'bg-gradient-to-br from-[#0F766E] to-[#059669] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#112420] border border-[#CBE6DD] dark:border-[#1E3D38] text-[#0F2A24] dark:text-[#ECFDF5] rounded-bl-sm'
                    }`}
                  >
                    {m.replyToText && (
                      <div
                        className={`mb-1.5 px-2 py-1 rounded-lg border-l-2 text-[10.5px] leading-snug ${
                          isMine
                            ? 'bg-black/15 border-teal-200 text-teal-50'
                            : 'bg-[#F2FAF7] dark:bg-[#081412] border-[#0F766E] text-[#4B6B63] dark:text-[#8FB8AE]'
                        }`}
                      >
                        <div className="font-bold opacity-90">{m.replyToUser || 'বার্তা'}</div>
                        <div className="line-clamp-1">{m.replyToText}</div>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>

                  {/* Reactions row */}
                  {reactionEntries.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-0.5 px-1">
                      {reactionEntries.map(([em, users]) => {
                        const mine = currentUid && users.includes(currentUid);
                        return (
                          <button
                            key={em}
                            type="button"
                            onClick={() => handleReact(m.id, em)}
                            className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-full text-[10px] border cursor-pointer ${
                              mine
                                ? 'bg-teal-100 dark:bg-teal-900/60 border-teal-500 text-teal-900 dark:text-teal-100'
                                : 'bg-white dark:bg-[#112420] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#ECFDF5]'
                            }`}
                          >
                            <span>{em}</span>
                            <span className="font-bold tabular-nums">{users.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Timestamp + inline Messenger actions */}
                  <div className={`flex items-center gap-2 mt-0.5 px-1 text-[9.5px] text-[#4B6B63] dark:text-[#8FB8AE]`}>
                    <span className="tabular-nums">{formatMsgTimeBn(m.createdAt)}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactMsgId((cur) => (cur === m.id ? null : m.id));
                      }}
                      className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                      title="রিঅ্যাকশন"
                    >
                      <Smile className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(m);
                        inputRef.current?.focus();
                      }}
                      className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer flex items-center gap-0.5"
                      title="উত্তর দিন"
                    >
                      <Reply className="w-3 h-3" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(m.id)}
                        className="hover:text-rose-600 cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Messenger Composer Area */}
      <div className="bg-white dark:bg-[#0D1F1D] border-t border-[#CBE6DD] dark:border-[#1E3D38] px-3 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] shrink-0 space-y-1.5">
        {replyTo && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#F2FAF7] dark:bg-[#132B28] border-l-2 border-[#0F766E]">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                {replyTo.userName}-কে উত্তর দিচ্ছেন
              </div>
              <div className="text-[11px] text-[#4B6B63] dark:text-[#8FB8AE] truncate">
                {replyTo.text}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {showEmojiRow && (
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  setChatInput((prev) => `${prev}${em}`);
                  inputRef.current?.focus();
                }}
                className="w-8 h-8 rounded-full bg-[#F2FAF7] dark:bg-[#132B28] hover:bg-teal-100 dark:hover:bg-teal-900/60 flex items-center justify-center text-base shrink-0 cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmojiRow((v) => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              showEmojiRow
                ? 'bg-teal-100 dark:bg-teal-900/60 text-[#0F766E] dark:text-[#2DD4BF]'
                : 'bg-[#F2FAF7] dark:bg-[#132B28] text-[#4B6B63] dark:text-[#8FB8AE]'
            }`}
            title="ইমোজি"
          >
            <Smile className="w-4.5 h-4.5" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={user ? 'মেসেজ লিখুন...' : 'মেসেজ পাঠাতে লগইন করুন...'}
            className="flex-1 h-10 rounded-full bg-[#F2FAF7] dark:bg-[#132B28] border border-[#CBE6DD] dark:border-[#244741] px-4 text-[13px] text-[#0F2A24] dark:text-[#ECFDF5] placeholder:text-[#4B6B63]/70 dark:placeholder:text-[#8FB8AE]/60 focus:outline-none focus:border-[#0F766E]"
          />

          <button
            type="submit"
            disabled={sending || !chatInput.trim()}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0F766E] to-[#059669] hover:brightness-110 disabled:opacity-45 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer transition-all active:scale-95"
            aria-label="পাঠান"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
