// Global Hierarchical Navigation & History System for Hasib Learn
// Preserves navigation history, prevents duplicate routes, and syncs with Android hardware back

import { ScreenType, BottomNavTab, Subject, Course, ClassItem, LiveClassItem } from '../types';
import { CategoryHubContext } from '../components/pages/DynamicCategoryHubScreen';
import { modalService } from './modalService';

export interface NavigationContextSnapshot {
  categoryHubContext?: CategoryHubContext;
  selectedSubject?: Subject;
  selectedCourse?: Course | null;
  selectedClass?: ClassItem | null;
  selectedLiveClass?: LiveClassItem | null;
  noteInitialSubjectId?: string;
  examResult?: any;
  customPayload?: any;
}

export interface NavigationHistoryEntry {
  screen: ScreenType;
  tab: BottomNavTab;
  contextSnapshot: NavigationContextSnapshot;
  scrollY: number;
  timestamp: number;
}

type NavigationListener = (
  screen: ScreenType,
  contextSnapshot: NavigationContextSnapshot,
  tab: BottomNavTab
) => void;

class NavigationService {
  private stack: NavigationHistoryEntry[] = [];
  private listeners: Set<NavigationListener> = new Set();
  private backHandlers: (() => boolean)[] = [];
  private isHandlingPopstate = false;
  private restoringBackFlag = false;
  private screenUiState: Map<string, any> = new Map();
  private currentScreen: ScreenType = 'home';
  private currentTab: BottomNavTab = 'home';
  private currentContextSnapshot: NavigationContextSnapshot = {};
  private initialized = false;

  constructor() {
    this.init();
  }

  public isRestoringBack(): boolean {
    return this.restoringBackFlag;
  }

  public setScreenUiState<T = any>(key: string, value: T): void {
    this.screenUiState.set(key, value);
  }

  public getScreenUiState<T = any>(key: string): T | undefined {
    return this.screenUiState.get(key) as T | undefined;
  }

  public clearScreenUiState(key: string): void {
    this.screenUiState.delete(key);
  }

  public registerBackHandler(handler: () => boolean): () => void {
    this.backHandlers.push(handler);
    return () => {
      this.backHandlers = this.backHandlers.filter((h) => h !== handler);
    };
  }

  private init() {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;

    // Listen to Android hardware back and browser popstate
    window.addEventListener('popstate', (e) => {
      // 1. If any modal is currently open, dismiss it first and restore history without leaving the screen
      if (modalService.hasOpenModals()) {
        const closed = modalService.closeTopModal();
        if (closed) {
          try {
            window.history.pushState(e.state || null, '', window.location.href);
          } catch {}
        }
        return;
      }

      // 2. Otherwise perform true hierarchical back navigation
      this.handleSystemBack();
    });

    // Expose deterministic synchronous back-press hook for Capacitor MainActivity
    (window as any).__hasibHandleBackPress = () => this.back();

    // Setup left-edge swipe back gesture on mobile devices
    this.setupEdgeSwipeBack();
  }

