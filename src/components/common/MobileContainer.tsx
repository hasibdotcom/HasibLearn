import React, { useState } from 'react';
import { Smartphone, Monitor } from 'lucide-react';

interface MobileContainerProps {
  children: React.ReactNode;
  showNav?: boolean;
  isDarkSurface?: boolean;
}

export const MobileContainer: React.FC<MobileContainerProps> = ({
  children,
  showNav = true,
  isDarkSurface = false,
}) => {
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'fluid'>('mobile');

  return (
    <div
      className={`min-h-screen min-h-[100dvh] flex flex-col items-center justify-start antialiased selection:bg-blue-600 selection:text-white ${
        isDarkSurface
          ? 'bg-[#E8F0FE] text-slate-900 dark:bg-[#050B1D] dark:text-slate-100'
          : 'bg-[#E5EBF2] text-[#1F2937] dark:bg-[#08101E] dark:text-slate-100'
      }`}
    >
      {/* Top Device View Toggle Bar (Only visible on wide desktop screens) */}
      <div className="hidden lg:flex items-center justify-between w-full max-w-4xl px-4 py-2 text-xs text-[#64748B] bg-white/95 backdrop-blur-sm border-b border-[#E1E7EE]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#16A875] shadow-[0_0_8px_rgba(22,168,117,0.4)]"></span>
          <span className="font-semibold text-[#1F2937]">Hasib Learn Mobile Preview</span>
          <span className="text-slate-300">|</span>
          <span className="text-[#64748B]">Android App Ready Layout</span>
        </div>

        <div className="flex items-center gap-1 bg-[#FAFBFD] p-0.5 rounded-lg border border-[#E1E7EE]">
          <button
            onClick={() => setDeviceMode('mobile')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              deviceMode === 'mobile'
                ? 'bg-white text-[#3478E5] border border-[#E1E7EE] shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>মোবাইল ভিউ (App)</span>
          </button>
          <button
            onClick={() => setDeviceMode('fluid')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              deviceMode === 'fluid'
                ? 'bg-white text-[#3478E5] border border-[#E1E7EE] shadow-xs'
                : 'text-[#64748B] hover:text-[#1F2937]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>ওয়াইড স্ক্রিন</span>
          </button>
        </div>
      </div>

      {/* Main Container with relative positioning and safe bottom space for global fixed nav */}
      <div
        className={`w-full flex-1 relative transition-all duration-300 ${
          isDarkSurface
            ? 'bg-[#EEF4FF] dark:bg-[#050B1D] lg:border-blue-200/80 dark:lg:border-blue-500/20'
            : 'bg-[#F1F4F8] dark:bg-[#0C1424] lg:border-[#E1E7EE] dark:lg:border-slate-800'
        } ${
          deviceMode === 'mobile'
            ? 'max-w-[440px] my-0 lg:my-4 lg:rounded-3xl lg:shadow-xl lg:shadow-slate-900/5 lg:border overflow-x-clip min-h-screen min-h-[100dvh] lg:min-h-[840px] flex flex-col'
            : 'max-w-3xl my-0 lg:my-4 lg:rounded-2xl lg:shadow-lg lg:shadow-slate-900/5 lg:border overflow-x-clip min-h-screen min-h-[100dvh] flex flex-col'
        }`}
      >
        {children}
      </div>
    </div>
  );
};
