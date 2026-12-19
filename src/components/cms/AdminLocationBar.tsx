import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Link2,
} from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  AdminLocationState,
  buildAdminLocationComponentPath,
  buildAdminLocationLabelBn,
  buildAdminLocationUrl,
  buildAiStudioLocationSnippet,
  copyTextReliably,
} from '../../utils/adminLocationLink';

interface AdminLocationBarProps {
  location: AdminLocationState;
  className?: string;
}

/**
 * Permanent, slim, always-visible Admin-only Location Link bar.
 * Displays the exact permanent URL for the current page/section with a one-tap Copy button
 * (plus an optional expandable AI Studio detail card). Strictly hidden from non-admin users.
 */
export const AdminLocationBar: React.FC<AdminLocationBarProps> = ({
  location,
  className = '',
}) => {
  const { isRealAdmin, currentPageContext } = useAdminEdit();
  const barRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const aiCopyTimerRef = useRef<number | null>(null);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedAi, setCopiedAi] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const mergedLocation = useMemo<AdminLocationState>(() => {
    const resolvedPageKey =
      location.pageKey ||
      (currentPageContext?.pageKey && currentPageContext.pageKey !== 'home'
        ? currentPageContext.pageKey
        : location.screen === 'home'
        ? 'home'
        : currentPageContext?.pageKey || location.screen);

    return {
      ...location,
      pageKey: resolvedPageKey,
      pageTitleBn: location.pageTitleBn || currentPageContext?.pageTitleBn,
    };
  }, [
    location.screen,
    location.pageKey,
    location.pageTitleBn,
    location.categoryHubContext?.sectionType,
    location.categoryHubContext?.categoryId,
    location.categoryHubContext?.categoryTitle,
    location.subjectId,
    location.subjectNameBn,
    location.syllabusLevelId,
    location.noteSubjectId,
    location.courseId,
    location.classId,
    location.liveClassId,
    location.examId,
    location.visualCmsPageKey,
    location.adminModule,
    location.adminSubTab,
    currentPageContext?.pageKey,
    currentPageContext?.pageTitleBn,
  ]);

  const permanentUrl = useMemo(
    () => buildAdminLocationUrl(mergedLocation),
    [mergedLocation]
  );

  const locationLabel = useMemo(
    () => buildAdminLocationLabelBn(mergedLocation),
    [mergedLocation]
  );

  const componentPath = useMemo(
    () => buildAdminLocationComponentPath(mergedLocation),
    [mergedLocation]
  );

  // Sync the live bar height into a CSS variable so sticky Headers sit seamlessly below it.
  useLayoutEffect(() => {
    if (!isRealAdmin || typeof document === 'undefined') return;
    const el = barRef.current;
    const applyHeight = () => {
      const h = el ? Math.ceil(el.getBoundingClientRect().height) : 0;
      document.documentElement.style.setProperty('--hl-admin-loc-bar-h', `${h}px`);
    };
    applyHeight();

    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(applyHeight);
      ro.observe(el);
    }
    window.addEventListener('resize', applyHeight);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', applyHeight);
      document.documentElement.style.setProperty('--hl-admin-loc-bar-h', '0px');
    };
  }, [isRealAdmin]);

  // Keep the browser address bar synchronized with the current permanent admin location link.
  useEffect(() => {
    if (!isRealAdmin || typeof window === 'undefined') return;
    try {
      const currentHref = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      if (currentHref !== permanentUrl) {
        window.history.replaceState(window.history.state, '', permanentUrl);
      }
    } catch {
      // Sandboxed iframe safe
    }
  }, [isRealAdmin, permanentUrl]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (aiCopyTimerRef.current) window.clearTimeout(aiCopyTimerRef.current);
    };
  }, []);

  // Strictly Admin-only: never render or expose links to non-admin users.
  if (!isRealAdmin) {
    return null;
  }

  const handleCopyUrl = async () => {
    const ok = await copyTextReliably(permanentUrl);
    if (ok) {
      setCopiedUrl(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleCopyForAi = async () => {
    const snippet = buildAiStudioLocationSnippet(mergedLocation, permanentUrl);
    const ok = await copyTextReliably(snippet);
    if (ok) {
      setCopiedAi(true);
      if (aiCopyTimerRef.current) window.clearTimeout(aiCopyTimerRef.current);
      aiCopyTimerRef.current = window.setTimeout(() => setCopiedAi(false), 2200);
    }
  };

  return (
    <div
      ref={barRef}
      className={`sticky top-0 z-[65] w-full shrink-0 bg-[#071522]/98 text-slate-100 border-b border-emerald-500/35 shadow-[0_2px_10px_rgba(2,6,23,0.35)] backdrop-blur-md ${className}`}
      style={{
        paddingTop: 'var(--hl-safe-top, env(safe-area-inset-top, 0px))',
      }}
      role="region"
      aria-label="অ্যাডমিন স্থায়ী লোকেশন লিংক"
    >
      {/* Slim Always-Visible Bar */}
      <div className="w-full px-2 sm:px-3 py-1.5 flex items-center gap-1.5 sm:gap-2 min-h-[34px]">
        {/* Expandable Location Label Toggle */}
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer transition-colors"
          title={`লোকেশন বিস্তারিত: ${locationLabel}`}
          aria-expanded={showDetails}
        >
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="max-w-[78px] sm:max-w-[140px] truncate">{locationLabel}</span>
          {showDetails ? (
            <ChevronUp className="w-3 h-3 shrink-0 opacity-80" />
          ) : (
            <ChevronDown className="w-3 h-3 shrink-0 opacity-80" />
          )}
        </button>

        {/* Permanent Location URL Display */}
        <div
          className="flex-1 min-w-0 px-2 py-0.5 rounded-md bg-[#0C2133] border border-slate-700/80 flex items-center gap-1.5 overflow-hidden"
          title={permanentUrl}
        >
          <Link2 className="w-3 h-3 text-cyan-400 shrink-0 hidden sm:block" />
          <span className="font-mono text-[10px] sm:text-[11px] text-emerald-200/95 truncate select-all leading-tight">
            {permanentUrl}
          </span>
        </div>

        {/* One-Tap Copy Button */}
        <button
          type="button"
          onClick={handleCopyUrl}
          className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[10.5px] sm:text-[11px] font-bold shrink-0 cursor-pointer active:scale-95 transition-all ${
            copiedUrl
              ? 'bg-emerald-400 text-[#031A14] shadow-sm shadow-emerald-400/30'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40'
          }`}
          title="স্থায়ী লোকেশন লিংক কপি করুন"
          aria-label="স্থায়ী লোকেশন লিংক কপি করুন"
        >
          {copiedUrl ? (
            <>
              <Check className="w-3 h-3 stroke-[2.5] shrink-0" />
              <span>কপি হয়েছে</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 shrink-0" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Google AI Studio Helper Card */}
      {showDetails && (
        <div className="absolute left-0 right-0 top-full px-2.5 pb-2.5 pt-1.5 bg-[#081A29]/98 border-b border-emerald-500/35 shadow-2xl shadow-slate-950/60 backdrop-blur-md space-y-2 text-[11px] z-[66]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px]">
            <div className="px-2 py-1 rounded-lg bg-[#0D2538]/90 border border-slate-700/70 flex items-center justify-between gap-2 min-w-0">
              <span className="text-slate-400 shrink-0">স্ক্রিন:</span>
              <span className="font-mono text-cyan-300 truncate">{mergedLocation.screen}</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-[#0D2538]/90 border border-slate-700/70 flex items-center justify-between gap-2 min-w-0">
              <span className="text-slate-400 shrink-0">পেজ কী:</span>
              <span className="font-mono text-amber-300 truncate">
                {mergedLocation.pageKey || mergedLocation.screen}
              </span>
            </div>
          </div>

          <div className="px-2 py-1 rounded-lg bg-[#0D2538]/90 border border-slate-700/70 flex items-center justify-between gap-2 min-w-0 text-[10.5px]">
            <span className="text-slate-400 shrink-0">কম্পোনেন্ট:</span>
            <span className="font-mono text-slate-200 truncate">{componentPath}</span>
          </div>

          <div className="px-2 py-1.5 rounded-lg bg-[#04101A] border border-emerald-500/30 font-mono text-[10px] text-emerald-200 break-all select-all leading-relaxed">
            {permanentUrl}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer active:scale-[0.98] transition-all"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'লিংক কপি হয়েছে' : 'শুধু লিংক কপি করুন'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyForAi}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer active:scale-[0.98] transition-all"
            >
              {copiedAi ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{copiedAi ? 'AI তথ্য কপি হয়েছে' : 'AI Studio-র জন্য কপি'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
