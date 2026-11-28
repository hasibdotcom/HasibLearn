import React, { useId } from 'react';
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
 * - Automatically stacks z-index for nested modals and registers Escape/Android back handling.
 */
export const AdaptiveModalPortal: React.FC<AdaptiveModalPortalProps> = ({
  isOpen,
  onClose,
  children,
  baseZIndex = 70,
  bottomSheetOnMobile = false,
  preventBackdropClose = false,
  backdropClassName = 'bg-slate-950/65 backdrop-blur-xs',
  containerClassName = '',
  disablePaddingOnMobile = false,
}) => {
  const modalId = useId();
  useModalRegistration(isOpen, onClose, baseZIndex);
  const vp = useVisualViewport(isOpen);

  if (!isOpen || typeof document === 'undefined') return null;

  const resolvedZIndex = modalService.getDynamicZIndex(modalId, baseZIndex);

  const alignmentClass = bottomSheetOnMobile
    ? 'items-end sm:items-center'
    : 'items-center';

  const paddingClass =
    disablePaddingOnMobile || bottomSheetOnMobile ? 'p-0 sm:p-4' : 'p-2.5 sm:p-4';

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed flex justify-center overflow-hidden ${alignmentClass} ${paddingClass} ${containerClassName}`}
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        paddingTop:
          bottomSheetOnMobile
            ? 'max(0.75rem, env(safe-area-inset-top, 0.75rem))'
            : 'max(0.625rem, env(safe-area-inset-top, 0.625rem))',
        paddingBottom: bottomSheetOnMobile
          ? 'env(safe-area-inset-bottom, 0px)'
          : 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))',
      }}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 transition-opacity duration-150 ${backdropClassName}`}
        onClick={() => {
          if (!preventBackdropClose) onClose();
        }}
        aria-hidden="true"
      />

      {/* Content Slot (constrained strictly inside visual viewport) */}
      <div
        className={`relative z-10 w-full flex justify-center ${
          bottomSheetOnMobile ? 'items-end sm:items-center' : 'items-center'
        } max-h-full`}
        style={{
          maxHeight: bottomSheetOnMobile
            ? `${Math.max(240, vp.height - 16)}px`
            : `${Math.max(240, vp.height - 20)}px`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  return createPortal(node, document.body);
};
