import {
  EducationLevel,
  SyllabusProgram,
  SyllabusGroup,
  Subject,
  Chapter,
  Topic,
  Subtopic,
  UserTopicProgress,
  SyllabusClassItem,
  SyllabusSubjectItem,
  SyllabusCategoryType,
  SyllabusSearchResult,
} from '../types';
import { firestoreService } from './firestoreService';
import { cmsService } from './cmsService';
import {
  SYLLABUS_CATEGORIES,
  syllabusClassesData,
  searchSyllabusComprehensive,
} from '../data/syllabusData';
import {
  SEED_EDUCATION_LEVELS,
  SEED_SYLLABUS_PROGRAMS,
  SEED_SYLLABUS_GROUPS,
  SEED_SUBJECTS,
  SEED_CHAPTERS,
  SEED_TOPICS,
  SEED_SUBTOPICS,
} from '../data/syllabusFirestoreData';

export type SyllabusEntityKind =
  | 'level'
  | 'program'
  | 'group'
  | 'subject'
  | 'chapter'
  | 'topic'
  | 'subtopic';

interface SyllabusOverridesPayload {
  levels?: Record<string, Partial<EducationLevel>>;
  programs?: Record<string, Partial<SyllabusProgram>>;
  groups?: Record<string, Partial<SyllabusGroup>>;
  subjects?: Record<string, Partial<Subject>>;
  chapters?: Record<string, Partial<Chapter>>;
  topics?: Record<string, Partial<Topic>>;
  subtopics?: Record<string, Partial<Subtopic>>;
  addedLevels?: EducationLevel[];
  addedPrograms?: SyllabusProgram[];
  addedGroups?: SyllabusGroup[];
  addedSubjects?: Subject[];
  addedChapters?: Chapter[];
  addedTopics?: Topic[];
  addedSubtopics?: Subtopic[];
  deletedIds?: string[];
}

const SYLLABUS_OVERRIDES_PAGE_KEY = 'syllabus_hierarchy_overrides';
const SYLLABUS_OVERRIDES_ELEMENT_KEY = 'syllabus_hierarchy_store';
const SYLLABUS_OVERRIDES_LOCAL_KEY = 'hl_syllabus_overrides_v1';

class SyllabusService {
  private levelsCache: EducationLevel[] | null = null;
  private programsCache: SyllabusProgram[] | null = null;
  private groupsCache: SyllabusGroup[] | null = null;
  private subjectsCache: Subject[] | null = null;
  private allChaptersCache: Chapter[] | null = null;
  private allTopicsCache: Topic[] | null = null;
  private allSubtopicsCache: Subtopic[] | null = null;
  private chaptersCache: Map<string, Chapter[]> = new Map();
  private topicsCache: Map<string, Topic[]> = new Map();
  private subtopicsCache: Map<string, Subtopic[]> = new Map();

  private overridesCache: SyllabusOverridesPayload | null = null;
  private overridesLoadedFromServer = false;
  private listeners: Set<() => void> = new Set();

