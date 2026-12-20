import { ScreenType } from '../types';
import { CategoryHubContext } from '../components/pages/DynamicCategoryHubScreen';

export interface ScreenLocationMeta {
  labelBn: string;
  componentPath: string;
}

/**
 * Authoritative registry mapping every app ScreenType to its Bengali label
 * and primary source component path for permanent deep-links & AI Studio targeting.
 */
export const SCREEN_LOCATION_META: Record<ScreenType, ScreenLocationMeta> = {
  splash: { labelBn: 'স্প্ল্যাশ / ল্যান্ডিং', componentPath: 'src/components/pages/SplashScreen.tsx' },
  login: { labelBn: 'লগইন পেজ', componentPath: 'src/components/pages/LoginScreen.tsx' },
  signup: { labelBn: 'সাইন আপ পেজ', componentPath: 'src/components/pages/SignUpScreen.tsx' },
  forgot_password: { labelBn: 'পাসওয়ার্ড রিসেট', componentPath: 'src/components/pages/ForgotPasswordScreen.tsx' },
  home: { labelBn: 'হোম পেজ', componentPath: 'src/components/pages/HomeScreen.tsx' },
  study: { labelBn: 'পড়ালেখা হাব', componentPath: 'src/components/pages/StudyScreen.tsx' },
  subjects: { labelBn: 'বিষয়সমূহ', componentPath: 'src/components/pages/SubjectsScreen.tsx' },
  syllabus: { labelBn: 'সিলেবাস', componentPath: 'src/components/pages/SyllabusScreen.tsx' },
  chapters: { labelBn: 'অধ্যায় তালিকা', componentPath: 'src/components/pages/ChapterListScreen.tsx' },
  question_bank: { labelBn: 'প্রশ্নব্যাংক', componentPath: 'src/components/pages/QuestionBankScreen.tsx' },
  bcs_preli: { labelBn: 'বিসিএস প্রিলিমিনারি', componentPath: 'src/components/pages/BcsPreliminaryCategoryScreen.tsx' },
  teacher_recruitment: { labelBn: 'শিক্ষক নিয়োগ', componentPath: 'src/components/pages/TeacherRecruitmentCategoryScreen.tsx' },
  bank_jobs: { labelBn: 'ব্যাংক জবস', componentPath: 'src/components/pages/BankJobsCategoryScreen.tsx' },
  ministries: { labelBn: 'মন্ত্রণালয়', componentPath: 'src/components/pages/MinistriesCategoryScreen.tsx' },
  edu_officer: { labelBn: 'শিক্ষা অফিসার', componentPath: 'src/components/pages/EduOfficerCategoryScreen.tsx' },
  judicial: { labelBn: 'জুডিসিয়াল সার্ভিস', componentPath: 'src/components/pages/JudicialServiceCategoryScreen.tsx' },
  admission: { labelBn: 'ভর্তি পরীক্ষা', componentPath: 'src/components/pages/AdmissionCategoryScreen.tsx' },
  category_hub: { labelBn: 'ক্যাটাগরি হাব', componentPath: 'src/components/pages/DynamicCategoryHubScreen.tsx' },
  custom_exam_creator: { labelBn: 'কাস্টম পরীক্ষা তৈরি', componentPath: 'src/components/pages/CustomExamCreatorScreen.tsx' },
  exam_hub: { labelBn: 'পরীক্ষা পোর্টাল', componentPath: 'src/components/pages/ExamHubScreen.tsx' },
  exam: { labelBn: 'চলমান পরীক্ষা', componentPath: 'src/components/pages/ExamScreen.tsx' },
  quiz_result: { labelBn: 'পরীক্ষার ফলাফল', componentPath: 'src/components/pages/QuizResultScreen.tsx' },
  courses: { labelBn: 'কোর্স ও ক্লাস', componentPath: 'src/components/pages/CoursesClassesScreen.tsx' },
  course_detail: { labelBn: 'কোর্স বিস্তারিত', componentPath: 'src/components/pages/CourseDetailScreen.tsx' },
  class_detail: { labelBn: 'ক্লাস বিস্তারিত', componentPath: 'src/components/pages/ClassDetailScreen.tsx' },
  live_class: { labelBn: 'লাইভ ক্লাস', componentPath: 'src/components/pages/LiveClassScreen.tsx' },
  bookmarks: { labelBn: 'বুকমার্কসমূহ', componentPath: 'src/components/pages/BookmarksScreen.tsx' },
  teachers: { labelBn: 'শিক্ষকমণ্ডলী', componentPath: 'src/components/pages/TeachersScreen.tsx' },
  teacher_dashboard: { labelBn: 'শিক্ষক ড্যাশবোর্ড', componentPath: 'src/components/pages/TeacherDashboardScreen.tsx' },
  admin_panel: { labelBn: 'অ্যাডমিন প্যানেল', componentPath: 'src/components/pages/AdminPanelScreen.tsx' },
  question_creator: { labelBn: 'নতুন প্রশ্ন তৈরি', componentPath: 'src/components/pages/QuestionCreatorScreen.tsx' },
  ai_assistant: { labelBn: 'AI সহকারী', componentPath: 'src/components/pages/AiAssistantScreen.tsx' },
  ai_math: { labelBn: 'AI গণিত', componentPath: 'src/components/pages/AiMathScreen.tsx' },
  ai_study_plan: { labelBn: 'AI স্টাডি প্ল্যান', componentPath: 'src/components/pages/AiStudyPlanScreen.tsx' },
  ai_question_generator: { labelBn: 'AI প্রশ্ন জেনারেটর', componentPath: 'src/components/pages/AiQuestionGeneratorScreen.tsx' },
  search: { labelBn: 'অনুসন্ধান', componentPath: 'src/components/pages/SearchScreen.tsx' },
  premium: { labelBn: 'PRO সাবস্ক্রিপশন', componentPath: 'src/components/pages/PremiumScreen.tsx' },
  notes: { labelBn: 'হ্যান্ডনোট / PDF', componentPath: 'src/components/pages/NotesScreen.tsx' },
  leaderboard: { labelBn: 'লিডারবোর্ড', componentPath: 'src/components/pages/LeaderboardScreen.tsx' },
  progress: { labelBn: 'আমার অগ্রগতি', componentPath: 'src/components/pages/ProgressScreen.tsx' },
  notifications: { labelBn: 'বিজ্ঞপ্তি', componentPath: 'src/components/pages/NotificationsScreen.tsx' },
  profile: { labelBn: 'প্রোফাইল', componentPath: 'src/components/pages/ProfileScreen.tsx' },
  settings: { labelBn: 'সেটিংস', componentPath: 'src/components/pages/SettingsScreen.tsx' },
  certificate_verify: { labelBn: 'সনদ যাচাই', componentPath: 'src/components/pages/CertificateVerifyScreen.tsx' },
  visual_cms_editor: { labelBn: 'ভিজ্যুয়াল CMS এডিটর', componentPath: 'src/components/pages/VisualCmsEditorScreen.tsx' },
  live_class_room: { labelBn: 'লাইভ ক্লাস রুম', componentPath: 'src/components/pages/LiveClassScreen.tsx' },
  my_courses: { labelBn: 'আমার কোর্সসমূহ', componentPath: 'src/components/pages/CoursesClassesScreen.tsx' },
  teacher_profile: { labelBn: 'শিক্ষক প্রোফাইল', componentPath: 'src/components/pages/TeachersScreen.tsx' },
  admin_courses: { labelBn: 'অ্যাডমিন কোর্স ম্যানেজমেন্ট', componentPath: 'src/components/admin/AdminCoursesTab.tsx' },
  certificates: { labelBn: 'আমার সনদসমূহ', componentPath: 'src/components/pages/CertificateVerifyScreen.tsx' },
};

