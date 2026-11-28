import React, { useState } from 'react';
import { AlertTriangle, Trash2, Archive, X, ShieldAlert } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { UniversalModal } from '../common/UniversalModal';

export const DeleteConfirmModal: React.FC = () => {
  const {
    activeDeletingElement,
    deletingImpact,
    closeDeleteModal,
    currentPageContext,
    triggerRefresh,
  } = useAdminEdit();

  const [deleteReason, setDeleteReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  if (!activeDeletingElement) return null;

  const handleDeletePermanently = async () => {
    setIsDeleting(true);
    const success = await cmsService.deleteElement(
      activeDeletingElement.id,
      currentPageContext.pageKey,
      deleteReason || 'Admin deleted permanently'
    );
    setIsDeleting(false);
    if (success) {
      triggerRefresh();
      closeDeleteModal();
    }
  };

  const handleArchive = async () => {
    setIsDeleting(true);
    const updated = {
      ...activeDeletingElement,
      visibility: false,
      status: 'archived' as const,
    };
    const success = await cmsService.saveElement(updated, currentPageContext);
    setIsDeleting(false);
    if (success) {
      triggerRefresh();
      closeDeleteModal();
    }
  };

  const hasChildren = deletingImpact?.hasChildren;

  return (
    <UniversalModal
      isOpen={Boolean(activeDeletingElement)}
      onClose={closeDeleteModal}
      title="সতর্কতা: উপাদান মুছে ফেলা"
      subtitle="গুরুত্বপূর্ণ প্রশাসনিক সিদ্ধান্ত"
      maxWidth="md"
    >
      <div className="space-y-4 text-[#1F2937] dark:text-slate-100">
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-2xl flex items-start gap-3">
          <div className="p-2 bg-rose-100 dark:bg-rose-900/60 text-rose-600 rounded-xl shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-rose-800 dark:text-rose-200">
              আপনি কি নিশ্চিত এটি মুছতে চান?
            </h4>
            <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5 font-medium">
              উপাদান: <span className="font-bold underline">{activeDeletingElement.titleBn}</span>
            </p>
          </div>
        </div>

        {/* Impact Assessment Details */}
        {hasChildren && (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>প্রভাব বিশ্লেষণ (Impact Assessment):</span>
            </div>
            <p className="text-amber-700 dark:text-amber-300">
              এই উপাদানটির সাথে সংযুক্ত রয়েছে:
            </p>
            <ul className="list-disc list-inside space-y-0.5 text-amber-900 dark:text-amber-100 font-semibold pl-1">
              {deletingImpact.childCounts.chapters && (
                <li>{deletingImpact.childCounts.chapters} টি অধ্যায়</li>
              )}
              {deletingImpact.childCounts.questions && (
                <li>{deletingImpact.childCounts.questions} টি প্রশ্ন</li>
              )}
              {deletingImpact.childCounts.notes && (
                <li>{deletingImpact.childCounts.notes} টি নোট / PDF</li>
              )}
              {deletingImpact.childCounts.exams && (
                <li>{deletingImpact.childCounts.exams} টি পরীক্ষা</li>
              )}
            </ul>
            <p className="text-[11px] text-amber-800 dark:text-amber-300 italic pt-1 border-t border-amber-200 dark:border-amber-800">
              স্থায়ীভাবে মুছে ফেলার চেয়ে "আর্কাইভ (লুকানো)" করা অধিক নিরাপদ।
            </p>
          </div>
        )}

        {/* Optional Deletion Reason for Audit Log */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            মুছে ফেলার কারণ (অডিট লগের জন্য - ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            placeholder="যেমন: অপ্রয়োজনীয় ডুপ্লিকেট কন্টেন্ট"
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
          />
        </div>

        {/* Choice Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            disabled={isDeleting}
            onClick={closeDeleteModal}
            className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            বাতিল করুন
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleArchive}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="লুকিয়ে রাখুন যাতে পরে পুনরায় সচল করা যায়"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>আর্কাইভ করুন</span>
            </button>

            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDeletePermanently}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? 'মুছছে...' : 'স্থায়ীভাবে মুছুন'}</span>
            </button>
          </div>
        </div>
      </div>
    </UniversalModal>
  );
};
