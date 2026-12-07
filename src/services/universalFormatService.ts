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

class UniversalFormatService {
  private formats: Map<string, UniversalFormatRecord> = new Map();
  private trashFormats: Map<string, UniversalFormatRecord> = new Map();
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
        (event.type === 'content_updated' && event.payload?.entity === 'universal_format')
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

      // 2. Load cached overrides from localStorage
      if (typeof localStorage !== 'undefined') {
        const trashedIds = new Set<string>();
        const storedTrash = localStorage.getItem(TRASH_STORAGE_KEY);
        if (storedTrash) {
          const parsedTrash: UniversalFormatRecord[] = JSON.parse(storedTrash);
          if (Array.isArray(parsedTrash)) {
            parsedTrash.forEach((t) => {
              this.trashFormats.set(t.id, t);
              trashedIds.add(t.id);
            });
          }
        }

        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed: UniversalFormatRecord[] = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((fmt) => {
              if (fmt && fmt.id) {
                this.formats.set(fmt.id, fmt);
              }
            });
          }
        }

        trashedIds.forEach((id) => {
          this.formats.delete(id);
        });

        // Ensure newly introduced system seeds (e.g., tr_*, bank_*, bcs_*, sp_*, sf_*) exist locally when not trashed
        SEED_UNIVERSAL_FORMATS.forEach((seedFmt) => {
          if (seedFmt?.id && !this.formats.has(seedFmt.id) && !trashedIds.has(seedFmt.id)) {
            this.formats.set(seedFmt.id, { ...seedFmt });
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

  private persistToLocalStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const arr = Array.from(this.formats.values());
        localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));

        const trashArr = Array.from(this.trashFormats.values());
        localStorage.setItem(TRASH_STORAGE_KEY, JSON.stringify(trashArr));
      }
    } catch (e) {
      console.warn('[UniversalFormatService] Local storage save error:', e);
    }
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
        const nextTrash = new Map<string, UniversalFormatRecord>();
        if (Array.isArray(res.data?.trash)) {
          res.data.trash.forEach((t: UniversalFormatRecord) => {
            if (t && t.id) nextTrash.set(t.id, t);
          });
        }

        const nextFormats = new Map<string, UniversalFormatRecord>();
        res.data.formats.forEach((serverFmt: UniversalFormatRecord) => {
          if (serverFmt && serverFmt.id) {
            const normalized =
              serverFmt.rightTabTitleBn === 'সাল / অধ্যায় ভিত্তিক'
                ? { ...serverFmt, rightTabTitleBn: 'অধ্যায় ভিত্তিক' }
                : serverFmt;
            nextFormats.set(serverFmt.id, normalized);
          }
        });

        // Backfill newly introduced system seeds (e.g., sp_science_*, sp_ict_*, etc.) if not trashed
        SEED_UNIVERSAL_FORMATS.forEach((seedFmt) => {
          if (seedFmt?.id && !nextFormats.has(seedFmt.id) && !nextTrash.has(seedFmt.id)) {
            nextFormats.set(seedFmt.id, { ...seedFmt });
          }
        });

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
      questions: [],
      exams: [],
      videos: [],
      pdfs: [],
      files: [],
      metadata: data.metadata,
      isSystemDefault: false,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: data.updatedBy || 'Admin',
    };

    this.formats.set(id, newFormat);
    this.notify();

    // Push to backend
    await this.saveFormatToBackend(newFormat);
    return newFormat;
  }

  public async updateFormat(
    id: string,
    updates: Partial<UniversalFormatRecord>
  ): Promise<UniversalFormatRecord> {
    const existing = this.formats.get(id);
    if (!existing) {
      throw new Error(`ফরম্যাট পাওয়া যায়নি (ID: ${id})`);
    }

    const updated: UniversalFormatRecord = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.formats.set(id, updated);
    this.notify();

    // Push to backend
    await this.saveFormatToBackend(updated);
    return updated;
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

    // Re-id all questions, exams, videos, pdfs, files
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
    await this.saveFormatToBackend(cloned);
    return cloned;
  }

  public async deleteFormat(id: string, permanent = false): Promise<boolean> {
    const existing = this.formats.get(id);
    if (!existing) return false;

    const res = await safeApiFetch(`/api/admin/universal-formats/${encodeURIComponent(id)}?permanent=${permanent}`, {
      method: 'DELETE',
    });
    if (!res?.ok) {
      return false;
    }

    if (permanent) {
      this.formats.delete(id);
      this.trashFormats.delete(id);
    } else {
      existing.isDeleted = true;
      existing.updatedAt = new Date().toISOString();
      this.formats.delete(id);
      this.trashFormats.set(id, existing);
    }

    this.notify();
    return true;
  }

  public async restoreFormat(id: string): Promise<boolean> {
    const inTrash = this.trashFormats.get(id);
    if (!inTrash) return false;

    inTrash.isDeleted = false;
    inTrash.updatedAt = new Date().toISOString();
    this.trashFormats.delete(id);
    this.formats.set(id, inTrash);
    this.notify();

    return await this.saveFormatToBackend(inTrash);
  }

  public async reorderFormats(orderedIds: string[]): Promise<boolean> {
    const res = await safeApiFetch('/api/admin/universal-formats/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    });
    if (!res?.ok) {
      return false;
    }

    orderedIds.forEach((id, idx) => {
      const f = this.formats.get(id);
      if (f) {
        f.order = idx + 1;
        f.updatedAt = new Date().toISOString();
      }
    });
    this.notify();

    return true;
  }

  // ==========================================================================
  // SUB-CONTENT: 1 & 2. QUESTIONS & EXPLANATIONS
  // ==========================================================================

  public async addQuestion(
    formatId: string,
    question: Omit<FormatQuestionItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatQuestionItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const newQ: FormatQuestionItem = {
      id: question.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      formatId,
      questionNumber: question.questionNumber || format.questions.length + 1,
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
      status: question.status || 'published',
      order: question.order || format.questions.length + 1,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    format.questions.push(newQ);
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return newQ;
  }

  public async updateQuestion(
    formatId: string,
    questionId: string,
    updates: Partial<FormatQuestionItem>
  ): Promise<FormatQuestionItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const idx = format.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) throw new Error('প্রশ্নটি খুঁজে পাওয়া যায়নি।');

    format.questions[idx] = {
      ...format.questions[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return format.questions[idx];
  }

  public async deleteQuestion(formatId: string, questionId: string, permanent = false): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    if (permanent) {
      format.questions = format.questions.filter((q) => q.id !== questionId);
    } else {
      const q = format.questions.find((item) => item.id === questionId);
      if (q) q.isDeleted = true;
    }
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  public async restoreQuestion(formatId: string, questionId: string): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const q = format.questions.find((item) => item.id === questionId);
    if (q) {
      q.isDeleted = false;
      q.updatedAt = new Date().toISOString();
      format.updatedAt = new Date().toISOString();
      this.formats.set(formatId, format);
      this.notify();
      return await this.saveFormatToBackend(format);
    }
    return false;
  }

  public async moveQuestion(
    sourceFormatId: string,
    questionId: string,
    targetFormatId: string
  ): Promise<boolean> {
    if (!sourceFormatId || !targetFormatId || sourceFormatId === targetFormatId) return false;
    const sourceFormat = this.formats.get(sourceFormatId);
    const targetFormat = this.formats.get(targetFormatId);
    if (!sourceFormat || !targetFormat) return false;

    const idx = sourceFormat.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) return false;

    const [movingQ] = sourceFormat.questions.splice(idx, 1);
    const now = new Date().toISOString();
    const movedQuestion: FormatQuestionItem = {
      ...movingQ,
      formatId: targetFormatId,
      order: targetFormat.questions.length + 1,
      questionNumber: targetFormat.questions.length + 1,
      isDeleted: false,
      updatedAt: now,
    };

    targetFormat.questions.push(movedQuestion);
    sourceFormat.updatedAt = now;
    targetFormat.updatedAt = now;

    this.formats.set(sourceFormatId, sourceFormat);
    this.formats.set(targetFormatId, targetFormat);
    this.notify();

    await Promise.all([
      this.saveFormatToBackend(sourceFormat),
      this.saveFormatToBackend(targetFormat),
    ]);
    return true;
  }

  // ==========================================================================
  // SUB-CONTENT: 3. EXAMS
  // ==========================================================================

  public async addExam(
    formatId: string,
    exam: Omit<FormatExamItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatExamItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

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
      order: exam.order || format.exams.length + 1,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    format.exams.push(newExam);
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return newExam;
  }

  public async updateExam(
    formatId: string,
    examId: string,
    updates: Partial<FormatExamItem>
  ): Promise<FormatExamItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const idx = format.exams.findIndex((e) => e.id === examId);
    if (idx === -1) throw new Error('পরীক্ষাটি খুঁজে পাওয়া যায়নি।');

    format.exams[idx] = {
      ...format.exams[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return format.exams[idx];
  }

  public async deleteExam(formatId: string, examId: string, permanent = false): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    if (permanent) {
      format.exams = format.exams.filter((e) => e.id !== examId);
    } else {
      const item = format.exams.find((e) => e.id === examId);
      if (item) item.isDeleted = true;
    }
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  public async restoreExam(formatId: string, examId: string): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const item = format.exams.find((e) => e.id === examId);
    if (item) {
      item.isDeleted = false;
      item.updatedAt = new Date().toISOString();
      format.updatedAt = new Date().toISOString();
      this.formats.set(formatId, format);
      this.notify();
      return await this.saveFormatToBackend(format);
    }
    return false;
  }

  // ==========================================================================
  // SUB-CONTENT: 4. VIDEOS
  // ==========================================================================

  public async addVideo(
    formatId: string,
    video: Omit<FormatVideoItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatVideoItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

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
      order: video.order || format.videos.length + 1,
      status: video.status || 'published',
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    format.videos.push(newVideo);
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return newVideo;
  }

  public async updateVideo(
    formatId: string,
    videoId: string,
    updates: Partial<FormatVideoItem>
  ): Promise<FormatVideoItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const idx = format.videos.findIndex((v) => v.id === videoId);
    if (idx === -1) throw new Error('ভিডিও ক্লাস খুঁজে পাওয়া যায়নি।');

    format.videos[idx] = {
      ...format.videos[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return format.videos[idx];
  }

  public async deleteVideo(formatId: string, videoId: string, permanent = false): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    if (permanent) {
      format.videos = format.videos.filter((v) => v.id !== videoId);
    } else {
      const item = format.videos.find((v) => v.id === videoId);
      if (item) item.isDeleted = true;
    }
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  public async restoreVideo(formatId: string, videoId: string): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const item = format.videos.find((v) => v.id === videoId);
    if (item) {
      item.isDeleted = false;
      item.updatedAt = new Date().toISOString();
      format.updatedAt = new Date().toISOString();
      this.formats.set(formatId, format);
      this.notify();
      return await this.saveFormatToBackend(format);
    }
    return false;
  }

  // ==========================================================================
  // SUB-CONTENT: 5. PDFS
  // ==========================================================================

  public async addPdf(
    formatId: string,
    pdf: Omit<FormatPdfItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatPdfItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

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
      order: pdf.order || format.pdfs.length + 1,
      status: pdf.status || 'published',
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    format.pdfs.push(newPdf);
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return newPdf;
  }

  public async updatePdf(
    formatId: string,
    pdfId: string,
    updates: Partial<FormatPdfItem>
  ): Promise<FormatPdfItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const idx = format.pdfs.findIndex((p) => p.id === pdfId);
    if (idx === -1) throw new Error('PDF শিট খুঁজে পাওয়া যায়নি।');

    format.pdfs[idx] = {
      ...format.pdfs[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return format.pdfs[idx];
  }

  public async deletePdf(formatId: string, pdfId: string, permanent = false): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    if (permanent) {
      format.pdfs = format.pdfs.filter((p) => p.id !== pdfId);
    } else {
      const item = format.pdfs.find((p) => p.id === pdfId);
      if (item) item.isDeleted = true;
    }
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  public async restorePdf(formatId: string, pdfId: string): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const item = format.pdfs.find((p) => p.id === pdfId);
    if (item) {
      item.isDeleted = false;
      item.updatedAt = new Date().toISOString();
      format.updatedAt = new Date().toISOString();
      this.formats.set(formatId, format);
      this.notify();
      return await this.saveFormatToBackend(format);
    }
    return false;
  }

  // ==========================================================================
  // SUB-CONTENT: 7. GENERAL FILES
  // ==========================================================================

  public async addFile(
    formatId: string,
    file: Omit<FormatFileItem, 'id' | 'formatId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<FormatFileItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const newFile: FormatFileItem = {
      id: file.id || `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      formatId,
      fileName: file.fileName || 'document',
      fileTitleBn: file.fileTitleBn.trim(),
      fileType: file.fileType || 'pdf',
      fileUrl: file.fileUrl || '',
      fileSize: file.fileSize || '১.৫ MB',
      descriptionBn: file.descriptionBn || '',
      order: file.order || format.files.length + 1,
      status: file.status || 'published',
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    format.files.push(newFile);
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return newFile;
  }

  public async updateFile(
    formatId: string,
    fileId: string,
    updates: Partial<FormatFileItem>
  ): Promise<FormatFileItem> {
    const format = this.formats.get(formatId);
    if (!format) throw new Error('ফরম্যাট খুঁজে পাওয়া যায়নি।');

    const idx = format.files.findIndex((f) => f.id === fileId);
    if (idx === -1) throw new Error('ফাইলটি খুঁজে পাওয়া যায়নি।');

    format.files[idx] = {
      ...format.files[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    await this.saveFormatToBackend(format);
    return format.files[idx];
  }

  public async deleteFile(formatId: string, fileId: string, permanent = false): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    if (permanent) {
      format.files = format.files.filter((f) => f.id !== fileId);
    } else {
      const item = format.files.find((f) => f.id === fileId);
      if (item) item.isDeleted = true;
    }
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  public async restoreFile(formatId: string, fileId: string): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const item = format.files.find((f) => f.id === fileId);
    if (item) {
      item.isDeleted = false;
      item.updatedAt = new Date().toISOString();
      format.updatedAt = new Date().toISOString();
      this.formats.set(formatId, format);
      this.notify();
      return await this.saveFormatToBackend(format);
    }
    return false;
  }

  // ==========================================================================
  // REORDER SUB-ITEMS
  // ==========================================================================

  public async reorderSubItems(
    formatId: string,
    itemType: 'questions' | 'exams' | 'videos' | 'pdfs' | 'files',
    orderedIds: string[]
  ): Promise<boolean> {
    const format = this.formats.get(formatId);
    if (!format) return false;

    const items = format[itemType] as any[];
    if (!Array.isArray(items)) return false;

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

    format[itemType] = reordered as any;
    format.updatedAt = new Date().toISOString();
    this.formats.set(formatId, format);
    this.notify();

    return await this.saveFormatToBackend(format);
  }

  // ==========================================================================
  // MEDIA & FILE UPLOAD
  // ==========================================================================

  public async uploadMedia(
    file: File,
    type: 'pdf' | 'video' | 'file' | 'image'
  ): Promise<{ url: string; fileName: string; sizeStr: string }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('ফাইল পড়তে ব্যর্থ হয়েছে।'));
      reader.onload = async () => {
        try {
          const fileData = reader.result as string;
          const res = await safeApiFetch('/api/admin/universal-formats/upload', {
            method: 'POST',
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
      return true;
    }
    if (res && res.status >= 400) {
      throw new Error(res.data?.error || 'সার্ভারে ফরম্যাট সংরক্ষণ ব্যর্থ হয়েছে। অনুগ্রহ করে অ্যাডমিন হিসেবে লগইন করুন।');
    }
    console.warn('[UniversalFormatService] Backend save skipped (offline or unreachable):', res?.data?.error || res?.status);
    return false;
  }
}

export const universalFormatService = new UniversalFormatService();
