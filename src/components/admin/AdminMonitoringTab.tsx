import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Database,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Clock,
  Terminal,
  XCircle,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { AdminAuditLog, SystemMonitorEvent } from '../../types';

export const AdminMonitoringTab: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'events' | 'activity'>('events');
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<{
    backendServer: string;
    localStoreWritable: boolean;
    firestoreConfigured: boolean;
    firestoreConnected: boolean;
    uptimeSeconds: number;
    timestamp: string;
  } | null>(null);
  const [summary, setSummary] = useState<{
    totalEvents: number;
    criticalCount: number;
    errorCount: number;
    warningCount: number;
    byCategory: Record<string, number>;
  } | null>(null);
  const [events, setEvents] = useState<SystemMonitorEvent[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminAuditLog[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadMonitoringData = useCallback(async () => {
    setLoading(true);
    try {
      const [monData, logs] = await Promise.all([
        adminService.fetchSystemMonitoring(),
        adminService.fetchActivityLogs(),
      ]);
      if (monData) {
        setHealth(monData.health);
        setSummary(monData.summary);
        setEvents(monData.events || []);
      }
      setActivityLogs(logs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoringData();
  }, [loadMonitoringData]);

  const formatUptime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  const filteredEvents = events.filter((ev) => {
    if (severityFilter !== 'all' && ev.severity !== severityFilter) return false;
    if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (ev.messageBn || '').toLowerCase().includes(q) ||
        (ev.moduleName || '').toLowerCase().includes(q) ||
        (ev.endpoint || '').toLowerCase().includes(q) ||
        (ev.detail || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredActivity = activityLogs.filter((log) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (log.detailsBn || '').toLowerCase().includes(q) ||
      (log.adminName || '').toLowerCase().includes(q) ||
      (log.action || '').toLowerCase().includes(q) ||
      (log.targetTitle || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-emerald-100 text-emerald-800 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" />
              SYSTEM HEALTH & MONITORING
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            লাইভ সিস্টেম মনিটরিং ও অ্যাডমিন অ্যাক্টিভিটি লগ
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            সার্ভার হেলথ, ডাটাবেস সংযোগ, API ও অথেনটিকেশন এরর এবং অ্যাডমিন অপারেশনের রিয়েল-টাইম ট্র্যাকিং।
          </p>
        </div>

        <button
          type="button"
          onClick={loadMonitoringData}
          disabled={loading}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>রিফ্রেশ করুন</span>
        </button>
      </div>

      {/* Health Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>ব্যাকএন্ড সার্ভার</span>
            <Server className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-sm sm:text-base font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{health?.backendServer === 'healthy' ? 'সচল (Healthy)' : loading ? 'যাচাই চলছে...' : 'অফলাইন'}</span>
          </p>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            আপটাইম: {health ? formatUptime(health.uptimeSeconds) : '—'}
          </span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>ডাটাবেস (Firestore)</span>
            <Database className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">
            {health?.firestoreConnected
              ? 'Firestore সংযুক্ত'
              : health?.localStoreWritable
                ? 'লোকাল JSON স্টোর সক্রিয়'
                : 'সংযোগ বিচ্ছিন্ন'}
          </p>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            কনফিগার্ড: {health?.firestoreConfigured ? 'হ্যাঁ' : 'না'}
          </span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>এরর ও সতর্কতা</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-sm sm:text-base font-bold text-rose-600 mt-1">
            {(summary?.criticalCount || 0) + (summary?.errorCount || 0)} টি এরর
          </p>
          <span className="text-[10px] text-amber-600 font-semibold block mt-0.5">
            সতর্কতা (Warning): {summary?.warningCount || 0} টি
          </span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>মোট ট্র্যাকড ইভেন্ট</span>
            <Terminal className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">
            {summary?.totalEvents ?? events.length} টি
          </p>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            অ্যাক্টিভিটি লগ: {activityLogs.length} টি
          </span>
        </div>
      </div>

      {/* Subtabs & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('events')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                activeSubTab === 'events'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              মনিটরিং ও এরর লগ ({events.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('activity')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                activeSubTab === 'activity'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              অ্যাডমিন অ্যাক্টিভিটি লগ ({activityLogs.length})
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="লগ খুঁজুন..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
            />
          </div>
        </div>

        {activeSubTab === 'events' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="font-bold text-slate-500">গুরুত্ব:</span>
            {(['all', 'critical', 'error', 'warning', 'info'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize cursor-pointer ${
                  severityFilter === sev ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {sev === 'all' ? 'সকল' : sev}
              </button>
            ))}

            <span className="font-bold text-slate-500 ml-2">ক্যাটাগরি:</span>
            {(['all', 'api', 'auth', 'exam', 'teacher_app', 'client', 'system'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  categoryFilter === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {cat === 'all' ? 'সকল' : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Events List */}
      {activeSubTab === 'events' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
          {filteredEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              নির্বাচিত ফিল্টারে কোনো সিস্টেম ইভেন্ট বা এরর পাওয়া যায়নি।
            </div>
          ) : (
            filteredEvents.map((ev) => (
              <div
                key={ev.id}
                className={`p-3 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  ev.severity === 'critical' || ev.severity === 'error'
                    ? 'bg-rose-50/70 border-rose-200'
                    : ev.severity === 'warning'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                        ev.severity === 'critical' || ev.severity === 'error'
                          ? 'bg-rose-600 text-white'
                          : ev.severity === 'warning'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-700 text-white'
                      }`}
                    >
                      {ev.severity}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                      {ev.category} • {ev.moduleName}
                    </span>
                    {ev.statusCode && (
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-bold font-english">
                        HTTP {ev.statusCode}
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-slate-900 break-words">{ev.messageBn}</p>
                  {(ev.endpoint || ev.detail) && (
                    <p className="text-[11px] text-slate-600 font-english break-all">
                      {ev.endpoint ? `${ev.endpoint} ` : ''}
                      {ev.detail ? `— ${ev.detail}` : ''}
                    </p>
                  )}
                </div>

                <div className="text-[10px] text-slate-500 shrink-0 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{new Date(ev.timestamp).toLocaleString('bn-BD')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
          {filteredActivity.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              কোনো অ্যাডমিন অ্যাক্টিভিটি লগ পাওয়া যায়নি।
            </div>
          ) : (
            filteredActivity.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold uppercase">
                      {log.action}
                    </span>
                    {log.targetTitle && (
                      <span className="text-[11px] font-bold text-slate-700 truncate">
                        {log.targetTitle}
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-slate-900 break-words">{log.detailsBn}</p>
                  <p className="text-[10px] text-slate-500">
                    সম্পাদনকারী: {log.adminName}
                  </p>
                </div>
                <span className="text-[10px] text-slate-500 shrink-0">
                  {new Date(log.timestamp).toLocaleString('bn-BD')}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
