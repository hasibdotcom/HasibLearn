import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Users,
  Search,
  UserCheck,
  UserX,
  Award,
  Clock,
  Phone,
  Mail,
  AlertTriangle,
  Eye,
  Edit3,
  X,
  Flame,
  Lock,
  CheckCircle,
  Upload,
  Download,
  UserCog,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  ShieldCheck,
  RefreshCw,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { UserProfile, UserRole } from '../../types';
import { adminService, UserDateFilter } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { OtpVideoDigitBoxes } from '../auth/OtpSecurityVisuals';

interface AdminUsersTabProps {
  currentUser: UserProfile | null;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({ currentUser }) => {
  const isOwner = teamPermissionService.isOwner(currentUser);
  const isAdminActor = isOwner || currentUser?.role === 'admin';
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<UserDateFilter>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'points'>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Detail Drawer / Modal
  const [viewingUser, setViewingUser] = useState<UserProfile | null>(null);
  const [viewingDetails, setViewingDetails] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Edit Modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    classLevel: '',
    targetExam: '',
    institution: '',
    district: '',
    department: '',
    learningGoal: '',
    isPremium: false,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Role Modal (with mandatory Email OTP verification for Admin grant)
  const [roleModalUser, setRoleModalUser] = useState<UserProfile | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<UserRole>('student');
  const [savingRole, setSavingRole] = useState(false);
  const [roleOtpStep, setRoleOtpStep] = useState<'select' | 'otp'>('select');
  const [roleOtpDigits, setRoleOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [roleOtpMaskedEmail, setRoleOtpMaskedEmail] = useState('');
  const [roleOtpCooldown, setRoleOtpCooldown] = useState(0);
  const [roleOtpSending, setRoleOtpSending] = useState(false);
  const [roleModalError, setRoleModalError] = useState('');
  const roleOtpInputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  // Bulk Import Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkParsedRows, setBulkParsedRows] = useState<any[]>([]);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResult, setBulkResult] = useState<any>(null);

  // Direct Create User Modal (with mandatory Email OTP if role === 'admin')
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student' as UserRole,
    classLevel: '',
    targetExam: '',
    institution: '',
    district: '',
    isPremium: false,
  });
  const [createOtpStep, setCreateOtpStep] = useState<'form' | 'otp'>('form');
  const [createOtpDigits, setCreateOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [createOtpMaskedEmail, setCreateOtpMaskedEmail] = useState('');
  const [createOtpCooldown, setCreateOtpCooldown] = useState(0);
  const [createOtpSending, setCreateOtpSending] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createError, setCreateError] = useState('');
  const createOtpInputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  // Delete User Modal
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null);
  const [deletingInProgress, setDeletingInProgress] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadData = () => {
    const list = adminService.getUsersByDateFilter(dateFilter);
    setStudents(list);
  };

  useEffect(() => {
    loadData();
    adminService.syncUsersFromBackend().then(() => loadData()).catch(() => {});
    const unsub = adminService.subscribe(loadData);
    return () => unsub();
  }, [dateFilter]);

  const stats = adminService.getDashboardStats();

  const openDetails = async (u: UserProfile) => {
    setViewingUser(u);
    setViewingDetails(null);
    setLoadingDetails(true);
    try {
      const details = await adminService.fetchStudentDetails(u.uid || u.id);
      setViewingDetails(details);
    } catch {
      setViewingDetails(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u);
    setEditForm({
      name: u.name || '',
      phone: u.phone || u.phoneNumber || '',
      classLevel: u.classLevel || '',
      targetExam: u.targetExam || '',
      institution: u.institution || '',
      district: u.district || '',
      department: u.department || '',
      learningGoal: u.learningGoal || '',
      isPremium: Boolean(u.isPremium),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setActionError('');
    setActionSuccess('');
    try {
      await adminService.updateStudentProfile(editingUser.uid || editingUser.id, editForm);
      setActionSuccess(`${editForm.name}-এর প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।`);
      setEditingUser(null);
      loadData();
    } catch (err: any) {
      setActionError(err?.message || 'প্রোফাইল আপডেট ব্যর্থ হয়েছে।');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (targetUser: UserProfile) => {
    if (!currentUser) return;
    if (targetUser.id === currentUser.id) {
      setActionError('আপনি নিজের অ্যাকাউন্ট স্থগিত করতে পারবেন না।');
      return;
    }
    setActionError('');
    setActionSuccess('');
    try {
      const isNowSuspended = await adminService.toggleUserSuspensionAsync(
        targetUser.uid || targetUser.id,
        currentUser.id,
        currentUser.name
      );
      setActionSuccess(
        `${targetUser.name}-এর অ্যাকাউন্ট ${isNowSuspended ? 'স্থগিত (Suspended)' : 'পুনরায় সক্রিয় (Reactivated)'} করা হয়েছে।`
      );
      loadData();
      if (viewingUser && viewingUser.id === targetUser.id) {
        setViewingUser({ ...viewingUser, status: isNowSuspended ? 'suspended' : 'active', isSuspended: isNowSuspended });
      }
    } catch (err: any) {
      setActionError(err?.message || 'অ্যাকাউন্ট স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।');
    }
  };

  useEffect(() => {
    if (roleOtpCooldown <= 0) return;
    const timer = setInterval(() => {
      setRoleOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [roleOtpCooldown]);

  useEffect(() => {
    if (createOtpCooldown <= 0) return;
    const timer = setInterval(() => {
      setCreateOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [createOtpCooldown]);

  const openCreateModal = () => {
    setCreateOpen(true);
    setCreateForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      role: 'student',
      classLevel: '',
      targetExam: '',
      institution: '',
      district: '',
      isPremium: false,
    });
    setCreateOtpStep('form');
    setCreateOtpDigits(['', '', '', '', '', '']);
    setCreateOtpMaskedEmail('');
    setCreateOtpCooldown(0);
    setCreateOtpSending(false);
    setCreatingUser(false);
    setCreateError('');
  };

  const handleCreateOtpDigitChange = (index: number, rawValue: string) => {
    const englishOnly = rawValue
      .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
      .replace(/\D/g, '');
    setCreateError('');
    if (!englishOnly) {
      const next = [...createOtpDigits];
      next[index] = '';
      setCreateOtpDigits(next);
      return;
    }
    if (englishOnly.length > 1) {
      const chars = englishOnly.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setCreateOtpDigits(next);
      createOtpInputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    const next = [...createOtpDigits];
    next[index] = englishOnly;
    setCreateOtpDigits(next);
    if (index < 5) {
      createOtpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleCreateOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !createOtpDigits[index] && index > 0) {
      createOtpInputRefs.current[index - 1]?.focus();
    }
  };

  const requestCreateAdminOtpCode = async () => {
    setCreateOtpSending(true);
    setCreateError('');
    try {
      const res = await adminService.requestCreateAdminOtp();
      setCreateOtpMaskedEmail(res.maskedEmail || 'আপনার অ্যাডমিন ইমেইল');
      setCreateOtpCooldown(60);
      setCreateOtpDigits(['', '', '', '', '', '']);
      setCreateOtpStep('otp');
      setTimeout(() => createOtpInputRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      setCreateError(err?.message || 'অ্যাডমিন অনুমোদন ওটিপি পাঠানো যায়নি।');
    } finally {
      setCreateOtpSending(false);
    }
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!createForm.name.trim() || createForm.name.trim().length < 2) {
      setCreateError('ব্যবহারকারীর পূর্ণ নাম লিখুন।');
      return;
    }
    if (!createForm.email.trim() && !createForm.phone.trim()) {
      setCreateError('ইমেইল অথবা মোবাইল নম্বর প্রদান করুন।');
      return;
    }
    if (createForm.role === 'admin' && !createForm.email.trim()) {
      setCreateError('নতুন অ্যাডমিনের জন্য সঠিক ইমেইল ঠিকানা আবশ্যক।');
      return;
    }
    if (createForm.password.length < 6) {
      setCreateError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (createForm.role === 'admin' && createOtpStep === 'form') {
      await requestCreateAdminOtpCode();
      return;
    }

    const otpCode = createOtpDigits.join('');
    if (createForm.role === 'admin' && otpCode.length !== 6) {
      setCreateError('অনুগ্রহ করে ৬ সংখ্যার সম্পূর্ণ ওটিপি কোডটি লিখুন।');
      return;
    }

    setCreatingUser(true);
    setActionError('');
    setActionSuccess('');
    try {
      const created = await adminService.createUserAsync({
        name: createForm.name.trim(),
        email: createForm.email.trim() || undefined,
        phone: createForm.phone.trim() || undefined,
        password: createForm.password,
        role: createForm.role,
        classLevel: createForm.classLevel.trim() || undefined,
        targetExam: createForm.targetExam.trim() || undefined,
        institution: createForm.institution.trim() || undefined,
        district: createForm.district.trim() || undefined,
        isPremium: createForm.isPremium,
        ...(createForm.role === 'admin' ? { otpCode } : {}),
      });
      setActionSuccess(
        `${created.name} (${
          createForm.role === 'admin' ? 'অ্যাডমিন' : createForm.role === 'teacher' ? 'শিক্ষক' : 'শিক্ষার্থী'
        }) সফলভাবে যুক্ত হয়েছেন।`
      );
      setCreateOpen(false);
      loadData();
    } catch (err: any) {
      setCreateError(err?.message || 'নতুন ইউজার তৈরি ব্যর্থ হয়েছে।');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deletingUser || !currentUser || deletingInProgress) return;
    setDeletingInProgress(true);
    setDeleteError('');
    setActionError('');
    setActionSuccess('');
    try {
      await adminService.deleteUserAsync(
        deletingUser.uid || deletingUser.id,
        currentUser.id,
        currentUser.name
      );
      setActionSuccess(`${deletingUser.name}-এর অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।`);
      if (viewingUser?.id === deletingUser.id) setViewingUser(null);
      setDeletingUser(null);
      loadData();
    } catch (err: any) {
      setDeleteError(err?.message || 'অ্যাকাউন্ট মুছে ফেলা ব্যর্থ হয়েছে।');
    } finally {
      setDeletingInProgress(false);
    }
  };

  const openRoleModal = (u: UserProfile) => {
    setRoleModalUser(u);
    setSelectedNewRole(u.role || 'student');
    setRoleOtpStep('select');
    setRoleOtpDigits(['', '', '', '', '', '']);
    setRoleOtpMaskedEmail('');
    setRoleOtpCooldown(0);
    setRoleOtpSending(false);
    setRoleModalError('');
  };

  const closeRoleModal = () => {
    setRoleModalUser(null);
    setRoleOtpStep('select');
    setRoleOtpDigits(['', '', '', '', '', '']);
    setRoleOtpMaskedEmail('');
    setRoleOtpCooldown(0);
    setRoleOtpSending(false);
    setRoleModalError('');
  };

  const handleRoleOtpDigitChange = (index: number, rawValue: string) => {
    const englishOnly = rawValue
      .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
      .replace(/\D/g, '');
    setRoleModalError('');
    if (!englishOnly) {
      const next = [...roleOtpDigits];
      next[index] = '';
      setRoleOtpDigits(next);
      return;
    }
    if (englishOnly.length > 1) {
      const chars = englishOnly.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setRoleOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      roleOtpInputRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...roleOtpDigits];
    next[index] = englishOnly;
    setRoleOtpDigits(next);
    if (index < 5) {
      roleOtpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleRoleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !roleOtpDigits[index] && index > 0) {
      roleOtpInputRefs.current[index - 1]?.focus();
    }
  };

  const requestRoleGrantOtp = async () => {
    if (!roleModalUser) return;
    setRoleOtpSending(true);
    setRoleModalError('');
    try {
      const res = await adminService.requestAdminGrantOtp(roleModalUser.uid || roleModalUser.id);
      setRoleOtpMaskedEmail(res.maskedEmail || 'আপনার অ্যাডমিন ইমেইল');
      setRoleOtpCooldown(60);
      setRoleOtpDigits(['', '', '', '', '', '']);
      setRoleOtpStep('otp');
      setTimeout(() => roleOtpInputRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      setRoleModalError(err?.message || 'অ্যাডমিন অনুমোদন ওটিপি পাঠানো যায়নি।');
    } finally {
      setRoleOtpSending(false);
    }
  };

  const handleRoleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleModalUser || !currentUser) return;
    if (!isAdminActor) {
      setRoleModalError('শুধুমাত্র অনুমোদিত অ্যাডমিন ভূমিকা পরিবর্তন করতে পারেন।');
      return;
    }
    if (roleModalUser.role === 'admin' && selectedNewRole !== 'admin' && !isOwner) {
      setRoleModalError('শুধুমাত্র Primary Owner অন্য অ্যাডমিনের রোল পরিবর্তন করতে পারেন।');
      return;
    }

    const isPromotingToAdmin = selectedNewRole === 'admin' && roleModalUser.role !== 'admin';
    if (isPromotingToAdmin && roleOtpStep === 'select') {
      await requestRoleGrantOtp();
      return;
    }

    const otpCode = roleOtpDigits.join('');
    if (isPromotingToAdmin && otpCode.length !== 6) {
      setRoleModalError('অনুগ্রহ করে ৬ সংখ্যার সম্পূর্ণ ওটিপি কোডটি লিখুন।');
      return;
    }

    setSavingRole(true);
    setRoleModalError('');
    setActionError('');
    setActionSuccess('');
    try {
      await adminService.updateUserRoleAsync(
        roleModalUser.uid || roleModalUser.id,
        selectedNewRole,
        currentUser.id,
        currentUser.name,
        isPromotingToAdmin ? { otpCode } : undefined
      );
      setActionSuccess(
        isPromotingToAdmin
          ? `${roleModalUser.name}-কে ওটিপি ভেরিফিকেশনের মাধ্যমে অ্যাডমিন (Admin) বানানো হয়েছে।`
          : `${roleModalUser.name}-এর ভূমিকা "${selectedNewRole}" করা হয়েছে।`
      );
      closeRoleModal();
      loadData();
    } catch (err: any) {
      setRoleModalError(err?.message || 'ভূমিকা পরিবর্তন ব্যর্থ হয়েছে।');
    } finally {
      setSavingRole(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const arr = students.filter((st) => {
      if (roleFilter !== 'all' && st.role !== roleFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'active' && (st.status === 'suspended' || st.isSuspended)) return false;
        if (statusFilter === 'suspended' && st.status !== 'suspended' && !st.isSuspended) return false;
        if (statusFilter === 'premium' && !st.isPremium) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = (st.name || '').toLowerCase().includes(q);
        const matchEmail = (st.email || '').toLowerCase().includes(q);
        const matchPhone = (st.phone || '').toLowerCase().includes(q);
        const matchRoll = (st.rollNumber || '').toLowerCase().includes(q);
        const matchInst = (st.institution || '').toLowerCase().includes(q);
        const matchTarget = (st.targetExam || '').toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchPhone && !matchRoll && !matchInst && !matchTarget) return false;
      }
      return true;
    });

    arr.sort((a, b) => {
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'points') return (Number(b.points) || 0) - (Number(a.points) || 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
    return arr;
  }, [students, roleFilter, statusFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSelectAll = () => {
    if (paginatedUsers.every((u) => selectedIds.has(u.id))) {
      const next = new Set(selectedIds);
      paginatedUsers.forEach((u) => next.delete(u.id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      paginatedUsers.forEach((u) => next.add(u.id));
      setSelectedIds(next);
    }
  };

  const toggleSelectOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    const source = selectedIds.size > 0
      ? filteredUsers.filter((u) => selectedIds.has(u.id))
      : filteredUsers;
    const rows = source.map((u) => ({
      Roll: u.rollNumber || '',
      Name: u.name || '',
      Email: u.email || '',
      Phone: u.phone || '',
      Role: u.role || 'student',
      Class: u.classLevel || '',
      TargetExam: u.targetExam || '',
      Institution: u.institution || '',
      Status: u.status || 'active',
      Premium: u.isPremium ? 'Yes' : 'No',
      Points: Number(u.points) || 0,
      ExamsTaken: Number(u.examsTaken) || 0,
      JoinedAt: u.createdAt || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, `hasiblearn-students-${new Date().toISOString().slice(0, 10)}.${format}`);
  };

  const parseCsvText = (raw: string) => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setBulkParsedRows([]);
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const parsed = lines.slice(1).map((line) => {
      const vals = line.split(',').map((v) => v.trim());
      const obj: any = {};
      headers.forEach((h, idx) => {
        obj[h] = vals[idx] || '';
      });
      return {
        name: obj.name || obj['full name'] || '',
        email: obj.email || '',
        phone: obj.phone || obj.mobile || '',
        classLevel: obj.classlevel || obj.class || '',
        targetExam: obj.targetexam || obj.target || '',
        institution: obj.institution || '',
        password: obj.password || '',
      };
    });
    setBulkParsedRows(parsed);
  };

  const handleBulkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json: any[] = XLSX.utils.sheet_to_json(sheet);
      const normalized = json.map((r) => ({
        name: r.name || r.Name || r['নাম'] || '',
        email: r.email || r.Email || '',
        phone: r.phone || r.Phone || r.Mobile || '',
        classLevel: r.classLevel || r.Class || r.class || '',
        targetExam: r.targetExam || r.TargetExam || '',
        institution: r.institution || r.Institution || '',
        password: r.password || r.Password || '',
      }));
      setBulkParsedRows(normalized);
      setBulkResult(null);
    } catch {
      setActionError('CSV / Excel ফাইলটি পড়া যায়নি।');
    }
  };

  const handleRunBulkImport = async () => {
    if (bulkParsedRows.length === 0) return;
    setBulkImporting(true);
    setBulkResult(null);
    try {
      const result = await adminService.bulkImportStudents(bulkParsedRows);
      setBulkResult(result);
      setActionSuccess(`${result.importedCount} জন নতুন শিক্ষার্থী ইমপোর্ট হয়েছে (${result.skippedCount}টি স্কিপড)।`);
      loadData();
    } catch (err: any) {
      setActionError(err?.message || 'বাল্ক ইমপোর্ট ব্যর্থ হয়েছে।');
    } finally {
      setBulkImporting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Primary Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            শিক্ষার্থী ও ব্যবহারকারী ডিরেক্টরি
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Roll ID, প্রোফাইল সম্পাদনা, বাল্ক ইমপোর্ট, স্ট্যাটাস নিয়ন্ত্রণ ও বিস্তারিত অ্যাকাডেমিক ইতিহাস।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminActor && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>নতুন ইউজার যোগ করুন</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setBulkOpen(true);
              setBulkResult(null);
            }}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>বাল্ক ইমপোর্ট (CSV/Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer border border-emerald-200 dark:border-emerald-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট অ্যাডমিন</span>
            <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalAdmins}</p>
          <span className="text-[10px] text-purple-600 font-medium">অ্যাডমিন টিম</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট শিক্ষার্থী</span>
            <Users className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalStudents}</p>
          <span className="text-[10px] text-emerald-600 font-medium">সক্রিয়: {stats.activeStudents}</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>অনুমোদিত শিক্ষক</span>
            <Award className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalTeachers}</p>
          <span className="text-[10px] text-slate-400">ফ্যাকাল্টি অ্যাকাউন্ট</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>শিক্ষক আবেদন</span>
            <Users className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.teacherApplicantsCount}</p>
          <span className="text-[10px] text-amber-600 font-bold">পেন্ডিং: {stats.pendingTeacherAppsCount}</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>নতুন (৭ দিন)</span>
            <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.newUsersCount}</p>
          <span className="text-[10px] text-indigo-600 font-medium">সাম্প্রতিক যুক্ত</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>স্থগিত অ্যাকাউন্ট</span>
            <UserX className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.suspendedStudents}</p>
          <span className="text-[10px] text-rose-500 font-bold">Suspended</span>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'সকল সময়' },
            { id: 'today', label: 'আজ' },
            { id: 'last_7_days', label: 'গত ৭ দিন' },
            { id: 'last_30_days', label: 'গত ৩০ দিন' },
            { id: 'this_month', label: 'এই মাস' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setDateFilter(tab.id);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 whitespace-nowrap cursor-pointer ${
              dateFilter === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="p-1 cursor-pointer">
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
          <button onClick={() => setActionError('')} className="p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search, Filters & Sort */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex flex-col lg:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="রোল নম্বর (HL-...), নাম, ইমেইল, ফোন বা প্রতিষ্ঠান দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="w-full sm:w-40">
            <PremiumSelect
              title="ভূমিকা"
              value={roleFilter}
              onChange={(val) => {
                setRoleFilter(String(val));
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'সকল ভূমিকা' },
                { value: 'student', label: 'শিক্ষার্থী' },
                { value: 'teacher', label: 'শিক্ষক' },
                { value: 'admin', label: 'অ্যাডমিন' },
              ]}
              size="sm"
              searchable={false}
            />
          </div>
          <div className="w-full sm:w-40">
            <PremiumSelect
              title="স্ট্যাটাস"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(String(val));
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'সকল স্ট্যাটাস' },
                { value: 'active', label: 'সক্রিয়' },
                { value: 'suspended', label: 'স্থগিত' },
                { value: 'premium', label: 'PRO' },
              ]}
              size="sm"
              searchable={false}
            />
          </div>
          <div className="w-full sm:w-36">
            <PremiumSelect
              title="সর্টিং"
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              options={[
                { value: 'newest', label: 'নতুন আগে' },
                { value: 'name', label: 'নাম (A-Z)' },
                { value: 'points', label: 'সর্বোচ্চ পয়েন্ট' },
              ]}
              size="sm"
              searchable={false}
            />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-900 dark:text-white">
            মোট {filteredUsers.length} জন (পৃষ্ঠা {safePage} / {totalPages})
          </span>
          {selectedIds.size > 0 && (
            <span className="text-indigo-600 font-bold">{selectedIds.size} জন নির্বাচিত</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedIds.has(u.id))}
                    onChange={toggleSelectAll}
                    className="rounded cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">শিক্ষার্থী ও Roll ID</th>
                <th className="py-3 px-3">যোগাযোগ</th>
                <th className="py-3 px-3">ক্লাস ও লক্ষ্য</th>
                <th className="py-3 px-3">অগ্রগতি</th>
                <th className="py-3 px-3">স্ট্যাটাস</th>
                <th className="py-3 px-4 text-right">পদক্ষেপ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    কোনো ব্যবহারকারী পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((st) => {
                  const isSuspended = st.status === 'suspended' || st.isSuspended;
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(st.id)}
                          onChange={() => toggleSelectOne(st.id)}
                          className="rounded cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {st.name ? st.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{st.name}</span>
                              {st.isPremium && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.5 bg-amber-100 text-amber-900 rounded-full inline-flex items-center gap-0.5 whitespace-nowrap">
                                  <Lock className="w-2.5 h-2.5" /> PRO
                                </span>
                              )}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                                  st.role === 'admin'
                                    ? 'bg-purple-100 text-purple-800'
                                    : st.role === 'teacher'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {st.role === 'admin' ? 'অ্যাডমিন' : st.role === 'teacher' ? 'শিক্ষক' : 'শিক্ষার্থী'}
                              </span>
                              {st.rollNumber && (
                                <span className="text-[10px] font-bold text-slate-500 font-english tabular-nums">
                                  {st.rollNumber}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                        <p className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[150px]">{st.email || '—'}</span>
                        </p>
                        {st.phone && (
                          <p className="flex items-center gap-1 text-[11px] text-slate-500">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{st.phone}</span>
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        <p className="font-semibold">{st.classLevel || '—'}</p>
                        <span className="text-[11px] text-slate-500">{st.targetExam || '—'}</span>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {Number(st.points) || 0} পয়েন্ট
                          {Number(st.rank) > 0 ? ` • র‍্যাংক #${st.rank}` : ''}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                          <span>পরীক্ষা: {Number(st.examsTaken) || 0}</span>
                          <span>প্রশ্ন: {Number(st.questionsSolved) || 0}</span>
                          <span className="inline-flex items-center text-amber-600 font-bold">
                            <Flame className="w-3 h-3 mr-0.5" /> {Number(st.streakDays) || 0}d
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            isSuspended
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {isSuspended ? <UserX className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                          <span>{isSuspended ? 'স্থগিত' : 'সক্রিয়'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openDetails(st)}
                            className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                            title="বিস্তারিত দেখুন"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(st)}
                            className="p-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 rounded-lg cursor-pointer"
                            title="প্রোফাইল সম্পাদনা করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isAdminActor && (
                            <button
                              type="button"
                              onClick={() => openRoleModal(st)}
                              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 rounded-lg cursor-pointer"
                              title="ভূমিকা পরিবর্তন করুন"
                            >
                              <UserCog className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(st)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              isSuspended
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                            }`}
                            title={isSuspended ? 'সক্রিয় করুন' : 'স্থগিত করুন'}
                          >
                            {isSuspended ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                          </button>
                          {isAdminActor &&
                            st.id !== currentUser?.id &&
                            st.uid !== 'admin-001' &&
                            st.rollNumber !== 'HL-000001' &&
                            (st.role !== 'admin' || isOwner) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('');
                                  setDeletingUser(st);
                                }}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-600 dark:text-rose-400 cursor-pointer"
                                title="অ্যাকাউন্ট মুছে ফেলুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {(safePage - 1) * pageSize + 1} - {Math.min(safePage * pageSize, filteredUsers.length)} / {filteredUsers.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Student Full Detail Drawer Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        {viewingUser && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center">
                  {viewingUser.name ? viewingUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{viewingUser.name}</h3>
                  <p className="text-xs text-slate-500">
                    {viewingUser.rollNumber ? `Roll: ${viewingUser.rollNumber} • ` : ''}
                    {viewingUser.email || '—'}
                  </p>
                </div>
              </div>
              <button onClick={() => setViewingUser(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                <span className="text-[10px] text-slate-400 block">ক্লাস / বিভাগ</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {viewingUser.classLevel || '—'} {viewingUser.department ? `(${viewingUser.department})` : ''}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                <span className="text-[10px] text-slate-400 block">টার্গেট পরীক্ষা</span>
                <span className="font-bold text-slate-900 dark:text-white">{viewingUser.targetExam || '—'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                <span className="text-[10px] text-slate-400 block">প্রতিষ্ঠান / জেলা</span>
                <span className="font-bold text-slate-900 dark:text-white truncate block">
                  {viewingUser.institution || '—'} {viewingUser.district ? `• ${viewingUser.district}` : ''}
                </span>
              </div>
            </div>

            {loadingDetails ? (
              <p className="text-xs text-slate-500 py-4 text-center">বিস্তারিত ইতিহাস লোড হচ্ছে...</p>
            ) : viewingDetails ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-500 block">মোট পরীক্ষা</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {viewingDetails.examHistory?.length ?? 0} টি
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">অর্ধ-সমাপ্ত স্টাডি</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {viewingDetails.studySummary?.studiedItemsCount ?? 0} টি
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">XP / স্ট্রিক</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {viewingDetails.progress?.points ?? viewingUser.points ?? 0} ({viewingDetails.progress?.streakDays ?? 0}d)
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    সাম্প্রতিক পরীক্ষার ইতিহাস
                  </h4>
                  {(viewingDetails.examHistory || []).length === 0 ? (
                    <p className="text-xs text-slate-400">এখনো কোনো পরীক্ষায় অংশগ্রহণ করেনি।</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {viewingDetails.examHistory.map((h: any) => (
                        <div
                          key={h.id}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{h.examTitleBn}</p>
                            <span className="text-[10px] text-slate-400">
                              {h.submittedAt ? new Date(h.submittedAt).toLocaleString('bn-BD') : ''}
                            </span>
                          </div>
                          <div className="text-right tabular-nums">
                            <span className="font-bold text-indigo-600">{h.score} নম্বর</span>
                            <span className={`block text-[10px] font-bold ${h.isPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {h.accuracyPercentage ?? 0}% • {h.isPassed ? 'Pass' : 'Fail'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingUser;
                    setViewingUser(null);
                    openEditModal(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  প্রোফাইল এডিট
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(viewingUser)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    viewingUser.status === 'suspended' || viewingUser.isSuspended
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {viewingUser.status === 'suspended' || viewingUser.isSuspended ? 'সক্রিয় করুন' : 'স্থগিত করুন'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Edit Student Profile Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        {editingUser && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">শিক্ষার্থীর তথ্য সম্পাদনা</h3>
                <p className="text-[11px] text-slate-500">
                  Roll ID ({editingUser.rollNumber || 'N/A'}) অপরিবর্তনীয় থাকবে
                </p>
              </div>
              <button onClick={() => setEditingUser(null)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">পূর্ণ নাম *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">মোবাইল নম্বর</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">শ্রেণি / ক্লাস</label>
                  <input
                    type="text"
                    value={editForm.classLevel}
                    onChange={(e) => setEditForm({ ...editForm, classLevel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">লক্ষ্য / পরীক্ষা</label>
                  <input
                    type="text"
                    value={editForm.targetExam}
                    onChange={(e) => setEditForm({ ...editForm, targetExam: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">শিক্ষাপ্রতিষ্ঠান</label>
                  <input
                    type="text"
                    value={editForm.institution}
                    onChange={(e) => setEditForm({ ...editForm, institution: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">জেলা</label>
                  <input
                    type="text"
                    value={editForm.district}
                    onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.isPremium}
                  onChange={(e) => setEditForm({ ...editForm, isPremium: e.target.checked })}
                />
                <span className="font-bold text-amber-900 dark:text-amber-200">
                  PRO / প্রিমিয়াম মেম্বারশিপ সক্রিয় রাখুন
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingEdit ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Role Change Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(roleModalUser)}
        onClose={closeRoleModal}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        {roleModalUser && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-4 sm:p-5 shadow-xl space-y-3 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {roleOtpStep === 'otp' ? 'অ্যাডমিন অনুমোদন ওটিপি যাচাই' : 'ব্যবহারকারীর ভূমিকা পরিবর্তন'}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">{roleModalUser.name}</p>
                </div>
              </div>
              <button type="button" onClick={closeRoleModal} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {roleModalError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-semibold flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{roleModalError}</span>
              </div>
            )}

            <form onSubmit={handleRoleChangeSubmit} className="space-y-2.5 text-xs">
              {roleOtpStep === 'select' ? (
                <>
                  {(
                    [
                      { role: 'student', label: 'শিক্ষার্থী (Student)', desc: 'সাধারণ শিক্ষার্থী অ্যাক্সেস' },
                      { role: 'teacher', label: 'শিক্ষক (Teacher)', desc: 'প্রশ্ন তৈরি ও শিক্ষক প্যানেল' },
                      {
                        role: 'admin',
                        label: 'অ্যাডমিন (Admin — ওটিপি ভেরিফাইড)',
                        desc: 'পূর্ণ নিয়ন্ত্রণ · ইমেইল ওটিপি যাচাইকরণ আবশ্যক',
                      },
                    ] as const
                  ).map((r) => {
                    const isExistingOtherAdminBlocked =
                      roleModalUser.role === 'admin' && r.role !== 'admin' && !isOwner;
                    const disabled = isExistingOtherAdminBlocked || !isAdminActor;
                    return (
                      <label
                        key={r.role}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                        } ${
                          selectedNewRole === r.role
                            ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/35'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          className="mt-0.5"
                          disabled={disabled}
                          checked={selectedNewRole === r.role}
                          onChange={() => {
                            if (!disabled) {
                              setSelectedNewRole(r.role);
                              setRoleModalError('');
                            }
                          }}
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white block">{r.label}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">{r.desc}</span>
                        </div>
                      </label>
                    );
                  })}

                  {selectedNewRole === 'admin' && roleModalUser.role !== 'admin' && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-[11px] flex items-start gap-2">
                      <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        নিরাপত্তার স্বার্থে <strong>{roleModalUser.name}</strong>-কে অ্যাডমিন বানাতে আপনার অ্যাডমিন ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি যাচাই করতে হবে।
                      </span>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={closeRoleModal}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={savingRole || roleOtpSending}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {roleOtpSending
                        ? 'ওটিপি পাঠানো হচ্ছে...'
                        : selectedNewRole === 'admin' && roleModalUser.role !== 'admin'
                        ? 'ইমেইলে ওটিপি পাঠান'
                        : savingRole
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'সংরক্ষণ করুন'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 text-[11px] leading-relaxed">
                    <p className="font-bold flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>ওটিপি পাঠানো হয়েছে</span>
                    </p>
                    <p className="mt-0.5 text-emerald-700 dark:text-emerald-300">
                      আপনার ইমেইল (<span className="font-semibold">{roleOtpMaskedEmail}</span>)-এ পাঠানো ৬ সংখ্যার কোডটি দিন। যাচাই সম্পন্ন হলে{' '}
                      <strong>{roleModalUser.name}</strong> অ্যাডমিন হিসেবে যুক্ত হবেন।
                    </p>
                  </div>

                  <div className="py-1">
                    <OtpVideoDigitBoxes
                      digits={roleOtpDigits}
                      inputRefs={roleOtpInputRefs}
                      onDigitChange={handleRoleOtpDigitChange}
                      onKeyDown={handleRoleOtpKeyDown}
                      isLoading={savingRole}
                      hasError={Boolean(roleModalError)}
                      compact
                      ariaLabelPrefix="Admin approval OTP digit"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRoleOtpStep('select');
                        setRoleModalError('');
                      }}
                      disabled={savingRole}
                      className="text-slate-500 hover:text-slate-800 dark:text-slate-400 font-semibold cursor-pointer"
                    >
                      ← রোল নির্বাচনে ফিরুন
                    </button>
                    <button
                      type="button"
                      disabled={roleOtpCooldown > 0 || roleOtpSending || savingRole}
                      onClick={requestRoleGrantOtp}
                      className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${roleOtpSending ? 'animate-spin' : ''}`} />
                      {roleOtpCooldown > 0 ? `পুনরায় পাঠান (${roleOtpCooldown}s)` : 'পুনরায় ওটিপি পাঠান'}
                    </button>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={closeRoleModal}
                      disabled={savingRole}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={savingRole || roleOtpDigits.join('').length !== 6}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {savingRole ? 'যাচাই হচ্ছে...' : 'ওটিপি যাচাই ও অ্যাডমিন বানান'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Bulk Import Modal */}
      <AdaptiveModalPortal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                শিক্ষার্থী বাল্ক ইমপোর্ট (CSV / Excel)
              </h3>
              <p className="text-[11px] text-slate-500">
                কলাম ফরম্যাট: name, email, phone, classLevel, targetExam, institution
              </p>
            </div>
            <button onClick={() => setBulkOpen(false)} className="p-1 text-slate-400 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl cursor-pointer hover:border-indigo-500">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-slate-700 dark:text-slate-200">
                .xlsx অথবা .csv ফাইল আপলোড করুন
              </span>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleBulkFileUpload} className="hidden" />
            </label>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                অথবা নিচে CSV টেক্সট পেস্ট করুন:
              </label>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  parseCsvText(e.target.value);
                }}
                placeholder="name,email,phone,classLevel,targetExam&#10;আরিফ হোসেন,arif@example.com,01711000000,HSC 2026,BUET"
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px]"
              />
            </div>

            {bulkParsedRows.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="font-bold mb-2">প্রিভিউ: {bulkParsedRows.length}টি সারি সনাক্ত হয়েছে</p>
                <div className="max-h-36 overflow-y-auto space-y-1 text-[11px]">
                  {bulkParsedRows.slice(0, 10).map((r, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-slate-200/50 pb-1">
                      <span className="font-semibold">{r.name || '(নাম নেই)'}</span>
                      <span className="text-slate-500">{r.email || r.phone || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {bulkResult && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-xs space-y-1">
                <p className="font-bold text-emerald-700">
                  ইমপোর্ট সম্পন্ন: {bulkResult.importedCount} জন যোগ হয়েছে, {bulkResult.skippedCount}টি স্কিপ হয়েছে।
                </p>
                {Array.isArray(bulkResult.errors) && bulkResult.errors.length > 0 && (
                  <p className="text-rose-600 text-[11px]">
                    ত্রুটি/ডুপ্লিকেট: {bulkResult.errors.slice(0, 3).map((e: any) => `${e.row}: ${e.reason}`).join(' | ')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">
              বন্ধ করুন
            </button>
            <button
              type="button"
              disabled={bulkImporting || bulkParsedRows.length === 0}
              onClick={handleRunBulkImport}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {bulkImporting ? 'ইমপোর্ট হচ্ছে...' : 'ইমপোর্ট নিশ্চিত করুন'}
            </button>
          </div>
        </div>
      </AdaptiveModalPortal>

      {/* Direct Create User Modal (Student / Teacher / Admin with OTP) */}
      <AdaptiveModalPortal
        isOpen={createOpen}
        onClose={() => !creatingUser && setCreateOpen(false)}
        baseZIndex={75}
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 shadow-xl space-y-3 max-h-full overflow-y-auto overscroll-contain touch-pan-y">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {createOtpStep === 'otp' ? 'নতুন অ্যাডমিন ওটিপি যাচাই' : 'নতুন ইউজার তৈরি করুন'}
                </h3>
                <p className="text-[11px] text-slate-500">শিক্ষার্থী, শিক্ষক বা অ্যাডমিন অ্যাকাউন্ট সরাসরি যুক্ত করুন</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => !creatingUser && setCreateOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {createError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreateUserSubmit} className="space-y-3 text-xs">
            {createOtpStep === 'form' ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { role: 'student', label: 'শিক্ষার্থী' },
                      { role: 'teacher', label: 'শিক্ষক' },
                      { role: 'admin', label: 'অ্যাডমিন (ওটিপি)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, role: item.role })}
                      className={`py-2 px-2.5 rounded-xl border font-bold text-center cursor-pointer transition-colors ${
                        createForm.role === item.role
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">পূর্ণ নাম *</label>
                    <input
                      type="text"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      placeholder="যেমন: তানভীর আহমেদ"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ইমেইল {createForm.role === 'admin' ? '*' : ''}
                    </label>
                    <input
                      type="email"
                      required={createForm.role === 'admin'}
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      placeholder="user@example.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">মোবাইল নম্বর</label>
                    <input
                      type="text"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">পাসওয়ার্ড *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={createForm.password}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">শ্রেণি / পদবি</label>
                    <input
                      type="text"
                      value={createForm.classLevel}
                      onChange={(e) => setCreateForm({ ...createForm, classLevel: e.target.value })}
                      placeholder="যেমন: HSC 2026 / BCS"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">শিক্ষাপ্রতিষ্ঠান</label>
                    <input
                      type="text"
                      value={createForm.institution}
                      onChange={(e) => setCreateForm({ ...createForm, institution: e.target.value })}
                      placeholder="যেমন: ঢাকা বিশ্ববিদ্যালয়"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                </div>

                {createForm.role === 'admin' && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-[11px] flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      নিরাপত্তার স্বার্থে নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি করতে আপনার নিবন্ধিত অ্যাডমিন ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি যাচাই করতে হবে।
                    </span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser || createOtpSending}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {createOtpSending
                      ? 'ওটিপি পাঠানো হচ্ছে...'
                      : createForm.role === 'admin'
                      ? 'ইমেইলে ওটিপি পাঠান'
                      : creatingUser
                      ? 'তৈরি হচ্ছে...'
                      : 'অ্যাকাউন্ট তৈরি করুন'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 text-[11px] leading-relaxed">
                  <p className="font-bold flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span>ওটিপি পাঠানো হয়েছে</span>
                  </p>
                  <p className="mt-0.5 text-emerald-700 dark:text-emerald-300">
                    আপনার ইমেইল (<span className="font-semibold">{createOtpMaskedEmail}</span>)-এ পাঠানো ৬ সংখ্যার কোডটি দিন। যাচাই সম্পন্ন হলে{' '}
                    <strong>{createForm.name}</strong> নতুন অ্যাডমিন হিসেবে যুক্ত হবেন।
                  </p>
                </div>

                <div className="py-1">
                  <OtpVideoDigitBoxes
                    digits={createOtpDigits}
                    inputRefs={createOtpInputRefs}
                    onDigitChange={handleCreateOtpDigitChange}
                    onKeyDown={handleCreateOtpKeyDown}
                    isLoading={creatingUser}
                    hasError={Boolean(createError)}
                    compact
                    ariaLabelPrefix="New admin OTP digit"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateOtpStep('form');
                      setCreateError('');
                    }}
                    disabled={creatingUser}
                    className="text-slate-500 hover:text-slate-800 dark:text-slate-400 font-semibold cursor-pointer"
                  >
                    ← তথ্যে ফিরে যান
                  </button>
                  <button
                    type="button"
                    disabled={createOtpCooldown > 0 || createOtpSending || creatingUser}
                    onClick={requestCreateAdminOtpCode}
                    className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${createOtpSending ? 'animate-spin' : ''}`} />
                    {createOtpCooldown > 0 ? `পুনরায় পাঠান (${createOtpCooldown}s)` : 'পুনরায় ওটিপি পাঠান'}
                  </button>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    disabled={creatingUser}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser || createOtpDigits.join('').length !== 6}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {creatingUser ? 'যাচাই ও তৈরি হচ্ছে...' : 'ওটিপি যাচাই ও অ্যাডমিন তৈরি করুন'}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </AdaptiveModalPortal>

      {/* Delete User Confirmation Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(deletingUser)}
        onClose={() => !deletingInProgress && setDeletingUser(null)}
        baseZIndex={80}
        backdropClassName="bg-slate-900/65 backdrop-blur-xs"
      >
        {deletingUser && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলবেন?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  আপনি কি নিশ্চিত যে <strong>{deletingUser.name}</strong> ({deletingUser.email || deletingUser.phone || deletingUser.rollNumber}) অ্যাকাউন্টটি মুছে ফেলতে চান? এই কাজটি আর ফিরিয়ে আনা যাবে না।
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={() => setDeletingUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {deletingInProgress ? 'মুছে ফেলা হচ্ছে...' : 'স্থায়ীভাবে মুছে ফেলুন'}
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
