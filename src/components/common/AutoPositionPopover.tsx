import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { getVisualViewportSnapshot } from '../../hooks/useVisualViewport';
import { modalService } from '../../services/modalService';

export interface AutoPositionPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
  preferredPlacement?: 'bottom' | 'top';
  align?: 'left' | 'right' | 'match-anchor';
  matchAnchorWidth?: boolean;
  offset?: number;
  minFlipHeight?: number;
  maxHeight?: number;
  minWidth?: number;
  maxWidth?: number;
  viewportMargin?: number;
  zIndex?: number;
  className?: string;
  closeOnOutsideClick?: boolean;
  role?: string;
  ariaLabel?: string;
}

interface ComputedCoords {
  placement: 'bottom' | 'top';
  left: number;
  width?: number;
  maxWidth: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  zIndex: number;
}

export const AutoPositionPopover: React.FC<AutoPositionPopoverProps> = ({
  isOpen,
  onClose,
  anchorRef,
  children,
  preferredPlacement = 'bottom',
  align = 'match-anchor',
  matchAnchorWidth = true,
  offset = 6,
  minFlipHeight = 160,
  maxHeight = 340,
  minWidth,
  maxWidth,
  viewportMargin = 8,
  zIndex,
  className = '',
  closeOnOutsideClick = true,
  role = 'listbox',
  ariaLabel,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<ComputedCoords | null>(null);

  const computePosition = useCallback(() => {
    const anchorEl = anchorRef.current;
    if (!anchorEl || typeof window === 'undefined') return;

    const rect = anchorEl.getBoundingClientRect();
    const vp = getVisualViewportSnapshot();
    const layoutHeight = window.innerHeight || vp.height;

    const vpTop = vp.offsetTop;
    const vpLeft = vp.offsetLeft;
    const vpBottom = vpTop + vp.height;
    const vpRight = vpLeft + vp.width;

    const spaceBelow = Math.max(0, vpBottom - rect.bottom - offset - viewportMargin);
    const spaceAbove = Math.max(0, rect.top - vpTop - offset - viewportMargin);

    const contentHeight = popoverRef.current?.scrollHeight || 0;
    const desiredHeight = contentHeight > 0
      ? Math.min(maxHeight, contentHeight)
      : Math.min(maxHeight, minFlipHeight);
    const flipThreshold = Math.min(desiredHeight, minFlipHeight);

    let placement: 'bottom' | 'top' = preferredPlacement;
    if (preferredPlacement === 'bottom') {
      if (spaceBelow < flipThreshold && spaceAbove > spaceBelow) {
        placement = 'top';
      }
    } else {
      if (spaceAbove < flipThreshold && spaceBelow > spaceAbove) {
        placement = 'bottom';
      }
    }

    const availableVertical = placement === 'bottom' ? spaceBelow : spaceAbove;
    const computedMaxHeight = Math.max(
      96,
      Math.min(maxHeight, availableVertical > 0 ? availableVertical : vp.height - viewportMargin * 2)
    );

    const maxAllowedWidth = Math.max(160, vp.width - viewportMargin * 2);
    const boundedMaxWidth = maxWidth ? Math.min(maxAllowedWidth, maxWidth) : maxAllowedWidth;

    let computedWidth: number | undefined;
    if (matchAnchorWidth) {
      computedWidth = Math.min(
        boundedMaxWidth,
        Math.max(rect.width, minWidth || 0)
      );
    } else if (minWidth) {
      computedWidth = Math.min(boundedMaxWidth, Math.max(minWidth, popoverRef.current?.offsetWidth || minWidth));
    }

    const effectiveWidth =
      computedWidth ||
      Math.min(boundedMaxWidth, popoverRef.current?.offsetWidth || rect.width || 220);

    let left = rect.left;
    if (align === 'right') {
      left = rect.right - effectiveWidth;
    }
    left = Math.max(
      vpLeft + viewportMargin,
      Math.min(left, vpRight - effectiveWidth - viewportMargin)
    );

    const resolvedZ =
      zIndex ??
      Math.max(
        160,
        modalService.getTopZIndex() + 20,
        160 + modalService.getOpenModalCount() * 10
      );

    if (placement === 'bottom') {
      const clampedTop = Math.max(
        vpTop + viewportMargin,
        Math.min(rect.bottom + offset, vpBottom - Math.min(computedMaxHeight, 96) - viewportMargin)
      );
      setCoords({
        placement,
        left,
        width: computedWidth,
        maxWidth: boundedMaxWidth,
        top: clampedTop,
        maxHeight: computedMaxHeight,
        zIndex: resolvedZ,
      });
    } else {
      const targetBottomFromLayoutBottom = layoutHeight - (rect.top - offset);
      const minBottomFromLayoutBottom = layoutHeight - (vpBottom - viewportMargin);
      const clampedBottom = Math.max(minBottomFromLayoutBottom, targetBottomFromLayoutBottom);
      setCoords({
        placement,
        left,
        width: computedWidth,
        maxWidth: boundedMaxWidth,
        bottom: clampedBottom,
        maxHeight: computedMaxHeight,
        zIndex: resolvedZ,
      });
    }
  }, [
    anchorRef,
    preferredPlacement,
    align,
    matchAnchorWidth,
    offset,
    minFlipHeight,
    maxHeight,
    minWidth,
    maxWidth,
    viewportMargin,
    zIndex,
  ]);

  // Compute synchronously before paint and re-check after content mounts
  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords(null);
      return;
    }
    computePosition();
    const rafId = requestAnimationFrame(computePosition);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, computePosition]);

  // Reposition on any scroll, window resize, or visualViewport resize (keyboard open/close)
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const handleUpdate = () => computePosition();
    window.addEventListener('scroll', handleUpdate, { capture: true, passive: true });
    window.addEventListener('resize', handleUpdate);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', handleUpdate);
      vv.addEventListener('scroll', handleUpdate);
    }

    return () => {
      window.removeEventListener('scroll', handleUpdate, { capture: true });
      window.removeEventListener('resize', handleUpdate);
      if (vv) {
        vv.removeEventListener('resize', handleUpdate);
        vv.removeEventListener('scroll', handleUpdate);
      }
    };
  }, [isOpen, computePosition]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const handlePointerDown = (e: PointerEvent | MouseEvent) => {
      if (!closeOnOutsideClick) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose, anchorRef, closeOnOutsideClick]);

  if (!isOpen || typeof document === 'undefined') return null;

  const style: React.CSSProperties = coords
    ? {
        position: 'fixed',
        left: `${coords.left}px`,
        maxWidth: `${coords.maxWidth}px`,
        ...(coords.width !== undefined ? { width: `${coords.width}px` } : {}),
        ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
        ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
        maxHeight: `${coords.maxHeight}px`,
        zIndex: coords.zIndex,
      }
    : {
        position: 'fixed',
        left: '-9999px',
        top: '-9999px',
        visibility: 'hidden',
        zIndex: 160,
      };

  return createPortal(
    <div
      ref={popoverRef}
      role={role}
      aria-label={ariaLabel}
      data-placement={coords?.placement || preferredPlacement}
      style={style}
      className={`flex flex-col overflow-hidden ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body
  );
};
