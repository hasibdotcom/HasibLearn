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
} from 'lucide-react';
import { UserProfile } from '../../../types';
import { Button } from '../../common/Button';
import { authService } from '../../../services/authService';
import { PremiumSelect } from '../../common/PremiumSelect';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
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
  const [institution, setInstitution] = useState(currentUser?.institution || '');
  const [classLevel, setClassLevel] = useState(currentUser?.classLevel || '');
  const [targetExam, setTargetExam] = useState(currentUser?.targetExam || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [preferredLanguage, setPreferredLanguage] = useState(currentUser?.preferredLanguage || 'বাংলা');
  const [learningGoal, setLearningGoal] = useState(currentUser?.learningGoal || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !currentUser) return;
    setError(null);
    setSuccess(null);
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
    setAvatarUrl(sanitizeAvatarSrc(currentUser.photoURL || currentUser.avatarUrl));
    setInstitution(currentUser.institution || '');
    setClassLevel(currentUser.classLevel || '');
    setTargetExam(currentUser.targetExam || '');
    setDepartment(currentUser.department || '');
    setPreferredLanguage(currentUser.preferredLanguage || 'বাংলা');
    setLearningGoal(currentUser.learningGoal || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentUser?.id]);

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

      if (onUpdateUser) {
        onUpdateUser(updated);
      }
      setSuccess('প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'প্রোফাইল আপডেট ব্যর্থ হয়েছে');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">প্রোফাইল সম্পাদনা</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isVerifiedAdminUser
                  ? 'অ্যাডমিন রোল নম্বর ছাড়া ইমেইলসহ ব্যক্তিগত ও একাডেমিক সব তথ্য পরিবর্তন করুন'
                  : 'রোল নম্বর ও ইমেইল ছাড়া ব্যক্তিগত ও একাডেমিক সব তথ্য পরিবর্তন করুন'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Immutable Account Badges (Roll & Email) */}
          <EditableElement
            elementKey="profile_modal_account_badges"
            titleBn="স্থায়ী রোল ও ইমেইল (অপরিবর্তনীয়)"
            type="card"
          >
            <div className="p-3.5 bg-slate-50 dark:bg-[#182238] rounded-xl border border-slate-200 dark:border-[#27354F] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-blue-900 dark:text-blue-300 flex items-center gap-1.5 font-bold">
                  <Shield className="w-3.5 h-3.5 text-blue-500" />
                  স্থায়ী রোল নম্বর
                </span>
                <span className="font-mono font-black text-blue-800 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                  {currentUser?.rollNumber || '—'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-200 dark:border-[#27354F] text-xs">
                {!isVerifiedAdminUser && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      নিবন্ধিত ইমেইল
                    </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[210px]">
                      {currentUser?.email || 'যুক্ত করা নেই'}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    অ্যাকাউন্ট তৈরির তারিখ
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {currentUser?.createdAt || currentUser?.joinedDate
                      ? (() => {
                          try {
                            const d = new Date(currentUser.createdAt || currentUser.joinedDate || '');
                            return isNaN(d.getTime())
                              ? (currentUser.createdAt || currentUser.joinedDate)
                              : d.toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
                          } catch {
                            return currentUser.createdAt || currentUser.joinedDate;
                          }
                        })()
                      : '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200/80 dark:border-amber-900/50">
                <Lock className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  {isVerifiedAdminUser
                    ? 'স্থায়ী রোল নম্বর অপরিবর্তনীয়। অ্যাডমিন হিসেবে রোল নম্বর ছাড়া বাকি সব তথ্য পরিবর্তন করতে পারবেন।'
                    : 'স্থায়ী রোল নম্বর এবং নিবন্ধিত ইমেইল পরিবর্তন করা যাবে না। বাকি সকল তথ্য পরিবর্তনযোগ্য।'}
                </span>
              </div>
            </div>
          </EditableElement>

          {/* Avatar selector: 10 Character Avatars (5 Boys + 5 Girls) + Custom Upload */}
          <div className="space-y-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile Preview"
                    className="w-12 h-12 rounded-full object-cover border-2 border-purple-500 shadow-xs bg-white"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center font-black text-base border-2 border-purple-400">
                    {(name || currentUser?.name || 'শ').trim().charAt(0)}
                  </div>
                )}
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    প্রোফাইল ছবি / ক্যারেক্টার (১০টি ডিফল্ট)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    ৫টি ছেলে ও ৫টি মেয়ে ক্যারেক্টার থেকে বাছাই করুন অথবা ছবি আপলোড করুন
                  </span>
                </div>
              </div>
              <label className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-purple-600 dark:text-purple-300 hover:bg-purple-50 cursor-pointer inline-flex items-center gap-1 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>আপলোড</span>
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
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-blue-700 dark:text-blue-300">ছেলে প্রোফাইল ছবি (৫টি):</p>
              <div className="grid grid-cols-5 gap-2">
                {BOY_CHARACTER_AVATARS.map((avatar) => {
                  const selected = avatarUrl === avatar.url;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setAvatarUrl(avatar.url)}
                      aria-label={avatar.altBn}
                      aria-pressed={selected}
                      className={`relative flex items-center justify-center p-1.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50/90 dark:bg-blue-950/50 scale-105 shadow-xs'
                          : 'border-slate-200/70 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/50 hover:border-blue-300'
                      }`}
                    >
                      <img src={avatar.url} alt={avatar.altBn} className="w-12 h-12 rounded-full object-cover shadow-xs" />
                      {selected && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                          <CheckCircle className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">মেয়ে প্রোফাইল ছবি (৫টি):</p>
              <div className="grid grid-cols-5 gap-2">
                {GIRL_CHARACTER_AVATARS.map((avatar) => {
                  const selected = avatarUrl === avatar.url;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setAvatarUrl(avatar.url)}
                      aria-label={avatar.altBn}
                      aria-pressed={selected}
                      className={`relative flex items-center justify-center p-1.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/50 scale-105 shadow-xs'
                          : 'border-slate-200/70 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/50 hover:border-indigo-300'
                      }`}
                    >
                      <img src={avatar.url} alt={avatar.altBn} className="w-12 h-12 rounded-full object-cover shadow-xs" />
                      {selected && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                          <CheckCircle className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Personal Info Section */}
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 pt-1">
            ব্যক্তিগত তথ্য
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                আপনার পুরো নাম *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার পূর্ণ নাম"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                মোবাইল নম্বর
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {isVerifiedAdminUser && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Mail className="w-3 h-3 text-slate-400" />
                ইমেইল ঠিকানা (অ্যাডমিন সম্পাদনাযোগ্য)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                জন্ম তারিখ
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                লিঙ্গ (পুরুষ / মহিলা)
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">নির্বাচন করুন</option>
                <option value="পুরুষ">ছেলে / পুরুষ (Male)</option>
                <option value="মহিলা">মেয়ে / মহিলা (Female)</option>
                <option value="অন্যান্য">অন্যান্য (Other)</option>
              </select>
            </div>
          </div>

          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>স্থান ও ঠিকানা</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">উপজেলা</label>
              <input
                type="text"
                value={upazila}
                onChange={(e) => setUpazila(e.target.value)}
                placeholder="উপজেলা"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">জেলা</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="জেলা"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">বিভাগ</label>
              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                placeholder="বিভাগ"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">রাজধানী</label>
              <input
                type="text"
                value={capitalCity}
                onChange={(e) => setCapitalCity(e.target.value)}
                placeholder="রাজধানী"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">দেশ</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="দেশ"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">বিস্তারিত ঠিকানা ও বায়ো</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="পূর্ণ ঠিকানা (ঐচ্ছিক)"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white mb-2"
            />
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="আপনার সম্পর্কে সংক্ষেপে (ঐচ্ছিক)"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
            />
          </div>

          {/* Academic Info Section */}
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 pt-2 border-t border-slate-100 dark:border-[#27354F]">
            একাডেমিক তথ্য
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                শিক্ষা প্রতিষ্ঠান
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="স্কুল, কলেজ বা বিশ্ববিদ্যালয়"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                বিভাগ / গ্রুপ (Discipline)
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              >
                <option value="">নির্বাচন করুন</option>
                <option value="Science">বিজ্ঞান (Science)</option>
                <option value="Humanities">মানবিক (Humanities)</option>
                <option value="Business Studies">ব্যবসায় শিক্ষা (Business Studies)</option>
                <option value="Not Applicable">প্রযোজ্য নয়</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">অধ্যয়নের ভাষা</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              >
                <option value="বাংলা">বাংলা</option>
                <option value="Bangla">Bangla</option>
                <option value="English">English</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">শেখার লক্ষ্য</label>
              <input
                type="text"
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder="যেমন: ভালো জিপিএ"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-[#27354F]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth
              onClick={onClose}
              disabled={isLoading}
              className="text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              fullWidth
              isLoading={isLoading}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
            >
              সংরক্ষণ করুন
            </Button>
          </div>
        </form>
      </div>
    </AdaptiveModalPortal>
  );
};
