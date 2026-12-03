import React, { useState, useEffect } from 'react';
import { Download, FileText, Trash2, X, ExternalLink, HardDrive, CheckCircle2 } from 'lucide-react';
import { DownloadedItem, settingsService } from '../../../services/settingsService';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface OfflineDownloadsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OfflineDownloadsModal: React.FC<OfflineDownloadsModalProps> = ({ isOpen, onClose }) => {
  const [downloads, setDownloads] = useState<DownloadedItem[]>([]);
  const [activeReading, setActiveReading] = useState<DownloadedItem | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDownloads(settingsService.getDownloads());
      setConfirmClearAll(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDelete = (id: string) => {
    settingsService.removeDownload(id);
    setDownloads(settingsService.getDownloads());
  };

  const handleClearAll = () => {
    settingsService.clearDownloads();
    setDownloads([]);
    setConfirmClearAll(false);
  };

  return (
    <>
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">ডাউনলোডকৃত ফাইলসমূহ</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                অফলাইনে পড়ার জন্য সংরক্ষিত হ্যান্ডনোট ও মেটেরিয়ালস
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-3">
          {downloads.length === 0 ? (
            <EditableElement
              elementKey="offline_downloads_empty_card"
              titleBn="অফলাইন ডাউনলোড খালি নির্দেশনা"
              type="card"
            >
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                  <FileText className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    কোনো অফলাইন ফাইল সংরক্ষিত নেই
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mt-1">
                    নোট বা প্রশ্নব্যাংক পড়ার সময় ডাউনলোড বাটনে ক্লিক করলে সেগুলো এখানে অফলাইন পড়ার জন্য সেভ থাকবে।
                  </p>
                </div>
              </div>
            </EditableElement>
          ) : (
            <div className="space-y-2.5">
              {downloads.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] flex items-center justify-between gap-3 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.title}
                      </h5>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">{item.size}</span>
                        <span>•</span>
                        <span>{new Date(item.downloadedAt).toLocaleDateString('bn-BD')}</span>
                        <span>•</span>
                        <span className="uppercase text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 rounded font-mono">
                          {item.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setActiveReading(item)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
                      title="ফাইল পড়ুন"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/50 dark:bg-[#182238]/50 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            মোট ফাইল: {downloads.length} টি
          </span>
          {downloads.length > 0 && (
            confirmClearAll ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">সব মুছবেন?</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  হ্যাঁ, মুছুন
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  বাতিল
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline font-bold cursor-pointer"
              >
                সব মুছে ফেলুন
              </button>
            )
          )}
        </div>
      </div>
    </AdaptiveModalPortal>

    {/* Nested Reader Preview Modal */}
    <AdaptiveModalPortal
      isOpen={Boolean(activeReading)}
      onClose={() => setActiveReading(null)}
      baseZIndex={110}
      backdropClassName="bg-slate-950/70 backdrop-blur-xs"
    >
      {activeReading && (
        <div className="bg-white dark:bg-[#131C31] w-full max-w-lg max-h-full overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#27354F] pb-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {activeReading.title}
            </h4>
            <button
              type="button"
              onClick={() => setActiveReading(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-[#182238] rounded-xl text-xs space-y-2 text-slate-700 dark:text-slate-300">
            <p className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> অফলাইন মেমোরি থেকে লোড করা হয়েছে
            </p>
            <p>
              এই ফাইলটি অফলাইনে আপনার ডিভাইসে নিরাপদে সংরক্ষিত আছে। ইন্টারনেট সংযোগ না থাকলেও যেকোনো সময় এই রিডার দিয়ে হ্যান্ডনোট ও প্রশ্নাবলি রিভিশন দিতে পারবেন।
            </p>
            <div className="pt-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              ফাইলের আকার: {activeReading.size} | সংরক্ষিত হয়েছে: {new Date(activeReading.downloadedAt).toLocaleString('bn-BD')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveReading(null)}
            className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-colors"
          >
            বন্ধ করুন
          </button>
        </div>
      )}
    </AdaptiveModalPortal>
    </>
  );
};
