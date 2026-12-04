import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Heart,
  Play,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { BookmarkItem, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';

interface BookmarksScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectCourseById?: (courseId: string) => void;
  onSelectClassById?: (classId: string) => void;
}

export const BookmarksScreen: React.FC<BookmarksScreenProps> = ({
  user,
  onNavigate,
  onSelectCourseById,
  onSelectClassById,
}) => {
  const { isEditModeActive } = useEditablePage({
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
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Top Header */}
      <EditableElement
        elementKey="bookmarks_header"
        titleBn="বুকমার্ক হেডার ও স্ট্যাটাস"
        type="header"
        initialData={{ titleBn: 'আমার বুকমার্কসমূহ', subtitleBn: 'সংরক্ষিত কনটেন্ট' }}
      >
        <div className="bg-gradient-to-b from-blue-700 to-slate-900 text-white px-4 pt-5 pb-6 rounded-b-3xl shadow-md">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigate('home')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500/30 text-rose-200 px-2 py-0.5 rounded-full">
                  সংরক্ষিত কনটেন্ট
                </span>
                <h1 className="text-lg sm:text-xl font-black text-white">আমার বুকমার্কসমূহ</h1>
              </div>
            </div>

            <div className="p-2.5 bg-white/10 rounded-2xl">
              <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
            </div>
          </div>
        </div>
      </EditableElement>

      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {/* Filter Pills */}
        <EditableElement
          elementKey="bookmarks_filters"
          titleBn="বুকমার্ক ফিল্টার বাটনসমূহ"
          type="structure"
        >
          <div className="flex gap-2 border-b border-slate-200 pb-3 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'সকল বুকমার্ক' },
              { id: 'course', label: 'কোর্সসমূহ' },
              { id: 'class', label: 'ভিডিও ক্লাস' },
              { id: 'note', label: 'হ্যান্ডনোট/PDF' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setFilterType(tab.id as any);
                  setBookmarks(courseService.getBookmarks(tab.id as any));
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  filterType === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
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
        >
          {bookmarks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-3 group"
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
                      <span className="text-[10px] font-bold text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                        {bm.itemType === 'course'
                          ? 'কোর্স'
                          : bm.itemType === 'class'
                          ? 'ক্লাস'
                          : 'হ্যান্ডনোট'}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-800 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {bm.titleBn}
                      </h3>
                      <p className="text-[11px] text-slate-500 truncate">{bm.subtitleBn}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemove(bm)}
                    className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors shrink-0 cursor-pointer"
                    title="বুকমার্ক মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
              <Heart className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-700">কোনো বুকমার্ক সংরক্ষিত নেই</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                পছন্দের কোর্স বা ক্লাসে হার্ট (Heart) আইকনে ক্লিক করে সহজেই এখানে সেভ করে রাখুন।
              </p>
              <button
                onClick={() => onNavigate('courses')}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer"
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
