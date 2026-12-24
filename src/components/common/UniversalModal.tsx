import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { modalService } from '../../services/modalService';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { AdminCopyLocationButton, useRegisterModalLocation } from '../cms/AdminCopyLocationButton';

export type ModalThemeColor = 'emerald' | 'blue' | 'indigo' | 'amber' | 'slate' | 'rose' | 'teal';
export type ModalMaxWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface UniversalModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: ModalMaxWidth;
  themeColor?: ModalThemeColor;
  hideCloseButton?: boolean;
  preventBackdropClose?: boolean;
  className?: string;
  bodyClassName?: string;
  zIndex?: number;
}

const themeColorStyles: Record<
  ModalThemeColor,
  {
    headerBg: string;
    headerBorder: string;
    iconBg: string;
    iconText: string;
    badgeBg: string;
    badgeText: string;
    focusRing: string;
  }
> = {
  emerald: {
    headerBg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    headerBorder: 'border-emerald-200/80 dark:border-emerald-800/60',
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
    iconText: 'text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300',
    badgeText: 'text-emerald-800 dark:text-emerald-300',
    focusRing: 'focus:ring-emerald-500/40',
  },
  blue: {
    headerBg: 'bg-blue-50/80 dark:bg-blue-950/40',
    headerBorder: 'border-blue-200/80 dark:border-blue-800/60',
    iconBg: 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
    iconText: 'text-blue-700 dark:text-blue-300',
    badgeBg: 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-300',
    badgeText: 'text-blue-800 dark:text-blue-300',
    focusRing: 'focus:ring-blue-500/40',
  },
  indigo: {
    headerBg: 'bg-indigo-50/80 dark:bg-indigo-950/40',
    headerBorder: 'border-indigo-200/80 dark:border-indigo-800/60',
    iconBg: 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700',
    iconText: 'text-indigo-700 dark:text-indigo-300',
    badgeBg: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-300',
    badgeText: 'text-indigo-800 dark:text-indigo-300',
    focusRing: 'focus:ring-indigo-500/40',
  },
  amber: {
    headerBg: 'bg-amber-50/80 dark:bg-amber-950/40',
    headerBorder: 'border-amber-200/80 dark:border-amber-800/60',
    iconBg: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700',
    iconText: 'text-amber-700 dark:text-amber-300',
    badgeBg: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300',
    badgeText: 'text-amber-800 dark:text-amber-300',
    focusRing: 'focus:ring-amber-500/40',
  },
  slate: {
    headerBg: 'bg-slate-50/90 dark:bg-slate-900/70',
    headerBorder: 'border-slate-200 dark:border-slate-800',
    iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    iconText: 'text-slate-700 dark:text-slate-300',
    badgeBg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    badgeText: 'text-slate-700 dark:text-slate-300',
    focusRing: 'focus:ring-slate-500/40',
  },
  rose: {
    headerBg: 'bg-rose-50/80 dark:bg-rose-950/40',
    headerBorder: 'border-rose-200/80 dark:border-rose-800/60',
    iconBg: 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700',
    iconText: 'text-rose-700 dark:text-rose-300',
    badgeBg: 'bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-300',
    badgeText: 'text-rose-800 dark:text-rose-300',
    focusRing: 'focus:ring-rose-500/40',
  },
  teal: {
    headerBg: 'bg-teal-50/80 dark:bg-teal-950/40',
    headerBorder: 'border-teal-200/80 dark:border-teal-800/60',
    iconBg: 'bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 border-teal-300 dark:border-teal-700',
    iconText: 'text-teal-700 dark:text-teal-300',
    badgeBg: 'bg-teal-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-300',
    badgeText: 'text-teal-800 dark:text-teal-300',
    focusRing: 'focus:ring-teal-500/40',
  },
};

const maxWidthStyles: Record<ModalMaxWidth, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  full: 'max-w-[95vw] sm:max-w-4xl',
};

