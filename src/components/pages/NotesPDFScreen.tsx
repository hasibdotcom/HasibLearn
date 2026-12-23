import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Download,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Eye,
  Clock,
  Plus,
  Edit2,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
  LayoutGrid,
  List,
  ArrowUpDown,
  Compass,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { NoteItem, ScreenType, UserProfile } from '../../types';
import { subjectsData } from '../../data/mockData';
import { noteService } from '../../services/dataServices';
import { settingsService } from '../../services/settingsService';
import { SearchBar } from '../common/SearchBar';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { universalFormatService } from '../../services/universalFormatService';
import { AdminPdfEditorModal } from '../admin/pdf/AdminPdfEditorModal';
import { liveUpdateService } from '../../services/liveUpdateService';
import { safeApiFetch, getApiUrl, getActiveAuthToken } from '../../services/apiConfig';
import { studyTrackerService } from '../../services/studyTrackerService';
import { toBengaliDigits } from '../../utils/bengali';

interface NotesPDFScreenProps {
  initialSubjectId?: string;
  onNavigate: (screen: ScreenType) => void;
  currentUser?: UserProfile;
  onBack?: () => void;
}

type AccessFilter = 'all' | 'free' | 'premium' | 'bookmarked';
type NoteSortMode = 'recent' | 'pages_desc' | 'time_asc' | 'title_asc';

