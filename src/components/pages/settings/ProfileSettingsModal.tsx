import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  X,
  CheckCircle,
  AlertCircle,
  Shield,
  Building,
  Mail,
  Phone,
  Calendar,
  Lock,
  MapPin,
  Upload,
  GraduationCap,
  Check,
  Sparkles,
} from 'lucide-react';
import { UserProfile } from '../../../types';
import { Button } from '../../common/Button';
import { authService } from '../../../services/authService';
import { PremiumSelect } from '../../common/PremiumSelect';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { readDraft, removeDraft, writeDraft } from '../../../utils/draftStorage';
import {
  BOY_CHARACTER_AVATARS,
  GIRL_CHARACTER_AVATARS,
  sanitizeAvatarSrc,
  compressAvatarImageFile,
} from '../../../constants/defaultAvatars';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onUpdateUser: (updatedUser: UserProfile) => void;
}

const INPUT_CLASS =
  'w-full min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#0B1221] text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal focus:outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20 transition-all';

const LABEL_CLASS = 'text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-1';

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateUser,
}) => {
  const isVerifiedAdminUser = authService.isVerifiedAdmin(currentUser);
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || currentUser?.phoneNumber || '');
  const [dateOfBirth, setDateOfBirth] = useState(currentUser?.dateOfBirth || '');
  const [gender, setGender] = useState(currentUser?.gender || '');
  const [upazila, setUpazila] = useState(currentUser?.upazila || '');
  const [district, setDistrict] = useState(currentUser?.district || '');
  const [division, setDivision] = useState(currentUser?.division || '');
  const [capitalCity, setCapitalCity] = useState(currentUser?.capitalCity || '');
  const [country, setCountry] = useState(currentUser?.country || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(sanitizeAvatarSrc(currentUser?.photoURL || currentUser?.avatarUrl));
  const [avatarTab, setAvatarTab] = useState<'boy' | 'girl' | 'custom'>('boy');
  const [institution, setInstitution] = useState(currentUser?.institution || '');
  const [classLevel, setClassLevel] = useState(currentUser?.classLevel || '');
  const [targetExam, setTargetExam] = useState(currentUser?.targetExam || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [preferredLanguage, setPreferredLanguage] = useState(currentUser?.preferredLanguage || 'বাংলা');
  const [learningGoal, setLearningGoal] = useState(currentUser?.learningGoal || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const hydratedRef = React.useRef(false);
  const profileDraftKey = currentUser?.id ? `profile_modal_draft_${currentUser.id}` : '';

  useEffect(() => {
    if (!isOpen || !currentUser) {
      hydratedRef.current = false;
      return;
    }
    setError(null);
    setSuccess(null);

    const saved = profileDraftKey ? readDraft<Record<string, any>>(profileDraftKey) : { found: false };
    if (saved.found && saved.value) {
      const d = saved.value;
      setName(d.name ?? (currentUser.name || ''));
      setEmail(d.email ?? (currentUser.email || ''));
      setPhone(d.phone ?? (currentUser.phone || currentUser.phoneNumber || ''));
      setDateOfBirth(d.dateOfBirth ?? (currentUser.dateOfBirth || ''));
      setGender(d.gender ?? (currentUser.gender || ''));
      setUpazila(d.upazila ?? (currentUser.upazila || ''));
      setDistrict(d.district ?? (currentUser.district || ''));
      setDivision(d.division ?? (currentUser.division || ''));
      setCapitalCity(d.capitalCity ?? (currentUser.capitalCity || ''));
      setCountry(d.country ?? (currentUser.country || ''));
      setAddress(d.address ?? (currentUser.address || ''));
      setBio(d.bio ?? (currentUser.bio || ''));
      const savedAvatar = sanitizeAvatarSrc(d.avatarUrl ?? currentUser.photoURL ?? currentUser.avatarUrl);
      setAvatarUrl(savedAvatar);
      setAvatarTab(
        d.avatarTab ||
          (GIRL_CHARACTER_AVATARS.some((a) => a.url === savedAvatar)
            ? 'girl'
            : BOY_CHARACTER_AVATARS.some((a) => a.url === savedAvatar) || !savedAvatar
            ? 'boy'
            : 'custom')
      );
      setInstitution(d.institution ?? (currentUser.institution || ''));
      setClassLevel(d.classLevel ?? (currentUser.classLevel || ''));
      setTargetExam(d.targetExam ?? (currentUser.targetExam || ''));
      setDepartment(d.department ?? (currentUser.department || ''));
      setPreferredLanguage(d.preferredLanguage ?? (currentUser.preferredLanguage || 'বাংলা'));
      setLearningGoal(d.learningGoal ?? (currentUser.learningGoal || ''));
      hydratedRef.current = true;
      return;
    }

    const sanitized = sanitizeAvatarSrc(currentUser.photoURL || currentUser.avatarUrl);
    setName(currentUser.name || '');
    setEmail(currentUser.email || '');
    setPhone(currentUser.phone || currentUser.phoneNumber || '');
    setDateOfBirth(currentUser.dateOfBirth || '');
    setGender(currentUser.gender || '');
    setUpazila(currentUser.upazila || '');
    setDistrict(currentUser.district || '');
    setDivision(currentUser.division || '');
    setCapitalCity(currentUser.capitalCity || '');
    setCountry(currentUser.country || '');
    setAddress(currentUser.address || '');
    setBio(currentUser.bio || '');
    setAvatarUrl(sanitized);
    if (GIRL_CHARACTER_AVATARS.some((a) => a.url === sanitized)) {
      setAvatarTab('girl');
    } else if (BOY_CHARACTER_AVATARS.some((a) => a.url === sanitized) || !sanitized) {
      setAvatarTab('boy');
    } else {
      setAvatarTab('custom');
    }
    setInstitution(currentUser.institution || '');
    setClassLevel(currentUser.classLevel || '');
    setTargetExam(currentUser.targetExam || '');
    setDepartment(currentUser.department || '');
    setPreferredLanguage(currentUser.preferredLanguage || 'বাংলা');
    setLearningGoal(currentUser.learningGoal || '');
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentUser?.id]);

  useEffect(() => {
    if (!isOpen || !currentUser || !profileDraftKey || !hydratedRef.current) return;
    const baseAvatar = sanitizeAvatarSrc(currentUser.photoURL || currentUser.avatarUrl);
    const hasUnsavedChanges =
      name !== (currentUser.name || '') ||
      email !== (currentUser.email || '') ||
      phone !== (currentUser.phone || currentUser.phoneNumber || '') ||
      dateOfBirth !== (currentUser.dateOfBirth || '') ||
      gender !== (currentUser.gender || '') ||
      upazila !== (currentUser.upazila || '') ||
      district !== (currentUser.district || '') ||
      division !== (currentUser.division || '') ||
      capitalCity !== (currentUser.capitalCity || '') ||
      country !== (currentUser.country || '') ||
      address !== (currentUser.address || '') ||
      bio !== (currentUser.bio || '') ||
      avatarUrl !== baseAvatar ||
      institution !== (currentUser.institution || '') ||
      classLevel !== (currentUser.classLevel || '') ||
      targetExam !== (currentUser.targetExam || '') ||
      department !== (currentUser.department || '') ||
      preferredLanguage !== (currentUser.preferredLanguage || 'বাংলা') ||
      learningGoal !== (currentUser.learningGoal || '');

    if (hasUnsavedChanges) {
      writeDraft(profileDraftKey, {
        name,
        email,
        phone,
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
        avatarTab,
        institution,
        classLevel,
        targetExam,
        department,
        preferredLanguage,
        learningGoal,
      });
    }
  }, [
    isOpen,
    currentUser,
    profileDraftKey,
    name,
    email,
    phone,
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
    avatarTab,
    institution,
    classLevel,
    targetExam,
    department,
    preferredLanguage,
    learningGoal,
  ]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError('আপনার পুরো নাম প্রদান করুন');
      return;
    }

    const cleanPhone = phone.trim().replace(/[\s-]/g, '');
    if (cleanPhone && !/^(?:\+88|88)?(01[3-9]\d{8})$/.test(cleanPhone)) {
      setError('সঠিক ১১ সংখ্যার বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX) অথবা খালি রাখুন');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (isVerifiedAdminUser && (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) {
      setError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা প্রদান করুন');
      return;
    }

    try {
      setIsLoading(true);
      const updated = await authService.updateProfile({
        name: name.trim(),
        ...(isVerifiedAdminUser ? { email: cleanEmail } : {}),
        phone: cleanPhone,
        phoneNumber: cleanPhone,
        dateOfBirth: dateOfBirth.trim(),
        gender: gender.trim(),
        upazila: upazila.trim(),
        district: district.trim(),
        division: division.trim(),
        capitalCity: capitalCity.trim(),
        country: country.trim(),
        address: address.trim(),
        bio: bio.trim(),
        photoURL: avatarUrl.trim(),
        avatarUrl: avatarUrl.trim(),
        institution: institution.trim(),
        classLevel: classLevel.trim(),
        targetExam: targetExam.trim(),
        department: department.trim(),
        preferredLanguage: preferredLanguage.trim(),
        learningGoal: learningGoal.trim(),
      });

      if (profileDraftKey) {
        removeDraft(profileDraftKey);
      }
      if (onUpdateUser) {
        onUpdateUser(updated);
      }
      setSuccess('প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!');
      setTimeout(() => {
        onClose();
      }, 1100);
    } catch (err: any) {
      setError(err?.message || 'প্রোফাইল আপডেট ব্যর্থ হয়েছে');
    } finally {
      setIsLoading(false);
    }
  };

  const formattedCreatedAt =
    currentUser?.createdAt || currentUser?.joinedDate
      ? (() => {
          try {
            const d = new Date(currentUser.createdAt || currentUser.joinedDate || '');
            return isNaN(d.getTime())
              ? currentUser.createdAt || currentUser.joinedDate
              : d.toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
          } catch {
            return currentUser.createdAt || currentUser.joinedDate;
          }
        })()
      : '—';

  const activeAvatarList = avatarTab === 'girl' ? GIRL_CHARACTER_AVATARS : BOY_CHARACTER_AVATARS;

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={100}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#11192D] w-full max-w-xl rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#24324E] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Clean Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#0A5363]/10 via-emerald-500/8 to-transparent dark:from-emerald-950/50 dark:via-[#11192D] dark:to-[#11192D] border-b border-slate-100 dark:border-[#24324E] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center shadow-xs shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                প্রোফাইল সম্পাদনা
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isVerifiedAdminUser
                  ? 'রোল নম্বর ছাড়া ইমেইলসহ সকল তথ্য হালনাগাদ করুন'
                  : 'ব্যক্তিগত, ঠিকানা ও একাডেমিক তথ্য সুন্দরভাবে সাজান'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Organized Sections */}
        <form
          id="profile-settings-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4 bg-slate-50/60 dark:bg-[#0B1220]"
        >
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Account Identity Strip (Roll & Email) */}
          <EditableElement
            elementKey="profile_modal_account_badges"
            titleBn="স্থায়ী রোল ও ইমেইল (অপরিবর্তনীয়)"
            type="card"
          >
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#11192D] border border-slate-200/90 dark:border-[#24324E] shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5 font-bold">
                  <Shield className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                  স্থায়ী রোল নম্বর
                </span>
                <span className="font-mono font-black text-[#0A5363] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/60">
                  {currentUser?.rollNumber || '—'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-[#24324E] text-[11px]">
                {!isVerifiedAdminUser && (
                  <div className="flex items-center justify-between sm:justify-start gap-1.5 min-w-0">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      ইমেইল:
                    </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {currentUser?.email || 'যুক্ত করা নেই'}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between sm:justify-end gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    সদস্য:
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{formattedCreatedAt}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10.5px] text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/35 px-2.5 py-1.5 rounded-xl border border-amber-200/70 dark:border-amber-900/50">
                <Lock className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  {isVerifiedAdminUser
                    ? 'স্থায়ী রোল নম্বর অপরিবর্তনীয়; বাকি সব তথ্য পরিবর্তনযোগ্য।'
                    : 'স্থায়ী রোল নম্বর ও নিবন্ধিত ইমেইল পরিবর্তনযোগ্য নয়।'}
                </span>
              </div>
            </div>
          </EditableElement>

          {/* Section 1: Avatar Studio */}
          <section className="p-3.5 rounded-2xl bg-white dark:bg-[#11192D] border border-slate-200/90 dark:border-[#24324E] shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile Preview"
                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#059669]/80 shadow-xs bg-slate-100 dark:bg-slate-900 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center font-black text-lg shrink-0 shadow-xs">
                    {(name || currentUser?.name || 'শ').trim().charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      ১. প্রোফাইল ছবি স্টুডিও
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    বর্গাকার কোমল ক্যারেক্টার বাছুন অথবা নিজের ছবি আপলোড করুন
                  </p>
                </div>
              </div>
            </div>

            {/* Segmented Tab Switch */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1221] border border-slate-200/70 dark:border-[#24324E]">
              {[
                { id: 'boy' as const, label: 'ছেলে (৫টি)' },
                { id: 'girl' as const, label: 'মেয়ে (৫টি)' },
                { id: 'custom' as const, label: 'আপলোড / লিংক' },
              ].map((tab) => {
                const active = avatarTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAvatarTab(tab.id)}
                    className={`min-h-[34px] px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#19243C] text-[#059669] dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {avatarTab === 'custom' ? (
              <div className="space-y-2.5 pt-0.5">
                <label className="w-full min-h-[52px] px-3 py-2.5 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-700/70 bg-emerald-50/60 dark:bg-emerald-950/25 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold text-[#059669] dark:text-emerald-300 cursor-pointer flex items-center justify-center gap-2 transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>ডিভাইস / গ্যালারি থেকে নতুন ছবি আপলোড করুন</span>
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
                        setError(null);
                      } catch (imgErr: any) {
                        setError(imgErr?.message || 'ছবি আপলোড করা যায়নি');
                      }
                    }}
                  />
                </label>
                <div>
                  <label className={LABEL_CLASS}>অথবা ছবির সরাসরি লিংক (URL)</label>
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {activeAvatarList.map((avatar) => {
                  const selected = avatarUrl === avatar.url;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setAvatarUrl(avatar.url)}
                      aria-label={avatar.altBn}
                      aria-pressed={selected}
                      className={`relative flex items-center justify-center p-1 rounded-2xl border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#059669] bg-emerald-50/90 dark:bg-emerald-950/50 scale-[1.03] shadow-xs'
                          : 'border-slate-200/80 dark:border-slate-700/60 bg-slate-50/70 dark:bg-[#0B1221] hover:border-emerald-400'
                      }`}
                    >
                      <img src={avatar.url} alt={avatar.altBn} className="w-12 h-12 rounded-xl object-cover" />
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
          </section>

          {/* Section 2: Personal Identity & Contact */}
          <section className="p-3.5 rounded-2xl bg-white dark:bg-[#11192D] border border-slate-200/90 dark:border-[#24324E] shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#059669] dark:text-emerald-400">
              <UserIcon className="w-3.5 h-3.5" />
              <span>২. পরিচয় ও যোগাযোগ</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>আপনার পুরো নাম *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম"
                  className={INPUT_CLASS}
                  required
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  <Phone className="w-3 h-3 text-slate-400" />
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {isVerifiedAdminUser && (
              <div>
                <label className={LABEL_CLASS}>
                  <Mail className="w-3 h-3 text-slate-400" />
                  ইমেইল ঠিকানা (অ্যাডমিন সম্পাদনাযোগ্য)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className={INPUT_CLASS}
                  required
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>জন্ম তারিখ</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>লিঙ্গ</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className={INPUT_CLASS}>
                  <option value="">নির্বাচন করুন</option>
                  <option value="পুরুষ">ছেলে / পুরুষ (Male)</option>
                  <option value="মহিলা">মেয়ে / মহিলা (Female)</option>
                  <option value="অন্যান্য">অন্যান্য (Other)</option>
                </select>
              </div>
            </div>
          </section>

          {/* Section 3: Location & Bio */}
          <section className="p-3.5 rounded-2xl bg-white dark:bg-[#11192D] border border-slate-200/90 dark:border-[#24324E] shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              <MapPin className="w-3.5 h-3.5" />
              <span>৩. ঠিকানা ও সংক্ষিপ্ত পরিচয়</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>উপজেলা</label>
                <input
                  type="text"
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  placeholder="যেমন: সাভার"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>জেলা</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="যেমন: ঢাকা"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>বিভাগ</label>
                <input
                  type="text"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  placeholder="বিভাগ"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>শহর / রাজধানী</label>
                <input
                  type="text"
                  value={capitalCity}
                  onChange={(e) => setCapitalCity(e.target.value)}
                  placeholder="ঢাকা"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>দেশ</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="বাংলাদেশ"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>বিস্তারিত ঠিকানা (ঐচ্ছিক)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="বাসা / সড়ক / এলাকা"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>নিজের সম্পর্কে সংক্ষেপে (বায়ো)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="আপনার লক্ষ্য বা পছন্দ সম্পর্কে সংক্ষেপে লিখুন..."
                className={`${INPUT_CLASS} py-2.5 resize-none`}
              />
            </div>
          </section>

          {/* Section 4: Academic Info & Goals */}
          <section className="p-3.5 rounded-2xl bg-white dark:bg-[#11192D] border border-slate-200/90 dark:border-[#24324E] shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>৪. একাডেমিক তথ্য ও লক্ষ্য</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  শিক্ষা প্রতিষ্ঠান
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="স্কুল, কলেজ বা বিশ্ববিদ্যালয়"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>বিভাগ / গ্রুপ (Discipline)</label>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={INPUT_CLASS}>
                  <option value="">নির্বাচন করুন</option>
                  <option value="Science">বিজ্ঞান (Science)</option>
                  <option value="Humanities">মানবিক (Humanities)</option>
                  <option value="Business Studies">ব্যবসায় শিক্ষা (Business Studies)</option>
                  <option value="Not Applicable">প্রযোজ্য নয়</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PremiumSelect
                label="শ্রেণি / লেভেল"
                value={classLevel}
                onChange={(val) => setClassLevel(String(val))}
                options={[
                  { value: 'Class 9-10 (SSC)', label: 'Class 9-10 (SSC)' },
                  { value: 'HSC', label: 'HSC / কলেজ' },
                  { value: 'HSC 2026', label: 'HSC 2026' },
                  { value: 'Admission', label: 'বিশ্ববিদ্যালয় ভর্তি' },
                  { value: 'BCS & Job', label: 'বিসিএস ও চাকরির প্রস্তুতি' },
                  { value: 'General Learner', label: 'সাধারণ লার্নার' },
                ]}
                title="শ্রেণি বা লেভেল নির্বাচন করুন"
                placeholder="শ্রেণি সিলেক্ট করুন"
                size="sm"
              />

              <PremiumSelect
                label="টার্গেট পরীক্ষা"
                value={targetExam}
                onChange={(val) => setTargetExam(String(val))}
                options={[
                  { value: 'HSC 2026', label: 'HSC 2026' },
                  { value: 'SSC 2026', label: 'SSC 2026' },
                  { value: 'Medical Admission', label: 'মেডিকেল ভর্তি পরীক্ষা' },
                  { value: 'BUET / Engineering', label: 'ইঞ্জিনিয়ারিং ভর্তি পরীক্ষা' },
                  { value: "Varsity 'A' Unit", label: 'ভার্সিটি ‘ক’ ইউনিট' },
                  { value: '47th BCS', label: '৪৭তম বিসিএস' },
                  { value: 'Bank / Primary Job', label: 'ব্যাংক ও সরকারি চাকরি' },
                ]}
                title="টার্গেট পরীক্ষা নির্বাচন করুন"
                placeholder="টার্গেট পরীক্ষা সিলেক্ট করুন"
                size="sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>অধ্যয়নের ভাষা</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="বাংলা">বাংলা</option>
                  <option value="Bangla">Bangla</option>
                  <option value="English">English</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>শেখার লক্ষ্য</label>
                <input
                  type="text"
                  value={learningGoal}
                  onChange={(e) => setLearningGoal(e.target.value)}
                  placeholder="যেমন: ভালো জিপিএ / মেধা তালিকা"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>
        </form>

        {/* Sticky Footer Bar */}
        <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] bg-white/95 dark:bg-[#11192D]/95 backdrop-blur-sm flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            fullWidth
            onClick={onClose}
            disabled={isLoading}
            className="min-h-[42px] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#24324E] font-bold"
          >
            বাতিল
          </Button>
          <Button
            type="submit"
            form="profile-settings-form"
            variant="primary"
            size="sm"
            fullWidth
            isLoading={isLoading}
            className="min-h-[42px] bg-gradient-to-r from-[#0A5363] to-[#059669] hover:brightness-105 text-white font-extrabold shadow-xs"
          >
            সংরক্ষণ করুন
          </Button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};