export const UniversalModal: React.FC<UniversalModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  icon,
  children,
  footer,
  maxWidth = 'md',
  themeColor = 'emerald',
  hideCloseButton = false,
  preventBackdropClose = false,
  className = '',
  bodyClassName = '',
  zIndex = 110,
}) => {
  const modalId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const theme = themeColorStyles[themeColor] || themeColorStyles.emerald;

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

  const vp = useVisualViewport(shouldRender);

  // Register modal with global modal service for Android Hardware Back and body scroll locking
  useEffect(() => {
    if (!isOpen) return;
    const unregister = modalService.register(modalId, () => closeRef.current(), zIndex);
    return () => {
      unregister();
    };
  }, [isOpen, modalId, zIndex]);

  // Focus trap / auto-focus modal on open
  useEffect(() => {
    if (isOpen && modalRef.current) {
      modalRef.current.focus();
    }
  }, [isOpen]);

  const modalTitleText = typeof title === 'string' ? title : undefined;
  const modalLocationMeta = {
    modalKey: 'universal_modal',
    modalTitleBn: modalTitleText,
    componentPath: 'src/components/common/UniversalModal.tsx',
  };
  useRegisterModalLocation(isOpen, modalLocationMeta);

  if (!shouldRender) return null;

  const resolvedZIndex = modalService.getDynamicZIndex(modalId, zIndex);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed flex items-center justify-center p-3 sm:p-4 overflow-hidden ${isClosing ? 'pointer-events-none' : ''}`}
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        // Account for safe area insets on mobile (notches, virtual navbars, gesture bars)
        paddingTop: 'max(0.75rem, var(--hl-safe-top, env(safe-area-inset-top, 0px)))',
        paddingBottom: 'max(0.75rem, var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px)))',
        paddingLeft: 'max(0.75rem, var(--hl-safe-left, env(safe-area-inset-left, 0px)))',
        paddingRight: 'max(0.75rem, var(--hl-safe-right, env(safe-area-inset-right, 0px)))',
      }}
    >
      {/* 1. Backdrop (Subtle dark blur with smooth enter & exit fade) */}
      <div
        className={`fixed inset-0 bg-slate-950/60 backdrop-blur-[3px] ${isClosing ? 'hl-backdrop-exit' : 'hl-backdrop-enter'}`}
        onClick={() => {
          if (!preventBackdropClose && !isClosing) {
            onClose();
          }
        }}
        aria-hidden="true"
      />

      {/* 2. Modal Window (Compact, polished, GPU enter/exit animation) */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`relative w-full max-h-full ${maxWidthStyles[maxWidth] || maxWidthStyles.md} bg-white dark:bg-[#101925] rounded-2xl border border-slate-200/90 dark:border-slate-800/90 shadow-[0_18px_48px_-12px_rgba(15,23,42,0.32)] flex flex-col min-h-0 overflow-hidden outline-none font-hind ${
          isClosing ? 'hl-modal-exit' : 'hl-modal-enter'
        } ${className}`}
      >
        {/* Compact Sticky Modal Header */}
        {(title || icon || badge || !hideCloseButton) && (
          <div
            className={`px-3.5 sm:px-4 py-2.5 sm:py-3 border-b flex items-center justify-between gap-2.5 shrink-0 ${theme.headerBg} ${theme.headerBorder}`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {icon && (
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border shadow-2xs ${theme.iconBg}`}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {(badge || subtitle) && (
                  <div className="flex items-center gap-1.5 flex-wrap leading-none mb-0.5">
                    {badge && (
                      <span
                        className={`text-[9.5px] font-extrabold tracking-wide px-1.5 py-0.5 rounded-md shrink-0 ${theme.badgeBg}`}
                      >
                        {badge}
                      </span>
                    )}
                    {subtitle && (
                      <span className="text-[10.5px] text-slate-600 dark:text-slate-300 font-medium break-words">
                        {subtitle}
                      </span>
                    )}
                  </div>
                )}
                {title && (
                  <h3 className="text-[13.5px] sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug break-words">
                    {title}
                  </h3>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <AdminCopyLocationButton modalLocation={modalLocationMeta} variant="light" />
              {!hideCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-white/85 dark:bg-slate-800/85 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs"
                  aria-label="বন্ধ করুন"
                  title="বন্ধ করুন"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.3]" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. Internal Scrollable Body (Compact spacing, guaranteed non-clipping) */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-4 space-y-2.5 text-slate-800 dark:text-slate-100 ${bodyClassName}`}
        >
          {children}
        </div>

        {/* 4. Compact Sticky Footer Area */}
        {footer && (
          <div className="px-3 py-2.5 sm:px-4 sm:py-3 bg-slate-50/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
