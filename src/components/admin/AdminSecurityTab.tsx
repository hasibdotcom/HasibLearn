import React, { useState, useEffect } from 'react';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Lock,
  Check,
  X,
  FileText,
  Activity,
  Copy,
} from 'lucide-react';
import { SecurityAlert, AdminAuditLog, UserProfile } from '../../types';
import { securityAlertService } from '../../services/securityAlertService';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { PremiumSelect } from '../common/PremiumSelect';

interface AdminSecurityTabProps {
  user: UserProfile | null;
}

export const AdminSecurityTab: React.FC<AdminSecurityTabProps> = ({ user }) => {
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [subTab, setSubTab] = useState<'alerts' | 'audit_logs'>('alerts');

  // Filters
  const [searchLog, setSearchLog] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [actionSuccess, setActionSuccess] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const loadData = () => {
    setAlerts(securityAlertService.getAlerts());
    setLogs(adminService.getAuditLogs());
  };

  const copyAllSecurityReport = async () => {
    const reportText = [
      `=== Hasib Learn Security & Audit Report ===`,
      `Generated At: ${new Date().toLocaleString('bn-BD')}`,
      `Active Alerts: ${alerts.filter((a) => a.status === 'active').length}`,
      `Total Audit Logs: ${logs.length}`,
      `----------------------------------------`,
      `--- SECURITY ALERTS (${alerts.length}) ---`,
      ...alerts.map((a, i) =>
        `[${i + 1}] Level: ${a.severity.toUpperCase()} | Type: ${a.type} | Status: ${a.status}\n` +
        `Time: ${new Date(a.timestamp || Date.now()).toLocaleString('bn-BD')}\n` +
        `Title: ${a.titleBn || 'N/A'}\n` +
        `Details: ${a.descriptionBn || 'N/A'}\n`
      ),
      `----------------------------------------`,
      `--- RECENT AUDIT LOGS (${logs.slice(0, 50).length}) ---`,
      ...logs.slice(0, 50).map((l, i) =>
        `[${i + 1}] Action: ${l.action} | Admin: ${l.adminName} | Target: ${l.targetTitle || l.targetType}\n` +
        `Time: ${new Date(l.timestamp || Date.now()).toLocaleString('bn-BD')}\n` +
        `Details: ${l.detailsBn || 'N/A'}\n`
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
      setActionSuccess('সকল সিকিউরিটি অডিট রিপোর্ট ক্লিপবোর্ডে কপি করা হয়েছে!');
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      setActionSuccess('রিপোর্ট কপি করা সম্ভব হয়নি।');
    }
  };

  useEffect(() => {
    loadData();
    const unsubA = securityAlertService.subscribe(loadData);
    const unsubL = adminService.subscribe(loadData);
    return () => {
      unsubA();
      unsubL();
    };
  }, []);

  const handleResolveAlert = async (alertId: string) => {
    if (!user) return;
    try {
      await securityAlertService.resolveAlert(alertId, 'resolved', user.email || 'Admin');
      setActionSuccess('সিকিউরিটি অ্যালার্টটি সমাধান হিসেবে মার্ক করা হয়েছে।');
    } catch (err: any) {
      console.error(err);
    }
  };

  const filteredLogs = logs.filter((log) => {
    if (filterAction !== 'all' && log.action !== filterAction) return false;
    if (searchLog) {
      const q = searchLog.toLowerCase();
      const matchAdmin = (log.adminName || '').toLowerCase().includes(q);
      const matchDesc = (log.detailsBn || '').toLowerCase().includes(q);
      const matchTarget = (log.targetTitle || '').toLowerCase().includes(q);
      if (!matchAdmin && !matchDesc && !matchTarget) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-rose-600" />
              SECURITY & AUDIT CENTER
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            নিরাপত্তা নিরীক্ষা ও অপরিবর্তনীয় অডিট ট্রেইল
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            কে, কখন, কোন কন্টেন্টে কী পরিবর্তন করেছেন এবং যেকোনো অননুমোদিত অ্যাক্সেস চেষ্টার নিখুঁত রেকর্ড।
          </p>
        </div>

        {/* Sub-tab Switcher & Copy All */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="grid grid-cols-2 sm:flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
            <button
              onClick={() => setSubTab('alerts')}
              className={`px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                subTab === 'alerts'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">অ্যালার্ট ({alerts.filter((a) => a.status === 'active').length})</span>
            </button>
            <button
              onClick={() => setSubTab('audit_logs')}
              className={`px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                subTab === 'audit_logs'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">অডিট লগ ({logs.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={copyAllSecurityReport}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
            title="সকল সিকিউরিটি ও অডিট রিপোর্ট কপি করুন"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-rose-400" />}
            <span>{isCopied ? 'কপি হয়েছে!' : 'সকল রিপোর্ট কপি (Copy All Report)'}</span>
          </button>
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

      {/* 1. Security Alerts View */}
      {subTab === 'alerts' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
            <div className="p-3.5 sm:p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl">
              <span className="text-[11px] sm:text-xs font-bold text-rose-800 dark:text-rose-300">ক্রিটিক্যাল থ্রেট</span>
              <p className="text-xl sm:text-2xl font-bold text-rose-950 dark:text-rose-100 mt-0.5">
                {alerts.filter((a) => a.severity === 'critical' && a.status === 'active').length}
              </p>
            </div>
            <div className="p-3.5 sm:p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl">
              <span className="text-[11px] sm:text-xs font-bold text-amber-800 dark:text-amber-300">সতর্কতামূলক সংকেত</span>
              <p className="text-xl sm:text-2xl font-bold text-amber-950 dark:text-amber-100 mt-0.5">
                {alerts.filter((a) => a.severity === 'warning' && a.status === 'active').length}
              </p>
            </div>
            <div className="p-3.5 sm:p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl">
              <span className="text-[11px] sm:text-xs font-bold text-emerald-800 dark:text-emerald-300">সমাধানকৃত অ্যালার্ট</span>
              <p className="text-xl sm:text-2xl font-bold text-emerald-950 dark:text-emerald-100 mt-0.5">
                {alerts.filter((a) => a.status === 'resolved').length}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-xs text-slate-800 dark:text-slate-200">
              নিরাপত্তা অ্যালার্টের বিস্তারিত বিবরণ
            </div>

            {alerts.length === 0 ? (
              <div className="p-8 sm:p-12 text-center text-slate-500 text-xs sm:text-sm">
                কোনো নিরাপত্তা অ্যালার্ট নেই। সিস্টেম সম্পূর্ণ সুরক্ষিত।
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {alerts.map((alert) => {
                  const isCritical = alert.severity === 'critical';
                  const isWarning = alert.severity === 'warning';
                  return (
                    <div
                      key={alert.id}
                      className="p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span
                            className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                              isCritical
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                : isWarning
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            }`}
                          >
                            {alert.severity}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {alert.titleBn}
                          </span>
                          <span
                            className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                              alert.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                            }`}
                          >
                            {alert.status === 'resolved' ? 'Resolved' : 'Active'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                          {alert.descriptionBn}
                        </p>

                        <div className="text-[10px] sm:text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                          {alert.userEmail && <span>টার্গেট ইউজার: {alert.userEmail}</span>}
                          <span>•</span>
                          <span>সময়: {new Date(alert.timestamp).toLocaleString('bn-BD')}</span>
                          {alert.resolvedBy && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-600">সমাধানকারী: {alert.resolvedBy}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {alert.status === 'active' && (
                        <button
                          onClick={() => handleResolveAlert(alert.id)}
                          className="w-full sm:w-auto px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>সমাধান হিসেবে মার্ক করুন</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Audit Trail Logs View */}
      {subTab === 'audit_logs' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row gap-2.5 sm:gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchLog}
                onChange={(e) => setSearchLog(e.target.value)}
                placeholder="অ্যাডমিনের নাম, অ্যাকশন বা বিবরণের কীওয়ার্ড দিয়ে খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="w-full sm:w-60 shrink-0">
              <PremiumSelect
                title="অ্যাকশন টাইপ ফিল্টার"
                value={filterAction}
                onChange={(val) => setFilterAction(String(val))}
                options={[
                  { value: 'all', label: 'সকল অ্যাকশন টাইপ' },
                  { value: 'question_added', label: 'প্রশ্ন যুক্ত (Question Add)' },
                  { value: 'question_deleted', label: 'প্রশ্ন ডিলিট (Question Delete)' },
                  { value: 'user_role_changed', label: 'রোল পরিবর্তন (Role Change)' },
                  { value: 'user_status_changed', label: 'সাসপেনশন (User Status)' },
                  { value: 'settings_updated', label: 'সেটিংস পরিবর্তন (Settings)' },
                  { value: 'broadcast_sent', label: 'ব্রডকাস্ট (Broadcast)' },
                ]}
                size="sm"
                searchable={false}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-xs text-slate-800 dark:text-slate-200 flex flex-wrap justify-between items-center gap-1">
              <span>অডিট লগ তালিকা ({filteredLogs.length}টি)</span>
              <span className="text-[10px] sm:text-[11px] text-slate-500">কালানুক্রমিক বিন্যাস (সর্বশেষ প্রথমে)</span>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="p-8 sm:p-12 text-center text-slate-500 text-xs sm:text-sm">
                কোনো অডিট লগ পাওয়া যায়নি।
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {log.adminName}
                        </span>
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-mono">
                          {log.action}
                        </span>
                        <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md font-semibold uppercase">
                          {log.targetType}
                        </span>
                      </div>
                      <span className="text-[10px] sm:text-[11px] text-slate-400">
                        {new Date(log.timestamp).toLocaleString('bn-BD')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 break-words">
                      {log.detailsBn}
                    </p>

                    {log.targetTitle && (
                      <div className="text-[11px] text-slate-400 break-words">
                        টার্গেট কন্টেন্ট: <span className="font-medium text-slate-600 dark:text-slate-300">{log.targetTitle}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
