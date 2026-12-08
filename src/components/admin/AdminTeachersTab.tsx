import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  Mail,
  Phone,
  BookOpen,
  Award,
  Check,
  X,
  FileCheck,
  Clock,
  UserCheck,
  UserX,
  Shield,
  Eye,
  Zap,
  RotateCcw,
  FileText,
} from 'lucide-react';
import { TeacherProfile, UserProfile, Exam } from '../../types';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { teacherApplicationService, TeacherApplication } from '../../services/teacherApplicationService';
import { examService } from '../../services/examService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminTeachersTabProps {
  currentUser: UserProfile | null;
}

export const AdminTeachersTab: React.FC<AdminTeachersTabProps> = ({ currentUser }) => {
  const [activeSubTab, setActiveSubTab] = useState<'applications' | 'accounts' | 'directory'>('applications');
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [teacherAccounts, setTeacherAccounts] = useState<UserProfile[]>([]);
  const [teacherExams, setTeacherExams] = useState<Exam[]>([]);
  const [applications, setApplications] = useState<TeacherApplication[]>([]);
  const [appFilter, setAppFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [reviewingApp, setReviewingApp] = useState<TeacherApplication | null>(null);
  const [adminFeedback, setAdminFeedback] = useState('');
  const [inspectingTeacherUser, setInspectingTeacherUser] = useState<UserProfile | null>(null);
  const [permissionBusyId, setPermissionBusyId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    titleBn: '',
    institutionBn: '',
    bioBn: '',
    subjectsBn: 'পদার্থবিজ্ঞান, উচ্চতর গণিত',
    avatarUrl: '',
    email: '',
    phone: '',
    specializationBn: '',
  });

  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = () => {
    setTeachers(adminService.getAllTeachers());
    setApplications(teacherApplicationService.getApplications());
    const allUsers = adminService.getAllStudents();
    setTeacherAccounts(
      allUsers.filter(
        (u) =>
          u.role === 'teacher' ||
          u.teacherStatus === 'suspended' ||
          u.teacherStatus === 'revoked'
      )
    );
    setTeacherExams(examService.getAllExams('admin'));
  };

  useEffect(() => {
    loadData();
    Promise.all([
      teacherApplicationService.fetchAllForAdmin(),
      adminService.syncUsersFromBackend(),
      examService.syncAdminExamsFromBackend(),
    ])
      .then(() => loadData())
      .catch(() => {});

    const unsubApps = teacherApplicationService.subscribe(loadData);
    const unsubAdmin = adminService.subscribe(loadData);
    const unsubExam = examService.subscribe(loadData);
    return () => {
      unsubApps();
      unsubAdmin();
      unsubExam();
    };
  }, []);

  const handleApproveApp = async (appId: string, feedbackOverride?: string) => {
    if (!currentUser) return;
    setActionError('');
    try {
      const res = await teacherApplicationService.approveApplication(
        appId,
        currentUser,
        (feedbackOverride ?? adminFeedback).trim() || undefined
      );
      setActionSuccess(res.message);
      setReviewingApp(null);
      setAdminFeedback('');
      await adminService.syncUsersFromBackend().catch(() => {});
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'অনুমোদন ব্যর্থ হয়েছে।');
    }
  };

  const handleRejectApp = async (appId: string, feedbackOverride?: string) => {
    if (!currentUser) return;
    setActionError('');
    try {
      const res = await teacherApplicationService.rejectApplication(
        appId,
        currentUser,
        (feedbackOverride ?? adminFeedback).trim() || undefined
      );
      setActionSuccess(res.message);
      setReviewingApp(null);
      setAdminFeedback('');
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'প্রত্যাখ্যান ব্যর্থ হয়েছে।');
    }
  };

  const handleManageTeacherPermission = async (
    targetUser: UserProfile,
    action: 'suspend' | 'activate' | 'revoke' | 'restore' | 'enable_direct_publish' | 'disable_direct_publish'
  ) => {
    const uid = targetUser.uid || targetUser.id;
    setPermissionBusyId(uid);
    setActionError('');
    try {
      const res = await adminService.manageTeacherPermission(uid, action);
      setActionSuccess(res.message || 'শিক্ষকের অনুমতি সফলভাবে হালনাগাদ হয়েছে।');
      if (res.user && inspectingTeacherUser && (inspectingTeacherUser.uid || inspectingTeacherUser.id) === uid) {
        setInspectingTeacherUser({ ...inspectingTeacherUser, ...res.user });
      }
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'শিক্ষকের অনুমতি পরিবর্তনে সমস্যা হয়েছে।');
    } finally {
      setPermissionBusyId(null);
    }
  };

  const handleInlineExamReview = async (examId: string, action: 'approve' | 'reject' | 'publish' | 'unpublish') => {
    try {
      await examService.reviewExamByAdminAsync(examId, action);
      setActionSuccess('পরীক্ষার অনুমোদন/প্রকাশনা স্ট্যাটাস আপডেট করা হয়েছে।');
      loadData();
    } catch (err: any) {
      setActionError(err.message || 'পরীক্ষা আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  const openAddModal = () => {
    setEditingTeacher(null);
    setForm({
      name: '',
      titleBn: '',
      institutionBn: '',
      bioBn: '',
      subjectsBn: 'পদার্থবিজ্ঞান, উচ্চতর গণিত',
      avatarUrl: '',
      email: '',
      phone: '',
      specializationBn: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: TeacherProfile) => {
    setEditingTeacher(t);
    setForm({
      name: t.name,
      titleBn: t.titleBn || '',
      institutionBn: t.institutionBn || '',
      bioBn: t.bioBn || '',
      subjectsBn: (t.subjectsBn || []).join(', '),
      avatarUrl: t.avatarUrl || '',
      email: t.email || '',
      phone: t.phone || '',
      specializationBn: t.specializationBn || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !currentUser) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');

    try {
      const parsedSubjects = form.subjectsBn
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editingTeacher) {
        await adminService.updateTeacherAsync(
          editingTeacher.id,
          {
            ...form,
            subjectsBn: parsedSubjects,
          },
          currentUser.id,
          currentUser.name
        );
        setActionSuccess('শিক্ষকের প্রোফাইল সফলভাবে আপডেট ও সংরক্ষণ হয়েছে।');
      } else {
        await adminService.addTeacherAsync(
          {
            ...form,
            subjectsBn: parsedSubjects,
          },
          currentUser.id,
          currentUser.name
        );
        setActionSuccess('নতুন শিক্ষক প্রোফাইল সফলভাবে যুক্ত ও সংরক্ষণ হয়েছে।');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setActionError(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!currentUser) return;
    if (!window.confirm(`আপনি কি "${name}" শিক্ষক প্রোফাইল মুছে ফেলতে চান?`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      await adminService.deleteTeacherProfileAsync(id, currentUser.name, currentUser.id);
      setActionSuccess(`"${name}" প্রোফাইল মুছে ফেলা হয়েছে।`);
      loadData();
    } catch (err: any) {
      setActionError(err?.message || 'শিক্ষক প্রোফাইল মুছে ফেলা ব্যর্থ হয়েছে।');
    }
  };

  const filteredTeachers = teachers.filter((t) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (t.name || '').toLowerCase().includes(q);
      const matchInst = (t.institutionBn || '').toLowerCase().includes(q);
      const matchSub = (t.subjectsBn || []).some((s) => s.toLowerCase().includes(q));
      if (!matchName && !matchInst && !matchSub) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              FACULTY & TEACHERS
            </span>
            <span className="text-xs text-slate-500">মোট শিক্ষক: {teachers.length} জন</span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            Hasib Learn শিক্ষক ও প্রশিক্ষক কন্ট্রোল সেন্টার
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            অনলাইন লাইভ ক্লাস ও কোর্স পরিচালনা করা শিক্ষক, শিক্ষক আবেদন ও মেন্টরদের পরিচিতি ব্যবস্থাপনা।
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন শিক্ষক যুক্ত করুন</span>
        </button>
      </div>

      {/* Teacher Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট শিক্ষক</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {teachers.length} জন
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">ভেরিফাইড ও সক্রিয়</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট আবেদনকারী</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {applications.length} জন
          </p>
          <span className="text-[10px] text-slate-400">সর্বমোট জমা আবেদন</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>পেন্ডিং আবেদন</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {applications.filter((a) => a.status === 'pending').length} জন
          </p>
          <span className="text-[10px] text-amber-600 font-bold">রিভিউ অপেক্ষমান</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>অনুমোদিত আবেদন</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {applications.filter((a) => a.status === 'approved').length} জন
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">শিক্ষক পদে উন্নীত</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>বাতিলকৃত আবেদন</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold text-slate-700 dark:text-slate-300 mt-1">
            {applications.filter((a) => a.status === 'rejected').length} জন
          </p>
          <span className="text-[10px] text-slate-400">প্রত্যাখ্যাত</span>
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
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs: Applications vs Registered Teacher Accounts vs Directory */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('applications')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'applications'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>শিক্ষক আবেদনসমূহ</span>
          {applications.filter((a) => a.status === 'pending').length > 0 && (
            <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 font-black text-[10px] rounded-full">
              {applications.filter((a) => a.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('accounts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'accounts'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>নিবন্ধিত শিক্ষক অ্যাকাউন্ট ({teacherAccounts.filter((u) => u.role === 'teacher').length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('directory')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'directory'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>শিক্ষক ডিরেক্টরি ({teachers.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: Teacher Applications */}
      {activeSubTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((filterKey) => (
                <button
                  key={filterKey}
                  onClick={() => setAppFilter(filterKey)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    appFilter === filterKey
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {filterKey === 'all'
                    ? 'সকল আবেদন'
                    : filterKey === 'pending'
                    ? 'পেন্ডিং'
                    : filterKey === 'approved'
                    ? 'অনুমোদিত'
                    : 'প্রত্যাখ্যাত'}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500 font-semibold">
              মোট:{' '}
              {
                applications.filter((a) => appFilter === 'all' || a.status === appFilter).length
              }{' '}
              টি আবেদন
            </span>
          </div>

          {applications.filter((a) => appFilter === 'all' || a.status === appFilter).length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <FileCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো আবেদন পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500 mt-0.5">শিক্ষার্থীরা শিক্ষক পদে আবেদন করলে এখানে রিভিউ করা যাবে।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {applications
                .filter((a) => appFilter === 'all' || a.status === appFilter)
                .map((app) => (
                  <div
                    key={app.id}
                    className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {app.applicantAvatar ? (
                          <img
                            src={app.applicantAvatar}
                            alt={app.applicantName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center font-bold text-sm shrink-0">
                            {(app.applicantName || 'শ').charAt(0)}
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {app.applicantName}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{app.applicantEmail}</p>
                          <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                            {app.titleBn} • {app.institutionBn}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase shrink-0 ${
                          app.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {app.status === 'approved'
                          ? 'অনুমোদিত'
                          : app.status === 'pending'
                          ? 'অপেক্ষমাণ'
                          : 'প্রত্যাখ্যাত'}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl space-y-1.5 text-xs">
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {app.subjectsBn.map((sub, i) => (
                          <span
                            key={i}
                            className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md text-[10px] font-medium"
                          >
                            {sub}
                          </span>
                        ))}
                        <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md text-[10px] font-medium">
                          অভিজ্ঞতা: {app.experienceYears} বছর
                        </span>
                        {app.rollNumber && (
                          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md text-[10px] font-bold font-english">
                            রোল: {app.rollNumber}
                          </span>
                        )}
                        {app.applicantPhone && (
                          <span className="bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md text-[10px] font-english">
                            {app.applicantPhone}
                          </span>
                        )}
                      </div>
                      {app.reasonBn && (
                        <p className="text-slate-700 dark:text-slate-300 text-[11px] font-medium">
                          <span className="font-bold">কারণ:</span> {app.reasonBn}
                        </p>
                      )}
                      {app.bioBn && app.bioBn !== app.reasonBn && (
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] line-clamp-2 italic">
                          "{app.bioBn}"
                        </p>
                      )}
                      {app.extraInfoBn && (
                        <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                          <span className="font-semibold">অতিরিক্ত তথ্য:</span> {app.extraInfoBn}
                        </p>
                      )}
                      {app.adminFeedback && (
                        <p className="text-emerald-700 dark:text-emerald-400 text-[11px] font-medium pt-1 border-t border-slate-200 dark:border-slate-700">
                          ফলাফল নোট: {app.adminFeedback}
                        </p>
                      )}
                    </div>

                    {app.status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => handleApproveApp(app.id, '')}
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>অনুমোদন করুন</span>
                        </button>
                        <button
                          onClick={() => {
                            setReviewingApp(app);
                            setAdminFeedback(app.adminFeedback || '');
                          }}
                          className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          নোটসহ রিভিউ
                        </button>
                        <button
                          onClick={() => {
                            setReviewingApp(app);
                            setAdminFeedback('');
                          }}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>প্রত্যাখ্যান</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: Registered Teacher Accounts & Controls */}
      {activeSubTab === 'accounts' && (
        <div className="space-y-3">
          {teacherAccounts.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              এখনো কোনো নিবন্ধিত শিক্ষক অ্যাকাউন্ট নেই। শিক্ষক আবেদন অনুমোদন করলে বা ইউজার রোল পরিবর্তন করলে এখানে প্রদর্শিত হবে।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {teacherAccounts.map((tUser) => {
                const uid = tUser.uid || tUser.id;
                const ownedExams = teacherExams.filter((ex) => ex.createdBy === uid);
                const isRevoked = tUser.role !== 'teacher' || tUser.teacherStatus === 'revoked';
                const isSuspended = tUser.teacherStatus === 'suspended' || tUser.status === 'suspended';
                const busy = permissionBusyId === uid;

                return (
                  <div
                    key={uid}
                    className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {tUser.name}
                          </h4>
                          {tUser.rollNumber && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold font-english">
                              #{tUser.rollNumber}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {tUser.email || 'ইমেইল নেই'} {tUser.phoneNumber || tUser.phone ? `• ${tUser.phoneNumber || tUser.phone}` : ''}
                        </p>
                        <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                          {tUser.teacherTitleBn || 'শিক্ষক'} {tUser.teacherInstitution || tUser.institution ? `• ${tUser.teacherInstitution || tUser.institution}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isRevoked
                              ? 'bg-slate-200 text-slate-700'
                              : isSuspended
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isRevoked ? 'বাতিলকৃত (Student)' : isSuspended ? 'স্থগিত' : 'সক্রিয় শিক্ষক'}
                        </span>
                        {tUser.canDirectPublish && !isRevoked && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold">
                            ডাইরেক্ট পাবলিশ চালু
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl">
                      <div>
                        <span className="text-slate-400 block">তৈরি পরীক্ষা</span>
                        <span className="font-bold text-slate-900 dark:text-white">{ownedExams.length}টি</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">অনুমোদন অপেক্ষায়</span>
                        <span className="font-bold text-amber-600">
                          {ownedExams.filter((e) => e.approvalStatus === 'pending_approval').length}টি
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">লাইভ পরীক্ষা</span>
                        <span className="font-bold text-emerald-600">
                          {ownedExams.filter((e) => e.status === 'published').length}টি
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setInspectingTeacherUser(tUser)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>প্রোফাইল ও পরীক্ষা ({ownedExams.length})</span>
                      </button>

                      {!isRevoked && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleManageTeacherPermission(
                              tUser,
                              tUser.canDirectPublish ? 'disable_direct_publish' : 'enable_direct_publish'
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 cursor-pointer ${
                            tUser.canDirectPublish
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{tUser.canDirectPublish ? 'ডাইরেক্ট পাবলিশ বন্ধ' : 'ডাইরেক্ট পাবলিশ চালু'}</span>
                        </button>
                      )}

                      {!isRevoked && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleManageTeacherPermission(tUser, isSuspended ? 'activate' : 'suspend')
                          }
                          className={`px-2.5 py-1.5 rounded-xl font-bold cursor-pointer ${
                            isSuspended
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          }`}
                        >
                          {isSuspended ? 'সক্রিয় করুন' : 'স্থগিত করুন'}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleManageTeacherPermission(tUser, isRevoked ? 'restore' : 'revoke')
                        }
                        className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 cursor-pointer ${
                          isRevoked
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isRevoked ? 'শিক্ষক পুনর্বহাল' : 'অনুমতি বাতিল'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: Teachers Grid Directory */}
      {activeSubTab === 'directory' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredTeachers.map((t) => (
            <div
              key={t.id}
              className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-xs space-y-3 sm:space-y-4"
            >
              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  {t.avatarUrl ? (
                    <img
                      src={t.avatarUrl}
                      alt={t.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center justify-center font-bold text-sm shrink-0">
                      {(t.name || 'শ').charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {t.name}
                    </h4>
                    <p className="text-[11px] sm:text-xs text-indigo-600 dark:text-indigo-400 font-semibold truncate">
                      {t.titleBn || 'শিক্ষক ও প্রশিক্ষক'}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">{t.institutionBn}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEditModal(t)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(t.id, t.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {(t.subjectsBn || []).map((sub, i) => (
                  <span
                    key={i}
                    className="text-[9px] sm:text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded-md font-medium"
                  >
                    {sub}
                  </span>
                ))}
              </div>

              <div className="text-[10px] sm:text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between gap-1">
                <span className="truncate max-w-[150px]">{t.email}</span>
                <span>{t.phone}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Teacher Form Modal */}
      <AdaptiveModalPortal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-lg max-h-full overflow-y-auto overscroll-contain p-4 sm:p-6 shadow-2xl space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {editingTeacher ? 'শিক্ষক প্রোফাইল সম্পাদনা' : 'নতুন শিক্ষক প্রোফাইল'}
            </h3>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  নাম *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="যেমন: ড. শামীম আহমেদ"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  পদবি / উপাধি
                </label>
                <input
                  type="text"
                  value={form.titleBn}
                  onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
                  placeholder="সিনিয়র ফ্যাকাল্টি, পদার্থবিজ্ঞান"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  প্রতিষ্ঠান / ব্যাকগ্রাউন্ড
                </label>
                <input
                  type="text"
                  value={form.institutionBn}
                  onChange={(e) => setForm({ ...form, institutionBn: e.target.value })}
                  placeholder="বুয়েট / ঢাকা বিশ্ববিদ্যালয়"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  পাঠদানের বিষয়সমূহ (কমা দিয়ে পৃথক করুন)
                </label>
                <input
                  type="text"
                  value={form.subjectsBn}
                  onChange={(e) => setForm({ ...form, subjectsBn: e.target.value })}
                  placeholder="পদার্থবিজ্ঞান, উচ্চতর গণিত, আইসিটি"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ইমেইল
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="teacher@hasiblearn.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    মোবাইল নম্বর
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer text-center"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer text-center disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Application Review Feedback Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(reviewingApp)}
        onClose={() => setReviewingApp(null)}
        baseZIndex={75}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        {reviewingApp && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-md max-h-full overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  আবেদন রিভিউ: {reviewingApp.applicantName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {reviewingApp.institutionBn} • {reviewingApp.titleBn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingApp(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300 block">
                অ্যাডমিন নোট / প্রত্যাখ্যানের কারণ (ঐচ্ছিক)
              </label>
              <textarea
                rows={3}
                value={adminFeedback}
                onChange={(e) => setAdminFeedback(e.target.value)}
                placeholder="যেমন: আপনার আবেদন অনুমোদিত হয়েছে অথবা পুনরায় আবেদন করার জন্য প্রয়োজনীয় তথ্য লিখুন..."
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleApproveApp(reviewingApp.id)}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                অনুমোদন করুন
              </button>
              <button
                type="button"
                onClick={() => handleRejectApp(reviewingApp.id)}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                প্রত্যাখ্যান করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Inspect Teacher Account & Created Exams Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(inspectingTeacherUser)}
        onClose={() => setInspectingTeacherUser(null)}
        baseZIndex={75}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        {inspectingTeacherUser && (() => {
          const uid = inspectingTeacherUser.uid || inspectingTeacherUser.id;
          const owned = teacherExams.filter((ex) => ex.createdBy === uid);
          return (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-full min-h-0 flex flex-col overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {inspectingTeacherUser.name} — প্রোফাইল ও তৈরিকৃত পরীক্ষা
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {inspectingTeacherUser.email} {inspectingTeacherUser.rollNumber ? `• রোল: ${inspectingTeacherUser.rollNumber}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingTeacherUser(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                  <div>
                    <span className="text-[10px] text-slate-400 block">প্রতিষ্ঠান</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {inspectingTeacherUser.teacherInstitution || inspectingTeacherUser.institution || 'উল্লেখ নেই'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">বিষয়সমূহ</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {inspectingTeacherUser.teacherSubjects || 'সব বিষয়'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">ডাইরেক্ট পাবলিশ</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {inspectingTeacherUser.canDirectPublish ? 'চালু' : 'বন্ধ (অনুমোদন প্রয়োজন)'}
                    </span>
                  </div>
                </div>

                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>তৈরিকৃত পরীক্ষাসমূহ ({owned.length})</span>
                </h4>

                {owned.length === 0 ? (
                  <p className="text-slate-500 text-center py-6 bg-slate-50 rounded-xl">
                    এই শিক্ষক এখনো কোনো পরীক্ষা তৈরি করেননি।
                  </p>
                ) : (
                  <div className="space-y-2">
                    {owned.map((ex) => (
                      <div
                        key={ex.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{ex.titleBn}</p>
                          <p className="text-[11px] text-slate-500">
                            {ex.totalQuestions} প্রশ্ন • {ex.durationMinutes} মিনিট • স্ট্যাটাস: {ex.status} • অনুমোদন: {ex.approvalStatus || 'approved'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {ex.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleInlineExamReview(ex.id, 'approve')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold cursor-pointer"
                            >
                              অনুমোদন ও প্রকাশ
                            </button>
                          )}
                          {ex.status === 'published' ? (
                            <button
                              type="button"
                              onClick={() => handleInlineExamReview(ex.id, 'unpublish')}
                              className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold cursor-pointer"
                            >
                              স্থগিত
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleInlineExamReview(ex.id, 'publish')}
                              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-bold cursor-pointer"
                            >
                              প্রকাশ
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </AdaptiveModalPortal>
    </div>
  );
};
