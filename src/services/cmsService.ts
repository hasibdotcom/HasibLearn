/**
 * HasibLearn Universal CMS Service
 * Client-side interface to Server-side CMS Engine with Persistence & Caching
 */

import {
  CmsElementConfig,
  CmsDynamicFormat,
  CmsPageConfig,
  CmsAuditLogEntry,
  CmsVersionHistory,
  PageContext,
  ImpactAssessment,
} from '../types/cms';
import { safeApiFetch } from './apiConfig';

const CMS_CACHE_PREFIX = 'hasiblearn_cms_cache_';
const CMS_FORMATS_CACHE = 'hasiblearn_cms_formats_cache';

class CmsService {
  private localOverrides: Map<string, CmsPageConfig> = new Map();
  private dynamicFormatsCache: CmsDynamicFormat[] = [];
  private listeners: Set<(pageKey: string) => void> = new Set();
  private pendingRequests: Map<string, Promise<CmsPageConfig>> = new Map();

  constructor() {
    this.loadInitialCachedFormats();
  }

  private loadInitialCachedFormats() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(CMS_FORMATS_CACHE);
        if (stored) {
          this.dynamicFormatsCache = JSON.parse(stored);
        }
      }
    } catch {}
  }

  public subscribe(listener: (pageKey: string) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(pageKey: string) {
    this.listeners.forEach((fn) => {
      try {
        fn(pageKey);
      } catch (err) {
        console.error('[CmsService notify error]', err);
      }
    });
  }

  private revalidatedPagesInSession: Set<string> = new Set();

  /**
   * Fetch published page configuration (works for students & admins)
   */
  public async getPageConfig(
    pageKey: string,
    fallbackDefaults?: {
      pageTitleBn: string;
      pageType: string;
      elements?: CmsElementConfig[];
      overrides?: Record<string, any>;
    },
    forceRefresh = false
  ): Promise<CmsPageConfig> {
    if (!forceRefresh) {
      // 1. Check in-memory cache first
      if (this.localOverrides.has(pageKey)) {
        return this.localOverrides.get(pageKey)!;
      }

      // 2. Check localStorage cache (with one-time background revalidation per session)
      try {
        if (typeof localStorage !== 'undefined') {
          const cached = localStorage.getItem(CMS_CACHE_PREFIX + pageKey);
          if (cached) {
            const parsed = JSON.parse(cached) as CmsPageConfig;
            this.localOverrides.set(pageKey, parsed);
            if (!this.revalidatedPagesInSession.has(pageKey)) {
              this.revalidatedPagesInSession.add(pageKey);
              void this.revalidatePageInBackground(pageKey, parsed.updatedAt);
            }
            return parsed;
          }
        }
      } catch {}
    } else {
      this.pendingRequests.delete(pageKey);
    }

    // Deduplicate in-flight fetches for this pageKey
    if (this.pendingRequests.has(pageKey)) {
      return this.pendingRequests.get(pageKey)!;
    }

    const fetchPromise = (async () => {
      // 3. Attempt server fetch
      try {
        const res = await safeApiFetch(`/api/cms/pages/${encodeURIComponent(pageKey)}`, {
          timeoutMs: 3500,
        });
        if (res && res.ok) {
          if (res.data?.config) {
            const serverConfig: CmsPageConfig = res.data.config;
            this.localOverrides.set(pageKey, serverConfig);
            try {
              if (typeof localStorage !== 'undefined') {
                localStorage.setItem(CMS_CACHE_PREFIX + pageKey, JSON.stringify(serverConfig));
              }
            } catch {}
            return serverConfig;
          } else if (forceRefresh) {
            const emptyConfig: CmsPageConfig = {
              pageKey,
              pageTitleBn: fallbackDefaults?.pageTitleBn || 'পেজ',
              pageType: fallbackDefaults?.pageType || 'generic',
              elements: fallbackDefaults?.elements || [],
              overrides: fallbackDefaults?.overrides || {},
              dynamicFormats: [],
              updatedAt: new Date().toISOString(),
            };
            this.localOverrides.set(pageKey, emptyConfig);
            try {
              if (typeof localStorage !== 'undefined') {
                localStorage.removeItem(CMS_CACHE_PREFIX + pageKey);
              }
            } catch {}
            return emptyConfig;
          }
        }
      } catch {
        // Quietly fall back to safe local defaults
      }

      // 4. Return in-memory or fallback defaults
      const current = this.localOverrides.get(pageKey);
      if (current) return current;

      const safeDefault: CmsPageConfig = {
        pageKey,
        pageTitleBn: fallbackDefaults?.pageTitleBn || 'পেজ',
        pageType: fallbackDefaults?.pageType || 'generic',
        elements: fallbackDefaults?.elements || [],
        overrides: fallbackDefaults?.overrides || {},
        dynamicFormats: [],
        updatedAt: new Date().toISOString(),
      };
      this.localOverrides.set(pageKey, safeDefault);
      return safeDefault;
    })().finally(() => {
      this.pendingRequests.delete(pageKey);
    });

    this.pendingRequests.set(pageKey, fetchPromise);
    return fetchPromise;
  }

  /**
   * Quietly revalidate a locally cached page config against the live backend
   */
  private async revalidatePageInBackground(pageKey: string, cachedUpdatedAt?: string): Promise<void> {
    try {
      const res = await safeApiFetch(`/api/cms/pages/${encodeURIComponent(pageKey)}`, {
        timeoutMs: 3500,
      });
      if (res && res.ok && res.data?.config) {
        const serverConfig: CmsPageConfig = res.data.config;
        if (serverConfig.updatedAt !== cachedUpdatedAt) {
          this.localOverrides.set(pageKey, serverConfig);
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(CMS_CACHE_PREFIX + pageKey, JSON.stringify(serverConfig));
            }
          } catch {}
          this.notify(pageKey);
        }
      }
    } catch {
      // Ignore offline/network errors during background refresh
    }
  }

  /**
   * Force reload a page config from the backend and notify all mounted subscribers
   */
  public async refreshPage(pageKey: string): Promise<CmsPageConfig> {
    const updated = await this.getPageConfig(pageKey, undefined, true);
    this.notify(pageKey);
    return updated;
  }

  /**
   * Clear all local CMS page caches and force revalidation
   */
  public invalidateAllCaches(): void {
    const keys = Array.from(this.localOverrides.keys());
    this.localOverrides.clear();
    this.revalidatedPagesInSession.clear();
    try {
      if (typeof localStorage !== 'undefined') {
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith(CMS_CACHE_PREFIX)) {
            localStorage.removeItem(k);
          }
        });
      }
    } catch {}
    keys.forEach((k) => {
      this.refreshPage(k).catch(() => {});
    });
  }

  private persistPageConfigCache(pageKey: string, config: CmsPageConfig): void {
    this.localOverrides.set(pageKey, config);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CMS_CACHE_PREFIX + pageKey, JSON.stringify(config));
      }
    } catch {}
    this.notify(pageKey);
  }

  /**
   * Save or update an element configuration (Admin only)
   */
  public async saveElement(element: CmsElementConfig, context: PageContext): Promise<boolean> {
    const pageKey = element.pageKey || context.pageKey;

    const currentConfig = await this.getPageConfig(pageKey);
    const previousConfig: CmsPageConfig = JSON.parse(JSON.stringify(currentConfig));
    const existingIndex = currentConfig.elements.findIndex(
      (e) => e.id === element.id || e.elementKey === element.elementKey
    );

    const updatedElements = [...currentConfig.elements];
    if (existingIndex >= 0) {
      updatedElements[existingIndex] = {
        ...updatedElements[existingIndex],
        ...element,
        updatedAt: new Date().toISOString(),
      };
    } else {
      updatedElements.push({
        ...element,
        id: element.id || `elem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        order: element.order ?? updatedElements.length + 1,
        visibility: element.visibility ?? true,
        updatedAt: new Date().toISOString(),
      });
    }

    const updatedDeleted = (currentConfig.deletedElementIds || []).filter(
      (id) => id !== element.id && id !== element.elementKey
    );

    const updatedConfig: CmsPageConfig = {
      ...currentConfig,
      elements: updatedElements,
      deletedElementIds: updatedDeleted,
      updatedAt: new Date().toISOString(),
    };
    this.persistPageConfigCache(pageKey, updatedConfig);

    // Call server endpoint
    try {
      const res = await safeApiFetch('/api/admin/cms/elements', {
        method: 'POST',
        body: JSON.stringify({
          element,
          context,
        }),
      });
      if (!res?.ok) {
        this.persistPageConfigCache(pageKey, previousConfig);
        return false;
      }
      return true;
    } catch (err) {
      console.error('[CmsService saveElement failed]', err);
      this.persistPageConfigCache(pageKey, previousConfig);
      return false;
    }
  }

  /**
   * Delete an element (Admin only)
   */
  public async deleteElement(
    elementId: string,
    pageKey: string,
    reason?: string
  ): Promise<boolean> {
    const currentConfig = await this.getPageConfig(pageKey);
    const previousConfig: CmsPageConfig = JSON.parse(JSON.stringify(currentConfig));
    const updatedElements = currentConfig.elements.filter((e) => e.id !== elementId && e.elementKey !== elementId);
    const currentDeleted = currentConfig.deletedElementIds || [];
    const updatedDeleted = Array.from(new Set([...currentDeleted, elementId]));

    const updatedConfig: CmsPageConfig = {
      ...currentConfig,
      elements: updatedElements,
      deletedElementIds: updatedDeleted,
      updatedAt: new Date().toISOString(),
    };
    this.persistPageConfigCache(pageKey, updatedConfig);

    try {
      const res = await safeApiFetch(`/api/admin/cms/elements/${encodeURIComponent(elementId)}`, {
        method: 'DELETE',
        body: JSON.stringify({ pageKey, reason }),
      });
      if (!res?.ok) {
        this.persistPageConfigCache(pageKey, previousConfig);
        return false;
      }
      return true;
    } catch (err) {
      console.error('[CmsService deleteElement failed]', err);
      this.persistPageConfigCache(pageKey, previousConfig);
      return false;
    }
  }

  /**
   * Reorder elements on a page
   */
  public async reorderElements(
    pageKey: string,
    orderedIds: string[],
    elementsToUpsert?: Partial<CmsElementConfig>[],
    context?: PageContext
  ): Promise<boolean> {
    const currentConfig = await this.getPageConfig(pageKey);
    const previousConfig: CmsPageConfig = JSON.parse(JSON.stringify(currentConfig));
    const elementMap = new Map<string, CmsElementConfig>(
      currentConfig.elements.map((e) => [e.id, e])
    );

    if (Array.isArray(elementsToUpsert)) {
      const nowIso = new Date().toISOString();
      elementsToUpsert.forEach((incoming) => {
        if (!incoming || !incoming.id) return;
        const id = String(incoming.id);
        const existing = elementMap.get(id);
        elementMap.set(id, {
          ...(existing || {
            id,
            pageKey,
            elementKey: incoming.elementKey || id,
            type: incoming.type || 'structure',
            titleBn: incoming.titleBn || '',
            visibility: incoming.visibility !== false,
            order: incoming.order || 1,
            createdAt: nowIso,
            updatedAt: nowIso,
          }),
          ...incoming,
          id,
          pageKey,
          updatedAt: nowIso,
        } as CmsElementConfig);
      });
    }

    const reordered: CmsElementConfig[] = [];
    orderedIds.forEach((id, index) => {
      const item = elementMap.get(id);
      if (item) {
        reordered.push({ ...item, order: index + 1 });
        elementMap.delete(id);
      }
    });
    elementMap.forEach((item) => {
      reordered.push({ ...item, order: reordered.length + 1 });
    });

    const updatedConfig: CmsPageConfig = {
      ...currentConfig,
      elements: reordered,
      updatedAt: new Date().toISOString(),
    };
    this.persistPageConfigCache(pageKey, updatedConfig);

    try {
      const res = await safeApiFetch('/api/admin/cms/reorder', {
        method: 'POST',
        body: JSON.stringify({
          pageKey,
          orderedIds,
          ...(Array.isArray(elementsToUpsert) && elementsToUpsert.length > 0
            ? { elements: reordered }
            : {}),
          ...(context ? { context } : {}),
        }),
      });
      if (!res?.ok) {
        this.persistPageConfigCache(pageKey, previousConfig);
        return false;
      }
      return true;
    } catch {
      this.persistPageConfigCache(pageKey, previousConfig);
      return false;
    }
  }

  /**
   * Save a page-level override property (e.g. titleBn, descriptionBn, banner)
   */
  public async savePageOverride(
    pageKey: string,
    key: string,
    value: any,
    context: PageContext
  ): Promise<boolean> {
    const currentConfig = await this.getPageConfig(pageKey);
    const previousConfig: CmsPageConfig = JSON.parse(JSON.stringify(currentConfig));
    const updatedOverrides = {
      ...currentConfig.overrides,
      [key]: value,
    };
    const updatedConfig: CmsPageConfig = {
      ...currentConfig,
      overrides: updatedOverrides,
      updatedAt: new Date().toISOString(),
    };
    this.persistPageConfigCache(pageKey, updatedConfig);

    try {
      const res = await safeApiFetch('/api/admin/cms/page-overrides', {
        method: 'POST',
        body: JSON.stringify({ pageKey, key, value, context }),
      });
      if (!res?.ok) {
        this.persistPageConfigCache(pageKey, previousConfig);
        return false;
      }
      return true;
    } catch {
      this.persistPageConfigCache(pageKey, previousConfig);
      return false;
    }
  }

  private persistDynamicFormatsCache(formats: CmsDynamicFormat[]): void {
    this.dynamicFormatsCache = formats;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CMS_FORMATS_CACHE, JSON.stringify(formats));
      }
    } catch {}
    this.notify('global_formats');
  }

  /**
   * Dynamic Formats CRUD
   */
  public async getDynamicFormats(): Promise<CmsDynamicFormat[]> {
    try {
      const res = await safeApiFetch('/api/cms/formats', { timeoutMs: 3000 });
      if (res.ok && Array.isArray(res.data?.formats)) {
        this.persistDynamicFormatsCache(res.data.formats);
        return this.dynamicFormatsCache;
      }
    } catch {}
    return this.dynamicFormatsCache;
  }

  public async saveDynamicFormat(format: CmsDynamicFormat): Promise<boolean> {
    const previousFormats: CmsDynamicFormat[] = JSON.parse(JSON.stringify(this.dynamicFormatsCache));
    const nextFormats = [...this.dynamicFormatsCache];
    const idx = nextFormats.findIndex((f) => f.id === format.id);
    if (idx >= 0) {
      nextFormats[idx] = { ...format, updatedAt: new Date().toISOString() };
    } else {
      nextFormats.push({
        ...format,
        id: format.id || `fmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    this.persistDynamicFormatsCache(nextFormats);

    try {
      const res = await safeApiFetch('/api/admin/cms/formats', {
        method: 'POST',
        body: JSON.stringify(format),
      });
      if (!res?.ok) {
        this.persistDynamicFormatsCache(previousFormats);
        return false;
      }
      return true;
    } catch {
      this.persistDynamicFormatsCache(previousFormats);
      return false;
    }
  }

  public async deleteDynamicFormat(formatId: string): Promise<boolean> {
    const previousFormats: CmsDynamicFormat[] = JSON.parse(JSON.stringify(this.dynamicFormatsCache));
    this.persistDynamicFormatsCache(this.dynamicFormatsCache.filter((f) => f.id !== formatId));

    try {
      const res = await safeApiFetch(`/api/admin/cms/formats/${encodeURIComponent(formatId)}`, {
        method: 'DELETE',
      });
      if (!res?.ok) {
        this.persistDynamicFormatsCache(previousFormats);
        return false;
      }
      return true;
    } catch {
      this.persistDynamicFormatsCache(previousFormats);
      return false;
    }
  }

  /**
   * Version History & Rollback
   */
  public async getVersionHistory(pageKey: string): Promise<CmsVersionHistory[]> {
    try {
      const res = await safeApiFetch(`/api/admin/cms/history/${encodeURIComponent(pageKey)}`);
      if (res.ok && Array.isArray(res.data?.history)) {
        return res.data.history;
      }
    } catch {}
    return [];
  }

  public async restoreVersion(historyId: string, pageKey: string): Promise<boolean> {
    try {
      const res = await safeApiFetch(`/api/admin/cms/history/${encodeURIComponent(historyId)}/restore`, {
        method: 'POST',
        body: JSON.stringify({ pageKey }),
      });
      if (res.ok && res.data?.restoredConfig) {
        this.localOverrides.set(pageKey, res.data.restoredConfig);
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(CMS_CACHE_PREFIX + pageKey, JSON.stringify(res.data.restoredConfig));
          }
        } catch {}
        this.notify(pageKey);
        return true;
      }
    } catch {}
    return false;
  }

  /**
   * Audit Logs
   */
  public async getAuditLogs(pageKey?: string): Promise<CmsAuditLogEntry[]> {
    try {
      const query = pageKey ? `?pageKey=${encodeURIComponent(pageKey)}` : '';
      const res = await safeApiFetch(`/api/admin/cms/audit-logs${query}`);
      if (res.ok && Array.isArray(res.data?.logs)) {
        return res.data.logs;
      }
    } catch {}
    return [];
  }

  /**
   * Pre-deletion impact assessment calculator
   */
  public assessDeletionImpact(element: CmsElementConfig): ImpactAssessment {
    const meta = element.metadata || {};
    const childCounts = {
      chapters: typeof meta.chaptersCount === 'number' ? meta.chaptersCount : undefined,
      questions: typeof meta.questionsCount === 'number' ? meta.questionsCount : undefined,
      notes: typeof meta.notesCount === 'number' ? meta.notesCount : undefined,
      exams: typeof meta.examsCount === 'number' ? meta.examsCount : undefined,
      subItems: typeof meta.subItemsCount === 'number' ? meta.subItemsCount : undefined,
    };

    const hasChildren = Object.values(childCounts).some((c) => typeof c === 'number' && c > 0);

    return {
      entityTitle: element.titleBn || 'নির্বাচিত উপাদান',
      entityType: element.type,
      childCounts,
      hasChildren,
      warningMessage: hasChildren
        ? `সতর্কতা: এই উপাদানটির অধীনস্থ তথ্য রয়েছে। স্থায়ীভাবে মুছে ফেললে সংশ্লিষ্ট চাইল্ড ডেটা ক্ষতিগ্রস্ত হতে পারে।`
        : undefined,
    };
  }

  /**
   * Synchronously retrieve cached element config by pageKey and elementKey
   */
  public getElementSync(pageKey: string, elementKey: string): CmsElementConfig | undefined {
    const config = this.localOverrides.get(pageKey);
    return config?.elements?.find((e) => e.elementKey === elementKey || e.id === elementKey);
  }

  /**
   * Safe text accessor with fallback to default text
   */
  public renderText(
    pageKey: string,
    elementKey: string,
    defaultText: string,
    field: 'titleBn' | 'subtitleBn' | 'descriptionBn' = 'titleBn'
  ): string {
    const elem = this.getElementSync(pageKey, elementKey);
    if (!elem) return defaultText;
    const val = elem[field];
    return typeof val === 'string' && val.trim() ? val : defaultText;
  }

  /**
   * Duplicate an existing element with a new unique key and ID
   */
  public async duplicateElement(
    sourceElement: CmsElementConfig,
    context: PageContext
  ): Promise<CmsElementConfig | null> {
    const timestamp = Date.now();
    const newId = `elem_${timestamp}_${Math.random().toString(36).substring(2, 6)}`;
    const newElementKey = `${sourceElement.elementKey}_copy_${timestamp.toString().slice(-4)}`;
    const duplicated: CmsElementConfig = {
      ...sourceElement,
      id: newId,
      elementKey: newElementKey,
      titleBn: `${sourceElement.titleBn} (কপি)`,
      titleEn: sourceElement.titleEn ? `${sourceElement.titleEn} (Copy)` : undefined,
      order: (sourceElement.order || 0) + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const success = await this.saveElement(duplicated, context);
    return success ? duplicated : null;
  }

  /**
   * Toggle visibility of an element
   */
  public async toggleVisibility(
    element: CmsElementConfig,
    context: PageContext
  ): Promise<boolean> {
    const updated: CmsElementConfig = {
      ...element,
      visibility: !element.visibility,
      updatedAt: new Date().toISOString(),
    };
    return await this.saveElement(updated, context);
  }

  /**
   * Restore an element to default (removes CMS override and un-deletes)
   */
  public async restoreElementDefault(
    elementId: string,
    pageKey: string
  ): Promise<boolean> {
    const currentConfig = await this.getPageConfig(pageKey);
    const previousConfig: CmsPageConfig = JSON.parse(JSON.stringify(currentConfig));
    const updatedElements = currentConfig.elements.filter(
      (e) => e.id !== elementId && e.elementKey !== elementId
    );
    const updatedDeleted = (currentConfig.deletedElementIds || []).filter(
      (id) => id !== elementId
    );
    const updatedConfig: CmsPageConfig = {
      ...currentConfig,
      elements: updatedElements,
      deletedElementIds: updatedDeleted,
      updatedAt: new Date().toISOString(),
    };
    this.persistPageConfigCache(pageKey, updatedConfig);

    try {
      const res = await safeApiFetch(`/api/admin/cms/elements/${encodeURIComponent(elementId)}/restore`, {
        method: 'POST',
        body: JSON.stringify({ pageKey }),
      });
      if (!res?.ok) {
        this.persistPageConfigCache(pageKey, previousConfig);
        return false;
      }
      return true;
    } catch {
      this.persistPageConfigCache(pageKey, previousConfig);
      return false;
    }
  }

  /**
   * Merge a static array of items with CMS elements (overrides, additions, deletions, reordering, visibility)
   */
  public mergeContentList<T extends { id: string }>(
    pageKey: string,
    staticItems: T[],
    options?: {
      isAdmin?: boolean;
      itemMapper?: (elem: CmsElementConfig) => T;
      typeFilter?: string;
    }
  ): T[] {
    const pageConfig = this.localOverrides.get(pageKey);
    if (!pageConfig || !Array.isArray(pageConfig.elements)) {
      return staticItems;
    }

    const { isAdmin = false, itemMapper, typeFilter } = options || {};
    const relevantElements = typeFilter
      ? pageConfig.elements.filter((e) => e.type === typeFilter)
      : pageConfig.elements;

    const deletedIds = new Set(pageConfig.deletedElementIds || []);

    // Map of element overrides by elementKey or id
    const overrideMap = new Map<string, CmsElementConfig>();
    relevantElements.forEach((e) => {
      overrideMap.set(e.elementKey, e);
      overrideMap.set(e.id, e);
    });

    const result: T[] = [];
    const matchedElementIds = new Set<string>();

    // 1. Process static items with overrides and deletions
    staticItems.forEach((item) => {
      if (deletedIds.has(item.id)) {
        return; // Deleted items do not render
      }

      const override = overrideMap.get(item.id);
      if (override) {
        matchedElementIds.add(override.id);
        matchedElementIds.add(override.elementKey);

        if (override.status === 'archived') {
          return;
        }

        // Visibility filter: If hidden, non-admins should not see it
        if (!override.visibility && !isAdmin) {
          return;
        }

        // Apply overrides to static item
        const merged: any = {
          ...item,
          title: override.titleBn || (item as any).title,
          titleBn: override.titleBn || (item as any).titleBn,
          name: override.titleBn || (item as any).name,
          nameBn: override.titleBn || (item as any).nameBn,
          subtitle: override.subtitleBn !== undefined ? override.subtitleBn : (item as any).subtitle,
          subtitleBn: override.subtitleBn !== undefined ? override.subtitleBn : (item as any).subtitleBn,
          description: override.descriptionBn !== undefined ? override.descriptionBn : (item as any).description,
          descriptionBn: override.descriptionBn !== undefined ? override.descriptionBn : (item as any).descriptionBn,
          badgeText: override.badgeText !== undefined ? override.badgeText : (item as any).badgeText,
          badge: override.badgeText !== undefined ? override.badgeText : (item as any).badge,
          iconName: override.icon || (item as any).iconName,
          _order: override.order !== undefined ? override.order : (item as any)._order,
          _cmsElement: override,
          _isHidden: !override.visibility,
        };
        result.push(merged);
      } else {
        result.push(item);
      }
    });

    // 2. Append new custom elements added by admin
    if (itemMapper) {
      relevantElements.forEach((elem) => {
        if (!matchedElementIds.has(elem.id) && !matchedElementIds.has(elem.elementKey)) {
          if (!elem.visibility && !isAdmin) {
            return;
          }
          const mapped = itemMapper(elem);
          (mapped as any)._cmsElement = elem;
          (mapped as any)._isHidden = !elem.visibility;
          (mapped as any)._order = elem.order;
          result.push(mapped);
        }
      });
    }

    // 3. Sort by order if available
    result.sort((a: any, b: any) => {
      const orderA = a._order ?? a.order ?? 999;
      const orderB = b._order ?? b.order ?? 999;
      return orderA - orderB;
    });

    return result;
  }
}

export const cmsService = new CmsService();
