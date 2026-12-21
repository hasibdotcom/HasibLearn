import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AdminPreviewMode, UserProfile, UserRole } from '../types';
import {
  CmsElementConfig,
  CmsDynamicFormat,
  PageContext,
  ImpactAssessment,
} from '../types/cms';
import { cmsService } from '../services/cmsService';
import { authService } from '../services/authService';
import { UniversalFormatEditorModal } from '../components/admin/universal/UniversalFormatEditorModal';

interface AdminEditContextType {
  isAdmin: boolean;
  isRealAdmin: boolean;
  previewMode: AdminPreviewMode;
  setPreviewMode: (mode: AdminPreviewMode) => void;
  isPreviewMode: boolean;
  effectiveRole: UserRole;
  isEditModeActive: boolean;
  toggleEditMode: () => void;
  setEditMode: (active: boolean) => void;
  selectedElementKey: string | null;
  setSelectedElementKey: (key: string | null) => void;
  isEditToolbarExpanded: boolean;
  setIsEditToolbarExpanded: (expanded: boolean) => void;
  currentPageContext: PageContext;
  setCurrentPageContext: (ctx: PageContext) => void;
  
  // Editor Modals Triggers
  activeEditingElement: Partial<CmsElementConfig> | null;
  openEditor: (element: Partial<CmsElementConfig>, onSaved?: (saved: CmsElementConfig) => void) => void;
  closeEditor: () => void;

  isAddModalOpen: boolean;
  openAddModal: (customOptions?: { defaultType?: string; onAdded?: (elem: CmsElementConfig) => void }) => void;
  closeAddModal: () => void;

  activeDeletingElement: CmsElementConfig | null;
  deletingImpact: ImpactAssessment | null;
  openDeleteModal: (element: CmsElementConfig, onDeleted?: () => void) => void;
  closeDeleteModal: () => void;

  isReorderModalOpen: boolean;
  reorderItemsList: CmsElementConfig[];
  openReorderModal: (items: CmsElementConfig[], onReordered?: (ids: string[]) => void) => void;
  closeReorderModal: () => void;

  isHistoryModalOpen: boolean;
  openHistoryModal: () => void;
  closeHistoryModal: () => void;

  isFormatModalOpen: boolean;
  openFormatModal: (formatToEdit?: CmsDynamicFormat | null) => void;
  closeFormatModal: () => void;
  activeEditingFormat: CmsDynamicFormat | null;

  // Universal Format Editor System (A-to-Z)
  isUniversalFormatEditorOpen: boolean;
  openUniversalFormatEditor: (formatId?: string | null, initialTab?: any) => void;
  closeUniversalFormatEditor: () => void;
  activeUniversalFormatId: string | null;

  isThemeModalOpen: boolean;
  openThemeModal: () => void;
  closeThemeModal: () => void;

  isHeaderNavModalOpen: boolean;
  openHeaderNavModal: () => void;
  closeHeaderNavModal: () => void;

  unsavedChangesCount: number;
  triggerRefresh: () => void;
  refreshTick: number;
}

const defaultContextValue: PageContext = {
  pageKey: 'home',
  pageTitleBn: 'হোম পেজ',
  pageType: 'home',
};

const AdminEditContext = createContext<AdminEditContextType | null>(null);

