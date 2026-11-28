import React, { useEffect, useState } from 'react';
import {
  Bell,
  Send,
  CheckCircle,
  AlertTriangle,
  Radio,
  Trash2,
  RefreshCw,
  Smartphone,
  Check,
  X,
  Edit3,
  Clock,
  Info,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { adminService } from '../../services/adminService';
import { liveUpdateService, AppVersionConfig } from '../../services/liveUpdateService';

interface AdminBroadcastTabProps {
  user: UserProfile | null;
}

export const AdminBroadcastTab: React.FC<AdminBroadcastTabProps> = ({ user }) => {
  const [titleBn, setTitleBn] = useState('');
  const [messageBn, setMessageBn] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent' | 'info'>('normal');
  const [targetGroup, setTargetGroup] = useState<'all' | 'students' | 'teachers' | 'class' | 'group' | 'individual'>('all');
  const [targetValue, setTargetValue] = useState('');
  const [noticeType, setNoticeType] = useState<'general' | 'exam' | 'study'>('general');
  const [scheduledAt, setScheduledAt] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [notices, setNotices] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  // App Version Config
  const [versionConfig, setVersionConfig] = useState<AppVersionConfig>(() => liveUpdateService.getVersionConfig());
  const [latestVersion, setLatestVersion] = useState(versionConfig.latestNativeVersion || '1.2.0');
  const [minRequiredVersion, setMinRequiredVersion] = useState(versionConfig.minRequiredVersion || '1.0.0');
  const [forceUpdate, setForceUpdate] = useState(versionConfig.forceUpdate || false);
  const [updateUrl, setUpdateUrl] = useState(versionConfig.updateUrl || '');
  const [releaseNotesBn, setReleaseNotesBn] = useState(versionConfig.releaseNotesBn || '');
  const [savingVersion, setSavingVersion] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await adminService.fetchAdminNotifications();
      setNotices(res.notices || []);
      setSummary(res.summary || {});
    } catch {}
  };

  useEffect(() => {
    loadNotifications();
    const unsubVersion = liveUpdateService.subscribeToVersion((ver) => {
      setVersionConfig(ver);
      setLatestVersion(ver.latestNativeVersion);
      setMinRequiredVersion(ver.minRequiredVersion);
      setForceUpdate(ver.forceUpdate);
      setUpdateUrl(ver.updateUrl);
      setReleaseNotesBn(ver.releaseNotesBn);
    });
    return () => unsubVersion();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitleBn('');
    setMessageBn('');
    setPriority('normal');
    setTargetGroup('all');
    setTargetValue('');
    setNoticeType('general');
    setScheduledAt('');
    setActionUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleBn.trim() || !messageBn.trim() || !user) return;
    setSending(true);
    setFeedback({});
    try {
      const payload = {
        titleBn: titleBn.trim(),
        messageBn: messageBn.trim(),
        priority,
        targetGroup,
        targetValue: targetValue.trim() || undefined,
        noticeType,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        actionUrl: actionUrl.trim() || undefined,
      };
      if (editingId) {
        await adminService.updateAdminNotification(editingId, payload);
        setFeedback({ ok: 'নোটিশ সফলভাবে হালনাগাদ হয়েছে।' });
      } else {
        await adminService.createAdminNotification(payload);
        setFeedback({
          ok: scheduledAt
            ? 'নোটিশটি নির্ধারিত সময়ের জন্য শিডিউল করা হয়েছে।'
            : 'লাইভ নোটিশ সকল টার্গেট ডিভাইসে প্রকাশিত হয়েছে।',
        });
      }
      resetForm();
      await loadNotifications();
      liveUpdateService.performLiveSync().catch(() => {});
    } catch (err: any) {
      setFeedback({ err: err?.message || 'নোটিশ সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSending(false);
    }
  };

  const handleEdit = (n: any) => {
    setEditingId(n.id);
    setTitleBn(n.titleBn || '');
    setMessageBn(n.messageBn || '');
    setPriority(n.priority || 'normal');
    setTargetGroup(n.targetGroup || 'all');
    setTargetValue(n.targetValue || '');
    setNoticeType(n.noticeType || 'general');
    setScheduledAt(n.scheduledAt ? new Date(n.scheduledAt).toISOString().slice(0, 16) : '');
    setActionUrl(n.actionUrl || '');
  };

  const handleCancelNotice = async (id: string) => {
    if (!window.confirm('এই নোটিশটি বাতিল/প্রত্যাহার করবেন?')) return;
    try {
      await adminService.cancelAdminNotification(id);
      setFeedback({ ok: 'নোটিশ বাতিল করা হয়েছে।' });
      await loadNotifications();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'বাতিল করতে সমস্যা হয়েছে।' });
    }
  };

  const handleSaveVersionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVersion(true);
    try {
      const ok = await liveUpdateService.updateVersionConfig({
        latestNativeVersion: latestVersion.trim(),
        minRequiredVersion: minRequiredVersion.trim(),
        forceUpdate,
        updateUrl: updateUrl.trim(),
        releaseNotesBn: releaseNotesBn.trim(),
      });
      if (ok) setFeedback({ ok: 'অ্যাপ ভার্সন পলিসি সংরক্ষিত ও ব্রডকাস্ট হয়েছে।' });
    } catch {
      setFeedback({ err: 'ভার্সন সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSavingVersion(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Delivery Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">সক্রিয় লাইভ নোটিশ</span>
          <span className="text-xl font-bold text-emerald-600">{summary.publishedCount ?? 0}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">শিডিউলড নোটিশ</span>
          <span className="text-xl font-bold text-indigo-600">{summary.scheduledCount ?? 0}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">বাতিলকৃত</span>
          <span className="text-xl font-bold text-slate-500">{summary.cancelledCount ?? 0}</span>
        </div>
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-500 block">লাইভ SSE সংযুক্ত ক্লায়েন্ট</span>
          <span className="text-xl font-bold text-sky-600">{summary.liveStreamConnectedClients ?? 0}</span>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>ইন-অ্যাপ লাইভ নোটিফিকেশন ও SSE পুশ সক্রিয় রয়েছে। বাহ্যিক Push/Email (FCM/SMTP) এখানে কনফিগার করা না থাকলে শুধুমাত্র অ্যাপ-অভ্যন্তরীণ নোটিশ চ্যানেলে প্রকাশিত হবে।</span>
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

      {/* Compose / Schedule Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'নোটিশ সম্পাদনা করুন' : 'নতুন লাইভ বা শিডিউলড নোটিফিকেশন পাঠান'}
            </h2>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-rose-600 font-bold cursor-pointer">
              এডিট বাতিল
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold mb-1">টার্গেট অডিয়েন্স</label>
            <select
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="all">সকল ইউজার (All)</option>
              <option value="students">সকল শিক্ষার্থী (Students)</option>
              <option value="teachers">সকল শিক্ষক (Teachers)</option>
              <option value="class">নির্দিষ্ট শ্রেণি/কোর্স (Class)</option>
              <option value="group">নির্দিষ্ট গ্রুপ (Group)</option>
              <option value="individual">একক শিক্ষার্থী (Roll/Email)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">ধরন ও গুরুত্ব</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noticeType}
                onChange={(e) => setNoticeType(e.target.value as any)}
                className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option value="general">সাধারণ</option>
                <option value="exam">পরীক্ষা</option>
                <option value="study">পড়াশোনা</option>
              </select>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
                <option value="info">Info</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">শিডিউল সময় (ঐচ্ছিক)</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        {(targetGroup === 'class' || targetGroup === 'group' || targetGroup === 'individual') && (
          <div>
            <label className="block font-bold mb-1">টার্গেট মান (শ্রেণির নাম / গ্রুপ / Roll ID বা ইমেইল)</label>
            <input
              type="text"
              required
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="যেমন: HSC 2026 অথবা HL-000102"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
        )}

        <div>
          <label className="block font-bold mb-1">শিরোনাম *</label>
          <input
            type="text"
            required
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder="যেমন: রাত ৮টায় লাইভ মডেল টেস্ট শুরু হবে"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div>
          <label className="block font-bold mb-1">বিস্তারিত বার্তা *</label>
          <textarea
            rows={3}
            required
            value={messageBn}
            onChange={(e) => setMessageBn(e.target.value)}
            placeholder="শিক্ষার্থীদের জন্য পূর্ণাঙ্গ নির্দেশনা লিখুন..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div>
          <label className="block font-bold mb-1">অ্যাকশন লিংক (ঐচ্ছিক)</label>
          <input
            type="text"
            value={actionUrl}
            onChange={(e) => setActionUrl(e.target.value)}
            placeholder="screen:exam_hub বা https://..."
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'প্রক্রিয়াকরণ...' : editingId ? 'আপডেট সেভ করুন' : scheduledAt ? 'শিডিউল করুন' : 'লাইভ প্রকাশ করুন'}</span>
          </button>
        </div>
      </form>

      {/* Notices History & Scheduled Queue */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">প্রকাশিত ও শিডিউলড নোটিশ ({notices.length})</h3>
          <button type="button" onClick={loadNotifications} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {notices.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">কোনো নোটিশ পাওয়া যায়নি।</p>
        ) : (
          <div className="space-y-2">
            {notices.map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        n.status === 'cancelled'
                          ? 'bg-slate-200 text-slate-600'
                          : n.status === 'scheduled'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {n.status || 'published'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold">
                      {n.targetGroup}{n.targetValue ? `: ${n.targetValue}` : ''}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{n.titleBn}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{n.messageBn}</p>
                  {n.scheduledAt && (
                    <p className="text-[10px] text-indigo-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> শিডিউল: {new Date(n.scheduledAt).toLocaleString('bn-BD')}
                    </p>
                  )}
                </div>

                {n.status !== 'cancelled' && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(n)}
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer"
                      title="সম্পাদনা"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancelNotice(n.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                      title="বাতিল করুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Native App Version Management */}
      <form
        onSubmit={handleSaveVersionConfig}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3 text-xs"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Smartphone className="w-4 h-4 text-purple-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">অ্যাপ ভার্সন ও OTA আপডেট পলিসি</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold mb-1">Latest Version</label>
            <input type="text" value={latestVersion} onChange={(e) => setLatestVersion(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono" />
          </div>
          <div>
            <label className="block font-bold mb-1">Min Required Version</label>
            <input type="text" value={minRequiredVersion} onChange={(e) => setMinRequiredVersion(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono" />
          </div>
        </div>
        <div>
          <label className="block font-bold mb-1">Update URL</label>
          <input type="url" value={updateUrl} onChange={(e) => setUpdateUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 cursor-pointer font-bold">
            <input type="checkbox" checked={forceUpdate} onChange={(e) => setForceUpdate(e.target.checked)} />
            <span>বাধ্যতামূলক আপডেট (Force Update)</span>
          </label>
          <button type="submit" disabled={savingVersion} className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold flex items-center gap-1.5 cursor-pointer">
            <Check className="w-3.5 h-3.5" />
            <span>{savingVersion ? 'সংরক্ষণ...' : 'ভার্সন সেভ'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