  // Backward compatibility classes list
  private legacyClasses: SyllabusClassItem[] = syllabusClassesData;

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  }

  public clearCaches() {
    this.levelsCache = null;
    this.programsCache = null;
    this.groupsCache = null;
    this.subjectsCache = null;
    this.allChaptersCache = null;
    this.allTopicsCache = null;
    this.allSubtopicsCache = null;
    this.chaptersCache.clear();
    this.topicsCache.clear();
    this.subtopicsCache.clear();
  }

  private readLocalOverrides(): SyllabusOverridesPayload {
    if (this.overridesCache) return this.overridesCache;
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SYLLABUS_OVERRIDES_LOCAL_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            this.overridesCache = parsed;
            return parsed;
          }
        }
      }
    } catch {}
    return {};
  }

  private writeLocalOverrides(payload: SyllabusOverridesPayload) {
    this.overridesCache = payload;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SYLLABUS_OVERRIDES_LOCAL_KEY, JSON.stringify(payload));
      }
    } catch {}
  }

  private async getOverrides(forceRefresh = false): Promise<SyllabusOverridesPayload> {
    if (!this.overridesLoadedFromServer || forceRefresh) {
      try {
        const cfg = await cmsService.getPageConfig(
          SYLLABUS_OVERRIDES_PAGE_KEY,
          { pageTitleBn: 'সিলেবাস হায়ারার্কি কনফিগ', pageType: 'syllabus' },
          forceRefresh
        );
        const elem = cfg?.elements?.find((e) => e.elementKey === SYLLABUS_OVERRIDES_ELEMENT_KEY);
        const remotePayload = elem?.metadata?.syllabusData as SyllabusOverridesPayload | undefined;
        if (remotePayload && typeof remotePayload === 'object') {
          this.writeLocalOverrides(remotePayload);
        }
        this.overridesLoadedFromServer = true;
      } catch {
        // Fallback quietly to local overrides
      }
    }
    return this.readLocalOverrides();
  }

  private async persistOverrides(nextPayload: SyllabusOverridesPayload): Promise<boolean> {
    this.writeLocalOverrides(nextPayload);
    this.clearCaches();
    this.notifyListeners();

    try {
      const ok = await cmsService.saveElement(
        {
          id: SYLLABUS_OVERRIDES_ELEMENT_KEY,
          pageKey: SYLLABUS_OVERRIDES_PAGE_KEY,
          elementKey: SYLLABUS_OVERRIDES_ELEMENT_KEY,
          type: 'structure',
          titleBn: 'সিলেবাস হায়ারার্কি ডেটা স্টোর',
          visibility: true,
          order: 1,
          status: 'published',
          metadata: {
            syllabusData: nextPayload,
          },
          updatedAt: new Date().toISOString(),
        },
        {
          pageKey: SYLLABUS_OVERRIDES_PAGE_KEY,
          pageTitleBn: 'সিলেবাস হায়ারার্কি কনফিগ',
          pageType: 'syllabus',
        }
      );
      return ok;
    } catch {
      return false;
    }
  }

  private mergeListWithOverrides<T extends { id: string; order?: number; isActive?: boolean }>(
    base: T[],
    patches?: Record<string, Partial<T>>,
    added?: T[],
    deletedIds?: string[]
  ): T[] {
    const deleted = new Set(deletedIds || []);
    const map = new Map<string, T>();

    base.forEach((item) => {
      if (deleted.has(item.id) || item.isActive === false) return;
      const patch = patches?.[item.id];
      const merged = patch ? { ...item, ...patch } : item;
      if (merged.isActive !== false) {
        map.set(item.id, merged);
      }
    });

    (added || []).forEach((item) => {
      if (deleted.has(item.id) || item.isActive === false) return;
      const existing = map.get(item.id);
      const patch = patches?.[item.id];
      const merged = patch ? { ...(existing || item), ...patch } : { ...(existing || {}), ...item };
      if (merged.isActive !== false) {
        map.set(item.id, merged as T);
      }
    });

    return Array.from(map.values()).sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }

  // ==========================================================================
  // 1. EDUCATION LEVELS
  // ==========================================================================

  public getCategories() {
    return SYLLABUS_CATEGORIES;
  }

  public async getEducationLevels(forceRefresh = false): Promise<EducationLevel[]> {
    if (this.levelsCache && !forceRefresh) {
      return this.levelsCache;
    }
    const overrides = await this.getOverrides(forceRefresh);
    let base = SEED_EDUCATION_LEVELS;
    try {
      const levels = await firestoreService.getEducationLevels();
      if (levels.length > 0) base = levels;
    } catch (err) {
      console.warn('Error fetching education levels from firestore, using fallback:', err);
    }
    this.levelsCache = this.mergeListWithOverrides(
      base,
      overrides.levels,
      overrides.addedLevels,
      overrides.deletedIds
    );
    return this.levelsCache;
  }

  public async getEducationLevelById(id: string): Promise<EducationLevel | undefined> {
    const levels = await this.getEducationLevels();
    return levels.find((l) => l.id === id);
  }

  // ==========================================================================
  // 2. SYLLABUS PROGRAMS (CLASSES / EXAMS)
  // ==========================================================================

  public async getPrograms(educationLevelId?: string, forceRefresh = false): Promise<SyllabusProgram[]> {
    if (!this.programsCache || forceRefresh) {
      const overrides = await this.getOverrides(forceRefresh);
      let base = SEED_SYLLABUS_PROGRAMS;
      try {
        const progs = await firestoreService.getSyllabusPrograms();
        if (progs.length > 0) base = progs;
      } catch (err) {
        console.warn('Error fetching syllabus programs, using fallback:', err);
      }
      this.programsCache = this.mergeListWithOverrides(
        base,
        overrides.programs,
        overrides.addedPrograms,
        overrides.deletedIds
      );
    }
    if (educationLevelId) {
      return this.programsCache.filter((p) => p.educationLevelId === educationLevelId);
    }
    return this.programsCache;
  }

  public async getProgramById(id: string): Promise<SyllabusProgram | undefined> {
    const progs = await this.getPrograms();
    return progs.find((p) => p.id === id);
  }

  // ==========================================================================
  // 3. SYLLABUS GROUPS (STREAMS / DEPARTMENTS / STAGES)
  // ==========================================================================

  public async getGroups(programId?: string, forceRefresh = false): Promise<SyllabusGroup[]> {
    if (!this.groupsCache || forceRefresh) {
      const overrides = await this.getOverrides(forceRefresh);
      let base = SEED_SYLLABUS_GROUPS;
      try {
        const grps = await firestoreService.getSyllabusGroups();
        if (grps.length > 0) base = grps;
      } catch (err) {
        console.warn('Error fetching syllabus groups, using fallback:', err);
      }
      this.groupsCache = this.mergeListWithOverrides(
        base,
        overrides.groups,
        overrides.addedGroups,
        overrides.deletedIds
      );
    }
    if (programId) {
      return this.groupsCache.filter((g) => g.programId === programId);
    }
    return this.groupsCache;
  }

  // ==========================================================================
  // 4. SUBJECTS
  // ==========================================================================

  public async getSubjects(programId?: string, groupId?: string, forceRefresh = false): Promise<Subject[]> {
    if (!this.subjectsCache || forceRefresh) {
      const overrides = await this.getOverrides(forceRefresh);
      let base = SEED_SUBJECTS;
      try {
        const subjs = await firestoreService.getSubjects();
        if (subjs.length > 0) base = subjs;
      } catch (err) {
        console.warn('Error fetching subjects, using fallback:', err);
      }
      this.subjectsCache = this.mergeListWithOverrides(
        base,
        overrides.subjects,
        overrides.addedSubjects,
        overrides.deletedIds
      );
    }
    let filtered = this.subjectsCache;
    if (programId) filtered = filtered.filter((s) => !s.programId || s.programId === programId);
    if (groupId) filtered = filtered.filter((s) => !s.groupId || s.groupId === groupId);
    return filtered;
  }

  public async getSubjectById(subjectId: string): Promise<Subject | undefined> {
    const subjs = await this.getSubjects();
    return subjs.find((s) => s.id === subjectId);
  }

  // ==========================================================================
  // 5. CHAPTERS
  // ==========================================================================

  private async getAllMergedChapters(forceRefresh = false): Promise<Chapter[]> {
    if (this.allChaptersCache && !forceRefresh) return this.allChaptersCache;
    const overrides = await this.getOverrides(forceRefresh);
    let base = SEED_CHAPTERS;
    try {
      const chapters = await firestoreService.getChapters();
      if (chapters.length > 0) base = chapters;
    } catch {}
    this.allChaptersCache = this.mergeListWithOverrides(
      base,
      overrides.chapters,
      overrides.addedChapters,
      overrides.deletedIds
    );
    return this.allChaptersCache;
  }

  public async getChapters(subjectId: string, forceRefresh = false): Promise<Chapter[]> {
    if (this.chaptersCache.has(subjectId) && !forceRefresh) {
      return this.chaptersCache.get(subjectId)!;
    }
    const all = await this.getAllMergedChapters(forceRefresh);
    const list = all
      .filter((c) => c.subjectId === subjectId)
      .sort((a, b) => (a.chapterNumber || a.order || 0) - (b.chapterNumber || b.order || 0));
    this.chaptersCache.set(subjectId, list);
    return list;
  }

  public async getChapterById(chapterId: string): Promise<Chapter | undefined> {
    const all = await this.getAllMergedChapters();
    return all.find((c) => c.id === chapterId);
  }

  // ==========================================================================
  // 6. TOPICS
  // ==========================================================================

  private async getAllMergedTopics(forceRefresh = false): Promise<Topic[]> {
    if (this.allTopicsCache && !forceRefresh) return this.allTopicsCache;
    const overrides = await this.getOverrides(forceRefresh);
    let base = SEED_TOPICS;
    try {
      const topics = await firestoreService.getTopics();
      if (topics.length > 0) base = topics;
    } catch {}
    this.allTopicsCache = this.mergeListWithOverrides(
      base,
      overrides.topics,
      overrides.addedTopics,
      overrides.deletedIds
    );
    return this.allTopicsCache;
  }

  public async getTopics(chapterId: string, forceRefresh = false): Promise<Topic[]> {
    if (this.topicsCache.has(chapterId) && !forceRefresh) {
      return this.topicsCache.get(chapterId)!;
    }
    const all = await this.getAllMergedTopics(forceRefresh);
    const list = all.filter((t) => t.chapterId === chapterId);
    this.topicsCache.set(chapterId, list);
    return list;
  }

  // ==========================================================================
  // 7. SUBTOPICS
  // ==========================================================================

  private async getAllMergedSubtopics(forceRefresh = false): Promise<Subtopic[]> {
    if (this.allSubtopicsCache && !forceRefresh) return this.allSubtopicsCache;
    const overrides = await this.getOverrides(forceRefresh);
    let base = SEED_SUBTOPICS;
    try {
      const subtopics = await firestoreService.getSubtopics();
      if (subtopics.length > 0) base = subtopics;
    } catch {}
    this.allSubtopicsCache = this.mergeListWithOverrides(
      base,
      overrides.subtopics,
      overrides.addedSubtopics,
      overrides.deletedIds
    );
    return this.allSubtopicsCache;
  }

  public async getSubtopics(topicId: string, forceRefresh = false): Promise<Subtopic[]> {
    if (this.subtopicsCache.has(topicId) && !forceRefresh) {
      return this.subtopicsCache.get(topicId)!;
    }
    const all = await this.getAllMergedSubtopics(forceRefresh);
    const list = all.filter((s) => s.topicId === topicId);
    this.subtopicsCache.set(topicId, list);
    return list;
  }

  // ==========================================================================
  // 7B. ADMIN CRUD OPERATIONS (PERSISTED TO SERVER + FIRESTORE + LOCAL)
  // ==========================================================================

  public async saveEntity(
    kind: SyllabusEntityKind,
    item: any,
    isNew = false
  ): Promise<boolean> {
    const current = await this.getOverrides();
    const next: SyllabusOverridesPayload = {
      ...current,
      levels: { ...(current.levels || {}) },
      programs: { ...(current.programs || {}) },
      groups: { ...(current.groups || {}) },
      subjects: { ...(current.subjects || {}) },
      chapters: { ...(current.chapters || {}) },
      topics: { ...(current.topics || {}) },
      subtopics: { ...(current.subtopics || {}) },
      addedLevels: [...(current.addedLevels || [])],
      addedPrograms: [...(current.addedPrograms || [])],
      addedGroups: [...(current.addedGroups || [])],
      addedSubjects: [...(current.addedSubjects || [])],
      addedChapters: [...(current.addedChapters || [])],
      addedTopics: [...(current.addedTopics || [])],
      addedSubtopics: [...(current.addedSubtopics || [])],
      deletedIds: (current.deletedIds || []).filter((id) => id !== item.id),
    };

    const now = new Date().toISOString();
    const record = { ...item, isActive: true, updatedAt: now, createdAt: item.createdAt || now };

    const upsert = async <T extends { id: string }>(
      patchKey: keyof Pick<SyllabusOverridesPayload, 'levels' | 'programs' | 'groups' | 'subjects' | 'chapters' | 'topics' | 'subtopics'>,
      addedKey: keyof Pick<SyllabusOverridesPayload, 'addedLevels' | 'addedPrograms' | 'addedGroups' | 'addedSubjects' | 'addedChapters' | 'addedTopics' | 'addedSubtopics'>,
      seedIds: Set<string>
    ) => {
      const addedArr = ((next[addedKey] || []) as unknown) as T[];
      const addedIdx = addedArr.findIndex((x) => x.id === record.id);
      if (isNew || (!seedIds.has(record.id) && addedIdx >= 0)) {
        if (addedIdx >= 0) addedArr[addedIdx] = (record as unknown) as T;
        else addedArr.push((record as unknown) as T);
        next[addedKey] = addedArr as any;
      } else if (!seedIds.has(record.id)) {
        addedArr.push((record as unknown) as T);
        next[addedKey] = addedArr as any;
      } else {
        (next[patchKey] as Record<string, Partial<T>>)[record.id] = record;
      }
    };

    if (kind === 'level') {
      await firestoreService.saveEducationLevel(record).catch(() => {});
      await upsert<EducationLevel>('levels', 'addedLevels', new Set(SEED_EDUCATION_LEVELS.map((x) => x.id)));
    } else if (kind === 'program') {
      await firestoreService.saveSyllabusProgram(record).catch(() => {});
      await upsert<SyllabusProgram>('programs', 'addedPrograms', new Set(SEED_SYLLABUS_PROGRAMS.map((x) => x.id)));
    } else if (kind === 'group') {
      await firestoreService.saveSyllabusGroup(record).catch(() => {});
      await upsert<SyllabusGroup>('groups', 'addedGroups', new Set(SEED_SYLLABUS_GROUPS.map((x) => x.id)));
    } else if (kind === 'subject') {
      await firestoreService.saveSubject(record).catch(() => {});
      await upsert<Subject>('subjects', 'addedSubjects', new Set(SEED_SUBJECTS.map((x) => x.id)));
    } else if (kind === 'chapter') {
      await firestoreService.saveChapter(record).catch(() => {});
      await upsert<Chapter>('chapters', 'addedChapters', new Set(SEED_CHAPTERS.map((x) => x.id)));
    } else if (kind === 'topic') {
      await firestoreService.saveTopic(record).catch(() => {});
      await upsert<Topic>('topics', 'addedTopics', new Set(SEED_TOPICS.map((x) => x.id)));
    } else if (kind === 'subtopic') {
      await firestoreService.saveSubtopic(record).catch(() => {});
      await upsert<Subtopic>('subtopics', 'addedSubtopics', new Set(SEED_SUBTOPICS.map((x) => x.id)));
    }

    return this.persistOverrides(next);
  }

  public async deleteEntity(kind: SyllabusEntityKind, id: string): Promise<boolean> {
    const current = await this.getOverrides();
    const deletedSet = new Set(current.deletedIds || []);
    deletedSet.add(id);

    const next: SyllabusOverridesPayload = {
      ...current,
      addedLevels: (current.addedLevels || []).filter((x) => x.id !== id),
      addedPrograms: (current.addedPrograms || []).filter((x) => x.id !== id),
      addedGroups: (current.addedGroups || []).filter((x) => x.id !== id),
      addedSubjects: (current.addedSubjects || []).filter((x) => x.id !== id),
      addedChapters: (current.addedChapters || []).filter((x) => x.id !== id),
      addedTopics: (current.addedTopics || []).filter((x) => x.id !== id),
      addedSubtopics: (current.addedSubtopics || []).filter((x) => x.id !== id),
      deletedIds: Array.from(deletedSet),
    };

    if (kind === 'level') {
      await firestoreService.saveEducationLevel({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'program') {
      await firestoreService.saveSyllabusProgram({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'group') {
      await firestoreService.saveSyllabusGroup({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'subject') {
      await firestoreService.saveSubject({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'chapter') {
      await firestoreService.saveChapter({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'topic') {
      await firestoreService.saveTopic({ id, isActive: false } as any).catch(() => {});
    } else if (kind === 'subtopic') {
      await firestoreService.saveSubtopic({ id, isActive: false } as any).catch(() => {});
    }

    return this.persistOverrides(next);
  }

  // ==========================================================================
  // 8. USER PROGRESS TRACKING
  // ==========================================================================

  public async getUserProgress(userId: string): Promise<Record<string, UserTopicProgress>> {
    try {
      const list = await firestoreService.getUserTopicProgressList(userId);
      const map: Record<string, UserTopicProgress> = {};
      list.forEach((p) => {
        map[p.topicId] = p;
      });
      return map;
    } catch (err) {
      console.warn('Error fetching user progress:', err);
      return {};
    }
  }

  public async markTopicProgress(
    userId: string,
    progressData: Partial<UserTopicProgress> & { topicId: string; subjectId?: string; chapterId?: string }
  ): Promise<void> {
    const fullProgress: UserTopicProgress = {
      id: `${userId}_${progressData.topicId}`,
      userId,
      subjectId: progressData.subjectId || '',
      chapterId: progressData.chapterId || '',
      topicId: progressData.topicId,
      subtopicId: progressData.subtopicId,
      bookCompleted: progressData.bookCompleted ?? false,
      videoCompleted: progressData.videoCompleted ?? false,
      practiceCompleted: progressData.practiceCompleted ?? false,
      testCompleted: progressData.testCompleted ?? false,
      mastered: progressData.mastered ?? false,
      lastAccessedAt: new Date().toISOString(),
    };
    await firestoreService.saveUserTopicProgress(fullProgress);
  }

  // ==========================================================================
  // 9. UNIFIED REAL-TIME SEARCH ACROSS 7 HIERARCHY LEVELS
  // ==========================================================================

  public async searchDeep(query: string): Promise<SyllabusSearchResult[]> {
    if (!query || !query.trim()) return [];
    const term = query.toLowerCase().trim();
    const results: SyllabusSearchResult[] = [];

    const [levels, programs, subjects, chapters, topics, subtopics] = await Promise.all([
      this.getEducationLevels(),
      this.getPrograms(),
      this.getSubjects(),
      this.getAllMergedChapters(),
      this.getAllMergedTopics(),
      this.getAllMergedSubtopics(),
    ]);

    levels.forEach((lvl) => {
      if (lvl.nameBn.toLowerCase().includes(term) || lvl.nameEn.toLowerCase().includes(term)) {
        results.push({
          type: 'level',
          id: lvl.id,
          titleBn: lvl.nameBn,
          subtitleBn: lvl.descriptionBn,
          hierarchyPathBn: [lvl.nameBn],
          levelId: lvl.id,
          item: lvl,
        });
      }
    });

    programs.forEach((prog) => {
      if (prog.nameBn.toLowerCase().includes(term) || prog.nameEn.toLowerCase().includes(term)) {
        const parentLvl = levels.find((l) => l.id === prog.educationLevelId);
        results.push({
          type: 'program',
          id: prog.id,
          titleBn: prog.nameBn,
          subtitleBn: prog.descriptionBn,
          hierarchyPathBn: [parentLvl?.nameBn || '', prog.nameBn].filter(Boolean),
          levelId: prog.educationLevelId,
          programId: prog.id,
          item: prog,
        });
      }
    });

    subjects.forEach((subj) => {
      if (subj.nameBn.toLowerCase().includes(term) || subj.nameEn.toLowerCase().includes(term)) {
        const prog = programs.find((p) => p.id === subj.programId);
        const lvl = levels.find((l) => l.id === subj.educationLevelId || l.id === prog?.educationLevelId);
        results.push({
          type: 'subject',
          id: subj.id,
          titleBn: subj.nameBn,
          subtitleBn: `${subj.chapterCount || subj.chaptersCount || 0} টি অধ্যায় · ${subj.questionsCount || 0} টি প্রশ্ন`,
          hierarchyPathBn: [lvl?.nameBn || '', prog?.nameBn || '', subj.nameBn].filter(Boolean),
          levelId: lvl?.id,
          programId: prog?.id,
          subjectId: subj.id,
          item: subj,
        });
      }
    });

    chapters.forEach((ch) => {
      if (
        (ch.nameBn || ch.titleBn || '').toLowerCase().includes(term) ||
        (ch.keyTopicsBn || []).some((k) => k.toLowerCase().includes(term))
      ) {
        const subj = subjects.find((s) => s.id === ch.subjectId);
        const prog = programs.find((p) => p.id === subj?.programId);
        results.push({
          type: 'chapter',
          id: ch.id,
          titleBn: ch.nameBn || ch.titleBn || 'অধ্যায়',
          subtitleBn: `${subj?.nameBn || 'বিষয়'} · ${ch.topicsCount || 0} টি টপিক`,
          hierarchyPathBn: [prog?.nameBn || '', subj?.nameBn || '', ch.nameBn || ch.titleBn || ''].filter(Boolean),
          levelId: prog?.educationLevelId,
          programId: prog?.id,
          subjectId: ch.subjectId,
          chapterId: ch.id,
          item: ch,
        });
      }
    });

    topics.forEach((top) => {
      if (top.nameBn.toLowerCase().includes(term) || (top.descriptionBn || '').toLowerCase().includes(term)) {
        const ch = chapters.find((c) => c.id === top.chapterId);
        const subj = subjects.find((s) => s.id === top.subjectId || s.id === ch?.subjectId);
        const prog = programs.find((p) => p.id === subj?.programId);
        results.push({
          type: 'topic',
          id: top.id,
          titleBn: top.nameBn,
          subtitleBn: `${ch?.nameBn || 'অধ্যায়'} · ${top.estimatedMinutes || 20} মিনিট`,
          hierarchyPathBn: [subj?.nameBn || '', ch?.nameBn || '', top.nameBn].filter(Boolean),
          levelId: prog?.educationLevelId,
          programId: prog?.id,
          subjectId: subj?.id,
          chapterId: ch?.id,
          topicId: top.id,
          item: top,
        });
      }
    });

    subtopics.forEach((sub) => {
      if (sub.nameBn.toLowerCase().includes(term) || (sub.descriptionBn || '').toLowerCase().includes(term)) {
        const top = topics.find((t) => t.id === sub.topicId);
        const ch = chapters.find((c) => c.id === top?.chapterId || c.id === sub.chapterId);
        const subj = subjects.find((s) => s.id === top?.subjectId || s.id === ch?.subjectId || s.id === sub.subjectId);
        const prog = programs.find((p) => p.id === subj?.programId);
        results.push({
          type: 'subtopic',
          id: sub.id,
          titleBn: sub.nameBn,
          subtitleBn: `${top?.nameBn || 'টপিক'} · সাবটপিক`,
          hierarchyPathBn: [subj?.nameBn || '', ch?.nameBn || '', top?.nameBn || '', sub.nameBn].filter(Boolean),
          levelId: prog?.educationLevelId,
          programId: prog?.id,
          subjectId: subj?.id,
          chapterId: ch?.id,
          topicId: top?.id,
          item: sub,
        });
      }
    });

    return results.slice(0, 18);
  }

  // ==========================================================================
  // 10. BACKWARD COMPATIBILITY HELPER METHODS
  // ==========================================================================

  public getAllClasses(): SyllabusClassItem[] {
    return this.legacyClasses;
  }

  public getClassesByCategory(categoryId: SyllabusCategoryType): SyllabusClassItem[] {
    return this.legacyClasses.filter((c) => c.categoryId === categoryId);
  }

  public getClassById(classId: string): SyllabusClassItem | undefined {
    return this.legacyClasses.find((c) => c.id === classId);
  }

  public getOngoingChapter() {
    return {
      subjectNameBn: 'পাঠ্যবিষয় নির্ধারিত নয়',
      chapterNameBn: 'সিলেবাস থেকে একটি অধ্যায় নির্বাচন করুন',
      progressPercentage: 0,
      completedTopics: 0,
      totalTopics: 0,
      classNameBn: '',
      actionText: 'সিলেবাস থেকে অধ্যায় শুরু করুন',
    };
  }

  public getProgressSummary() {
    return {
      overallPercentage: 0,
      topicsCompleted: 0,
      totalTopics: 0,
      learnedCount: 0,
      videosCompleted: 0,
      practiceCompleted: 0,
      testsCompleted: 0,
      streakDays: 0,
    };
  }

  public search(query: string): SyllabusSearchResult[] {
    return searchSyllabusComprehensive(query);
  }
}

export const syllabusService = new SyllabusService();

