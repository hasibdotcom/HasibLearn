import React, { useState, useEffect } from 'react';
import {
  Users,
  Shield,
  Search,
  CheckCircle,
  XCircle,
  Plus,
  Edit2,
  Trash2,
  Lock,
  Unlock,
  AlertCircle,
  Check,
  X,
  UserCheck,
  UserX,
  Activity,
  HelpCircle,
  PlayCircle,
  FileText,
  BookOpen,
  Layers,
  ListTree,
  GraduationCap,
  Award,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  UserProfile,
  TeamMember,
  TeamPermissionKey,
} from '../../types';
import {
  teamPermissionService,
  TEAM_PERMISSION_GROUPS,
  OWNER_EMAIL,
} from '../../services/teamPermissionService';
import { securityAlertService } from '../../services/securityAlertService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminTeamTabProps {
  user: UserProfile | null;
}

export const AdminTeamTab: React.FC<AdminTeamTabProps> = ({ user }) => {
  const isOwner = teamPermissionService.isOwner(user);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchedUser, setSearchedUser] = useState<Partial<UserProfile> | null>(null);

  // Selected permissions for adding / editing
  const [selectedPermissions, setSelectedPermissions] = useState<TeamPermissionKey[]>([
    'question_view',
    'question_add',
    'question_edit',
    'answer_edit',
    'explanation_add',
    'explanation_edit',
    'video_view',
    'video_add',
    'note_add',
  ]);

  // Modal for editing existing member
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const updateList = () => {
      setTeamMembers(teamPermissionService.getTeamMembers());
    };
    updateList();
    const unsub = teamPermissionService.subscribe(updateList);
    return () => unsub();
  }, []);

  // Security alert if non-owner reaches here
  useEffect(() => {
    if (user && !isOwner) {
      securityAlertService.logSecurityAlert({
        type: 'unauthorized_admin_route_attempt',
        severity: 'critical',
        titleBn: 'টিম মেম্বার কন্ট্রোল প্যানেলে অননুমোদিত অ্যাক্সেস প্রচেষ্টা',
        descriptionBn: `ব্যবহারকারী ${user.email} (ID: ${user.id}) Owner-Only টিম পারমিশন প্যানেল খোলার চেষ্টা করেছিল।`,
        userEmail: user.email,
        userId: user.id,
      });
    }
  }, [user, isOwner]);

  if (!isOwner) {
    return (
      <div className="p-8 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl text-center space-y-4">
        <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-rose-900 dark:text-rose-200">
          টিম মেম্বার কন্ট্রোল প্যানেল শুধুমাত্র Owner-এর জন্য সংরক্ষিত
        </h2>
        <p className="text-sm text-rose-700 dark:text-rose-300 max-w-lg mx-auto">
          নিরাপত্তা নীতি অনুসারে Hasib Learn-এর টিম মেম্বারদের পারমিশন তৈরি, পরিবর্তন বা বাতিল করার অধিকার শুধুমাত্র প্রধান ওনার একাউন্টের ({OWNER_EMAIL}) রয়েছে।
        </p>
      </div>
    );
  }

  const handleSearchUser = async () => {
    setSearchError('');
    setActionSuccess('');
    setActionError('');
    setSearchedUser(null);

    const clean = searchEmail.trim();
    if (!clean) {
      setSearchError('অনুগ্রহ করে প্রার্থীর ইমেইল এড্রেস লিখুন।');
      return;
    }

    setSearchLoading(true);
    try {
      const res = await teamPermissionService.findRegisteredUserByEmail(clean);
      if (res.user) {
        setSearchedUser(res.user);
        if (res.message) {
          setActionSuccess(res.message);
        }
      } else {
        setSearchError(res.message || 'ব্যবহারকারী পাওয়া যায়নি।');
      }
    } catch (err: any) {
      setSearchError(err.message || 'সার্চ করতে সমস্যা হয়েছে।');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleTogglePermission = (key: TeamPermissionKey) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSelectAllGroup = (groupKeys: TeamPermissionKey[]) => {
    const allSelected = groupKeys.every((k) => selectedPermissions.includes(k));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((k) => !groupKeys.includes(k)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...groupKeys])));
    }
  };

  const handleAddMemberSubmit = async () => {
    if (!searchedUser || !user) return;
    if (selectedPermissions.length === 0) {
      setActionError('অনুগ্রহ করে কমপক্ষে একটি পারমিশন সিলেক্ট করুন।');
      return;
    }

    try {
      setActionError('');
      await teamPermissionService.addTeamMember(searchedUser, selectedPermissions, user);
      setActionSuccess(`সাফল্যের সাথে ${searchedUser.name} কে টিম মেম্বার হিসেবে যুক্ত করা হয়েছে।`);
      setSearchedUser(null);
      setSearchEmail('');
    } catch (err: any) {
      setActionError(err.message || 'টিম মেম্বার যুক্ত করতে ব্যর্থ হয়েছে।');
    }
  };

  const handleSaveEditedPermissions = async () => {
    if (!editingMember || !user) return;
    try {
      setActionError('');
      await teamPermissionService.updateMemberPermissions(
        editingMember.id,
        selectedPermissions,
        user
      );
      setActionSuccess(`টিম মেম্বার ${editingMember.name}-এর পারমিশন সফলভাবে আপডেট করা হয়েছে।`);
      setEditingMember(null);
    } catch (err: any) {
      setActionError(err.message || 'পারমিশন আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  const handleToggleStatus = async (member: TeamMember) => {
    if (!user) return;
    try {
      const updated = await teamPermissionService.toggleMemberStatus(member.id, user);
      setActionSuccess(
        `${member.name}-এর এক্সেস স্ট্যাটাস ${updated.status === 'active' ? 'সক্রিয়' : 'স্থগিত'} করা হয়েছে।`
      );
    } catch (err: any) {
      setActionError(err.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।');
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (!user) return;
    if (
      !window.confirm(
        `আপনি কি নিশ্চিত যে ${member.name} (${member.email})-এর টিম এক্সেস সম্পূর্ণ প্রত্যাহার করতে চান? (তার সাধারণ শিক্ষার্থী একাউন্ট ও ডাটা সংরক্ষিত থাকবে)`
      )
    ) {
      return;
    }

    try {
      await teamPermissionService.removeTeamMember(member.id, user);
      setActionSuccess(`${member.name}-এর টিম এক্সেস সফলভাবে প্রত্যাহার করা হয়েছে।`);
    } catch (err: any) {
      setActionError(err.message || 'মেম্বার রিমুভ করতে সমস্যা হয়েছে।');
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                OWNER ONLY CONTROLS
              </span>
              <span className="text-xs text-slate-500">
                একমাত্র ওনার: {OWNER_EMAIL}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              টিম মেম্বার ও গ্র্যানুলার পারমিশন এক্সেস সেন্টার
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              যেকোনো নিবন্ধিত ব্যবহারকারীকে প্রশ্ন ব্যাংক, ভিডিও ক্লাস, হ্যান্ডনোট, সিলেবাস ও পরীক্ষার সুনির্দিষ্ট অধিকার অর্পণ করুন।
            </p>
          </div>
        </div>

        {/* Global Action Messages */}
        {actionSuccess && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 1. Add New Team Member Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              নতুন টিম মেম্বার যুক্ত করুন
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              প্রথমে ব্যবহারকারীর ইমেইল দিয়ে সার্চ করে ভেরিফাই করুন, তারপর পারমিশন নির্ধারণ করুন।
            </p>
          </div>
        </div>

        {/* Email Search Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="email"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchUser()}
              placeholder="নিবন্ধিত ব্যবহারকারীর ইমেইল লিখুন..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={handleSearchUser}
            disabled={searchLoading}
            className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            {searchLoading ? 'সার্চ হচ্ছে...' : 'ইউজার ভেরিফাই করুন'}
          </button>
        </div>

        {searchError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{searchError}</span>
          </p>
        )}

        {/* Candidate Found Card */}
        {searchedUser && (
          <div className="p-3.5 sm:p-5 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 rounded-xl sm:rounded-2xl space-y-4 sm:space-y-5 animate-in fade-in">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {searchedUser.avatarUrl ? (
                  <img
                    src={searchedUser.avatarUrl}
                    alt={searchedUser.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-indigo-300 dark:border-indigo-700 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-base border-2 border-indigo-300 dark:border-indigo-700 shrink-0">
                    {(searchedUser.name || 'স').trim().charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                      {searchedUser.name}
                    </h4>
                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle className="w-3 h-3" />
                      ভেরিফাইড
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    {searchedUser.email} {searchedUser.phone ? `• ${searchedUser.phone}` : ''}
                  </p>
                </div>
              </div>

              <div className="text-xs text-slate-500 shrink-0">
                সিলেক্টেড: <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedPermissions.length}টি</span>
              </div>
            </div>

            {/* Permission Selector Matrix */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  পারমিশন তালিকা নির্ধারণ করুন:
                </span>
                <div className="flex gap-2 text-xs">
                  <button
                    onClick={() => {
                      const allKeys: TeamPermissionKey[] = TEAM_PERMISSION_GROUPS.flatMap((g) =>
                        g.permissions.map((p) => p.key)
                      );
                      setSelectedPermissions(allKeys);
                    }}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
                  >
                    সবগুলো নির্বাচন
                  </button>
                  <span className="text-slate-400">|</span>
                  <button
                    onClick={() => setSelectedPermissions([])}
                    className="text-slate-500 hover:underline cursor-pointer"
                  >
                    সব মুছুন
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {TEAM_PERMISSION_GROUPS.map((group) => {
                  const groupKeys = group.permissions.map((p) => p.key);
                  const isAllInGroup = groupKeys.every((k) => selectedPermissions.includes(k));
                  const selectedInGroupCount = groupKeys.filter((k) =>
                    selectedPermissions.includes(k)
                  ).length;

                  return (
                    <div
                      key={group.id}
                      className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            {group.titleBn}
                          </span>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md text-slate-600 dark:text-slate-400 shrink-0">
                            {selectedInGroupCount}/{groupKeys.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectAllGroup(groupKeys)}
                          className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer shrink-0"
                        >
                          {isAllInGroup ? 'Deselect' : 'All'}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {group.permissions.map((perm) => {
                          const isChecked = selectedPermissions.includes(perm.key);
                          return (
                            <label
                              key={perm.key}
                              className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleTogglePermission(perm.key)}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-medium truncate">{perm.labelBn}</div>
                                <div className="text-[10px] text-slate-400 line-clamp-1">
                                  {perm.descriptionBn}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Confirm Add Button */}
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
              <button
                onClick={() => setSearchedUser(null)}
                className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 cursor-pointer text-center"
              >
                বাতিল করুন
              </button>
              <button
                onClick={handleAddMemberSubmit}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>টিম মেম্বার হিসেবে সংরক্ষণ করুন</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Existing Team Members List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>বর্তমান টিম মেম্বারদের তালিকা ({teamMembers.length} জন)</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              সদস্যদের পারমিশন সম্পাদনা, সাময়িক নিষ্ক্রিয় বা অ্যাক্সেস অপসারণ করুন।
            </p>
          </div>
        </div>

        {teamMembers.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
            বর্তমানে কোনো টিম মেম্বার যুক্ত নেই। উপরের সার্চ বক্স থেকে নতুন সদস্য যুক্ত করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className={`p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all ${
                  member.status === 'active'
                    ? 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-dashed border-slate-300 dark:border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-base border border-slate-200 dark:border-slate-700 shrink-0">
                        {(member.name || 'স').trim().charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {member.name}
                        </h4>
                        <span
                          className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                            member.status === 'active'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {member.status === 'active' ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 truncate">
                        {member.email}
                      </p>
                      {member.phoneNumber && (
                        <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">{member.phoneNumber}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setEditingMember(member);
                        setSelectedPermissions([...member.permissions]);
                      }}
                      title="পারমিশন সম্পাদনা"
                      className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleStatus(member)}
                      title={member.status === 'active' ? 'সাময়িক স্থগিত করুন' : 'পুনরায় সক্রিয় করুন'}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        member.status === 'active'
                          ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                          : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                      }`}
                    >
                      {member.status === 'active' ? <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                    </button>
                    <button
                      onClick={() => handleRemoveMember(member)}
                      title="টিম এক্সেস সম্পূর্ণ প্রত্যাহার"
                      className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>
                </div>

                {/* Member Permissions Summary */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500">
                    <span>সক্রিয় পারমিশন:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {member.permissions.length}টি অধিকার
                    </span>
                  </div>

                  {/* Badges preview */}
                  <div className="flex flex-wrap gap-1">
                    {member.permissions.slice(0, 5).map((pKey) => (
                      <span
                        key={pKey}
                        className="text-[9px] sm:text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded-md font-medium"
                      >
                        {pKey.replace('_', ' ')}
                      </span>
                    ))}
                    {member.permissions.length > 5 && (
                      <span className="text-[9px] sm:text-[10px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-md font-semibold">
                        +{member.permissions.length - 5} আরও
                      </span>
                    )}
                  </div>

                  {/* Activity history note */}
                  <div className="text-[10px] sm:text-[11px] text-slate-400 flex items-center justify-between pt-0.5">
                    <span>যুক্ত: {new Date(member.addedAt).toLocaleDateString('bn-BD')}</span>
                    {member.lastAction && (
                      <span className="truncate max-w-[120px] sm:max-w-[150px]" title={member.lastAction}>
                        {member.lastAction}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Edit Permissions Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        {editingMember && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-3xl w-full max-w-4xl max-h-full overflow-y-auto overscroll-contain p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Edit2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    পারমিশন সম্পাদনা: {editingMember.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 truncate">{editingMember.email}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Groups */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {TEAM_PERMISSION_GROUPS.map((group) => {
                const groupKeys = group.permissions.map((p) => p.key);
                const isAllInGroup = groupKeys.every((k) => selectedPermissions.includes(k));
                const selectedInGroupCount = groupKeys.filter((k) =>
                  selectedPermissions.includes(k)
                ).length;

                return (
                  <div
                    key={group.id}
                    className="p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {group.titleBn} ({selectedInGroupCount}/{groupKeys.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectAllGroup(groupKeys)}
                        className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer shrink-0"
                      >
                        {isAllInGroup ? 'Deselect' : 'All'}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {group.permissions.map((perm) => {
                        const isChecked = selectedPermissions.includes(perm.key);
                        return (
                          <label
                            key={perm.key}
                            className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleTogglePermission(perm.key)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-medium truncate">{perm.labelBn}</div>
                              <div className="text-[10px] text-slate-400 line-clamp-1">
                                {perm.descriptionBn}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setEditingMember(null)}
                className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer text-center"
              >
                বাতিল
              </button>
              <button
                onClick={handleSaveEditedPermissions}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer text-center"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>পারমিশন সংরক্ষণ করুন</span>
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