const VALID_SCREEN_SET = new Set<string>(Object.keys(SCREEN_LOCATION_META));

export interface AdminLocationState {
  screen: ScreenType;
  pageKey?: string;
  pageTitleBn?: string;
  categoryHubContext?: CategoryHubContext;
  subjectId?: string;
  subjectNameBn?: string;
  syllabusLevelId?: string;
  noteSubjectId?: string;
  courseId?: string;
  classId?: string;
  liveClassId?: string;
  examId?: string;
  visualCmsPageKey?: string;
  adminModule?: string;
  adminSubTab?: string;
  modalKey?: string;
  modalTitleBn?: string;
  formatId?: string;
  modalComponentPath?: string;
}

export interface ActiveModalLocation {
  modalKey: string;
  modalTitleBn?: string;
  formatId?: string;
  componentPath?: string;
  tab?: string;
}

export interface ParsedAdminLocation {
  screen: ScreenType;
  pageKey?: string;
  sectionType?: string;
  categoryId?: string;
  categoryTitle?: string;
  subjectId?: string;
  syllabusLevelId?: string;
  noteSubjectId?: string;
  courseId?: string;
  classId?: string;
  liveClassId?: string;
  examId?: string;
  visualCmsPageKey?: string;
  adminModule?: string;
  adminSubTab?: string;
  modalKey?: string;
  modalTitleBn?: string;
  formatId?: string;
}

