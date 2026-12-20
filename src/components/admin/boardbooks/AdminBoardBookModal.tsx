import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Layers, FileText, Save, Upload, AlertCircle, Check } from 'lucide-react';
import { UniversalModal } from '../../common/UniversalModal';
import { AutoPositionSelect } from '../../common/AutoPositionSelect';
import {
  boardBooksService,
  ManagedBoardBook,
  ManagedBoardChapter,
  ManagedBoardClass,
} from '../../../services/boardBooksService';
import { universalFormatService } from '../../../services/universalFormatService';

export type BoardBookEditorTarget =
  | { mode: 'class'; editing?: ManagedBoardClass | null }
  | { mode: 'book'; classId: string; editing?: ManagedBoardBook | null }
  | { mode: 'chapter'; classId: string; bookId: string; editing?: ManagedBoardChapter | null };

interface AdminBoardBookModalProps {
  target: BoardBookEditorTarget | null;
  onClose: () => void;
  onSaved?: (msg: string) => void;
}

const CLASS_ICON_OPTIONS = [
  { value: 'BookOpen', label: 'খোলা বই (প্রাথমিক)' },
  { value: 'School', label: 'বিদ্যালয় (নিম্ন মাধ্যমিক)' },
  { value: 'GraduationCap', label: 'মাধ্যমিক ও SSC' },
  { value: 'Award', label: 'বিশেষ / সম্মাননা' },
  { value: 'Layers', label: 'স্তর / গুচ্ছ' },
  { value: 'Bookmark', label: 'নির্বাচিত পাঠ' },
];