  public subscribe(listener: NavigationListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(
    screen: ScreenType,
    contextSnapshot: NavigationContextSnapshot,
    tab: BottomNavTab
  ) {
    this.listeners.forEach((listener) => {
      try {
        listener(screen, contextSnapshot, tab);
      } catch (err) {
        console.warn('Navigation listener error', err);
      }
    });
  }

  public setCurrentState(
    screen: ScreenType,
    tab: BottomNavTab,
    contextSnapshot: NavigationContextSnapshot
  ) {
    this.currentScreen = screen;
    this.currentTab = tab;
    this.currentContextSnapshot = contextSnapshot;
  }

  public push(
    targetScreen: ScreenType,
    contextSnapshot: NavigationContextSnapshot,
    tab: BottomNavTab,
    resetHistory: boolean = false
  ) {
    this.restoringBackFlag = false;
    if (resetHistory) {
      this.stack = [];
    } else {
      // 1. Avoid pushing if target is identical to current screen and context is unchanged
      const isSameCategory =
        contextSnapshot.categoryHubContext?.categoryId ===
        this.currentContextSnapshot?.categoryHubContext?.categoryId;
      const isSameSubject =
        contextSnapshot.selectedSubject?.id ===
        this.currentContextSnapshot?.selectedSubject?.id;
      const isSameCourse =
        contextSnapshot.selectedCourse?.id ===
        this.currentContextSnapshot?.selectedCourse?.id;
      const isSameClass =
        contextSnapshot.selectedClass?.id ===
        this.currentContextSnapshot?.selectedClass?.id;
      const isSameLive =
        contextSnapshot.selectedLiveClass?.id ===
        this.currentContextSnapshot?.selectedLiveClass?.id;

      const isCurrentIdentical =
        targetScreen === this.currentScreen &&
        isSameCategory &&
        isSameSubject &&
        isSameCourse &&
        isSameClass &&
        isSameLive;

      if (isCurrentIdentical) {
        this.setCurrentState(targetScreen, tab, contextSnapshot);
        return;
      }

      // 2. Avoid duplicate consecutive pushes of the identical screen and identical category/subject
      const lastEntry = this.stack[this.stack.length - 1];
      const isSameScreenAsLast = lastEntry && lastEntry.screen === this.currentScreen;
      const isSameCategoryAsLast =
        lastEntry &&
        lastEntry.contextSnapshot?.categoryHubContext?.categoryId ===
          this.currentContextSnapshot?.categoryHubContext?.categoryId;

      if (!isSameScreenAsLast || !isSameCategoryAsLast) {
        const currentScroll =
          typeof window !== 'undefined'
            ? window.scrollY || document.documentElement?.scrollTop || 0
            : 0;
        this.stack.push({
          screen: this.currentScreen,
          tab: this.currentTab,
          contextSnapshot: { ...this.currentContextSnapshot },
          scrollY: currentScroll,
          timestamp: Date.now(),
        });

        // Push history entry for Android hardware back button
        if (typeof window !== 'undefined' && !this.isHandlingPopstate) {
          try {
            window.history.pushState(
              {
                screen: targetScreen,
                depth: this.stack.length,
              },
              '',
              window.location.href
            );
          } catch {
            // sandboxed iframe safe
          }
        }
      }
    }

    this.setCurrentState(targetScreen, tab, contextSnapshot);
    this.notify(targetScreen, contextSnapshot, tab);
  }

  public back(): boolean {
    // 1. If any modal is open, dismiss it first without leaving the screen!
    if (modalService.hasOpenModals()) {
      return modalService.closeTopModal();
    }

    // 2. Custom back handlers (e.g. subcategory drill-down in TeacherRecruitmentCategoryScreen)
    for (let i = this.backHandlers.length - 1; i >= 0; i--) {
      const handler = this.backHandlers[i];
      if (handler()) {
        return true;
      }
    }

    // 3. Hierarchical navigation
    if (this.stack.length > 0) {
      const prevEntry = this.stack.pop()!;
      const targetScrollY = prevEntry.scrollY || 0;
      this.isHandlingPopstate = true;
      this.restoringBackFlag = true;
      this.setCurrentState(prevEntry.screen, prevEntry.tab, prevEntry.contextSnapshot);
      this.notify(prevEntry.screen, prevEntry.contextSnapshot, prevEntry.tab);

      // Restore scroll position cleanly after React commits & paints restored view
      if (typeof window !== 'undefined') {
        const applyScroll = () => {
          try {
            window.scrollTo({ top: targetScrollY, behavior: 'instant' as ScrollBehavior });
          } catch {
            window.scrollTo(0, targetScrollY);
          }
        };
        requestAnimationFrame(() => {
          applyScroll();
          requestAnimationFrame(applyScroll);
        });
        setTimeout(() => {
          applyScroll();
          this.isHandlingPopstate = false;
          this.restoringBackFlag = false;
        }, 120);
      } else {
        this.isHandlingPopstate = false;
        this.restoringBackFlag = false;
      }
      return true;
    }

    // If stack is empty on auth screens, return to splash (or false if already on splash)
    if (this.currentScreen === 'splash') {
      return false;
    }

    if (['login', 'signup', 'forgot_password'].includes(this.currentScreen)) {
      this.setCurrentState('splash', 'home', {});
      this.notify('splash', {}, 'home');
      return true;
    }

    // If stack is empty and not on home, go back to home root
    if (this.currentScreen !== 'home') {
      this.setCurrentState('home', 'home', {});
      this.notify('home', {}, 'home');
      return true;
    }

    return false;
  }

  private handleSystemBack() {
    this.back();
  }

  public canGoBack(): boolean {
    return (
      this.stack.length > 0 ||
      (this.currentScreen !== 'home' && this.currentScreen !== 'splash')
    );
  }

  public getStackDepth(): number {
    return this.stack.length;
  }

  public clearHistory() {
    this.stack = [];
  }

  // Smooth Edge Swipe Back for Mobile
  private setupEdgeSwipeBack() {
    if (typeof window === 'undefined') return;

    let touchStartX = 0;
    let touchStartY = 0;
    let isTrackingSwipe = false;

    window.addEventListener(
      'touchstart',
      (e) => {
        // Disallow edge swipe if any modal is open
        if (modalService.hasOpenModals()) {
          isTrackingSwipe = false;
          return;
        }
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        // Only trigger within 28px of the left screen edge
        if (touch.clientX <= 28) {
          touchStartX = touch.clientX;
          touchStartY = touch.clientY;
          isTrackingSwipe = true;
        } else {
          isTrackingSwipe = false;
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchend',
      (e) => {
        if (!isTrackingSwipe || e.changedTouches.length !== 1) return;
        if (modalService.hasOpenModals()) {
          isTrackingSwipe = false;
          return;
        }
        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - touchStartX;
        const deltaY = Math.abs(touch.clientY - touchStartY);

        // Required: Swiped right by at least 65px and horizontal movement is dominant
        if (deltaX > 65 && deltaY < deltaX * 0.7) {
          if (this.canGoBack()) {
            this.back();
          }
        }
        isTrackingSwipe = false;
      },
      { passive: true }
    );
  }
}

export const navigationService = new NavigationService();
