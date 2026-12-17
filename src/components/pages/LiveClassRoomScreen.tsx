import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Hand,
  Heart,
  HelpCircle,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  Play,
  Send,
  Share2,
  Sparkles,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LiveClassItem, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { storageService } from '../../services/storageService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface LiveClassRoomScreenProps {
  liveClass: LiveClassItem;
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const LiveClassRoomScreen: React.FC<LiveClassRoomScreenProps> = ({
  liveClass,
  user,
  onNavigate,
  onBack,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `live_class_${liveClass.id}`,
      pageTitleBn: liveClass?.titleBn || 'লাইভ ক্লাসরুম',
      pageType: 'live_class',
    },
    {
      pageTitleBn: liveClass?.titleBn || 'লাইভ ক্লাসরুম',
      pageType: 'live_class',
    }
  );
  const [currentLive, setCurrentLive] = useState<LiveClassItem>(liveClass);
  const [isReminderSet, setIsReminderSet] = useState(liveClass.isReminderSet || false);
  const [handRaised, setHandRaised] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'notes' | 'materials'>('chat');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setCurrentLive(liveClass);
    setIsReminderSet(Boolean(liveClass.isReminderSet));
  }, [liveClass]);

  useEffect(() => {
    const unsub = courseService.subscribe(() => {
      const fresh = courseService.getLiveClasses().find((l) => l.id === liveClass.id);
      if (fresh) {
        setCurrentLive(fresh);
        setIsReminderSet(Boolean(fresh.isReminderSet));
      }
    });
    return () => unsub();
  }, [liveClass.id]);

  // Live countdown state for scheduled classes
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 1,
    minutes: 45,
    seconds: 30,
  });

  // Live chat messages (starts empty until participants post)
  const [messages, setMessages] = useState<
    { id: string; user: string; text: string; time: string; isInstructor?: boolean }[]
  >([]);
  const [chatInput, setChatInput] = useState('');

  // Countdown timer calculation
  useEffect(() => {
    const timer = setInterval(() => {
      const targetTime = new Date(currentLive.scheduledAt).getTime();
      const now = Date.now();
      const diff = Math.max(0, targetTime - now);

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentLive.scheduledAt]);

  const handleToggleReminder = () => {
    const nextState = courseService.toggleLiveReminder(currentLive.id);
    setIsReminderSet(nextState);
    showToast(nextState ? '🔔 লাইভ ক্লাসের রিমাইন্ডার সেট করা হয়েছে!' : 'রিমাইন্ডার বন্ধ করা হয়েছে');
  };

  const handleRaiseHand = () => {
    setHandRaised(!handRaised);
    showToast(
      !handRaised
        ? '✋ আপনার হাত তোলা হয়েছে। শিক্ষক অনুমতি দিলে কথা বলতে পারবেন।'
        : 'হাত নামানো হয়েছে'
    );
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `live_msg_${Date.now()}`,
        user: user?.name || 'শিক্ষার্থী',
        text: chatInput.trim(),
        time: 'এখনই',
      },
    ]);
    setChatInput('');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20 flex flex-col">
      {/* Top Header */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.75rem)] pb-3 sticky top-0 z-30 flex items-center justify-between">
        <button
          onClick={() => {
            if (onBack) onBack();
            else onNavigate('courses');
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>পেছনে যান</span>
        </button>

        <div className="flex items-center gap-2">
          {currentLive.status === 'live' ? (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-600/20 border border-rose-500/40 text-rose-300 rounded-full text-xs font-black">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>LIVE NOW • {currentLive.attendeeCount || 340} জন যুক্ত</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-600/20 border border-blue-500/40 text-blue-300 rounded-full text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>{currentLive.dateBn} • {currentLive.startTimeBn}</span>
            </div>
          )}
          <AdminQuickEditToggle tone="dark" compact />
        </div>
      </div>

      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-xl">
          {toastMessage}
        </div>
      )}

      {/* Main Grid: Video Stream + Live Workspace */}
      <div className="flex-1 max-w-6xl mx-auto w-full p-0 sm:p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Video Stream Stage */}
        <div className="lg:col-span-2 space-y-4">
          <EditableElement elementKey="live_stream_stage" titleBn="লাইভ স্ট্রিম প্লেয়ার ও স্টেজ">
          <div className="bg-black sm:rounded-3xl overflow-hidden border-b sm:border border-slate-800 shadow-2xl relative">
            {currentLive.status === 'live' ? (
              /* Active Live Stream Player */
              <div className="relative aspect-video w-full bg-black flex items-center justify-center">
                {currentLive.liveStreamUrl ? (
                  <video
                    src={currentLive.liveStreamUrl}
                    autoPlay
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-400">
                    <Video className="w-10 h-10 text-slate-500" />
                    <p className="text-xs font-bold text-slate-300">লাইভ স্ট্রিম লিংক এখনো যুক্ত করা হয়নি</p>
                  </div>
                )}
                {/* Floating Live Badge */}
                <div className="absolute top-3 left-3 bg-rose-600 text-white text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-white rounded-full animate-ping" />
                  <span>লাইভ সম্প্রচার</span>
                </div>
              </div>
            ) : currentLive.status === 'scheduled' ? (
              /* Scheduled Countdown Screen */
              <div className="aspect-video w-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="p-3 bg-blue-500/20 text-blue-300 rounded-2xl border border-blue-400/30">
                  <Clock className="w-8 h-8 animate-pulse" />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-300 bg-blue-500/20 px-3 py-0.5 rounded-full">
                    আসন্ন লাইভ ক্লাস
                  </span>
                  <h2 className="text-base sm:text-lg font-black text-white max-w-md">
                    {currentLive.titleBn}
                  </h2>
                  <p className="text-xs text-slate-300">
                    শিক্ষক: {currentLive.teacherNameBn}
                  </p>
                </div>

                {/* Countdown Digit Blocks */}
                <div className="flex items-center gap-3">
                  <div className="bg-slate-950/80 border border-slate-700/80 px-3.5 py-2 rounded-2xl text-center">
                    <div className="text-lg font-mono font-black text-amber-300">{timeLeft.hours}</div>
                    <div className="text-[10px] text-slate-400">ঘণ্টা</div>
                  </div>
                  <div className="text-slate-500 font-bold">:</div>
                  <div className="bg-slate-950/80 border border-slate-700/80 px-3.5 py-2 rounded-2xl text-center">
                    <div className="text-lg font-mono font-black text-amber-300">{timeLeft.minutes}</div>
                    <div className="text-[10px] text-slate-400">মিনিট</div>
                  </div>
                  <div className="text-slate-500 font-bold">:</div>
                  <div className="bg-slate-950/80 border border-slate-700/80 px-3.5 py-2 rounded-2xl text-center">
                    <div className="text-lg font-mono font-black text-amber-300">{timeLeft.seconds}</div>
                    <div className="text-[10px] text-slate-400">সেকেন্ড</div>
                  </div>
                </div>

                {/* Reminder Action Button */}
                <button
                  onClick={handleToggleReminder}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black transition-all shadow-md active:scale-95 ${
                    isReminderSet
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {isReminderSet ? (
                    <>
                      <BellRing className="w-4 h-4" />
                      <span>রিমাইন্ডার সেট রয়েছে ✓</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4" />
                      <span>ক্লাস শুরুর নোটিফিকেশন নিন</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              /* Completed Live Class */
              <div className="aspect-video w-full bg-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="p-3 bg-emerald-500/20 text-emerald-300 rounded-2xl">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-base font-black text-white">লাইভ ক্লাসটি সমাপ্ত হয়েছে</h3>
                <p className="text-xs text-slate-400 max-w-sm">
                  রেকর্ডেড ভিডিও লেকচারটি যেকোনো সময় দেখতে পারেন।
                </p>
                {currentLive.recordingUrl && (
                  <button
                    onClick={() => setToastMessage('রেকর্ডেড ক্লাস প্লে হচ্ছে')}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>রেকর্ডেড ক্লাস দেখুন</span>
                  </button>
                )}
              </div>
            )}
          </div>
          </EditableElement>

          {/* Instructor & Class Meta */}
          <EditableElement elementKey="live_instructor_meta" titleBn="শিক্ষক ও ক্লাসের তথ্য">
          <div className="p-4 sm:p-5 bg-slate-900 rounded-3xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={currentLive.teacherAvatarUrl || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=250&q=80'}
                  alt={currentLive.teacherNameBn}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-700"
                />
                <div>
                  <h3 className="text-sm font-black text-white">{currentLive.teacherNameBn}</h3>
                  <p className="text-[11px] text-blue-300">{currentLive.subjectNameBn || 'বিষয়'}</p>
                </div>
              </div>

              {/* Hand Raise Interaction Button */}
              {currentLive.status === 'live' && (
                <button
                  onClick={handleRaiseHand}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-black transition-all ${
                    handRaised
                      ? 'bg-amber-500 text-slate-950 shadow-lg animate-bounce'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  <span>{handRaised ? 'হাত তোলা রয়েছে' : 'হাত তুলুন (প্রশ্ন)'}</span>
                </button>
              )}
            </div>

            <h1 className="text-base sm:text-lg font-black text-white leading-tight">
              {currentLive.titleBn}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              {currentLive.descriptionBn}
            </p>

            {/* Pinned Note Banner */}
            {currentLive.pinnedNoteBn && (
              <div className="p-3 bg-blue-950/70 border border-blue-800/60 rounded-2xl text-xs text-blue-200 leading-relaxed">
                {currentLive.pinnedNoteBn}
              </div>
            )}
          </div>
          </EditableElement>
        </div>

        {/* Right 1 Col: Live Chat & Realtime Interactions */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 flex flex-col h-[520px] lg:h-auto overflow-hidden">
          {/* Workspace Tabs Header */}
          <div className="flex border-b border-slate-800 p-2 gap-1 bg-slate-950/60">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === 'chat'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>লাইভ চ্যাট</span>
            </button>
            <button
              onClick={() => setActiveTab('materials')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === 'materials'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>লেকচার শিট</span>
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'chat' ? (
            <div className="flex-1 flex flex-col p-3 overflow-hidden">
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-2xl border text-xs space-y-1 ${
                      m.isInstructor
                        ? 'bg-blue-950/60 border-blue-500/40 text-blue-100'
                        : 'bg-slate-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-black text-white flex items-center gap-1">
                        {m.user}
                        {m.isInstructor && (
                          <span className="text-[8px] bg-blue-500 text-white px-1.5 rounded font-black">
                            শিক্ষক
                          </span>
                        )}
                      </span>
                      <span className="text-slate-500">{m.time}</span>
                    </div>
                    <p className="leading-snug">{m.text}</p>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-slate-800">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="লাইভ ক্লাসে প্রশ্ন করুন..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            /* Materials Tab */
            <div className="flex-1 p-4 space-y-3 overflow-y-auto">
              <h4 className="text-xs font-bold text-slate-300">ক্লাস মেটেরিয়াল ও PDF শিট</h4>
              {currentLive.materials && currentLive.materials.length > 0 ? (
                <div className="space-y-2">
                  {currentLive.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                        <span className="text-xs font-bold truncate text-slate-200">{mat.titleBn}</span>
                      </div>
                      <button
                        onClick={() => storageService.downloadMaterial(mat.url, `${mat.titleBn}.pdf`)}
                        className="p-1.5 bg-slate-800 hover:bg-blue-600 rounded-lg text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">কোনো ফাইল সংযুক্ত নেই।</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
