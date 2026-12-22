import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type express from 'express';
import type { App as AdminApp } from 'firebase-admin/app';
import type { Firestore as AdminFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

export interface FirebasePersistenceDeps {
  getAdminApp: () => AdminApp | null;
  getAdminFirestore: () => AdminFirestore | null;
  dataDir: string;
  uploadsDir: string;
  atomicWriteFileSync: (filePath: string, data: string) => void;
}

export interface UploadedBinaryInput {
  uniqueFileName: string;
  buffer: Buffer;
  contentType: string;
  originalName: string;
  fileType: string;
  fileHash: string;
  uploadedBy: string;
}

export interface MigrationReport {
  success: boolean;
  dryRun: boolean;
  firebaseConfigured: boolean;
  storageBucket: string;
  localDataDir: string;
  localUploadsDir: string;
  localFilesPreserved: boolean;
  uploads: {
    totalLocal: number;
    uploaded: number;
    alreadyPresent: number;
    failed: number;
    files: Array<{ fileName: string; action: 'uploaded' | 'would_upload' | 'already_exists' | 'failed'; error?: string }>;
  };
  collections: Record<string, { localCount: number; migratedCount: number; skippedCount: number }>;
  errors: string[];
  timestamp: string;
}

const MAX_LIVE_EVENTS = 200;

export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object' && !(value instanceof Date)) {
    const result: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined) {
        result[k] = stripUndefinedDeep(v);
      }
    }
    return result as T;
  }
  return value;
}

export function resolveContentTypeByFileName(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case '.pdf':
      return 'application/pdf';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.mp4':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.mov':
      return 'video/quicktime';
    case '.m4v':
      return 'video/x-m4v';
    case '.doc':
      return 'application/msword';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.txt':
      return 'text/plain; charset=utf-8';
    case '.csv':
      return 'text/csv; charset=utf-8';
    case '.zip':
      return 'application/zip';
    default:
      return 'application/octet-stream';
  }
}