export const NotesPDFScreen: React.FC<NotesPDFScreenProps> = ({
  initialSubjectId,
  onNavigate,
  currentUser,
  onBack,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'notes_pdf_library',
      pageTitleBn: 'হ্যান্ডনোট ও PDF লাইব্রেরি',
      pageType: 'notes',
    },
    {
      pageTitleBn: 'হ্যান্ডনোট ও PDF লাইব্রেরি',
      pageType: 'notes',
    }
  );

  const { isAdmin } = useAdminEdit();
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubjectId || 'all');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('all');
  const [sortMode, setSortMode] = useState<NoteSortMode>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeReadingNote, setActiveReadingNote] = useState<NoteItem | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  // Admin PDF Editor Modal States
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Partial<NoteItem> | null>(null);

  // Authorized Blob PDF Preview States (Authorization: Bearer header instead of query token)
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const loadBackendNotes = async () => {
    try {
      const endpoint = isAdmin ? '/api/admin/notes-pdf' : '/api/notes-pdf';
      let res = await safeApiFetch(endpoint, { timeoutMs: 3000 });
      if (isAdmin && !res?.ok) {
        res = await safeApiFetch('/api/notes-pdf', { timeoutMs: 3000 });
      }
      if (res && res.ok && Array.isArray(res.data?.notes)) {
        const hiddenIds = new Set<string>(Array.isArray(res.data.hiddenIds) ? res.data.hiddenIds : []);
        const list: NoteItem[] = [];
        res.data.notes.forEach((bn: NoteItem & { status?: string; isDeleted?: boolean }) => {
          if (!bn || !bn.id) return;
          if (hiddenIds.has(bn.id) || bn.isDeleted || (!isAdmin && bn.status === 'draft')) {
            return;
          }
          list.push(bn);
        });
        setNotes(list);
      }
    } catch {}
  };

  useEffect(() => {
    loadBackendNotes();
  }, [isAdmin]);

  // Subscribe to universalFormatService and live OTA updates
  useEffect(() => {
    const unsubFormats = universalFormatService.subscribe(() => {
      setNotes((prev) => [...prev]);
    });

    const unsubLive = liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_updated' ||
        event.type === 'cms_updated' ||
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh'
      ) {
        loadBackendNotes();
      }
    });

    return () => {
      unsubFormats();
      unsubLive();
    };
  }, [isAdmin]);

  const handleToggleBookmark = async (noteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await noteService.toggleBookmark(noteId);
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, isBookmarked: !n.isBookmarked } : n))
    );
  };

  const canAccessNote = (note: any): boolean => {
    if (!note?.isLocked && !note?.isPremium) return true;
    return Boolean(isAdmin || currentUser?.isPremium);
  };

  const fetchAuthorizedPdfBlobUrl = async (rawUrl: string): Promise<string> => {
    const resolvedUrl = getApiUrl(rawUrl);
    const headers: Record<string, string> = {};
    if (rawUrl.startsWith('/uploads/')) {
      try {
        const token = await getActiveAuthToken();
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      } catch {}
    }
    const response = await fetch(resolvedUrl, { headers });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('প্রিমিয়াম বা সংরক্ষিত PDF দেখতে অনুমোদন প্রয়োজন।');
      }
      throw new Error(`PDF লোড করতে ব্যর্থ হয়েছে (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  };

  useEffect(() => {
    let cancelled = false;
    let objectUrlToRevoke: string | null = null;

    setPreviewBlobUrl(null);
    setPreviewError(null);

    if (!activeReadingNote || !canAccessNote(activeReadingNote)) {
      setPreviewLoading(false);
      return;
    }

    const rawUrl = activeReadingNote.pdfDownloadUrl;
    if (!rawUrl || rawUrl === '#' || !rawUrl.startsWith('/uploads/')) {
      setPreviewLoading(false);
      return;
    }

    setPreviewLoading(true);
    fetchAuthorizedPdfBlobUrl(rawUrl)
      .then((blobUrl) => {
        if (cancelled) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        objectUrlToRevoke = blobUrl;
        setPreviewBlobUrl(blobUrl);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setPreviewError(err?.message || 'PDF প্রিভিউ লোড করা যায়নি।');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [activeReadingNote, isAdmin, currentUser?.isPremium]);

  // Track real reading time when reading a Note/PDF (>= 5s counts as real reading activity)
  useEffect(() => {
    if (!activeReadingNote || !canAccessNote(activeReadingNote)) return;
    const openedNote = activeReadingNote;
    const startedMs = Date.now();
    const timer = setInterval(() => {
      const elapsedSec = Math.round((Date.now() - startedMs) / 1000);
      if (elapsedSec >= 10) {
        studyTrackerService.recordNoteProgress(
          openedNote,
          { addSeconds: 10, completedPages: Math.max(1, Math.min(openedNote.pagesCount || 1, Math.round(elapsedSec / 30))) },
          currentUser
        );
      }
    }, 10000);

    return () => {
      clearInterval(timer);
      const totalElapsed = Math.round((Date.now() - startedMs) / 1000);
      if (totalElapsed >= 5) {
        studyTrackerService.recordNoteProgress(
          openedNote,
          { addSeconds: totalElapsed, completedPages: Math.max(1, Math.min(openedNote.pagesCount || 1, Math.round(totalElapsed / 30))) },
          currentUser
        );
      }
    };
  }, [activeReadingNote?.id]);

  const handleDownload = async (noteId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const check = settingsService.canDownloadPdf();
    if (!check.allowed) {
      showToast(check.reason || 'ডাউনলোড অনুমোদিত নয়');
      return;
    }

    const note: any = allNotes.find((n) => n.id === noteId);
    if (!note) return;

    if (!canAccessNote(note)) {
      showToast('প্রিমিয়াম PDF ডাউনলোড করতে প্রিমিয়াম মেম্বারশিপ প্রয়োজন।');
      return;
    }

    setDownloadProgress((prev) => ({ ...prev, [noteId]: true }));
    try {
      const rawUrl = note.pdfDownloadUrl;
      if (rawUrl && rawUrl !== '#') {
        if (rawUrl.startsWith('/uploads/')) {
          const blobUrl = await fetchAuthorizedPdfBlobUrl(rawUrl);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = `${note.titleBn}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        } else {
          const a = document.createElement('a');
          a.href = rawUrl;
          a.download = `${note.titleBn}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      }

      settingsService.addDownload({
        title: note.titleBn,
        size: note.fileSize || '১.৮ MB',
        type: 'pdf',
        fileUrl: note.pdfDownloadUrl,
      });

      showToast('পিডিএফ ফাইলটি ডাউনলোড সম্পন্ন হয়েছে।');
    } catch (err: any) {
      showToast(err?.message || 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে।');
    } finally {
      setDownloadProgress((prev) => ({ ...prev, [noteId]: false }));
    }
  };

  // =========================================================================
  // ADMIN PDF ACTIONS
  // =========================================================================
  const handleSaveNote = async (savedData: Partial<NoteItem>) => {
    setActionError(null);
    const id = savedData.id || `note_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const newNote: NoteItem & Record<string, any> = {
      id,
      titleBn: savedData.titleBn || 'নতুন হ্যান্ডনোট',
      summaryBn: savedData.summaryBn || '',
      subjectId: (savedData.subjectId as any) || 'all',
      subjectNameBn: savedData.subjectNameBn || 'হ্যান্ডনোট',
      authorBn: savedData.authorBn || 'হাসিব লার্ন একাডেমি',
      pagesCount: savedData.pagesCount || 10,
      fileSize: savedData.fileSize || '২.০ MB',
      readTimeMinutes: savedData.readTimeMinutes || 15,
      downloadsCount: savedData.downloadsCount || 0,
      contentMarkdownBn: savedData.contentMarkdownBn || '',
      isBookmarked: false,
      pdfDownloadUrl: savedData.pdfDownloadUrl || '#',
      status: (savedData as any).status || 'published',
      isLocked: Boolean((savedData as any).isLocked),
      isFeatured: Boolean((savedData as any).isFeatured),
      tags: Array.isArray((savedData as any).tags) ? (savedData as any).tags : [],
    };

    const res = await safeApiFetch('/api/admin/notes-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newNote),
    });

    if (!res.ok) {
      throw new Error(res.data?.error || 'সংরক্ষণ ব্যর্থ হয়েছে।');
    }

    await loadBackendNotes();
    showToast('পিডিএফ সফলভাবে সংরক্ষিত ও লাইভ সিঙ্ক করা হয়েছে');
  };

  const handleDeleteNote = async (id: string) => {
    setActionError(null);
    try {
      const res = await safeApiFetch(`/api/admin/notes-pdf/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(res.data?.error || 'মুছতে সমস্যা হয়েছে');
      }
      setPendingDeleteId(null);
      await loadBackendNotes();
      showToast('নোট মুছে ফেলা হয়েছে');
    } catch (e: any) {
      setActionError(e?.message || 'মুছতে সমস্যা হয়েছে');
    }
  };

  const handleDuplicateNote = async (note: NoteItem) => {
    setActionError(null);
    try {
      const duplicated: Partial<NoteItem> = {
        ...note,
        id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        titleBn: `${note.titleBn} (কপি)`,
      };
      await handleSaveNote(duplicated);
    } catch (e: any) {
      setActionError(e?.message || 'কপি করতে সমস্যা হয়েছে');
    }
  };

  const handleMoveNote = async (noteId: string, direction: 'up' | 'down') => {
    const index = notes.findIndex((n) => n.id === noteId);
    if (index === -1) return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= notes.length) return;

    setActionError(null);
    const previousNotes = [...notes];
    const reordered = [...notes];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setNotes(reordered);
    setReorderingId(noteId);

    try {
      const res = await safeApiFetch('/api/admin/notes-pdf/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((n) => n.id) }),
      });
      if (!res.ok) {
        throw new Error(res.data?.error || 'ক্রম সংরক্ষণ করতে সমস্যা হয়েছে');
      }
      showToast('ক্রম সংরক্ষণ করা হয়েছে');
    } catch (err: any) {
      setNotes(previousNotes);
      setActionError(err?.message || 'ক্রম সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setReorderingId(null);
    }
  };

  const mergedNotes = cmsService.mergeContentList('notes_pdf_library', notes, {
    isAdmin: isEditModeActive || isAdmin,
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      titleEn: elem.titleEn || elem.titleBn,
      summaryBn: elem.descriptionBn || '',
      subjectId: (elem.metadata?.subjectId as any) || 'all',
      subjectNameBn: elem.subtitleBn || 'হ্যান্ডনোট',
      authorBn: elem.metadata?.author || 'হাসিব লার্ন একাডেমি',
      pagesCount: elem.metadata?.pageCount || 10,
      fileSize: elem.metadata?.fileSize || '২.৫ MB',
      readTimeMinutes: elem.metadata?.readTimeMinutes || 15,
      isBookmarked: false,
      pdfDownloadUrl: elem.actionUrl || '#',
      sections: [],
    } as any),
  });

  // Pull authentic PDFs uploaded via Universal Admin CMS across all formats (draft-safe for students)
  const includeDraftFormats = isAdmin || isEditModeActive;
  const formatPdfs: NoteItem[] = universalFormatService.getAllFormats(includeDraftFormats).flatMap((f) =>
    f.pdfs
      .filter((p) => !p.isDeleted && (includeDraftFormats || p.status === 'published'))
      .map((p) => ({
        id: p.id,
        titleBn: p.titleBn,
        titleEn: p.titleEn || p.titleBn,
        summaryBn: p.descriptionBn || `${f.titleBn} লেকচার শিট ও নোট`,
        subjectId: f.categoryGroup || 'all',
        subjectNameBn: f.titleBn,
        authorBn: 'হাসিব লার্ন একাডেমি',
        pagesCount: p.pagesCount || 10,
        fileSize: p.fileSize || '২.০ MB',
        readTimeMinutes: 15,
        isBookmarked: false,
        isLocked: Boolean(p.isPremium || f.accessLevel === 'premium'),
        pdfDownloadUrl: p.pdfUrl,
        sections: [],
      } as any))
  );

  const allNotes = useMemo(() => [...formatPdfs, ...mergedNotes], [formatPdfs, mergedNotes]);
  const backendNoteIndexMap = new Map<string, number>();
  notes.forEach((n, i) => backendNoteIndexMap.set(n.id, i));

  // Real-time study progress lookup for read notes
  const studyProgressById = useMemo(() => {
    const map = new Map<string, number>();
    studyTrackerService.getAllStudyItems(currentUser).forEach((item) => {
      map.set(item.id, item.percentage || 0);
      if (item.sourceId) map.set(item.sourceId, item.percentage || 0);
    });
    return map;
  }, [currentUser, notes.length]);

  const libraryStats = useMemo(() => {
    const freeCount = allNotes.filter((n: any) => !n.isLocked && !n.isPremium).length;
    const bookmarkedCount = allNotes.filter((n) => n.isBookmarked).length;
    const totalPages = allNotes.reduce((sum, n) => sum + (Number(n.pagesCount) || 0), 0);
    const subjectCounts: Record<string, number> = {};
    allNotes.forEach((n) => {
      const sid = String(n.subjectId || 'all');
      subjectCounts[sid] = (subjectCounts[sid] || 0) + 1;
    });
    return {
      totalCount: allNotes.length,
      freeCount,
      bookmarkedCount,
      totalPages,
      subjectCounts,
    };
  }, [allNotes]);

  const filteredNotes = useMemo(() => {
    const base = allNotes.filter((n: any) => {
      const matchesSub = selectedSubject === 'all' || n.subjectId === selectedSubject;
      const isPremiumNote = Boolean(n.isLocked || n.isPremium);
      const matchesAccess =
        accessFilter === 'all' ||
        (accessFilter === 'free' && !isPremiumNote) ||
        (accessFilter === 'premium' && isPremiumNote) ||
        (accessFilter === 'bookmarked' && Boolean(n.isBookmarked));
      const matchesSearch =
        !searchQuery.trim() ||
        n.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.summaryBn || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.subjectNameBn || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.authorBn || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSub && matchesAccess && matchesSearch;
    });

    const sorted = [...base];
    if (sortMode === 'pages_desc') {
      sorted.sort((a, b) => (Number(b.pagesCount) || 0) - (Number(a.pagesCount) || 0));
    } else if (sortMode === 'time_asc') {
      sorted.sort((a, b) => (Number(a.readTimeMinutes) || 0) - (Number(b.readTimeMinutes) || 0));
    } else if (sortMode === 'title_asc') {
      sorted.sort((a, b) => (a.titleBn || '').localeCompare(b.titleBn || '', 'bn'));
    }
    return sorted;
  }, [allNotes, selectedSubject, accessFilter, searchQuery, sortMode]);

  const hasActiveFilter = selectedSubject !== 'all' || accessFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="flex-1 bg-[#F4F7FB] dark:bg-[#080E1A] text-slate-900 dark:text-slate-100 pb-20 space-y-5 transition-colors duration-200">
      {/* Premier Atmospheric Scholarly Hero */}
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 space-y-4">
        <EditableElement
          elementKey="notes_hero_banner"
          titleBn="হ্যান্ডনোট ও PDF লাইব্রেরি ব্যানার"
          type="banner"
          disableDirectClick
        >
        <motion.section
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0A1E3D] via-[#133A5E] to-[#0D7377] text-white p-4 sm:p-6 shadow-[0_18px_40px_-16px_rgba(10,30,61,0.55)] border border-white/10"
        >
          {/* Ambient radial light layers (zero-blur GPU-friendly) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-14 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.25)_0%,transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-1/3 w-72 h-48 rounded-full bg-[radial-gradient(circle,rgba(96,165,250,0.22)_0%,transparent_70%)]"
          />

          <div className="relative space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 text-[#5EEAD4]" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-snug">
                    নোট ও হ্যান্ডনোট সেন্টার
                  </h1>
                  <p className="text-xs sm:text-sm text-sky-100/85 mt-0.5 leading-relaxed">
                    অভিজ্ঞ শিক্ষকদের তৈরি হ্যান্ডনোট, ফর্মুলা শিট এবং বিস্তারিত পিডিএফ লেকচার লাইব্রেরি
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <FormatAdminManageButton
                  formatKeyOrId="notes_pdf_library"
                  formatTitle="হ্যান্ডনোট ও PDF লাইব্রেরি"
                  variant="icon"
                />
                <AdminQuickEditToggle tone="dark" compact />
                {(isAdmin || isEditModeActive) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNote(null);
                      setIsPdfModalOpen(true);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#0D9488] hover:brightness-110 text-white text-xs sm:text-sm font-semibold shadow-md shadow-teal-950/30 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>নতুন PDF আপলোড</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('study')}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4 text-[#5EEAD4]" />
                  <span>স্টাডি ট্র্যাকার</span>
                </button>
              </div>
            </div>

            {/* Real-Data Library Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-2xl bg-white/8 border border-white/12 px-3.5 py-2.5 backdrop-blur-xs">
                <div className="text-[11px] text-sky-100/75 font-medium">মোট হ্যান্ডনোট</div>
                <div className="text-lg sm:text-xl font-bold tabular-nums text-white mt-0.5">
                  {toBengaliDigits(libraryStats.totalCount)}টি
                </div>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/12 px-3.5 py-2.5 backdrop-blur-xs">
                <div className="text-[11px] text-sky-100/75 font-medium">সবার জন্য ফ্রি</div>
                <div className="text-lg sm:text-xl font-bold tabular-nums text-[#5EEAD4] mt-0.5">
                  {toBengaliDigits(libraryStats.freeCount)}টি
                </div>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/12 px-3.5 py-2.5 backdrop-blur-xs">
                <div className="text-[11px] text-sky-100/75 font-medium">বুকমার্ক সংরক্ষিত</div>
                <div className="text-lg sm:text-xl font-bold tabular-nums text-amber-300 mt-0.5">
                  {toBengaliDigits(libraryStats.bookmarkedCount)}টি
                </div>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/12 px-3.5 py-2.5 backdrop-blur-xs">
                <div className="text-[11px] text-sky-100/75 font-medium">মোট সংকলিত পৃষ্ঠা</div>
                <div className="text-lg sm:text-xl font-bold tabular-nums text-sky-200 mt-0.5">
                  {toBengaliDigits(libraryStats.totalPages)} পৃষ্ঠা
                </div>
              </div>
            </div>
          </div>
        </motion.section>
        </EditableElement>

        {/* Smart Discovery, Access & Subject Filter Deck */}
        <section className="rounded-[22px] bg-white dark:bg-[#11192C] border border-slate-200/80 dark:border-[#22304D] p-3.5 sm:p-4 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.09)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholderBn="হ্যান্ডনোট, সূত্র, বিষয় বা লেখকের নাম খুঁজুন..."
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              {/* Sort selector */}
              <div className="flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#0B1222] border border-slate-200/90 dark:border-[#253352] text-xs font-semibold text-slate-700 dark:text-slate-200">
                <ArrowUpDown className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <select
                  aria-label="নোট সর্টিং"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as NoteSortMode)}
                  className="bg-transparent outline-none cursor-pointer pr-1 text-xs font-semibold"
                >
                  <option value="recent" className="dark:bg-slate-900">সর্বশেষ যুক্ত</option>
                  <option value="pages_desc" className="dark:bg-slate-900">বেশি পৃষ্ঠা</option>
                  <option value="time_asc" className="dark:bg-slate-900">দ্রুত পঠন সময়</option>
                  <option value="title_asc" className="dark:bg-slate-900">নাম অনুযায়ী</option>
                </select>
              </div>

              {/* Grid / List View Switcher */}
              <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0B1222] border border-slate-200/80 dark:border-[#253352]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`min-h-[34px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-[#1B2742] text-teal-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                  title="গ্রিড ভিউ"
                  aria-label="গ্রিড ভিউ"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`min-h-[34px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-[#1B2742] text-teal-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                  title="তালিকা ভিউ"
                  aria-label="তালিকা ভিউ"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Access Tier Segmented Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-[#0B1222] border border-slate-200/70 dark:border-[#253352] overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: 'সব নোট' },
                  { id: 'free', label: 'ফ্রি নোট' },
                  { id: 'premium', label: 'প্রিমিয়াম' },
                  { id: 'bookmarked', label: 'বুকমার্ক' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAccessFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                    accessFilter === tab.id
                      ? 'bg-white dark:bg-[#1B2742] text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('all');
                  setAccessFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                ফিল্টার রিসেট করুন
              </button>
            )}
          </div>

          {/* Subject Filter Carousel */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            <button
              type="button"
              onClick={() => setSelectedSubject('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer border ${
                selectedSubject === 'all'
                  ? 'bg-[#0F766E] border-[#0F766E] text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-[#0E1629] border-slate-200 dark:border-[#24324D] text-slate-600 dark:text-slate-300 hover:border-teal-400'
              }`}
            >
              সব বিষয় · {toBengaliDigits(allNotes.length)}
            </button>
            {subjectsData.map((sub) => {
              const count = libraryStats.subjectCounts[sub.id] || 0;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubject(sub.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer border tabular-nums ${
                    selectedSubject === sub.id
                      ? 'bg-[#0F766E] border-[#0F766E] text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-[#0E1629] border-slate-200 dark:border-[#24324D] text-slate-600 dark:text-slate-300 hover:border-teal-400'
                  }`}
                >
                  {sub.nameBn}
                  {count > 0 ? ` · ${toBengaliDigits(count)}` : ''}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* INLINE ERROR BANNER */}
      {actionError && (
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6">
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer shrink-0"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {/* LIBRARY VIEW */}
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 space-y-5">
        <AnimatePresence mode="popLayout">
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
                : 'space-y-3'
            }
          >
            {filteredNotes.map((note, idx) => {
              const backendIdx = backendNoteIndexMap.get(note.id);
              const isBackendNote = backendIdx !== undefined;
              const isPendingDelete = pendingDeleteId === note.id;
              const readPct = studyProgressById.get(note.id) || 0;
              const isLocked = Boolean((note as any).isLocked || (note as any).isPremium);

              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.2) }}
                >
                  <EditableElement
                    elementKey={note.id}
                    titleBn={note.titleBn}
                    type="document"
                    initialData={{
                      id: note.id,
                      titleBn: note.titleBn,
                      subtitleBn: note.subjectNameBn,
                      descriptionBn: note.summaryBn,
                      visibility: !(note as any)._isHidden,
                    }}
                  >
                    <article className="h-full p-4 sm:p-5 rounded-[20px] bg-white dark:bg-[#11192C] border border-slate-200/85 dark:border-[#22304D] shadow-[0_6px_22px_-10px_rgba(15,23,42,0.08)] hover:border-teal-500/60 dark:hover:border-teal-400/50 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(13,148,136,0.24)] transition-all duration-200 flex flex-col justify-between gap-3 group">
                      <div className="space-y-3">
                        <div
                          onClick={() => setActiveReadingNote(note)}
                          className="flex items-start justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-11 h-12 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform duration-200">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              {/* Clean unboxed typographic metadata row */}
                              <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                <span className="text-teal-700 dark:text-teal-300 font-semibold">
                                  {note.subjectNameBn}
                                </span>
                                {(note as any).isFeatured && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-amber-600 dark:text-amber-300 inline-flex items-center gap-0.5 font-semibold">
                                      <Sparkles className="w-3 h-3" />
                                      <span>ফিচার্ড</span>
                                    </span>
                                  </>
                                )}
                                {isLocked && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-indigo-600 dark:text-indigo-300 inline-flex items-center gap-0.5 font-semibold">
                                      <Lock className="w-3 h-3" />
                                      <span>প্রিমিয়াম</span>
                                    </span>
                                  </>
                                )}
                              </div>

                              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5 leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                                {note.titleBn}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                লেখক: {note.authorBn}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleToggleBookmark(note.id, e)}
                            className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border transition-colors shrink-0 cursor-pointer flex items-center justify-center ${
                              note.isBookmarked
                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                            }`}
                            title="বুকমার্ক করুন"
                            aria-label="বুকমার্ক করুন"
                          >
                            {note.isBookmarked ? (
                              <BookmarkCheck className="w-4 h-4" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {note.summaryBn && (
                          <p
                            onClick={() => setActiveReadingNote(note)}
                            className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50/80 dark:bg-[#0B1222] p-2.5 rounded-xl border border-slate-100 dark:border-[#1E2B45] cursor-pointer"
                          >
                            {note.summaryBn}
                          </p>
                        )}

                        {readPct > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                              <span>পড়ার অগ্রগতি</span>
                              <span>{toBengaliDigits(readPct)}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#0F766E] to-[#10B981] transition-[width] duration-500"
                                style={{ width: `${Math.min(100, readPct)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        {/* Note Stats and Action buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1E2B45] text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-2 tabular-nums">
                            <span>{toBengaliDigits(note.pagesCount)} পৃষ্ঠা</span>
                            <span aria-hidden="true">·</span>
                            <span>{note.fileSize}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {toBengaliDigits(note.readTimeMinutes)} মিনিট
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Download}
                              isLoading={downloadProgress[note.id]}
                              onClick={(e) => handleDownload(note.id, e)}
                              className="min-h-[38px] text-xs py-1 px-3 cursor-pointer"
                            >
                              PDF
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              icon={Eye}
                              onClick={() => setActiveReadingNote(note)}
                              className="min-h-[38px] text-xs py-1 px-3.5 font-semibold cursor-pointer bg-gradient-to-r from-[#0F766E] to-[#0D9488] border-none"
                            >
                              পড়ুন
                            </Button>
                          </div>
                        </div>

                        {/* ADMIN EDIT OPTIONS BAR */}
                        {(isAdmin || isEditModeActive) && (
                          <div className="pt-2 border-t border-slate-100 dark:border-[#1E2B45] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold">
                                অ্যাডমিন:
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNote(note);
                                  setIsPdfModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:text-blue-700 dark:hover:text-blue-300 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                                title="সম্পাদনা"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateNote(note)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:text-blue-700 dark:hover:text-blue-300 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                                title="কপি করুন"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              {isBackendNote && (
                                <>
                                  <button
                                    type="button"
                                    disabled={backendIdx === 0 || reorderingId === note.id}
                                    onClick={() => handleMoveNote(note.id, 'up')}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer transition-colors"
                                    title="উপরে নিন"
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={backendIdx === notes.length - 1 || reorderingId === note.id}
                                    onClick={() => handleMoveNote(note.id, 'down')}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer transition-colors"
                                    title="নিচে নিন"
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>

                            {isPendingDelete ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                  মুছে ফেলবেন?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(note.id)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  নিশ্চিত
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                                >
                                  বাতিল
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(note.id)}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  </EditableElement>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>

        {/* Premier Empty State + Subject Quick Explorer */}
        {filteredNotes.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <div className="p-7 sm:p-10 text-center bg-white dark:bg-[#11192C] rounded-[24px] border border-slate-200/85 dark:border-[#22304D] shadow-[0_10px_30px_-14px_rgba(15,23,42,0.08)] space-y-4">
              {/* Custom Vector Document Vault Illustration */}
              <div className="w-24 h-24 mx-auto flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full" fill="none" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" className="fill-teal-50 dark:fill-teal-950/40" />
                  <rect
                    x="32"
                    y="28"
                    width="48"
                    height="62"
                    rx="9"
                    className="fill-white dark:fill-[#16213A] stroke-[#0F766E] dark:stroke-[#2DD4BF]"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M42 44H70M42 54H70M42 64H58"
                    className="stroke-slate-300 dark:stroke-slate-600"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="78" cy="76" r="15" className="fill-[#0F766E] dark:fill-[#10B981]" />
                  <path
                    d="M72 76H84M78 70V82"
                    stroke="white"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {hasActiveFilter
                    ? 'নির্বাচিত ফিল্টারে কোনো হ্যান্ডনোট পাওয়া যায়নি'
                    : 'এখনো কোনো পিডিএফ বা হ্যান্ডনোট যুক্ত করা হয়নি'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  {hasActiveFilter
                    ? 'অন্য বিষয় নির্বাচন করুন অথবা ফিল্টার পরিষ্কার করে সব নোট দেখুন।'
                    : 'নতুন হ্যান্ডনোট, ফর্মুলা শিট বা PDF যুক্ত হলে তা সরাসরি এখানে দেখা যাবে। ইতিমধ্যে বিষয়ভিত্তিক পাঠ্য ও প্রস্তুতি শুরু করতে পারেন।'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject('all');
                      setAccessFilter('all');
                      setSearchQuery('');
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    সব ফিল্টার মুছুন
                  </button>
                )}
                {(isAdmin || isEditModeActive) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNote(null);
                      setIsPdfModalOpen(true);
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#1D4ED8] hover:brightness-110 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-md shadow-teal-900/15 cursor-pointer active:scale-[0.98] transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন PDF আপলোড করুন</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0E1629] hover:border-teal-500 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <GraduationCap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>বিষয়সমূহ দেখুন</span>
                </button>
              </div>
            </div>

            {/* Interactive Subject Library Shelves */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    বিষয়ভিত্তিক নোট ও প্রস্তুতি শেলফ
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                >
                  সব বিষয় ব্রাউজ করুন
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {subjectsData.slice(0, 6).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onNavigate('subjects')}
                    className="text-left p-4 rounded-[20px] bg-white dark:bg-[#11192C] border border-slate-200/85 dark:border-[#22304D] hover:border-teal-500/60 hover:-translate-y-0.5 transition-all duration-200 shadow-xs space-y-1.5 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors truncate">
                        {sub.nameBn}
                      </span>
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 tabular-nums shrink-0">
                        {toBengaliDigits(sub.chaptersCount)} অধ্যায়
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {sub.descriptionBn}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </motion.div>
        )}
      </div>

      {/* Note Reader Modal / PDF Viewer Interface */}
      <UniversalModal
        isOpen={Boolean(activeReadingNote)}
        onClose={() => setActiveReadingNote(null)}
        title={activeReadingNote?.titleBn}
        subtitle={activeReadingNote ? `${activeReadingNote.subjectNameBn} · ${toBengaliDigits(activeReadingNote.pagesCount)} পৃষ্ঠা` : undefined}
        badge="ডিজিটাল স্টাডি নোট"
        themeColor="blue"
        maxWidth="xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Hasib Learn ডিজিটাল স্টাডি নোট
            </span>
            <div className="flex items-center gap-2">
              {activeReadingNote && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={(e) => handleDownload(activeReadingNote.id, e)}
                  className="text-xs cursor-pointer"
                >
                  ডাউনলোড
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (activeReadingNote && canAccessNote(activeReadingNote)) {
                    studyTrackerService.recordNoteProgress(
                      activeReadingNote,
                      { markCompleted: true },
                      currentUser
                    );
                    showToast('পড়া সম্পন্ন হিসেবে স্টাডি ট্র্যাকারে সংরক্ষিত হয়েছে');
                  }
                  setActiveReadingNote(null);
                }}
                className="text-xs font-bold cursor-pointer"
              >
                পড়া শেষ
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-teal-50/80 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-900 dark:text-teal-200">
                বিষয়: {activeReadingNote?.subjectNameBn}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                লেখক: {activeReadingNote?.authorBn}
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReadingNote?.summaryBn}
            </p>
          </div>

          {/* Embedded PDF Viewer or Preview Box */}
          {activeReadingNote && !canAccessNote(activeReadingNote) ? (
            <div className="p-8 text-center bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800/60 space-y-2">
              <FileText className="w-10 h-10 text-amber-500 mx-auto" />
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                প্রিমিয়াম হ্যান্ডনোট ও PDF সংরক্ষিত
              </h4>
              <p className="text-xs text-amber-800 dark:text-amber-300 max-w-md mx-auto">
                এই প্রিমিয়াম PDF নোটটি পড়তে ও ডাউনলোড করতে আপনার অ্যাকাউন্ট প্রিমিয়াম মেম্বারশিপে আপগ্রেড করুন।
              </p>
            </div>
          ) : activeReadingNote?.pdfDownloadUrl && activeReadingNote.pdfDownloadUrl !== '#' ? (
            <div className="space-y-2">
              <div className="w-full h-[360px] rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                {activeReadingNote.pdfDownloadUrl.startsWith('/uploads/') ? (
                  previewLoading ? (
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">PDF লোড হচ্ছে...</span>
                  ) : previewError ? (
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 px-4 text-center">{previewError}</span>
                  ) : previewBlobUrl ? (
                    <iframe
                      src={previewBlobUrl}
                      title={activeReadingNote.titleBn}
                      className="w-full h-full border-none"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">PDF প্রিভিউ প্রস্তুত হচ্ছে...</span>
                  )
                ) : (
                  <iframe
                    src={activeReadingNote.pdfDownloadUrl}
                    title={activeReadingNote.titleBn}
                    className="w-full h-full border-none"
                  />
                )}
              </div>
              <p className="text-center text-[11px] text-slate-400">
                PDF সরাসরি পড়তে উপরের ভিউয়ার ব্যবহার করুন অথবা ডাউনলোড বাটনে ক্লিক করুন।
              </p>
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <FileText className="w-10 h-10 text-teal-500 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                {activeReadingNote?.titleBn}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                এই ডিজিটাল নোটটি অফলাইনে সংরক্ষণ বা সম্পূর্ণ পড়ার জন্য প্রস্তুত রয়েছে।
              </p>
            </div>
          )}
        </div>
      </UniversalModal>

      {/* Admin PDF Upload & Editor Modal */}
      <AdminPdfEditorModal
        isOpen={isPdfModalOpen}
        onClose={() => {
          setIsPdfModalOpen(false);
          setEditingNote(null);
        }}
        noteItem={editingNote}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
      />

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl backdrop-blur-xs flex items-center gap-2 border border-white/10"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
