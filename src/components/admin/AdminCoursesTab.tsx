import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Eye,
  Star,
  Users,
  Video,
  DollarSign,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Course, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { subjectsData, teachersData } from '../../data/mockData';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface AdminCoursesTabProps {
  currentUser: UserProfile | null;
  onSelectCourse?: (course: Course) => void;
}

export const AdminCoursesTab: React.FC<AdminCoursesTabProps> = ({
  currentUser,
  onSelectCourse,
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Form State
  const [titleBn, setTitleBn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [teacherNameBn, setTeacherNameBn] = useState(teachersData[0]?.name || currentUser?.name || 'শিক্ষক');
  const [subjectId, setSubjectId] = useState(subjectsData[0]?.id || 'sub_01');
  const [priceAmount, setPriceAmount] = useState<number>(499);
  const [isPremium, setIsPremium] = useState<boolean>(true);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [scheduleBn, setScheduleBn] = useState('প্রতি শনি ও সোমবার রাত ৮:০০');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const loadCourses = () => {
    setCourses(courseService.getAllCourses('admin'));
  };

  useEffect(() => {
    loadCourses();
    const unsub = courseService.subscribe(loadCourses);
    return () => unsub();
  }, []);

  const openCreateModal = () => {
    setFormError(null);
    setEditingCourse(null);
    setTitleBn('');
    setDescriptionBn('');
    setTeacherNameBn(teachersData[0]?.name || currentUser?.name || 'শিক্ষক');
    setSubjectId(subjectsData[0]?.id || 'sub_01');
    setPriceAmount(499);
    setIsPremium(true);
    setThumbnailUrl('https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80');
    setScheduleBn('প্রতি শনি ও সোমবার রাত ৮:০০');
    setStatus('published');
    setShowModal(true);
  };

  const openEditModal = (course: Course) => {
    setFormError(null);
    setEditingCourse(course);
    setTitleBn(course.titleBn);
    setDescriptionBn(course.descriptionBn);
    setTeacherNameBn(course.teacherNameBn);
    setSubjectId(course.subjectId || subjectsData[0]?.id || 'sub_01');
    setPriceAmount(course.priceAmount || 499);
    setIsPremium(course.isPremium);
    setThumbnailUrl(course.thumbnailUrl);
    setScheduleBn(course.scheduleBn || 'প্রতি শনি ও সোমবার রাত ৮:০০');
    setStatus(course.status || 'published');
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleBn.trim()) {
      setFormError('কোর্সের শিরোনাম প্রদান করুন');
      return;
    }
    setFormError(null);
    setSaving(true);

    const selectedSubject = subjectsData.find((s) => s.id === subjectId);
    const teacher = teachersData.find((t) => t.name === teacherNameBn) || teachersData[0];

    try {
      if (editingCourse) {
        await courseService.updateCourseAsync(editingCourse.id, {
          titleBn: titleBn.trim(),
          descriptionBn: descriptionBn.trim(),
          teacherNameBn,
          subjectId,
          subjectNameBn: selectedSubject?.nameBn,
          priceAmount: Number(priceAmount) || 0,
          priceBn: priceAmount === 0 ? 'ফ্রি' : `৳ ${priceAmount}`,
          isPremium,
          thumbnailUrl: thumbnailUrl.trim() || editingCourse.thumbnailUrl,
          scheduleBn,
          status,
        });
        setActionMsg({ text: 'কোর্স সফলভাবে আপডেট ও সার্ভারে সংরক্ষণ হয়েছে।' });
      } else {
        await courseService.createCourseAsync(
          {
            titleBn: titleBn.trim(),
            descriptionBn: descriptionBn.trim(),
            subjectId,
            subjectNameBn: selectedSubject?.nameBn,
            priceAmount: Number(priceAmount) || 0,
            priceBn: priceAmount === 0 ? 'ফ্রি' : `৳ ${priceAmount}`,
            isPremium,
            thumbnailUrl: thumbnailUrl.trim() || 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80',
            scheduleBn,
            status,
          },
          teacher
        );
        setActionMsg({ text: 'নতুন কোর্স সফলভাবে তৈরি ও সার্ভারে সংরক্ষণ হয়েছে।' });
      }

      setShowModal(false);
      loadCourses();
    } catch (err: any) {
      setFormError(err?.message || 'সার্ভারে কোর্স সংরক্ষণ ব্যর্থ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!window.confirm(`আপনি কি "${course.titleBn}" কোর্সটি স্থায়ীভাবে মুছে ফেলতে চান?`)) return;
    try {
      await courseService.deleteCourseAsync(course.id);
      setActionMsg({ text: `"${course.titleBn}" কোর্সটি মুছে ফেলা হয়েছে।` });
      loadCourses();
    } catch (err: any) {
      setActionMsg({ text: err?.message || 'কোর্স মুছতে ব্যর্থ হয়েছে।', isError: true });
    }
  };

  const filteredCourses = courses.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      c.titleBn.toLowerCase().includes(q) ||
      c.teacherNameBn.toLowerCase().includes(q) ||
      (c.subjectNameBn && c.subjectNameBn.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
                <BookOpen className="w-5 h-5 text-blue-200" />
              </span>
              <h2 className="text-xl font-black font-bangla">কোর্স ও কারিকুলাম (LMS) ব্যবস্থাপনা</h2>
            </div>
            <p className="text-xs text-blue-100/90 font-medium max-w-xl">
              অনলাইন কোর্স তৈরি, মূল্য ও ছাড় নির্ধারণ, ভিডিও ক্লাস এবং সিলেবাস কারিকুলাম কোড পরিবর্তন ছাড়াই পরিচালনা করুন।
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-900 hover:bg-blue-50 rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন কোর্স তৈরি করুন</span>
          </button>
        </div>

        {/* Counter Stats */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-blue-200 font-bold">মোট সক্রিয় কোর্স</span>
            <div className="text-xl font-black">{courses.length}</div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-emerald-300 font-bold">প্রকাশিত (Published)</span>
            <div className="text-xl font-black">
              {courses.filter((c) => c.status === 'published' || !c.status).length}
            </div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-amber-300 font-bold">ড্রাফট / আর্কাইভ</span>
            <div className="text-xl font-black">
              {courses.filter((c) => c.status === 'draft' || c.status === 'archived').length}
            </div>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between ${
            actionMsg.isError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMsg.isError ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{actionMsg.text}</span>
          </div>
          <button type="button" onClick={() => setActionMsg(null)} className="px-2 text-xs cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="কোর্সের নাম, শিক্ষক বা বিষয় দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 font-bangla"
          />
        </div>

        <div className="sm:w-52 shrink-0">
          <AutoPositionSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: 'all', label: 'সকল স্ট্যাটাস' },
              { value: 'published', label: 'প্রকাশিত (Published)' },
              { value: 'draft', label: 'ড্রাফট (Draft)' },
              { value: 'archived', label: 'আর্কাইভড (Archived)' },
            ]}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500"
            ariaLabel="কোর্স স্ট্যাটাস ফিল্টার"
          />
        </div>
      </div>

      {/* Course List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCourses.map((course) => (
          <div
            key={course.id}
            className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={course.thumbnailUrl}
                    alt={course.titleBn}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-xs"
                  />
                  <div>
                    <h3 className="font-black text-slate-900 text-sm line-clamp-1">
                      {course.titleBn}
                    </h3>
                    <p className="text-xs text-slate-500">{course.teacherNameBn}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                        {course.subjectNameBn || 'সাধারণ'}
                      </span>
                      <span className="text-[11px] font-mono font-black text-slate-800">
                        {course.priceBn || 'ফ্রি'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <span
                    className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                      course.status === 'published' || !course.status
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {course.status === 'published' || !course.status ? 'প্রকাশিত' : 'ড্রাফট'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {course.descriptionBn}
              </p>

              {/* Meta stats */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <div className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>{(course as any).studentsCount ?? (course as any).studentCount ?? '০ শিক্ষার্থী'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-slate-400" />
                  <span>{(course as any).classesCountBn || `${course.classes?.length || 0} টি ক্লাস`}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>{course.rating || '০.০'}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              {onSelectCourse && (
                <button
                  onClick={() => onSelectCourse(course)}
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>কোর্স প্রিভিউ</span>
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => openEditModal(course)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>সম্পাদনা</span>
                </button>
                <button
                  onClick={() => handleDeleteCourse(course)}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  title="কোর্স মুছুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      <AdaptiveModalPortal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-950/60 backdrop-blur-xs"
      >
        <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-full overflow-y-auto overscroll-contain animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 font-bangla flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>{editingCourse ? 'কোর্স সম্পাদনা' : 'নতুন কোর্স তৈরি'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                  {formError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">কোর্সের পূর্ণ নাম *</label>
                <input
                  type="text"
                  required
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="যেমন: বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ প্রস্তুতি কোর্স"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">কোর্স বিবরণী</label>
                <textarea
                  rows={3}
                  value={descriptionBn}
                  onChange={(e) => setDescriptionBn(e.target.value)}
                  placeholder="কোর্সের বিস্তারিত সূচি ও বৈশিষ্ট্য..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bangla"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">বিষয় নির্বাচন</label>
                  <AutoPositionSelect
                    value={subjectId}
                    onChange={(val) => setSubjectId(val)}
                    searchable
                    options={subjectsData.map((s) => ({ value: s.id, label: s.nameBn }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500 font-bangla"
                    ariaLabel="বিষয় নির্বাচন"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">কোর্স শিক্ষক</label>
                  <AutoPositionSelect
                    value={teacherNameBn}
                    onChange={(val) => setTeacherNameBn(val)}
                    options={teachersData.map((t) => ({
                      value: t.name,
                      label: `${t.name} (${t.titleBn})`,
                    }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500 font-bangla"
                    ariaLabel="কোর্স শিক্ষক"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">কোর্স ফি (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">স্ট্যাটাস</label>
                  <AutoPositionSelect
                    value={status}
                    onChange={(val) => setStatus(val as any)}
                    options={[
                      { value: 'published', label: 'প্রকাশিত (Published)' },
                      { value: 'draft', label: 'ড্রাফট (Draft)' },
                      { value: 'archived', label: 'আর্কাইভড (Archived)' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500 font-bangla"
                    ariaLabel="স্ট্যাটাস"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">থাম্বনেইল ইমেজ URL</label>
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : editingCourse ? 'পরিবর্তন সংরক্ষণ করুন' : 'কোর্স তৈরি করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>
    </div>
  );
};
