import React from 'react';
import { LucideIcon, HelpCircle } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: LucideIcon;
  titleBn: string;
  descriptionBn: string;
  actionLabelBn?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = HelpCircle,
  titleBn,
  descriptionBn,
  actionLabelBn,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-200/80 my-4 shadow-xs">
      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-slate-800 mb-1.5">{titleBn}</h3>
      <p className="text-sm text-slate-500 max-w-xs mb-4 leading-relaxed">{descriptionBn}</p>
      {actionLabelBn && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabelBn}
        </Button>
      )}
    </div>
  );
};
