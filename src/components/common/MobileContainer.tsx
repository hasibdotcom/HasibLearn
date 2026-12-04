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
      className={`relative min-h-screen min-h-[100dvh] flex flex-col items-center justify-start antialiased selection:bg-emerald-600 selection:text-white ${
        isDarkSurface
          ? 'bg-[#E6F7F1] text-slate-900 dark:bg-[#041418] dark:text-slate-100'
          : 'bg-[#E5EBF2] text-[#1F2937] dark:bg-[#08101E] dark:text-slate-100'
      }`}
    >
      {/* Desktop/Laptop Ambient Emerald-Teal Aura Flanking the App Viewport */}
      <div className="hidden lg:block fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-[10%] left-[8%] w-[380px] h-[380px] rounded-full blur-[110px] bg-emerald-400/25 dark:bg-emerald-500/14 animate-blob-1" />
        <div className="absolute bottom-[12%] right-[8%] w-[420px] h-[420px] rounded-full blur-[115px] bg-teal-400/22 dark:bg-[#0A5363]/28 animate-blob-2" />
      </div>

      {/* Top Device View Toggle Bar (Only visible on wide desktop screens) */}
      <div className="hidden lg:flex relative z-10 items-center justify-between w-full max-w-4xl px-4 py-2 text-xs text-[#64748B] bg-white/95 dark:bg-[#0D1520]/90 backdrop-blur-sm border-b border-[#E1E7EE] dark:border-slate-800 rounded-b-xl">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#1F2937] dark:text-slate-100">Hasib Learn Mobile Preview</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-[#64748B] dark:text-slate-400">Android App Ready Layout</span>
        </div>

        <div className="flex items-center gap-1 bg-[#FAFBFD] dark:bg-slate-900 p-0.5 rounded-lg border border-[#E1E7EE] dark:border-slate-700">
          <button
            onClick={() => setDeviceMode('mobile')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              deviceMode === 'mobile'
                ? 'bg-white dark:bg-slate-800 text-[#059669] dark:text-emerald-400 border border-[#E1E7EE] dark:border-slate-600 shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#1F2937] dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>মোবাইল ভিউ (App)</span>
          </button>
          <button
            onClick={() => setDeviceMode('fluid')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              deviceMode === 'fluid'
                ? 'bg-white dark:bg-slate-800 text-[#059669] dark:text-emerald-400 border border-[#E1E7EE] dark:border-slate-600 shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#1F2937] dark:hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>ওয়াইড স্ক্রিন</span>
          </button>
        </div>
      </div>

      {/* Main Container with relative positioning and safe bottom space for global fixed nav */}
      <div
        className={`w-full flex-1 relative z-10 transition-all duration-300 ${
          isDarkSurface
            ? 'bg-[#F2FBF8] dark:bg-[#041418] lg:border-emerald-200/80 dark:lg:border-emerald-500/20'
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
