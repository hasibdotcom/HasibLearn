import React, { useState, useEffect } from 'react';
import {
  Users,
  Star,
  BookOpen,
  Video,
  CheckCircle,
  Award,
  ChevronRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { TeacherProfile, ScreenType } from '../../types';
import { adminService } from '../../services/adminService';
import { courseService } from '../../services/courseService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { settingsService, PublicAdminProfile } from '../../services/settingsService';
import {
  PublicAdminProfileModal,
  getSocialPlatformMeta,
  renderSocialPlatformIcon,
  sanitizeExternalSocialHref,
} from '../common/PublicAdminProfileModal';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';
import { useAdminEdit } from '../../context/AdminEditContext';
import { SafeAvatar } from '../common/SafeAvatar';

interface TeachersScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectTeacher?: (teacher: TeacherProfile) => void;
}

export const TeachersScreen: React.FC<TeachersScreenProps> = ({
  onNavigate,
  onSelectTeacher,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'teachers',
      pageTitleBn: 'সম্মানিত শিক্ষকমণ্ডলী',
      pageType: 'teachers',
    },
    {
      pageTitleBn: 'সম্মানিত শিক্ষকমণ্ডলী',
      pageType: 'teachers',
    }
  );
  const getLiveTeachers = (): TeacherProfile[] => {
    const dirTeachers = adminService.getAllTeachers();
    return dirTeachers.length > 0 ? dirTeachers : courseService.getTeachers();
  };

  const { isAdmin } = useAdminEdit();
  const [teachersList, setTeachersList] = useState<TeacherProfile[]>(() => getLiveTeachers());
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherProfile | null>(null);
  const [publicAdminProfile, setPublicAdminProfile] = useState<PublicAdminProfile>(() =>
    settingsService.getPublicAdminProfileSync()
  );
  const [showAdminProfileModal, setShowAdminProfileModal] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const nextList = getLiveTeachers();
      setTeachersList(nextList);
      setSelectedTeacher((prev) => {
        if (!prev) return null;
        return nextList.find((t) => t.id === prev.id) || null;
      });
    };
    refresh();
    const unsubAdmin = adminService.subscribe(refresh);
    const unsubCourse = courseService.subscribe(refresh);
    const unsubAdminProfile = settingsService.subscribePublicAdminProfile(setPublicAdminProfile);
    settingsService.fetchPublicAdminProfile().catch(() => {});
    return () => {
      unsubAdmin();
      unsubCourse();
      unsubAdminProfile();
    };
  }, []);

  if (selectedTeacher) {
    const teacherCourses = courseService.getTeacherCourses(selectedTeacher.id);
    const teacherClasses = courseService.getTeacherClasses(selectedTeacher.id);

    return (
      <div className="min-h-screen bg-slate-50 pb-24 p-4 max-w-3xl mx-auto space-y-4">
        {/* Back button */}
        <button
          onClick={() => setSelectedTeacher(null)}
          className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
        >
          ← সকল শিক্ষকের তালিকায় ফিরে যান
        </button>

        {/* Profile Card */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            {selectedTeacher.avatarUrl ? (
              <img
                src={selectedTeacher.avatarUrl}
                alt={selectedTeacher.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-3xl object-cover border-2 border-blue-500 shadow-sm"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-blue-600 text-white flex items-center justify-center font-black text-3xl border-2 border-blue-500 shadow-sm shrink-0">
                {(selectedTeacher.name || 'শ').trim().charAt(0)}
              </div>
            )}
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <h1 className="text-lg font-black text-slate-900">{selectedTeacher.name}</h1>
                {selectedTeacher.isVerified && (
                  <CheckCircle className="w-4 h-4 text-blue-600 fill-blue-50" />
                )}
              </div>
              <p className="text-xs font-bold text-blue-600">{selectedTeacher.titleBn}</p>
              <p className="text-xs text-slate-500">{selectedTeacher.institutionBn}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
                <div className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-xl">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{selectedTeacher.rating} ({selectedTeacher.reviewCount} রিভিউ)</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl">
                  <Users className="w-3.5 h-3.5" />
                  <span>{selectedTeacher.studentCount.toLocaleString('bn-BD')}+ শিক্ষার্থী</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl text-xs text-slate-700 leading-relaxed border border-slate-100">
            {selectedTeacher.bioBn}
          </div>

          {/* Subjects taught */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 mb-2">পাঠদানের বিষয়সমূহ:</h3>
            <div className="flex flex-wrap gap-1.5">
              {selectedTeacher.subjectsBn.map((sub, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold"
                >
                  {sub}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Teacher Courses */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            {selectedTeacher.name} স্যারের কোর্সসমূহ ({teacherCourses.length})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teacherCourses.map((c) => (
              <div
                key={c.id}
                onClick={() => onNavigate('courses')}
                className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all cursor-pointer flex gap-3"
              >
                <img
                  src={c.thumbnailUrl}
                  alt={c.titleBn}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-2">{c.titleBn}</h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{c.totalClasses} টি ক্লাস</span>
                    <span className="font-bold text-blue-600">{c.priceBn || 'ফ্রি'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4 max-w-4xl mx-auto space-y-4">
      <EditableElement elementKey="teachers_header" titleBn="শিক্ষকমণ্ডলী ব্যানার ও পরিচিতি">
      <div className="bg-gradient-to-br from-blue-700 to-indigo-800 text-white p-5 rounded-3xl shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-white/10 rounded-2xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black">আমাদের সম্মানিত শিক্ষকমণ্ডলী</h1>
            <p className="text-xs text-blue-100">বুয়েট, ঢাবি ও বিসিএস ক্যাডারদের প্রত্যক্ষ তত্ত্বাবধান</p>
          </div>
        </div>
      </div>
      </EditableElement>

      {/* Featured Founder & Lead Admin Card */}
      {(() => {
        const activeLinks = (publicAdminProfile.socialLinks || []).filter(
          (l) => l.enabled !== false && l.url
        );
        const avatarSrc = sanitizeAvatarSrc(publicAdminProfile.avatarUrl);
        const initial = (publicAdminProfile.name || 'H').trim().charAt(0).toUpperCase();
        return (
          <div className="bg-white rounded-3xl p-4 border border-emerald-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowAdminProfileModal(true)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
              >
                <SafeAvatar
                  name={publicAdminProfile.name}
                  src={avatarSrc}
                  className="w-14 h-14 rounded-2xl border-2 border-emerald-500 shrink-0"
                  fallbackClassName="bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-black text-xl"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      প্রতিষ্ঠাতা ও প্রধান অ্যাডমিন
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-emerald-600 truncate">
                      {publicAdminProfile.name}
                    </h3>
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 truncate">{publicAdminProfile.titleBn}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowAdminProfileModal(true)}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>প্রোফাইল ও সোশ্যাল</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                {activeLinks.slice(0, 5).map((link) => {
                  const meta = getSocialPlatformMeta(link.platform);
                  return (
                    <a
                      key={link.id}
                      href={sanitizeExternalSocialHref(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-400 text-[11px] font-bold text-slate-700"
                    >
                      <span className={`w-5 h-5 rounded-lg flex items-center justify-center ${meta.colorClass}`}>
                        {renderSocialPlatformIcon(link.platform, 'w-3 h-3')}
                      </span>
                      <span>{link.labelBn || meta.label}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {teachersList.length === 0 ? (
          <div className="sm:col-span-2 bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">শিক্ষকমণ্ডলীর তথ্য শীঘ্রই যুক্ত করা হবে</p>
            <p className="text-xs text-slate-500">অ্যাডমিন প্যানেল থেকে শিক্ষক যুক্ত করলে এখানে প্রদর্শিত হবে।</p>
          </div>
        ) : teachersList.map((t) => (
          <EditableElement
            key={t.id}
            elementKey={`teacher_card_${t.id}`}
            titleBn={`${t.name} (শিক্ষক প্রোফাইল)`}
          >
          <div
            onClick={() => setSelectedTeacher(t)}
            className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer space-y-3 group"
          >
            <div className="flex items-center gap-3.5">
              {t.avatarUrl ? (
                <img
                  src={t.avatarUrl}
                  alt={t.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-xl border border-slate-200 group-hover:scale-105 transition-transform shrink-0">
                  {(t.name || 'শ').trim().charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-600 truncate">
                    {t.name}
                  </h3>
                  {t.isVerified && <CheckCircle className="w-3.5 h-3.5 text-blue-600 fill-blue-50" />}
                </div>
                <p className="text-xs text-slate-500 truncate">{t.titleBn}</p>
                <p className="text-[11px] text-blue-600 font-medium truncate">{t.institutionBn}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{t.bioBn}</p>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1 font-bold text-amber-600">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{t.rating} ({t.studentCount}+ শিক্ষার্থী)</span>
              </div>

              <span className="text-blue-600 font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                <span>প্রোফাইল</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
          </EditableElement>
        ))}
      </div>

      <PublicAdminProfileModal
        isOpen={showAdminProfileModal}
        onClose={() => setShowAdminProfileModal(false)}
        isAdmin={isAdmin}
        onOpenOwnProfile={() => {
          try {
            sessionStorage.setItem('hl_settings_auto_action', 'profile');
          } catch {}
          onNavigate('settings');
        }}
        onOpenSettings={() => {
          try {
            sessionStorage.setItem('hl_settings_auto_action', 'social');
          } catch {}
          onNavigate('settings');
        }}
      />
    </div>
  );
};
