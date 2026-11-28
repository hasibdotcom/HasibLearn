import { useEffect, useId, useRef } from 'react';

// Global Modal Manager & Scroll Lock Service for Hasib Learn
// Ensures modals never cut off, trap focus, lock body scroll, and close on Android/UI back

type ModalCloseHandler = () => void;

interface RegisteredModal {
  id: string;
  close: ModalCloseHandler;
  baseZIndex: number;
}

class ModalService {
  private modalStack: RegisteredModal[] = [];
  private scrollY = 0;
  private isScrollLocked = false;
  private initialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;

    // Listen to Escape key globally
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.hasOpenModals()) {
        e.preventDefault();
        e.stopPropagation();
        this.closeTopModal();
      }
    });

    // Listen to Android hardware / browser popstate
    window.addEventListener('popstate', (e) => {
      if (this.hasOpenModals()) {
        // If a modal is open, close the modal first without leaving the screen
        const closed = this.closeTopModal();
        if (closed) {
          // Prevent browser from navigating back to prior route
          // Re-push current state to counteract the popstate
          window.history.pushState(e.state || null, '', window.location.href);
        }
      }
    });
  }

  public register(
    id: string,
    close: ModalCloseHandler,
    baseZIndex: number = 60
  ): () => void {
    // Avoid duplicate registration
    const existingIndex = this.modalStack.findIndex((m) => m.id === id);
    if (existingIndex !== -1) {
      this.modalStack[existingIndex].close = close;
      this.modalStack[existingIndex].baseZIndex = baseZIndex;
    } else {
      this.modalStack.push({ id, close, baseZIndex });
    }

    this.lockBodyScroll();

    // Push a popstate trap for Android hardware back
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState({ modalOpenId: id }, '', window.location.href);
      } catch {
        // ignore history errors in sandboxed iframes
      }
    }

    // Return cleanup unregister function
    return () => {
      this.unregister(id);
    };
  }

  public unregister(id: string) {
    this.modalStack = this.modalStack.filter((m) => m.id !== id);
    if (this.modalStack.length === 0) {
      this.unlockBodyScroll();
    }
  }

  public hasOpenModals(): boolean {
    return this.modalStack.length > 0;
  }

  public getOpenModalCount(): number {
    return this.modalStack.length;
  }

  public getStackIndex(id: string): number {
    return this.modalStack.findIndex((m) => m.id === id);
  }

  public getDynamicZIndex(id: string, baseZIndex: number = 60): number {
    const idx = this.getStackIndex(id);
    const upTo = idx === -1 ? this.modalStack.length : idx;
    if (upTo === 0) return baseZIndex;

    let currentTopZ = 0;
    for (let i = 0; i < upTo; i++) {
      const itemBase = this.modalStack[i]?.baseZIndex ?? 60;
      currentTopZ = i === 0 ? itemBase : Math.max(currentTopZ + 10, itemBase);
    }
    return Math.max(currentTopZ + 10, baseZIndex);
  }

  public getTopZIndex(): number {
    if (this.modalStack.length === 0) return 0;
    let currentTopZ = 0;
    for (let i = 0; i < this.modalStack.length; i++) {
      const itemBase = this.modalStack[i]?.baseZIndex ?? 60;
      currentTopZ = i === 0 ? itemBase : Math.max(currentTopZ + 10, itemBase);
    }
    return currentTopZ;
  }

  public closeTopModal(): boolean {
    if (this.modalStack.length === 0) return false;
    const top = this.modalStack.pop();
    if (top) {
      try {
        top.close();
      } catch (err) {
        console.warn('Modal close handler error', err);
      }
      if (this.modalStack.length === 0) {
        this.unlockBodyScroll();
      }
      return true;
    }
    return false;
  }

  public closeAllModals() {
    while (this.modalStack.length > 0) {
      const modal = this.modalStack.pop();
      try {
        modal?.close();
      } catch (e) {
        console.warn(e);
      }
    }
    this.unlockBodyScroll();
  }

  public lockBodyScroll() {
    if (typeof window === 'undefined' || this.isScrollLocked) return;
    this.scrollY = window.scrollY;
    this.isScrollLocked = true;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${this.scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }

  public unlockBodyScroll() {
    if (typeof window === 'undefined' || !this.isScrollLocked) return;
    this.isScrollLocked = false;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    window.scrollTo(0, this.scrollY);
  }
}

export const modalService = new ModalService();

/**
 * Universal hook to register any modal or dialog with modalService
 * Handles Android hardware back button, Escape key, and background scroll locking
 */
export function useModalRegistration(
  isOpen: boolean,
  onClose: () => void,
  baseZIndex: number = 60
) {
  const id = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const unregister = modalService.register(id, () => closeRef.current(), baseZIndex);
    return () => {
      unregister();
    };
  }, [isOpen, id, baseZIndex]);
}

