import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Activity,
  Trash2,
  Users,
  Plus,
  CheckCircle,
  AlertTriangle,
  X,
  RefreshCw,
  LogOut,
  Power,
} from 'lucide-react';
import { AdminRolePreset, UserProfile } from '../../types';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { AdminSecurityTab } from './AdminSecurityTab';
import { AdminMonitoringTab } from './AdminMonitoringTab';
import { AdminTrashTab } from './AdminTrashTab';

interface AdminSecurityRbacTabProps {
  user: UserProfile | null;
  initialSubTab?: 'rbac' | 'sessions' | 'audit' | 'monitoring' | 'trash';
}

const PRESET_LABELS: Record<AdminRolePreset, string> = {
  super_admin: 'Super Admin (সকল ক্ষমতা)',
  admin: 'Admin (সাধারণ অ্যাডমিন)',
  moderator: 'Moderator (রিভিউ ও সাপোর্ট)',
  content_manager: 'Content Manager (কনটেন্ট ও প্রশ্ন)',
};

export const AdminSecurityRbacTab: React.FC<AdminSecurityRbacTabProps> = ({ user, initialSubTab = 'rbac' }) => {
  const isOwner = teamPermissionService.isOwner(user);
  const [subTab, setSubTab] = useState<'rbac' | 'sessions' | 'audit' | 'monitoring' | 'trash'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // RBAC state
  const [members, setMembers] = useState<any[]>([]);
  const [presets, setPresets] = useState<Record<string, string[]>>({});
  const [newEmail, setNewEmail] = useState('');
  const [newPreset, setNewPreset] = useState<AdminRolePreset>('moderator');
  const [savingRbac, setSavingRbac] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState<any[]>([]);
  const [revokedMap, setRevokedMap] = useState<Record<string, number>>({});
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  const loadRbac = async () => {
    try {
      const res = await adminService.fetchRbacMembers();
      setMembers(res.members || []);
      setPresets(res.presets || {});
    } catch {}
  };

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await adminService.fetchSecuritySessions();
      setSessions(res.sessions || []);
      setRevokedMap(res.revokedBeforeByUid || {});
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadRbac();
    loadSessions();
  }, []);

  const handleAssignRbacMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setSavingRbac(true);
    setFeedback({});
    try {
      const permissions = presets[newPreset] || [];
      await adminService.saveRbacMember({
        email: newEmail.trim(),
        rolePreset: newPreset,
        permissions,
      });
      setNewEmail('');
      setFeedback({ ok: 'টিম সদস্যের রোল ও পারমিশন সফলভাবে সার্ভার RBAC-তে যুক্ত হয়েছে।' });
      await loadRbac();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'RBAC সদস্য যুক্ত করা যায়নি।' });
    } finally {
      setSavingRbac(false);
    }
  };

  const handleToggleMember = async (id: string) => {
    try {
      await adminService.toggleRbacMemberStatus(id);
      await loadRbac();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' });
    }
  };

  const handleRemoveMember = async (id: string) => {
    if (!window.confirm('এই সদস্যের অ্যাডমিন টিম অ্যাক্সেস প্রত্যাহার করবেন?')) return;
    try {
      await adminService.removeRbacMember(id);
      setFeedback({ ok: 'সদস্যের টিম অ্যাক্সেস প্রত্যাহার হয়েছে।' });
      await loadRbac();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'অপসারণ ব্যর্থ হয়েছে।' });
    }
  };

  const handleRevokeUserTokens = async (uid: string) => {
    if (!window.confirm('এই ব্যবহারকারীর সকল সক্রিয় টোকেন বাতিল (Force Logout) করবেন?')) return;
    try {
      await adminService.revokeUserSessions(uid);
      setFeedback({ ok: 'সকল সক্রিয় সেশন টোকেন বাতিল করা হয়েছে।' });
      await loadSessions();
    } catch (err: any) {
      setFeedback({ err: err?.message || 'সেশন বাতিল ব্যর্থ হয়েছে।' });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Sub-Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              অ্যাডমিন RBAC, সিকিউরিটি, অডিট ও রিসাইকেল বিন
            </h2>
            <p className="text-[11px] text-slate-500">সার্ভার-এনফোর্সড পারমিশন, সেশন রিভোকেশন ও রিসাইকেল বিন</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'rbac', label: 'রোল ও পারমিশন (RBAC)', icon: Users },
            { id: 'sessions', label: 'লগইন হিস্ট্রি ও সেশন', icon: KeyRound },
            { id: 'audit', label: 'অডিট লগ ও অ্যালার্ট', icon: ShieldCheck },
            { id: 'monitoring', label: 'সিস্টেম হেলথ', icon: Activity },
            { id: 'trash', label: 'রিসাইকেল বিন', icon: Trash2 },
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

      {subTab === 'rbac' && (
        <div className="space-y-4">
          {isOwner && (
            <form
              onSubmit={handleAssignRbacMember}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 text-xs"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                নতুন অ্যাডমিন/মডারেটর যুক্ত বা আপডেট করুন (Server Enforced)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="নিবন্ধিত ব্যবহারকারীর ইমেইল..."
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
                <select
                  value={newPreset}
                  onChange={(e) => setNewPreset(e.target.value as AdminRolePreset)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  {(Object.keys(PRESET_LABELS) as AdminRolePreset[]).map((k) => (
                    <option key={k} value={k}>{PRESET_LABELS[k]}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={savingRbac}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingRbac ? 'সংরক্ষণ হচ্ছে...' : 'রোল বরাদ্দ করুন'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">সদস্য</th>
                    <th className="py-3 px-3">রোল প্রিসেট</th>
                    <th className="py-3 px-3">পারমিশন সংখ্যা</th>
                    <th className="py-3 px-3">স্ট্যাটাস</th>
                    {isOwner && <th className="py-3 px-4 text-right">নিয়ন্ত্রণ</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={isOwner ? 5 : 4} className="py-8 text-center text-slate-400">
                        এখনো কোনো অতিরিক্ত অ্যাডমিন বা মডারেটর যুক্ত করা হয়নি।
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">{m.name}</p>
                          <span className="text-[11px] text-slate-500">{m.email}</span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-indigo-600">
                          {PRESET_LABELS[m.rolePreset as AdminRolePreset] || m.rolePreset}
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          {(m.permissions || []).includes('*') ? 'All (*)' : `${(m.permissions || []).length} টি`}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              m.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        {isOwner && (
                          <td className="py-3 px-4 text-right space-x-1">
                            <button
                              type="button"
                              onClick={() => handleToggleMember(m.id)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer"
                              title="সক্রিয়/নিষ্ক্রিয় করুন"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                              title="অপসারণ করুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'sessions' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold">সাম্প্রতিক লগইন হিস্ট্রি ও সেশন নিয়ন্ত্রণ</span>
            <button type="button" onClick={loadSessions} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSessions ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">ব্যবহারকারী</th>
                  <th className="py-3 px-3">ভূমিকা</th>
                  <th className="py-3 px-3">লগইন সময়</th>
                  <th className="py-3 px-4 text-right">সেশন অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-slate-400">এখনো কোনো লগইন সেশন রেকর্ড হয়নি।</td></tr>
                ) : (
                  sessions.map((s) => {
                    const revokedAt = revokedMap[s.userId];
                    const isRevoked = revokedAt && new Date(s.createdAt).getTime() < revokedAt;
                    return (
                      <tr key={s.id}>
                        <td className="py-3 px-4">
                          <p className="font-bold">{s.email || s.userId}</p>
                          <span className="text-[10px] text-slate-400 font-mono">{s.userId}</span>
                        </td>
                        <td className="py-3 px-3 uppercase text-[10px] font-bold">{s.role}</td>
                        <td className="py-3 px-3 text-slate-500">
                          {new Date(s.createdAt).toLocaleString('bn-BD')}
                          {isRevoked && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-bold">
                              Revoked
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isOwner && s.userId !== user?.uid && (
                            <button
                              type="button"
                              onClick={() => handleRevokeUserTokens(s.userId)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>সেশন বাতিল</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'audit' && <AdminSecurityTab user={user} />}
      {subTab === 'monitoring' && <AdminMonitoringTab />}
      {subTab === 'trash' && <AdminTrashTab user={user} />}
    </div>
  );
};