export const AdminEditProvider: React.FC<{
  currentUser: UserProfile | null;
  children: React.ReactNode;
}> = ({ currentUser, children }) => {
  // Strictly compute real admin authority (requires verified server token or Firebase session)
  const isRealAdmin = authService.isVerifiedAdmin(currentUser);

  const [previewMode, setPreviewModeState] = useState<AdminPreviewMode>(() => {
    if (!isRealAdmin) return 'admin';
    try {
      const saved = sessionStorage.getItem('hasiblearn_admin_preview_mode') as AdminPreviewMode | null;
      return saved === 'student' || saved === 'teacher' ? saved : 'admin';
    } catch {
      return 'admin';
    }
  });

  // When Admin previews Student/Teacher mode, hide ALL Admin UI & Edit buttons automatically!
  const isPreviewMode = isRealAdmin && previewMode !== 'admin';
  const isAdmin = isRealAdmin && previewMode === 'admin';
  const effectiveRole: UserRole = isRealAdmin
    ? previewMode
    : (currentUser?.role || 'student');

  const setPreviewMode = useCallback(
    (mode: AdminPreviewMode) => {
      if (!isRealAdmin) return;
      setPreviewModeState(mode);
      if (mode !== 'admin') {
        setIsEditModeActive(false);
        try {
          sessionStorage.setItem('hasiblearn_admin_edit_active', 'false');
        } catch {}
      }
      try {
        sessionStorage.setItem('hasiblearn_admin_preview_mode', mode);
      } catch {}
    },
    [isRealAdmin]
  );

  const [isEditModeActive, setIsEditModeActive] = useState<boolean>(() => {
    if (!isAdmin) return false;
    try {
      return sessionStorage.getItem('hasiblearn_admin_edit_active') === 'true';
    } catch {
      return false;
    }
  });

  const [selectedElementKey, setSelectedElementKey] = useState<string | null>(null);
  const [isEditToolbarExpanded, setIsEditToolbarExpanded] = useState(false);

  const [currentPageContext, setCurrentPageContext] = useState<PageContext>(defaultContextValue);
  const [activeEditingElement, setActiveEditingElement] = useState<Partial<CmsElementConfig> | null>(null);
  const [editorCallback, setEditorCallback] = useState<((saved: CmsElementConfig) => void) | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalOptions, setAddModalOptions] = useState<{
    defaultType?: string;
    onAdded?: (elem: CmsElementConfig) => void;
  }>({});

  const [activeDeletingElement, setActiveDeletingElement] = useState<CmsElementConfig | null>(null);
  const [deletingImpact, setDeletingImpact] = useState<ImpactAssessment | null>(null);
  const [deleteCallback, setDeleteCallback] = useState<(() => void) | null>(null);

  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
  const [reorderItemsList, setReorderItemsList] = useState<CmsElementConfig[]>([]);
  const [reorderCallback, setReorderCallback] = useState<((ids: string[]) => void) | null>(null);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isFormatModalOpen, setIsFormatModalOpen] = useState(false);
  const [activeEditingFormat, setActiveEditingFormat] = useState<CmsDynamicFormat | null>(null);

  // Universal Format Editor System (A-to-Z)
  const [isUniversalFormatEditorOpen, setIsUniversalFormatEditorOpen] = useState(false);
  const [activeUniversalFormatId, setActiveUniversalFormatId] = useState<string | null>(null);
  const [universalInitialTab, setUniversalInitialTab] = useState<any>('overview');

  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isHeaderNavModalOpen, setIsHeaderNavModalOpen] = useState(false);

  const [unsavedChangesCount, setUnsavedChangesCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  // If user loses admin role or logs out, immediately revoke edit mode and preview mode
  useEffect(() => {
    if (!isRealAdmin && previewMode !== 'admin') {
      setPreviewModeState('admin');
      try {
        sessionStorage.removeItem('hasiblearn_admin_preview_mode');
      } catch {}
    }
    if (!isAdmin && isEditModeActive) {
      setIsEditModeActive(false);
      setSelectedElementKey(null);
      setIsEditToolbarExpanded(false);
      try {
        sessionStorage.removeItem('hasiblearn_admin_edit_active');
      } catch {}
    }
  }, [isRealAdmin, previewMode, isAdmin, isEditModeActive]);

  const toggleEditMode = useCallback(() => {
    if (!isAdmin) return;
    setIsEditModeActive((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedElementKey(null);
        setIsEditToolbarExpanded(false);
      }
      try {
        sessionStorage.setItem('hasiblearn_admin_edit_active', String(next));
      } catch {}
      return next;
    });
  }, [isAdmin]);

  const setEditMode = useCallback(
    (active: boolean) => {
      if (!isAdmin) return;
      setIsEditModeActive(active);
      if (!active) {
        setSelectedElementKey(null);
        setIsEditToolbarExpanded(false);
      }
      try {
        sessionStorage.setItem('hasiblearn_admin_edit_active', String(active));
      } catch {}
    },
    [isAdmin]
  );

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const openEditor = useCallback(
    (element: Partial<CmsElementConfig>, onSaved?: (saved: CmsElementConfig) => void) => {
      if (!isAdmin) return;
      setActiveEditingElement(element);
      if (onSaved) setEditorCallback(() => onSaved);
    },
    [isAdmin]
  );

  const closeEditor = useCallback(() => {
    setActiveEditingElement(null);
    setEditorCallback(null);
  }, []);

  const openAddModal = useCallback(
    (options?: { defaultType?: string; onAdded?: (elem: CmsElementConfig) => void }) => {
      if (!isAdmin) return;
      setAddModalOptions(options || {});
      setIsAddModalOpen(true);
    },
    [isAdmin]
  );

  const closeAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    setAddModalOptions({});
  }, []);

  const openDeleteModal = useCallback(
    (element: CmsElementConfig, onDeleted?: () => void) => {
      if (!isAdmin) return;
      const impact = cmsService.assessDeletionImpact(element);
      setActiveDeletingElement(element);
      setDeletingImpact(impact);
      if (onDeleted) setDeleteCallback(() => onDeleted);
    },
    [isAdmin]
  );

  const closeDeleteModal = useCallback(() => {
    setActiveDeletingElement(null);
    setDeletingImpact(null);
    setDeleteCallback(null);
  }, []);

  const openReorderModal = useCallback(
    (items: CmsElementConfig[], onReordered?: (ids: string[]) => void) => {
      if (!isAdmin) return;
      setReorderItemsList(items);
      setIsReorderModalOpen(true);
      if (onReordered) setReorderCallback(() => onReordered);
    },
    [isAdmin]
  );

  const closeReorderModal = useCallback(() => {
    setIsReorderModalOpen(false);
    setReorderItemsList([]);
    setReorderCallback(null);
  }, []);

  const openHistoryModal = useCallback(() => {
    if (!isAdmin) return;
    setIsHistoryModalOpen(true);
  }, [isAdmin]);

  const closeHistoryModal = useCallback(() => {
    setIsHistoryModalOpen(false);
  }, []);

  const openFormatModal = useCallback(
    (fmt?: CmsDynamicFormat | null) => {
      if (!isAdmin) return;
      setActiveEditingFormat(fmt || null);
      setIsFormatModalOpen(true);
    },
    [isAdmin]
  );

  const closeFormatModal = useCallback(() => {
    setIsFormatModalOpen(false);
    setActiveEditingFormat(null);
  }, []);

  const openThemeModal = useCallback(() => {
    if (!isAdmin) return;
    setIsThemeModalOpen(true);
  }, [isAdmin]);

  const closeThemeModal = useCallback(() => {
    setIsThemeModalOpen(false);
  }, []);

  const openHeaderNavModal = useCallback(() => {
    if (!isAdmin) return;
    setIsHeaderNavModalOpen(true);
  }, [isAdmin]);

  const closeHeaderNavModal = useCallback(() => {
    setIsHeaderNavModalOpen(false);
  }, []);

  // Universal Format Editor System (A-to-Z)
  const openUniversalFormatEditor = useCallback(
    (formatId?: string | null, initialTab?: any) => {
      if (!isAdmin) return;
      setActiveUniversalFormatId(formatId || null);
      setUniversalInitialTab(initialTab || 'overview');
      setIsUniversalFormatEditorOpen(true);
    },
    [isAdmin]
  );

  const closeUniversalFormatEditor = useCallback(() => {
    setIsUniversalFormatEditorOpen(false);
    setActiveUniversalFormatId(null);
  }, []);

  useEffect(() => {
    const handleCustomOpen = (e: any) => {
      if (isAdmin && e.detail) {
        openUniversalFormatEditor(e.detail.formatId, e.detail.initialTab);
      }
    };
    window.addEventListener('open-universal-format-editor', handleCustomOpen);
    return () => window.removeEventListener('open-universal-format-editor', handleCustomOpen);
  }, [isAdmin, openUniversalFormatEditor]);

  return (
    <AdminEditContext.Provider
      value={{
        isAdmin,
        isRealAdmin,
        previewMode,
        setPreviewMode,
        isPreviewMode,
        effectiveRole,
        isEditModeActive: isAdmin && isEditModeActive,
        toggleEditMode,
        setEditMode,
        selectedElementKey,
        setSelectedElementKey,
        isEditToolbarExpanded,
        setIsEditToolbarExpanded,
        currentPageContext,
        setCurrentPageContext,
        activeEditingElement,
        openEditor,
        closeEditor,
        isAddModalOpen,
        openAddModal,
        closeAddModal,
        activeDeletingElement,
        deletingImpact,
        openDeleteModal,
        closeDeleteModal,
        isReorderModalOpen,
        reorderItemsList,
        openReorderModal,
        closeReorderModal,
        isHistoryModalOpen,
        openHistoryModal,
        closeHistoryModal,
        isFormatModalOpen,
        openFormatModal,
        closeFormatModal,
        activeEditingFormat,
        isUniversalFormatEditorOpen,
        openUniversalFormatEditor,
        closeUniversalFormatEditor,
        activeUniversalFormatId,
        isThemeModalOpen,
        openThemeModal,
        closeThemeModal,
        isHeaderNavModalOpen,
        openHeaderNavModal,
        closeHeaderNavModal,
        unsavedChangesCount,
        triggerRefresh,
        refreshTick,
      }}
    >
      {children}
      {isAdmin && (
        <UniversalFormatEditorModal
          isOpen={isUniversalFormatEditorOpen}
          formatId={activeUniversalFormatId}
          initialTab={universalInitialTab}
          onClose={closeUniversalFormatEditor}
        />
      )}
    </AdminEditContext.Provider>
  );
};

