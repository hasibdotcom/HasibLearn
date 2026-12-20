import React, { useEffect, useId, useRef } from 'react';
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
  zIndex = 60,
}) => {
  const modalId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const theme = themeColorStyles[themeColor] || themeColorStyles.emerald;
  const vp = useVisualViewport(isOpen);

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

  if (!isOpen) return null;

  const resolvedZIndex = modalService.getDynamicZIndex(modalId, zIndex);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed flex items-center justify-center p-3 sm:p-5 md:p-6 overflow-hidden"
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        // Account for safe area insets on mobile (notches, virtual navbars, gesture bars)
        paddingTop: 'max(0.875rem, var(--hl-safe-top, env(safe-area-inset-top, 0px)))',
        paddingBottom: 'max(0.875rem, var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px)))',
        paddingLeft: 'max(0.75rem, var(--hl-safe-left, env(safe-area-inset-left, 0px)))',
        paddingRight: 'max(0.75rem, var(--hl-safe-right, env(safe-area-inset-right, 0px)))',
      }}
    >
      {/* 1. Backdrop (Subtle dark blur with smooth fade-in) */}
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
        onClick={() => {
          if (!preventBackdropClose) {
            onClose();
          }
        }}
        aria-hidden="true"
      />

      {/* 2. Modal Window (Strictly bounded inside safe-area wrapper via max-h-full so header/footer never clip) */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`relative w-full max-h-full ${maxWidthStyles[maxWidth] || maxWidthStyles.md} bg-white dark:bg-[#111A24] rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] flex flex-col min-h-0 overflow-hidden transition-all outline-none animate-in fade-in zoom-in-[0.96] slide-in-from-bottom-2 duration-200 font-hind ${className}`}
      >
        {/* Sticky/Fixed Modal Header */}
        {(title || icon || badge || !hideCloseButton) && (
          <div
            className={`px-4 sm:px-5 py-3 sm:py-3.5 border-b flex items-start justify-between gap-3 shrink-0 ${theme.headerBg} ${theme.headerBorder}`}
          >
            <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
              {icon && (
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border shadow-2xs mt-0.5 ${theme.iconBg}`}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {(badge || subtitle) && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {badge && (
                      <span
                        className={`text-[10px] font-extrabold tracking-wide px-2 py-0.5 rounded-md shrink-0 ${theme.badgeBg}`}
                      >
                        {badge}
                      </span>
                    )}
                    {subtitle && (
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium break-words">
                        {subtitle}
                      </span>
                    )}
                  </div>
                )}
                {title && (
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words mt-0.5">
                    {title}
                  </h3>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <AdminCopyLocationButton modalLocation={modalLocationMeta} variant="light" />
              {!hideCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full bg-white/85 dark:bg-slate-800/85 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs"
                  aria-label="বন্ধ করুন"
                  title="বন্ধ করুন"
                >
                  <X className="w-4 h-4 stroke-[2.2]" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. Internal Scrollable Body (Guarantees content is never cut off) */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-3.5 text-slate-800 dark:text-slate-100 ${bodyClassName}`}
        >
          {children}
        </div>

        {/* 4. Sticky / Guaranteed Footer Area */}
        {footer && (
          <div className="p-3.5 sm:p-4 bg-slate-50/90 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
