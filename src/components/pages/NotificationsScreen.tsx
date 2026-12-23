import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  Megaphone,
  Trash2,
  Settings,
  ChevronRight,
  Sparkles,
  Moon,
  PlayCircle,
  Flame,
  ArrowRight,
  CheckCheck,
  Briefcase,
  Calendar,
  Building2,
  FileText,
} from 'lucide-react';
import { NotificationItem, NotificationPreferences, ScreenType } from '../../types';
import { progressGamificationService } from '../../services/progressGamificationService';
import {
  getNotificationPermissionState,
  requestDeviceNotificationPermission,
} from '../../services/systemNotificationService';
import { requestAndRegisterFcmToken } from '../../services/fcmPushService';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface JobNoticeItem {
  id: string;
  titleBn: string;
  organizationBn: string;
  postsBn: string;
  deadlineBn: string;
  eligibilityBn: string;
  statusBn: 'আবেদন চলছে' | 'শীঘ্রই আসছে';
  portalBn: string;
  targetScreen: ScreenType;
}

const CURATED_JOB_NOTICES: JobNoticeItem[] = [
  {
    id: 'job_bcs_notice',
    titleBn: '৪৭তম ও ৪৮তম বিসিএস (সাধারণ ও কারিগরি/পেশাগত ক্যাডার) বিজ্ঞপ্তি ও প্রস্তুতি',
    organizationBn: 'বাংলাদেশ সরকারি কর্ম কমিশন (BPSC)',
    postsBn: 'প্রায় ৩,৪০০+ ক্যাডার পদ',
    deadlineBn: 'প্রিলিমিনারি প্রস্তুতি চলমান',
    eligibilityBn: 'স্বীকৃত বিশ্ববিদ্যালয় থেকে স্নাতক / স্নাতকোত্তর ডিগ্রি',
    statusBn: 'আবেদন চলছে',
    portalBn: 'bpsc.gov.bd / bpsc.teletalk.com.bd',
    targetScreen: 'question_bank',
  },
  {
    id: 'job_primary_teacher',
    titleBn: 'সরকারি প্রাথমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ বিজ্ঞপ্তি (নতুন ধাপ)',
    organizationBn: 'প্রাথমিক শিক্ষা অধিদপ্তর (DPE)',
    postsBn: 'সহকারী শিক্ষক (সকল জেলা)',
    deadlineBn: 'আবেদন ও প্রিলিমিনারি প্রস্তুতি',
    eligibilityBn: 'যেকোনো স্বীকৃত বিশ্ববিদ্যালয় থেকে ২য় শ্রেণি/সিজিপিএ-সহ স্নাতক',
    statusBn: 'আবেদন চলছে',
    portalBn: 'dpe.teletalk.com.bd',
    targetScreen: 'exam_hub',
  },
  {
    id: 'job_ntrca',
    titleBn: '১৯তম বেসরকারি শিক্ষক নিবন্ধন পরীক্ষা (NTRCA) — স্কুল ও কলেজ পর্যায়',
    organizationBn: 'বেসরকারি শিক্ষক নিবন্ধন ও প্রত্যয়ন কর্তৃপক্ষ (NTRCA)',
    postsBn: 'স্কুল, স্কুল-২ ও কলেজ পর্যায়ের প্রভাষক/সহকারী শিক্ষক',
    deadlineBn: 'সিলেবাস অনুযায়ী বিষয়ভিত্তিক প্রস্তুতি',
    eligibilityBn: 'সংশ্লিষ্ট বিষয়ে স্নাতক / স্নাতকোত্তর ডিগ্রি',
    statusBn: 'শীঘ্রই আসছে',
    portalBn: 'ntrca.teletalk.com.bd',
    targetScreen: 'question_bank',
  },
  {
    id: 'job_bank_combined',
    titleBn: 'সমন্বিত সরকারি ব্যাংক — সিনিয়র অফিসার ও অফিসার (সাধারণ) নিয়োগ',
    organizationBn: 'ব্যাংকার্স সিলেকশন কমিটি (বাংলাদেশ ব্যাংক)',
    postsBn: 'সোনালী, জনতা, অগ্রণী, রূপালী ও অন্যান্য ব্যাংক',
    deadlineBn: 'প্রিলি ও লিখিত পরীক্ষা প্রস্তুতি',
    eligibilityBn: 'যেকোনো বিষয়ে স্নাতকোত্তর অথবা ৪ বছর মেয়াদি স্নাতক',
    statusBn: 'আবেদন চলছে',
    portalBn: 'erecruitment.bb.org.bd',
    targetScreen: 'question_bank',
  },
  {
    id: 'job_bjs',
    titleBn: 'সহকারী জজ নিয়োগ পরীক্ষা (বাংলাদেশ জুডিশিয়াল সার্ভিস কমিশন)',
    organizationBn: 'বাংলাদেশ জুডিশিয়াল সার্ভিস কমিশন (BJSC)',
    postsBn: 'সহকারী জজ (শতাধিক পদ)',
    deadlineBn: 'প্রিলিমিনারি ও লিখিত প্রস্তুতি',
    eligibilityBn: 'আইন বিষয়ে ৪ বছর মেয়াদি এলএল.বি (সম্মান) বা এলএল.এম',
    statusBn: 'শীঘ্রই আসছে',
    portalBn: 'bjsc.gov.bd',
    targetScreen: 'exam_hub',
  },
];

