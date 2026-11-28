import React, { useState, useEffect } from 'react';
import { History, RotateCcw, Clock, User, CheckCircle, Shield } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { CmsVersionHistory } from '../../types/cms';
import { UniversalModal } from '../common/UniversalModal';

export const VersionHistoryModal: React.FC = () => {
  const {
    isHistoryModalOpen,
    closeHistoryModal,
    currentPageContext,
    triggerRefresh,
  } = useAdminEdit();

  const [historyList, setHistoryList] = useState<CmsVersionHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isHistoryModalOpen) {
      loadHistory();
    }
  }, [isHistoryModalOpen, currentPageContext.pageKey]);

  const loadHistory = async () => {
    setIsLoading(true);
    setSuccessMsg(null);
    const data = await cmsService.getVersionHistory(currentPageContext.pageKey);
    setHistoryList(data);
    setIsLoading(false);
  };

  if (!isHistoryModalOpen) return null;

  const handleRestore = async (historyId: string) => {
    setRestoringId(historyId);
    const success = await cmsService.restoreVersion(historyId, currentPageContext.pageKey);
    setRestoringId(null);
    if (success) {
      setSuccessMsg('পূর্ববর্তী সংস্করণ সফলভাবে রিস্টোর করা হয়েছে!');
      triggerRefresh();
      setTimeout(() => {
        closeHistoryModal();
      }, 1200);
    }
  };

  return (
    <UniversalModal
      isOpen={isHistoryModalOpen}
      onClose={closeHistoryModal}
      title="সংস্করণ ইতিহাস ও রোলব্যাক (Version History)"
      subtitle={`পেজ: ${currentPageContext.pageTitleBn}`}
      maxWidth="lg"
    >
      <div className="space-y-3 text-[#1F2937] dark:text-slate-100">
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-8 text-xs text-slate-500">
            ইতিহাস লোড হচ্ছে...
          </div>
        ) : historyList.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 space-y-2">
            <History className="w-8 h-8 text-slate-400 mx-auto" />
            <p>এই পেজের জন্য এখনও কোনো পূর্ববর্তী স্ন্যাপশট সংরক্ষিত নেই।</p>
            <p className="text-[11px] text-slate-400">
              এডিট মোডে পরিবর্তন সেভ করার সাথে সাথে স্বয়ংক্রিয়ভাবে স্ন্যাপশট যুক্ত হবে।
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {historyList.map((item, index) => (
              <div
                key={item.id}
                className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded text-[10px]">
                      ভার্সন #{item.versionNumber || historyList.length - index}
                    </span>
                    <span className="truncate">{item.summary || 'কনটেন্ট আপডেট'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(item.createdAt).toLocaleString('bn-BD')}</span>
                    {item.adminEmail && (
                      <span className="hidden sm:inline">| {item.adminEmail}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={restoringId === item.id}
                  onClick={() => handleRestore(item.id)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-700 hover:bg-blue-50 text-blue-600 dark:text-blue-300 border border-slate-200 dark:border-slate-600 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{restoringId === item.id ? 'রিস্টোর হচ্ছে...' : 'রোলব্যাক'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </UniversalModal>
  );
};
