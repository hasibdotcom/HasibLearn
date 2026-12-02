import React, { useState, useEffect } from 'react';
import {
  Settings,
  Database,
  CreditCard,
  Award,
  Save,
  Upload,
  CheckCircle,
  AlertTriangle,
  X,
  Download,
  RefreshCw,
  FileJson,
  Shield,
} from 'lucide-react';
import { AppSettings, BackupSnapshotMeta, UserProfile } from '../../types';
import { adminService } from '../../services/adminService';
import { getApiUrl } from '../../services/apiConfig';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminCertificatesTab } from './AdminCertificatesTab';

interface AdminAppSettingsTabProps {
  user: UserProfile | null;
  onViewCertificate?: (code: string) => void;
}

export const AdminAppSettingsTab: React.FC<AdminAppSettingsTabProps> = ({ user, onViewCertificate }) => {
  const [subTab, setSubTab] = useState<'general' | 'legal' | 'backup' | 'orders' | 'certificates'>('general');
  const [settings, setSettings] = useState<AppSettings>(() => adminService.getSettings());
  const [backups, setBackups] = useState<BackupSnapshotMeta[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  useEffect(() => {
    adminService.fetchAppSettingsFromBackend().then(setSettings).catch(() => {});
    adminService.fetchBackups().then(setBackups).catch(() => {});
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await adminService.uploadAdminMedia(file, 'image');
      setSettings((s) => ({ ...s, logoUrl: url }));
    } catch (err: any) {
      setFeedback({ err: err?.message || 'লোগো আপলোড ব্যর্থ হয়েছে।' });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({});
    try {
      const updated = await adminService.saveAppSettingsToBackend(settings);
      setSettings(updated);
      setFeedback({ ok: 'সকল অ্যাপ সেটিংস সফলভাবে সার্ভারে সংরক্ষিত হয়েছে।' });
    } catch (err: any) {
      setFeedback({ err: err?.message || 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    setFeedback({});
    try {
      await adminService.createBackupSnapshot();
      const list = await adminService.fetchBackups();
      setBackups(list);
      setFeedback({ ok: 'নতুন পূর্ণাঙ্গ ডাটাবেজ ব্যাকআপ স্ন্যাপশট তৈরি হয়েছে।' });
    } catch (err: any) {
      setFeedback({ err: err?.message || 'ব্যাকআপ তৈরি ব্যর্থ হয়েছে।' });
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleDownloadBackup = async (backupId: string) => {
    setFeedback({});
    try {
      const token =
        typeof localStorage !== 'undefined' ? localStorage.getItem('hasiblearn_auth_token') : null;
      const res = await fetch(getApiUrl(`/api/admin/backups/${encodeURIComponent(backupId)}/download`), {
        method: 'GET',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(`ব্যাকআপ ডাউনলোড ব্যর্থ হয়েছে (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hasiblearn-backup-${backupId}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      setFeedback({ err: err?.message || 'ব্যাকআপ ডাউনলোড ব্যর্থ হয়েছে।' });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Sub-Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              অ্যাপ সেটিংস, অর্ডার, সনদ ও ব্যাকআপ
            </h2>
            <p className="text-[11px] text-slate-500">ব্র্যান্ডিং, মেইনটেন্যান্স, প্রাইভেসি নীতি ও রিয়েল সার্ভার ব্যাকআপ</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'general', label: 'জেনারেল ও মেইনটেন্যান্স', icon: Settings },
            { id: 'legal', label: 'প্রাইভেসি ও শর্তাবলি', icon: Shield },
            { id: 'backup', label: 'সার্ভার ব্যাকআপ', icon: Database },
            { id: 'orders', label: 'অর্ডার ও পেমেন্ট', icon: CreditCard },
            { id: 'certificates', label: 'সনদপত্র', icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  subTab === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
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

      {(subTab === 'general' || subTab === 'legal') && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 text-xs"
        >
          {subTab === 'general' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">অ্যাপের নাম</label>
                  <input
                    type="text"
                    value={settings.appName || ''}
                    onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">ট্যাগলাইন (বাংলা)</label>
                  <input
                    type="text"
                    value={settings.taglineBn || ''}
                    onChange={(e) => setSettings({ ...settings, taglineBn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">অ্যাপ লোগো URL / আপলোড</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.logoUrl || ''}
                      onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <label className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingLogo ? '...' : 'আপলোড'}</span>
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">সাপোর্ট ইমেইল</label>
                  <input
                    type="email"
                    value={settings.supportEmail || ''}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <span className="font-bold">স্প্ল্যাশ অ্যানিমেশন</span>
                  <input
                    type="checkbox"
                    checked={settings.splashEnabled !== false}
                    onChange={(e) => setSettings({ ...settings, splashEnabled: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <span className="font-bold">OTP নিবন্ধন</span>
                  <input
                    type="checkbox"
                    checked={settings.otpRegistrationEnabled !== false}
                    onChange={(e) => setSettings({ ...settings, otpRegistrationEnabled: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <span className="font-bold">রোল নম্বর লগইন</span>
                  <input
                    type="checkbox"
                    checked={settings.rollLoginEnabled !== false}
                    onChange={(e) => setSettings({ ...settings, rollLoginEnabled: e.target.checked })}
                  />
                </label>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">মেইনটেন্যান্স মোড (Maintenance Mode)</span>
                    <span className="text-[11px] text-slate-500">চালু করলে শিক্ষার্থীরা রক্ষণাবেক্ষণ বিজ্ঞপ্তি দেখতে পাবে।</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.maintenanceMode)}
                    onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                  />
                </label>
                {settings.maintenanceMode && (
                  <input
                    type="text"
                    value={settings.maintenanceMessageBn || ''}
                    onChange={(e) => setSettings({ ...settings, maintenanceMessageBn: e.target.value })}
                    placeholder="মেইনটেন্যান্স বার্তা..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300"
                  />
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block font-bold mb-1">প্রাইভেসি পলিসি (Privacy Policy Bn)</label>
                <textarea
                  rows={5}
                  value={settings.privacyPolicyBn || ''}
                  onChange={(e) => setSettings({ ...settings, privacyPolicyBn: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">ব্যবহারের শর্তাবলি (Terms & Conditions Bn)</label>
                <textarea
                  rows={5}
                  value={settings.termsConditionsBn || ''}
                  onChange={(e) => setSettings({ ...settings, termsConditionsBn: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সেভ করুন'}</span>
            </button>
          </div>
        </form>
      )}

      {subTab === 'backup' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">সার্ভার ডাটাবেজ ব্যাকআপ স্ন্যাপশট</h3>
              <p className="text-xs text-slate-500">সার্ভারের ব্যবহারকারী, পরীক্ষা, সাবমিশন, নোটিশ ও কনফিগারেশন স্ন্যাপশট।</p>
            </div>
            <button
              type="button"
              onClick={handleCreateBackup}
              disabled={creatingBackup}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {creatingBackup ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileJson className="w-4 h-4" />}
              <span>{creatingBackup ? 'তৈরি হচ্ছে...' : 'নতুন ব্যাকআপ তৈরি করুন'}</span>
            </button>
          </div>

          {backups.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">এখনো কোনো সার্ভার ব্যাকআপ স্ন্যাপশট তৈরি হয়নি।</p>
          ) : (
            <div className="space-y-2">
              {backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">hasiblearn-backup-{b.id}.json</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(b.createdAt).toLocaleString('bn-BD')} • {Math.round(b.sizeBytes / 1024)} KB • ইউজার: {b.collectionsSummary?.users ?? 0}, পরীক্ষা: {b.collectionsSummary?.exams ?? 0}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadBackup(b.id)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ডাউনলোড</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'orders' && <AdminOrdersTab currentUser={user} />}
      {subTab === 'certificates' && <AdminCertificatesTab currentUser={user} onViewCertificate={onViewCertificate} />}
    </div>
  );
};