export function createFirebasePersistenceAdapter(deps: FirebasePersistenceDeps) {
  const { getAdminApp, getAdminFirestore, dataDir, uploadsDir, atomicWriteFileSync } = deps;

  let hydrationPromise: Promise<void> | null = null;
  let hydratedOnce = false;

  let resolvedBucketCache: string | null = null;

  function resolveBucketName(): string {
    const app = getAdminApp();
    const activeProjectId = (app?.options?.projectId as string) || 'hasiblearnbd';
    const configuredBucket = (app?.options?.storageBucket as string) || '';
    const envMatchesActive = process.env.VITE_FIREBASE_PROJECT_ID?.trim() === activeProjectId;
    const raw =
      process.env.FIREBASE_STORAGE_BUCKET ||
      configuredBucket ||
      (envMatchesActive ? process.env.VITE_FIREBASE_STORAGE_BUCKET : '') ||
      `${activeProjectId}.firebasestorage.app`;
    return raw.replace(/^gs:\/\//, '').replace(/^["']|["']$/g, '').trim();
  }

  function getCandidateBucketNames(): string[] {
    const app = getAdminApp();
    const projectId = (app?.options?.projectId as string) || 'hasiblearnbd';
    const primary = resolveBucketName();
    const candidates = [
      primary,
      `${projectId}.firebasestorage.app`,
      `${projectId}.appspot.com`,
    ].filter(Boolean);
    return Array.from(new Set(candidates));
  }

  function getFirebaseBucket(customName?: string) {
    const app = getAdminApp();
    if (!app) return null;
    try {
      const bucketName = customName || resolvedBucketCache || resolveBucketName();
      return getStorage(app).bucket(bucketName);
    } catch (err: any) {
      console.warn('[HasibLearn Firebase Storage] Bucket initialization warning:', err?.message);
      return null;
    }
  }

  async function probeStorageBucket(): Promise<{
    configuredBucket: string;
    activeBucket: string | null;
    bucketExists: boolean;
    checkedCandidates: string[];
    error?: string;
  }> {
    const configuredBucket = resolveBucketName();
    const checkedCandidates = getCandidateBucketNames();
    const app = getAdminApp();
    if (!app) {
      return {
        configuredBucket,
        activeBucket: null,
        bucketExists: false,
        checkedCandidates,
        error: 'FIREBASE_SERVICE_ACCOUNT_KEY is not configured.',
      };
    }

    if (resolvedBucketCache) {
      return {
        configuredBucket,
        activeBucket: resolvedBucketCache,
        bucketExists: true,
        checkedCandidates,
      };
    }

    let lastErr = '';
    for (const candidate of checkedCandidates) {
      try {
        const b = getStorage(app).bucket(candidate);
        const [exists] = await b.exists();
        if (exists) {
          resolvedBucketCache = candidate;
          return {
            configuredBucket,
            activeBucket: candidate,
            bucketExists: true,
            checkedCandidates,
          };
        }
      } catch (err: any) {
        lastErr = err?.message || String(err);
      }
    }

    return {
      configuredBucket,
      activeBucket: null,
      bucketExists: false,
      checkedCandidates,
      error:
        lastErr ||
        `None of [${checkedCandidates.join(', ')}] exist yet in Firebase Storage. Enable Storage in Firebase Console -> Build -> Storage -> Get Started.`,
    };
  }

  async function resolveActiveFirebaseBucket() {
    const probe = await probeStorageBucket();
    if (!probe.bucketExists || !probe.activeBucket) return null;
    return getFirebaseBucket(probe.activeBucket);
  }

  function isCloudEnabled(): boolean {
    return Boolean(getAdminApp() && getAdminFirestore());
  }

  // =========================================================================
  // 1. BINARY FILE ADAPTER (Firebase Cloud Storage + Ephemeral Read Cache)
  // =========================================================================

  async function saveUploadedBinary(input: UploadedBinaryInput): Promise<{
    storageBackend: 'firebase_storage' | 'local_cache';
    storagePath: string;
    bucketName?: string;
    storageWarning?: string;
  }> {
    const localPath = path.join(uploadsDir, input.uniqueFileName);
    try {
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      await fs.promises.writeFile(localPath, input.buffer);
    } catch (localErr: any) {
      console.warn('[HasibLearn Storage] Ephemeral cache write notice:', localErr?.message);
    }

    const probe = await probeStorageBucket();
    if (probe.bucketExists && probe.activeBucket) {
      const bucket = getFirebaseBucket(probe.activeBucket);
      if (bucket) {
        try {
          const objectPath = `uploads/${input.uniqueFileName}`;
          const file = bucket.file(objectPath);
          await file.save(input.buffer, {
            resumable: false,
            contentType: input.contentType,
            metadata: {
              contentType: input.contentType,
              cacheControl: 'private, max-age=300',
              metadata: {
                originalName: input.originalName,
                fileType: input.fileType,
                fileHash: input.fileHash,
                uploadedBy: input.uploadedBy,
                uploadedAt: new Date().toISOString(),
              },
            },
          });
          return {
            storageBackend: 'firebase_storage',
            storagePath: objectPath,
            bucketName: bucket.name,
          };
        } catch (cloudErr: any) {
          console.warn(
            `[HasibLearn Firebase Storage] Cloud upload failed (${cloudErr?.message}); preserved ephemeral copy cleanly.`
          );
          return {
            storageBackend: 'local_cache',
            storagePath: localPath,
            storageWarning: cloudErr?.message || 'Firebase Storage upload failed',
          };
        }
      }
    }

    if (getAdminApp()) {
      console.warn(`[HasibLearn Firebase Storage] Notice: ${probe.error}`);
    }

    return {
      storageBackend: 'local_cache',
      storagePath: localPath,
      storageWarning: probe.error,
    };
  }

  async function serveUploadedBinary(uniqueFileName: string, res: express.Response): Promise<boolean> {
    const safeName = path.basename(uniqueFileName);
    const localPath = path.join(uploadsDir, safeName);
    const inferredMime = resolveContentTypeByFileName(safeName);

    // 1. Serve from warm ephemeral cache if present
    if (fs.existsSync(localPath)) {
      res.setHeader('Content-Type', inferredMime);
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.setHeader('X-HasibLearn-Storage', 'local-cache');
      await new Promise<void>((resolve, reject) => {
        const stream = fs.createReadStream(localPath);
        stream.on('error', reject);
        res.on('finish', resolve);
        stream.pipe(res);
      });
      return true;
    }

    // 2. Fallback & Render Free Plan Restart Recovery: Fetch directly from Firebase Storage
    const bucket = await resolveActiveFirebaseBucket();
    if (!bucket) return false;

    const objectPath = `uploads/${safeName}`;
    const remoteFile = bucket.file(objectPath);
    const [exists] = await remoteFile.exists();
    if (!exists) return false;

    let remoteContentType = inferredMime;
    try {
      const [meta] = await remoteFile.getMetadata();
      if (meta && meta.contentType) {
        remoteContentType = meta.contentType;
      }
    } catch {}

    const [buffer] = await remoteFile.download();

    // Warm ephemeral cache best-effort so consecutive reads are instant while container is alive
    try {
      if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
      fs.promises.writeFile(localPath, buffer).catch(() => {});
    } catch {}

    res.setHeader('Content-Type', remoteContentType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-HasibLearn-Storage', 'firebase-storage');
    res.status(200).send(buffer);
    return true;
  }

  async function deleteUploadedBinary(fileUrlOrName: string): Promise<boolean> {
    const baseName = path.basename(fileUrlOrName);
    if (!baseName) return false;
    let deletedAny = false;

    const localPath = path.join(uploadsDir, baseName);
    try {
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
        deletedAny = true;
      }
    } catch (e: any) {
      console.warn('[HasibLearn Storage] Local cache delete warning:', e?.message);
    }

    const bucket = await resolveActiveFirebaseBucket();
    if (bucket) {
      try {
        await bucket.file(`uploads/${baseName}`).delete({ ignoreNotFound: true });
        deletedAny = true;
      } catch (e: any) {
        console.warn('[HasibLearn Firebase Storage] Remote delete warning:', e?.message);
      }
    }

    return deletedAny;
  }

  // =========================================================================
  // 2. FIRESTORE HELPERS FOR CMS, CONTENT, TOMBSTONES & LIVE SYNC
  // =========================================================================

  async function writeDoc(collectionName: string, docId: string, data: Record<string, any>, merge = true): Promise<boolean> {
    const fsDb = getAdminFirestore();
    if (!fsDb) return false;
    try {
      await fsDb.collection(collectionName).doc(docId).set(stripUndefinedDeep(data), { merge });
      return true;
    } catch (err: any) {
      console.warn(`[HasibLearn Firestore] Write warning (${collectionName}/${docId}):`, err?.message);
      return false;
    }
  }

  async function deleteDoc(collectionName: string, docId: string): Promise<boolean> {
    const fsDb = getAdminFirestore();
    if (!fsDb) return false;
    try {
      await fsDb.collection(collectionName).doc(docId).delete();
      return true;
    } catch (err: any) {
      console.warn(`[HasibLearn Firestore] Delete warning (${collectionName}/${docId}):`, err?.message);
      return false;
    }
  }

  async function readCollectionDocs(collectionName: string, timeoutMs = 3500): Promise<Array<{ id: string; data: any }> | null> {
    const fsDb = getAdminFirestore();
    if (!fsDb) return null;
    try {
      const snap: any = await Promise.race([
        fsDb.collection(collectionName).get(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      if (!snap || !Array.isArray(snap.docs)) return null;
      return snap.docs.map((d: any) => ({ id: d.id, data: d.data() }));
    } catch (err: any) {
      console.warn(`[HasibLearn Firestore] Read collection warning (${collectionName}):`, err?.message);
      return null;
    }
  }

  async function readSingleDoc(collectionName: string, docId: string, timeoutMs = 2500): Promise<any | null> {
    const fsDb = getAdminFirestore();
    if (!fsDb) return null;
    try {
      const snap: any = await Promise.race([
        fsDb.collection(collectionName).doc(docId).get(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      if (snap && snap.exists) return snap.data();
      return null;
    } catch (err: any) {
      console.warn(`[HasibLearn Firestore] Read doc warning (${collectionName}/${docId}):`, err?.message);
      return null;
    }
  }

  // Persist Live Sync Revision & Event Record monotonically into Firestore
  async function persistLiveSyncEventToCloud(eventRecord: {
    eventId: string;
    revision: number;
    contentVersion: string;
    type: string;
    payload?: any;
    timestamp: string;
  }): Promise<void> {
    const fsDb = getAdminFirestore();
    if (!fsDb) return;
    try {
      await fsDb.runTransaction(async (tx) => {
        const metaRef = fsDb.collection('appSettings').doc('live_sync_meta');
        const metaSnap = await tx.get(metaRef);
        const cloudRev = metaSnap.exists && typeof metaSnap.data()?.revision === 'number' ? metaSnap.data()!.revision : 0;
        const effectiveRev = Math.max(eventRecord.revision, cloudRev);
        tx.set(
          metaRef,
          stripUndefinedDeep({
            revision: effectiveRev,
            contentVersion: eventRecord.contentVersion,
            lastEventId: eventRecord.eventId,
            lastEventType: eventRecord.type,
            updatedAt: eventRecord.timestamp,
          }),
          { merge: true }
        );
        const evtRef = fsDb.collection('live_sync_events').doc(eventRecord.eventId);
        tx.set(evtRef, stripUndefinedDeep(eventRecord));
      });

      // Prune events older than MAX_LIVE_EVENTS asynchronously to keep Firestore Free Tier lean
      const oldSnap = await fsDb
        .collection('live_sync_events')
        .orderBy('revision', 'desc')
        .offset(MAX_LIVE_EVENTS)
        .limit(50)
        .get();
      if (!oldSnap.empty) {
        const batch = fsDb.batch();
        oldSnap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch (err: any) {
      console.warn('[HasibLearn Live Sync] Firestore event write warning:', err?.message);
    }
  }

  // =========================================================================
  // 3. COLD-START HYDRATION (Render Free Plan Restart / Wake Recovery)
  // =========================================================================

  async function hydrateStores(targets: {
    cmsPageConfigsStore: Map<string, any>;
    cmsDynamicFormatsStore: Map<string, any>;
    cmsVersionHistoryStore: Map<string, any[]>;
    cmsAuditLogsStore: any[];
    universalFormatsStore: Map<string, any>;
    setHasLoadedFormats: (v: boolean) => void;
    setHasLoadedUniversalFormats: (v: boolean) => void;
    saveCmsPagesCache: () => void;
    saveCmsFormatsCache: () => void;
    saveUniversalFormatsCache: () => void;
    saveFlashcardsCache: (data: { sets: any[]; cards: any[] }) => void;
    saveTabItemsCache: (items: any[]) => void;
    saveNotesPdfCache: (notes: any[]) => void;
    saveTombstonesCache: (tombstones: {
      deletedFlashcardSetIds: string[];
      deletedFlashcardCardIds: string[];
      deletedTabItemIds: string[];
      deletedNoteIds: string[];
    }) => void;
    saveNoticesCache: (notices: any[]) => void;
    saveVersionConfigCache: (cfg: any) => void;
    saveSocialLinksCache?: (links: any[]) => void;
    saveGlobalConfigCache?: (cfg: any) => void;
    saveHierarchyCache?: (state: any) => void;
    saveQuestionBankCache?: (questions: any[]) => void;
    saveCoursesCache?: (state: any) => void;
    saveAppControlCache?: (cfg: any) => void;
    saveThemeEngineCache?: (cfg: any) => void;
    saveTeachersDirectoryCache?: (teachers: any[]) => void;
    saveSubscriptionPlansCache?: (plans: any[]) => void;
    saveHomeContentCache?: (cfg: any) => void;
    saveJobSolutionCache?: (cfg: any) => void;
    saveExamsStoreCache?: (exams: any[]) => void;
    getLiveState: () => { revision: number; contentVersion: string; history: any[] };
    setLiveState: (revision: number, contentVersion: string, history: any[]) => void;
    saveLiveSyncCache: () => void;
  }): Promise<void> {
    if (hydratedOnce) return;
    if (hydrationPromise) return hydrationPromise;

    hydrationPromise = (async () => {
      const fsDb = getAdminFirestore();
      if (!fsDb) {
        hydratedOnce = true;
        return;
      }

      try {
        const [
          cmsPages,
          cmsFormats,
          cmsHist,
          cmsAudit,
          uniFormats,
          fcSets,
          fcCards,
          tabItems,
          notesPdf,
          tombDoc,
          notices,
          verDoc,
          socialLinksDoc,
          globalConfigDoc,
          hierarchyDoc,
          questionBankDocs,
          coursesStateDoc,
          coursesDocs,
          appControlDoc,
          themeEngineDoc,
          teachersDocs,
          subPlansDocs,
          homeContentDoc,
          jobSolutionDoc,
          examsStoreDocs,
          syncMeta,
          syncEventsSnap,
        ] = await Promise.all([
          readCollectionDocs('cms_page_configs'),
          readCollectionDocs('cms_dynamic_formats'),
          fsDb.collection('cms_version_history').orderBy('createdAt', 'desc').limit(150).get().catch(() => null),
          fsDb.collection('cms_audit_logs').orderBy('createdAt', 'desc').limit(100).get().catch(() => null),
          readCollectionDocs('universal_formats'),
          readCollectionDocs('flashcard_sets'),
          readCollectionDocs('flashcard_cards'),
          readCollectionDocs('home_tab_items'),
          readCollectionDocs('notes_pdf'),
          readSingleDoc('appSettings', 'content_tombstones'),
          readCollectionDocs('app_notices'),
          readSingleDoc('appSettings', 'version_config'),
          readSingleDoc('appSettings', 'social_links'),
          readSingleDoc('appSettings', 'global_config'),
          readSingleDoc('appSettings', 'hierarchy_state'),
          readCollectionDocs('question_bank'),
          readSingleDoc('appSettings', 'courses_state'),
          readCollectionDocs('courses_store'),
          readSingleDoc('appSettings', 'app_control_state'),
          readSingleDoc('appSettings', 'theme_engine_state'),
          readCollectionDocs('teachers_directory'),
          readCollectionDocs('subscription_plans'),
          readSingleDoc('appSettings', 'home_content_state'),
          readSingleDoc('appSettings', 'job_solution_state'),
          readCollectionDocs('exams'),
          readSingleDoc('appSettings', 'live_sync_meta'),
          fsDb.collection('live_sync_events').orderBy('revision', 'asc').limitToLast(MAX_LIVE_EVENTS).get().catch(() => null),
        ]);

        if (cmsPages && cmsPages.length > 0) {
          cmsPages.forEach(({ id, data }) => {
            if (data && !data.__empty) {
              targets.cmsPageConfigsStore.set(data.pageKey || id, data);
            }
          });
          targets.saveCmsPagesCache();
        }

        if (cmsFormats && cmsFormats.length > 0) {
          cmsFormats.forEach(({ id, data }) => {
            if (data) targets.cmsDynamicFormatsStore.set(data.id || id, data);
          });
          targets.setHasLoadedFormats(true);
          targets.saveCmsFormatsCache();
        }

        if (cmsHist && Array.isArray(cmsHist.docs) && cmsHist.docs.length > 0) {
          cmsHist.docs.forEach((doc) => {
            const d = doc.data();
            if (d?.pageKey) {
              const list = targets.cmsVersionHistoryStore.get(d.pageKey) || [];
              if (!list.some((item) => item.id === d.id)) {
                list.push(d);
                targets.cmsVersionHistoryStore.set(d.pageKey, list);
              }
            }
          });
        }

        if (cmsAudit && Array.isArray(cmsAudit.docs) && cmsAudit.docs.length > 0) {
          const existingIds = new Set(targets.cmsAuditLogsStore.map((l) => l.id));
          cmsAudit.docs.forEach((doc) => {
            const d = doc.data();
            if (d && !existingIds.has(d.id)) {
              targets.cmsAuditLogsStore.push(d);
            }
          });
        }

        if (uniFormats && uniFormats.length > 0) {
          uniFormats.forEach(({ id, data }) => {
            if (!data) return;
            const targetId = data.id || id;
            if (!targetId) return;
            const isFullDoc = Boolean(data.titleBn || data.titleEn || data.key);
            const existing = targets.universalFormatsStore.get(targetId);
            if (!isFullDoc) {
              // Partial stub (e.g. reorder-only { order, updatedAt }): merge into existing if present, never overwrite full record or insert broken stub
              if (existing) {
                targets.universalFormatsStore.set(targetId, {
                  ...existing,
                  ...(typeof data.order === 'number' ? { order: data.order } : {}),
                  ...(data.updatedAt ? { updatedAt: data.updatedAt } : {}),
                  ...(typeof data.isDeleted === 'boolean' ? { isDeleted: data.isDeleted } : {}),
                });
              }
              return;
            }
            targets.universalFormatsStore.set(targetId, { ...data, id: targetId });
          });
          targets.setHasLoadedUniversalFormats(true);
          targets.saveUniversalFormatsCache();
        }

        if ((fcSets && fcSets.length > 0) || (fcCards && fcCards.length > 0)) {
          targets.saveFlashcardsCache({
            sets: (fcSets || []).map((x) => x.data).filter(Boolean),
            cards: (fcCards || []).map((x) => x.data).filter(Boolean),
          });
        }

        if (tabItems && tabItems.length > 0) {
          targets.saveTabItemsCache(tabItems.map((x) => x.data).filter(Boolean));
        }

        if (notesPdf && notesPdf.length > 0) {
          targets.saveNotesPdfCache(notesPdf.map((x) => x.data).filter(Boolean));
        }

        if (tombDoc) {
          targets.saveTombstonesCache({
            deletedFlashcardSetIds: Array.isArray(tombDoc.deletedFlashcardSetIds) ? tombDoc.deletedFlashcardSetIds : [],
            deletedFlashcardCardIds: Array.isArray(tombDoc.deletedFlashcardCardIds) ? tombDoc.deletedFlashcardCardIds : [],
            deletedTabItemIds: Array.isArray(tombDoc.deletedTabItemIds) ? tombDoc.deletedTabItemIds : [],
            deletedNoteIds: Array.isArray(tombDoc.deletedNoteIds) ? tombDoc.deletedNoteIds : [],
          });
        }

        if (notices && notices.length > 0) {
          const sortedNotices = notices
            .map((n) => n.data)
            .filter(Boolean)
            .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          targets.saveNoticesCache(sortedNotices);
        }

        if (verDoc && verDoc.latestNativeVersion) {
          targets.saveVersionConfigCache(verDoc);
        }

        if (socialLinksDoc && Array.isArray(socialLinksDoc.links) && targets.saveSocialLinksCache) {
          if (socialLinksDoc.links.length > 0 || socialLinksDoc.explicitlyCleared === true) {
            targets.saveSocialLinksCache(socialLinksDoc.links);
          }
        }

        if (globalConfigDoc && typeof globalConfigDoc === 'object' && targets.saveGlobalConfigCache) {
          targets.saveGlobalConfigCache(globalConfigDoc);
        }

        if (hierarchyDoc && typeof hierarchyDoc === 'object' && targets.saveHierarchyCache) {
          targets.saveHierarchyCache(hierarchyDoc);
        }

        if (questionBankDocs && questionBankDocs.length > 0 && targets.saveQuestionBankCache) {
          targets.saveQuestionBankCache(questionBankDocs.map((x) => x.data).filter(Boolean));
        }

        if (coursesStateDoc && typeof coursesStateDoc === 'object' && targets.saveCoursesCache) {
          targets.saveCoursesCache(coursesStateDoc);
        } else if (coursesDocs && coursesDocs.length > 0 && targets.saveCoursesCache) {
          targets.saveCoursesCache(coursesDocs.map((x) => x.data).filter(Boolean));
        }

        if (appControlDoc && typeof appControlDoc === 'object' && targets.saveAppControlCache) {
          targets.saveAppControlCache(appControlDoc);
        }

        if (themeEngineDoc && typeof themeEngineDoc === 'object' && targets.saveThemeEngineCache) {
          targets.saveThemeEngineCache(themeEngineDoc);
        }

        if (teachersDocs && teachersDocs.length > 0 && targets.saveTeachersDirectoryCache) {
          targets.saveTeachersDirectoryCache(teachersDocs.map((x) => x.data).filter(Boolean));
        }

        if (subPlansDocs && subPlansDocs.length > 0 && targets.saveSubscriptionPlansCache) {
          targets.saveSubscriptionPlansCache(subPlansDocs.map((x) => x.data).filter(Boolean));
        }

        if (homeContentDoc && typeof homeContentDoc === 'object' && targets.saveHomeContentCache) {
          targets.saveHomeContentCache(homeContentDoc);
        }

        if (jobSolutionDoc && typeof jobSolutionDoc === 'object' && targets.saveJobSolutionCache) {
          targets.saveJobSolutionCache(jobSolutionDoc);
        }

        if (examsStoreDocs && examsStoreDocs.length > 0 && targets.saveExamsStoreCache) {
          targets.saveExamsStoreCache(examsStoreDocs.map((x) => x.data).filter(Boolean));
        }

        const currentLive = targets.getLiveState();
        const cloudEvents =
          syncEventsSnap && Array.isArray(syncEventsSnap.docs)
            ? syncEventsSnap.docs.map((d) => d.data()).filter((e) => e && e.eventId)
            : [];
        const cloudRev =
          syncMeta && typeof syncMeta.revision === 'number'
            ? syncMeta.revision
            : cloudEvents.length > 0
              ? Number(cloudEvents[cloudEvents.length - 1].revision || 1)
              : currentLive.revision;

        if (cloudRev >= currentLive.revision || cloudEvents.length > 0) {
          const mergedMap = new Map<string, any>();
          currentLive.history.forEach((e) => e?.eventId && mergedMap.set(e.eventId, e));
          cloudEvents.forEach((e) => e?.eventId && mergedMap.set(e.eventId, e));
          const mergedEvents = Array.from(mergedMap.values())
            .sort((a, b) => Number(a.revision || 0) - Number(b.revision || 0))
            .slice(-MAX_LIVE_EVENTS);
          const nextRev = Math.max(currentLive.revision, cloudRev, mergedEvents.length > 0 ? Number(mergedEvents[mergedEvents.length - 1].revision || 1) : 1);
          const nextHash =
            (syncMeta && typeof syncMeta.contentVersion === 'string' && syncMeta.contentVersion) ||
            (mergedEvents.length > 0 ? mergedEvents[mergedEvents.length - 1].contentVersion : currentLive.contentVersion);
          targets.setLiveState(nextRev, nextHash, mergedEvents);
          targets.saveLiveSyncCache();
        }

        hydratedOnce = true;
        console.info('[HasibLearn Firebase Sync] Hydrated persistent state from Firestore/Storage successfully.');
      } catch (err: any) {
        console.warn('[HasibLearn Firebase Sync] Hydration warning (non-fatal, will retry):', err?.message);
        hydrationPromise = null;
      }
    })();

    return hydrationPromise;
  }

  // =========================================================================
  // 4. NON-DESTRUCTIVE LOCAL -> FIREBASE MIGRATION ENGINE
  // =========================================================================

  async function migrateLocalDataToFirebase(options: { dryRun?: boolean; forceOverwrite?: boolean } = {}): Promise<MigrationReport> {
    const dryRun = Boolean(options.dryRun);
    const forceOverwrite = Boolean(options.forceOverwrite);
    const fsDb = getAdminFirestore();
    const bucketProbe = fsDb ? await probeStorageBucket() : null;
    const bucket = bucketProbe?.bucketExists && bucketProbe.activeBucket ? getFirebaseBucket(bucketProbe.activeBucket) : null;
    const firebaseConfigured = Boolean(fsDb);
    const errors: string[] = [];

    const report: MigrationReport = {
      success: true,
      dryRun,
      firebaseConfigured,
      storageBucket: bucketProbe?.activeBucket || resolveBucketName(),
      localDataDir: dataDir,
      localUploadsDir: uploadsDir,
      localFilesPreserved: true,
      uploads: { totalLocal: 0, uploaded: 0, alreadyPresent: 0, failed: 0, files: [] },
      collections: {},
      errors,
      timestamp: new Date().toISOString(),
    };

    if (!firebaseConfigured) {
      report.success = false;
      errors.push('FIREBASE_SERVICE_ACCOUNT_KEY বা Firebase Admin SDK কনফিগার করা নেই; রিমোট Firebase মাইগ্রেশন চালানো সম্ভব নয়।');
      return report;
    }

    if (!bucket && bucketProbe?.error) {
      errors.push(bucketProbe.error);
    }

    // A. Migrate binary files from local uploadsDir -> Firebase Storage
    if (fs.existsSync(uploadsDir)) {
      const localFiles = fs.readdirSync(uploadsDir).filter((f) => !f.startsWith('.'));
      report.uploads.totalLocal = localFiles.length;
      for (const fileName of localFiles) {
        if (!bucket) {
          report.uploads.failed += 1;
          report.uploads.files.push({
            fileName,
            action: 'failed',
            error: bucketProbe?.error || 'Firebase Storage bucket not provisioned yet.',
          });
          continue;
        }
        const fullPath = path.join(uploadsDir, fileName);
        try {
          const stat = fs.statSync(fullPath);
          if (!stat.isFile()) continue;
          const remoteFile = bucket.file(`uploads/${fileName}`);
          const [exists] = await remoteFile.exists();
          if (exists && !forceOverwrite) {
            report.uploads.alreadyPresent += 1;
            report.uploads.files.push({ fileName, action: 'already_exists' });
            continue;
          }
          if (dryRun) {
            report.uploads.uploaded += 1;
            report.uploads.files.push({ fileName, action: 'would_upload' });
            continue;
          }
          const buffer = fs.readFileSync(fullPath);
          const contentType = resolveContentTypeByFileName(fileName);
          const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
          await remoteFile.save(buffer, {
            resumable: false,
            contentType,
            metadata: {
              contentType,
              cacheControl: 'private, max-age=300',
              metadata: { migratedFromLocal: 'true', fileHash, migratedAt: new Date().toISOString() },
            },
          });
          report.uploads.uploaded += 1;
          report.uploads.files.push({ fileName, action: 'uploaded' });
        } catch (err: any) {
          report.uploads.failed += 1;
          report.uploads.files.push({ fileName, action: 'failed', error: err?.message });
          errors.push(`Upload migration failed (${fileName}): ${err?.message}`);
        }
      }
    }

    // Helper for JSON array / map migration
    async function migrateCollectionItems(
      label: string,
      collectionName: string,
      items: Array<{ id: string; data: any }>
    ) {
      const stats = { localCount: items.length, migratedCount: 0, skippedCount: 0 };
      for (const item of items) {
        if (!item.id || !item.data) {
          stats.skippedCount += 1;
          continue;
        }
        try {
          const docRef = fsDb!.collection(collectionName).doc(item.id);
          if (!forceOverwrite) {
            const snap = await docRef.get();
            if (snap.exists) {
              stats.skippedCount += 1;
              continue;
            }
          }
          if (!dryRun) {
            await docRef.set(stripUndefinedDeep(item.data), { merge: true });
          }
          stats.migratedCount += 1;
        } catch (err: any) {
          errors.push(`${label} (${item.id}): ${err?.message}`);
        }
      }
      report.collections[label] = stats;
    }

    function readJsonSafe(fileName: string): any | null {
      try {
        const p = path.join(dataDir, fileName);
        if (!fs.existsSync(p)) return null;
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      } catch (err: any) {
        errors.push(`JSON parse warning (${fileName}): ${err?.message}`);
        return null;
      }
    }

    // B. CMS Page Configs
    const cmsPagesRaw = readJsonSafe('cms_page_configs.json');
    const cmsPageItems =
      cmsPagesRaw && typeof cmsPagesRaw === 'object' && !Array.isArray(cmsPagesRaw)
        ? Object.entries(cmsPagesRaw)
            .filter(([, v]: [string, any]) => v && !v.__empty)
            .map(([k, v]: [string, any]) => ({ id: k, data: v }))
        : [];
    await migrateCollectionItems('cms_page_configs', 'cms_page_configs', cmsPageItems);

    // C. CMS Dynamic Formats
    const cmsFormatsRaw = readJsonSafe('cms_dynamic_formats.json');
    const cmsFormatItems = Array.isArray(cmsFormatsRaw)
      ? cmsFormatsRaw.filter((f) => f && f.id).map((f) => ({ id: f.id, data: f }))
      : [];
    await migrateCollectionItems('cms_dynamic_formats', 'cms_dynamic_formats', cmsFormatItems);

    // D. Universal Formats
    const uniFormatsRaw = readJsonSafe('universal_formats.json');
    const uniFormatItems = Array.isArray(uniFormatsRaw)
      ? uniFormatsRaw.filter((f) => f && f.id).map((f) => ({ id: f.id, data: f }))
      : [];
    await migrateCollectionItems('universal_formats', 'universal_formats', uniFormatItems);

    // E. Flashcards
    const flashcardsRaw = readJsonSafe('flashcards.json');
    const fcSetItems = Array.isArray(flashcardsRaw?.sets)
      ? flashcardsRaw.sets.filter((s: any) => s && s.id).map((s: any) => ({ id: s.id, data: s }))
      : [];
    const fcCardItems = Array.isArray(flashcardsRaw?.cards)
      ? flashcardsRaw.cards.filter((c: any) => c && c.id).map((c: any) => ({ id: c.id, data: c }))
      : [];
    await migrateCollectionItems('flashcard_sets', 'flashcard_sets', fcSetItems);
    await migrateCollectionItems('flashcard_cards', 'flashcard_cards', fcCardItems);

    // F. Home Tab Items
    const tabItemsRaw = readJsonSafe('home_tab_items.json');
    const tabItemsList = Array.isArray(tabItemsRaw)
      ? tabItemsRaw.filter((t) => t && t.id).map((t) => ({ id: t.id, data: t }))
      : [];
    await migrateCollectionItems('home_tab_items', 'home_tab_items', tabItemsList);

    // G. Notes PDF
    const notesRaw = readJsonSafe('notes_pdf.json');
    const notesList = Array.isArray(notesRaw)
      ? notesRaw.filter((n) => n && n.id).map((n) => ({ id: n.id, data: n }))
      : [];
    await migrateCollectionItems('notes_pdf', 'notes_pdf', notesList);

    // H. Content Tombstones
    const tombRaw = readJsonSafe('content_tombstones.json');
    if (tombRaw && typeof tombRaw === 'object') {
      await migrateCollectionItems('content_tombstones', 'appSettings', [
        { id: 'content_tombstones', data: tombRaw },
      ]);
    } else {
      report.collections.content_tombstones = { localCount: 0, migratedCount: 0, skippedCount: 0 };
    }

    // I. Notices & Version Config
    const noticesRaw = readJsonSafe('app_notices.json');
    const noticesList = Array.isArray(noticesRaw)
      ? noticesRaw.filter((n) => n && n.id).map((n) => ({ id: n.id, data: n }))
      : [];
    await migrateCollectionItems('app_notices', 'app_notices', noticesList);

    const verRaw = readJsonSafe('app_version_config.json');
    if (verRaw && typeof verRaw === 'object') {
      await migrateCollectionItems('version_config', 'appSettings', [{ id: 'version_config', data: verRaw }]);
    } else {
      report.collections.version_config = { localCount: 0, migratedCount: 0, skippedCount: 0 };
    }

    const socialRaw = readJsonSafe('app_social_links.json');
    if (Array.isArray(socialRaw) && socialRaw.length > 0) {
      await migrateCollectionItems('social_links', 'appSettings', [
        { id: 'social_links', data: { links: socialRaw, updatedAt: new Date().toISOString() } },
      ]);
    } else {
      report.collections.social_links = { localCount: 0, migratedCount: 0, skippedCount: 0 };
    }

    // J. Live Revision & Event History
    const revRaw = readJsonSafe('live_revision.json');
    if (revRaw && typeof revRaw.revision === 'number') {
      await migrateCollectionItems('live_sync_meta', 'appSettings', [{ id: 'live_sync_meta', data: revRaw }]);
    } else {
      report.collections.live_sync_meta = { localCount: 0, migratedCount: 0, skippedCount: 0 };
    }

    const eventsRaw = readJsonSafe('live_events.json');
    const eventsList = Array.isArray(eventsRaw)
      ? eventsRaw.filter((e) => e && e.eventId).map((e) => ({ id: e.eventId, data: e }))
      : [];
    await migrateCollectionItems('live_sync_events', 'live_sync_events', eventsList);

    // J2. Extended Admin Stores (Hierarchy, Question Bank, Courses, App Control, Theme Engine, Teachers, Plans, Home Content, Job Solution, Exams)
    const hierarchyRaw = readJsonSafe('hierarchy_state.json');
    if (hierarchyRaw && typeof hierarchyRaw === 'object') {
      await migrateCollectionItems('hierarchy_state', 'appSettings', [{ id: 'hierarchy_state', data: hierarchyRaw }]);
    }
    const qbankRaw = readJsonSafe('question_bank.json');
    if (Array.isArray(qbankRaw)) {
      await migrateCollectionItems('question_bank', 'question_bank', qbankRaw.filter((q) => q && q.id).map((q) => ({ id: q.id, data: q })));
    }
    const coursesRaw = readJsonSafe('courses_store.json');
    if (Array.isArray(coursesRaw)) {
      await migrateCollectionItems('courses_store', 'courses_store', coursesRaw.filter((c) => c && c.id).map((c) => ({ id: c.id, data: c })));
    } else if (coursesRaw && typeof coursesRaw === 'object') {
      await migrateCollectionItems('courses_state', 'appSettings', [{ id: 'courses_state', data: coursesRaw }]);
    }
    const appControlRaw = readJsonSafe('app_control_state.json');
    if (appControlRaw && typeof appControlRaw === 'object') {
      await migrateCollectionItems('app_control_state', 'appSettings', [{ id: 'app_control_state', data: appControlRaw }]);
    }
    const themeEngineRaw = readJsonSafe('theme_engine_state.json');
    if (themeEngineRaw && typeof themeEngineRaw === 'object') {
      await migrateCollectionItems('theme_engine_state', 'appSettings', [{ id: 'theme_engine_state', data: themeEngineRaw }]);
    }
    const teachersRaw = readJsonSafe('teachers_directory.json');
    if (Array.isArray(teachersRaw)) {
      await migrateCollectionItems('teachers_directory', 'teachers_directory', teachersRaw.filter((t) => t && t.id).map((t) => ({ id: t.id, data: t })));
    }
    const plansRaw = readJsonSafe('subscription_plans.json');
    if (Array.isArray(plansRaw)) {
      await migrateCollectionItems('subscription_plans', 'subscription_plans', plansRaw.filter((p) => p && p.id).map((p) => ({ id: p.id, data: p })));
    }
    const homeContentRaw = readJsonSafe('home_content_state.json');
    if (homeContentRaw && typeof homeContentRaw === 'object') {
      await migrateCollectionItems('home_content_state', 'appSettings', [{ id: 'home_content_state', data: homeContentRaw }]);
    }
    const jobSolutionRaw = readJsonSafe('job_solution_state.json');
    if (jobSolutionRaw && typeof jobSolutionRaw === 'object') {
      await migrateCollectionItems('job_solution_state', 'appSettings', [{ id: 'job_solution_state', data: jobSolutionRaw }]);
    }
    const examsRaw = readJsonSafe('exams.json');
    if (Array.isArray(examsRaw)) {
      await migrateCollectionItems('exams', 'exams', examsRaw.filter((e) => e && e.id).map((e) => ({ id: e.id, data: e })));
    }

    // K. Users & Roll Registry (Safe non-destructive backfill for any local-only records)
    const usersRaw = readJsonSafe('users.json');
    if (Array.isArray(usersRaw)) {
      const userStats = { localCount: usersRaw.length, migratedCount: 0, skippedCount: 0 };
      for (const u of usersRaw) {
        const uid = u?.uid || u?.id;
        if (!uid) {
          userStats.skippedCount += 1;
          continue;
        }
        try {
          const userRef = fsDb!.collection('users').doc(uid);
          const snap = await userRef.get();
          if (!snap.exists || forceOverwrite) {
            if (!dryRun) {
              await userRef.set(stripUndefinedDeep(u), { merge: true });
              if (u.rollNumber) {
                await fsDb!
                  .collection('roll_registry')
                  .doc(u.rollNumber)
                  .set(
                    stripUndefinedDeep({
                      rollNumber: u.rollNumber,
                      uid,
                      email: u.email || '',
                      phone: u.phone || '',
                      lockedAt: u.createdAt || new Date().toISOString(),
                    }),
                    { merge: true }
                  );
              }
            }
            userStats.migratedCount += 1;
          } else {
            userStats.skippedCount += 1;
          }
        } catch (err: any) {
          errors.push(`User migration (${uid}): ${err?.message}`);
        }
      }
      report.collections.users = userStats;
    }

    report.success = errors.length === 0 && report.uploads.failed === 0;
    return report;
  }

  return {
    resolveBucketName,
    getFirebaseBucket,
    probeStorageBucket,
    isCloudEnabled,
    saveUploadedBinary,
    serveUploadedBinary,
    deleteUploadedBinary,
    writeDoc,
    deleteDoc,
    readCollectionDocs,
    readSingleDoc,
    persistLiveSyncEventToCloud,
    hydrateStores,
    migrateLocalDataToFirebase,
  };
}
