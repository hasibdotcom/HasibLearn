import React from 'react';
import { Eye, ShieldCheck, GraduationCap, BookOpen, ArrowLeft } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { ScreenType } from '../../types';

interface AdminModePreviewBannerProps {
  onNavigate?: (screen: ScreenType) => void;
}

export const AdminModePreviewBanner: React.FC<AdminModePreviewBannerProps> = ({ onNavigate }) => {
  const { isRealAdmin, isPreviewMode, previewMode, setPreviewMode } = useAdminEdit();

  if (!isRealAdmin || !isPreviewMode) return null;

  const isTeacherPreview = previewMode === 'teacher';

  const handleReturnAdmin = () => {
    setPreviewMode('admin');
    onNavigate?.('admin_panel');
  };

  const handleSwitchPreview = (target: 'student' | 'teacher') => {
    setPreviewMode(target);
    onNavigate?.(target === 'teacher' ? 'teacher_dashboard' : 'home');
  };

  return (
    <div className="fixed bottom-20 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-xl pointer-events-auto">
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl px-3.5 py-2.5 shadow-2xl border border-amber-400/40 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            isTeacherPreview ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
          }`}>
            {isTeacherPreview ? <BookOpen className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px] font-black text-amber-300 truncate">
                {isTeacherPreview ? 'Teacher Mode Preview' : 'Student Mode Preview'}
              </span>
            </div>
            <p className="text-[10px] text-slate-300 font-medium truncate">
              Preview Mode চলছে — কোনো পরিবর্তন করা যাবে না
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSwitchPreview(isTeacherPreview ? 'student' : 'teacher')}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-200 transition-colors"
          >
            {isTeacherPreview ? 'Student View' : 'Teacher View'}
          </button>
          <button
            type="button"
            onClick={handleReturnAdmin}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin Mode-এ ফিরুন</span>
          </button>
        </div>
      </div>
    </div>
  );
};
