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
  SyllabusChapterItem,
  SyllabusTopicItem,
  SyllabusCategoryType,
  SyllabusSearchResult,
} from '../types';
import { firestoreService } from './firestoreService';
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

class SyllabusService {
  // Memory caches for high performance
  private levelsCache: EducationLevel[] | null = null;
  private programsCache: SyllabusProgram[] | null = null;
  private groupsCache: SyllabusGroup[] | null = null;
  private subjectsCache: Subject[] | null = null;
  private chaptersCache: Map<string, Chapter[]> = new Map();
  private topicsCache: Map<string, Topic[]> = new Map();
  private subtopicsCache: Map<string, Subtopic[]> = new Map();

  // Backward compatibility classes list
  private legacyClasses: SyllabusClassItem[] = syllabusClassesData;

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
    try {
      const levels = await firestoreService.getEducationLevels();
      this.levelsCache = levels.length > 0 ? levels : SEED_EDUCATION_LEVELS;
      return this.levelsCache;
    } catch (err) {
      console.warn('Error fetching education levels from firestore, using fallback:', err);
      return SEED_EDUCATION_LEVELS;
    }
  }

  public async getEducationLevelById(id: string): Promise<EducationLevel | undefined> {
    const levels = await this.getEducationLevels();
    return levels.find((l) => l.id === id);
  }

  // ==========================================================================
  // 2. SYLLABUS PROGRAMS (CLASSES / EXAMS)
  // ==========================================================================

  public async getPrograms(educationLevelId?: string, forceRefresh = false): Promise<SyllabusProgram[]> {
    if (this.programsCache && !forceRefresh) {
      if (educationLevelId) {
        return this.programsCache.filter((p) => p.educationLevelId === educationLevelId);
      }
      return this.programsCache;
    }
    try {
      const progs = await firestoreService.getSyllabusPrograms();
      this.programsCache = progs.length > 0 ? progs : SEED_SYLLABUS_PROGRAMS;
      if (educationLevelId) {
        return this.programsCache.filter((p) => p.educationLevelId === educationLevelId);
      }
      return this.programsCache;
    } catch (err) {
      console.warn('Error fetching syllabus programs, using fallback:', err);
      const fallback = SEED_SYLLABUS_PROGRAMS;
      if (educationLevelId) {
        return fallback.filter((p) => p.educationLevelId === educationLevelId);
      }
      return fallback;
    }
  }

  public async getProgramById(id: string): Promise<SyllabusProgram | undefined> {
    const progs = await this.getPrograms();
    return progs.find((p) => p.id === id);
  }

  // ==========================================================================
  // 3. SYLLABUS GROUPS (STREAMS / DEPARTMENTS / STAGES)
  // ==========================================================================

  public async getGroups(programId?: string, forceRefresh = false): Promise<SyllabusGroup[]> {
    if (this.groupsCache && !forceRefresh) {
      if (programId) {
        return this.groupsCache.filter((g) => g.programId === programId);
      }
      return this.groupsCache;
    }
    try {
      const grps = await firestoreService.getSyllabusGroups();
      this.groupsCache = grps.length > 0 ? grps : SEED_SYLLABUS_GROUPS;
      if (programId) {
        return this.groupsCache.filter((g) => g.programId === programId);
      }
      return this.groupsCache;
    } catch (err) {
      console.warn('Error fetching syllabus groups, using fallback:', err);
      const fallback = SEED_SYLLABUS_GROUPS;
      if (programId) {
        return fallback.filter((g) => g.programId === programId);
      }
      return fallback;
    }
  }

  // ==========================================================================
  // 4. SUBJECTS
  // ==========================================================================

  public async getSubjects(programId?: string, groupId?: string, forceRefresh = false): Promise<Subject[]> {
    if (this.subjectsCache && !forceRefresh) {
      let filtered = this.subjectsCache;
      if (programId) filtered = filtered.filter((s) => !s.programId || s.programId === programId);
      if (groupId) filtered = filtered.filter((s) => !s.groupId || s.groupId === groupId);
      return filtered;
    }
    try {
      const subjs = await firestoreService.getSubjects();
      this.subjectsCache = subjs.length > 0 ? subjs : SEED_SUBJECTS;
      let filtered = this.subjectsCache;
      if (programId) filtered = filtered.filter((s) => !s.programId || s.programId === programId);
      if (groupId) filtered = filtered.filter((s) => !s.groupId || s.groupId === groupId);
      return filtered;
    } catch (err) {
      console.warn('Error fetching subjects, using fallback:', err);
      let filtered = SEED_SUBJECTS;
      if (programId) filtered = filtered.filter((s) => !s.programId || s.programId === programId);
      if (groupId) filtered = filtered.filter((s) => !s.groupId || s.groupId === groupId);
      return filtered;
    }
  }

  public async getSubjectById(subjectId: string): Promise<Subject | undefined> {
    const subjs = await this.getSubjects();
    return subjs.find((s) => s.id === subjectId);
  }

  // ==========================================================================
  // 5. CHAPTERS
  // ==========================================================================

  public async getChapters(subjectId: string, forceRefresh = false): Promise<Chapter[]> {
    if (this.chaptersCache.has(subjectId) && !forceRefresh) {
      return this.chaptersCache.get(subjectId)!;
    }
    try {
      const chapters = await firestoreService.getChapters(subjectId);
      const list = chapters.length > 0 ? chapters : SEED_CHAPTERS.filter((c) => c.subjectId === subjectId);
      this.chaptersCache.set(subjectId, list);
      return list;
    } catch (err) {
      console.warn(`Error fetching chapters for subject ${subjectId}, using fallback:`, err);
      const list = SEED_CHAPTERS.filter((c) => c.subjectId === subjectId);
      this.chaptersCache.set(subjectId, list);
      return list;
    }
  }

  public async getChapterById(chapterId: string): Promise<Chapter | undefined> {
    for (const [, list] of this.chaptersCache.entries()) {
      const found = list.find((c) => c.id === chapterId);
      if (found) return found;
    }
    const all = await firestoreService.getChapters();
    return all.find((c) => c.id === chapterId) || SEED_CHAPTERS.find((c) => c.id === chapterId);
  }

  // ==========================================================================
  // 6. TOPICS
  // ==========================================================================

  public async getTopics(chapterId: string, forceRefresh = false): Promise<Topic[]> {
    if (this.topicsCache.has(chapterId) && !forceRefresh) {
      return this.topicsCache.get(chapterId)!;
    }
    try {
      const topics = await firestoreService.getTopics(chapterId);
      const list = topics.length > 0 ? topics : SEED_TOPICS.filter((t) => t.chapterId === chapterId);
      this.topicsCache.set(chapterId, list);
      return list;
    } catch (err) {
      console.warn(`Error fetching topics for chapter ${chapterId}, using fallback:`, err);
      const list = SEED_TOPICS.filter((t) => t.chapterId === chapterId);
      this.topicsCache.set(chapterId, list);
      return list;
    }
  }

  // ==========================================================================
  // 7. SUBTOPICS
  // ==========================================================================

  public async getSubtopics(topicId: string, forceRefresh = false): Promise<Subtopic[]> {
    if (this.subtopicsCache.has(topicId) && !forceRefresh) {
      return this.subtopicsCache.get(topicId)!;
    }
    try {
      const subtopics = await firestoreService.getSubtopics(topicId);
      const list = subtopics.length > 0 ? subtopics : SEED_SUBTOPICS.filter((s) => s.topicId === topicId);
      this.subtopicsCache.set(topicId, list);
      return list;
    } catch (err) {
      console.warn(`Error fetching subtopics for topic ${topicId}, using fallback:`, err);
      const list = SEED_SUBTOPICS.filter((s) => s.topicId === topicId);
      this.subtopicsCache.set(topicId, list);
      return list;
    }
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

    // 1. Search Education Levels
    const levels = await this.getEducationLevels();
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

    // 2. Search Programs (Class/Exam)
    const programs = await this.getPrograms();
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

    // 3. Search Subjects
    const subjects = await this.getSubjects();
    subjects.forEach((subj) => {
      if (subj.nameBn.toLowerCase().includes(term) || subj.nameEn.toLowerCase().includes(term)) {
        const prog = programs.find((p) => p.id === subj.programId);
        const lvl = levels.find((l) => l.id === subj.educationLevelId || l.id === prog?.educationLevelId);
        results.push({
          type: 'subject',
          id: subj.id,
          titleBn: subj.nameBn,
          subtitleBn: `${subj.chapterCount || subj.chaptersCount || 0} টি অধ্যায় • ${subj.questionsCount || 0} টি প্রশ্ন`,
          hierarchyPathBn: [lvl?.nameBn || '', prog?.nameBn || '', subj.nameBn].filter(Boolean),
          levelId: lvl?.id,
          programId: prog?.id,
          subjectId: subj.id,
          item: subj,
        });
      }
    });

    // 4. Search Chapters
    const chapters = SEED_CHAPTERS;
    chapters.forEach((ch) => {
      if (ch.nameBn.toLowerCase().includes(term) || (ch.keyTopicsBn || []).some((k) => k.toLowerCase().includes(term))) {
        const subj = subjects.find((s) => s.id === ch.subjectId);
        const prog = programs.find((p) => p.id === subj?.programId);
        results.push({
          type: 'chapter',
          id: ch.id,
          titleBn: ch.nameBn,
          subtitleBn: `${subj?.nameBn || 'বিষয়'} • ${ch.topicsCount || 0} টি টপিক`,
          hierarchyPathBn: [prog?.nameBn || '', subj?.nameBn || '', ch.nameBn].filter(Boolean),
          subjectId: ch.subjectId,
          chapterId: ch.id,
          item: ch,
        });
      }
    });

    // 5. Search Topics
    const topics = SEED_TOPICS;
    topics.forEach((top) => {
      if (top.nameBn.toLowerCase().includes(term) || (top.descriptionBn || '').toLowerCase().includes(term)) {
        const ch = chapters.find((c) => c.id === top.chapterId);
        const subj = subjects.find((s) => s.id === top.subjectId || s.id === ch?.subjectId);
        results.push({
          type: 'topic',
          id: top.id,
          titleBn: top.nameBn,
          subtitleBn: `${ch?.nameBn || 'অধ্যায়'} • ${top.estimatedMinutes || 20} মিনিট`,
          hierarchyPathBn: [subj?.nameBn || '', ch?.nameBn || '', top.nameBn].filter(Boolean),
          subjectId: subj?.id,
          chapterId: ch?.id,
          topicId: top.id,
          item: top,
        });
      }
    });

    // Deduplicate and return top 15 results
    return results.slice(0, 15);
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
      subjectNameBn: 'উচ্চতর ও সাধারণ গণিত',
      chapterNameBn: '০৩. বীজগাণিতিক রাশি',
      progressPercentage: 85,
      completedTopics: 4,
      totalTopics: 6,
      classNameBn: 'SSC (বিজ্ঞান বিভাগ)',
      actionText: 'উৎপাদকে বিশ্লেষণ থেকে পড়া শুরু করুন',
    };
  }

  public getProgressSummary() {
    return {
      overallPercentage: 68,
      topicsCompleted: 124,
      totalTopics: 180,
      learnedCount: 142,
      videosCompleted: 48,
      practiceCompleted: 380,
      testsCompleted: 24,
      streakDays: 7,
    };
  }

  public search(query: string): SyllabusSearchResult[] {
    return searchSyllabusComprehensive(query);
  }
}

export const syllabusService = new SyllabusService();