export const useAdminEdit = () => {
  const ctx = useContext(AdminEditContext);
  if (!ctx) {
    return {
      isAdmin: false,
      isRealAdmin: false,
      previewMode: 'admin' as AdminPreviewMode,
      setPreviewMode: () => {},
      isPreviewMode: false,
      effectiveRole: 'student' as UserRole,
      isEditModeActive: false,
      toggleEditMode: () => {},
      setEditMode: () => {},
      selectedElementKey: null,
      setSelectedElementKey: () => {},
      isEditToolbarExpanded: false,
      setIsEditToolbarExpanded: () => {},
      currentPageContext: defaultContextValue,
      setCurrentPageContext: () => {},
      activeEditingElement: null,
      openEditor: () => {},
      closeEditor: () => {},
      isAddModalOpen: false,
      openAddModal: () => {},
      closeAddModal: () => {},
      activeDeletingElement: null,
      deletingImpact: null,
      openDeleteModal: () => {},
      closeDeleteModal: () => {},
      isReorderModalOpen: false,
      reorderItemsList: [],
      openReorderModal: () => {},
      closeReorderModal: () => {},
      isHistoryModalOpen: false,
      openHistoryModal: () => {},
      closeHistoryModal: () => {},
      isFormatModalOpen: false,
      openFormatModal: () => {},
      closeFormatModal: () => {},
      activeEditingFormat: null,
      isUniversalFormatEditorOpen: false,
      openUniversalFormatEditor: () => {},
      closeUniversalFormatEditor: () => {},
      activeUniversalFormatId: null,
      isThemeModalOpen: false,
      openThemeModal: () => {},
      closeThemeModal: () => {},
      isHeaderNavModalOpen: false,
      openHeaderNavModal: () => {},
      closeHeaderNavModal: () => {},
      unsavedChangesCount: 0,
      triggerRefresh: () => {},
      refreshTick: 0,
    };
  }
  return ctx;
};