interface NotificationsScreenProps {
  onNavigate: (screen: ScreenType, params?: Record<string, any>) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onNavigate }) => {
  useEditablePage(
    {
      pageKey: 'notifications',
      pageTitleBn: 'বিজ্ঞপ্তি ও নোটিফিকেশন',
      pageType: 'notifications',
    },
    {
      pageTitleBn: 'বিজ্ঞপ্তি ও নোটিফিকেশন',
      pageType: 'notifications',
    }
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>(() => {
    try {
      const preset = sessionStorage.getItem('hl_notif_initial_filter');
      if (preset) {
        sessionStorage.removeItem('hl_notif_initial_filter');
        return preset;
      }
    } catch {
      // ignore storage errors
    }
    return 'all';
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [selectedJobNotice, setSelectedJobNotice] = useState<JobNoticeItem | null>(null);
  const [fcmRequesting, setFcmRequesting] = useState(false);
  const [osNotifPermission, setOsNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [fcmBannerMessage, setFcmBannerMessage] = useState<string | null>(null);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
    return progressGamificationService.subscribe(() => {
      void loadData();
    });
  }, []);

  const loadData = async () => {
    const list = await progressGamificationService.getNotifications();
    const prefs = await progressGamificationService.getPreferences();
    setNotifications(list);
    setPreferences(prefs);
  };

  const handleMarkAsRead = async (id: string) => {
    await progressGamificationService.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await progressGamificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await progressGamificationService.deleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (selectedNotification?.id === id) {
      setSelectedNotification(null);
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    void handleMarkAsRead(item.id);
    setSelectedNotification({ ...item, read: true });
  };

  const handleSelectedNavigate = () => {
    if (!selectedNotification) return;
    const destination = (selectedNotification.targetScreen ||
      selectedNotification.actionScreen) as ScreenType | undefined;
    setSelectedNotification(null);
    if (destination) {
      onNavigate(destination);
    }
  };

  const handleRequestPushPermission = async () => {
    setFcmRequesting(true);
    try {
      const fcmResult = await requestAndRegisterFcmToken({ skipPromptIfAlreadyAsked: false });
      let perm = fcmResult.permission;
      if (perm === 'unsupported') {
        perm = await requestDeviceNotificationPermission();
      }
      setOsNotifPermission(perm);
      if (perm === 'granted') {
        if (preferences) {
          const updated = await progressGamificationService.updatePreferences({
            fcmEnabled: true,
            ...(fcmResult.token ? { fcmToken: fcmResult.token } : {}),
          });
          setPreferences(updated);
        }
        setFcmBannerMessage(
          fcmResult.token
            ? 'ডিভাইস পুশ নোটিফিকেশন (FCM) চালু হয়েছে এবং টোকেন সফলভাবে সংরক্ষিত হয়েছে।'
            : 'ডিভাইস স্ক্রিন নোটিফিকেশন চালু হয়েছে। ফোনে ট্যাপ করলে ইমেইল অ্যাপ এবং কম্পিউটারে ওয়েব অ্যাপ খুলবে।'
        );
      } else if (perm === 'denied') {
        setFcmBannerMessage('ব্রাউজার/ফোনের সেটিংস থেকে নোটিফিকেশন অনুমতি (Allow) চালু করুন।');
      } else {
        setFcmBannerMessage('এই ব্রাউজারে সিস্টেম নোটিফিকেশন সমর্থিত নয়।');
      }
    } catch {
      setFcmBannerMessage('নোটিফিকেশন চালু করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    }
    setFcmRequesting(false);
    setTimeout(() => setFcmBannerMessage(null), 5000);
  };

  const handleTogglePref = async (key: keyof NotificationPreferences) => {
    if (!preferences) return;
    const currentVal = preferences[key];
    if (typeof currentVal === 'boolean') {
      const updated = await progressGamificationService.updatePreferences({
        [key]: !currentVal,
      });
      setPreferences(updated);
    }
  };

  const handleTriggerTestReminder = async () => {
    const res = await progressGamificationService.checkAndDispatchStudyReminder();
    await loadData();
    const msg = res.reminderSent
      ? '⏰ স্মার্ট স্টাডি রিমাইন্ডার পাঠানো হয়েছে!'
      : res.messageBn || 'রিমাইন্ডার পাঠানোর প্রয়োজন হয়নি।';
    setReminderFeedback(msg);
    setTimeout(() => setReminderFeedback(null), 4000);
  };

  const getIconForType = (type: NotificationItem['type']) => {
    switch (type) {
      case 'exam':
      case 'quiz':
        return <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case 'class':
        return <PlayCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'course':
        return <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
      case 'result':
        return <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />;
      case 'award':
      case 'streak':
        return <Award className="w-4 h-4 text-amber-500 dark:text-amber-400" />;
      case 'teacher_announcement':
        return <Megaphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case 'study_reminder':
        return <Flame className="w-4 h-4 text-orange-500 dark:text-orange-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
    }
  };

  const getBgColorForType = (type: NotificationItem['type']) => {
    switch (type) {
      case 'exam':
      case 'quiz':
        return 'bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/50';
      case 'class':
        return 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/50';
      case 'course':
        return 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/50';
      case 'result':
        return 'bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200/70 dark:border-cyan-800/50';
      case 'award':
      case 'streak':
        return 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/50';
      case 'teacher_announcement':
        return 'bg-purple-50 dark:bg-purple-950/60 border border-purple-200/70 dark:border-purple-800/50';
      case 'study_reminder':
        return 'bg-orange-50 dark:bg-orange-950/60 border border-orange-200/70 dark:border-orange-800/50';
      default:
        return 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700';
    }
  };

  const getTypeLabelBn = (type: NotificationItem['type']) => {
    switch (type) {
      case 'exam':
      case 'quiz':
        return 'পরীক্ষা ও কুইজ';
      case 'class':
        return 'লাইভ ক্লাস';
      case 'course':
        return 'কোর্স আপডেট';
      case 'result':
        return 'ফলাফল';
      case 'award':
      case 'streak':
        return 'অর্জন ও স্ট্রিক';
      case 'teacher_announcement':
        return 'শিক্ষক ও একাডেমি ঘোষণা';
      case 'study_reminder':
        return 'স্টাডি রিমাইন্ডার';
      default:
        return 'বিজ্ঞপ্তি';
    }
  };

  const filtered = notifications.filter((n) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'unread') return !n.read;
    if (activeFilter === 'exam') return n.type === 'exam' || n.type === 'quiz' || n.type === 'result';
    if (activeFilter === 'class') return n.type === 'class' || n.type === 'course';
    if (activeFilter === 'award') return n.type === 'award' || n.type === 'streak';
    if (activeFilter === 'announcement') return n.type === 'teacher_announcement' || n.type === 'system';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex-1 bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 pb-20 space-y-4">
      {/* Header */}
      <EditableElement elementKey="notif_header" titleBn="বিজ্ঞপ্তি ও নোটিফিকেশন হেডার" type="header" disableDirectClick>
        <div className="bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#0D9488] text-white p-5 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between gap-2 max-w-4xl mx-auto">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/25 shadow-inner shrink-0">
                <Bell className={`w-6 h-6 text-amber-300 ${unreadCount > 0 ? 'hl-bell-ring' : ''}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-black text-white">বিজ্ঞপ্তি ও নোটিফিকেশন</h2>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black shadow-xs">
                      {unreadCount}টি নতুন
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-100">পরীক্ষা, ক্লাস ও অর্জনের তাৎক্ষণিক তথ্য</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <AdminQuickEditToggle tone="dark" compact />
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors border border-white/20 cursor-pointer"
                title="নোটিফিকেশন সেটিংস"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </EditableElement>

      <div className="px-4 max-w-4xl mx-auto space-y-3">
        {/* OS / Device Notification Permission Banner */}
        {osNotifPermission !== 'granted' && (
          <EditableElement
            elementKey="notif_push_banner"
            titleBn="পুশ নোটিফিকেশন অনুমোদন ব্যানার"
            type="card"
            disableDirectClick
          >
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">মোবাইল / ডিভাইস স্ক্রিনে নোটিফিকেশন চালু করুন</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    নোটিফিকেশন অ্যাপের ভেতরে না এসে সরাসরি ডিভাইস স্ক্রিনে আসবে। ফোনে ট্যাপ করলে ইমেইল অ্যাপ এবং কম্পিউটার/ল্যাপটপে ওয়েব অ্যাপ খুলবে।
                  </p>
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleRequestPushPermission}
                disabled={fcmRequesting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 self-end sm:self-center"
              >
                {fcmRequesting ? 'অনুমতি চাওয়া হচ্ছে...' : 'অনুমতি দিন'}
              </Button>
            </div>
          </EditableElement>
        )}

        {fcmBannerMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold animate-fade-in">
            {fcmBannerMessage}
          </div>
        )}

        {/* Filter Pills and Mark all as read */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'all', label: 'সকল' },
              { id: 'job_notice', label: `জব নোটিশ (${CURATED_JOB_NOTICES.length})` },
              { id: 'unread', label: `অপঠিত (${unreadCount})` },
              { id: 'exam', label: 'পরীক্ষা ও ফলাফল' },
              { id: 'class', label: 'লাইভ ক্লাস' },
              { id: 'award', label: 'অর্জন ও স্ট্রিক' },
              { id: 'announcement', label: 'ঘোষণা' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeFilter === f.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {unreadCount > 0 && activeFilter !== 'job_notice' && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>সবগুলো পড়া হয়েছে</span>
            </button>
          )}
        </div>

        {/* Dedicated Job Notices Section */}
        {activeFilter === 'job_notice' ? (
          <EditableElement
            elementKey="notif_job_notices_board"
            titleBn="সরকারি ও ব্যাংক চাকরির নিয়োগ বিজ্ঞপ্তি বোর্ড"
            type="section"
            disableDirectClick
          >
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-50 to-emerald-50 dark:from-sky-950/40 dark:to-emerald-950/35 border border-sky-200/80 dark:border-sky-800/60 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                <Briefcase className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  সরকারি ও ব্যাংক চাকরির নিয়োগ বিজ্ঞপ্তি ও প্রস্তুতি বোর্ড
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  সাম্প্রতিক গুরুত্বপূর্ণ নিয়োগ তথ্য, যোগ্যতা ও সরাসরি প্রস্তুতি লিংক
                </p>
              </div>
            </div>

            {CURATED_JOB_NOTICES.map((notice) => (
              <div
                key={notice.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedJobNotice(notice)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedJobNotice(notice);
                  }
                }}
                className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 shadow-xs space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        notice.statusBn === 'আবেদন চলছে'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {notice.statusBn}
                    </span>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug break-words">
                      {notice.titleBn}
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <div className="flex items-start gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="break-words leading-snug">{notice.organizationBn}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span className="break-words leading-snug">{notice.postsBn}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span className="break-words leading-snug">{notice.deadlineBn}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span className="break-all font-english leading-snug">{notice.portalBn}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-700/60 leading-relaxed break-words">
                  যোগ্যতা: {notice.eligibilityBn}
                </p>

                <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    সম্পূর্ণ বিবরণ দেখতে ট্যাপ করুন
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(notice.targetScreen);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>সিলেবাস ও প্রস্তুতি শুরু</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          </EditableElement>
        ) : (
        /* Notification List */
        <EditableElement
          elementKey="notif_items_feed"
          titleBn="নোটিফিকেশন তালিকা ও মেসেজ কার্ড"
          type="section"
          disableDirectClick
        >
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700/80 text-center space-y-2 shadow-xs">
              <Bell className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">কোনো নোটিফিকেশন পাওয়া যায়নি</p>
              <p className="text-xs text-slate-400 dark:text-slate-400">
                নতুন পরীক্ষা বা ক্লাস শুরু হলে এখানে দেখতে পাবেন।
              </p>
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleNotificationClick(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNotificationClick(item);
                  }
                }}
                style={{ '--hl-stagger': Math.min(idx, 10) } as React.CSSProperties}
                className={`hl-premier-stagger hl-premier-card p-3.5 sm:p-4 rounded-2xl border cursor-pointer flex items-start justify-between gap-2.5 sm:gap-3 ${
                  item.read
                    ? 'bg-white dark:bg-[#131C31] border-slate-200/80 dark:border-slate-700/70 hover:bg-slate-50/80 dark:hover:bg-[#18233B]'
                    : 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-700/60 shadow-xs hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${getBgColorForType(
                      item.type
                    )}`}
                  >
                    {getIconForType(item.type)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className={`text-xs sm:text-sm leading-snug break-words ${
                          item.read
                            ? 'font-bold text-slate-800 dark:text-slate-100'
                            : 'font-black text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.titleBn}
                      </h4>
                      {!item.read && (
                        <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
                          নতুন
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 break-words">
                      {item.messageBn}
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        {item.timeAgoBn}
                      </span>

                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                        <span>{item.actionLabelBn || 'বিস্তারিত দেখুন'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleDelete(item.id, e)}
                  className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer flex items-center justify-center"
                  title="মুছে ফেলুন"
                  aria-label="নোটিফিকেশন মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
        </EditableElement>
        )}
      </div>

      {/* Notification Detail Modal (Opens clearly on any tap — full non-truncated layout) */}
      {selectedNotification && (
        <UniversalModal
          isOpen={!!selectedNotification}
          onClose={() => setSelectedNotification(null)}
          title={selectedNotification.titleBn}
          subtitle={selectedNotification.timeAgoBn}
          badge={getTypeLabelBn(selectedNotification.type)}
          themeColor="teal"
          maxWidth="md"
          icon={getIconForType(selectedNotification.type)}
          footer={
            <div className="flex items-center justify-end gap-2.5 flex-wrap">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedNotification(null)}
                className="cursor-pointer"
              >
                বন্ধ করুন
              </Button>
              {(selectedNotification.targetScreen || selectedNotification.actionScreen) && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSelectedNavigate}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>{selectedNotification.actionLabelBn || 'সংশ্লিষ্ট পাতায় যান'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          }
        >
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 select-text">
              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line break-words">
                {selectedNotification.messageBn}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 px-1">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                পঠিত হিসেবে সংরক্ষিত
              </span>
              <span>{selectedNotification.timeAgoBn}</span>
            </div>
          </div>
        </UniversalModal>
      )}

      {/* Job Notice Full Detail Modal */}
      {selectedJobNotice && (
        <UniversalModal
          isOpen={!!selectedJobNotice}
          onClose={() => setSelectedJobNotice(null)}
          title={selectedJobNotice.titleBn}
          subtitle={selectedJobNotice.organizationBn}
          badge={selectedJobNotice.statusBn}
          themeColor="emerald"
          maxWidth="md"
          icon={<Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          footer={
            <div className="flex items-center justify-end gap-2.5 flex-wrap">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedJobNotice(null)}
                className="cursor-pointer"
              >
                বন্ধ করুন
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const dest = selectedJobNotice.targetScreen;
                  setSelectedJobNotice(null);
                  onNavigate(dest);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>সিলেবাস ও প্রস্তুতি শুরু</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">সংস্থা / কমিশন</span>
                <p className="font-bold text-slate-900 dark:text-white break-words">{selectedJobNotice.organizationBn}</p>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">পদসংখ্যা ও বিবরণ</span>
                <p className="font-semibold break-words">{selectedJobNotice.postsBn}</p>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">সময়সীমা ও ধাপ</span>
                <p className="font-semibold break-words">{selectedJobNotice.deadlineBn}</p>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">শিক্ষাগত যোগ্যতা</span>
                <p className="leading-relaxed break-words">{selectedJobNotice.eligibilityBn}</p>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">অফিসিয়াল পোর্টাল</span>
                <p className="font-english font-bold text-emerald-700 dark:text-emerald-300 break-all">{selectedJobNotice.portalBn}</p>
              </div>
            </div>
          </div>
        </UniversalModal>
      )}

      {/* Notification Preferences Universal Modal */}
      {preferences && (
        <UniversalModal
          isOpen={showSettingsModal}
          onClose={() => setShowSettingsModal(false)}
          title="বিজ্ঞপ্তি ও রিমাইন্ডার সেটিংস"
          subtitle="আপনার প্রয়োজন অনুযায়ী অ্যালার্ট ও সময়সূচী কাস্টমাইজ করুন"
          badge="সেটিংস"
          themeColor="teal"
          maxWidth="lg"
          icon={<Settings className="w-5 h-5 text-teal-600 dark:text-teal-400" />}
          footer={
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTriggerTestReminder}
                className="px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold text-xs hover:bg-teal-100 dark:hover:bg-teal-900/50 cursor-pointer"
              >
                টেস্ট রিমাইন্ডার পাঠান ⏰
              </button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowSettingsModal(false)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                সম্পন্ন
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            {reminderFeedback && (
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-200">
                {reminderFeedback}
              </div>
            )}
            {/* Master Toggle */}
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">মাস্টার নোটিফিকেশন</h4>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">সকল ইন-অ্যাপ ও সিস্টেম অ্যালার্টের প্রধান সুইচ</p>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePref('masterEnabled')}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                  preferences.masterEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                    preferences.masterEnabled ? 'right-1' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {/* Category Preferences */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">কোন ধরনের বিজ্ঞপ্তি পেতে চান?</h4>

              {[
                { key: 'examAlerts', title: 'পরীক্ষা ও মডেল টেস্ট অ্যালার্ট', desc: 'আসন্ন পরীক্ষা ও সময়সীমা' },
                { key: 'classAlerts', title: 'লাইভ ক্লাস ও লেকচার অ্যালার্ট', desc: 'ক্লাস শুরুর ১০ মিনিট পূর্বে' },
                { key: 'courseUpdates', title: 'কোর্স আপডেট ও নতুন কনটেন্ট', desc: 'নতুন অধ্যায় ও নোট যোগ হলে' },
                { key: 'achievementAlerts', title: 'অর্জন, স্ট্রিক ও ব্যাজ আনলক', desc: 'নতুন মাইলফলক অর্জনে' },
                { key: 'teacherAnnouncements', title: 'শিক্ষক ও একাডেমি ঘোষণা', desc: 'ক্লাসরুম নোটিশ ও গাইডলাইন' },
                { key: 'studyReminders', title: 'দৈনিক পড়ার স্মার্ট রিমাইন্ডার', desc: 'দৈনিক লক্ষ্য অপূর্ণ থাকলে তাগিদ' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.title}</h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTogglePref(item.key as keyof NotificationPreferences)}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      (preferences as any)[item.key] ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                        (preferences as any)[item.key] ? 'right-0.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            {/* Quiet Hours & Reminder Time */}
            <div className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Moon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>কোয়াইট আওয়ারস (Quiet Hours)</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                রাত ১১:০০ থেকে সকাল ০৭:০০ পর্যন্ত কোনো অপ্রয়োজনীয় নোটিফিকেশন শব্দ বা কম্পন তৈরি করবে না।
              </p>
            </div>
          </div>
        </UniversalModal>
      )}
    </div>
  );
};
