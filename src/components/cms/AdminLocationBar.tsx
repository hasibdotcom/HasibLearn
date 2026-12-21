import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Check } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  ActiveModalLocation,
  AdminLocationState,
  buildAdminLocationUrl,
  copyTextReliably,
  getActiveModalLocation,
  setCurrentAdminPageLocation,
  subscribeActiveModalLocation,
} from '../../utils/adminLocationLink';

interface AdminLocationBarProps {
  location: AdminLocationState;
  className?: string;
}

/**
 * Always-accessible, Admin-only, COPY-ONLY floating location button.
 * - NEVER displays raw URL text or takes up header space.
 * - Rendered in a document.body portal above every page, drawer, sheet, and modal.
 * - Automatically captures the active modal/question-set context when one is open.
 */
export const AdminLocationBar: React.FC<AdminLocationBarProps> = ({
  location,
  className = '',
}) => {
  const { isAdmin, isEditModeActive, isEditToolbarExpanded, currentPageContext } = useAdminEdit();
  const copyTimerRef = useRef<number | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModalLocation | null>(() =>
    getActiveModalLocation()
  );

  // Listen for open/closed modals so the copied link always targets the exact visible view.
  useEffect(() => {
    if (!isAdmin) return;
    setActiveModal(getActiveModalLocation());
    return subscribeActiveModalLocation(() => {
      setActiveModal(getActiveModalLocation());
    });
  }, [isAdmin]);

  const basePageLocation = useMemo<AdminLocationState>(() => {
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

  // Share the latest page location so inline modal copy buttons merge seamlessly with it.
  useEffect(() => {
    if (!isAdmin) return;
    setCurrentAdminPageLocation(basePageLocation);
  }, [isAdmin, basePageLocation]);

  const mergedLocation = useMemo<AdminLocationState>(() => {
    if (!activeModal) return basePageLocation;
    return {
      ...basePageLocation,
      modalKey: activeModal.modalKey,
      modalTitleBn: activeModal.modalTitleBn,
      formatId: activeModal.formatId,
      modalComponentPath: activeModal.componentPath,
    };
  }, [basePageLocation, activeModal]);

  const permanentUrl = useMemo(
    () => buildAdminLocationUrl(mergedLocation),
    [mergedLocation]
  );

  // Zero top-bar footprint: keep sticky header offset at 0px so no space is wasted.
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty('--hl-admin-loc-bar-h', '0px');
  }, [isAdmin]);

  // Keep the browser address bar silently synchronized with the active permanent URL (Admin only).
  useEffect(() => {
    if (!isAdmin || typeof window === 'undefined') return;
    try {
      const currentHref = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      if (currentHref !== permanentUrl) {
        window.history.replaceState(window.history.state, '', permanentUrl);
      }
    } catch {
      // Sandboxed iframe safe
    }
  }, [isAdmin, permanentUrl]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Strictly Admin-only: never render or expose anything to non-admin users or in preview mode.
  if (!isAdmin || typeof document === 'undefined') {
    return null;
  }

  const handleCopyUrl = async () => {
    const ok = await copyTextReliably(permanentUrl);
    if (ok) {
      setCopiedUrl(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  // Shift up cleanly when the full-width Admin Edit Toolbar is active/expanded at the bottom.
  const positionClass = isEditModeActive
    ? isEditToolbarExpanded
      ? 'bottom-[178px] left-2.5 sm:bottom-[86px] sm:left-4'
      : 'bottom-[124px] left-2.5 sm:bottom-[86px] sm:left-4'
    : 'bottom-[76px] left-3 sm:bottom-5 sm:left-5';

  const floatingButton = (
    <button
      type="button"
      onClick={handleCopyUrl}
      className={`fixed ${positionClass} z-[99990] inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[11px] font-bold shadow-lg backdrop-blur-md transition-all active:scale-95 hover:scale-105 cursor-pointer select-none border ${
        copiedUrl
          ? 'bg-emerald-500 text-white border-emerald-300 shadow-emerald-600/35'
          : 'bg-[#071522]/92 hover:bg-[#0C2133] text-emerald-200 border-emerald-400/45 shadow-slate-950/35'
      } ${className}`}
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      title={copiedUrl ? 'কপি হয়েছে' : 'লোকেশন লিংক কপি করুন'}
      aria-label={copiedUrl ? 'লোকেশন লিংক কপি হয়েছে' : 'লোকেশন লিংক কপি করুন'}
    >
      {copiedUrl ? (
        <>
          <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
          <span>কপি হয়েছে</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>লিংক কপি</span>
        </>
      )}
    </button>
  );

  return createPortal(floatingButton, document.body);
};
