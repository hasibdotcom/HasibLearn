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
const COPY_BTN_POS_KEY = 'hasiblearn_copy_btn_pos_v1';

interface FloatingPos {
  x: number;
  y: number;
}

export const AdminLocationBar: React.FC<AdminLocationBarProps> = ({
  location,
  className = '',
}) => {
  const { isAdmin, isEditModeActive, isEditToolbarExpanded, currentPageContext } = useAdminEdit();
  const copyTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [dragPos, setDragPos] = useState<FloatingPos | null>(() => {
    try {
      const raw = localStorage.getItem(COPY_BTN_POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return { x: parsed.x, y: parsed.y };
        }
      }
    } catch {}
    return null;
  });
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

  const clampPos = (x: number, y: number): FloatingPos => {
    const w = btnRef.current?.offsetWidth || 92;
    const h = btnRef.current?.offsetHeight || 32;
    const maxX = Math.max(8, window.innerWidth - w - 8);
    const maxY = Math.max(8, window.innerHeight - h - 8);
    return {
      x: Math.min(Math.max(8, x), maxX),
      y: Math.min(Math.max(8, y), maxY),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      setDragPos(clampPos(dragRef.current.originX + dx, dragRef.current.originY + dy));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    if (dragRef.current.moved) {
      setDragPos((curr) => {
        if (curr) {
          try {
            localStorage.setItem(COPY_BTN_POS_KEY, JSON.stringify(curr));
          } catch {}
        }
        return curr;
      });
    }
  };

  const handleCopyUrl = async () => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    const ok = await copyTextReliably(permanentUrl);
    if (ok) {
      setCopiedUrl(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  // Default fallback position when user hasn't dragged it yet (bottom-right on desktop avoids Admin sidebar footer overlap).
  const positionClass = dragPos
    ? ''
    : isEditModeActive
      ? isEditToolbarExpanded
        ? 'bottom-[178px] right-2.5 sm:bottom-[86px] sm:right-5'
        : 'bottom-[124px] right-2.5 sm:bottom-[86px] sm:right-5'
      : 'bottom-[74px] right-2.5 sm:bottom-5 sm:right-5';

  const safeStyle: React.CSSProperties = dragPos
    ? {
        left: `${Math.min(Math.max(8, dragPos.x), Math.max(8, window.innerWidth - 96))}px`,
        top: `${Math.min(Math.max(8, dragPos.y), Math.max(8, window.innerHeight - 40))}px`,
      }
    : { marginBottom: 'env(safe-area-inset-bottom, 0px)' };

  const floatingButton = (
    <button
      ref={btnRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleCopyUrl}
      className={`fixed ${positionClass} z-[99990] inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[10.5px] font-bold shadow-lg backdrop-blur-md transition-colors active:scale-95 cursor-grab active:cursor-grabbing select-none touch-none border ${
        copiedUrl
          ? 'bg-emerald-500 text-white border-emerald-300 shadow-emerald-600/35'
          : 'bg-[#071522]/90 hover:bg-[#0C2133] text-emerald-200 border-emerald-400/45 shadow-slate-950/35'
      } ${className}`}
      style={safeStyle}
      title={copiedUrl ? 'কপি হয়েছে' : 'চাপুন: লিংক কপি • টেনে সরান'}
      aria-label={copiedUrl ? 'লোকেশন লিংক কপি হয়েছে' : 'লোকেশন লিংক কপি করুন'}
    >
      {copiedUrl ? (
        <>
          <Check className="w-3 h-3 stroke-[2.5] shrink-0" />
          <span>কপি হয়েছে</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3 shrink-0" />
          <span>লিংক কপি</span>
        </>
      )}
    </button>
  );

  return createPortal(floatingButton, document.body);
};
