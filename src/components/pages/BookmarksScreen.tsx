import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Heart,
  Trash2,
  Video,
} from 'lucide-react';
import { BookmarkItem, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface BookmarksScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectCourseById?: (courseId: string) => void;
  onSelectClassById?: (classId: string) => void;
}

export const BookmarksScreen: React.FC<BookmarksScreenProps> = ({
  onNavigate,
  onSelectCourseById,
  onSelectClassById,
}) => {
  useEditablePage({
    pageKey: 'bookmarks',
    pageTitleBn: 'বুকমার্ক ও সংরক্ষিত তালিকা',
    pageType: 'bookmarks',
  });

  const [filterType, setFilterType] = useState<'all' | 'course' | 'class' | 'note'>('all');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(
    courseService.getBookmarks(filterType)
  );

  const handleRemove = (item: BookmarkItem) => {
    courseService.toggleBookmark(item.itemType, item.itemId, item.titleBn);
    setBookmarks(courseService.getBookmarks(filterType));
  };

  const handleItemClick = (item: BookmarkItem) => {
    if (item.itemType === 'course') {
      if (onSelectCourseById) onSelectCourseById(item.itemId);
      else onNavigate('courses');
    } else if (item.itemType === 'class') {
      if (onSelectClassById) onSelectClassById(item.itemId);
      else onNavigate('courses');
    } else if (item.itemType === 'note') {
      onNavigate('notes');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] pb-28 transition-colors">
      {/* Top Header */}
      <EditableElement
        elementKey="bookmarks_header"
        titleBn="বুকমার্ক হেডার ও স্ট্যাটাস"
        type="header"
        initialData={{ titleBn: 'আমার বুকমার্কসমূহ', subtitleBn: 'সংরক্ষিত কনটেন্ট' }}
        disableDirectClick
      >
        <div className="bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900 text-white px-4 pt-5 pb-6 rounded-b-3xl shadow-md">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-10 h-10 bg-white/12 hover:bg-white/22 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-white/15"
              >
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-200">
                  সংরক্ষিত কনটেন্ট
                </p>
                <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  আমার বুকমার্কসমূহ
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <AdminQuickEditToggle tone="dark" compact />
              <div className="w-10 h-10 bg-white/12 rounded-2xl flex items-center justify-center border border-white/15">
                <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
              </div>
            </div>
          </div>
        </div>
      </EditableElement>

      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {/* Filter Tabs */}
        <EditableElement
          elementKey="bookmarks_filters"
          titleBn="বুকমার্ক ফিল্টার বাটনসমূহ"
          type="structure"
          disableDirectClick
        >
          <div className="flex gap-2 border-b border-slate-200/80 dark:border-[#212D46] pb-3 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'সকল বুকমার্ক' },
              { id: 'course', label: 'কোর্সসমূহ' },
              { id: 'class', label: 'ভিডিও ক্লাস' },
              { id: 'note', label: 'হ্যান্ডনোট/PDF' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterType(tab.id as any);
                  setBookmarks(courseService.getBookmarks(tab.id as any));
                }}
                className={`min-h-[38px] px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  filterType === tab.id
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#131C31] border border-slate-200/85 dark:border-[#27354F] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1D2842]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </EditableElement>

        {/* Bookmarks List */}
        <EditableElement
          elementKey="bookmarks_list"
          titleBn="সংরক্ষিত বুকমার্ক তালিকা"
          type="card"
          disableDirectClick
        >
          {bookmarks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              {bookmarks.map((bm, idx) => (
                <motion.div
                  key={bm.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24) }}
                  className="bg-white dark:bg-[#131C31] rounded-2xl p-4 border border-slate-200/85 dark:border-[#27354F] shadow-2xs hover:shadow-md hover:border-blue-400/70 dark:hover:border-blue-500/60 transition-all flex items-center justify-between gap-3 group"
                >
                  <div
                    onClick={() => handleItemClick(bm)}
                    className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 overflow-hidden">
                      {bm.thumbnailUrl ? (
                        <img src={bm.thumbnailUrl} alt={bm.titleBn} className="w-full h-full object-cover" />
                      ) : bm.itemType === 'course' ? (
                        <BookOpen className="w-6 h-6" />
                      ) : bm.itemType === 'class' ? (
                        <Video className="w-6 h-6" />
                      ) : (
                        <FileText className="w-6 h-6" />
                      )}
                    </div>

                    <div className="space-y-0.5 flex-1 min-w-0">
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        {bm.itemType === 'course'
                          ? 'কোর্স'
                          : bm.itemType === 'class'
                          ? 'ক্লাস'
                          : 'হ্যান্ডনোট'}
                      </span>
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {bm.titleBn}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {bm.subtitleBn}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(bm)}
                    className="w-10 h-10 flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors shrink-0 cursor-pointer"
                    title="বুকমার্ক মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#131C31] rounded-3xl p-10 border border-slate-200 dark:border-[#27354F] text-center space-y-3">
              <Heart className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-700 dark:text-slate-200">
                কোনো বুকমার্ক সংরক্ষিত নেই
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                পছন্দের কোর্স বা ক্লাসে হার্ট (Heart) আইকনে ক্লিক করে সহজেই এখানে সেভ করে রাখুন।
              </p>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="min-h-[40px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                কোর্স এক্সপ্লোর করুন
              </button>
            </div>
          )}
        </EditableElement>
      </div>
    </div>
  );
};
