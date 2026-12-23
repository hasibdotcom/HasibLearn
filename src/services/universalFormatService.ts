/**
 * HasibLearn Universal Format Management Service
 * Manages all content formats, questions, explanations, exams, videos, PDFs, and files
 * with local caching, real-time subscriber notification, and persistent backend synchronization.
 */

import {
  UniversalFormatRecord,
  FormatQuestionItem,
  FormatExamItem,
  FormatVideoItem,
  FormatPdfItem,
  FormatFileItem,
  UniversalContentStatus,
  FormatCategoryGroup,
} from '../types/universalFormat';
import { SEED_UNIVERSAL_FORMATS } from '../data/seedUniversalFormats';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';
import { authService, isSuperAdmin } from './authService';

const STORAGE_KEY = 'hasiblearn_universal_formats_v1';
const TRASH_STORAGE_KEY = 'hasiblearn_universal_formats_trash_v1';
const DELETED_IDS_KEY = 'hasiblearn_deleted_universal_format_ids';

class UniversalFormatService {
  private formats: Map<string, UniversalFormatRecord> = new Map();
  private trashFormats: Map<string, UniversalFormatRecord> = new Map();
  private deletedIds: Set<string> = new Set();
  private listeners: Set<() => void> = new Set();
  private isLoadedFromBackend: boolean = false;
  private syncInProgress: boolean = false;