export const AdminBoardBookModal: React.FC<AdminBoardBookModalProps> = ({
  target,
  onClose,
  onSaved,
}) => {
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState<'book' | 'chapter' | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const bookPdfInputRef = useRef<HTMLInputElement | null>(null);
  const chapterPdfInputRef = useRef<HTMLInputElement | null>(null);

  // Class fields
  const [classNumber, setClassNumber] = useState(1);
  const [classTitleBn, setClassTitleBn] = useState('');
  const [classTitleEn, setClassTitleEn] = useState('');
  const [classSubtitleBn, setClassSubtitleBn] = useState('');
  const [classCategoryTagBn, setClassCategoryTagBn] = useState('প্রাথমিক');
  const [classIconName, setClassIconName] = useState('BookOpen');
  const [classHidden, setClassHidden] = useState(false);

  // Book fields
  const [bookTitleBn, setBookTitleBn] = useState('');
  const [bookTitleEn, setBookTitleEn] = useState('');
  const [bookSubjectBn, setBookSubjectBn] = useState('');
  const [bookBadgeBn, setBookBadgeBn] = useState('NCTB অনুমোদিত');
  const [bookEditionBn, setBookEditionBn] = useState('২০২৬ শিক্ষাবর্ষ');
  const [bookPagesBn, setBookPagesBn] = useState('');
  const [bookDescriptionBn, setBookDescriptionBn] = useState('');
  const [bookPdfUrl, setBookPdfUrl] = useState('');
  const [bookHidden, setBookHidden] = useState(false);

  // Chapter fields
  const [chapterNumber, setChapterNumber] = useState(1);
  const [chapterTitleBn, setChapterTitleBn] = useState('');
  const [chapterPagesBn, setChapterPagesBn] = useState('');
  const [chapterSummaryBn, setChapterSummaryBn] = useState('');
  const [chapterPdfUrl, setChapterPdfUrl] = useState('');
  const [chapterPracticeFormatId, setChapterPracticeFormatId] = useState('');
  const [chapterHidden, setChapterHidden] = useState(false);

  useEffect(() => {
    if (!target) return;
    if (target.mode === 'class') {
      const ed = target.editing;
      setClassNumber(ed?.classNumber ?? 11);
      setClassTitleBn(ed?.titleBn || '');
      setClassTitleEn(ed?.titleEn || '');
      setClassSubtitleBn(ed?.subtitleBn || 'সকল পাঠ্যবই ও অধ্যায়');
      setClassCategoryTagBn(ed?.categoryTagBn || 'বোর্ড বই');
      setClassIconName(ed?.iconName || 'BookOpen');
      setClassHidden(Boolean(ed?.isHidden));
    } else if (target.mode === 'book') {
      const ed = target.editing;
      setBookTitleBn(ed?.titleBn || '');
      setBookTitleEn(ed?.titleEn || '');
      setBookSubjectBn(ed?.subjectBn || '');
      setBookBadgeBn(ed?.coverBadgeBn || 'NCTB অনুমোদিত');
      setBookEditionBn(ed?.editionBn || '২০২৬ শিক্ষাবর্ষ');
      setBookPagesBn(ed?.pagesCountBn || '১২০ পৃষ্ঠা');
      setBookDescriptionBn(ed?.descriptionBn || '');
      setBookPdfUrl(ed?.pdfUrl || '');
      setBookHidden(Boolean(ed?.isHidden));
    } else if (target.mode === 'chapter') {
      const ed = target.editing;
      const cls = boardBooksService.getClassById(target.classId, true);
      const bk = cls?.books.find((b) => b.id === target.bookId);
      setChapterNumber(ed?.number ?? (bk ? bk.chapters.length + 1 : 1));
      setChapterTitleBn(ed?.titleBn || '');
      setChapterPagesBn(ed?.pagesBn || '');
      setChapterSummaryBn(ed?.summaryBn || '');
      setChapterPdfUrl(ed?.pdfUrl || '');
      setChapterPracticeFormatId(ed?.practiceFormatId || '');
      setChapterHidden(Boolean(ed?.isHidden));
    }
    setUploadError('');
    setUploadSuccess('');
    setUploadingPdf(null);
  }, [target]);

  const handleBoardPdfUpload = async (
    kind: 'book' | 'chapter',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploadSuccess('');

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('শুধুমাত্র PDF ফরম্যাটের ফাইল আপলোড করা যাবে।');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setUploadError('ফাইলের আকার সর্বোচ্চ ৫০ মেগাবাইটের বেশি হতে পারবে না।');
      return;
    }

    setUploadingPdf(kind);
    try {
      const res = await universalFormatService.uploadMedia(file, 'pdf');
      if (kind === 'book') {
        setBookPdfUrl(res.url);
        setBookTitleBn((prev) => prev || file.name.replace(/\.pdf$/i, ''));
      } else {
        setChapterPdfUrl(res.url);
        setChapterTitleBn((prev) => prev || file.name.replace(/\.pdf$/i, ''));
      }
      setUploadSuccess(`PDF আপলোড সম্পন্ন: ${file.name} (${res.sizeStr})`);
    } catch (err: any) {
      setUploadError('PDF আপলোড ব্যর্থ: ' + (err?.message || 'নেটওয়ার্ক সমস্যা'));
    } finally {
      setUploadingPdf(null);
    }
  };

  if (!target) return null;

  const modalTitle =
    target.mode === 'class'
      ? target.editing
        ? 'শ্রেণি সম্পাদনা করুন'
        : 'নতুন শ্রেণি যোগ করুন'
      : target.mode === 'book'
      ? target.editing
        ? 'বোর্ড বই সম্পাদনা করুন'
        : 'নতুন বোর্ড বই যোগ করুন'
      : target.editing
      ? 'অধ্যায় (সূচিপত্র) সম্পাদনা'
      : 'নতুন অধ্যায় যোগ করুন';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (target.mode === 'class') {
        if (!classTitleBn.trim()) return;
        await boardBooksService.saveClass({
          id: target.editing?.id,
          classNumber,
          titleBn: classTitleBn,
          titleEn: classTitleEn || classTitleBn,
          subtitleBn: classSubtitleBn,
          categoryTagBn: classCategoryTagBn,
          iconName: classIconName,
          isHidden: classHidden,
        });
        onSaved?.(target.editing ? 'শ্রেণির তথ্য আপডেট করা হয়েছে' : 'নতুন শ্রেণি যোগ করা হয়েছে');
      } else if (target.mode === 'book') {
        if (!bookTitleBn.trim()) return;
        await boardBooksService.saveBook(target.classId, {
          id: target.editing?.id,
          titleBn: bookTitleBn,
          titleEn: bookTitleEn || bookTitleBn,
          subjectBn: bookSubjectBn || 'সাধারণ',
          coverBadgeBn: bookBadgeBn,
          editionBn: bookEditionBn,
          pagesCountBn: bookPagesBn,
          descriptionBn: bookDescriptionBn,
          pdfUrl: bookPdfUrl,
          isHidden: bookHidden,
        });
        onSaved?.(target.editing ? 'বইয়ের তথ্য আপডেট করা হয়েছে' : 'নতুন বই যোগ করা হয়েছে');
      } else if (target.mode === 'chapter') {
        if (!chapterTitleBn.trim()) return;
        await boardBooksService.saveChapter(target.classId, target.bookId, {
          id: target.editing?.id,
          number: chapterNumber,
          titleBn: chapterTitleBn,
          pagesBn: chapterPagesBn,
          summaryBn: chapterSummaryBn,
          pdfUrl: chapterPdfUrl,
          practiceFormatId: chapterPracticeFormatId,
          isHidden: chapterHidden,
        });
        onSaved?.(target.editing ? 'অধ্যায় আপডেট করা হয়েছে' : 'নতুন অধ্যায় যোগ করা হয়েছে');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <UniversalModal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={modalTitle}
      badge="বোর্ড বই এডিটর"
      themeColor="emerald"
      maxWidth="md"
      zIndex={85}
      icon={
        target.mode === 'class' ? (
          <Layers className="w-5 h-5" />
        ) : target.mode === 'book' ? (
          <BookOpen className="w-5 h-5" />
        ) : (
          <FileText className="w-5 h-5" />
        )
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            form="board-book-admin-form"
            disabled={saving || Boolean(uploadingPdf)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
          </button>
        </div>
      }
    >
      <form id="board-book-admin-form" onSubmit={handleSubmit} className="space-y-3 font-hind">
        {target.mode === 'class' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  শ্রেণির নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  required
                  value={classTitleBn}
                  onChange={(e) => setClassTitleBn(e.target.value)}
                  placeholder="যেমন: ১ম শ্রেণি বা ১১শ-১২শ শ্রেণি"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  শ্রেণি নম্বর (ক্রম)
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={classNumber}
                  onChange={(e) => setClassNumber(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  স্তর / ক্যাটাগরি ট্যাগ
                </label>
                <input
                  type="text"
                  value={classCategoryTagBn}
                  onChange={(e) => setClassCategoryTagBn(e.target.value)}
                  placeholder="যেমন: প্রাথমিক / মাধ্যমিক / HSC"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  আইকন নির্বাচন
                </label>
                <AutoPositionSelect
                  value={classIconName}
                  onChange={(val) => setClassIconName(String(val))}
                  options={CLASS_ICON_OPTIONS}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                  ariaLabel="শ্রেণি আইকন"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                সাবটাইটেল / বিবরণ
              </label>
              <input
                type="text"
                value={classSubtitleBn}
                onChange={(e) => setClassSubtitleBn(e.target.value)}
                placeholder="যেমন: বাংলা, গণিত ও ইংরেজি পাঠ্যবই"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={classHidden}
                onChange={(e) => setClassHidden(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>শিক্ষার্থীদের কাছ থেকে লুকিয়ে রাখুন (খসড়া)</span>
            </label>
          </>
        )}

        {target.mode === 'book' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  বইয়ের নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  required
                  value={bookTitleBn}
                  onChange={(e) => setBookTitleBn(e.target.value)}
                  placeholder="যেমন: বাংলা সাহিত্য"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  বিষয় *
                </label>
                <input
                  type="text"
                  required
                  value={bookSubjectBn}
                  onChange={(e) => setBookSubjectBn(e.target.value)}
                  placeholder="যেমন: বাংলা / গণিত / বিজ্ঞান"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  ব্যাজ
                </label>
                <input
                  type="text"
                  value={bookBadgeBn}
                  onChange={(e) => setBookBadgeBn(e.target.value)}
                  placeholder="NCTB অনুমোদিত"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  সংস্করণ / শিক্ষাবর্ষ
                </label>
                <input
                  type="text"
                  value={bookEditionBn}
                  onChange={(e) => setBookEditionBn(e.target.value)}
                  placeholder="২০২৬ শিক্ষাবর্ষ"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  পৃষ্ঠা সংখ্যা
                </label>
                <input
                  type="text"
                  value={bookPagesBn}
                  onChange={(e) => setBookPagesBn(e.target.value)}
                  placeholder="১২০ পৃষ্ঠা"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                সংক্ষিপ্ত বিবরণ
              </label>
              <textarea
                rows={2}
                value={bookDescriptionBn}
                onChange={(e) => setBookDescriptionBn(e.target.value)}
                placeholder="বইয়ের মূল বিষয়বস্তু ও অধ্যায় সারসংক্ষেপ..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
              />
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>বই PDF আপলোড বা লিংক (ঐচ্ছিক)</span>
                </label>
                <span className="text-[10px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">
                  সর্বোচ্চ ৫০ MB
                </span>
              </div>

              <input
                ref={bookPdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                disabled={Boolean(uploadingPdf)}
                onChange={(e) => handleBoardPdfUpload('book', e)}
                className="hidden"
              />

              <button
                type="button"
                disabled={Boolean(uploadingPdf)}
                onClick={() => bookPdfInputRef.current?.click()}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700 bg-white dark:bg-[#0D1426] hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingPdf === 'book'
                    ? 'সার্ভারে PDF আপলোড হচ্ছে...'
                    : bookPdfUrl
                    ? 'অন্য PDF আপলোড / প্রতিস্থাপন করুন'
                    : 'ডিভাইস থেকে PDF ফাইল সিলেক্ট করুন'}
                </span>
              </button>

              {uploadError && (
                <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{uploadError}</span>
                </p>
              )}
              {uploadSuccess && (
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{uploadSuccess}</span>
                </p>
              )}

              <input
                type="text"
                value={bookPdfUrl}
                onChange={(e) => setBookPdfUrl(e.target.value)}
                placeholder="অথবা সরাসরি লিংক দিন: https://... বা /uploads/..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500 font-english"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={bookHidden}
                onChange={(e) => setBookHidden(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>এই বইটি শিক্ষার্থীদের থেকে লুকিয়ে রাখুন</span>
            </label>
          </>
        )}

        {target.mode === 'chapter' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  অধ্যায় নম্বর *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={chapterNumber}
                  onChange={(e) => setChapterNumber(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  অধ্যায়ের শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  value={chapterTitleBn}
                  onChange={(e) => setChapterTitleBn(e.target.value)}
                  placeholder="যেমন: বাস্তব সংখ্যা / ধ্বনি ও বর্ণ"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  পৃষ্ঠা রেঞ্জ (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={chapterPagesBn}
                  onChange={(e) => setChapterPagesBn(e.target.value)}
                  placeholder="যেমন: ১-১৬"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  অধ্যায় PDF আপলোড বা লিংক (ঐচ্ছিক)
                </label>
                <input
                  ref={chapterPdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={Boolean(uploadingPdf)}
                  onChange={(e) => handleBoardPdfUpload('chapter', e)}
                  className="hidden"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={chapterPdfUrl}
                    onChange={(e) => setChapterPdfUrl(e.target.value)}
                    placeholder="https://... বা /uploads/..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500 font-english"
                  />
                  <button
                    type="button"
                    disabled={Boolean(uploadingPdf)}
                    onClick={() => chapterPdfInputRef.current?.click()}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                    title="ডিভাইস থেকে PDF আপলোড করুন"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPdf === 'chapter' ? '...' : 'আপলোড'}</span>
                  </button>
                </div>
                {uploadError && (
                  <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{uploadError}</span>
                  </p>
                )}
                {uploadSuccess && (
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <Check className="w-3 h-3 shrink-0" />
                    <span>{uploadSuccess}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                অধ্যায় নোট / মূল আলোচনা (ঐচ্ছিক)
              </label>
              <textarea
                rows={3}
                value={chapterSummaryBn}
                onChange={(e) => setChapterSummaryBn(e.target.value)}
                placeholder="এই অধ্যায়ের গুরুত্বপূর্ণ সূত্র, সারসংক্ষেপ বা পড়ার নির্দেশনা লিখুন..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:bg-white dark:focus:bg-[#131C31] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={chapterHidden}
                onChange={(e) => setChapterHidden(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>এই অধ্যায়টি লুকিয়ে রাখুন</span>
            </label>
          </>
        )}
      </form>
    </UniversalModal>
  );
};
