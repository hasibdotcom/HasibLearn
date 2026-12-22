import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Users,
  Star,
  CheckCircle,
  ChevronRight,
  ShieldCheck,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Edit2,
} from 'lucide-react';
import { TeacherProfile, ScreenType } from '../../types';
import { adminService } from '../../services/adminService';
import { courseService } from '../../services/courseService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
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
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface TeachersScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectTeacher?: (teacher: TeacherProfile) => void;
}

export const TeachersScreen: React.FC<TeachersScreenProps> = ({ onNavigate }) => {
  useEditablePage(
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
    const list = dirTeachers.length > 0 ? [...dirTeachers] : [...courseService.getTeachers()];
    return list.sort((a: any, b: any) => (a.order ?? a.sortOrder ?? 999) - (b.order ?? b.sortOrder ?? 999));
  };

  const { isAdmin, openEditor } = useAdminEdit();
  const [teachersList, setTeachersList] = useState<TeacherProfile[]>(() => getLiveTeachers());

  const handleMoveTeacherOrder = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (!isAdmin || targetIdx < 0 || targetIdx >= teachersList.length) return;
    const next = [...teachersList];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setTeachersList(next);
    try {
      await Promise.all(
        next.map((t, i) =>
          adminService.updateTeacherAsync(t.id, { order: i + 1, sortOrder: i + 1 } as any, 'admin', 'Admin').catch(() => null)
        )
      );
    } catch {}
  };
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

    return (
      <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] pb-24 p-4 max-w-3xl mx-auto space-y-4 transition-colors">
        <button
          type="button"
          onClick={() => setSelectedTeacher(null)}
          className="min-h-[38px] px-3 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>সকল শিক্ষকের তালিকায় ফিরে যান</span>
        </button>

        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="bg-white dark:bg-[#131C31] rounded-3xl p-5 border border-slate-200/90 dark:border-[#27354F] shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            {selectedTeacher.avatarUrl ? (
              <img
                src={selectedTeacher.avatarUrl}
                alt={selectedTeacher.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-3xl object-cover border-2 border-blue-500 shadow-sm shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-3xl shadow-sm shrink-0">
                {(selectedTeacher.name || 'শ').trim().charAt(0)}
              </div>
            )}
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <h1 className="text-lg font-black text-slate-900 dark:text-slate-100">
                  {selectedTeacher.name}
                </h1>
                {selectedTeacher.isVerified && (
                  <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                )}
              </div>
              <p className="text-xs font-bold text-blue-600 dark:text-blue-400">{selectedTeacher.titleBn}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{selectedTeacher.institutionBn}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 pt-2 text-xs font-bold tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {selectedTeacher.rating} ({selectedTeacher.reviewCount} রিভিউ)
                  </span>
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <Users className="w-3.5 h-3.5 text-blue-500" />
                  <span>{selectedTeacher.studentCount.toLocaleString('bn-BD')}+ শিক্ষার্থী</span>
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-[#0D1426] rounded-2xl text-xs text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-100 dark:border-[#212D46]">
            {selectedTeacher.bioBn}
          </div>

          <div>
            <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-2">
              পাঠদানের বিষয়সমূহ:
            </h3>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              {selectedTeacher.subjectsBn.map((sub, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span className="text-slate-300 dark:text-slate-700">·</span>}
                  <span>{sub}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Teacher Courses */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {selectedTeacher.name} স্যারের কোর্সসমূহ ({teacherCourses.length})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teacherCourses.map((c) => (
              <div
                key={c.id}
                onClick={() => onNavigate('courses')}
                className="bg-white dark:bg-[#131C31] p-3 rounded-2xl border border-slate-200/90 dark:border-[#27354F] shadow-2xs hover:border-blue-400/70 dark:hover:border-blue-500/60 transition-all cursor-pointer flex gap-3"
              >
                <img
                  src={c.thumbnailUrl}
                  alt={c.titleBn}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                    {c.titleBn}
                  </h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{c.totalClasses} টি ক্লাস</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">{c.priceBn || 'ফ্রি'}</span>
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
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] pb-24 p-4 max-w-4xl mx-auto space-y-4 transition-colors">
      <EditableElement
        elementKey="teachers_header"
        titleBn="শিক্ষকমণ্ডলী ব্যানার ও পরিচিতি"
        type="header"
        disableDirectClick
      >
        <div className="bg-gradient-to-br from-blue-700 via-indigo-700 to-indigo-900 text-white p-5 rounded-3xl shadow-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 bg-white/12 border border-white/15 rounded-2xl flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-black tracking-tight text-balance">আমাদের সম্মানিত শিক্ষকমণ্ডলী</h1>
              <p className="text-xs text-blue-100/90">বুয়েট, ঢাবি ও বিসিএস ক্যাডারদের প্রত্যক্ষ তত্ত্বাবধান</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <FormatAdminManageButton
              formatKeyOrId="teachers"
              formatTitle="শিক্ষকমণ্ডলী"
              variant="icon"
              onManageClick={() => onNavigate('admin_panel')}
            />
            <AdminQuickEditToggle tone="dark" compact />
          </div>
        </div>
      </EditableElement>

      {/* Featured Founder & Lead Admin Card */}
      {(() => {
        const activeLinks = (publicAdminProfile.socialLinks || []).filter(
          (l) => l.enabled !== false && l.url
        );
        const avatarSrc = sanitizeAvatarSrc(publicAdminProfile.avatarUrl);
        return (
          <EditableElement
            elementKey="teachers_founder_card"
            titleBn="প্রতিষ্ঠাতা ও প্রধান অ্যাডমিন কার্ড"
            type="card"
            disableDirectClick
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="bg-white dark:bg-[#131C31] rounded-3xl p-4 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs space-y-3"
            >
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
                    <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      প্রতিষ্ঠাতা ও প্রধান অ্যাডমিন
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                        {publicAdminProfile.name}
                      </h3>
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {publicAdminProfile.titleBn}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.setItem('hl_settings_auto_action', 'profile');
                        } catch {}
                        onNavigate('settings');
                      }}
                      className="min-h-[38px] px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="অ্যাডমিন প্রোফাইল এডিট করুন"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAdminProfileModal(true)}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>প্রোফাইল ও সোশ্যাল</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {activeLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-[#212D46]">
                  {activeLinks.map((link) => {
                    const meta = getSocialPlatformMeta(link.platform);
                    return (
                      <a
                        key={link.id}
                        href={sanitizeExternalSocialHref(link.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#19243B] border border-slate-200/80 dark:border-[#27354F] hover:border-emerald-400 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors"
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
            </motion.div>
          </EditableElement>
        );
      })()}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {teachersList.length === 0 ? (
          <div className="sm:col-span-2 bg-white dark:bg-[#131C31] rounded-3xl p-8 border border-slate-200 dark:border-[#27354F] text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              শিক্ষকমণ্ডলীর তথ্য শীঘ্রই যুক্ত করা হবে
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              অ্যাডমিন প্যানেল থেকে শিক্ষক যুক্ত করলে এখানে প্রদর্শিত হবে।
            </p>
          </div>
        ) : (
          teachersList.map((t, idx) => (
            <EditableElement
              key={t.id}
              elementKey={`teacher_card_${t.id}`}
              titleBn={`${t.name} (শিক্ষক প্রোফাইল)`}
              disableDirectClick
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.24) }}
                onClick={() => setSelectedTeacher(t)}
                className="bg-white dark:bg-[#131C31] rounded-3xl p-4 border border-slate-200/85 dark:border-[#27354F] shadow-2xs hover:shadow-md hover:border-blue-400/70 dark:hover:border-blue-500/60 transition-all cursor-pointer space-y-3 group"
              >
                <div className="flex items-center gap-3.5">
                  {t.avatarUrl ? (
                    <img
                      src={t.avatarUrl}
                      alt={t.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-[#27354F] group-hover:scale-105 transition-transform shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-xl group-hover:scale-105 transition-transform shrink-0">
                      {(t.name || 'শ').trim().charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition-colors">
                        {t.name}
                      </h3>
                      {t.isVerified && (
                        <CheckCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{t.titleBn}</p>
                    <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold truncate">
                      {t.institutionBn}
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveTeacherOrder(idx, -1)}
                        className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === teachersList.length - 1}
                        onClick={() => handleMoveTeacherOrder(idx, 1)}
                        className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openEditor({
                            id: `teacher_card_${t.id}`,
                            pageKey: 'teachers',
                            elementKey: `teacher_card_${t.id}`,
                            type: 'card',
                            titleBn: t.name,
                            subtitleBn: t.titleBn,
                            descriptionBn: t.bioBn,
                          })
                        }
                        className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 cursor-pointer"
                        title="শিক্ষক প্রোফাইল এডিট করুন"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <FormatAdminManageButton
                        formatKeyOrId={`teacher_${t.id}`}
                        formatTitle={t.name}
                        variant="icon"
                        onManageClick={() => onNavigate('admin_panel')}
                      />
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {t.bioBn}
                </p>

                <div className="pt-2.5 border-t border-slate-100 dark:border-[#212D46] flex items-center justify-between text-xs tabular-nums">
                  <div className="flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {t.rating} · {t.studentCount}+ শিক্ষার্থী
                    </span>
                  </div>

                  <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                    <span>প্রোফাইল</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.div>
            </EditableElement>
          ))
        )}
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
