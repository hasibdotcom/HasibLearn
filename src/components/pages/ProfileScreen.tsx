import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  GraduationCap,
  Award,
  Flame,
  Bookmark,
  ChevronRight,
  Edit3,
  CheckCircle2,
  Settings,
  ShieldCheck,
  Clock,
  BookOpen,
  Trophy,
  History,
  Lock,
  Eye,
  EyeOff,
  Crown,
  CreditCard,
  Receipt,
  Calendar,
  X,
  FileCheck,
  Check,
  Copy,
  Hash,
  Bell,
  LogOut,
  LogIn,
  MapPin,
  Trash2,
  Camera,
  Loader2,
  User as UserIcon,
  Phone,
  Mail,
  Sparkles,
  Upload,
  Building,
} from 'lucide-react';
import {
  UserProfile,
  ScreenType,
  AchievementBadge,
  LearningActivity,
  StudentProgress,
  DailyGoal,
  StudyStreak,
  PaymentTransaction,
  Entitlement,
} from '../../types';
import { Button } from '../common/Button';
import { authService } from '../../services/authService';
import { progressGamificationService } from '../../services/progressGamificationService';
import { entitlementService } from '../../services/entitlementService';
import { certificateService } from '../../services/certificateService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { paymentService } from '../../services/paymentService';
import { teacherApplicationService, TeacherApplication } from '../../services/teacherApplicationService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  BOY_CHARACTER_AVATARS,
  GIRL_CHARACTER_AVATARS,
  sanitizeAvatarSrc,
  compressAvatarImageFile,
  getDefaultAvatarForUser,
} from '../../constants/defaultAvatars';
import { navigationService } from '../../services/navigationService';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { readDraft, removeDraft, writeDraft } from '../../utils/draftStorage';
import { settingsService, SocialMediaLink } from '../../services/settingsService';
import {
  getSocialPlatformMeta,
  renderSocialPlatformIcon,
  sanitizeExternalSocialHref,
} from '../common/PublicAdminProfileModal';

