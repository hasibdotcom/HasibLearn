import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  labelBn?: string;
  size?: 'sm' | 'md' | 'lg';
  fullHeight?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  labelBn = 'লোড হচ্ছে...',
  size = 'md',
  fullHeight = false,
}) => {
  const sizeMap = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center p-6 ${
        fullHeight ? 'min-h-[300px] flex-1' : ''
      }`}
    >
      <Loader2 className={`${sizeMap[size]} animate-spin text-blue-600 mb-3`} />
      {labelBn && <p className="text-sm font-medium text-slate-600">{labelBn}</p>}
    </div>
  );
};
