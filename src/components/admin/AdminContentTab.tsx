import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  FileText,
  Video,
  Plus,
  Edit2,
  Trash2,
  Search,
  Download,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FolderOpen,
  Layers,
  Sparkles,
  ExternalLink,
  Clock,
  Check,
  X,
  PlayCircle,
  Lock,
} from 'lucide-react';
import { NoteItem, ClassItem, Subject, UserProfile } from '../../types';
import { contentService } from '../../services/contentService';
import { hierarchyService } from '../../services/hierarchyService';
import { courseService } from '../../services/courseService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { getApiUrl, safeApiFetch, getActiveAuthToken } from '../../services/apiConfig';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminContentTabProps {
  user: UserProfile | null;
  onNavigateToHierarchy?: () => void;
  initialSubTab?: 'books' | 'pdfs' | 'classes' | 'hierarchy';
  autoOpenModal?: 'note' | 'class';
}

export const AdminContentTab: React.FC<AdminContentTabProps> = ({
  user,
  onNavigateToHierarchy,
  initialSubTab = 'books',
  autoOpenModal,
}) => {
  const isOwner = teamPermissionService.isOwner(user);
  const [activeSubTab, setActiveSubTab] = useState<'books' | 'pdfs' | 'classes' | 'hierarchy'>(initialSubTab);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [videoClasses, setVideoClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  // Book / Note Modal State
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(autoOpenModal === 'note');
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [readingNote, setReadingNote] = useState<NoteItem | null>(null);

  const [noteForm, setNoteForm] = useState({
    titleBn: '',
    subjectId: '',
    subjectNameBn: '',
    topicNameBn: '',
    authorBn: 'হাসিবুল হাসান ও একাডেমিক প্যানেল',
    fileSize: '4.2 MB',
    pagesCount: 18,
    readTimeMinutes: 20,
    isPremium: false,
    summaryBn: '',
    contentMarkdownBn: '',
    pdfDownloadUrl: '',
  });

  // Video Class Modal State
  const [isClassModalOpen, setIsClassModalOpen] = useState(autoOpenModal === 'class');
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [classForm, setClassForm] = useState({
    courseId: '',
    titleBn: '',
    descriptionBn: '',
    durationMinutes: 45,
    videoProvider: 'youtube' as 'youtube' | 'vimeo' | 'storage' | 'hls' | 'mux' | 'custom',
    videoUrl: '',
    isFreePreview: false,
  });

  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isSavingClass, setIsSavingClass] = useState(false);

  const loadAllContent = () => {
    setNotes(contentService.getAllNotes());
    setVideoClasses(contentService.getAllVideoClasses());
    setSubjects(hierarchyService.getSubjects());
  };

  useEffect(() => {
    loadAllContent();
    const unsubContent = contentService.subscribe(loadAllContent);
    const unsubCourse = courseService.subscribe(loadAllContent);
    const unsubHierarchy = hierarchyService.subscribe(loadAllContent);
    return () => {
      unsubContent();
      unsubCourse();
      unsubHierarchy();
    };
  }, []);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
    if (autoOpenModal === 'note') {
      setIsNoteModalOpen(true);
    } else if (autoOpenModal === 'class') {
      setIsClassModalOpen(true);
    }
  }, [initialSubTab, autoOpenModal]);

  const contentStats = contentService.getContentStats();
  const allCourses = courseService.getAllCourses();

  // Reset Note Form
  const openAddNoteModal = () => {
    setEditingNote(null);
    const firstSub = subjects[0];
    setNoteForm({
      titleBn: '',
      subjectId: firstSub?.id || 'sub_math',
      subjectNameBn: firstSub?.nameBn || 'উচ্চতর গণিত',
      topicNameBn: '',
      authorBn: 'হাসিবুল হাসান ও একাডেমিক টিম',
      fileSize: '3.8 MB',
      pagesCount: 15,
      readTimeMinutes: 20,
      isPremium: false,
      summaryBn: '',
      contentMarkdownBn: '',
      pdfDownloadUrl: '',
    });
    setIsNoteModalOpen(true);
  };

  const openEditNoteModal = (note: NoteItem) => {
    setEditingNote(note);
    setNoteForm({
      titleBn: note.titleBn,
      subjectId: note.subjectId,
      subjectNameBn: note.subjectNameBn,
      topicNameBn: note.topicNameBn || '',
      authorBn: note.authorBn,
      fileSize: note.fileSize,
      pagesCount: note.pagesCount,
      readTimeMinutes: note.readTimeMinutes,
      isPremium: Boolean(note.isPremium),
      summaryBn: note.summaryBn,
      contentMarkdownBn: note.contentMarkdownBn,
      pdfDownloadUrl: note.pdfDownloadUrl || '',
    });
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingPdf || isSavingNote) return;
    if (!noteForm.titleBn.trim()) {
      setActionError('শিরোনাম পূরণ করা আবশ্যক।');
      return;
    }
    if (noteForm.pdfDownloadUrl.startsWith('data:')) {
      setActionError('সরাসরি Base64 ডেটা সংরক্ষণ অনুমোদিত নয়। অনুগ্রহ করে পিডিএফ আপলোড সম্পন্ন হওয়া পর্যন্ত অপেক্ষা করুন।');
      return;
    }

    setIsSavingNote(true);
    setActionError('');
    try {
      const selectedSubObj = subjects.find((s) => s.id === noteForm.subjectId);
      const subjectName = selectedSubObj ? selectedSubObj.nameBn : noteForm.subjectNameBn;
      const noteId = editingNote?.id || `book_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      if (editingNote) {
        await contentService.updateNoteAsync(editingNote.id, {
          ...noteForm,
          subjectNameBn: subjectName,
        });
        setActionSuccess(`"${noteForm.titleBn}" সফলভাবে আপডেট ও লাইভ সিঙ্ক করা হয়েছে।`);
      } else {
        await contentService.createNoteAsync(
          {
            id: noteId,
            ...noteForm,
            subjectNameBn: subjectName,
            downloadsCount: 0,
          },
          user?.name || 'Admin',
          user?.id || 'admin'
        );
        setActionSuccess(`নতুন বই/স্টাডি নোট সফলভাবে যুক্ত ও লাইভ সিঙ্ক করা হয়েছে।`);
      }
      setIsNoteModalOpen(false);
      loadAllContent();
    } catch (err: any) {
      setActionError(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: string, title: string) => {
    if (!window.confirm(`আপনি কি "${title}" মুছে ফেলতে চান?`)) return;
    setActionError('');
    setActionSuccess('');
    try {
      await contentService.deleteNoteAsync(id);
      setActionSuccess(`"${title}" মুছে ফেলা হয়েছে।`);
      loadAllContent();
    } catch (err: any) {
      setActionError(err?.message || 'মুছতে সমস্যা হয়েছে।');
    }
  };

  // Video Class Handlers
  const openAddClassModal = () => {
    setEditingClass(null);
    setClassForm({
      courseId: allCourses[0]?.id || 'course_01',
      titleBn: '',
      descriptionBn: '',
      durationMinutes: 45,
      videoProvider: 'youtube',
      videoUrl: '',
      isFreePreview: false,
    });
    setIsClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingClass) return;
    if (!classForm.titleBn.trim() || !classForm.courseId) {
      setActionError('ক্লাসের শিরোনাম ও কোর্স নির্বাচন আবশ্যক।');
      return;
    }

    setIsSavingClass(true);
    setActionError('');
    setActionSuccess('');
    try {
      if (editingClass) {
        await contentService.updateClassAsync(editingClass.id, {
          titleBn: classForm.titleBn,
          descriptionBn: classForm.descriptionBn,
          durationMinutes: Number(classForm.durationMinutes),
          videoProvider: classForm.videoProvider,
          videoUrl: classForm.videoUrl,
          isPremium: !classForm.isFreePreview,
        });
        setActionSuccess('ভিডিও ক্লাস আপডেট ও সার্ভারে সংরক্ষণ হয়েছে।');
      } else {
        await contentService.addClassAsync({
          courseId: classForm.courseId,
          titleBn: classForm.titleBn,
          descriptionBn: classForm.descriptionBn,
          durationMinutes: Number(classForm.durationMinutes),
          videoProvider: classForm.videoProvider,
          videoUrl: classForm.videoUrl,
          isPremium: !classForm.isFreePreview,
        });
        setActionSuccess('নতুন ভিডিও ক্লাস যুক্ত ও সার্ভারে সংরক্ষণ হয়েছে।');
      }
      setIsClassModalOpen(false);
      loadAllContent();
    } catch (err: any) {
      setActionError(err?.message || 'ক্লাস সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setIsSavingClass(false);
    }
  };

  const handleDeleteClass = async (id: string, title: string) => {
    if (!window.confirm(`আপনি কি "${title}" ভিডিও ক্লাসটি মুছে ফেলতে চান?`)) return;
    setActionError('');
    setActionSuccess('');
    try {
      await contentService.deleteClassAsync(id);
      setActionSuccess(`"${title}" ভিডিও ক্লাস মুছে ফেলা হয়েছে।`);
      loadAllContent();
    } catch (err: any) {
      setActionError(err?.message || 'ভিডিও ক্লাস মুছে ফেলা ব্যর্থ হয়েছে।');
    }
  };

  // Filtering
  const filteredNotes = notes.filter((n) => {
    if (selectedSubject !== 'all' && n.subjectId !== selectedSubject) return false;
    if (activeSubTab === 'pdfs') {
      const isPdf = Boolean(n.pdfDownloadUrl || n.titleBn.includes('PDF') || n.titleBn.includes('শিট'));
      if (!isPdf) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = n.titleBn.toLowerCase().includes(q);
      const matchSub = (n.subjectNameBn || '').toLowerCase().includes(q);
      const matchAuthor = (n.authorBn || '').toLowerCase().includes(q);
      if (!matchTitle && !matchSub && !matchAuthor) return false;
    }
    return true;
  });

  const filteredClasses = videoClasses.filter((c) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = c.titleBn.toLowerCase().includes(q);
      const matchDesc = (c.descriptionBn || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              CONTENT & KNOWLEDGE BASE
            </span>
            <span className="text-xs text-slate-500 font-semibold">
              মোট মেটেরিয়াল: {notes.length}টি • ভিডিও ক্লাস: {videoClasses.length}টি
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            কনটেন্ট, বই, PDF ও ভিডিও ক্লাস কন্ট্রোল সেন্টার
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hasib Learn-এর সিলেবাস ভিত্তিক বই, লেকচার শিট, হ্যান্ডনোট ও ভিডিও ক্লাস পরিচালনা করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {activeSubTab === 'classes' ? (
            <button
              onClick={openAddClassModal}
              className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ভিডিও ক্লাস যুক্ত করুন</span>
            </button>
          ) : (
            <button
              onClick={openAddNoteModal}
              className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন বই / PDF যুক্ত করুন</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট বই ও স্টাডি নোট</span>
            <BookOpen className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            {contentStats.totalNotes} টি
          </p>
          <span className="text-[10px] text-slate-400">প্রিমিয়াম: {contentStats.premiumNotes}টি</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>লেকচার শিট ও PDF</span>
            <FileText className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            {contentStats.totalPdfs} টি
          </p>
          <span className="text-[10px] text-emerald-600">ডাউনলোড রেডি</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>ভিডিও ক্লাস সংখ্যা</span>
            <Video className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            {contentStats.totalVideoClasses} টি
          </p>
          <span className="text-[10px] text-slate-400">কোর্স: {allCourses.length}টি</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>মোট শিক্ষার্থী ডাউনলোড</span>
            <Download className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            {contentStats.totalDownloads.toLocaleString('bn-BD')} বার
          </p>
          <span className="text-[10px] text-purple-600">সক্রিয় ব্যবহার</span>
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="p-1 text-emerald-700 hover:text-emerald-900 cursor-pointer">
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
          <button onClick={() => setActionError('')} className="p-1 text-rose-700 hover:text-rose-900 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtabs navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('books')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'books'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>বই ও স্টাডি নোট ({notes.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('pdfs')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'pdfs'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>লেকচার শিট ও PDF ({contentStats.totalPdfs})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('classes')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'classes'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>ভিডিও ক্লাস ({videoClasses.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('hierarchy')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'hierarchy'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>সিলেবাস বিষয় ও টপিক লিঙ্ক</span>
        </button>
      </div>

      {/* Filter toolbar (for Books, PDFs, and Classes) */}
      {activeSubTab !== 'hierarchy' && (
        <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="শিরোনাম বা বিষয় দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {activeSubTab !== 'classes' && (
            <div className="w-full sm:w-60 shrink-0">
              <PremiumSelect
                title="বিষয় নির্বাচন করুন"
                value={selectedSubject}
                onChange={(val) => setSelectedSubject(String(val))}
                options={[
                  { value: 'all', label: 'সকল বিষয় (All Subjects)' },
                  ...subjects.map((sub) => ({
                    value: sub.id,
                    label: sub.nameBn,
                    labelEn: sub.nameEn,
                  })),
                ]}
                size="sm"
                searchable={subjects.length > 5}
              />
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 1 & 2: Books / Study Notes / PDFs */}
      {(activeSubTab === 'books' || activeSubTab === 'pdfs') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredNotes.length === 0 ? (
            <div className="col-span-full p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো বই বা নোট পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500 mt-0.5">নতুন বই বা স্টাডি মেটেরিয়াল যোগ করতে উপরের বাটনে ক্লিক করুন।</p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-md">
                      {note.subjectNameBn}
                    </span>
                    {note.isPremium && (
                      <span className="text-[9px] font-extrabold px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" /> PRO
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                    {note.titleBn}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {note.summaryBn || 'সিলেবাস ভিত্তিক সুবিন্যস্ত অধ্যায় ও বিস্তারিত আলোচনা।'}
                  </p>

                  <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 font-medium pt-1">
                    <span>লেখক: {note.authorBn}</span>
                    <span>• {note.pagesCount} পৃষ্ঠা</span>
                    <span>• {note.fileSize}</span>
                    <span>• {note.downloadsCount} বার পঠিত</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setReadingNote(note)}
                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>প্রিভিউ দেখুন</span>
                  </button>

                  <button
                    onClick={() => openEditNoteModal(note)}
                    className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="এডিট করুন"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteNote(note.id, note.titleBn)}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 3: Video Classes Management */}
      {activeSubTab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredClasses.length === 0 ? (
            <div className="col-span-full p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <Video className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো ভিডিও ক্লাস পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500 mt-0.5">নতুন ভিডিও ক্লাস যুক্ত করতে উপরের বাটনে চাপুন।</p>
            </div>
          ) : (
            filteredClasses.map((cls) => (
              <div
                key={cls.id}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 rounded-md">
                      {cls.subjectNameBn || 'একাডেমিক কোর্স'}
                    </span>
                    {!cls.isPremium ? (
                      <span className="text-[9px] font-extrabold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                        ফ্রি প্রিভিউ
                      </span>
                    ) : (
                      <span className="text-[9px] font-extrabold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full">
                        ক্লাস {cls.order || 1}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                    {cls.titleBn}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {cls.descriptionBn || 'লাইভ ও রেকর্ডেড ক্লাস লেকচার।'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {cls.durationMinutes || 40} মিনিট
                    </span>
                    <span>• প্রোভাইডার: {cls.videoProvider || 'YouTube'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {cls.videoUrl ? (
                    <a
                      href={cls.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>ভিডিও লিংক খুলুন</span>
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">কোনো লিংক নেই</span>
                  )}

                  <button
                    onClick={() => {
                      setEditingClass(cls);
                      setClassForm({
                        courseId: cls.courseId,
                        titleBn: cls.titleBn,
                        descriptionBn: cls.descriptionBn || '',
                        durationMinutes: cls.durationMinutes || 40,
                        videoProvider: (cls.videoProvider as any) || 'youtube',
                        videoUrl: cls.videoUrl || '',
                        isFreePreview: !cls.isPremium,
                      });
                      setIsClassModalOpen(true);
                    }}
                    className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteClass(cls.id, cls.titleBn)}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 4: Hierarchy Link */}
      {activeSubTab === 'hierarchy' && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                সিলেবাস বিষয় ও টপিক কাঠামো
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hasib Learn-এর সকল বিষয় (Subjects), টপিক (Topics) ও সাবটপিক (Subtopics) এর ম্যাপিং।
              </p>
            </div>
            {onNavigateToHierarchy && (
              <button
                onClick={onNavigateToHierarchy}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>সিলেবাস ট্রি এডিটর খুলুন</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {subjects.map((sub) => {
              const subTopics = hierarchyService.getTopics(sub.id);
              return (
                <div
                  key={sub.id}
                  className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{sub.nameBn}</h4>
                    <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-bold">
                      {subTopics.length} টপিক
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 line-clamp-3">
                    {subTopics.map((t) => t.nameBn).join(' • ') || 'টপিক লোড হচ্ছে...'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Note / Book Create & Edit Modal */}
      <AdaptiveModalPortal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-4 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {editingNote ? 'বই / স্টাডি মেটেরিয়াল সম্পাদনা' : 'নতুন বই / PDF যোগ করুন'}
              </h3>
              <button
                onClick={() => setIsNoteModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  শিরোনাম (বাংলা)*
                </label>
                <input
                  type="text"
                  value={noteForm.titleBn}
                  onChange={(e) => setNoteForm({ ...noteForm, titleBn: e.target.value })}
                  placeholder="যেমন: উচ্চতর গণিত ১ম পত্র - ত্রিকোণমিতি হ্যান্ডনোট"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <PremiumSelect
                    label="বিষয় নির্বাচন*"
                    title="বিষয় নির্বাচন করুন"
                    value={noteForm.subjectId}
                    onChange={(val) => setNoteForm({ ...noteForm, subjectId: String(val) })}
                    options={subjects.map((s) => ({
                      value: s.id,
                      label: s.nameBn,
                      labelEn: s.nameEn,
                    }))}
                    size="sm"
                    searchable={subjects.length > 5}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    টপিক / অধ্যায়
                  </label>
                  <input
                    type="text"
                    value={noteForm.topicNameBn}
                    onChange={(e) => setNoteForm({ ...noteForm, topicNameBn: e.target.value })}
                    placeholder="যেমন: অধ্যায় ৭ - সংযুক্ত কোণ"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    লেখক / ফ্যাকাল্টি
                  </label>
                  <input
                    type="text"
                    value={noteForm.authorBn}
                    onChange={(e) => setNoteForm({ ...noteForm, authorBn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    পৃষ্ঠা সংখ্যা
                  </label>
                  <input
                    type="number"
                    value={noteForm.pagesCount}
                    onChange={(e) => setNoteForm({ ...noteForm, pagesCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ফাইল সাইজ
                  </label>
                  <input
                    type="text"
                    value={noteForm.fileSize}
                    onChange={(e) => setNoteForm({ ...noteForm, fileSize: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Mobile PDF File Picker & Direct Upload */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-indigo-900 dark:text-indigo-200 text-xs flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>মোবাইল বা ডিভাইস থেকে PDF ফাইল আপলোড</span>
                  </label>
                  {noteForm.pdfDownloadUrl && (
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>ফাইল সংযুক্ত</span>
                    </span>
                  )}
                </div>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={isUploadingPdf}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                      setActionError('শুধুমাত্র PDF ফরম্যাটের ফাইল আপলোড করা যাবে।');
                      return;
                    }
                    if (file.size > 50 * 1024 * 1024) {
                      setActionError('ফাইলের আকার সর্বোচ্চ ৫০ মেগাবাইটের বেশি হতে পারবে না।');
                      return;
                    }

                    setIsUploadingPdf(true);
                    setActionError('');
                    const sizeMb = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
                    const reader = new FileReader();
                    reader.onload = async () => {
                      try {
                        const base64Data = reader.result as string;
                        const res = await safeApiFetch('/api/admin/universal-formats/upload', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          timeoutMs: 120000,
                          body: JSON.stringify({
                            fileName: file.name,
                            fileData: base64Data,
                            fileType: 'pdf',
                            replaceUrl: noteForm.pdfDownloadUrl?.startsWith('/uploads/') ? noteForm.pdfDownloadUrl : undefined,
                          }),
                        });
                        if (res.ok && res.data?.url) {
                          setNoteForm((prev) => ({
                            ...prev,
                            titleBn: prev.titleBn || file.name.replace(/\.pdf$/i, ''),
                            fileSize: sizeMb,
                            pdfDownloadUrl: res.data.url,
                          }));
                        } else {
                          throw new Error(res.data?.error || 'সার্ভারে PDF আপলোড ব্যর্থ হয়েছে।');
                        }
                      } catch (err: any) {
                        setActionError(err.message || 'পিডিএফ আপলোড ত্রুটি।');
                      } finally {
                        setIsUploadingPdf(false);
                      }
                    };
                    reader.onerror = () => {
                      setIsUploadingPdf(false);
                      setActionError('ফাইল পড়তে সমস্যা হয়েছে।');
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer disabled:opacity-50"
                />
                {isUploadingPdf && (
                  <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                    সার্ভারে নিরাপদভাবে PDF আপলোড হচ্ছে...
                  </p>
                )}
                <div className="pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    অথবা সরাসরি অনলাইন PDF ডাউনলোড লিংক:
                  </span>
                  <input
                    type="text"
                    value={noteForm.pdfDownloadUrl.startsWith('data:') ? '' : noteForm.pdfDownloadUrl}
                    onChange={(e) => setNoteForm({ ...noteForm, pdfDownloadUrl: e.target.value })}
                    placeholder="https://example.com/note.pdf"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  সংক্ষিপ্ত বিবরণ
                </label>
                <textarea
                  rows={2}
                  value={noteForm.summaryBn}
                  onChange={(e) => setNoteForm({ ...noteForm, summaryBn: e.target.value })}
                  placeholder="বই বা শিটের মূল বিষয়বস্তু..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  নোট কনটেন্ট (Markdown / Text)
                </label>
                <textarea
                  rows={4}
                  value={noteForm.contentMarkdownBn}
                  onChange={(e) => setNoteForm({ ...noteForm, contentMarkdownBn: e.target.value })}
                  placeholder="নোট বা অধ্যায়ের লিখিত বিবরণ..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isPremiumCheck"
                  checked={noteForm.isPremium}
                  onChange={(e) => setNoteForm({ ...noteForm, isPremium: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded-sm"
                />
                <label htmlFor="isPremiumCheck" className="font-semibold text-slate-700 dark:text-slate-300">
                  এটি একটি প্রিমিয়াম কনটেন্ট (শুধুমাত্র প্রো সাবস্ক্রাইবাররা ডাউনলোড করতে পারবেন)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isUploadingPdf || isSavingNote}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isUploadingPdf ? 'আপলোড হচ্ছে...' : isSavingNote ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Video Class Modal */}
      <AdaptiveModalPortal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-4 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {editingClass ? 'ভিডিও ক্লাস সম্পাদনা' : 'নতুন ভিডিও ক্লাস যুক্ত করুন'}
              </h3>
              <button
                onClick={() => setIsClassModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="space-y-3.5 text-xs">
              <div>
                <PremiumSelect
                  label="কোর্স নির্বাচন*"
                  title="কোর্স নির্বাচন করুন"
                  value={classForm.courseId}
                  onChange={(val) => setClassForm({ ...classForm, courseId: String(val) })}
                  options={allCourses.map((c) => ({
                    value: c.id,
                    label: c.titleBn,
                  }))}
                  size="sm"
                  searchable={allCourses.length > 5}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ক্লাসের শিরোনাম (বাংলা)*
                </label>
                <input
                  type="text"
                  value={classForm.titleBn}
                  onChange={(e) => setClassForm({ ...classForm, titleBn: e.target.value })}
                  placeholder="যেমন: উচ্চতর গণিত লাইভ ক্লাস ০১: ম্যাট্রিক্স ও নির্ণায়ক"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <PremiumSelect
                    label="ভিডিও প্রোভাইডার"
                    title="ভিডিও প্রোভাইডার নির্বাচন করুন"
                    value={classForm.videoProvider}
                    onChange={(val) => setClassForm({ ...classForm, videoProvider: val as any })}
                    options={[
                      { value: 'youtube', label: 'YouTube Embed' },
                      { value: 'vimeo', label: 'Vimeo Player' },
                      { value: 'bunny', label: 'Bunny CDN' },
                      { value: 'custom', label: 'কাস্টম MP4 / HLS' },
                    ]}
                    size="sm"
                    searchable={false}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    দৈর্ঘ্য (মিনিট)
                  </label>
                  <input
                    type="number"
                    value={classForm.durationMinutes}
                    onChange={(e) => setClassForm({ ...classForm, durationMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Mobile Video File Picker & Direct Upload */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 shadow-xs">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-purple-900 dark:text-purple-200 text-xs flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>মোবাইল বা ডিভাইস থেকে ভিডিও ফাইল আপলোড</span>
                  </label>
                  {classForm.videoUrl && (
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>ভিডিও সংযুক্ত</span>
                    </span>
                  )}
                </div>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setClassForm((prev) => ({
                          ...prev,
                          titleBn: prev.titleBn || file.name.replace(/\.[^/.]+$/, ''),
                          videoProvider: 'custom',
                          videoUrl: reader.result as string,
                        }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-600 file:text-white hover:file:bg-purple-500 cursor-pointer"
                />
                <div className="pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    অথবা সরাসরি YouTube/Vimeo/CDN ভিডিও লিংক:
                  </span>
                  <input
                    type="url"
                    value={classForm.videoUrl.startsWith('data:') ? '' : classForm.videoUrl}
                    onChange={(e) => setClassForm({ ...classForm, videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=... বা https://vimeo.com/..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="freePreviewCheck"
                  checked={classForm.isFreePreview}
                  onChange={(e) => setClassForm({ ...classForm, isFreePreview: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded-sm"
                />
                <label htmlFor="freePreviewCheck" className="font-semibold text-slate-700 dark:text-slate-300">
                  ফ্রি প্রিভিউ ক্লাস (লগইন করা যেকোনো শিক্ষার্থী দেখতে পারবেন)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSavingClass}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSavingClass ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Note Reader Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(readingNote)}
        onClose={() => setReadingNote(null)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-slate-900/60 backdrop-blur-xs"
      >
        {readingNote && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-4 sm:p-6 shadow-xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md">
                  {readingNote.subjectNameBn}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {readingNote.titleBn}
                </h3>
                <p className="text-xs text-slate-400">লেখক: {readingNote.authorBn} • {readingNote.pagesCount} পৃষ্ঠা</p>
              </div>
              <button
                onClick={() => setReadingNote(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans">
              {readingNote.contentMarkdownBn || readingNote.summaryBn || 'এই নোটের মূল টেক্সট কনটেন্ট লোড হচ্ছে...'}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              {readingNote.pdfDownloadUrl && (
                readingNote.pdfDownloadUrl.startsWith('/uploads/') ? (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const token = await getActiveAuthToken();
                        const res = await fetch(getApiUrl(readingNote.pdfDownloadUrl!), {
                          headers: token ? { Authorization: `Bearer ${token}` } : {},
                        });
                        if (!res.ok) throw new Error('ডাউনলোড ব্যর্থ হয়েছে');
                        const blob = await res.blob();
                        const blobUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = blobUrl;
                        a.download = `${readingNote.titleBn || 'note'}.pdf`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
                      } catch {
                        setActionError('পিডিএফ ডাউনলোড করতে সমস্যা হয়েছে।');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF ডাউনলোড লিংক</span>
                  </button>
                ) : (
                  <a
                    href={readingNote.pdfDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF ডাউনলোড লিংক</span>
                  </a>
                )
              )}
              <button
                onClick={() => setReadingNote(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer ml-auto"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>
    </div>
  );
};