  constructor() {
    this.initFromLocal();
    this.syncWithBackend();
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' &&
          (event.payload?.entity === 'universal_format' || event.payload?.entity === 'universal_formats'))
      ) {
        this.syncWithBackend();
      }
    });
  }

  private initFromLocal() {
    try {
      // 1. Preload with seed formats
      SEED_UNIVERSAL_FORMATS.forEach((fmt) => {
        this.formats.set(fmt.id, { ...fmt });
      });

      // 2. Load cached overrides & permanent tombstones from localStorage
      if (typeof localStorage !== 'undefined') {
        const storedDeleted = localStorage.getItem(DELETED_IDS_KEY);
        if (storedDeleted) {
          const parsedDeleted: string[] = JSON.parse(storedDeleted);
          if (Array.isArray(parsedDeleted)) {
            parsedDeleted.forEach((id) => {
              if (typeof id === 'string' && id) this.deletedIds.add(id);
            });
          }
        }

        const trashedIds = new Set<string>();
        const storedTrash = localStorage.getItem(TRASH_STORAGE_KEY);
        if (storedTrash) {
          const parsedTrash: UniversalFormatRecord[] = JSON.parse(storedTrash);
          if (Array.isArray(parsedTrash)) {
            parsedTrash.forEach((t) => {
              if (t?.id && !this.deletedIds.has(t.id)) {
                this.trashFormats.set(t.id, t);
                trashedIds.add(t.id);
              }
            });
          }
        }

        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed: UniversalFormatRecord[] = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((fmt) => {
              if (fmt && fmt.id && !this.deletedIds.has(fmt.id)) {
                this.formats.set(fmt.id, fmt);
              }
            });
          }
        }

        trashedIds.forEach((id) => {
          this.formats.delete(id);
        });
        this.deletedIds.forEach((id) => {
          this.formats.delete(id);
          this.trashFormats.delete(id);
        });

        // Ensure newly introduced system seeds exist locally when not trashed or permanently deleted
        // and backfill studyNotesBn / initial questions if an older cache left them empty
        SEED_UNIVERSAL_FORMATS.forEach((seedFmt) => {
          if (!seedFmt?.id || trashedIds.has(seedFmt.id) || this.deletedIds.has(seedFmt.id)) return;
          const existing = this.formats.get(seedFmt.id);
          if (!existing) {
            this.formats.set(seedFmt.id, { ...seedFmt });
            return;
          }
          if (existing.isSystemDefault !== false) {
            const isBcs50Seed =
              seedFmt.id === 'bcs_prev_50_mental' || seedFmt.id === 'bcs_prev_50_general';
            const isBcs50SubjectSeed =
              seedFmt.id === 'bcs_subj_bangla' ||
              seedFmt.id === 'bcs_subj_english' ||
              seedFmt.id === 'bcs_subj_bangladesh' ||
              seedFmt.id === 'bcs_subj_international' ||
              seedFmt.id === 'bcs_subj_geography' ||
              seedFmt.id === 'bcs_subj_science' ||
              seedFmt.id === 'bcs_subj_ict' ||
              seedFmt.id === 'bcs_subj_math' ||
              seedFmt.id === 'bcs_subj_mental' ||
              seedFmt.id === 'bcs_subj_ethics';
            const isLegacyBcs50Placeholder =
              isBcs50Seed &&
              Array.isArray(existing.questions) &&
              existing.questions.length <= 3 &&
              existing.questions.every(
                (q) =>
                  q &&
                  typeof q.id === 'string' &&
                  (q.id.startsWith('q_50_mental_') || q.id.startsWith('q_50_gen_'))
              );
            const hasWrongFullExamMental =
              seedFmt.id === 'bcs_prev_50_mental' &&
              Array.isArray(existing.questions) &&
              existing.questions.some(
                (q) =>
                  q &&
                  typeof q.id === 'string' &&
                  q.id.startsWith('q_50th_bcs_prev_50_mental_')
              );
            const isLegacyBcsSubjPlaceholder =
              isBcs50SubjectSeed &&
              Array.isArray(existing.questions) &&
              existing.questions.every(
                (q) => q && typeof q.id === 'string' && q.id.startsWith('q_bcs_subj_')
              );
            const needsBcs50Upgrade =
              isBcs50Seed &&
              Array.isArray(existing.questions) &&
              existing.questions.length > 0 &&
              existing.questions.every((q) => q && typeof q.id === 'string' && q.id.startsWith('q_50th_')) &&
              (hasWrongFullExamMental ||
                existing.questions.some(
                  (q) =>
                    (typeof q.explanationBn === 'string' && q.explanationBn.trim().length > 0) ||
                    (typeof q.shortcutFormulaBn === 'string' && q.shortcutFormulaBn.trim().length > 0)
                ) ||
                (seedFmt.id === 'bcs_prev_50_general' &&
                  Boolean(
                    existing.questions.find((q) => Number(q.questionNumber) === 18)?.questionBn &&
                      !existing.questions
                        .find((q) => Number(q.questionNumber) === 18)!
                        .questionBn.includes('\\frac')
                  )));
            const isLegacyBcs49Placeholder =
              seedFmt.id === 'bcs_prev_49_special' &&
              Array.isArray(existing.questions) &&
              existing.questions.length <= 3 &&
              existing.questions.every(
                (q) => q && typeof q.id === 'string' && q.id.startsWith('q_49_sp_')
              );
            const isLegacyBcs48Placeholder =
              seedFmt.id === 'bcs_prev_48_special' &&
              Array.isArray(existing.questions) &&
              existing.questions.length <= 3 &&
              existing.questions.every(
                (q) => q && typeof q.id === 'string' && q.id.startsWith('q_48_sp_')
              );
            const isLegacyBcs47Placeholder =
              seedFmt.id === 'bcs_prev_47_general' &&
              Array.isArray(existing.questions) &&
              existing.questions.length <= 3 &&
              existing.questions.every(
                (q) => q && typeof q.id === 'string' && q.id.startsWith('q_47_gen_')
              );
            const needsQuestions =
              ((!Array.isArray(existing.questions) || existing.questions.length === 0) ||
                isLegacyBcs50Placeholder ||
                isLegacyBcs49Placeholder ||
                isLegacyBcs48Placeholder ||
                isLegacyBcs47Placeholder ||
                isLegacyBcsSubjPlaceholder ||
                needsBcs50Upgrade) &&
              Array.isArray(seedFmt.questions) &&
              seedFmt.questions.length > 0;
            let nextQuestions = needsQuestions ? [...seedFmt.questions] : existing.questions;
            let mergedBcs49Subject = false;
            if (!needsQuestions && isBcs50SubjectSeed && Array.isArray(existing.questions) && Array.isArray(seedFmt.questions)) {
              const existingIds = new Set(existing.questions.map((q) => q?.id).filter(Boolean));
              const missingExamQs = seedFmt.questions.filter(
                (q) =>
                  q &&
                  typeof q.id === 'string' &&
                  (q.id.startsWith('q_49th_') ||
                    q.id.startsWith('q_48th_') ||
                    q.id.startsWith('q_47th_')) &&
                  !existingIds.has(q.id)
              );
              if (missingExamQs.length > 0) {
                const maxOrder = existing.questions.reduce(
                  (acc, q) => Math.max(acc, Number(q?.order || q?.questionNumber || 0)),
                  0
                );
                const renumbered = missingExamQs.map((q, idx) => ({
                  ...q,
                  questionNumber: maxOrder + idx + 1,
                  order: maxOrder + idx + 1,
                }));
                nextQuestions = [...existing.questions, ...renumbered];
                mergedBcs49Subject = true;
              }
            }
            const existingNotes = existing.metadata?.studyNotesBn;
            const seedNotes = seedFmt.metadata?.studyNotesBn;
            const needsNotes =
              (!Array.isArray(existingNotes) || existingNotes.length === 0) &&
              Array.isArray(seedNotes) &&
              seedNotes.length > 0;
            if (needsQuestions || mergedBcs49Subject || needsNotes) {
              this.formats.set(seedFmt.id, {
                ...existing,
                subtitleBn: existing.subtitleBn || seedFmt.subtitleBn,
                questions: nextQuestions,
                metadata: {
                  ...(seedFmt.metadata || {}),
                  ...(existing.metadata || {}),
                  studyNotesBn: needsNotes ? seedNotes : existingNotes,
                },
              });
            }
          }
        });

        // Non-destructive label update for subject_prep tab label
        this.formats.forEach((fmt, key) => {
          if (fmt && fmt.rightTabTitleBn === 'সাল / অধ্যায় ভিত্তিক') {
            this.formats.set(key, { ...fmt, rightTabTitleBn: 'অধ্যায় ভিত্তিক' });
          }
        });
      }
    } catch (e) {
      console.warn('[UniversalFormatService] Warning initializing from local storage:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.persistToLocalStorage();
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('[UniversalFormatService notify error]', err);
      }
    });
  }

  private persistTimer: ReturnType<typeof setTimeout> | null = null;

  private persistToLocalStorage() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
    }
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      try {
        localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(Array.from(this.deletedIds)));
        const trashArr = Array.from(this.trashFormats.values());
        const trashJson = JSON.stringify(trashArr);
        if (trashJson.length < 1_000_000) {
          localStorage.setItem(TRASH_STORAGE_KEY, trashJson);
        }
        const arr = Array.from(this.formats.values());
        const formatsJson = JSON.stringify(arr);
        // Guard against QuotaExceededError & synchronous stalls on oversized datasets (> 3.8MB)
        if (formatsJson.length < 3_800_000) {
          localStorage.setItem(STORAGE_KEY, formatsJson);
        }
      } catch (e) {
        // Ignore storage quota errors cleanly; authoritative state stays in memory & server
      }
    }, 500);
  }

  private isCurrentUserAdmin(): boolean {
    try {
      const user = authService.getCurrentUserSync();
      return authService.isVerifiedAdmin(user);
    } catch {
      return false;
    }
  }

  /**
   * Sync with server-side backend API (authoritative replacement so deletes & unpublishes propagate cleanly)
   */
  public async syncWithBackend(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const isAdmin = this.isCurrentUserAdmin();
      let res = isAdmin
        ? await safeApiFetch('/api/admin/universal-formats', { timeoutMs: 4000 })
        : await safeApiFetch('/api/universal-formats', { timeoutMs: 4000 });

      if (isAdmin && !res?.ok) {
        res = await safeApiFetch('/api/universal-formats', { timeoutMs: 4000 });
      }

      if (res && res.ok && Array.isArray(res.data?.formats)) {
        const serverDeletedIds: string[] = Array.isArray(res.data?.deletedIds)
          ? res.data.deletedIds.filter((id: any) => typeof id === 'string' && id)
          : [];
        const mergedDeleted = new Set<string>([...this.deletedIds, ...serverDeletedIds]);

        const nextTrash = new Map<string, UniversalFormatRecord>();
        if (Array.isArray(res.data?.trash)) {
          res.data.trash.forEach((t: UniversalFormatRecord) => {
            if (t && t.id && !mergedDeleted.has(t.id)) nextTrash.set(t.id, t);
          });
        }

        const nextFormats = new Map<string, UniversalFormatRecord>();
        res.data.formats.forEach((serverFmt: UniversalFormatRecord) => {
          if (serverFmt && serverFmt.id && !mergedDeleted.has(serverFmt.id)) {
            const normalized =
              serverFmt.rightTabTitleBn === 'সাল / অধ্যায় ভিত্তিক'
                ? { ...serverFmt, rightTabTitleBn: 'অধ্যায় ভিত্তিক' }
                : serverFmt;
            nextFormats.set(serverFmt.id, normalized);
          }
        });

        // Backfill newly introduced system seeds if not trashed or permanently deleted
        SEED_UNIVERSAL_FORMATS.forEach((seedFmt) => {
          if (!seedFmt?.id || nextTrash.has(seedFmt.id) || mergedDeleted.has(seedFmt.id)) return;
          const existing = nextFormats.get(seedFmt.id);
          if (!existing) {
            nextFormats.set(seedFmt.id, { ...seedFmt });
            return;
          }
          if (seedFmt.id === 'bcs_prev_49_special' && Array.isArray(seedFmt.questions)) {
            const curQs = Array.isArray(existing.questions) ? existing.questions : [];
            const isLegacyPlaceholder =
              curQs.length === 0 ||
              (curQs.length <= 3 &&
                curQs.every((q) => q && typeof q.id === 'string' && q.id.startsWith('q_49_sp_')));
            if (isLegacyPlaceholder) {
              nextFormats.set(seedFmt.id, {
                ...existing,
                questions: [...seedFmt.questions],
              });
            }
            return;
          }
          if (seedFmt.id === 'bcs_prev_48_special' && Array.isArray(seedFmt.questions)) {
            const curQs = Array.isArray(existing.questions) ? existing.questions : [];
            const isLegacyPlaceholder =
              curQs.length === 0 ||
              (curQs.length <= 3 &&
                curQs.every((q) => q && typeof q.id === 'string' && q.id.startsWith('q_48_sp_')));
            if (isLegacyPlaceholder) {
              nextFormats.set(seedFmt.id, {
                ...existing,
                questions: [...seedFmt.questions],
              });
            }
            return;
          }
          if (seedFmt.id === 'bcs_prev_47_general' && Array.isArray(seedFmt.questions)) {
            const curQs = Array.isArray(existing.questions) ? existing.questions : [];
            const isLegacyPlaceholder =
              curQs.length === 0 ||
              (curQs.length <= 3 &&
                curQs.every((q) => q && typeof q.id === 'string' && q.id.startsWith('q_47_gen_')));
            if (isLegacyPlaceholder) {
              nextFormats.set(seedFmt.id, {
                ...existing,
                questions: [...seedFmt.questions],
              });
            }
            return;
          }
          if (
            seedFmt.id.startsWith('bcs_subj_') &&
            Array.isArray(existing.questions) &&
            Array.isArray(seedFmt.questions)
          ) {
            const existingIds = new Set(existing.questions.map((q) => q?.id).filter(Boolean));
            const missingExamQs = seedFmt.questions.filter(
              (q) =>
                q &&
                typeof q.id === 'string' &&
                (q.id.startsWith('q_49th_') ||
                  q.id.startsWith('q_48th_') ||
                  q.id.startsWith('q_47th_')) &&
                !existingIds.has(q.id)
            );
            if (missingExamQs.length > 0) {
              const maxOrder = existing.questions.reduce(
                (acc, q) => Math.max(acc, Number(q?.order || q?.questionNumber || 0)),
                0
              );
              const renumbered = missingExamQs.map((q, idx) => ({
                ...q,
                questionNumber: maxOrder + idx + 1,
                order: maxOrder + idx + 1,
              }));
              nextFormats.set(seedFmt.id, {
                ...existing,
                questions: [...existing.questions, ...renumbered],
              });
            }
          }
        });

        this.deletedIds = mergedDeleted;
        this.trashFormats = nextTrash;
        this.formats = nextFormats;
        this.isLoadedFromBackend = true;
        this.notify();
      }
    } catch {
      // Offline or network error - local cache remains intact
    } finally {
      this.syncInProgress = false;
    }
  }

  // ==========================================================================
  // FORMAT READ OPERATIONS
  // ==========================================================================

  public getAllFormats(includeDrafts = true, categoryGroup?: FormatCategoryGroup): UniversalFormatRecord[] {
    let list = Array.from(this.formats.values()).filter((f) => !f.isDeleted);
    if (!includeDrafts) {
      list = list.filter((f) => f.status === 'published');
    }
    if (categoryGroup) {
      list = list.filter((f) => f.categoryGroup === categoryGroup);
    }
    return list.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getFormatById(id: string): UniversalFormatRecord | undefined {
    return this.formats.get(id);
  }

  public getFormatByKey(key: string): UniversalFormatRecord | undefined {
    if (!key) return undefined;
    const all = Array.from(this.formats.values());
    const cleanKey = key.trim().toLowerCase();
    
    // Exact match
    const exact = all.find((f) => f.key.toLowerCase() === cleanKey || f.id.toLowerCase() === cleanKey);
    if (exact) return exact;

    // Strip fmt_ prefix
    const bareKey = cleanKey.replace(/^fmt_/, '');
    const stripped = all.find((f) => 
      f.key.toLowerCase().replace(/^fmt_/, '') === bareKey ||
      f.id.toLowerCase().replace(/^fmt_/, '') === bareKey
    );
    if (stripped) return stripped;

    // Board class mapping: bclass_X -> board_class_X
    if (cleanKey.startsWith('bclass_')) {
      const num = cleanKey.replace('bclass_', '');
      const match = all.find((f) => f.key === `board_class_${num}` || f.id === `fmt_board_class_${num}`);
      if (match) return match;
    }

    return undefined;
  }

  public getTrashFormats(): UniversalFormatRecord[] {
    return Array.from(this.trashFormats.values());
  }

  private async commitFormatMutation<T>(
    formatId: string,
    mutator: (draft: UniversalFormatRecord) => T
  ): Promise<T> {
    const existing = this.formats.get(formatId);
    if (!existing) throw new Error(`ফরম্যাট পাওয়া যায়নি (ID: ${formatId})`);

    const previousSnapshot: UniversalFormatRecord = JSON.parse(JSON.stringify(existing));
    const draft: UniversalFormatRecord = JSON.parse(JSON.stringify(existing));
    const result = mutator(draft);
    draft.updatedAt = new Date().toISOString();

    this.formats.set(formatId, draft);
    this.notify();

    try {
      await this.saveFormatToBackend(draft);
      return result;
    } catch (err) {
      this.formats.set(formatId, previousSnapshot);
      this.notify();
      throw err;
    }
  }

  // ==========================================================================
  // FORMAT CRUD OPERATIONS
  // ==========================================================================

  public async createFormat(
    data: Partial<UniversalFormatRecord> & { titleBn: string; titleEn?: string }
  ): Promise<UniversalFormatRecord> {
    const id = data.id || `fmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const key =
      data.key ||
      `custom_${data.titleEn ? data.titleEn.toLowerCase().replace(/[^a-z0-9]/g, '_') : Date.now()}`;

    const newFormat: UniversalFormatRecord = {
      id,
      key,
      categoryGroup: data.categoryGroup || 'custom',
      titleBn: data.titleBn.trim(),
      titleEn: data.titleEn ? data.titleEn.trim() : data.titleBn.trim(),
      subtitleBn: data.subtitleBn || '',
      subtitleEn: data.subtitleEn || '',
      descriptionBn: data.descriptionBn || '',
      iconName: data.iconName || 'Layers',
      themeColor: data.themeColor || 'from-indigo-600 to-purple-700',
      order: data.order || this.formats.size + 1,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      leftTabTitleBn: data.leftTabTitleBn || 'অধ্যায় ভিত্তিক',
      rightTabTitleBn: data.rightTabTitleBn || 'পরীক্ষা ভিত্তিক',
      questions: Array.isArray(data.questions) ? data.questions : [],
      exams: Array.isArray(data.exams) ? data.exams : [],
      videos: Array.isArray(data.videos) ? data.videos : [],
      pdfs: Array.isArray(data.pdfs) ? data.pdfs : [],
      files: Array.isArray(data.files) ? data.files : [],
      metadata: data.metadata,
      isSystemDefault: false,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: data.updatedBy || 'Admin',
    };

    const previous = this.formats.get(id) ? JSON.parse(JSON.stringify(this.formats.get(id))) : null;
    this.formats.set(id, newFormat);
    this.notify();

    try {
      await this.saveFormatToBackend(newFormat);
      return this.formats.get(id) || newFormat;
    } catch (err) {
      if (previous) {
        this.formats.set(id, previous);
      } else {
        this.formats.delete(id);
      }
      this.notify();
      throw err;
    }
  }

  public async updateFormat(
    id: string,
    updates: Partial<UniversalFormatRecord>
  ): Promise<UniversalFormatRecord> {
    return this.commitFormatMutation(id, (draft) => {
      Object.assign(draft, updates, { id });
      return draft;
    });
  }

  public async duplicateFormat(formatId: string): Promise<UniversalFormatRecord> {
    const original = this.formats.get(formatId);
    if (!original) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const newId = `fmt_${Date.now()}_copy`;
    const cloned: UniversalFormatRecord = JSON.parse(JSON.stringify(original));
    cloned.id = newId;
    cloned.key = `${original.key}_copy_${Date.now()}`;
    cloned.titleBn = `${original.titleBn} (কপি)`;
    cloned.titleEn = `${original.titleEn} (Copy)`;
    cloned.order = this.formats.size + 1;
    cloned.isSystemDefault = false;
    cloned.createdAt = new Date().toISOString();
    cloned.updatedAt = new Date().toISOString();

    cloned.questions = cloned.questions.map((q, idx) => ({
      ...q,
      id: `q_${Date.now()}_${idx}`,
      formatId: newId,
    }));
    cloned.exams = cloned.exams.map((e, idx) => ({
      ...e,
      id: `ex_${Date.now()}_${idx}`,
      formatId: newId,
    }));
    cloned.videos = cloned.videos.map((v, idx) => ({
      ...v,
      id: `vid_${Date.now()}_${idx}`,
      formatId: newId,
    }));
    cloned.pdfs = cloned.pdfs.map((p, idx) => ({
      ...p,
      id: `pdf_${Date.now()}_${idx}`,
      formatId: newId,
    }));
    cloned.files = cloned.files.map((f, idx) => ({
      ...f,
      id: `fil_${Date.now()}_${idx}`,
      formatId: newId,
    }));

    this.formats.set(newId, cloned);
    this.notify();
    try {
      await this.saveFormatToBackend(cloned);
      return this.formats.get(newId) || cloned;
    } catch (err) {
      this.formats.delete(newId);
      this.notify();
      throw err;
    }
  }

  public async deleteFormat(id: string, permanent = false): Promise<boolean> {
    const existing = this.formats.get(id) || this.trashFormats.get(id);
    if (!existing && !permanent) return false;

    const prevInFormats = this.formats.get(id)
      ? (JSON.parse(JSON.stringify(this.formats.get(id))) as UniversalFormatRecord)
      : null;
    const prevInTrash = this.trashFormats.get(id)
      ? (JSON.parse(JSON.stringify(this.trashFormats.get(id))) as UniversalFormatRecord)
      : null;
    const wasDeleted = this.deletedIds.has(id);

    // Optimistic live update so admin deletes appear immediately
    if (permanent) {
      this.deletedIds.add(id);
      this.formats.delete(id);
      this.trashFormats.delete(id);
    } else if (existing) {
      const moved: UniversalFormatRecord = {
        ...existing,
        isDeleted: true,
        updatedAt: new Date().toISOString(),
      };
      this.formats.delete(id);
      this.trashFormats.set(id, moved);
    }
    this.notify();

    const res = await safeApiFetch(`/api/admin/universal-formats/${encodeURIComponent(id)}?permanent=${permanent}`, {
      method: 'DELETE',
    });
    if (!res?.ok && !(permanent && res?.status === 404)) {
      // Rollback on server error
      if (prevInFormats) this.formats.set(id, prevInFormats);
      if (prevInTrash) this.trashFormats.set(id, prevInTrash);
      if (!wasDeleted) this.deletedIds.delete(id);
      this.notify();
      return false;
    }

    return true;
  }

  public async restoreFormat(id: string): Promise<boolean> {
    const inTrash = this.trashFormats.get(id);
    if (!inTrash) return false;

    const trashBackup: UniversalFormatRecord = JSON.parse(JSON.stringify(inTrash));
    const restored: UniversalFormatRecord = {
      ...trashBackup,
      isDeleted: false,
      updatedAt: new Date().toISOString(),
    };
    this.trashFormats.delete(id);
    this.formats.set(id, restored);
    this.notify();

    try {
      return await this.saveFormatToBackend(restored);
    } catch (err) {
      this.formats.delete(id);
      this.trashFormats.set(id, trashBackup);
      this.notify();
      throw err;
    }
  }

  public async reorderFormats(orderedIds: string[]): Promise<boolean> {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) return false;

    const previousOrders = new Map<string, { order: number; updatedAt: string }>();
    const nowIso = new Date().toISOString();

    orderedIds.forEach((id, idx) => {
      const f = this.formats.get(id);
      if (f) {
        previousOrders.set(id, { order: f.order, updatedAt: f.updatedAt });
        f.order = idx + 1;
        f.updatedAt = nowIso;
      }
    });
    this.notify();

    try {
      const res = await safeApiFetch('/api/admin/universal-formats/reorder', {
        method: 'POST',
        body: JSON.stringify({ orderedIds }),
      });
      if (!res?.ok) {
        previousOrders.forEach((prev, id) => {
          const f = this.formats.get(id);
          if (f) {
            f.order = prev.order;
            f.updatedAt = prev.updatedAt;
          }
        });
        this.notify();
        return false;
      }
      return true;
    } catch {
      previousOrders.forEach((prev, id) => {
        const f = this.formats.get(id);
        if (f) {
          f.order = prev.order;
          f.updatedAt = prev.updatedAt;
        }
      });
      this.notify();
      return false;
    }
  }

  // ==========================================================================
  // SUB-CONTENT: 1 & 2. QUESTIONS & EXPLANATIONS
  // ==========================================================================

  public async addQuestion(
    formatId: string,
    question: Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatQuestionItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const newQ: FormatQuestionItem = {
        id: question.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        questionNumber: question.questionNumber || draft.questions.length + 1,
        questionBn: question.questionBn.trim(),
        questionEn: question.questionEn?.trim() || '',
        questionType: question.questionType || 'mcq',
        optionsBn: question.optionsBn || ['', '', '', ''],
        optionsEn: question.optionsEn || [],
        correctAnswerBn: question.correctAnswerBn || question.optionsBn?.[0] || '',
        correctIndex: typeof question.correctIndex === 'number' ? question.correctIndex : 0,
        marks: Number(question.marks) || 1,
        negativeMarks: typeof question.negativeMarks === 'number' ? question.negativeMarks : 0.25,
        difficulty: question.difficulty || 'medium',
        tags: question.tags || [],
        explanationBn: question.explanationBn || '',
        explanationEn: question.explanationEn || '',
        shortcutFormulaBn: question.shortcutFormulaBn || '',
        stepByStepSolutionBn: question.stepByStepSolutionBn || '',
        imageUrl: question.imageUrl || '',
        examAppearances: question.examAppearances,
        referenceBook: question.referenceBook || '',
        examSourceBn: question.examSourceBn || '',
        status: question.status || 'published',
        order: question.order || draft.questions.length + 1,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      draft.questions.push(newQ);
      return newQ;
    });
  }

  public async bulkAddQuestions(
    formatId: string,
    questionsList: Array<Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }>
  ): Promise<FormatQuestionItem[]> {
    if (!questionsList.length) return [];
    return this.commitFormatMutation(formatId, (draft) => {
      const now = new Date().toISOString();
      const baseOrder = draft.questions.length;
      const inserted: FormatQuestionItem[] = questionsList.map((question, idx) => ({
        id: question.id || `q_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        questionNumber: question.questionNumber || baseOrder + idx + 1,
        questionBn: question.questionBn.trim(),
        questionEn: question.questionEn?.trim() || '',
        questionType: question.questionType || 'mcq',
        optionsBn: question.optionsBn || ['', '', '', ''],
        optionsEn: question.optionsEn || [],
        correctAnswerBn: question.correctAnswerBn || question.optionsBn?.[0] || '',
        correctIndex: typeof question.correctIndex === 'number' ? question.correctIndex : 0,
        marks: Number(question.marks) || 1,
        negativeMarks: typeof question.negativeMarks === 'number' ? question.negativeMarks : 0.25,
        difficulty: question.difficulty || 'medium',
        tags: question.tags || [],
        explanationBn: question.explanationBn || '',
        explanationEn: question.explanationEn || '',
        shortcutFormulaBn: question.shortcutFormulaBn || '',
        stepByStepSolutionBn: question.stepByStepSolutionBn || '',
        imageUrl: question.imageUrl || '',
        examAppearances: question.examAppearances,
        referenceBook: question.referenceBook || '',
        examSourceBn: question.examSourceBn || '',
        status: question.status || 'published',
        order: question.order || baseOrder + idx + 1,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      }));
      draft.questions.push(...inserted);
      return inserted;
    });
  }

  public async updateQuestion(
    formatId: string,
    questionId: string,
    updates: Partial<FormatQuestionItem>
  ): Promise<FormatQuestionItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const idx = draft.questions.findIndex((q) => q.id === questionId);
      if (idx === -1) throw new Error('প্রশ্নটি খুঁজে পাওয়া যায়নি।');
      draft.questions[idx] = {
        ...draft.questions[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return draft.questions[idx];
    });
  }

  public async deleteQuestion(formatId: string, questionId: string, permanent = false): Promise<boolean> {
    if (!this.formats.has(formatId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      if (permanent) {
        draft.questions = draft.questions.filter((q) => q.id !== questionId);
      } else {
        const q = draft.questions.find((item) => item.id === questionId);
        if (q) q.isDeleted = true;
      }
      return true;
    });
  }

  public async restoreQuestion(formatId: string, questionId: string): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !existing.questions.some((item) => item.id === questionId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      const q = draft.questions.find((item) => item.id === questionId);
      if (q) {
        q.isDeleted = false;
        q.updatedAt = new Date().toISOString();
      }
      return true;
    });
  }

  public async moveQuestion(
    sourceFormatId: string,
    questionId: string,
    targetFormatId: string
  ): Promise<boolean> {
    if (!sourceFormatId || !targetFormatId || sourceFormatId === targetFormatId) return false;
    const sourceOrig = this.formats.get(sourceFormatId);
    const targetOrig = this.formats.get(targetFormatId);
    if (!sourceOrig || !targetOrig) return false;

    const sourceBackup: UniversalFormatRecord = JSON.parse(JSON.stringify(sourceOrig));
    const targetBackup: UniversalFormatRecord = JSON.parse(JSON.stringify(targetOrig));
    const sourceDraft: UniversalFormatRecord = JSON.parse(JSON.stringify(sourceOrig));
    const targetDraft: UniversalFormatRecord = JSON.parse(JSON.stringify(targetOrig));

    const idx = sourceDraft.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) return false;

    const [movingQ] = sourceDraft.questions.splice(idx, 1);
    const now = new Date().toISOString();
    const movedQuestion: FormatQuestionItem = {
      ...movingQ,
      formatId: targetFormatId,
      order: targetDraft.questions.length + 1,
      questionNumber: targetDraft.questions.length + 1,
      isDeleted: false,
      updatedAt: now,
    };

    targetDraft.questions.push(movedQuestion);
    sourceDraft.updatedAt = now;
    targetDraft.updatedAt = now;

    this.formats.set(sourceFormatId, sourceDraft);
    this.formats.set(targetFormatId, targetDraft);
    this.notify();

    try {
      await Promise.all([
        this.saveFormatToBackend(sourceDraft),
        this.saveFormatToBackend(targetDraft),
      ]);
      return true;
    } catch (err) {
      this.formats.set(sourceFormatId, sourceBackup);
      this.formats.set(targetFormatId, targetBackup);
      this.notify();
      throw err;
    }
  }

  // ==========================================================================
  // SUB-CONTENT: 3. EXAMS
  // ==========================================================================

  public async addExam(
    formatId: string,
    exam: Omit<FormatExamItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatExamItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const newExam: FormatExamItem = {
        id: exam.id || `exam_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        titleBn: exam.titleBn.trim(),
        titleEn: exam.titleEn?.trim() || '',
        examType: exam.examType || 'model_test',
        durationMinutes: Number(exam.durationMinutes) || 45,
        totalMarks: Number(exam.totalMarks) || 50,
        passMarks: Number(exam.passMarks) || 20,
        negativeMarkRatio: Number(exam.negativeMarkRatio) || 0.25,
        questionIds: exam.questionIds || [],
        instructionsBn: exam.instructionsBn || '',
        accessLevel: exam.accessLevel || 'free',
        status: exam.status || 'published',
        order: exam.order || draft.exams.length + 1,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      draft.exams.push(newExam);
      return newExam;
    });
  }

  public async updateExam(
    formatId: string,
    examId: string,
    updates: Partial<FormatExamItem>
  ): Promise<FormatExamItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const idx = draft.exams.findIndex((e) => e.id === examId);
      if (idx === -1) throw new Error('পরীক্ষাটি খুঁজে পাওয়া যায়নি।');
      draft.exams[idx] = {
        ...draft.exams[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return draft.exams[idx];
    });
  }

  public async deleteExam(formatId: string, examId: string, permanent = false): Promise<boolean> {
    if (!this.formats.has(formatId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      if (permanent) {
        draft.exams = draft.exams.filter((e) => e.id !== examId);
      } else {
        const item = draft.exams.find((e) => e.id === examId);
        if (item) item.isDeleted = true;
      }
      return true;
    });
  }

  public async restoreExam(formatId: string, examId: string): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !existing.exams.some((e) => e.id === examId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      const item = draft.exams.find((e) => e.id === examId);
      if (item) {
        item.isDeleted = false;
        item.updatedAt = new Date().toISOString();
      }
      return true;
    });
  }

  // ==========================================================================
  // SUB-CONTENT: 4. VIDEOS
  // ==========================================================================

  public async addVideo(
    formatId: string,
    video: Omit<FormatVideoItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatVideoItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const newVideo: FormatVideoItem = {
        id: video.id || `vid_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        titleBn: video.titleBn.trim(),
        titleEn: video.titleEn?.trim() || '',
        descriptionBn: video.descriptionBn || '',
        videoProvider: video.videoProvider || 'youtube',
        videoUrl: video.videoUrl || '',
        durationMinutes: Number(video.durationMinutes) || 30,
        isFreePreview: Boolean(video.isFreePreview),
        order: video.order || draft.videos.length + 1,
        status: video.status || 'published',
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      draft.videos.push(newVideo);
      return newVideo;
    });
  }

  public async updateVideo(
    formatId: string,
    videoId: string,
    updates: Partial<FormatVideoItem>
  ): Promise<FormatVideoItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const idx = draft.videos.findIndex((v) => v.id === videoId);
      if (idx === -1) throw new Error('ভিডিও ক্লাস খুঁজে পাওয়া যায়নি।');
      draft.videos[idx] = {
        ...draft.videos[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return draft.videos[idx];
    });
  }

  public async deleteVideo(formatId: string, videoId: string, permanent = false): Promise<boolean> {
    if (!this.formats.has(formatId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      if (permanent) {
        draft.videos = draft.videos.filter((v) => v.id !== videoId);
      } else {
        const item = draft.videos.find((v) => v.id === videoId);
        if (item) item.isDeleted = true;
      }
      return true;
    });
  }

  public async restoreVideo(formatId: string, videoId: string): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !existing.videos.some((v) => v.id === videoId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      const item = draft.videos.find((v) => v.id === videoId);
      if (item) {
        item.isDeleted = false;
        item.updatedAt = new Date().toISOString();
      }
      return true;
    });
  }

  // ==========================================================================
  // SUB-CONTENT: 5. PDFS
  // ==========================================================================

  public async addPdf(
    formatId: string,
    pdf: Omit<FormatPdfItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatPdfItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const newPdf: FormatPdfItem = {
        id: pdf.id || `pdf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        titleBn: pdf.titleBn.trim(),
        titleEn: pdf.titleEn?.trim() || '',
        descriptionBn: pdf.descriptionBn || '',
        pdfUrl: pdf.pdfUrl || '',
        fileSize: pdf.fileSize || '৩.২ MB',
        pagesCount: Number(pdf.pagesCount) || 10,
        isPremium: Boolean(pdf.isPremium),
        order: pdf.order || draft.pdfs.length + 1,
        status: pdf.status || 'published',
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      draft.pdfs.push(newPdf);
      return newPdf;
    });
  }

  public async updatePdf(
    formatId: string,
    pdfId: string,
    updates: Partial<FormatPdfItem>
  ): Promise<FormatPdfItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const idx = draft.pdfs.findIndex((p) => p.id === pdfId);
      if (idx === -1) throw new Error('PDF শিট খুঁজে পাওয়া যায়নি।');
      draft.pdfs[idx] = {
        ...draft.pdfs[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return draft.pdfs[idx];
    });
  }

  public async deletePdf(formatId: string, pdfId: string, permanent = false): Promise<boolean> {
    if (!this.formats.has(formatId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      if (permanent) {
        draft.pdfs = draft.pdfs.filter((p) => p.id !== pdfId);
      } else {
        const item = draft.pdfs.find((p) => p.id === pdfId);
        if (item) item.isDeleted = true;
      }
      return true;
    });
  }

  public async restorePdf(formatId: string, pdfId: string): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !existing.pdfs.some((p) => p.id === pdfId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      const item = draft.pdfs.find((p) => p.id === pdfId);
      if (item) {
        item.isDeleted = false;
        item.updatedAt = new Date().toISOString();
      }
      return true;
    });
  }

  // ==========================================================================
  // SUB-CONTENT: 7. GENERAL FILES
  // ==========================================================================

  public async addFile(
    formatId: string,
    file: Omit<FormatFileItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatFileItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const newFile: FormatFileItem = {
        id: file.id || `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        formatId,
        fileName: file.fileName || 'document',
        fileTitleBn: file.fileTitleBn.trim(),
        fileType: file.fileType || 'pdf',
        fileUrl: file.fileUrl || '',
        fileSize: file.fileSize || '১.৫ MB',
        descriptionBn: file.descriptionBn || '',
        order: file.order || draft.files.length + 1,
        status: file.status || 'published',
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      draft.files.push(newFile);
      return newFile;
    });
  }

  public async updateFile(
    formatId: string,
    fileId: string,
    updates: Partial<FormatFileItem>
  ): Promise<FormatFileItem> {
    return this.commitFormatMutation(formatId, (draft) => {
      const idx = draft.files.findIndex((f) => f.id === fileId);
      if (idx === -1) throw new Error('ফাইলটি খুঁজে পাওয়া যায়নি।');
      draft.files[idx] = {
        ...draft.files[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return draft.files[idx];
    });
  }

  public async deleteFile(formatId: string, fileId: string, permanent = false): Promise<boolean> {
    if (!this.formats.has(formatId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      if (permanent) {
        draft.files = draft.files.filter((f) => f.id !== fileId);
      } else {
        const item = draft.files.find((f) => f.id === fileId);
        if (item) item.isDeleted = true;
      }
      return true;
    });
  }

  public async restoreFile(formatId: string, fileId: string): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !existing.files.some((f) => f.id === fileId)) return false;
    return this.commitFormatMutation(formatId, (draft) => {
      const item = draft.files.find((f) => f.id === fileId);
      if (item) {
        item.isDeleted = false;
        item.updatedAt = new Date().toISOString();
      }
      return true;
    });
  }

  // ==========================================================================
  // REORDER SUB-ITEMS
  // ==========================================================================

  public async reorderSubItems(
    formatId: string,
    itemType: 'questions' | 'exams' | 'videos' | 'pdfs' | 'files',
    orderedIds: string[]
  ): Promise<boolean> {
    const existing = this.formats.get(formatId);
    if (!existing || !Array.isArray(existing[itemType])) return false;

    return this.commitFormatMutation(formatId, (draft) => {
      const items = draft[itemType] as any[];
      const map = new Map(items.map((i) => [i.id, i]));
      const reordered: any[] = [];
      orderedIds.forEach((id, idx) => {
        const it = map.get(id);
        if (it) {
          it.order = idx + 1;
          reordered.push(it);
          map.delete(id);
        }
      });
      map.forEach((it) => {
        it.order = reordered.length + 1;
        reordered.push(it);
      });

      draft[itemType] = reordered as any;
      return true;
    });
  }

  // ==========================================================================
  // MEDIA & FILE UPLOAD
  // ==========================================================================

  public async uploadMedia(
    file: File,
    type: 'pdf' | 'video' | 'file' | 'image'
  ): Promise<{ url: string; fileName: string; sizeStr: string }> {
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('ফাইলের আকার সর্বোচ্চ ৫০ মেগাবাইটের বেশি হতে পারবে না।');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('ফাইল পড়তে ব্যর্থ হয়েছে।'));
      reader.onload = async () => {
        try {
          const fileData = reader.result as string;
          const res = await safeApiFetch('/api/admin/universal-formats/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            timeoutMs: 120000,
            body: JSON.stringify({
              fileName: file.name,
              fileData,
              fileType: type,
            }),
          });
          if (res && res.ok && res.data?.url) {
            resolve({
              url: res.data.url,
              fileName: res.data.fileName || file.name,
              sizeStr: res.data.sizeStr || `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
            });
          } else {
            reject(new Error(res?.data?.error || 'ফাইল আপলোড ব্যর্থ হয়েছে।'));
          }
        } catch (err: any) {
          reject(new Error(err.message || 'সার্ভার সংযোগ সমস্যা।'));
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // ==========================================================================
  // BACKEND PERSISTENCE HELPER
  // ==========================================================================

  private async saveFormatToBackend(format: UniversalFormatRecord): Promise<boolean> {
    const res = await safeApiFetch('/api/admin/universal-formats', {
      method: 'POST',
      body: JSON.stringify(format),
    });
    if (res && res.ok) {
      if (res.data?.format?.id) {
        this.formats.set(res.data.format.id, res.data.format);
        this.notify();
      }
      return true;
    }
    throw new Error(
      res?.data?.error ||
        'সার্ভারে ফরম্যাট সংরক্ষণ ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ বা অ্যাডমিন লগইন যাচাই করুন।'
    );
  }
}

export const universalFormatService = new UniversalFormatService();