interface ProfileScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onUpdateUser: (updated: UserProfile) => void;
  onLogout?: () => void | Promise<void>;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onNavigate,
  onUpdateUser,
  onLogout,
}) => {
  const { isAdmin, isPreviewMode } = useAdminEdit();
  useEditablePage(
    {
      pageKey: 'profile_dashboard',
      pageTitleBn: 'প্রোফাইল ও ড্যাশবোর্ড',
      pageType: 'profile',
    },
    {
      pageTitleBn: 'প্রোফাইল ও ড্যাশবোর্ড',
      pageType: 'profile',
    }
  );

  const [activeTab, setActiveTab] = useState<'profile' | 'achievements' | 'activity' | 'purchases' | 'certificates'>(() => {
    if (navigationService.isRestoringBack()) {
      const saved = navigationService.getScreenUiState<{ activeTab?: 'profile' | 'achievements' | 'activity' | 'purchases' | 'certificates' }>('profile_screen');
      if (saved?.activeTab) return saved.activeTab;
    }
    return 'profile';
  });
  useEffect(() => {
    navigationService.setScreenUiState('profile_screen', { activeTab });
  }, [activeTab]);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || user?.phoneNumber || '');
  const [classLevel, setClassLevel] = useState(user?.classLevel || '');
  const [targetExam, setTargetExam] = useState(user?.targetExam || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'বাংলা');
  const [learningGoal, setLearningGoal] = useState(user?.learningGoal || '');
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>(user?.preferredSubjects || []);
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [upazila, setUpazila] = useState(user?.upazila || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [division, setDivision] = useState(user?.division || '');
  const [capitalCity, setCapitalCity] = useState(user?.capitalCity || '');
  const [country, setCountry] = useState(user?.country || '');
  const [address, setAddress] = useState(user?.address || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(sanitizeAvatarSrc(user?.avatarUrl || user?.photoURL));
  const [profileAvatarTab, setProfileAvatarTab] = useState<'boy' | 'girl' | 'custom'>('boy');
  const [editIsPremium, setEditIsPremium] = useState<boolean>(Boolean(user?.isPremium));
  const [editPoints, setEditPoints] = useState<string>(String(user?.points ?? 0));
  const [editRank, setEditRank] = useState<string>(String(user?.rank ?? 0));
  const [editStreakDays, setEditStreakDays] = useState<string>(String(user?.streakDays ?? 0));
  const [editExamsTaken, setEditExamsTaken] = useState<string>(String(user?.examsTaken ?? 0));
  const [editAvgAccuracy, setEditAvgAccuracy] = useState<string>(String(user?.avgAccuracy ?? 0));
  const [editJoinedDate, setEditJoinedDate] = useState<string>(user?.joinedDate || '');
  const [editTeacherTitleBn, setEditTeacherTitleBn] = useState<string>(user?.teacherTitleBn || '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copyRollSuccess, setCopyRollSuccess] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const editCardRef = useRef<HTMLDivElement | null>(null);

  const [achievements, setAchievements] = useState<AchievementBadge[]>([]);
  const [activities, setActivities] = useState<LearningActivity[]>([]);
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [streak, setStreak] = useState<StudyStreak | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(
    user?.showOnPublicLeaderboard ?? true
  );

  const [activeEntitlement, setActiveEntitlement] = useState<Entitlement | null>(null);
  const [purchases, setPurchases] = useState<PaymentTransaction[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialMediaLink[]>(() =>
    settingsService.getSocialLinksSync()
  );

  useEffect(() => {
    const unsub = settingsService.subscribeSocialLinks((links) => {
      setSocialLinks(links);
    });
    settingsService.fetchSocialLinks().catch(() => {});
    return () => unsub();
  }, []);

  // Teacher Application State
  const [myApplication, setMyApplication] = useState<TeacherApplication | null>(null);
  const [showTeacherAppModal, setShowTeacherAppModal] = useState(false);
  const teacherAppDraftKey = `teacher_app_draft_${user?.id || 'guest'}`;
  const inlineProfileDraftKey = user?.id ? `profile_inline_draft_${user.id}` : '';
  const [appForm, setAppForm, clearTeacherAppDraft] = usePersistentDraft(
    teacherAppDraftKey,
    () => ({
      applicantName: user?.name || '',
      applicantEmail: user?.email || '',
      applicantPhone: user?.phoneNumber || user?.phone || '',
      institutionBn: user?.institution || '',
      titleBn: '',
      subjectsBn: 'পদার্থবিজ্ঞান, উচ্চতর গণিত',
      reasonBn: '',
      bioBn: '',
      extraInfoBn: '',
      experienceYears: 2,
    })
  );
  const [appSubmitting, setAppSubmitting] = useState(false);
  const [appMsg, setAppMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const syncEditFormFromUser = useCallback((sourceUser: UserProfile | null) => {
    setName(sourceUser?.name || '');
    setEmail(sourceUser?.email || '');
    setPhone(sourceUser?.phone || sourceUser?.phoneNumber || '');
    setClassLevel(sourceUser?.classLevel || '');
    setTargetExam(sourceUser?.targetExam || '');
    setDepartment(sourceUser?.department || '');
    setInstitution(sourceUser?.institution || '');
    setPreferredLanguage(sourceUser?.preferredLanguage || 'বাংলা');
    setLearningGoal(sourceUser?.learningGoal || '');
    setPreferredSubjects(Array.isArray(sourceUser?.preferredSubjects) ? sourceUser.preferredSubjects : []);
    setDateOfBirth(sourceUser?.dateOfBirth || '');
    setGender(sourceUser?.gender || '');
    setUpazila(sourceUser?.upazila || '');
    setDistrict(sourceUser?.district || '');
    setDivision(sourceUser?.division || '');
    setCapitalCity(sourceUser?.capitalCity || '');
    setCountry(sourceUser?.country || '');
    setAddress(sourceUser?.address || '');
    setBio(sourceUser?.bio || '');
    const sanitized = sanitizeAvatarSrc(sourceUser?.avatarUrl || sourceUser?.photoURL);
    setAvatarUrl(sanitized);
    if (GIRL_CHARACTER_AVATARS.some((a) => a.url === sanitized)) {
      setProfileAvatarTab('girl');
    } else if (BOY_CHARACTER_AVATARS.some((a) => a.url === sanitized) || !sanitized) {
      setProfileAvatarTab('boy');
    } else {
      setProfileAvatarTab('custom');
    }
    setEditIsPremium(Boolean(sourceUser?.isPremium));
    setEditPoints(String(sourceUser?.points ?? 0));
    setEditRank(String(sourceUser?.rank ?? 0));
    setEditStreakDays(String(sourceUser?.streakDays ?? 0));
    setEditExamsTaken(String(sourceUser?.examsTaken ?? 0));
    setEditAvgAccuracy(String(sourceUser?.avgAccuracy ?? 0));
    setEditJoinedDate(sourceUser?.joinedDate || '');
    setEditTeacherTitleBn(sourceUser?.teacherTitleBn || '');
    setShowOnLeaderboard(sourceUser?.showOnPublicLeaderboard ?? true);
  }, []);

  const inlineHydratedUserRef = useRef<string>('');

  useEffect(() => {
    const uid = user?.id || '';
    if (!uid) {
      inlineHydratedUserRef.current = '';
      syncEditFormFromUser(null);
      return;
    }

    if (inlineHydratedUserRef.current !== uid) {
      inlineHydratedUserRef.current = uid;
      const saved = inlineProfileDraftKey
        ? readDraft<Record<string, any>>(inlineProfileDraftKey)
        : { found: false };
      if (saved.found && saved.value) {
        const d = saved.value;
        if (typeof d.isEditing === 'boolean') setIsEditing(d.isEditing);
        if (d.name !== undefined) setName(d.name);
        if (d.email !== undefined) setEmail(d.email);
        if (d.phone !== undefined) setPhone(d.phone);
        if (d.classLevel !== undefined) setClassLevel(d.classLevel);
        if (d.targetExam !== undefined) setTargetExam(d.targetExam);
        if (d.department !== undefined) setDepartment(d.department);
        if (d.institution !== undefined) setInstitution(d.institution);
        if (d.preferredLanguage !== undefined) setPreferredLanguage(d.preferredLanguage);
        if (d.learningGoal !== undefined) setLearningGoal(d.learningGoal);
        if (Array.isArray(d.preferredSubjects)) setPreferredSubjects(d.preferredSubjects);
        if (d.dateOfBirth !== undefined) setDateOfBirth(d.dateOfBirth);
        if (d.gender !== undefined) setGender(d.gender);
        if (d.upazila !== undefined) setUpazila(d.upazila);
        if (d.district !== undefined) setDistrict(d.district);
        if (d.division !== undefined) setDivision(d.division);
        if (d.capitalCity !== undefined) setCapitalCity(d.capitalCity);
        if (d.country !== undefined) setCountry(d.country);
        if (d.address !== undefined) setAddress(d.address);
        if (d.bio !== undefined) setBio(d.bio);
        if (d.avatarUrl !== undefined) setAvatarUrl(d.avatarUrl);
        if (d.profileAvatarTab !== undefined) setProfileAvatarTab(d.profileAvatarTab);
        if (typeof d.editIsPremium === 'boolean') setEditIsPremium(d.editIsPremium);
        if (d.editPoints !== undefined) setEditPoints(d.editPoints);
        if (d.editRank !== undefined) setEditRank(d.editRank);
        if (d.editStreakDays !== undefined) setEditStreakDays(d.editStreakDays);
        if (d.editExamsTaken !== undefined) setEditExamsTaken(d.editExamsTaken);
        if (d.editAvgAccuracy !== undefined) setEditAvgAccuracy(d.editAvgAccuracy);
        if (d.editJoinedDate !== undefined) setEditJoinedDate(d.editJoinedDate);
        if (d.editTeacherTitleBn !== undefined) setEditTeacherTitleBn(d.editTeacherTitleBn);
        return;
      }
    }

    // CRITICAL: Do NOT overwrite active unsaved form fields if user is currently editing or has a draft!
    if (isEditing || (inlineProfileDraftKey && readDraft(inlineProfileDraftKey).found)) return;
    syncEditFormFromUser(user);
  }, [isEditing, user, inlineProfileDraftKey, syncEditFormFromUser]);

  useEffect(() => {
    if (!user?.id || !inlineProfileDraftKey || !isEditing) return;
    writeDraft(inlineProfileDraftKey, {
      isEditing,
      name,
      email,
      phone,
      classLevel,
      targetExam,
      department,
      institution,
      preferredLanguage,
      learningGoal,
      preferredSubjects,
      dateOfBirth,
      gender,
      upazila,
      district,
      division,
      capitalCity,
      country,
      address,
      bio,
      avatarUrl,
      profileAvatarTab,
      editIsPremium,
      editPoints,
      editRank,
      editStreakDays,
      editExamsTaken,
      editAvgAccuracy,
      editJoinedDate,
      editTeacherTitleBn,
    });
  }, [
    user?.id,
    inlineProfileDraftKey,
    isEditing,
    name,
    email,
    phone,
    classLevel,
    targetExam,
    department,
    institution,
    preferredLanguage,
    learningGoal,
    preferredSubjects,
    dateOfBirth,
    gender,
    upazila,
    district,
    division,
    capitalCity,
    country,
    address,
    bio,
    avatarUrl,
    profileAvatarTab,
    editIsPremium,
    editPoints,
    editRank,
    editStreakDays,
    editExamsTaken,
    editAvgAccuracy,
    editJoinedDate,
    editTeacherTitleBn,
  ]);

  const loadData = useCallback(async () => {
    if (!user) {
      setAchievements([]);
      setActivities([]);
      setProgress(null);
      setDailyGoal(null);
      setStreak(null);
      setUnreadNotificationsCount(0);
      setActiveEntitlement(null);
      setPurchases([]);
      setMyApplication(null);
      return;
    }

    const [badges, acts, p, g, s] = await Promise.all([
      progressGamificationService.getAchievements(),
      progressGamificationService.getActivities(),
      progressGamificationService.getProgress(),
      progressGamificationService.getDailyGoal(),
      progressGamificationService.getStreak(),
    ]);
    setAchievements(badges);
    setActivities(acts);
    setProgress(p);
    setDailyGoal(g);
    setStreak(s);
    setUnreadNotificationsCount(progressGamificationService.getUnreadNotificationCountSync());

    const active = entitlementService.getUserActiveEntitlement(user.id);
    setActiveEntitlement(active);
    const userPurchases = paymentService.getUserTransactions(user.id);
    setPurchases(userPurchases);

    const app = await teacherApplicationService.getMyApplication(user.id, user.email);
    setMyApplication(app);
  }, [user]);

  useEffect(() => {
    void loadData();
    const unsubProgress = progressGamificationService.subscribe(() => {
      void loadData();
    });
    const unsubEnt = entitlementService.subscribe(() => {
      void loadData();
    });
    const unsubPay = paymentService.subscribe(() => {
      void loadData();
    });
    const unsubApp = teacherApplicationService.subscribe(() => {
      void loadData();
    });
    return () => {
      unsubProgress();
      unsubEnt();
      unsubPay();
      unsubApp();
    };
  }, [loadData]);

  const openTeacherAppModal = () => {
    setAppMsg(null);
    const existingDraft = readDraft<typeof appForm>(teacherAppDraftKey);
    if (!existingDraft.found) {
      setAppForm({
        applicantName: user?.name || myApplication?.applicantName || '',
        applicantEmail: user?.email || myApplication?.applicantEmail || '',
        applicantPhone: user?.phoneNumber || user?.phone || myApplication?.applicantPhone || '',
        institutionBn: myApplication?.institutionBn || user?.institution || '',
        titleBn: myApplication?.titleBn || '',
        subjectsBn: myApplication?.subjectsBn?.join(', ') || 'পদার্থবিজ্ঞান, উচ্চতর গণিত',
        reasonBn: myApplication?.reasonBn || '',
        bioBn: myApplication?.bioBn || '',
        extraInfoBn: myApplication?.extraInfoBn || '',
        experienceYears: myApplication?.experienceYears ?? 2,
      });
    }
    setShowTeacherAppModal(true);
  };

  const handleSubmitTeacherApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (isPreviewMode) {
      setAppMsg({ type: 'error', text: 'Preview Mode থেকে আবেদন জমা দেওয়া যাবে না।' });
      return;
    }
    setAppSubmitting(true);
    setAppMsg(null);
    try {
      const parsedSubjects = appForm.subjectsBn
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await teacherApplicationService.submitApplication({
        user,
        applicantName: appForm.applicantName.trim() || user.name,
        applicantPhone: appForm.applicantPhone.trim() || user.phoneNumber || user.phone || '',
        applicantEmail: appForm.applicantEmail.trim() || user.email || '',
        institutionBn: appForm.institutionBn || user.institution || '',
        titleBn: appForm.titleBn.trim() || 'বিষয়ভিত্তিক শিক্ষক',
        subjectsBn: parsedSubjects,
        reasonBn: appForm.reasonBn.trim(),
        bioBn: appForm.bioBn.trim() || appForm.reasonBn.trim(),
        extraInfoBn: appForm.extraInfoBn.trim(),
        experienceYears: Number(appForm.experienceYears) || 1,
      });

      clearTeacherAppDraft();
      setAppMsg({ type: 'success', text: res.message });
      setMyApplication(res.application);
      setTimeout(() => {
        setShowTeacherAppModal(false);
        setAppMsg(null);
      }, 2200);
    } catch (err: any) {
      setAppMsg({ type: 'error', text: err.message || 'আবেদন জমা দিতে সমস্যা হয়েছে।' });
    } finally {
      setAppSubmitting(false);
    }
  };

  const togglePreferredSubject = (subject: string) => {
    setPreferredSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const isVerifiedAdminUser = authService.isVerifiedAdmin(user);

  const handleStartEditing = () => {
    const existingDraft = inlineProfileDraftKey ? readDraft(inlineProfileDraftKey) : { found: false };
    if (!existingDraft.found) {
      syncEditFormFromUser(user);
    }
    setProfileError(null);
    setActiveTab('profile');
    setIsEditing(true);
    setTimeout(() => {
      editCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSaveProfile = async () => {
    if (isSavingProfile) return;
    setProfileError(null);

    if (!name.trim() || name.trim().length < 2) {
      setProfileError('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (isVerifiedAdminUser && (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) {
      setProfileError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }

    const cleanPhone = phone.trim().replace(/[\s-]/g, '');
    if (cleanPhone && !/^(?:\+88|88)?(01[3-9]\d{8})$/.test(cleanPhone)) {
      setProfileError('সঠিক ১১ সংখ্যার বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX) অথবা খালি রাখুন।');
      return;
    }

    setIsSavingProfile(true);
    try {
      const cleanAvatar = sanitizeAvatarSrc(avatarUrl) || avatarUrl.trim();
      const updated = await authService.updateProfile({
        name: name.trim(),
        ...(isVerifiedAdminUser
          ? {
              email: cleanEmail,
              isPremium: editIsPremium,
              points: Math.max(0, Number(editPoints) || 0),
              rank: Math.max(0, Number(editRank) || 0),
              streakDays: Math.max(0, Number(editStreakDays) || 0),
              examsTaken: Math.max(0, Number(editExamsTaken) || 0),
              avgAccuracy: Math.min(100, Math.max(0, Number(editAvgAccuracy) || 0)),
              joinedDate: editJoinedDate.trim() || user?.joinedDate || 'আজ',
              teacherTitleBn: editTeacherTitleBn.trim(),
            }
          : {}),
        phone: cleanPhone,
        phoneNumber: cleanPhone,
        classLevel: classLevel.trim(),
        targetExam: targetExam.trim(),
        department: department.trim(),
        institution: institution.trim(),
        preferredLanguage: preferredLanguage.trim(),
        learningGoal: learningGoal.trim(),
        preferredSubjects,
        dateOfBirth: dateOfBirth.trim(),
        gender: gender.trim(),
        upazila: upazila.trim(),
        district: district.trim(),
        division: division.trim(),
        capitalCity: capitalCity.trim(),
        country: country.trim(),
        address: address.trim(),
        bio: bio.trim(),
        avatarUrl: cleanAvatar,
        photoURL: cleanAvatar,
        showOnPublicLeaderboard: showOnLeaderboard,
      });
      if (inlineProfileDraftKey) {
        removeDraft(inlineProfileDraftKey);
      }
      onUpdateUser(updated);
      setIsEditing(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err?.message || 'প্রোফাইল তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleToggleLeaderboardPrivacy = async () => {
    if (isPreviewMode || !user) return;
    const nextVal = !showOnLeaderboard;
    setShowOnLeaderboard(nextVal);
    try {
      const updated = await authService.updateProfile({ showOnPublicLeaderboard: nextVal });
      onUpdateUser(updated);
    } catch {
      onUpdateUser({ ...user, showOnPublicLeaderboard: nextVal });
    }
  };

  const handleLogoutClick = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      } else {
        await authService.logout();
        onNavigate('login');
      }
    } finally {
      setLoggingOut(false);
    }
  };

  // Unauthenticated view: clean login call-to-action with ZERO personal XP/rank/stats
  if (!user) {
    return (
      <div className="flex-1 bg-[#F8FAFC] dark:bg-[#0B1221] pb-20 px-4 pt-8">
        <div className="max-w-md mx-auto p-6 rounded-3xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-sm text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
            <LogIn className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC]">
              প্রোফাইল দেখতে লগইন করুন
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              আপনার পড়াশোনার অগ্রগতি, র‍্যাংক, স্ট্রিক, অর্জন এবং অ্যাকাউন্ট সেটিংস দেখতে লগইন করুন।
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => onNavigate('login')}
            className="min-h-[44px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl"
          >
            লগইন / অ্যাকাউন্ট তৈরি করুন
          </Button>
        </div>
      </div>
    );
  }

  const displayName = user.name?.trim() || 'শিক্ষার্থী';
  const avatarSrc =
    sanitizeAvatarSrc(user.photoURL || user.avatarUrl) ||
    getDefaultAvatarForUser(user.gender, user.uid || user.id || user.rollNumber || displayName);
  const initialLetter = displayName.charAt(0);
  const totalPoints = isVerifiedAdminUser
    ? (user.points ?? progress?.totalPoints ?? 0)
    : (progress?.totalPoints ?? user.points ?? 0);
  const currentRank = user.rank && user.rank > 0 ? `#${user.rank}` : '—';
  const currentStreak = isVerifiedAdminUser
    ? (user.streakDays ?? streak?.currentStreak ?? progress?.currentStreak ?? 0)
    : (streak?.currentStreak ?? progress?.currentStreak ?? user.streakDays ?? 0);
  const longestStreak = streak?.longestStreak ?? progress?.longestStreak ?? 0;
  const accuracy = isVerifiedAdminUser
    ? (user.avgAccuracy ?? progress?.accuracy ?? 0)
    : (progress?.accuracy ?? user.avgAccuracy ?? 0);
  const totalMinutes = progress?.totalStudyTimeMinutes ?? 0;
  const studyHours = Math.floor(totalMinutes / 60);
  const studyMinutes = totalMinutes % 60;
  const classesCompleted = progress?.classesCompleted ?? 0;
  const courseCompletionPct = progress?.courseCompletionPercentage ?? 0;
  const coursesEnrolled = progress?.coursesEnrolled ?? 0;
  const completedExams = progress?.completedExams ?? user.examsTaken ?? 0;
  const goalPct = dailyGoal?.completionPercentage ?? 0;
  const unlockedCount = achievements.filter((a) => a.isUnlocked).length;
  const isPremiumUser =
    Boolean(user.isPremium) ||
    user.role === 'teacher' ||
    activeEntitlement !== null ||
    (isVerifiedAdminUser && user.isPremium !== false);
  const certificates = certificateService.getStudentCertificates(user.id || '', user.rollNumber);

  const formattedJoinedDate = (() => {
    if (isVerifiedAdminUser && user.joinedDate && user.joinedDate !== 'আজ') {
      return user.joinedDate;
    }
    const raw = user.createdAt || user.joinedDate;
    if (!raw) return '—';
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return raw;
    try {
      return dt.toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dt.toISOString().split('T')[0];
    }
  })();

  return (
    <div className="flex-1 bg-[#F8FAFC] dark:bg-[#0B1221] text-[#0F172A] dark:text-[#F8FAFC] pb-20 space-y-4">
      {/* Luxury Profile Identity Header Card (Crisp White + Deep Teal + Emerald Accents) */}
      <EditableElement
        elementKey="profile_header_card"
        titleBn="প্রোফাইল হেডার ও স্ট্যাটাস কার্ড"
        type="header"
        initialData={{ titleBn: displayName, subtitleBn: user.teacherTitleBn || user.classLevel || 'শিক্ষার্থী' }}
        disableDirectClick
      >
        <div className="bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#0D9488] text-white px-4 pt-5 pb-6 rounded-b-3xl shadow-md">
          <div className="max-w-3xl mx-auto">
            {/* Top Bar Actions (Settings shortcut) */}
            <div className="flex items-center justify-between mb-3 gap-2">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                {isVerifiedAdminUser ? 'অ্যাডমিন প্রোফাইল' : 'শিক্ষার্থী প্রোফাইল'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                <AdminQuickEditToggle tone="dark" compact />
                <button
                  type="button"
                  onClick={handleStartEditing}
                  className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="প্রোফাইল সম্পাদনা করুন"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>এডিট</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="সেটিংস"
                >
                  <Settings className="w-4 h-4" />
                  <span>সেটিংস</span>
                </button>
              </div>
            </div>

            {/* Identity Block */}
            <div className="flex flex-col items-center text-center">
              <div className="relative inline-block mb-3">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl border-2 border-white/85 object-cover shadow-lg mx-auto bg-[#04241B]"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl border-2 border-white/85 bg-white/20 backdrop-blur-sm text-white flex items-center justify-center font-black text-2xl shadow-lg mx-auto">
                    {initialLetter}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleStartEditing}
                  title="প্রোফাইল ছবি বা তথ্য পরিবর্তন করুন"
                  className="absolute -bottom-1 -right-1 p-1.5 bg-white text-[#0A5363] hover:bg-emerald-50 rounded-xl ring-2 ring-[#10B981] shadow-md cursor-pointer transition-transform active:scale-95"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h2 className="text-lg font-black tracking-tight text-white">{displayName}</h2>
                {isPremiumUser && (
                  <span className="px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full inline-flex items-center gap-1 shadow-xs">
                    <Crown className="w-3 h-3 fill-current" /> PRO
                  </span>
                )}
              </div>

              <p className="text-xs text-emerald-100 mt-1">
                {user.teacherTitleBn ? `${user.teacherTitleBn} · ` : ''}
                {user.classLevel || 'শ্রেণি নির্ধারিত নেই'}
                {user.institution ? ` · ${user.institution}` : ''}
              </p>

              {/* Permanent Roll Number Pill */}
              <div className="inline-flex items-center gap-2 mt-2.5 px-3 py-1 bg-white/15 backdrop-blur-md rounded-full border border-white/25 text-xs text-white font-mono tracking-wider font-bold">
                <span>রোল: {user.rollNumber || '—'}</span>
                {user.rollNumber && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(user.rollNumber!);
                      setCopyRollSuccess(true);
                      setTimeout(() => setCopyRollSuccess(false), 2000);
                    }}
                    className="text-emerald-100 hover:text-white p-1 transition-colors cursor-pointer"
                    title="স্থায়ী রোল নম্বর কপি করুন"
                    aria-label="স্থায়ী রোল নম্বর কপি করুন"
                  >
                    {copyRollSuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            {/* 4 Core Real-Data Stat Badges */}
            <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-white/15 text-center">
              <div
                style={{ '--hl-stagger': 0 } as React.CSSProperties}
                className="hl-premier-stagger hl-premier-card p-2.5 rounded-2xl bg-white/12 border border-white/15"
              >
                <span className="text-sm font-black font-english tabular-nums text-amber-300 block">
                  {totalPoints} XP
                </span>
                <p className="text-[10px] text-emerald-100 mt-0.5">মোট পয়েন্ট</p>
              </div>
              <div
                style={{ '--hl-stagger': 1 } as React.CSSProperties}
                className="hl-premier-stagger hl-premier-card p-2.5 rounded-2xl bg-white/12 border border-white/15"
              >
                <span className="text-sm font-black font-english tabular-nums text-white block">
                  {currentRank}
                </span>
                <p className="text-[10px] text-emerald-100 mt-0.5">র‍্যাংক</p>
              </div>
              <div
                style={{ '--hl-stagger': 2 } as React.CSSProperties}
                className="hl-premier-stagger hl-premier-card p-2.5 rounded-2xl bg-white/12 border border-white/15"
              >
                <span className="text-sm font-black font-english tabular-nums text-amber-300 flex items-center justify-center gap-0.5">
                  <Flame className="w-3.5 h-3.5 fill-amber-300 shrink-0" />
                  {currentStreak} দিন
                </span>
                <p className="text-[10px] text-emerald-100 mt-0.5">স্ট্রিক</p>
              </div>
              <div
                style={{ '--hl-stagger': 3 } as React.CSSProperties}
                className="hl-premier-stagger hl-premier-card p-2.5 rounded-2xl bg-white/12 border border-white/15"
              >
                <span className="text-sm font-black font-english tabular-nums text-emerald-200 block">
                  {accuracy}%
                </span>
                <p className="text-[10px] text-emerald-100 mt-0.5">নির্ভুলতা</p>
              </div>
            </div>
          </div>
        </div>
      </EditableElement>

      <div className="px-4 space-y-4 max-w-3xl mx-auto">
        {/* Navigation Tabs */}
        <EditableElement
          elementKey="profile_tabs"
          titleBn="প্রোফাইল নেভিগেশন ট্যাব"
          type="structure"
        >
          <div className="grid grid-cols-5 gap-1 p-1 bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] rounded-2xl text-[10px] sm:text-[11px] font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`min-h-[40px] py-2 rounded-xl transition-all cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              প্রোফাইল
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('achievements')}
              className={`min-h-[40px] py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'achievements'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Trophy className={`w-3 h-3 shrink-0 ${activeTab === 'achievements' ? 'text-amber-200' : 'text-amber-500'}`} />
              <span className="hidden sm:inline">অর্জন</span>
              <span className="tabular-nums">({unlockedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`min-h-[40px] py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'activity'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <History className={`w-3 h-3 shrink-0 ${activeTab === 'activity' ? 'text-emerald-100' : 'text-[#0D9488] dark:text-[#2DD4BF]'}`} />
              <span>অ্যাক্টিভিটি</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('certificates')}
              className={`min-h-[40px] py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'certificates'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Award className={`w-3 h-3 shrink-0 ${activeTab === 'certificates' ? 'text-amber-200' : 'text-amber-600'}`} />
              <span>সনদপত্র</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('purchases')}
              className={`min-h-[40px] py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'purchases'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <CreditCard className={`w-3 h-3 shrink-0 ${activeTab === 'purchases' ? 'text-emerald-200' : 'text-emerald-600'}`} />
              <span>অর্ডার</span>
            </button>
          </div>
        </EditableElement>

        {savedSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>প্রোফাইলের তথ্য সফলভাবে আপডেট হয়েছে!</span>
          </div>
        )}

        {/* TAB 1: PROFILE OVERVIEW & MOVED HEADER CONTROLS */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            {/* Moved Control 1: Crown PRO Membership & Rank Achievement Card */}
            <div
              style={{ '--hl-stagger': 0 } as React.CSSProperties}
              className="hl-premier-stagger hl-premier-card p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                  <Crown className="w-5 h-5 fill-slate-950" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {isPremiumUser ? 'Hasib Learn PRO সক্রিয়' : 'Hasib Learn মেম্বারশিপ ও র‍্যাংক'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-[#ECFDF5] dark:bg-[#1E293B] text-[#059669] dark:text-[#34D399] tabular-nums">
                      র‍্যাংক {currentRank} · {totalPoints} XP
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {isPremiumUser
                      ? 'সকল প্রিমিয়াম কোর্স, প্রশ্নব্যাংক ও মডেল টেস্ট আনলক রয়েছে'
                      : 'প্রো মেম্বারশিপে আপগ্রেড করে সকল প্রিমিয়াম ফিচার আনলক করুন'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('premium')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#0A5363] to-[#059669] hover:brightness-105 text-white text-xs font-bold shrink-0 cursor-pointer shadow-xs transition-all"
              >
                {isPremiumUser ? 'প্ল্যান দেখুন' : 'PRO আপগ্রেড'}
              </button>
            </div>

            {/* Moved Control 2: Fire Study Streak & Learning Activity Summary */}
            <div
              style={{ '--hl-stagger': 1 } as React.CSSProperties}
              className="hl-premier-stagger hl-premier-card p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5 fill-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      স্ট্রিক ও পড়াশোনার অ্যাক্টিভিটি
                    </h3>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      চলতি স্ট্রিক: {currentStreak} দিন · সর্বোচ্চ: {longestStreak} দিন · দৈনিক লক্ষ্য: {goalPct}%
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#1E293B] text-[#059669] dark:text-[#34D399] text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-100 dark:hover:bg-[#273652] transition-colors cursor-pointer shrink-0"
                >
                  <span>বিস্তারিত</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-1">
                  <div className="flex items-center gap-1.5 text-[#64748B] dark:text-[#94A3B8] text-[11px] font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                    <span>মোট পড়ার সময়</span>
                  </div>
                  <p className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {studyHours} ঘণ্টা {studyMinutes} মি.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-1">
                  <div className="flex items-center gap-1.5 text-[#64748B] dark:text-[#94A3B8] text-[11px] font-semibold">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>ক্লাস ও কোর্স</span>
                  </div>
                  <p className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {classesCompleted}টি ক্লাস ({courseCompletionPct}%)
                  </p>
                  <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8] block tabular-nums">
                    এনরোল করা কোর্স: {coursesEnrolled}টি
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-1 col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-1.5 text-[#64748B] dark:text-[#94A3B8] text-[11px] font-semibold">
                    <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>পরীক্ষা সম্পন্ন</span>
                  </div>
                  <p className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {completedExams}টি পরীক্ষা
                  </p>
                </div>
              </div>
            </div>

            {/* Profile Details / Edit Card */}
            <EditableElement
              elementKey="profile_info_card"
              titleBn="ব্যক্তিগত ও একাডেমিক তথ্য কার্ড"
              type="card"
            >
              <div
                ref={editCardRef}
                style={{ '--hl-stagger': 2 } as React.CSSProperties}
                className="hl-premier-stagger p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#24324E]">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-[#059669] dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                        ব্যক্তিগত ও একাডেমিক তথ্য
                      </h3>
                      <p className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                        {isEditing ? 'প্রতিটি সেকশন অনুযায়ী তথ্য সাজিয়ে সংরক্ষণ করুন' : 'আপনার পরিচিতি, ঠিকানা ও পড়াশোনার তথ্য'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        syncEditFormFromUser(user);
                        setIsEditing(false);
                        setProfileError(null);
                      } else {
                        handleStartEditing();
                      }
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isEditing
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        : 'bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'বাতিল' : 'সম্পাদনা'}</span>
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-4 pt-1">
                    {profileError && (
                      <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                        {profileError}
                      </div>
                    )}

                    {/* Locked Read-Only Identifiers */}
                    <div className="p-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                        <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>
                          {isVerifiedAdminUser
                            ? 'স্থায়ী রোল নম্বর অপরিবর্তনীয় (অ্যাডমিন রোল নম্বর ছাড়া সব তথ্য পরিবর্তনযোগ্য)'
                            : 'রোল নম্বর এবং ইমেইল অপরিবর্তনীয় (পরিবর্তন করা যাবে না)'}
                        </span>
                      </div>
                      <div className={`grid grid-cols-1 ${isVerifiedAdminUser ? '' : 'sm:grid-cols-2'} gap-2`}>
                        <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] flex items-center justify-between gap-2">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">রোল নম্বর:</span>
                          <span className="font-mono font-bold text-[#0A5363] dark:text-emerald-300">{user.rollNumber || '—'}</span>
                        </div>
                        {!isVerifiedAdminUser && (
                          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] flex items-center justify-between gap-2 min-w-0">
                            <span className="text-[#64748B] dark:text-[#94A3B8] shrink-0">ইমেইল:</span>
                            <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{user.email || '—'}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section 1: Avatar Studio */}
                    <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-3">
                      <div className="flex items-center gap-3">
                        {sanitizeAvatarSrc(avatarUrl) ? (
                          <img
                            src={sanitizeAvatarSrc(avatarUrl)}
                            alt="Selected Avatar"
                            className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#059669]/80 bg-[#04241B] shrink-0 shadow-xs"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center font-black text-lg shrink-0">
                            {(name || displayName).charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400 shrink-0" />
                            <p className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                              ১. প্রোফাইল ছবি স্টুডিও
                            </p>
                          </div>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                            ১০টি বর্গাকার কোমল ক্যারেক্টার থেকে বাছুন বা নিজের ছবি দিন
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E]">
                        {[
                          { id: 'boy' as const, label: 'ছেলে (৫টি)' },
                          { id: 'girl' as const, label: 'মেয়ে (৫টি)' },
                          { id: 'custom' as const, label: 'আপলোড / লিংক' },
                        ].map((tab) => {
                          const active = profileAvatarTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setProfileAvatarTab(tab.id)}
                              className={`min-h-[34px] px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#059669] text-white shadow-xs'
                                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      {profileAvatarTab === 'custom' ? (
                        <div className="space-y-2.5">
                          <label className="w-full min-h-[48px] px-3 py-2.5 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-700/70 bg-emerald-50/60 dark:bg-emerald-950/25 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold text-[#059669] dark:text-emerald-300 cursor-pointer flex items-center justify-center gap-2 transition-colors">
                            <Upload className="w-4 h-4" />
                            <span>গ্যালারি থেকে ছবি আপলোড করুন</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.currentTarget.value = '';
                                if (!file) return;
                                try {
                                  const compressed = await compressAvatarImageFile(file);
                                  setAvatarUrl(compressed);
                                  setProfileError(null);
                                } catch (imgErr: any) {
                                  setProfileError(imgErr?.message || 'ছবি প্রসেস করা যায়নি।');
                                }
                              }}
                            />
                          </label>
                          <input
                            type="text"
                            value={avatarUrl}
                            onChange={(e) => setAvatarUrl(e.target.value)}
                            placeholder="অথবা ছবির সরাসরি লিংক (URL) লিখুন"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>
                      ) : (
                        <div className="grid grid-cols-5 gap-2">
                          {(profileAvatarTab === 'girl' ? GIRL_CHARACTER_AVATARS : BOY_CHARACTER_AVATARS).map((av) => {
                            const selected = avatarUrl === av.url;
                            return (
                              <button
                                key={av.id}
                                type="button"
                                onClick={() => setAvatarUrl(av.url)}
                                aria-label={av.altBn}
                                aria-pressed={selected}
                                className={`relative flex items-center justify-center p-1 rounded-2xl border-2 transition-all cursor-pointer ${
                                  selected
                                    ? 'border-[#059669] bg-emerald-50/90 dark:bg-emerald-950/50 scale-[1.03] shadow-xs'
                                    : 'border-slate-200/70 dark:border-slate-700/60 bg-white dark:bg-[#131D33] hover:border-emerald-400'
                                }`}
                              >
                                <img src={av.url} alt={av.altBn} className="w-12 h-12 rounded-xl object-cover" />
                                {selected && (
                                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-md bg-[#059669] text-white flex items-center justify-center shadow-xs">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Section 2: Personal Identity & Contact */}
                    <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#059669] dark:text-emerald-400">
                        <UserIcon className="w-3.5 h-3.5" />
                        <span>২. পরিচয় ও যোগাযোগ</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            সম্পূর্ণ নাম *
                          </label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="আপনার পূর্ণ নাম"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] flex items-center gap-1 mb-1">
                            <Phone className="w-3 h-3 text-[#64748B]" />
                            <span>মোবাইল নম্বর (ঐচ্ছিক)</span>
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="01XXXXXXXXX"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal"
                          />
                        </div>
                      </div>

                      {isVerifiedAdminUser && (
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] flex items-center gap-1 mb-1">
                            <Mail className="w-3 h-3 text-[#64748B]" />
                            <span>ইমেইল ঠিকানা (অ্যাডমিন সম্পাদনাযোগ্য)</span>
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@example.com"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            জন্ম তারিখ (ঐচ্ছিক)
                          </label>
                          <input
                            type="date"
                            value={dateOfBirth}
                            onChange={(e) => setDateOfBirth(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            লিঙ্গ (পুরুষ / মহিলা)
                          </label>
                          <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          >
                            <option value="">নির্বাচন করুন</option>
                            <option value="পুরুষ">ছেলে / পুরুষ (Male)</option>
                            <option value="মহিলা">মেয়ে / মহিলা (Female)</option>
                            <option value="অন্যান্য">অন্যান্য (Other)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Location & Bio */}
                    <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>৩. ঠিকানা ও সংক্ষিপ্ত পরিচয়</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            উপজেলা
                          </label>
                          <input
                            type="text"
                            value={upazila}
                            onChange={(e) => setUpazila(e.target.value)}
                            placeholder="যেমন: সাভার / মিরপুর"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            জেলা
                          </label>
                          <input
                            type="text"
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            placeholder="যেমন: ঢাকা"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            বিভাগ
                          </label>
                          <select
                            value={division}
                            onChange={(e) => setDivision(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          >
                            <option value="">নির্বাচন করুন</option>
                            <option value="ঢাকা">ঢাকা</option>
                            <option value="চট্টগ্রাম">চট্টগ্রাম</option>
                            <option value="রাজশাহী">রাজশাহী</option>
                            <option value="খুলনা">খুলনা</option>
                            <option value="বরিশাল">বরিশাল</option>
                            <option value="সিলেট">সিলেট</option>
                            <option value="রংপুর">রংপুর</option>
                            <option value="ময়মনসিংহ">ময়মনসিংহ</option>
                            <option value="অন্যান্য">অন্যান্য</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            রাজধানী / শহর
                          </label>
                          <input
                            type="text"
                            value={capitalCity}
                            onChange={(e) => setCapitalCity(e.target.value)}
                            placeholder="যেমন: ঢাকা"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            দেশ
                          </label>
                          <input
                            type="text"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            placeholder="যেমন: বাংলাদেশ"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                          বিস্তারিত ঠিকানা (ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="বাসা/সড়ক/এলাকা"
                          className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                          সংক্ষিপ্ত পরিচয় / বায়ো (ঐচ্ছিক)
                        </label>
                        <textarea
                          rows={2}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="আপনার সম্পর্কে সংক্ষেপে লিখুন..."
                          className="w-full px-3 py-2.5 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC] resize-none"
                        />
                      </div>
                    </div>

                    {/* Section 4: Academic Info & Goals */}
                    <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] space-y-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>৪. একাডেমিক তথ্য ও পছন্দ</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            শ্রেণি / লেভেল (Class Level)
                          </label>
                          <input
                            type="text"
                            value={classLevel}
                            onChange={(e) => setClassLevel(e.target.value)}
                            placeholder="যেমন: HSC / SSC / Admission / BCS"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            টার্গেট পরীক্ষা / প্রস্তুতির বিষয়
                          </label>
                          <input
                            type="text"
                            value={targetExam}
                            onChange={(e) => setTargetExam(e.target.value)}
                            placeholder="যেমন: বিসিএস, ব্যাংক, প্রাইমারি, নিবন্ধন, এডমিশন"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'বিসিএস (BCS)',
                          'ব্যাংক জব (Bank)',
                          'প্রাইমারি শিক্ষক নিয়োগ (Primary)',
                          'শিক্ষক নিবন্ধন (NTRCA / নিবন্ধন)',
                          'সরকারি চাকরি ও নন-ক্যাডার (Govt. Job)',
                          'বিশ্ববিদ্যালয় ভর্তি (University Admission)',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setTargetExam(preset);
                              if (!classLevel.trim()) setClassLevel(preset);
                            }}
                            className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-all cursor-pointer ${
                              targetExam === preset
                                ? 'bg-[#059669] text-white border-[#059669]'
                                : 'bg-white dark:bg-[#131D33] border-[#E2E8F0] dark:border-[#24324E] text-[#475569] dark:text-[#CBD5E1] hover:border-emerald-400'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] flex items-center gap-1 mb-1">
                            <Building className="w-3 h-3 text-[#64748B]" />
                            <span>শিক্ষা প্রতিষ্ঠান</span>
                          </label>
                          <input
                            type="text"
                            value={institution}
                            onChange={(e) => setInstitution(e.target.value)}
                            placeholder="স্কুল, কলেজ বা বিশ্ববিদ্যালয়ের নাম"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            বিভাগ / গ্রুপ (Discipline)
                          </label>
                          <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          >
                            <option value="">নির্বাচন করুন</option>
                            <option value="Science">বিজ্ঞান (Science)</option>
                            <option value="Humanities">মানবিক (Humanities)</option>
                            <option value="Business Studies">ব্যবসায় শিক্ষা (Business Studies)</option>
                            <option value="Not Applicable">প্রযোজ্য নয় (Not Applicable)</option>
                            {department &&
                              !['Science', 'Humanities', 'Business Studies', 'Not Applicable'].includes(department) && (
                                <option value={department}>{department}</option>
                              )}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            অধ্যয়নের ভাষা
                          </label>
                          <select
                            value={preferredLanguage}
                            onChange={(e) => setPreferredLanguage(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          >
                            <option value="বাংলা">বাংলা (Bangla)</option>
                            <option value="Bangla">Bangla</option>
                            <option value="English">English</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                            শেখার লক্ষ্য (Learning Goal)
                          </label>
                          <input
                            type="text"
                            value={learningGoal}
                            onChange={(e) => setLearningGoal(e.target.value)}
                            placeholder="যেমন: ভালো জিপিএ / মেধা তালিকায় স্থান"
                            className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1.5">
                          পছন্দের বিষয়সমূহ
                        </label>
                        <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-white dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E]">
                          {[
                            'Bangla',
                            'English',
                            'Mathematics',
                            'General Knowledge',
                            'Mental Ability',
                            'Physics',
                            'Chemistry',
                            'Biology',
                            'ICT',
                            'Accounting',
                            'Other',
                          ].map((subj) => {
                            const selected = preferredSubjects.includes(subj);
                            return (
                              <button
                                key={subj}
                                type="button"
                                onClick={() => togglePreferredSubject(subj)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                  selected
                                    ? 'bg-[#059669] text-white shadow-xs'
                                    : 'bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] text-[#475569] dark:text-[#CBD5E1] hover:border-emerald-400'
                                }`}
                              >
                                {subj}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {isVerifiedAdminUser && (
                      <div className="p-3.5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 space-y-3">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                          অ্যাডমিন প্রোফাইল স্ট্যাটাস ও ডিসপ্লে সেটিংস
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              পদবি / প্রোফাইল টাইটেল
                            </label>
                            <input
                              type="text"
                              value={editTeacherTitleBn}
                              onChange={(e) => setEditTeacherTitleBn(e.target.value)}
                              placeholder="যেমন: Founder & Lead Admin"
                              className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              যুক্ত হওয়ার তারিখ (প্রদর্শিত)
                            </label>
                            <input
                              type="text"
                              value={editJoinedDate}
                              onChange={(e) => setEditJoinedDate(e.target.value)}
                              placeholder="যেমন: ২০২৫ বা আজ"
                              className="w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] outline-none focus:border-[#059669] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              পয়েন্ট (XP)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={editPoints}
                              onChange={(e) => setEditPoints(e.target.value)}
                              className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              র‍্যাংক
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={editRank}
                              onChange={(e) => setEditRank(e.target.value)}
                              className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              স্ট্রিক (দিন)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={editStreakDays}
                              onChange={(e) => setEditStreakDays(e.target.value)}
                              className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
                              নির্ভুলতা (%)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={editAvgAccuracy}
                              onChange={(e) => setEditAvgAccuracy(e.target.value)}
                              className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-xl border border-[#E2E8F0] dark:border-[#24324E] bg-white dark:bg-[#131D33] text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                          </div>
                        </div>
                        <label className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] cursor-pointer">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            PRO মেম্বারশিপ ব্যাজ সক্রিয়
                          </span>
                          <input
                            type="checkbox"
                            checked={editIsPremium}
                            onChange={(e) => setEditIsPremium(e.target.checked)}
                            className="w-4 h-4 accent-[#059669]"
                          />
                        </label>
                      </div>
                    )}

                    {profileError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                        {profileError}
                      </div>
                    )}

                    <div className="sticky bottom-2 z-10 flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/95 dark:bg-[#131D33]/95 backdrop-blur-md border border-slate-200 dark:border-[#24324E] shadow-md">
                      <Button
                        variant="outline"
                        size="md"
                        type="button"
                        disabled={isSavingProfile}
                        onClick={() => {
                          syncEditFormFromUser(user);
                          setIsEditing(false);
                          setProfileError(null);
                        }}
                        className="min-h-[42px] font-bold text-xs w-1/3"
                      >
                        বাতিল
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        type="button"
                        disabled={isSavingProfile}
                        onClick={handleSaveProfile}
                        className="min-h-[42px] font-extrabold text-xs bg-gradient-to-r from-[#0A5363] to-[#059669] hover:brightness-105 text-white w-2/3 inline-flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        {isSavingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>{isSavingProfile ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ করুন'}</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs pt-1">
                    {/* Group A: Permanent Roll & Contact */}
                    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] divide-y divide-[#E2E8F0]/80 dark:divide-[#24324E] overflow-hidden">
                      <div className="flex items-center justify-between p-3 bg-emerald-50/70 dark:bg-emerald-950/35">
                        <div className="flex items-center gap-1.5 text-[#0A5363] dark:text-emerald-300 font-bold">
                          <Hash className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400 shrink-0" />
                          <span>স্থায়ী রোল নম্বর</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black tracking-wider text-[#0A5363] dark:text-emerald-300 bg-white dark:bg-[#0B1221] px-2.5 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
                            {user.rollNumber || '—'}
                          </span>
                          {user.rollNumber && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(user.rollNumber!);
                                setCopyRollSuccess(true);
                                setTimeout(() => setCopyRollSuccess(false), 2000);
                              }}
                              className="text-[#64748B] hover:text-[#059669] p-1 cursor-pointer transition-colors"
                              title="রোল নম্বর কপি করুন"
                            >
                              {copyRollSuccess ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium flex items-center gap-1 shrink-0">
                          {!isVerifiedAdminUser && <Lock className="w-3 h-3 text-amber-500" />}
                          <span>{isVerifiedAdminUser ? 'ইমেইল' : 'ইমেইল (অপরিবর্তনীয়)'}</span>
                        </span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate max-w-[60%]">
                          {user.email || 'যুক্ত করা নেই'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">মোবাইল নম্বর</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] font-english">
                          {user.phone || user.phoneNumber || 'যুক্ত করা নেই'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">জন্ম তারিখ ও লিঙ্গ</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {[user.dateOfBirth, user.gender].filter(Boolean).join(' · ') || 'যুক্ত করা নেই'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">যুক্ত হওয়ার তারিখ</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {formattedJoinedDate}
                        </span>
                      </div>
                    </div>

                    {/* Group B: Location & Bio */}
                    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] divide-y divide-[#E2E8F0]/80 dark:divide-[#24324E] overflow-hidden">
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium flex items-center gap-1.5 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                          <span>ঠিকানা ও স্থান</span>
                        </span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-right">
                          {[user.address, user.upazila, user.district, user.division, user.capitalCity, user.country]
                            .filter(Boolean)
                            .join(', ') || 'যুক্ত করা নেই'}
                        </span>
                      </div>
                      {user.bio && (
                        <div className="px-3 py-2.5 space-y-1">
                          <span className="text-[#64748B] dark:text-[#94A3B8] font-medium block">বায়ো</span>
                          <p className="text-[#0F172A] dark:text-[#F8FAFC] font-medium leading-relaxed">
                            {user.bio}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Group C: Academic Summary */}
                    <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] divide-y divide-[#E2E8F0]/80 dark:divide-[#24324E] overflow-hidden">
                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">শ্রেণি / লেভেল</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {user.classLevel || 'নির্ধারিত নেই'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">পরীক্ষার টার্গেট</span>
                        <span className="font-bold text-[#059669] dark:text-emerald-400">
                          {user.targetExam || 'নির্ধারিত নেই'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">প্রতিষ্ঠান ও বিভাগ</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-right">
                          {[user.institution, user.department].filter(Boolean).join(' · ') || 'যুক্ত করা নেই'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium shrink-0">পছন্দের বিষয় ও ভাষা</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-right">
                          {Array.isArray(user.preferredSubjects) && user.preferredSubjects.length > 0
                            ? user.preferredSubjects.join(', ')
                            : 'নির্ধারিত নেই'}
                          {user.preferredLanguage ? ` · ${user.preferredLanguage}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium shrink-0">শেখার লক্ষ্য</span>
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-right">
                          {user.learningGoal || 'যুক্ত করা নেই'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </EditableElement>

            {/* Moved Control 3: Account Controls, Privacy, Notifications, App Settings & Logout */}
            <div
              style={{ '--hl-stagger': 3 } as React.CSSProperties}
              className="hl-premier-stagger p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-2.5"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                প্রাইভেসি, সেটিংস ও অ্যাকাউন্ট নিয়ন্ত্রণ
              </h3>

              {/* Leaderboard Privacy Toggle */}
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E]">
                    {showOnLeaderboard ? (
                      <Eye className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-[#64748B]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      লিডারবোর্ডে প্রোফাইল প্রকাশ
                    </h4>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {showOnLeaderboard ? 'আপনার নাম ও তথ্য মেধা তালিকায় দৃশ্যমান' : 'নাম গোপন রাখা হয়েছে'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleLeaderboardPrivacy}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    showOnLeaderboard
                      ? 'bg-[#059669] text-white shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-700 text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  {showOnLeaderboard ? 'অন রয়েছে' : 'অফ'}
                </button>
              </div>

              {/* Action Row: Notifications & Full Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('notifications')}
                  className="min-h-[44px] p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] hover:border-[#2563EB] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Bell className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      বিজ্ঞপ্তি ও নোটিফিকেশন
                    </span>
                  </div>
                  {unreadNotificationsCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                      {unreadNotificationsCount}
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#64748B]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="min-h-[44px] p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] hover:border-[#6D28D9] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Settings className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" />
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      অ্যাপ সেটিংস ও থিম
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#64748B]" />
                </button>
              </div>

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogoutClick}
                disabled={loggingOut}
                className="w-full min-h-[44px] p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? 'লগআউট হচ্ছে...' : 'লগআউট করুন'}</span>
              </button>
            </div>

            {/* Verified Account Role & Dashboard Access */}
            <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                    isAdmin
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                      : user.role === 'teacher'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#EFF6FF] dark:bg-[#1E293B] border-[#BFDBFE] dark:border-[#334155] text-[#2563EB] dark:text-[#60A5FA]'
                  }`}>
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      অ্যাকাউন্ট রোল ও অনুমতি
                    </h3>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      বর্তমান রোল:{' '}
                      <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {isAdmin && user.role === 'admin'
                          ? 'অ্যাডমিন (Admin)'
                          : user.role === 'teacher'
                          ? 'অনুমোদিত শিক্ষক (Teacher)'
                          : 'শিক্ষার্থী (Student)'}
                      </span>
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    isAdmin
                      ? 'bg-rose-100 text-rose-800'
                      : user.role === 'teacher'
                      ? user.teacherStatus === 'suspended'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {isAdmin
                    ? 'Admin'
                    : user.role === 'teacher'
                    ? user.teacherStatus === 'suspended'
                      ? 'Suspended'
                      : 'Verified Teacher'
                    : 'Student'}
                </span>
              </div>

              {user.role === 'teacher' && user.teacherStatus === 'suspended' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold">
                  আপনার শিক্ষক অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে। বিস্তারিত জানতে অ্যাডমিনের সাথে যোগাযোগ করুন।
                </div>
              )}

              {(isAdmin || (user.role === 'teacher' && user.teacherStatus !== 'suspended' && user.teacherStatus !== 'revoked')) && (
                <div
                  onClick={() => onNavigate('teacher_dashboard')}
                  className="p-3 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100/80 border border-emerald-200 dark:border-emerald-800 rounded-xl cursor-pointer flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-600 text-white shadow-2xs">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        শিক্ষক ড্যাশবোর্ড ও এক্সাম স্টুডিও
                      </h4>
                      <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                        {user.canDirectPublish
                          ? 'নিজস্ব পরীক্ষা তৈরি, সরাসরি প্রকাশ ও ফলাফল পরিচালনা'
                          : 'নিজস্ব পরীক্ষা তৈরি, অ্যাডমিন অনুমোদন ও ফলাফল পরিচালনা'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
                </div>
              )}

              {isAdmin && (
                <div
                  onClick={() => onNavigate('admin_panel')}
                  className="p-3 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100/80 border border-rose-200 dark:border-rose-800 rounded-xl cursor-pointer flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-rose-600 text-white shadow-2xs">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        অ্যাডমিন কন্ট্রোল প্যানেল
                      </h4>
                      <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                        সম্পূর্ণ সিস্টেম প্রশাসন, প্রিভিউ মোড ও প্ল্যাটফর্ম নিয়ন্ত্রণ
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-rose-600 group-hover:translate-x-0.5 transition-transform" />
                </div>
              )}
            </div>

            {/* Teacher Application Status / Apply Card (Students only) */}
            {user.role === 'student' && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1E3A8A] via-[#1E40AF] to-[#5B21B6] text-white shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-white/15 text-emerald-300 border border-white/20">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-xs font-bold text-white">শিক্ষক হিসেবে আবেদন</h4>
                        {myApplication ? (
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                              myApplication.status === 'approved'
                                ? 'bg-emerald-500 text-slate-950'
                                : myApplication.status === 'pending'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-rose-500 text-white'
                            }`}
                          >
                            {myApplication.status === 'approved'
                              ? 'অনুমোদিত'
                              : myApplication.status === 'pending'
                              ? 'পেন্ডিং (রিভিউ চলছে)'
                              : 'প্রত্যাখ্যাত'}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-blue-100 mt-0.5">
                        Hasib Learn-এ শিক্ষক হিসেবে যুক্ত হয়ে মডেল টেস্ট ও পরীক্ষা তৈরি করুন।
                      </p>
                    </div>
                  </div>
                </div>

                {myApplication ? (
                  <div className="space-y-2.5">
                    <div className="p-3 bg-white/10 rounded-xl text-xs space-y-1.5 border border-white/15">
                      <div className="flex justify-between text-blue-100 text-[11px] gap-2">
                        <span>আবেদনের পদবি:</span>
                        <span className="font-semibold text-white text-right">{myApplication.titleBn}</span>
                      </div>
                      <div className="flex justify-between text-blue-100 text-[11px] gap-2">
                        <span>প্রতিষ্ঠান / যোগ্যতা:</span>
                        <span className="font-semibold text-white text-right">{myApplication.institutionBn}</span>
                      </div>
                      {myApplication.subjectsBn?.length > 0 && (
                        <div className="flex justify-between text-blue-100 text-[11px] gap-2">
                          <span>বিষয়সমূহ:</span>
                          <span className="font-semibold text-white text-right">{myApplication.subjectsBn.join(', ')}</span>
                        </div>
                      )}
                      {myApplication.reasonBn && (
                        <div className="pt-1.5 border-t border-white/10 text-[11px] text-white/90">
                          <strong>আবেদনের কারণ:</strong> {myApplication.reasonBn}
                        </div>
                      )}
                      {myApplication.adminFeedback && (
                        <div className={`pt-1.5 border-t border-white/10 text-[11px] ${
                          myApplication.status === 'rejected' ? 'text-rose-200' : 'text-emerald-200'
                        }`}>
                          <strong>অ্যাডমিন মতামত:</strong> {myApplication.adminFeedback}
                        </div>
                      )}
                    </div>

                    {myApplication.status === 'rejected' && (
                      <button
                        type="button"
                        onClick={openTeacherAppModal}
                        className="w-full min-h-[44px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <FileCheck className="w-4 h-4" />
                        <span>পুনরায় শিক্ষক আবেদন করুন</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={openTeacherAppModal}
                    className="w-full min-h-[44px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <FileCheck className="w-4 h-4" />
                    <span>শিক্ষক আবেদন ফরম পূরণ করুন</span>
                  </button>
                )}
              </div>
            )}

            {/* Quick Shortcut to Saved Notes */}
            <div
              onClick={() => onNavigate('notes')}
              className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] hover:border-[#2563EB] shadow-xs cursor-pointer flex items-center justify-between transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#2563EB] transition-colors">
                    সংরক্ষিত হ্যান্ডনোট ও সূত্র
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    আপনার বুকমার্ক করা স্টাডি মেটেরিয়াল
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        )}

        {/* TAB 2: ACHIEVEMENTS & BADGES */}
        {activeTab === 'achievements' && (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  সর্বমোট <strong>{achievements.length}টি</strong> ব্যাজের মধ্যে <strong>{unlockedCount}টি</strong> আনলক হয়েছে।
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {achievements.map((badge, idx) => (
                <div
                  key={badge.id}
                  style={{ '--hl-stagger': Math.min(idx, 10) } as React.CSSProperties}
                  className={`hl-premier-stagger hl-premier-card p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                    badge.isUnlocked
                      ? 'bg-[#FFFFFF] dark:bg-[#131D33] border-amber-200 dark:border-amber-700/60 shadow-xs'
                      : 'bg-[#FFFFFF]/80 dark:bg-[#131D33]/70 border-[#E2E8F0] dark:border-[#24324E] opacity-80'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                      badge.isUnlocked
                        ? badge.badgeLevel === 'gold'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : badge.badgeLevel === 'diamond'
                          ? 'bg-cyan-100 text-cyan-900 border border-cyan-300'
                          : 'bg-blue-100 text-blue-900 border border-blue-200'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    {badge.isUnlocked ? (
                      badge.badgeLevel === 'gold' ? '🥇' : badge.badgeLevel === 'diamond' ? '💎' : '🏅'
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {badge.titleBn}
                      </h4>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-english tabular-nums shrink-0">
                        +{badge.pointsReward} XP
                      </span>
                    </div>

                    <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] leading-tight">
                      {badge.descriptionBn}
                    </p>

                    {badge.isUnlocked ? (
                      <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 pt-0.5">
                        ✓ আনলক হয়েছে: {badge.unlockedAt}
                      </span>
                    ) : (
                      <div className="pt-1 space-y-1">
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-[#0A5363] to-[#059669] h-1.5 rounded-full hl-progress-grow"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((badge.currentProgress / Math.max(1, badge.requiredThreshold)) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-[#64748B] dark:text-[#94A3B8] font-english tabular-nums">
                          <span>প্রোগ্রেস: {badge.currentProgress} / {badge.requiredThreshold}</span>
                          <span>
                            {Math.round((badge.currentProgress / Math.max(1, badge.requiredThreshold)) * 100)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ACTIVITY HISTORY TIMELINE */}
        {activeTab === 'activity' && (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-[#ECFDF5] dark:bg-[#1E293B] border border-[#A7F3D0] dark:border-[#334155] flex items-center justify-between text-xs text-[#0A5363] dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#059669] dark:text-emerald-400 shrink-0" />
                <span>আপনার সাম্প্রতিক শিক্ষা কার্যক্রমের সময়রেখা ও অর্জিত পয়েন্ট</span>
              </div>
            </div>

            {activities.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] text-center space-y-2">
                <History className="w-8 h-8 text-[#64748B] mx-auto opacity-50" />
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  এখনো কোনো লার্নিং অ্যাক্টিভিটি রেকর্ড হয়নি
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  প্রশ্ন অনুশীলন, পড়াশোনা বা পরীক্ষা সম্পন্ন করলে আপনার কার্যক্রম এখানে দেখা যাবে।
                </p>
              </div>
            ) : (
              <div className="relative pl-4 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E2E8F0] dark:before:bg-[#24324E]">
                {activities.map((act, idx) => (
                  <div
                    key={act.id}
                    style={{ '--hl-stagger': Math.min(idx, 10) } as React.CSSProperties}
                    className="hl-premier-stagger hl-premier-card relative p-3.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-1"
                  >
                    <span className="absolute -left-[21px] top-4 w-3.5 h-3.5 rounded-full bg-[#059669] border-2 border-[#FFFFFF] dark:border-[#131D33] ring-2 ring-emerald-100 dark:ring-emerald-900" />
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{act.titleBn}</h4>
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 font-english tabular-nums bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md shrink-0">
                        +{act.pointsEarned} XP
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{act.descriptionBn}</p>
                    <div className="flex items-center gap-1 text-[10px] text-[#64748B] dark:text-[#94A3B8] pt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{act.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MY CERTIFICATES */}
        {activeTab === 'certificates' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-[#2563EB] to-[#6D28D9] p-5 rounded-3xl text-white shadow-md flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                  অফিসিয়াল সনদপত্র
                </span>
                <h3 className="text-base font-black font-bangla mt-1">আমার অর্জিত সনদসমূহ</h3>
                <p className="text-xs text-blue-100 font-medium">স্থায়ী রোল: {user.rollNumber || '—'}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('certificate_verify')}
                className="min-h-[44px] px-3.5 py-2 bg-white text-[#1E40AF] rounded-xl text-xs font-black shadow-xs hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
              >
                যাচাই পোর্টাল
              </button>
            </div>

            <div className="space-y-3">
              {certificates.length === 0 ? (
                <div className="p-8 bg-[#FFFFFF] dark:bg-[#131D33] rounded-3xl border border-[#E2E8F0] dark:border-[#24324E] text-center text-[#64748B] dark:text-[#94A3B8] space-y-2">
                  <Award className="w-8 h-8 mx-auto opacity-50 text-amber-500" />
                  <p className="text-xs font-medium">
                    এখনও কোনো সনদপত্র ইস্যু করা হয়নি। কোর্স ও পরীক্ষা সম্পন্ন করে সনদ অর্জন করুন!
                  </p>
                </div>
              ) : (
                certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-4 rounded-3xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-mono text-[10px] font-bold rounded-md">
                          {cert.certificateNumber}
                        </span>
                        {cert.grade && (
                          <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold rounded-md">
                            গ্রেড {cert.grade}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {cert.titleBn}
                      </h4>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        ইস্যুর তারিখ: {new Date(cert.issueDate).toLocaleDateString('bn-BD')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('certificate_verify')}
                      className="min-h-[44px] px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold transition-all self-start sm:self-auto cursor-pointer"
                    >
                      সনদ দেখুন ও ডাউনলোড করুন
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: MY PURCHASES & SUBSCRIPTION HISTORY */}
        {activeTab === 'purchases' && (
          <div className="space-y-4">
            {activeEntitlement ? (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 text-slate-950 shadow-md space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-slate-950/10 rounded-2xl">
                      <Crown className="w-6 h-6 fill-slate-950" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase bg-slate-950 text-amber-300 px-2 py-0.5 rounded-full">
                        সক্রিয় সাবস্ক্রিপশন
                      </span>
                      <h3 className="text-base font-black mt-0.5">{activeEntitlement.planNameBn}</h3>
                    </div>
                  </div>
                  <span className="text-xs font-black bg-emerald-900/20 text-emerald-950 px-3 py-1 rounded-xl border border-emerald-950/20">
                    Active
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-950/10 text-xs font-medium">
                  <div>
                    <span className="text-[10px] text-amber-950/80 block">মেয়াদ উত্তীর্ণের তারিখ:</span>
                    <span className="font-bold">
                      {new Date(activeEntitlement.endAt).toLocaleDateString('bn-BD', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-950/80 block">বাকি রয়েছে:</span>
                    <span className="font-black text-sm tabular-nums">
                      {entitlementService.getRemainingDays(activeEntitlement)} দিন
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('premium')}
                  className="w-full min-h-[44px] py-2.5 bg-slate-950 text-amber-300 hover:bg-slate-900 rounded-xl text-xs font-black transition-all cursor-pointer"
                >
                  সাবস্ক্রিপশন নবায়ন বা আপগ্রেড করুন
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-3xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
                  <Crown className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  আপনার একাউন্টে বর্তমানে ফ্রি প্ল্যান সক্রিয় রয়েছে
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-sm mx-auto">
                  Hasib Learn PRO-তে আপগ্রেড করে আনলিমিটেড AI Math Solver, মাস্টারক্লাস ও প্রিমিয়াম প্রশ্নব্যাংক উপভোগ করুন।
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('premium')}
                  className="min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-[#2563EB] to-[#6D28D9] text-white font-black rounded-xl text-xs shadow-sm hover:brightness-105 cursor-pointer"
                >
                  প্রো মেম্বারশিপ প্ল্যান দেখুন
                </button>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                  <span>আমার পেমেন্ট ও ইনভয়েস হিস্ট্রি ({purchases.length})</span>
                </h3>
              </div>

              {purchases.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  এখনো কোনো পেমেন্ট রেকর্ড নেই
                </div>
              ) : (
                <div className="space-y-2.5">
                  {purchases.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-[#24324E] shadow-xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                              {tx.planNameBn}
                            </span>
                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                                tx.gatewayStatus === 'successful'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : tx.gatewayStatus === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : tx.gatewayStatus === 'refunded'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {tx.gatewayStatus === 'successful'
                                ? 'সফল (Completed)'
                                : tx.gatewayStatus === 'pending'
                                ? 'পেন্ডিং (Pending)'
                                : tx.gatewayStatus === 'refunded'
                                ? 'রিফান্ডেড (Refunded)'
                                : 'ব্যর্থ (Failed)'}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] font-mono">
                            ইনভয়েস: {tx.invoiceNumber || tx.id} • ট্রানজ্যাকশন: {tx.transactionId || 'N/A'}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                            ৳{tx.amount}
                          </span>
                          <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8] block uppercase font-bold">
                            {tx.paymentProvider}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-[#64748B] dark:text-[#94A3B8] pt-1 border-t border-[#E2E8F0] dark:border-[#24324E]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(tx.paymentDate).toLocaleDateString('bn-BD', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {tx.gatewayStatus === 'pending' && (
                          <span className="text-amber-600 dark:text-amber-400 font-bold">
                            পেমেন্ট গেটওয়ে ভেরিফিকেশন অপেক্ষমাণ
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Official Live Social Media Links */}
        {(() => {
          const activeLinks = socialLinks.filter((l) => l.enabled !== false && l.url);
          if (activeLinks.length === 0) return null;
          return (
            <div className="bg-white dark:bg-[#131D33] rounded-2xl border border-[#E2E8F0] dark:border-[#24324E] p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  অফিসিয়াল সোশ্যাল মিডিয়া
                </h3>
                <div className="flex items-center gap-2">
                  {isVerifiedAdminUser && (
                    <button
                      type="button"
                      onClick={() => {
                        try { sessionStorage.setItem('hl_settings_auto_action', 'social'); } catch {}
                        onNavigate('settings');
                      }}
                      className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
                    >
                      ম্যানেজ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    সব দেখুন
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeLinks.map((link) => {
                  const meta = getSocialPlatformMeta(link.platform);
                  return (
                    <a
                      key={link.id}
                      href={sanitizeExternalSocialHref(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1A2540] border border-slate-200 dark:border-[#2B3A5A] hover:border-emerald-400 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <span className={`w-5 h-5 rounded-lg flex items-center justify-center ${meta.colorClass}`}>
                        {renderSocialPlatformIcon(link.platform, 'w-3 h-3')}
                      </span>
                      <span>{link.labelBn || meta.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Teacher Application Modal */}
      <AdaptiveModalPortal
        isOpen={showTeacherAppModal}
        onClose={() => setShowTeacherAppModal(false)}
        baseZIndex={80}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-[#FFFFFF] dark:bg-[#131D33] rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-full sm:max-h-[90vh] flex flex-col min-h-0 overflow-hidden border border-[#E2E8F0] dark:border-[#24324E]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#24324E] pb-3 shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  শিক্ষক হিসেবে আবেদন করুন
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  মডেল টেস্ট ও এক্সাম আয়োজনে শিক্ষক প্যানেলে যুক্ত হন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTeacherAppModal(false)}
              className="p-1.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {appMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold ${
                appMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {appMsg.text}
            </div>
          )}

          <form onSubmit={handleSubmitTeacherApp} className="flex-1 min-h-0 space-y-3 overflow-y-auto overscroll-contain touch-pan-y pr-1">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] text-[11px]">
              <span className="font-bold text-[#475569] dark:text-[#CBD5E1]">অ্যাকাউন্ট রোল নম্বর (Auto-Bound):</span>
              <span className="font-mono font-black text-[#2563EB] dark:text-[#60A5FA]">{user.rollNumber || 'N/A'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                  পূর্ণ নাম *
                </label>
                <input
                  type="text"
                  required
                  value={appForm.applicantName}
                  onChange={(e) => setAppForm({ ...appForm, applicantName: e.target.value })}
                  placeholder="আপনার পূর্ণ নাম"
                  className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  type="text"
                  required
                  value={appForm.applicantPhone}
                  onChange={(e) => setAppForm({ ...appForm, applicantPhone: e.target.value })}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                ইমেইল ঠিকানা
              </label>
              <input
                type="email"
                value={appForm.applicantEmail}
                onChange={(e) => setAppForm({ ...appForm, applicantEmail: e.target.value })}
                placeholder="example@email.com"
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                বর্তমান প্রতিষ্ঠান / শিক্ষাগত যোগ্যতা *
              </label>
              <input
                type="text"
                required
                value={appForm.institutionBn}
                onChange={(e) => setAppForm({ ...appForm, institutionBn: e.target.value })}
                placeholder="যেমন: ঢাকা বিশ্ববিদ্যালয় (স্নাতকোত্তর) / ঢাকা কলেজ"
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                  পদবি ও বিষয় স্পেশালাইজেশন *
                </label>
                <input
                  type="text"
                  required
                  value={appForm.titleBn}
                  onChange={(e) => setAppForm({ ...appForm, titleBn: e.target.value })}
                  placeholder="যেমন: প্রভাষক, পদার্থবিজ্ঞান"
                  className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                  অভিজ্ঞতা (বছর)
                </label>
                <input
                  type="number"
                  min="0"
                  max="40"
                  value={appForm.experienceYears}
                  onChange={(e) => setAppForm({ ...appForm, experienceYears: Number(e.target.value) })}
                  className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                যেসব বিষয়ে পরীক্ষা ও প্রশ্ন পরিচালনা করবেন *
              </label>
              <input
                type="text"
                required
                value={appForm.subjectsBn}
                onChange={(e) => setAppForm({ ...appForm, subjectsBn: e.target.value })}
                placeholder="কমা দিয়ে লিখুন: পদার্থবিজ্ঞান, উচ্চতর গণিত, আইসিটি"
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                কেন Hasib Learn-এ শিক্ষক হতে চান? *
              </label>
              <textarea
                rows={2}
                required
                value={appForm.reasonBn}
                onChange={(e) => setAppForm({ ...appForm, reasonBn: e.target.value })}
                placeholder="আপনি কেন শিক্ষক হিসেবে যুক্ত হতে চান এবং শিক্ষার্থীদের কীভাবে সাহায্য করতে চান লিখুন..."
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                সংক্ষিপ্ত একাডেমিক পরিচিতি ও বায়ো
              </label>
              <textarea
                rows={2}
                value={appForm.bioBn}
                onChange={(e) => setAppForm({ ...appForm, bioBn: e.target.value })}
                placeholder="আপনার একাডেমিক অর্জন ও শিক্ষকতার অভিজ্ঞতা লিখুন..."
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-1">
                অতিরিক্ত তথ্য / ডেমো ক্লাস বা পোর্টফোলিও লিংক (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={appForm.extraInfoBn}
                onChange={(e) => setAppForm({ ...appForm, extraInfoBn: e.target.value })}
                placeholder="যেমন: কোচিং/স্কুলের নাম বা কোনো রেফারেন্স"
                className="w-full bg-[#F8FAFC] dark:bg-[#0B1221] border border-[#E2E8F0] dark:border-[#24324E] rounded-xl p-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
              ℹ️ <strong>জরুরি নিয়মাবলী:</strong> আবেদন জমাদানের সাথে সাথে রোল পরিবর্তন হবে না। অ্যাডমিন প্রোফাইল পর্যালোচনা করে অনুমোদন প্রদান করলে আপনি শিক্ষক রোল ও মডেল টেস্ট ম্যানেজমেন্ট এক্সেস লাভ করবেন।
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#24324E]">
              <button
                type="button"
                onClick={() => setShowTeacherAppModal(false)}
                className="min-h-[44px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-[#475569] dark:text-[#CBD5E1] rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={appSubmitting}
                className="min-h-[44px] px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {appSubmitting ? 'জমা হচ্ছে...' : 'আবেদন জমা দিন'}
              </button>
            </div>
          </form>
        </div>
      </AdaptiveModalPortal>
    </div>
  );
};
