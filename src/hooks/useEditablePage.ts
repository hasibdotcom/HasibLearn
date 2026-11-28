import { useState, useEffect, useCallback } from 'react';
import { useAdminEdit } from '../context/AdminEditContext';
import { cmsService } from '../services/cmsService';
import {
  CmsPageConfig,
  CmsElementConfig,
  PageContext,
} from '../types/cms';

export interface UseEditablePageResult {
  pageConfig: CmsPageConfig | null;
  elements: CmsElementConfig[];
  overrides: Record<string, any>;
  isEditModeActive: boolean;
  isAdmin: boolean;
  saveElement: (element: CmsElementConfig) => Promise<boolean>;
  deleteElement: (elementId: string, reason?: string) => Promise<boolean>;
  saveOverride: (key: string, value: any) => Promise<boolean>;
  refreshPage: () => void;
}

export function useEditablePage(
  context: PageContext,
  fallbackDefaults?: {
    pageTitleBn: string;
    pageType: string;
    elements?: CmsElementConfig[];
    overrides?: Record<string, any>;
  }
): UseEditablePageResult {
  const {
    isAdmin,
    isEditModeActive,
    setCurrentPageContext,
    refreshTick,
  } = useAdminEdit();

  const [pageConfig, setPageConfig] = useState<CmsPageConfig | null>(null);

  // Set the current page context in the global AdminEditContext when this page mounts
  useEffect(() => {
    setCurrentPageContext(context);
  }, [context.pageKey, context.pageTitleBn, context.pageType]);

  const loadData = useCallback(async (force = false) => {
    const config = await cmsService.getPageConfig(context.pageKey, fallbackDefaults, force);
    setPageConfig(config);
  }, [context.pageKey]);

  useEffect(() => {
    loadData(refreshTick > 0);

    // Subscribe to external mutations on this page
    const unsubscribe = cmsService.subscribe((updatedKey) => {
      if (updatedKey === context.pageKey) {
        loadData(false);
      }
    });

    return () => unsubscribe();
  }, [loadData, refreshTick]);

  const saveElement = useCallback(
    async (element: CmsElementConfig) => {
      const ok = await cmsService.saveElement(element, context);
      if (ok) await loadData();
      return ok;
    },
    [context, loadData]
  );

  const deleteElement = useCallback(
    async (elementId: string, reason?: string) => {
      const ok = await cmsService.deleteElement(elementId, context.pageKey, reason);
      if (ok) await loadData();
      return ok;
    },
    [context.pageKey, loadData]
  );

  const saveOverride = useCallback(
    async (key: string, value: any) => {
      const ok = await cmsService.savePageOverride(context.pageKey, key, value, context);
      if (ok) await loadData();
      return ok;
    },
    [context, loadData]
  );

  return {
    pageConfig,
    elements: pageConfig?.elements || fallbackDefaults?.elements || [],
    overrides: pageConfig?.overrides || fallbackDefaults?.overrides || {},
    isEditModeActive,
    isAdmin,
    saveElement,
    deleteElement,
    saveOverride,
    refreshPage: loadData,
  };
}
