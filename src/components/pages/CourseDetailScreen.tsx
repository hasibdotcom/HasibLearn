import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  Play,
  PlayCircle,
  Share2,
  Sparkles,
  Star,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { Course, ClassItem, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { storageService } from '../../services/storageService';
import { CourseCheckoutModal } from '../common/CourseCheckoutModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface CourseDetailScreenProps {
  courseId: string;
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectClass: (classItem: ClassItem) => void;
  onSelectTeacher?: (teacherId: string) => void;
  onBack?: () => void;
}

export const CourseDetailScreen: React.FC<CourseDetailScreenProps> = ({
  courseId,
  user,
  onNavigate,
  onSelectClass,
  onSelectTeacher,
  onBack,
}) => {
  const course = courseService.getCourseById(courseId);
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `course_detail_${courseId}`,
      pageTitleBn: course?.titleBn || 'কোর্স বিস্তারিত',
      pageType: 'course_detail',
    },
    {
      pageTitleBn: course?.titleBn || 'কোর্স বিস্তারিত',
      pageType: 'course_detail',
    }
  );
  const [activeTab, setActiveTab] = useState<'curriculum' | 'about' | 'materials' | 'announcements'>('curriculum');
  const [isBookmarked, setIsBookmarked] = useState<boolean>(
    courseService.isBookmarked('course', courseId)
  );
  const [enrolled, setEnrolled] = useState<boolean>(courseService.isEnrolled(courseId));
  const [showShareToast, setShowShareToast] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = courseService.subscribe(() => {
      setEnrolled(courseService.isEnrolled(courseId));
      setIsBookmarked(courseService.isBookmarked('course', courseId));
      setSyncTick((t) => t + 1);
    });
    return () => unsub();
  }, [courseId]);

  if (!course) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">কোর্সটি খুঁজে পাওয়া যায়নি</h2>
        <p className="text-sm text-slate-500 max-w-sm">
          সম্ভবত কোর্সটি পরিবর্তন করা হয়েছে বা সাময়িকভাবে অনুপলব্ধ।
        </p>
        <button
          onClick={() => onNavigate('courses')}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all"
        >
          কোর্স তালিকায় ফিরে যান
        </button>
      </div>
    );
  }

  const courseClasses = courseService.getClassesByCourse(course.id);
  const completedCount = courseClasses.filter((c) => c.isCompleted).length;
  const progressPct = courseClasses.length > 0 ? Math.round((completedCount / courseClasses.length) * 100) : 0;
  const firstUnfinishedClass = courseClasses.find((c) => !c.isCompleted) || courseClasses[0];

  const handleToggleBookmark = () => {
    const newState = courseService.toggleBookmark(
      'course',
      course.id,
      course.titleBn,
      `${course.teacherNameBn} • ${course.subjectNameBn || 'কোর্স'}`,
      course.thumbnailUrl
    );
    setIsBookmarked(newState);
  };

  const handleEnroll = () => {
    if (course.isPremium && (course.priceAmount ?? 499) > 0 && user) {
      setShowCheckoutModal(true);
      return;
    }
    courseService.enrollCourse(course.id, user?.id || 'usr_hasib_01');
    setEnrolled(true);
    if (firstUnfinishedClass) {
      onSelectClass(firstUnfinishedClass);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: course.titleBn,
        text: `Hasib Learn এ "${course.titleBn}" কোর্সটি দেখুন!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText?.(window.location.href);
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-28">
      {/* Top Floating / Sticky Header Navigation */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-xs">
        <button
          onClick={() => {
            if (onBack) onBack();
            else onNavigate('courses');
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>পেছনে যান</span>
        </button>

        <div className="flex items-center gap-2">
          <FormatAdminManageButton formatKeyOrId={course.id} formatTitle={course.titleBn} variant="icon" />
          <AdminQuickEditToggle tone="light" compact />
          <button
            onClick={handleToggleBookmark}
            className={`p-2 rounded-full border transition-all ${
              isBookmarked
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
            }`}
            title="বুকমার্ক করুন"
          >
            <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-rose-600' : ''}`} />
          </button>
          <button
            onClick={handleShare}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition-colors"
            title="শেয়ার করুন"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showShareToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">
          লিংক কপি করা হয়েছে!
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-5">
        {/* Course Banner Hero */}
        <EditableElement elementKey="course_hero" titleBn="কোর্স ব্যানার ও পরিসংখ্যান">
        <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="relative aspect-video sm:aspect-[21/9] w-full bg-slate-900">
            <img
              src={course.thumbnailUrl}
              alt={course.titleBn}
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

            {/* Badges on Banner */}
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-blue-600 text-white text-[11px] font-extrabold rounded-full uppercase tracking-wider shadow-sm">
                {course.category}
              </span>
              <span
                className={`px-3 py-1 text-[11px] font-extrabold rounded-full shadow-sm ${
                  course.isPremium
                    ? 'bg-amber-500 text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {course.isPremium ? '★ প্রিমিয়াম' : '✓ ফ্রি কোর্স'}
              </span>
            </div>

            {/* Play overlay button if enrolled */}
            {firstUnfinishedClass && (
              <button
                onClick={() => onSelectClass(firstUnfinishedClass)}
                className="absolute inset-0 m-auto w-16 h-16 bg-blue-600/90 hover:bg-blue-600 hover:scale-105 text-white rounded-full flex items-center justify-center shadow-xl backdrop-blur-xs transition-all"
              >
                <Play className="w-8 h-8 fill-current ml-1" />
              </button>
            )}

            {/* Bottom Meta on Hero */}
            <div className="absolute bottom-4 left-4 right-4 text-white">
              {/* Hierarchy Breadcrumb path */}
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-200 mb-1 flex-wrap">
                <span>{course.subjectNameBn || 'বিষয়'}</span>
                {course.topicNameBn && (
                  <>
                    <span>›</span>
                    <span>{course.topicNameBn}</span>
                  </>
                )}
                {course.subtopicNameBn && (
                  <>
                    <span>›</span>
                    <span className="text-white font-bold">{course.subtopicNameBn}</span>
                  </>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
                {course.titleBn}
              </h1>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="p-4 sm:p-5 bg-white border-t border-slate-100">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center sm:text-left">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Video className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">মোট ক্লাস</div>
                  <div className="text-sm font-black text-slate-800">
                    {courseClasses.length || course.totalClasses}টি লেকচার
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                  <Star className="w-4 h-4 fill-amber-500" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">রেটিং ও রিভিউ</div>
                  <div className="text-sm font-black text-slate-800">
                    {course.rating} ★ ({course.reviewCount || 350}+)
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">এনরোল শিক্ষার্থী</div>
                  <div className="text-sm font-black text-slate-800">
                    {course.enrolledStudents.toLocaleString('bn-BD')}+ জন
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">মোট সময়কাল</div>
                  <div className="text-sm font-black text-slate-800">
                    {course.totalDurationHours || 28} ঘণ্টা
                  </div>
                </div>
              </div>
            </div>

            {/* User Enrollment Progress (if enrolled) */}
            {enrolled && (
              <div className="mt-4 pt-4 border-t border-slate-100 bg-blue-50/60 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 p-4 rounded-b-3xl">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1.5 text-blue-700">
                    <CheckCircle className="w-4 h-4 text-blue-600" />
                    আপনার লার্নিং অগ্রগতি ({completedCount}/{courseClasses.length} সম্পন্ন)
                  </span>
                  <span className="text-blue-700 font-black">{progressPct}%</span>
                </div>
                <div className="w-full bg-blue-200/60 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        </EditableElement>

        {/* Teacher Info Card */}
        <EditableElement elementKey="course_teacher_card" titleBn="শিক্ষক পরিচিতি ও মেন্টর কার্ড">
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-4">
          {course.teacherAvatarUrl ? (
            <img
              src={course.teacherAvatarUrl}
              alt={course.teacherNameBn}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-blue-500 shadow-sm"
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-2xl border-2 border-blue-500 shadow-sm shrink-0">
              {(course.teacherNameBn || 'শ').trim().charAt(0)}
            </div>
          )}
          <div className="space-y-1 text-center sm:text-left flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                প্রধান শিক্ষক ও মেন্টর
              </span>
              <h3 className="text-base font-black text-slate-900">{course.teacherNameBn}</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {course.teacherBioBn || 'Hasib Learn এর অভিজ্ঞ শিক্ষক ও সিনিয়র ফ্যাকাল্টি মেম্বার।'}
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] font-bold text-slate-500">
              <span>📅 শিডিউল: {course.scheduleBn}</span>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* Section Tabs */}
        <div className="flex border-b border-slate-200 gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('curriculum')}
            className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'curriculum'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>সিলেবাস ও ক্লাসসমূহ ({courseClasses.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('about')}
            className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'about'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>কোর্স বিস্তারিত ও আউটকাম</span>
          </button>
          <button
            onClick={() => setActiveTab('materials')}
            className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'materials'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>হ্যান্ডনোট ও রিসোর্স</span>
          </button>
          {course.announcements && course.announcements.length > 0 && (
            <button
              onClick={() => setActiveTab('announcements')}
              className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'announcements'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>নোটিশ ({course.announcements.length})</span>
            </button>
          )}
        </div>

        {/* Tab 1: Curriculum / Classes */}
        {activeTab === 'curriculum' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
              <span>অধ্যায় ও লেকচার তালিকা (Subject ➔ Topic ➔ Subtopic ➔ Class)</span>
              <span>{completedCount}/{courseClasses.length} ক্লাস সম্পন্ন</span>
            </div>

            <div className="space-y-2.5">
              {courseClasses.map((cls, index) => {
                const isLocked = !enrolled && course.isPremium && index > 0;
                return (
                  <div
                    key={cls.id}
                    onClick={() => {
                      if (!isLocked) onSelectClass(cls);
                    }}
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                      isLocked
                        ? 'bg-slate-100/70 border-slate-200 opacity-70 cursor-not-allowed'
                        : cls.isCompleted
                        ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-400 cursor-pointer'
                        : 'bg-white border-slate-200 hover:border-blue-400 shadow-xs hover:shadow-sm cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Play/Complete Status Icon */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isLocked
                            ? 'bg-slate-200 text-slate-500'
                            : cls.isCompleted
                            ? 'bg-emerald-100 text-emerald-700'
                            : (cls.watchPercentage || 0) > 0
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isLocked ? (
                          <Lock className="w-4 h-4" />
                        ) : cls.isCompleted ? (
                          <CheckCircle className="w-5 h-5 fill-emerald-600 text-white" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </div>

                      {/* Content Info */}
                      <div className="space-y-1 flex-1 min-w-0">
                        {/* Topic Tag */}
                        {cls.subtopicNameBn && (
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                            {cls.subtopicNameBn}
                          </span>
                        )}
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 leading-snug truncate">
                          {cls.titleBn}
                        </h4>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {cls.descriptionBn}
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[10px] font-bold text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {cls.durationMinutes} মিনিট
                          </span>
                          {cls.hasQuiz && (
                            <span className="flex items-center gap-1 text-indigo-600">
                              <Sparkles className="w-3 h-3" />
                              ক্লাস কুইজ আছে
                            </span>
                          )}
                          {cls.materials && cls.materials.length > 0 && (
                            <span className="flex items-center gap-1 text-emerald-600">
                              <FileText className="w-3 h-3" />
                              {cls.materials.length}টি হ্যান্ডনোট/PDF
                            </span>
                          )}
                        </div>

                        {/* Progress Bar inside class card */}
                        {(cls.watchPercentage || 0) > 0 && !cls.isCompleted && (
                          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full"
                              style={{ width: `${cls.watchPercentage}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action button */}
                    <div className="shrink-0 pt-1">
                      {isLocked ? (
                        <span className="text-[10px] font-bold text-slate-400 px-2 py-1 bg-slate-200 rounded-lg">
                          লকড
                        </span>
                      ) : cls.isCompleted ? (
                        <span className="text-[10px] font-bold text-emerald-700 px-2.5 py-1 bg-emerald-100 rounded-lg">
                          সম্পন্ন ✓
                        </span>
                      ) : (cls.watchPercentage || 0) > 0 ? (
                        <span className="text-[10px] font-bold text-blue-700 px-2.5 py-1 bg-blue-100 rounded-lg">
                          চালিয়ে যান
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-700 px-2.5 py-1 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-lg transition-colors">
                          শুরু করুন
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: About Course */}
        {activeTab === 'about' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-black text-slate-900">কোর্সের বিবরণ</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {course.descriptionBn}
              </p>
            </div>

            {/* What you will learn */}
            {course.whatYouWillLearn && course.whatYouWillLearn.length > 0 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900">এই কোর্স থেকে যা যা শিখবেন</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {course.whatYouWillLearn.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Requirements */}
            {course.requirements && course.requirements.length > 0 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-2">
                <h3 className="text-sm font-black text-slate-900">প্রয়োজনীয় পূর্বপ্রস্তুতি</h3>
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                  {course.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Materials & PDFs */}
        {activeTab === 'materials' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900">কোর্সের স্টাডি মেটেরিয়াল ও PDF হ্যান্ডনোট</h3>
            <div className="space-y-2.5">
              {courseClasses
                .filter((c) => c.materials && c.materials.length > 0)
                .flatMap((c) => c.materials || [])
                .map((mat) => (
                  <div
                    key={mat.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-red-100 text-red-600 rounded-xl">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{mat.titleBn}</h4>
                        <p className="text-[10px] text-slate-400">
                          {mat.fileSize || 'PDF'} • {mat.pageCount ? `${mat.pageCount} পৃষ্ঠা` : 'ডাউনলোডযোগ্য'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => storageService.downloadMaterial(mat.url, `${mat.titleBn}.pdf`)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ডাউনলোড</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Tab 4: Announcements */}
        {activeTab === 'announcements' && course.announcements && (
          <div className="space-y-3">
            {course.announcements.map((an, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-blue-700">📢 {an.titleBn || 'কোর্স নোটিশ'}</span>
                  <span className="text-slate-400 font-bold">{an.date}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{an.messageBn}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 sm:p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] text-slate-400 font-bold">কোর্স ফি ও অ্যাক্সেস</div>
            <div className="text-base sm:text-lg font-black text-slate-900">
              {course.priceBn || (course.isPremium ? '৳ ৪৯৯ (প্রিমিয়াম)' : 'সম্পূর্ণ ফ্রি')}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {enrolled ? (
              <button
                onClick={() => {
                  if (firstUnfinishedClass) onSelectClass(firstUnfinishedClass);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl text-xs sm:text-sm font-black shadow-md transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>পড়া চালিয়ে যান</span>
              </button>
            ) : (
              <button
                onClick={handleEnroll}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-xs sm:text-sm font-black shadow-md transition-all active:scale-95"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{course.isPremium ? 'এখনই এনরোল করুন' : 'ফ্রি এনরোল করুন'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {user && (
        <CourseCheckoutModal
          course={course}
          user={user}
          isOpen={showCheckoutModal}
          onClose={() => setShowCheckoutModal(false)}
          onSuccess={() => {
            setEnrolled(true);
            if (firstUnfinishedClass) {
              onSelectClass(firstUnfinishedClass);
            }
          }}
        />
      )}
    </div>
  );
};
