import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle,
  Clock,
  Filter,
  GraduationCap,
  Heart,
  Layers,
  Lock,
  Play,
  Radio,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  Video,
  Zap,
  Edit2,
  Plus,
} from 'lucide-react';
import { Course, ClassItem, LiveClassItem, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { hierarchyService } from '../../services/hierarchyService';
import { useAdminEdit } from '../../context/AdminEditContext';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface CoursesClassesScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectCourse: (course: Course) => void;
  onSelectClass: (classItem: ClassItem) => void;
  onSelectLiveClass: (liveClass: LiveClassItem) => void;
  onSelectTeacher?: (teacherId: string) => void;
}

export const CoursesClassesScreen: React.FC<CoursesClassesScreenProps> = ({
  user,
  onNavigate,
  onSelectCourse,
  onSelectClass,
  onSelectLiveClass,
  onSelectTeacher,
}) => {
  const { isAdmin, openEditor, openAddModal } = useAdminEdit();
  const { isEditModeActive } = useEditablePage({
    pageKey: 'courses',
    pageTitleBn: 'অনলাইন কোর্স ও ভিডিও ক্লাস',
    pageType: 'courses',
  });

  // Hub view tabs: 'courses' | 'recorded' | 'live' | 'my_courses'
  const [activeTab, setActiveTab] = useState<'courses' | 'recorded' | 'live' | 'my_courses'>('courses');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedSubtopic, setSelectedSubtopic] = useState<string>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<string>('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const unsubCourses = courseService.subscribe(() => setSyncTick((t) => t + 1));
    const unsubHierarchy = hierarchyService.subscribe(() => setSyncTick((t) => t + 1));
    return () => {
      unsubCourses();
      unsubHierarchy();
    };
  }, []);

  // Data sources
  const subjects = hierarchyService.getSubjects();
  const topics = selectedSubject !== 'all' ? hierarchyService.getTopics(selectedSubject) : [];
  const subtopics = selectedTopic !== 'all' ? hierarchyService.getSubtopics(selectedTopic) : [];
  const teachers = courseService.getTeachers();

  // Filtered Courses
  const filteredCourses = useMemo(() => {
    return courseService.getCourses({
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
      topicId: selectedTopic !== 'all' ? selectedTopic : undefined,
      subtopicId: selectedSubtopic !== 'all' ? selectedSubtopic : undefined,
      teacherId: selectedTeacher !== 'all' ? selectedTeacher : undefined,
      isPremium: pricingFilter === 'all' ? 'all' : pricingFilter === 'premium',
      search: searchQuery,
    });
  }, [selectedCategory, selectedSubject, selectedTopic, selectedSubtopic, selectedTeacher, pricingFilter, searchQuery, syncTick]);

  // Recorded Classes
  const recordedClasses = useMemo(() => {
    const allCourses = courseService.getCourses();
    let clsList = allCourses.flatMap((c) => courseService.getClassesByCourse(c.id));

    if (selectedSubject !== 'all') {
      clsList = clsList.filter((c) => c.subjectId === selectedSubject);
    }
    if (selectedTeacher !== 'all') {
      clsList = clsList.filter((c) => c.teacherId === selectedTeacher);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      clsList = clsList.filter((c) => c.titleBn.toLowerCase().includes(q) || c.teacherNameBn.toLowerCase().includes(q));
    }
    return clsList;
  }, [selectedSubject, selectedTeacher, searchQuery, syncTick]);

  // Live Classes
  const liveClasses = useMemo(() => {
    return courseService.getLiveClasses();
  }, [syncTick]);

  // Enrolled Courses
  const myEnrolledCourses = useMemo(() => {
    return courseService.getEnrolledCourses(user?.id || 'usr_hasib_01');
  }, [user, syncTick]);

  // Continue Learning Class
  const continueLearning = useMemo(() => {
    return courseService.getContinueLearning(user?.id || 'usr_hasib_01');
  }, [user, syncTick]);

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Top Banner Header */}
      <EditableElement
        elementKey="courses_header"
        titleBn="কোর্স ও ক্লাস হাব হেডার"
        type="header"
        initialData={{ titleBn: 'অনলাইন ক্লাস ও কোর্স হাব', subtitleBn: 'একাডেমিক ও ক্যারিয়ার কোর্স' }}
        disableDirectClick
      >
        <div className="bg-gradient-to-b from-blue-700 via-blue-800 to-slate-900 text-white px-4 pt-5 pb-6 rounded-b-3xl shadow-md">
          <div className="max-w-5xl mx-auto space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2.5 bg-white/10 rounded-2xl border border-white/20 shrink-0">
                  <Video className="w-5 h-5 text-blue-200" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-blue-500/30 text-blue-200 px-2 py-0.5 rounded-full">
                    একাডেমিক ও ক্যারিয়ার কোর্স
                  </span>
                  <h1 className="text-lg sm:text-xl font-black text-white">অনলাইন ক্লাস ও কোর্স হাব</h1>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openAddModal({ defaultType: 'card' })}
                    className="h-8 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs cursor-pointer"
                    title="নতুন কোর্স যোগ করুন"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">কোর্স</span>
                  </button>
                )}
                <AdminQuickEditToggle tone="dark" compact />
                <FormatAdminManageButton
                  formatKeyOrId="courses"
                  formatTitle="কোর্স ও ক্লাস"
                  variant="inline"
                  onManageClick={() => onNavigate('admin_panel')}
                />
                {/* Bookmarks Shortcut */}
                <button
                  onClick={() => onNavigate('bookmarks')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300" />
                  <span>বুকমার্ক</span>
                </button>
              </div>
            </div>

          {/* Search & Filter Bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="কোর্স, শিক্ষক, বিষয় বা ক্লাস অনুসন্ধান করুন..."
                className="w-full pl-10 pr-4 py-2.5 bg-white text-slate-900 rounded-2xl text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                showFilters
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>ফিল্টার</span>
            </button>
          </div>

          {/* Expandable Hierarchy Filters */}
          {showFilters && (
            <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-white/15 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Subject Filter */}
                <div>
                  <PremiumSelect
                    label="বিষয় নির্বাচন করুন"
                    title="বিষয় নির্বাচন করুন"
                    value={selectedSubject}
                    onChange={(val) => {
                      setSelectedSubject(String(val));
                      setSelectedTopic('all');
                      setSelectedSubtopic('all');
                    }}
                    options={[
                      { value: 'all', label: 'সকল বিষয়' },
                      ...subjects.map((s) => ({
                        value: s.id,
                        label: s.nameBn,
                        labelEn: s.nameEn,
                        badge: s.category,
                      })),
                    ]}
                    size="sm"
                    searchable={true}
                  />
                </div>

                {/* Topic Filter */}
                <div>
                  <PremiumSelect
                    label="টপিক (Topic)"
                    title="টপিক নির্বাচন করুন"
                    value={selectedTopic}
                    onChange={(val) => {
                      setSelectedTopic(String(val));
                      setSelectedSubtopic('all');
                    }}
                    disabled={selectedSubject === 'all'}
                    options={[
                      { value: 'all', label: 'সকল টপিক' },
                      ...topics.map((t) => ({
                        value: t.id,
                        label: t.nameBn,
                        labelEn: t.nameEn,
                        sublabel: t.division || t.branchBn,
                      })),
                    ]}
                    size="sm"
                    searchable={true}
                  />
                </div>

                {/* Subtopic Filter */}
                <div>
                  <PremiumSelect
                    label="সাবটপিক (Subtopic)"
                    title="সাবটপিক নির্বাচন করুন"
                    value={selectedSubtopic}
                    onChange={(val) => setSelectedSubtopic(String(val))}
                    disabled={selectedTopic === 'all'}
                    options={[
                      { value: 'all', label: 'সকল সাবটপিক' },
                      ...subtopics.map((st) => ({
                        value: st.id,
                        label: st.nameBn,
                        labelEn: st.nameEn,
                      })),
                    ]}
                    size="sm"
                    searchable={subtopics.length > 5}
                  />
                </div>
              </div>

              {/* Price & Teacher Filter Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-800">
                <div>
                  <PremiumSelect
                    label="ফি ধরন"
                    title="কোর্সের ফি ধরন নির্বাচন করুন"
                    value={pricingFilter}
                    onChange={(val) => setPricingFilter(val as any)}
                    options={[
                      { value: 'all', label: 'সকল (ফ্রি ও প্রিমিয়াম)' },
                      { value: 'free', label: 'সম্পূর্ণ ফ্রি' },
                      { value: 'premium', label: 'প্রিমিয়াম' },
                    ]}
                    size="sm"
                    searchable={false}
                  />
                </div>

                <div>
                  <PremiumSelect
                    label="শিক্ষক"
                    title="শিক্ষক নির্বাচন করুন"
                    value={selectedTeacher}
                    onChange={(val) => setSelectedTeacher(String(val))}
                    options={[
                      { value: 'all', label: 'সকল শিক্ষক' },
                      ...teachers.map((t) => ({
                        value: t.id,
                        label: t.name,
                      })),
                    ]}
                    size="sm"
                    searchable={teachers.length > 5}
                  />
                </div>

                <div className="col-span-2 flex items-end justify-end">
                  <button
                    onClick={() => {
                      setSelectedSubject('all');
                      setSelectedTopic('all');
                      setSelectedSubtopic('all');
                      setSelectedTeacher('all');
                      setPricingFilter('all');
                      setSelectedCategory('all');
                    }}
                    className="px-3 py-1.5 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 rounded-xl text-xs font-bold transition-colors"
                  >
                    রিসেট ফিল্টার
                  </button>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </EditableElement>

      {/* Main Container */}
      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {/* Hub Navigation Tabs */}
        <EditableElement
          elementKey="courses_tabs"
          titleBn="কোর্স ও ক্লাস নেভিগেশন ট্যাব"
          type="structure"
        >
          <div className="flex border-b border-slate-200 gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('courses')}
              className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'courses'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>কোর্সসমূহ ({filteredCourses.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('recorded')}
              className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'recorded'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>রেকর্ডেড ক্লাস ({recordedClasses.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('live')}
              className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'live'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Radio className="w-4 h-4 text-rose-600" />
              <span>লাইভ ক্লাস ({liveClasses.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('my_courses')}
              className={`pb-3 px-3 text-xs font-black transition-all relative whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'my_courses'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>আমার কোর্স ({myEnrolledCourses.length})</span>
            </button>
          </div>
        </EditableElement>

        {/* Continue Learning Callout Widget (if present) */}
        {continueLearning && activeTab === 'courses' && (
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-4 sm:p-5 border border-blue-400/20 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 w-full sm:w-auto">
              <div className="w-12 h-12 bg-blue-500/20 text-cyan-300 rounded-2xl flex items-center justify-center shrink-0 border border-blue-400/30">
                <Play className="w-6 h-6 fill-current ml-0.5" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300 bg-cyan-500/20 px-2 py-0.5 rounded-full">
                  পড়াশোনা চালিয়ে যান ({continueLearning.progressPercentage}% সম্পন্ন)
                </span>
                <h3 className="text-sm sm:text-base font-bold truncate">
                  {continueLearning.classItem.titleBn}
                </h3>
                <p className="text-xs text-blue-200 truncate">
                  {continueLearning.course?.titleBn || 'উচ্চতর গণিত'}
                </p>
              </div>
            </div>

            <button
              onClick={() => onSelectClass(continueLearning.classItem)}
              className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-slate-950 rounded-2xl text-xs font-black shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-95"
            >
              <span>ক্লাসে যান</span>
              <Play className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        )}

        {/* Tab 1: Courses Grid */}
        {activeTab === 'courses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
              <span>উপলব্ধ সকল কোর্সসমূহ</span>
              <span>{filteredCourses.length}টি কোর্স</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCourses.map((course) => (
                <div
                  key={course.id}
                  onClick={() => onSelectCourse(course)}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer overflow-hidden flex flex-col group"
                >
                  {/* Thumbnail Banner */}
                  <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                    <img
                      src={course.thumbnailUrl}
                      alt={course.titleBn}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="px-2.5 py-0.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-black rounded-full">
                        {course.category}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-black rounded-full ${
                          course.isPremium
                            ? 'bg-amber-500 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {course.isPremium ? 'প্রিমিয়াম' : 'ফ্রি'}
                      </span>
                    </div>

                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{course.totalClasses}টি ক্লাস</span>
                    </div>
                    {isAdmin && (
                      <div
                        className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: course.id,
                              pageKey: 'courses',
                              elementKey: course.id,
                              type: 'card',
                              titleBn: course.titleBn,
                              descriptionBn: course.descriptionBn,
                            })
                          }
                          className="p-1.5 rounded-xl bg-white/95 hover:bg-white text-blue-700 shadow-xs cursor-pointer"
                          title="কোর্স এডিট করুন"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <FormatAdminManageButton formatKeyOrId={course.id} formatTitle={course.titleBn} variant="icon" />
                      </div>
                    )}
                  </div>

                  {/* Course Details */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                        {course.titleBn}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {course.descriptionBn}
                      </p>
                    </div>

                    {/* Teacher & Rating Meta */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {course.teacherAvatarUrl ? (
                          <img
                            src={course.teacherAvatarUrl}
                            alt={course.teacherNameBn}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover border"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                            {(course.teacherNameBn || 'শ').trim().charAt(0)}
                          </div>
                        )}
                        <span className="text-xs font-bold text-slate-700 truncate max-w-[120px]">
                          {course.teacherNameBn}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{course.rating}</span>
                      </div>
                    </div>

                    {/* Price & Action button */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-xs font-black text-slate-900">
                        {course.priceBn || (course.isPremium ? '৳ ৪৯৯' : 'ফ্রি')}
                      </div>
                      <span className="text-xs font-bold text-blue-600 group-hover:underline">
                        বিস্তারিত দেখুন →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Recorded Classes */}
        {activeTab === 'recorded' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
              <span>সকল রেকর্ডেড লেকচার</span>
              <span>{recordedClasses.length}টি ক্লাস</span>
            </div>

            <div className="space-y-2.5">
              {recordedClasses.map((cls) => (
                <div
                  key={cls.id}
                  onClick={() => onSelectClass(cls)}
                  className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 hover:border-blue-400 shadow-xs hover:shadow-sm transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                          {cls.subjectNameBn || 'উচ্চতর গণিত'}
                        </span>
                        {cls.isCompleted && (
                          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                            <CheckCircle className="w-3 h-3" />
                            সম্পন্ন
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                        {cls.titleBn}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate">
                        শিক্ষক: {cls.teacherNameBn} • {cls.durationMinutes} মিনিট
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isAdmin && (
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: cls.id,
                              pageKey: 'courses',
                              elementKey: cls.id,
                              type: 'card',
                              titleBn: cls.titleBn,
                            })
                          }
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-blue-700 cursor-pointer"
                          title="ক্লাস এডিট করুন"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <FormatAdminManageButton formatKeyOrId={cls.id} formatTitle={cls.titleBn} variant="icon" />
                      </div>
                    )}
                    <button className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer">
                      প্লে করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Live Classes */}
        {activeTab === 'live' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
              <span>লাইভ ও আসন্ন ক্লাস শিডিউল</span>
              <span>{liveClasses.length}টি লাইভ সেশন</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {liveClasses.map((live) => (
                <div
                  key={live.id}
                  onClick={() => onSelectLiveClass(live)}
                  className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer space-y-4"
                >
                  <div className="flex items-center justify-between">
                    {live.status === 'live' ? (
                      <span className="px-3 py-1 bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black rounded-full flex items-center gap-1.5 animate-pulse">
                        <span className="w-2 h-2 bg-rose-600 rounded-full" />
                        LIVE NOW
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full">
                        {live.dateBn} • {live.startTimeBn}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-400 font-bold">
                        {live.durationMinutes} মিনিট
                      </span>
                      {isAdmin && (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() =>
                              openEditor({
                                id: live.id,
                                pageKey: 'courses',
                                elementKey: live.id,
                                type: 'card',
                                titleBn: live.titleBn,
                                descriptionBn: live.descriptionBn,
                              })
                            }
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-blue-700 cursor-pointer"
                            title="লাইভ ক্লাস এডিট করুন"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <FormatAdminManageButton formatKeyOrId={live.id} formatTitle={live.titleBn} variant="icon" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                      {live.titleBn}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {live.descriptionBn}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {live.teacherAvatarUrl ? (
                        <img
                          src={live.teacherAvatarUrl}
                          alt={live.teacherNameBn}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {(live.teacherNameBn || 'শ').trim().charAt(0)}
                        </div>
                      )}
                      <span className="text-xs font-bold text-slate-700">{live.teacherNameBn}</span>
                    </div>

                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs">
                      {live.status === 'live' ? 'যুক্ত হোন 🔴' : 'রিমাইন্ডার সেট করুন'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: My Enrolled Courses */}
        {activeTab === 'my_courses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold px-1">
              <span>আপনার চলমান কোর্সসমূহ</span>
              <span>{myEnrolledCourses.length}টি এনরোল্ড কোর্স</span>
            </div>

            {myEnrolledCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myEnrolledCourses.map((item) => (
                  <div
                    key={item.courseId}
                    className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.courseTitleBn}
                        className="w-16 h-16 rounded-2xl object-cover border"
                      />
                      <div className="space-y-1 flex-1 min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {item.courseTitleBn}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {item.completedClasses}/{item.totalClasses} ক্লাস সম্পন্ন
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-slate-600">
                        <span>অগ্রগতি</span>
                        <span className="text-blue-600">{item.progressPercentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${item.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          const crs = courseService.getCourseById(item.courseId);
                          if (crs) onSelectCourse(crs);
                        }}
                        className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold"
                      >
                        কোর্স পেজ
                      </button>
                      <button
                        onClick={() => {
                          if (item.lastClassId) {
                            const cls = courseService.getClassById(item.lastClassId);
                            if (cls) onSelectClass(cls);
                          }
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs"
                      >
                        ক্লাসে যান →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-800">আপনি এখনও কোনো কোর্সে এনরোল করেননি</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  কোর্স তালিকা থেকে আপনার পছন্দের কোর্সে এনরোল করে পড়াশোনা শুরু করুন।
                </p>
                <button
                  onClick={() => setActiveTab('courses')}
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold"
                >
                  কোর্স ব্রাউজ করুন
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
