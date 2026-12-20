import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Upload,
  Save,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  FileUp,
  Link,
  BookOpen,
  Eye,
  Lock,
  LockOpen,
} from 'lucide-react';
import { UniversalModal } from '../../common/UniversalModal';
import { AutoPositionSelect } from '../../common/AutoPositionSelect';
import { NoteItem, UserProfile } from '../../../types';
import { subjectsData } from '../../../data/mockData';
import { safeApiFetch } from '../../../services/apiConfig';

interface AdminPdfEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  noteItem?: Partial<NoteItem> | null;
  onSave: (note: Partial<NoteItem>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  currentUser?: UserProfile;
}

export const AdminPdfEditorModal: React.FC<AdminPdfEditorModalProps> = ({
  isOpen,
  onClose,
  noteItem,
  onSave,
  onDelete,
}) => {
  const [formData, setFormData] = useState<Partial<NoteItem>>({
    titleBn: '',
    subjectId: 'all',
    subjectNameBn: 'বাংলা',
    authorBn: 'হাসিব লার্ন একাডেমি',
    summaryBn: '',
    pagesCount: 12,
    fileSize: '২.৫ MB',
    readTimeMinutes: 15,
    pdfDownloadUrl: '',
  });

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [isLocked, setIsLocked] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [tags, setTags] = useState('');
  const [uploadSuccessName, setUploadSuccessName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setErrorMessage(null);
    setConfirmDelete(false);
    if (noteItem) {
      setFormData({
        ...noteItem,
        authorBn: noteItem.authorBn || 'হাসিব লার্ন একাডেমি',
        pagesCount: noteItem.pagesCount || 10,
        fileSize: noteItem.fileSize || '২.০ MB',
        readTimeMinutes: noteItem.readTimeMinutes || 15,
        pdfDownloadUrl: noteItem.pdfDownloadUrl || '',
      });
      setStatus((noteItem as any).status || 'published');
      setIsLocked((noteItem as any).isLocked || false);
      setIsFeatured((noteItem as any).isFeatured || false);
      setTags(Array.isArray((noteItem as any).tags) ? (noteItem as any).tags.join(', ') : '');
    } else {
      setFormData({
        titleBn: '',
        subjectId: 'bengali',
        subjectNameBn: 'বাংলা ভাষা ও সাহিত্য',
        authorBn: 'হাসিব লার্ন একাডেমি',
        summaryBn: '',
        pagesCount: 10,
        fileSize: '২.০ MB',
        readTimeMinutes: 15,
        pdfDownloadUrl: '',
      });
      setStatus('published');
      setIsLocked(false);
      setIsFeatured(false);
      setTags('');
    }
    setUploadSuccessName(null);
  }, [noteItem, isOpen]);

  // Handle local file upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMessage(null);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('শুধুমাত্র PDF ফরম্যাটের ফাইল আপলোড করা যাবে।');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage('ফাইলের আকার সর্বোচ্চ ৫০ মেগাবাইটের বেশি হতে পারবে না।');
      return;
    }

    setIsUploading(true);
    setUploadProgress(20);

    try {
      const reader = new FileReader();
      reader.onerror = () => {
        setIsUploading(false);
        setUploadProgress(null);
        setErrorMessage('ফাইল পড়তে সমস্যা হয়েছে।');
      };
      reader.onload = async () => {
        setUploadProgress(60);
        const base64Data = reader.result as string;

        try {
          const res = await safeApiFetch('/api/admin/universal-formats/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            timeoutMs: 120000,
            body: JSON.stringify({
              fileName: file.name,
              fileData: base64Data,
              fileType: 'pdf',
              replaceUrl: formData.pdfDownloadUrl || undefined,
            }),
          });

          if (res && res.ok && res.data?.url) {
            setUploadProgress(100);
            const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
            setFormData((prev) => ({
              ...prev,
              pdfDownloadUrl: res.data.url,
              fileSize: `${sizeInMb} MB`,
              titleBn: prev.titleBn || file.name.replace(/\.[^/.]+$/, ''),
            }));
            setUploadSuccessName(file.name);
          } else {
            throw new Error(res?.data?.error || 'সার্ভারে আপলোড ব্যর্থ হয়েছে');
          }
        } catch (err: any) {
          setErrorMessage('ফাইল আপলোড ত্রুটি: ' + (err?.message || 'নেটওয়ার্ক সমস্যা'));
        } finally {
          setIsUploading(false);
          setUploadProgress(null);
        }
      };

      reader.readAsDataURL(file);
    } catch (e: any) {
      setIsUploading(false);
      setUploadProgress(null);
      setErrorMessage('ফাইল প্রসেসিং ত্রুটি: ' + (e?.message || 'সমস্যা হয়েছে'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!formData.titleBn?.trim()) {
      setErrorMessage('নোট বা হ্যান্ডনোটের শিরোনাম লিখুন।');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        ...formData,
        status,
        isLocked,
        isFeatured,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      } as any);
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  const isEditing = Boolean(noteItem?.id);

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'হ্যান্ডনোট ও PDF সম্পাদনা' : 'নতুন PDF আপলোড ও প্রকাশ'}
      subtitle="বাস্তব ফাইল আপলোড, মেটাডাটা, পৃষ্ঠা সংখ্যা ও অ্যাক্সেস নিয়ন্ত্রণ"
      badge="PDF সেন্টার"
      themeColor="blue"
      maxWidth="lg"
      icon={<FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
      footer={
        <div className="flex items-center justify-between w-full gap-2 flex-wrap">
          {isEditing && onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(noteItem!.id!);
                    setConfirmDelete(false);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  নিশ্চিত মুছুন
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 cursor-pointer"
                >
                  বাতিল
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>মুছে ফেলুন</span>
              </button>
            )
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={isSaving || isUploading}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ ও প্রকাশ'}</span>
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 font-hind text-slate-800 dark:text-slate-100">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{errorMessage}</span>
          </div>
        )}

        {/* PDF File Upload Section */}
        <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>PDF ফাইল আপলোড বা প্রতিস্থাপন (Replace PDF)</span>
            </label>
            <span className="text-[10px] text-blue-700/80 font-semibold">সর্বোচ্চ ৫০ MB</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-4 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-700 bg-white/80 dark:bg-slate-900/60 hover:bg-blue-50/50 transition-colors text-center cursor-pointer space-y-1.5"
          >
            <FileUp className="w-6 h-6 text-blue-500 mx-auto" />
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {uploadSuccessName ? (
                <span className="text-emerald-600 font-extrabold">✓ {uploadSuccessName}</span>
              ) : formData.pdfDownloadUrl ? (
                <span className="text-blue-600">ফাইল সংরক্ষিত রয়েছে (ক্লিক করে পরিবর্তন করুন)</span>
              ) : (
                'ডিভাইস থেকে PDF ফাইল সিলেক্ট করতে ক্লিক করুন'
              )}
            </p>
            <p className="text-[10px] text-slate-400">
              PDF আপলোড হলে ফাইল সাইজ স্বয়ংক্রিয়ভাবে ডিটেক্ট হবে
            </p>
          </div>

          {isUploading && (
            <div className="space-y-1 animate-in fade-in">
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress || 30}%` }}
                />
              </div>
              <p className="text-[10px] text-blue-600 font-semibold text-center">
                ফাইল সার্ভারে আপলোড হচ্ছে... {uploadProgress}%
              </p>
            </div>
          )}

          {formData.pdfDownloadUrl && (
            <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 bg-white/90 dark:bg-slate-900 p-2 rounded-lg border border-blue-200/60 truncate">
              <Link className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate flex-1 font-mono">{formData.pdfDownloadUrl}</span>
              <span className="font-bold text-blue-700 shrink-0">{formData.fileSize}</span>
            </div>
          )}
        </div>

        {/* Title */}
        <div>
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
            হ্যান্ডনোটের বাংলা শিরোনাম *
          </label>
          <input
            type="text"
            required
            value={formData.titleBn || ''}
            onChange={(e) => setFormData({ ...formData, titleBn: e.target.value })}
            placeholder="যেমন: ৪৬তম বিসিএস বাংলা ব্যাকরণ পূর্ণাঙ্গ শিট"
            className="w-full p-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Subject & Author */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
              বিষয় (Subject)
            </label>
            <AutoPositionSelect
              value={formData.subjectId || 'all'}
              onChange={(subId) => {
                const matched = subjectsData.find((s) => s.id === subId);
                setFormData({
                  ...formData,
                  subjectId: subId,
                  subjectNameBn: matched?.nameBn || 'সাধারণ প্রস্তুতি',
                });
              }}
              searchable
              options={[
                { value: 'all', label: 'সাধারণ প্রস্তুতি' },
                ...subjectsData.map((sub) => ({ value: sub.id, label: sub.nameBn })),
              ]}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
              ariaLabel="বিষয় (Subject)"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
              লেখক / শিক্ষক (Author)
            </label>
            <input
              type="text"
              value={formData.authorBn || ''}
              onChange={(e) => setFormData({ ...formData, authorBn: e.target.value })}
              placeholder="হাসিব লার্ন একাডেমি"
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
        </div>

        {/* Description / Summary */}
        <div>
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
            সংক্ষিপ্ত বিবরণ ও আলোচ্য বিষয়
          </label>
          <textarea
            rows={2}
            value={formData.summaryBn || ''}
            onChange={(e) => setFormData({ ...formData, summaryBn: e.target.value })}
            placeholder="এই হ্যান্ডনোটে যেসকল বিষয় অন্তর্ভুক্ত রয়েছে..."
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs leading-relaxed"
          />
        </div>

        {/* Stats: Pages, File Size, Read Time */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">মোট পৃষ্ঠা</label>
            <input
              type="number"
              value={formData.pagesCount || 10}
              onChange={(e) => setFormData({ ...formData, pagesCount: Number(e.target.value) })}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-bold text-center"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">ফাইল সাইজ</label>
            <input
              type="text"
              value={formData.fileSize || '২.০ MB'}
              onChange={(e) => setFormData({ ...formData, fileSize: e.target.value })}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-bold text-center"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">পড়ার সময় (মিনিট)</label>
            <input
              type="number"
              value={formData.readTimeMinutes || 15}
              onChange={(e) => setFormData({ ...formData, readTimeMinutes: Number(e.target.value) })}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-bold text-center"
            />
          </div>
        </div>

        {/* Status, Locking & Featured Flags */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">স্ট্যাটাস</label>
            <AutoPositionSelect
              value={status}
              onChange={(val) => setStatus(val as any)}
              options={[
                { value: 'published', label: 'উন্মুক্ত' },
                { value: 'draft', label: 'ড্রাফট' },
              ]}
              className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              ariaLabel="স্ট্যাটাস"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">অ্যাক্সেস</label>
            <AutoPositionSelect
              value={isLocked ? 'locked' : 'free'}
              onChange={(val) => setIsLocked(val === 'locked')}
              options={[
                { value: 'free', label: 'ফ্রি (Free)' },
                { value: 'locked', label: 'প্রিমিয়াম' },
              ]}
              className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              ariaLabel="অ্যাক্সেস"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">ফিচার্ড নোট</label>
            <AutoPositionSelect
              value={isFeatured ? 'yes' : 'no'}
              onChange={(val) => setIsFeatured(val === 'yes')}
              options={[
                { value: 'no', label: 'সাধারণ' },
                { value: 'yes', label: 'ফিচার্ড ⭐' },
              ]}
              className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              ariaLabel="ফিচার্ড নোট"
            />
          </div>
        </div>
      </form>
    </UniversalModal>
  );
};
