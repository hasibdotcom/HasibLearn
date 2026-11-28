import React, { useState, useEffect } from 'react';
import { ArrowUp, ArrowDown, Save, GripVertical, CheckCircle } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { CmsElementConfig } from '../../types/cms';
import { UniversalModal } from '../common/UniversalModal';

export const ReorderModal: React.FC = () => {
  const {
    isReorderModalOpen,
    reorderItemsList,
    closeReorderModal,
    currentPageContext,
    triggerRefresh,
  } = useAdminEdit();

  const [items, setItems] = useState<CmsElementConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isReorderModalOpen) {
      setItems([...reorderItemsList].sort((a, b) => (a.order || 0) - (b.order || 0)));
    }
  }, [isReorderModalOpen, reorderItemsList]);

  if (!isReorderModalOpen) return null;

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setItems(updated);
  };

  const handleSaveOrder = async () => {
    setIsSaving(true);
    const orderedIds = items.map((i) => i.id);
    const success = await cmsService.reorderElements(currentPageContext.pageKey, orderedIds);
    setIsSaving(false);
    if (success) {
      triggerRefresh();
      closeReorderModal();
    }
  };

  return (
    <UniversalModal
      isOpen={isReorderModalOpen}
      onClose={closeReorderModal}
      title="উপাদান সাজান (Reorder Elements)"
      subtitle={`পেজ: ${currentPageContext.pageTitleBn}`}
      maxWidth="md"
    >
      <div className="space-y-3 text-[#1F2937] dark:text-slate-100">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          উপাদানগুলোর অবস্থান উপরে বা নিচে সরিয়ে পছন্দের ক্রমে সাজিয়ে সংরক্ষণ করুন:
        </p>

        <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                  {index + 1}
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                  {item.titleBn}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveItem(index, 'up')}
                  className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 rounded-lg hover:bg-slate-200 cursor-pointer"
                  title="উপরে নিন"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => moveItem(index, 'down')}
                  className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 rounded-lg hover:bg-slate-200 cursor-pointer"
                  title="নিচে নিন"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={closeReorderModal}
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
          >
            বাতিল
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveOrder}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'নতুন ক্রম সংরক্ষণ'}</span>
          </button>
        </div>
      </div>
    </UniversalModal>
  );
};
