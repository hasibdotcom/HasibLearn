import React from 'react';
import { LucideIcon, Sparkles } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: LucideIcon;
  titleBn?: string;
  descriptionBn?: string;
  actionLabelBn?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Sparkles,
  titleBn = 'শিগগিরই নতুন প্রশ্ন যুক্ত হচ্ছে!',
  descriptionBn = 'আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী ও একাডেমিক টিম এই অংশের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে নিয়মিত প্রশ্ন ও সমাধান পেয়ে যাবেন!',
  actionLabelBn,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100 dark:border-[#27354F] my-4 shadow-xs">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1.5">{titleBn}</h3>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-4 leading-relaxed">{descriptionBn}</p>
      {actionLabelBn && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabelBn}
        </Button>
      )}
    </div>
  );
};
