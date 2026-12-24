import React, { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { modalService, useModalRegistration } from '../../services/modalService';

export interface AdaptiveModalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  baseZIndex?: number;
  bottomSheetOnMobile?: boolean;
  preventBackdropClose?: boolean;
  backdropClassName?: string;
  containerClassName?: string;
  disablePaddingOnMobile?: boolean;
}

/**
 * Viewport-safe, portal-rendered modal wrapper for custom modals & bottom sheets.
 * - Renders into document.body so parent overflow/transform never clips it.
 * - Follows window.visualViewport so mobile keyboard & Android safe areas never obscure content.
 * - Smooth GPU enter & exit animations on every modal open/close.
 * - Automatically stacks z-index for nested modals and registers Escape/Android back handling.
 */
export const AdaptiveModalPortal: React.FC<AdaptiveModalPortalProps> = ({
  isOpen,
  onClose,
  children,
  baseZIndex = 110,
  bottomSheetOnMobile = false,
  preventBackdropClose = false,
  backdropClassName = 'bg-slate-950/60 backdrop-blur-[3px]',
  containerClassName = '',
  disablePaddingOnMobile = false,
}) => {
  const modalId = useId();
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 190);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  useModalRegistration(isOpen, onClose, baseZIndex);
  const vp = useVisualViewport(shouldRender);

  if (!shouldRender || typeof document === 'undefined') return null;

  const resolvedZIndex = modalService.getDynamicZIndex(modalId, baseZIndex);

  const alignmentClass = 'items-center';
  const paddingClass = disablePaddingOnMobile ? 'p-2.5 sm:p-4' : 'p-3 sm:p-5';

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed flex justify-center overflow-hidden ${alignmentClass} ${paddingClass} ${containerClassName} ${isClosing ? 'pointer-events-none' : ''}`}
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        paddingTop: 'max(0.75rem, var(--hl-safe-top, env(safe-area-inset-top, 0px)))',
        paddingBottom: 'max(0.75rem, var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px)))',
        paddingLeft: 'max(0.75rem, var(--hl-safe-left, env(safe-area-inset-left, 0px)))',
        paddingRight: 'max(0.75rem, var(--hl-safe-right, env(safe-area-inset-right, 0px)))',
      }}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 ${backdropClassName} ${isClosing ? 'hl-backdrop-exit' : 'hl-backdrop-enter'}`}
        onClick={() => {
          if (!preventBackdropClose && !isClosing) onClose();
        }}
        aria-hidden="true"
      />

      {/* Content Slot (always vertically & horizontally centered inside bounded safe viewport) */}
      <div
        className={`relative z-10 w-full h-full min-h-0 max-h-full flex items-center justify-center pointer-events-none [&>*]:pointer-events-auto [&>*]:min-h-0 [&>*]:max-h-full ${
          isClosing ? 'hl-modal-exit' : 'hl-modal-enter'
        }`}
      >
        {children}
      </div>
    </div>
  );

  return createPortal(node, document.body);
};
