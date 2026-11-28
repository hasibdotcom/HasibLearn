import React, { useState } from 'react';
import {
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Shield,
  Lock,
  Database,
  FileJson,
  Sliders,
  Check,
  X,
  Server,
  Zap,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { backupService } from '../../services/backupService';
import { teamPermissionService, OWNER_EMAIL } from '../../services/teamPermissionService';

interface AdminBackupSettingsTabProps {
  user: UserProfile | null;
}

export const AdminBackupSettingsTab: React.FC<AdminBackupSettingsTabProps> = ({ user }) => {
  const isOwner = teamPermissionService.isOwner(user);

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Maintenance mode state
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState(
    'Hasib Learn প্ল্যাটফর্মে সিস্টেম আপগ্রেড চলছে। সাময়িক অসুবিধার জন্য আন্তরিকভাবে দুঃখিত।'
  );

  const handleExportBackup = async () => {
    if (!user) return;
    setExporting(true);
    setActionSuccess('');
    setActionError('');
    try {
      await backupService.exportAndDownloadBackup(user);
      setActionSuccess('সম্পূর্ণ ডাটাবেজ ব্যাকআপ JSON ফাইল সফলভাবে তৈরি ও ডাউনলোড হয়েছে।');
    } catch (err: any) {
      setActionError(err.message || 'ব্যাকআপ রপ্তানি ব্যর্থ হয়েছে।');
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!isOwner) {
      setActionError('শুধুমাত্র ওনার (Owner) ব্যাকআপ ডাটা রিস্টোর করতে পারবেন।');
      return;
    }

    if (
      !window.confirm(
        'সতর্কতা: ব্যাকআপ রিস্টোর করলে বর্তমান ডাটাবেজের সাথে ব্যাকআপ ডাটা সিনক্রোনাইজ হবে। আপনি কি নিশ্চিত?'
      )
    ) {
      return;
    }

    setRestoring(true);
    setActionSuccess('');
    setActionError('');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const result = await backupService.restoreDatabaseFromSnapshot(text, user);
        setActionSuccess(
          `ডাটাবেজ রিস্টোর সফল! (প্রশ্ন: ${result.imported.questions}টি, বিষয়: ${result.imported.subjects}টি, পরীক্ষা: ${result.imported.exams}টি)`
        );
      } catch (err: any) {
        setActionError(err.message || 'ব্যাকআপ ফাইলটি অকার্যকর বা ত্রুটিযুক্ত।');
      } finally {
        setRestoring(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-indigo-600" />
              BACKUP & SYSTEM CONTROLS
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            ডাটাবেজ ব্যাকআপ, রিস্টোর ও সিস্টেম সেটিংস
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            প্ল্যাটফর্মের সকল প্রশ্ন ব্যাংক, সিলেবাস, পরীক্ষা ও টিম মেম্বারদের সম্পূর্ণ ডাটার তাৎক্ষণিক JSON স্ন্যাপশট সংরক্ষণ।
          </p>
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

      {/* 2-Column Grid: Backup & Restore */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* 1. Export Backup Card */}
        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 sm:space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                ডাটাবেজ স্ন্যাপশট এক্সপোর্ট
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500">
                এক ক্লিকে সম্পূর্ণ সিস্টেমের অফলাইন ব্যাকআপ ডাউনলোড
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            এই ফিচারটি আপনার অ্যাপের প্রশ্ন ব্যাংক, বিষয়ভিত্তিক সিলেবাস, মডেল টেস্ট, শিক্ষক প্রোফাইল, ইউজার সেটিংস এবং রিসাইকেল বিনের একটি এনক্রিপ্টেড JSON ফাইল তৈরি করে ব্রাউজারে স্বয়ংক্রিয় ডাউনলোড করবে।
          </p>

          <button
            onClick={handleExportBackup}
            disabled={exporting}
            className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer text-center"
          >
            {exporting ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : <FileJson className="w-4 h-4 shrink-0" />}
            <span className="truncate">{exporting ? 'স্ন্যাপশট তৈরি হচ্ছে...' : 'সম্পূর্ণ ব্যাকআপ (JSON) ডাউনলোড'}</span>
          </button>
        </div>

        {/* 2. Import & Restore Backup Card */}
        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 sm:space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  ডাটাবেজ রিস্টোর (Restore)
                </h3>
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full">
                  Owner Only
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500">
                সংরক্ষিত JSON ব্যাকআপ ফাইল থেকে ডাটা পুনরুদ্ধার
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            পূর্বে ডাউনলোড করা <code className="text-indigo-600 font-mono text-[11px]">hasiblearn-backup-*.json</code> ফাইল আপলোড করে সম্পূর্ণ ডাটাবেজ সিস্টেম পূর্বাবস্থায় ফিরিয়ে আনুন।
          </p>

          {isOwner ? (
            <label className="w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer text-center">
              {restoring ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : <Upload className="w-4 h-4 shrink-0" />}
              <span className="truncate">{restoring ? 'ডাটা রিস্টোর হচ্ছে...' : 'JSON ব্যাকআপ ফাইল আপলোড'}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                disabled={restoring}
                className="hidden"
              />
            </label>
          ) : (
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs text-slate-500 flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>ব্যাকআপ রিস্টোরের ক্ষমতা শুধুমাত্র প্রধান ওনার ({OWNER_EMAIL})-এর জন্য সীমাবদ্ধ।</span>
            </div>
          )}
        </div>
      </div>

      {/* System Settings & Maintenance Mode */}
      <div className="p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 sm:space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Sliders className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            প্ল্যাটফর্ম সিস্টেম কনফিগারেশন
          </h3>
        </div>

        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl gap-3">
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                মেইনটেন্যান্স মোড (Maintenance Mode)
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-500">
                চালু করলে শিক্ষার্থীরা রক্ষণাবেক্ষণ ব্যানার দেখতে পাবে এবং সাময়িক পরীক্ষা স্থগিত থাকবে।
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {maintenanceMode && (
            <div className="space-y-2 p-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-xl">
              <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200">
                মেইনটেন্যান্স বার্তা (শিক্ষার্থীদের জন্য প্রদর্শিত হবে):
              </label>
              <input
                type="text"
                value={maintenanceMsg}
                onChange={(e) => setMaintenanceMsg(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-2.5 sm:gap-3 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="break-all sm:break-normal text-[11px] sm:text-xs">Hasib Learn Core v3.2.0-production (Node & Express + Vite + Firestore RBAC)</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-[11px] sm:text-xs">Gemini 2.5 Pro AI Engine Connected</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
