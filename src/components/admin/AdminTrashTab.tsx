import React, { useState, useEffect } from 'react';
import {
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RotateCcw,
  Shield,
  Search,
  Filter,
  Check,
  X,
  Lock,
} from 'lucide-react';
import { TrashItem, UserProfile } from '../../types';
import { trashService } from '../../services/trashService';
import { questionBankService } from '../../services/questionBankService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { PremiumSelect } from '../common/PremiumSelect';

interface AdminTrashTabProps {
  user: UserProfile | null;
}

export const AdminTrashTab: React.FC<AdminTrashTabProps> = ({ user }) => {
  const isOwner = teamPermissionService.isOwner(user);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const refreshList = () => {
    setTrashItems(trashService.getTrashItems());
  };

  useEffect(() => {
    refreshList();
    const unsub = trashService.subscribe(refreshList);
    return () => unsub();
  }, []);

  const handleRestore = async (item: TrashItem) => {
    if (!user) return;
    try {
      // If question, restore in question bank
      if (item.contentType === 'question' && item.originalData) {
        questionBankService.addQuestion(
          {
            ...item.originalData,
            status: 'draft', // restored as draft safely
          },
          user.role || 'admin',
          user.name || 'Admin'
        );
      }

      await trashService.restoreItem(item.id, user);
      setActionSuccess(`"${item.titleBn}" সফলভাবে ট্র্যাশ থেকে পুনরুদ্ধার করা হয়েছে।`);
    } catch (err: any) {
      setActionError(err.message || 'রিস্টোর করতে সমস্যা হয়েছে।');
    }
  };

  const handlePermanentDelete = async (item: TrashItem) => {
    if (!user) return;
    if (!isOwner) {
      setActionError('স্থায়ীভাবে ডিলিট করার অধিকার শুধুমাত্র প্রধান ওনার (Owner)-এর রয়েছে।');
      return;
    }

    if (
      !window.confirm(
        `সতর্কতা: আপনি কি নিশ্চিত যে "${item.titleBn}" স্থায়ীভাবে মুছে ফেলতে চান? এটি আর কখনোই পুনরুদ্ধার করা যাবে না!`
      )
    ) {
      return;
    }

    try {
      await trashService.permanentlyDeleteItem(item.id, user);
      setActionSuccess(`আইটেমটি স্থায়ীভাবে মুছে ফেলা হয়েছে।`);
    } catch (err: any) {
      setActionError(err.message || 'স্থায়ী অপসারণ ব্যর্থ হয়েছে।');
    }
  };

  const handleEmptyAllTrash = async () => {
    if (!user) return;
    if (!isOwner) {
      setActionError('সম্পূর্ণ রিসাইকেল বিন খালি করার ক্ষমতা শুধুমাত্র Owner-এর রয়েছে।');
      return;
    }

    if (
      !window.confirm(
        'চরম সতর্কতা: আপনি রিসাইকেল বিনের সকল ডাটা স্থায়ীভাবে ধ্বংস করতে যাচ্ছেন। আপনি কি নিশ্চিত?'
      )
    ) {
      return;
    }

    try {
      await trashService.emptyTrash(user);
      setActionSuccess('রিসাইকেল বিন সফলভাবে সম্পূর্ণ খালি করা হয়েছে।');
    } catch (err: any) {
      setActionError(err.message || 'ট্র্যাশ খালি করতে সমস্যা হয়েছে।');
    }
  };

  const filteredItems = trashItems.filter((item) => {
    if (filterType !== 'all' && item.contentType !== filterType) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (item.titleBn || '').toLowerCase().includes(q);
      const matchUser = (item.deletedByUserName || '').toLowerCase().includes(q);
      if (!matchTitle && !matchUser) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5 text-slate-500" />
              RECYCLE BIN & TRASH
            </span>
            <span className="text-xs text-slate-500">
              মোট ট্র্যাশ আইটেম: {trashItems.length}টি
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            রিসাইকেল বিন ও সফট ডিলিট রিস্টোর সেন্টার
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            ভুলবশত মুছে ফেলা প্রশ্ন, ভিডিও বা নোট সহজে রিস্টোর করুন। স্থায়ী ডিলিট শুধুমাত্র ওনার-অনুমোদিত।
          </p>
        </div>

        {isOwner && trashItems.length > 0 && (
          <button
            onClick={handleEmptyAllTrash}
            className="w-full sm:w-auto px-4 py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>সম্পূর্ণ ট্র্যাশ খালি করুন (Owner)</span>
          </button>
        )}
      </div>

      {/* Action Messages */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1">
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
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="মুছে ফেলা কন্টেন্টের শিরোনাম বা ব্যবহারকারীর নাম দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        <div className="w-full sm:w-56 shrink-0">
          <PremiumSelect
            title="কন্টেন্ট ফিল্টার"
            value={filterType}
            onChange={(val) => setFilterType(String(val))}
            options={[
              { value: 'all', label: 'সকল কন্টেন্ট টাইপ' },
              { value: 'question', label: 'প্রশ্ন (Questions)' },
              { value: 'video', label: 'ভিডিও ক্লাস (Videos)' },
              { value: 'note', label: 'নোট ও শিট (Notes)' },
              { value: 'exam', label: 'মডেল টেস্ট (Exams)' },
              { value: 'subject', label: 'বিষয় (Subjects)' },
            ]}
            size="sm"
            searchable={false}
          />
        </div>
      </div>

      {/* Trash List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {filteredItems.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-slate-500 text-xs sm:text-sm">
            রিসাইকেল বিন সম্পূর্ণ পরিষ্কার। কোনো মুছে ফেলা আইটেম নেই।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="text-[9px] sm:text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-bold uppercase shrink-0">
                      {item.contentType}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white break-words">
                      {item.titleBn}
                    </span>
                  </div>

                  <div className="text-[10px] sm:text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                    <span>মুছেছেন: <strong className="text-slate-700 dark:text-slate-300">{item.deletedByUserName}</strong></span>
                    <span>•</span>
                    <span>সময়: {new Date(item.deletedAt).toLocaleString('bn-BD')}</span>
                    {item.reason && (
                      <>
                        <span>•</span>
                        <span className="italic text-slate-400">কারণ: {item.reason}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleRestore(item)}
                    className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 active:scale-95 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>পুনরুদ্ধার</span>
                  </button>

                  {isOwner ? (
                    <button
                      onClick={() => handlePermanentDelete(item)}
                      title="স্থায়ীভাবে মুছুন (Owner Only)"
                      className="flex-1 sm:flex-none px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 active:scale-95 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>স্থায়ী ডিলিট</span>
                    </button>
                  ) : (
                    <span
                      title="স্থায়ী ডিলিট করার অধিকার শুধুমাত্র Owner-এর রয়েছে"
                      className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-xl text-xs font-medium flex items-center gap-1 cursor-not-allowed"
                    >
                      <Lock className="w-3 h-3" />
                      Owner Only
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