function cleanParam(val: string | null | undefined, maxLen = 120): string {
  if (!val || typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

/**
 * Generates a deterministic, permanent, self-describing URL for the active page/section.
 * Works both as a clickable deep link inside the app and as an exact location reference in Google AI Studio.
 */
export function buildAdminLocationUrl(state: AdminLocationState): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://hasiblearn.app';

  const params = new URLSearchParams();
  params.set('hl_screen', state.screen);

  if (state.screen === 'category_hub' && state.categoryHubContext) {
    if (state.categoryHubContext.sectionType) {
      params.set('hl_section', cleanParam(state.categoryHubContext.sectionType, 64));
    }
    if (state.categoryHubContext.categoryId) {
      params.set('hl_category', cleanParam(state.categoryHubContext.categoryId, 80));
    }
    if (state.categoryHubContext.categoryTitle) {
      params.set('hl_title', cleanParam(state.categoryHubContext.categoryTitle, 80));
    }
  } else if (state.screen === 'chapters' && state.subjectId) {
    params.set('hl_subject', cleanParam(state.subjectId, 64));
  } else if (state.screen === 'notes' && state.noteSubjectId && state.noteSubjectId !== 'all') {
    params.set('hl_subject', cleanParam(state.noteSubjectId, 64));
  } else if (state.screen === 'syllabus' && state.syllabusLevelId) {
    params.set('hl_syllabus', cleanParam(state.syllabusLevelId, 64));
  } else if (state.screen === 'course_detail' && state.courseId) {
    params.set('hl_course', cleanParam(state.courseId, 80));
  } else if (state.screen === 'class_detail' && state.classId) {
    params.set('hl_class', cleanParam(state.classId, 80));
  } else if (state.screen === 'live_class' && state.liveClassId) {
    params.set('hl_live', cleanParam(state.liveClassId, 80));
  } else if ((state.screen === 'exam' || state.screen === 'quiz_result') && state.examId) {
    params.set('hl_exam', cleanParam(state.examId, 80));
  } else if (state.screen === 'visual_cms_editor' && state.visualCmsPageKey) {
    params.set('hl_cms', cleanParam(state.visualCmsPageKey, 80));
  } else if (state.screen === 'admin_panel') {
    if (state.adminModule) {
      params.set('hl_admin_mod', cleanParam(state.adminModule, 64));
    }
    if (state.adminSubTab) {
      params.set('hl_admin_sub', cleanParam(state.adminSubTab, 64));
    }
  }

  const cleanPageKey = cleanParam(state.pageKey, 100);
  if (
    cleanPageKey &&
    cleanPageKey !== state.screen &&
    state.screen !== 'admin_panel'
  ) {
    params.set('hl_page', cleanPageKey);
  }

  if (state.modalKey) {
    params.set('hl_modal', cleanParam(state.modalKey, 64));
  }
  if (state.formatId) {
    params.set('hl_format', cleanParam(state.formatId, 80));
  }
  if (state.modalTitleBn) {
    params.set('hl_modal_title', cleanParam(state.modalTitleBn, 90));
  }

  return `${origin}/?${params.toString()}`;
}

export const MODAL_COMPONENT_PATHS: Record<string, string> = {
  bcs_question_set: 'src/components/bcs/BcsQuestionSetModal.tsx',
  universal_format_editor: 'src/components/admin/universal/UniversalFormatEditorModal.tsx',
  clean_question_modal: 'src/components/question/CleanQuestionModal.tsx',
  universal_modal: 'src/components/common/UniversalModal.tsx',
  bulk_import: 'src/components/admin/AdminBulkImportModal.tsx',
};

export function buildAdminLocationLabelBn(state: AdminLocationState): string {
  if (state.modalTitleBn) {
    return state.modalTitleBn;
  }

  const baseMeta = SCREEN_LOCATION_META[state.screen] || {
    labelBn: state.screen,
    componentPath: 'src/App.tsx',
  };

  if (state.screen === 'category_hub' && state.categoryHubContext?.categoryTitle) {
    return state.categoryHubContext.categoryTitle;
  }
  if (state.screen === 'chapters' && state.subjectNameBn) {
    return `${state.subjectNameBn} অধ্যায়`;
  }
  if (state.screen === 'admin_panel' && state.pageTitleBn) {
    return state.pageTitleBn;
  }
  if (state.screen === 'visual_cms_editor' && state.visualCmsPageKey) {
    return `CMS: ${state.visualCmsPageKey}`;
  }
  return state.pageTitleBn || baseMeta.labelBn;
}

export function buildAdminLocationComponentPath(state: AdminLocationState): string {
  if (state.modalComponentPath) {
    return state.modalComponentPath;
  }
  if (state.modalKey && MODAL_COMPONENT_PATHS[state.modalKey]) {
    return MODAL_COMPONENT_PATHS[state.modalKey];
  }
  if (state.screen === 'category_hub' && state.categoryHubContext) {
    const sec: string = state.categoryHubContext.sectionType;
    if (
      sec === 'subject_prep' ||
      sec === 'chapter_prep' ||
      sec === 'special_topics' ||
      sec === 'recent_affairs'
    ) {
      return 'src/components/pages/SubjectPreparationScreen.tsx';
    }
  }
  return SCREEN_LOCATION_META[state.screen]?.componentPath || 'src/App.tsx';
}

export function buildAiStudioLocationSnippet(state: AdminLocationState, url: string): string {
  const label = buildAdminLocationLabelBn(state);
  const compPath = buildAdminLocationComponentPath(state);
  const parts = [`লোকেশন: ${label}`, `লিংক: ${url}`, `স্ক্রিন: ${state.screen}`];
  if (state.pageKey) parts.push(`পেজ কী: ${state.pageKey}`);
  if (state.adminModule) parts.push(`অ্যাডমিন মডিউল: ${state.adminModule}`);
  if (state.adminSubTab) parts.push(`সাব-ট্যাব: ${state.adminSubTab}`);
  if (state.modalKey) parts.push(`মডাল: ${state.modalKey}`);
  if (state.formatId) parts.push(`ফরম্যাট আইডি: ${state.formatId}`);
  if (state.categoryHubContext?.sectionType) {
    parts.push(`সেকশন: ${state.categoryHubContext.sectionType}`);
  }
  if (state.categoryHubContext?.categoryId) {
    parts.push(`ক্যাটাগরি আইডি: ${state.categoryHubContext.categoryId}`);
  }
  parts.push(`কম্পোনেন্ট: ${compPath}`);
  parts.push('নির্দেশনা: এই নির্দিষ্ট লোকেশনে নিচের ফিচার বা পরিবর্তন যুক্ত করে দাও:');
  return parts.join('\n');
}

/**
 * Safely parses permanent admin location parameters from a URL query string.
 */
export function parseAdminLocationFromUrl(search?: string): ParsedAdminLocation | null {
  const rawSearch =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
      ? window.location.search
      : '';
  if (!rawSearch || !rawSearch.includes('hl_screen=')) return null;

  try {
    const params = new URLSearchParams(rawSearch);
    const rawScreen = cleanParam(params.get('hl_screen'), 64);
    if (!rawScreen || !VALID_SCREEN_SET.has(rawScreen)) return null;

    return {
      screen: rawScreen as ScreenType,
      pageKey: cleanParam(params.get('hl_page'), 100) || undefined,
      sectionType: cleanParam(params.get('hl_section'), 64) || undefined,
      categoryId: cleanParam(params.get('hl_category'), 80) || undefined,
      categoryTitle: cleanParam(params.get('hl_title'), 80) || undefined,
      subjectId: cleanParam(params.get('hl_subject'), 64) || undefined,
      syllabusLevelId: cleanParam(params.get('hl_syllabus'), 64) || undefined,
      noteSubjectId: cleanParam(params.get('hl_subject'), 64) || undefined,
      courseId: cleanParam(params.get('hl_course'), 80) || undefined,
      classId: cleanParam(params.get('hl_class'), 80) || undefined,
      liveClassId: cleanParam(params.get('hl_live'), 80) || undefined,
      examId: cleanParam(params.get('hl_exam'), 80) || undefined,
      visualCmsPageKey: cleanParam(params.get('hl_cms'), 80) || undefined,
      adminModule: cleanParam(params.get('hl_admin_mod'), 64) || undefined,
      adminSubTab: cleanParam(params.get('hl_admin_sub'), 64) || undefined,
      modalKey: cleanParam(params.get('hl_modal'), 64) || undefined,
      modalTitleBn: cleanParam(params.get('hl_modal_title'), 90) || undefined,
      formatId: cleanParam(params.get('hl_format'), 80) || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Lightweight stack tracking the currently open modal/dialog so the admin copy-location
 * button always captures the exact active modal and content item (even inside nested modals).
 */
interface RegisteredModalLocation extends ActiveModalLocation {
  id: string;
}

const activeModalLocationStack: RegisteredModalLocation[] = [];
const modalLocationListeners = new Set<() => void>();
let currentPageLocationSnapshot: AdminLocationState = { screen: 'home' };

function notifyModalLocationListeners() {
  modalLocationListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function setCurrentAdminPageLocation(state: AdminLocationState): void {
  currentPageLocationSnapshot = state;
  notifyModalLocationListeners();
}

export function getCurrentAdminPageLocation(): AdminLocationState {
  return currentPageLocationSnapshot;
}

export function registerActiveModalLocation(
  id: string,
  meta: ActiveModalLocation
): () => void {
  const existingIdx = activeModalLocationStack.findIndex((item) => item.id === id);
  if (existingIdx !== -1) {
    activeModalLocationStack[existingIdx] = { id, ...meta };
  } else {
    activeModalLocationStack.push({ id, ...meta });
  }
  notifyModalLocationListeners();

  return () => {
    const idx = activeModalLocationStack.findIndex((item) => item.id === id);
    if (idx !== -1) {
      activeModalLocationStack.splice(idx, 1);
      notifyModalLocationListeners();
    }
  };
}

export function getActiveModalLocation(): ActiveModalLocation | null {
  if (activeModalLocationStack.length === 0) return null;
  const top = activeModalLocationStack[activeModalLocationStack.length - 1];
  return {
    modalKey: top.modalKey,
    modalTitleBn: top.modalTitleBn,
    formatId: top.formatId,
    componentPath: top.componentPath,
    tab: top.tab,
  };
}

export function subscribeActiveModalLocation(listener: () => void): () => void {
  modalLocationListeners.add(listener);
  return () => {
    modalLocationListeners.delete(listener);
  };
}

/**
 * Reliable copy helper for browser, iframe, and Android WebView contexts.
 */
export async function copyTextReliably(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
