import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Eye,
  Clock,
  X,
  Plus,
  Edit2,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { NoteItem, ScreenType, UserProfile } from '../../types';
import { notesData, subjectsData } from '../../data/mockData';
import { noteService } from '../../services/dataServices';
import { settingsService } from '../../services/settingsService';
import { SearchBar } from '../common/SearchBar';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { universalFormatService } from '../../services/universalFormatService';
import { AdminPdfEditorModal } from '../admin/pdf/AdminPdfEditorModal';
import { liveUpdateService } from '../../services/liveUpdateService';
import { safeApiFetch, getApiUrl } from '../../services/apiConfig';
import { studyTrackerService } from '../../services/studyTrackerService';

interface NotesPDFScreenProps {
  initialSubjectId?: string;
  onNavigate: (screen: ScreenType) => void;
  currentUser?: UserProfile;
  onBack?: () => void;
}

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
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState<NoteItem[]>(notesData);
  const [activeReadingNote, setActiveReadingNote] = useState<NoteItem | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
        const map = new Map<string, NoteItem>();
        notesData.forEach((n) => {
          if (!hiddenIds.has(n.id)) {
            map.set(n.id, n);
          }
        });
        res.data.notes.forEach((bn: NoteItem & { status?: string; isDeleted?: boolean }) => {
          if (!bn || !bn.id) return;
          if (bn.isDeleted || (!isAdmin && bn.status === 'draft')) {
            map.delete(bn.id);
          } else {
            map.set(bn.id, bn);
          }
        });
        setNotes(Array.from(map.values()));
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
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('hasiblearn_auth_token') : null;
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

    // Check Wi-Fi only policy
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
        size: note.fileSize || '1.8 MB',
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

    // Backend sync & broadcast first so failure never misleads Admin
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
    try {
      const res = await safeApiFetch(`/api/admin/notes-pdf/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(res.data?.error || 'মুছতে সমস্যা হয়েছে');
      }
      await loadBackendNotes();
      showToast('নোট মুছে ফেলা হয়েছে');
    } catch (e: any) {
      showToast(e.message || 'মুছতে সমস্যা হয়েছে');
    }
  };

  const handleDuplicateNote = async (note: NoteItem) => {
    const duplicated: Partial<NoteItem> = {
      ...note,
      id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      titleBn: `${note.titleBn} (কপি)`,
    };
    await handleSaveNote(duplicated);
  };

  const handleMoveNote = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= notes.length) return;

    const copy = [...notes];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setNotes(copy);
    showToast('ক্রম পরিবর্তন করা হয়েছে');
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
      fileSize: elem.metadata?.fileSize || '2.5 MB',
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

  const allNotes = [...formatPdfs, ...mergedNotes];

  const filteredNotes = allNotes.filter((n) => {
    const matchesSub = selectedSubject === 'all' || n.subjectId === selectedSubject;
    const matchesSearch =
      !searchQuery.trim() ||
      n.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.summaryBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.subjectNameBn.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSub && matchesSearch;
  });

  return (
    <div className="flex-1 bg-slate-50 pb-12 space-y-4">
      {/* Top Header */}
      <div className="bg-white border-b border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">নোট ও হ্যান্ডনোট সেন্টার</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              অভিজ্ঞ শিক্ষকদের তৈরি হ্যান্ডনোট, ফর্মুলা শিট এবং বিস্তারিত পিডিএফ লেকচার
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(isAdmin || isEditModeActive) && (
              <button
                type="button"
                onClick={() => {
                  setEditingNote(null);
                  setIsPdfModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ নতুন PDF আপলোড</span>
              </button>
            )}
            <div className="flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <span>{filteredNotes.length}টি নোট</span>
            </div>
          </div>
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholderBn="হ্যান্ডনোট বা সূত্রের নাম খুঁজুন..."
        />

        {/* Subject Filter Carousel */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            onClick={() => setSelectedSubject('all')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
              selectedSubject === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            সব বিষয়
          </button>
          {subjectsData.map((sub) => (
            <button
              key={sub.id}
              onClick={() => setSelectedSubject(sub.id)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                selectedSubject === sub.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sub.nameBn}
            </button>
          ))}
        </div>
      </div>

      {/* LIBRARY VIEW */}
      <div className="px-4 space-y-3">
        {filteredNotes.map((note, idx) => (
          <EditableElement
            key={note.id}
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
            <div
              className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md transition-all space-y-3 group"
            >
              <div
                onClick={() => setActiveReadingNote(note)}
                className="flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0 group-hover:scale-105 transition-transform">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                      {note.subjectNameBn}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1 leading-snug group-hover:text-blue-600 transition-colors">
                      {note.titleBn}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">লেখক: {note.authorBn}</p>
                  </div>
                </div>

                <button
                  onClick={(e) => handleToggleBookmark(note.id, e)}
                  className={`p-2 rounded-xl border transition-colors ${
                    note.isBookmarked
                      ? 'bg-amber-50 border-amber-300 text-amber-600'
                      : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                  }`}
                  title="বুকমার্ক করুন"
                >
                  {note.isBookmarked ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                </button>
              </div>

              <p
                onClick={() => setActiveReadingNote(note)}
                className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer"
              >
                {note.summaryBn}
              </p>

              {/* Note Stats and Action buttons */}
              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span>{note.pagesCount} পৃষ্ঠা</span>
                  <span>•</span>
                  <span>{note.fileSize}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {note.readTimeMinutes} মিনিট
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Download}
                    isLoading={downloadProgress[note.id]}
                    onClick={(e) => handleDownload(note.id, e)}
                    className="text-xs py-1 px-2.5 cursor-pointer"
                  >
                    PDF
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Eye}
                    onClick={() => setActiveReadingNote(note)}
                    className="text-xs py-1 px-3 font-bold cursor-pointer"
                  >
                    পড়ুন
                  </Button>
                </div>
              </div>

              {/* ADMIN EDIT OPTIONS BAR */}
              {(isAdmin || isEditModeActive) && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-medium">অ্যাডমিন অপশন:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNote(note);
                        setIsPdfModalOpen(true);
                      }}
                      className="p-1 rounded-md bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-600 cursor-pointer transition-colors"
                      title="সম্পাদনা"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateNote(note)}
                      className="p-1 rounded-md bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-600 cursor-pointer transition-colors"
                      title="কপি করুন"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveNote(idx, 'up')}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="উপরে নিন"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filteredNotes.length - 1}
                      onClick={() => handleMoveNote(idx, 'down')}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="নিচে নিন"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`আপনি কি "${note.titleBn}" মুছে ফেলতে চান?`)) {
                        handleDeleteNote(note.id);
                      }
                    }}
                    className="p-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </EditableElement>
        ))}

        {filteredNotes.length === 0 && (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 my-4 space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">কোনো হ্যান্ডনোট পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400">অন্য কোনো ফিল্টার দিয়ে অনুসন্ধান করুন</p>
            {(isAdmin || isEditModeActive) && (
              <button
                type="button"
                onClick={() => {
                  setEditingNote(null);
                  setIsPdfModalOpen(true);
                }}
                className="mt-2 text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন PDF আপলোড করুন</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Note Reader Modal / PDF Viewer Interface */}
      <UniversalModal
        isOpen={Boolean(activeReadingNote)}
        onClose={() => setActiveReadingNote(null)}
        title={activeReadingNote?.titleBn}
        subtitle={activeReadingNote ? `${activeReadingNote.subjectNameBn} • ${activeReadingNote.pagesCount} পৃষ্ঠা` : undefined}
        badge="ডিজিটাল স্টাডি নোট"
        themeColor="blue"
        maxWidth="xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-slate-500 font-medium">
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
          <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                বিষয়: {activeReadingNote?.subjectNameBn}
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                লেখক: {activeReadingNote?.authorBn}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {activeReadingNote?.summaryBn}
            </p>
          </div>

          {/* Embedded PDF Viewer or Preview Box */}
          {activeReadingNote && !canAccessNote(activeReadingNote) ? (
            <div className="p-8 text-center bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
              <FileText className="w-10 h-10 text-amber-500 mx-auto" />
              <h4 className="text-sm font-bold text-amber-900">
                প্রিমিয়াম হ্যান্ডনোট ও PDF সংরক্ষিত
              </h4>
              <p className="text-xs text-amber-800 max-w-md mx-auto">
                এই প্রিমিয়াম PDF নোটটি পড়তে ও ডাউনলোড করতে আপনার অ্যাকাউন্ট প্রিমিয়াম মেম্বারশিপে আপগ্রেড করুন।
              </p>
            </div>
          ) : activeReadingNote?.pdfDownloadUrl && activeReadingNote.pdfDownloadUrl !== '#' ? (
            <div className="space-y-2">
              <div className="w-full h-[360px] rounded-xl border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center">
                {activeReadingNote.pdfDownloadUrl.startsWith('/uploads/') ? (
                  previewLoading ? (
                    <span className="text-xs font-semibold text-slate-500">PDF লোড হচ্ছে...</span>
                  ) : previewError ? (
                    <span className="text-xs font-semibold text-rose-600 px-4 text-center">{previewError}</span>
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
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <FileText className="w-10 h-10 text-blue-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">
                {activeReadingNote?.titleBn}
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                এই ডিজিটাল নোটটি অফলাইনে সংরক্ষণ বা সম্পূর্ণ পড়ার জন্য প্রস্তুত রয়েছে।
              </p>
            </div>
          )}
        </div>
      </UniversalModal>

      {/* Admin PDF Upload & Editor Modal (Screenshot 3) */}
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

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
