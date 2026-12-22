export type ScreenType =
  | 'splash'
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'home'
  | 'subjects'
  | 'chapters'
  | 'question_bank'
  | 'custom_exam_creator'
  | 'exam_hub'
  | 'exam'
  | 'quiz_result'
  | 'courses'
  | 'course_detail'
  | 'class_detail'
  | 'live_class'
  | 'live_class_room'
  | 'my_courses'
  | 'bookmarks'
  | 'teachers'
  | 'teacher_profile'
  | 'teacher_dashboard'
  | 'ai_assistant'
  | 'ai_math'
  | 'ai_question_generator'
  | 'ai_study_plan'
  | 'notes'
  | 'leaderboard'
  | 'progress'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin_panel'
  | 'admin_courses'
  | 'question_creator'
  | 'search'
  | 'premium'
  | 'syllabus'
  | 'bcs_preli'
  | 'teacher_recruitment'
  | 'bank_jobs'
  | 'ministries'
  | 'edu_officer'
  | 'judicial'
  | 'admission'
  | 'category_hub'
  | 'certificates'
  | 'certificate_verify'
  | 'visual_cms_editor'
  | 'study';

export type UserRole = 'student' | 'teacher' | 'admin';

export type BottomNavTab = 'home' | 'learn' | 'qbank' | 'classes' | 'exam' | 'ai' | 'profile';

export type AdminPreviewMode = 'admin' | 'teacher' | 'student';

export interface UserProfile {
  id: string;
  uid?: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  phoneNumber?: string;
  rollNumber?: string;
  photoURL?: string;
  provider?:
    | 'password'
    | 'phone'
    | 'otp'
    | 'google'
    | 'google.com'
    | 'facebook'
    | 'facebook.com'
    | 'github'
    | 'github.com'
    | 'custom';
  emailVerified?: boolean;
  otpVerified?: boolean;
  socialOtpVerified?: boolean;
  otpVerifiedAt?: string;
  avatarUrl?: string;
  classLevel: string; // e.g., 'Class 10 (SSC)', 'HSC 2026', 'Admission', 'BCS/Job'
  targetExam: string;
  institution?: string;
  dateOfBirth?: string;
  department?: string; // বিজ্ঞান, মানবিক, ব্যবসায় শিক্ষা, প্রযোজ্য নয়
  preferredSubjects?: string[];
  preferredLanguage?: 'বাংলা' | 'English' | string;
  learningGoal?: string;
  bio?: string;
  upazila?: string;
  district?: string;
  division?: string;
  capitalCity?: string;
  country?: string;
  address?: string;
  gender?: string;
  teacherStatus?: 'active' | 'suspended' | 'revoked' | 'none' | string;
  canDirectPublish?: boolean;
  teacherSubjects?: string;
  teacherInstitution?: string;
  teacherTitleBn?: string;
  experienceYears?: number;
  teacherApprovedAt?: string;
  teacherRevokedAt?: string;
  isPremium?: boolean;
  tier?: string;
  subscriptionStatus?: string;
  entitlementExpiry?: string;
  status?: 'active' | 'suspended';
  isSuspended?: boolean;
  points: number;
  rank: number;
  streakDays: number;
  studyStreak?: number;
  examsTaken: number;
  questionsSolved: number;
  avgAccuracy: number;
  joinedDate: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
  savedQuestionIds?: string[];
  enrolledCourseIds?: string[];
  longestStreak?: number;
  studyTimeMinutes?: number;
  showOnPublicLeaderboard?: boolean;
  currentEntitlement?: Entitlement | null;
}

// ============================================================================
// HASIBLEARN SYLLABUS DATA ARCHITECTURE (LEVEL -> PROGRAM -> GROUP -> SUBJECT -> CHAPTER -> TOPIC -> SUBTOPIC)
// ============================================================================

export type EducationLevelType = 'academic' | 'admission' | 'job' | string;

export interface EducationLevel {
  id: string;
  nameBn: string;
  nameEn: string;
  type: EducationLevelType;
  descriptionBn: string;
  icon: string;
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  // Computed / meta
  programsCount?: number;
  badgeBn?: string;
  color?: string;
}

export interface SyllabusProgram {
  id: string;
  educationLevelId: string;
  nameBn: string;
  nameEn: string;
  programType: 'class' | 'exam' | 'admission' | 'job' | string;
  groupType?: 'general' | 'science_humanities_business' | 'stages' | 'optional' | string;
  descriptionBn: string;
  icon?: string;
  order: number;
  isActive: boolean;
  tagBn?: string;
  createdAt?: string;
  updatedAt?: string;
  // Joined stats
  subjectsCount?: number;
  groupsCount?: number;
}

export interface SyllabusGroup {
  id: string;
  programId: string;
  nameBn: string;
  nameEn: string;
  descriptionBn?: string;
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Subject {
  id: string;
  programId?: string;
  groupId?: string;
  educationLevelId?: string;
  nameBn: string;
  nameEn: string;
  code?: string;
  icon?: string;
  iconUrl?: string;
  imageUrl?: string;
  color?: string;
  descriptionBn: string;
  order?: number;
  chapterCount?: number;
  chaptersCount?: number;
  completedChaptersCount?: number;
  progressPercentage?: number;
  badge?: string;
  topicsCount?: number;
  questionsCount?: number;
  totalStudents?: number;
  category: 'academic' | 'admission' | 'job' | 'skills' | 'other';
  popular?: boolean;
  isEnabled?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  programId?: string;
  groupId?: string;
  nameBn?: string;
  nameEn?: string;
  // Aliases for backwards compatibility
  titleBn?: string;
  titleEn?: string;
  descriptionBn?: string;
  chapterNumber?: number;
  order?: number;
  topicsCount?: number;
  mcqsCount?: number;
  notesCount?: number;
  isCompleted?: boolean;
  progressPercentage?: number;
  keyTopicsBn?: string[];
  topics?: Topic[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Topic {
  id: string;
  chapterId?: string;
  subjectId?: string;
  nameBn: string;
  nameEn?: string;
  titleBn?: string;
  titleEn?: string;
  descriptionBn?: string;
  order?: number;
  estimatedMinutes?: number;
  isEnabled?: boolean;
  isActive?: boolean;
  subtopicsCount?: number;
  questionsCount?: number;
  // Division/Branch support (e.g., 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি')
  division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
  branchBn?: string;
  branchEn?: string;
  // Future learning resource connectors
  hasBook?: boolean;
  hasNotes?: boolean;
  hasVideo?: boolean;
  hasAi?: boolean;
  hasPractice?: boolean;
  hasTest?: boolean;
  hasRevision?: boolean;
  isCompleted?: boolean;
  accuracy?: number;
  subtopics?: Subtopic[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Subtopic {
  id: string;
  topicId: string;
  subjectId?: string;
  chapterId?: string;
  nameBn: string;
  nameEn?: string;
  descriptionBn?: string;
  order: number;
  isEnabled?: boolean;
  isActive?: boolean;
  questionsCount?: number;
  notesCount?: number;
  classesCount?: number;
  examsCount?: number;
  partBn?: string;
  division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserTopicProgress {
  id: string;
  userId: string;
  subjectId: string;
  chapterId: string;
  topicId: string;
  subtopicId?: string;
  bookCompleted: boolean;
  videoCompleted: boolean;
  practiceCompleted: boolean;
  testCompleted: boolean;
  mastered: boolean;
  lastAccessedAt: string;
}

export type SyllabusCategoryType = 'academic' | 'admission' | 'job';

export interface SyllabusTopicItem {
  id: string;
  chapterId: string;
  subjectId: string;
  titleBn: string;
  titleEn?: string;
  isCompleted?: boolean;
  accuracy?: number;
  hasNotes?: boolean;
  hasVideo?: boolean;
  hasPractice?: boolean;
  hasTest?: boolean;
  hasAi?: boolean;
  hasBook?: boolean;
  estimatedMinutes?: number;
  subtopics?: string[];
}

export interface SyllabusChapterItem {
  id: string;
  subjectId: string;
  classId?: string;
  chapterNumber: number;
  titleBn: string;
  titleEn?: string;
  nameBn?: string;
  topicsCount: number;
  progressPercentage: number;
  completedChapters?: number;
  isCompleted?: boolean;
  keyTopicsBn: string[];
  topics: SyllabusTopicItem[];
}

export interface SyllabusSubjectItem {
  id: string;
  classId: string;
  nameBn: string;
  nameEn: string;
  icon: string;
  color: string;
  badge?: string;
  chaptersCount: number;
  completedChaptersCount?: number;
  progressPercentage: number;
  descriptionBn: string;
  groupBn?: string;
  groupId?: string;
  chapters: SyllabusChapterItem[];
}

export interface SyllabusClassItem {
  id: string;
  categoryId: SyllabusCategoryType;
  educationLevelId?: string;
  subCategoryBn?: string; // e.g. 'প্রাথমিক শিক্ষা' | 'মাধ্যমিক শিক্ষা' | 'বিজ্ঞান বিভাগ'
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  icon: string;
  tagBn?: string;
  subjectsCount: number;
  groups?: SyllabusGroup[];
  subjects: SyllabusSubjectItem[];
}

export interface SyllabusSearchResult {
  type: 'level' | 'program' | 'group' | 'subject' | 'chapter' | 'topic' | 'subtopic' | 'class' | 'category';
  id?: string;
  titleBn: string;
  subtitleBn: string;
  categoryTitleBn?: string;
  classTitleBn?: string;
  subjectTitleBn?: string;
  chapterTitleBn?: string;
  hierarchyPathBn?: string[];
  levelId?: string;
  programId?: string;
  groupId?: string;
  subjectId?: string;
  chapterId?: string;
  topicId?: string;
  item?: any;
}

export type QuestionStatus = 'draft' | 'pending_review' | 'published' | 'unpublished' | 'rejected';
export type QuestionDifficulty = 'সহজ' | 'মাঝারি' | 'কঠিন';
export type ReportIssueType =
  | 'confusion'
  | 'wrong_answer'
  | 'wrong_explanation'
  | 'typo'
  | 'duplicate'
  | 'incorrect_info'
  | 'other';

export interface QuestionExamAppearance {
  examName: string;
  year: string;
  boardOrSet?: string;
}

export interface MCQQuestion {
  id: string;
  questionId?: string; // alias for id
  questionType?: 'previous' | 'practice'; // 'previous' = official exam question, 'practice' = model practice question
  examType?: string; // e.g. 'BCS' | 'Bank' | 'Primary' | 'Admission' | 'Job'
  bcsYear?: string; // e.g. '৪০তম BCS', '৪৫তম BCS', '40th BCS', '45th BCS'
  subjectId: string;
  topicId: string;
  subtopicId?: string;
  chapterId?: string; // alias for topicId
  questionText?: string;
  questionImage?: string;
  options?: string[];
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correctAnswer?: number; // 0, 1, 2, 3
  explanation?: string;
  difficulty: QuestionDifficulty;
  questionNumber?: number;
  source?: string;
  examName?: string;
  examYear?: string;
  examAppearances?: QuestionExamAppearance[];
  tags?: string[];
  reference?: string;
  referenceBook?: string;
  videoSolution?: string;
  notePdfRef?: string;
  createdBy?: string;
  createdByRole?: UserRole;
  status?: QuestionStatus;
  createdAt?: string;
  updatedAt?: string;

  // Backward-compatibility and UI convenience aliases
  subjectName?: string;
  subjectNameBn?: string;
  topicNameBn?: string;
  chapterName?: string;
  chapterNameBn?: string;
  subtopicName?: string;
  subtopicNameBn?: string;
  questionBn?: string; // alias for questionText
  optionsBn?: string[]; // alias for options
  correctOptionIndex?: number; // alias for correctAnswer
  explanationBn?: string; // alias for explanation
  imageUrl?: string; // alias for questionImage
  examCategory?: string;
  year?: string;
  previousExamTag?: string;
  isBookmarked?: boolean;
  timesAttempted?: number;
  correctRate?: number;

  // Multi-destination routing fields (allows one question to appear across multiple app rules/sections simultaneously)
  subjectIds?: string[];
  topicIds?: string[];
  subtopicIds?: string[];
  questionTypes?: ('previous' | 'practice')[];
  examTypes?: string[];
  examCategories?: string[];
  examNames?: string[];
  bcsYears?: string[];
  examYears?: string[];
  targetFormatIds?: string[];
  targetExamIds?: string[];
}

export interface QuestionFilter {
  subjectId?: string;
  topicId?: string;
  subtopicId?: string;
  chapterId?: string;
  difficulty?: QuestionDifficulty | 'all';
  questionType?: 'previous' | 'practice' | 'all';
  examType?: string | 'all';
  bcsYear?: string | 'all';
  examName?: string | 'all';
  examCategory?: string | 'all';
  examYear?: string | 'all';
  year?: string | 'all';
  source?: string | 'all';
  status?: QuestionStatus | 'all';
  unattemptedOnly?: boolean;
  incorrectOnly?: boolean;
  bookmarkedOnly?: boolean;
  previousOnly?: boolean;
  search?: string;
  searchQuery?: string;
  limit?: number;
  offset?: number;
}

export interface QuestionReport {
  id: string;
  questionId: string;
  questionText: string;
  userId: string;
  userName: string;
  issueType: ReportIssueType;
  comment: string;
  reportedAt: string;
  status: 'pending' | 'resolved' | 'dismissed';
  adminNotes?: string;
  resolvedAt?: string;
}

export interface BookmarkDoc {
  id: string;
  userId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  subtopicId: string;
  createdAt: string;
}

export interface QuestionAttemptDoc {
  id: string;
  userId: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  subtopicId: string;
  selectedOption: number; // 0, 1, 2, 3
  correctAnswer: number;
  isCorrect: boolean;
  isSkipped: boolean;
  timeSpentSeconds: number;
  attemptedAt: string;
}

export interface PracticeSessionConfig {
  subjectId: string;
  topicId?: string;
  subtopicId?: string;
  examType?: string | 'all';
  bcsYear?: string | 'all';
  questionCount: number | 'all';
  difficulty: 'all' | QuestionDifficulty;
  randomize: boolean;
}

export interface PracticeResultSummary {
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  score: number;
  accuracyPercentage: number;
  totalTimeSpentSeconds: number;
  subjectNameBn: string;
  topicNameBn?: string;
  subtopicNameBn?: string;
  userAnswers: Record<string, number>;
  questions: MCQQuestion[];
}

export type ExamType =
  | 'subject_exam'
  | 'topic_exam'
  | 'subtopic_exam'
  | 'model_test'
  | 'full_mock_test'
  | 'previous_year_exam'
  | 'job_exam'
  | 'admission_exam'
  | 'school_college_exam'
  | 'custom_exam'
  // Backward compatibility
  | 'chapter_test'
  | 'subject_test'
  | 'topic_test'
  | 'subtopic_test'
  | 'job_prep'
  | 'admission_prep'
  | 'previous_year';

export type ExamStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export type QuestionPaletteState =
  | 'not_visited'
  | 'visited'
  | 'answered'
  | 'unanswered'
  | 'marked_for_review'
  | 'answered_and_marked';

export interface Exam {
  id: string;
  titleBn: string;
  descriptionBn?: string;
  subjectId?: string;
  subjectNameBn?: string;
  topicId?: string;
  topicNameBn?: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  chapterId?: string;
  chapterNameBn?: string;
  category: ExamType;
  questionIds?: string[];
  questionCount?: number;
  durationMinutes: number;
  durationSeconds?: number;
  totalQuestions: number;
  totalMarks: number;
  marksPerQuestion?: number;
  negativeMark?: number;
  negativeMarking: number; // e.g., 0.25, 0.5, 0
  passMarks: number;
  passingMarks?: number;
  startAt?: string; // ISO date string
  endAt?: string; // ISO date string
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  instructionsBn?: string[];
  status?: ExamStatus;
  leaderboardEnabled?: boolean;
  isTodayQuiz?: boolean;
  isPremium?: boolean;
  tagBn?: string;
  examDate?: string;
  setNameBn?: string;
  createdBy?: string;
  creatorRole?: UserRole;
  creatorName?: string;
  approvalStatus?: 'pending_approval' | 'approved' | 'rejected';
  directPublishAllowed?: boolean;
  adminReviewNote?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  questions: MCQQuestion[];
}

export interface ExamSubmission {
  id?: string;
  examId: string;
  examTitleBn: string;
  subjectNameBn?: string;
  category?: ExamType;
  userId?: string;
  userName?: string;
  rollNumber?: string;
  userAvatarUrl?: string;
  startedAt?: string;
  submittedAt: string;
  status?: 'in_progress' | 'submitted' | 'timed_out' | 'cancelled';
  answers: Record<string, number>; // questionId -> selectedOptionIndex (0-3 or -1)
  markedForReview?: string[]; // array of question IDs
  visitedQuestions?: string[];
  totalQuestions: number;
  totalMarks: number;
  marksPerQuestion?: number;
  negativeMark?: number;
  passingMarks?: number;
  passMarks?: number;
  correctAnswersCount: number;
  incorrectAnswersCount: number;
  skippedCount: number;
  score: number;
  negativeDeductions?: number;
  accuracyPercentage: number;
  isPassed?: boolean;
  timeSpentSeconds: number;
  timeTakenSeconds?: number;
  rank?: number;
  questions: MCQQuestion[];
  weakTopicsBn?: string[];
  topicBreakdown?: Record<string, { total: number; correct: number; percentage: number; topicNameBn: string }>;
  subtopicBreakdown?: Record<string, { total: number; correct: number; percentage: number; subtopicNameBn: string }>;
  difficultyBreakdown?: Record<string, { total: number; correct: number; percentage: number }>;
}

export interface ExamLeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  avatarUrl?: string;
  classLevel?: string;
  score: number;
  totalMarks: number;
  percentage: number;
  timeTakenSeconds: number;
  submittedAt: string;
  isCurrentUser?: boolean;
}

export interface TeacherProfile {
  id: string;
  name: string;
  avatarUrl: string;
  titleBn: string;
  institutionBn: string;
  bioBn: string;
  subjectsBn: string[];
  coursesCount: number;
  classesCount: number;
  studentCount: number;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  email?: string;
  phone?: string;
  specializationBn?: string;
  joinedDateBn?: string;
}

export type ClassMaterialType = 'pdf' | 'note' | 'image' | 'link' | 'practice_questions' | 'quiz';

export interface ClassMaterial {
  id: string;
  classId?: string;
  courseId?: string;
  titleBn: string;
  type: ClassMaterialType;
  url: string;
  fileSize?: string;
  pageCount?: number;
  descriptionBn?: string;
  isPremium?: boolean;
}

export interface ClassQuiz {
  id: string;
  classId: string;
  courseId?: string;
  titleBn: string;
  descriptionBn?: string;
  questions: MCQQuestion[];
  passMarks: number;
  totalMarks: number;
  durationMinutes: number;
}

export interface ClassQuizResult {
  id: string;
  quizId: string;
  classId: string;
  courseId: string;
  userId: string;
  userName?: string;
  score: number;
  totalMarks: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  isPassed: boolean;
  userAnswers: Record<string, number>;
  submittedAt: string;
}

export interface ClassItem {
  id: string;
  courseId: string;
  order?: number;
  subjectId: string;
  topicId?: string;
  subtopicId?: string;
  subjectNameBn?: string;
  topicNameBn?: string;
  subtopicNameBn?: string;
  chapterId?: string;
  titleBn: string;
  descriptionBn: string;
  type: 'live' | 'recorded';
  teacherId: string;
  teacherNameBn: string;
  teacherAvatarUrl?: string;
  durationMinutes: number;
  videoUrl?: string;
  videoProvider?: 'youtube' | 'vimeo' | 'storage' | 'hls' | 'mux' | 'custom';
  thumbnailUrl: string;
  liveScheduleTime?: string; // ISO date or formatted Bangla string
  scheduledAt?: string; // ISO timestamp
  isLiveNow?: boolean;
  pdfUrl?: string;
  notesSummaryBn?: string;
  hasQuiz?: boolean;
  quizExamId?: string;
  quiz?: ClassQuiz;
  materials?: ClassMaterial[];
  relatedQuestions?: MCQQuestion[];
  watchProgressSeconds?: number;
  watchPercentage?: number;
  isBookmarked?: boolean;
  isCompleted?: boolean;
  completedAt?: string;
  isPremium?: boolean;
}

export interface LiveClassItem {
  id: string;
  courseId?: string;
  courseTitleBn?: string;
  subjectId: string;
  subjectNameBn?: string;
  topicId?: string;
  topicNameBn?: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  titleBn: string;
  descriptionBn: string;
  teacherId: string;
  teacherNameBn: string;
  teacherAvatarUrl?: string;
  dateBn: string;
  startTimeBn: string;
  scheduledAt: string; // ISO timestamp for countdown
  durationMinutes: number;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  liveProvider?: 'agora' | '100ms' | 'webrtc' | 'jitsi' | 'youtube_live' | 'zoom';
  liveStreamUrl?: string;
  recordingUrl?: string;
  materials?: ClassMaterial[];
  attendeeCount?: number;
  isReminderSet?: boolean;
  pinnedNoteBn?: string;
  isPremium?: boolean;
}

export interface CourseCurriculumSection {
  id: string;
  courseId: string;
  subjectId: string;
  subjectNameBn: string;
  topicId: string;
  topicNameBn: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  order: number;
  classes: ClassItem[];
}

export interface Course {
  id: string;
  titleBn: string;
  titleEn?: string;
  category: 'HSC' | 'SSC' | 'Admission' | 'BCS' | 'Job' | 'Skill' | 'General';
  descriptionBn: string;
  thumbnailUrl: string;
  teacherId: string;
  teacherNameBn: string;
  teacherAvatarUrl: string;
  teacherBioBn?: string;
  subjectId?: string;
  subjectNameBn?: string;
  topicId?: string;
  topicNameBn?: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  subjectsCount: number;
  totalClasses: number;
  totalDurationHours?: number;
  completedClasses?: number;
  enrolledStudents: number;
  rating: number;
  reviewCount?: number;
  isPremium: boolean;
  priceBn?: string;
  priceAmount?: number;
  discountPriceBn?: string;
  scheduleBn: string;
  whatYouWillLearn?: string[];
  requirements?: string[];
  curriculumSections?: CourseCurriculumSection[];
  announcements?: { id?: string; date: string; messageBn: string; titleBn?: string }[];
  classes: ClassItem[];
  createdAt?: string;
  updatedAt?: string;
  status?: 'draft' | 'published' | 'archived';
  isBookmarked?: boolean;
  userProgressPercentage?: number;
}

export interface CourseEnrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  progressPercentage: number;
  completedClassIds: string[];
  lastAccessedClassId?: string;
  lastAccessedAt: string;
  isCompleted: boolean;
}

export interface ClassProgress {
  userId: string;
  classId: string;
  courseId: string;
  watchedSeconds: number;
  totalDurationSeconds: number;
  watchPercentage: number;
  isCompleted: boolean;
  lastWatchedAt: string;
  quizScore?: number;
  quizCompleted?: boolean;
}

export interface CourseProgressSummary {
  courseId: string;
  courseTitleBn: string;
  thumbnailUrl: string;
  totalClasses: number;
  completedClasses: number;
  progressPercentage: number;
  lastClassId?: string;
  lastClassTitleBn?: string;
  lastClassTopicBn?: string;
  lastClassWatchedSeconds?: number;
  lastClassDurationMinutes?: number;
  lastAccessedAt: string;
}

export interface TeacherAnnouncement {
  id: string;
  courseId: string;
  courseTitleBn?: string;
  teacherId: string;
  teacherNameBn: string;
  titleBn: string;
  messageBn: string;
  dateBn: string;
  createdAt: string;
}

export interface BookmarkItem {
  id: string;
  userId: string;
  itemType: 'course' | 'class' | 'teacher' | 'note';
  itemId: string;
  titleBn: string;
  subtitleBn?: string;
  thumbnailUrl?: string;
  createdAt: string;
  metaData?: Record<string, any>;
}

export interface NoteItem {
  id: string;
  titleBn: string;
  subjectId: string;
  subjectNameBn: string;
  topicId?: string;
  topicNameBn?: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  chapterId?: string;
  chapterNameBn?: string;
  authorBn: string;
  fileSize: string;
  pagesCount: number;
  downloadsCount: number;
  readTimeMinutes: number;
  isBookmarked?: boolean;
  isPremium?: boolean;
  summaryBn: string;
  contentMarkdownBn: string;
  pdfDownloadUrl?: string;
}

export interface SubtopicPerformanceDetail {
  subtopicId: string;
  subtopicNameBn: string;
  questionsAttempted: number;
  correct: number;
  wrong: number;
  accuracy: number;
  averageScore: number;
  isWeak: boolean;
  recommendedPracticeCount: number;
}

export interface TopicPerformanceDetail {
  topicId: string;
  topicNameBn: string;
  questionsAttempted: number;
  correct: number;
  wrong: number;
  accuracy: number;
  averageScore: number;
  subtopics: SubtopicPerformanceDetail[];
}

export interface SubjectPerformanceDetail {
  subjectId: string;
  subjectNameBn: string;
  questionsAttempted: number;
  correct: number;
  wrong: number;
  accuracy: number;
  averageScore: number;
  statusBn: string;
  color: string;
  topics: TopicPerformanceDetail[];
}

export interface StudentProgress {
  userId: string;
  totalExams: number;
  completedExams: number;
  averageScore: number;
  totalQuestionsSolved: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracy: number;
  totalStudyTimeMinutes: number;
  coursesEnrolled: number;
  classesCompleted: number;
  courseCompletionPercentage: number;
  aiUsageCount: number;
  currentStreak: number;
  longestStreak: number;
  totalPoints: number;
  achievementCount: number;
  subjectPerformance: SubjectPerformanceDetail[];
  weeklyScoreHistory: { weekBn: string; date: string; score: number; accuracy: number }[];
  monthlyScoreHistory: { monthBn: string; score: number; questions: number; accuracy: number }[];
  questionsHistory: { dayBn: string; correct: number; wrong: number; date?: string }[];
  studyTimeHistory: { dayBn: string; minutes: number }[];
}

export interface DailyGoal {
  id: string;
  userId: string;
  date: string;
  targetQuestions: number;
  completedQuestions: number;
  targetStudyMinutes: number;
  completedStudyMinutes: number;
  targetQuizzes: number;
  completedQuizzes: number;
  isCompleted: boolean;
  completionPercentage: number;
  bonusPointsClaimed: boolean;
  bonusPoints: number;
}

export interface StudyStreakDay {
  dayBn: string;
  date: string;
  active: boolean;
  xpEarned: number;
  isToday?: boolean;
}

export interface StudyStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  streakStartDate: string;
  weeklyActiveDays: StudyStreakDay[];
}

export interface PointTransaction {
  id: string;
  userId: string;
  amount: number;
  reason:
    | 'quiz_complete'
    | 'exam_complete'
    | 'question_solve'
    | 'class_complete'
    | 'daily_goal_bonus'
    | 'streak_milestone'
    | 'achievement_unlocked'
    | 'course_complete'
    | 'ai_activity';
  descriptionBn: string;
  timestamp: string;
}

export interface AchievementBadge {
  id: string;
  titleBn: string;
  descriptionBn: string;
  icon: string;
  category: 'streak' | 'exam' | 'questions' | 'course' | 'subject' | 'points' | 'special';
  pointsReward: number;
  requiredThreshold: number;
  currentProgress: number;
  metricType:
    | 'exams_count'
    | 'questions_solved'
    | 'streak_days'
    | 'courses_completed'
    | 'points_earned'
    | 'accuracy_math'
    | 'quizzes_count'
    | 'ai_prompts';
  isUnlocked: boolean;
  unlockedAt?: string;
  badgeLevel?: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
  pointsAwarded: number;
}

export interface LeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  avatarUrl: string;
  classLevel: string;
  districtBn: string;
  institutionBn?: string;
  points: number;
  accuracy: number;
  badgeBn: string;
  isCurrentUser?: boolean;
  isAnonymous?: boolean;
  score?: number;
}

export type NotificationCategory =
  | 'exam'
  | 'class'
  | 'course'
  | 'result'
  | 'achievement'
  | 'system'
  | 'teacher_announcement'
  | 'study_reminder'
  | 'streak'
  | 'quiz'
  | 'note';

export interface NotificationItem {
  id: string;
  userId?: string;
  titleBn: string;
  messageBn: string;
  type: 'quiz' | 'streak' | 'note' | 'class' | 'system' | 'award' | 'course' | 'result' | 'exam' | 'teacher_announcement' | 'study_reminder';
  category?: NotificationCategory;
  timeAgoBn: string;
  createdAt?: string;
  read: boolean;
  targetScreen?: ScreenType;
  actionScreen?: ScreenType;
  actionParams?: Record<string, any>;
  actionLabelBn?: string;
}

export interface NotificationPreferences {
  userId: string;
  masterEnabled: boolean;
  examAlerts: boolean;
  classAlerts: boolean;
  courseUpdates: boolean;
  achievementAlerts: boolean;
  teacherAnnouncements: boolean;
  studyReminders: boolean;
  reminderTime: string; // e.g. "20:00"
  reminderDays: ('sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri')[];
  reminderType: 'daily_goal' | 'weak_topic' | 'upcoming_exam' | 'streak_saver';
  fcmToken?: string;
  fcmEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // "23:00"
  quietHoursEnd: string; // "07:00"
}

export interface LearningActivity {
  id: string;
  userId: string;
  type:
    | 'exam_completed'
    | 'quiz_completed'
    | 'class_completed'
    | 'course_completed'
    | 'achievement_unlocked'
    | 'questions_solved'
    | 'streak_updated'
    | 'ai_consultation';
  titleBn: string;
  descriptionBn: string;
  pointsEarned: number;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface MathStep {
  stepNumber: number;
  titleBn: string;
  explanationBn: string;
  formulaLatex?: string;
  calculationBn?: string;
}

export interface MathSolution {
  problemQuery: string;
  topicBn: string;
  steps: MathStep[];
  finalAnswerBn: string;
  shortcutTipBn?: string;
  relatedFormulasBn?: string[];
  alternativeMethodBn?: string;
}

export interface AIChatMessage {
  id: string;
  conversationId?: string;
  sender: 'user' | 'assistant';
  textBn: string;
  timestamp: string;
  isMathSolution?: boolean;
  mathSolution?: MathSolution;
  suggestedNextQuestions?: string[];
  feedback?: 'helpful' | 'unhelpful';
}

export interface AIConversation {
  id: string;
  userId: string;
  titleBn: string;
  subjectId?: string;
  subjectNameBn?: string;
  topicId?: string;
  topicNameBn?: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  createdAt: string;
  updatedAt: string;
  messagesCount?: number;
  messageCount?: number;
  lastMessageSnippet?: string;
}

export interface AIGeneratedNote {
  id: string;
  subjectId?: string;
  subjectNameBn: string;
  topicId?: string;
  topicNameBn: string;
  subtopicId?: string;
  subtopicNameBn?: string;
  noteType: 'short' | 'detailed' | 'revision' | 'formula' | 'points' | 'qa';
  titleBn: string;
  contentMarkdown: string;
  keyTakeawaysBn: string[];
  formulasList?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  status?: 'draft' | 'published';
}

export interface AIStudyPlanTask {
  id: string;
  textBn: string;
  durationMinutes: number;
  isCompleted: boolean;
  type?: 'theory' | 'mcq_practice' | 'revision' | 'mock_test';
}

export interface AIStudyPlanDay {
  dayNumber: number;
  dateStr?: string;
  subjectNameBn: string;
  topicNameBn: string;
  subtopicNameBn?: string;
  targetMinutes: number;
  targetMcqCount: number;
  tasks: AIStudyPlanTask[];
  notesBn?: string;
  isDayCompleted?: boolean;
}

export interface AIStudyPlan {
  id: string;
  userId: string;
  targetExam: string;
  examDate: string;
  targetScoreOrGpa: string;
  dailyAvailableHours: number;
  targetSubjects: string[];
  currentLevel: 'beginner' | 'intermediate' | 'advanced';
  overallStrategyBn: string;
  days: AIStudyPlanDay[];
  totalDays: number;
  progressPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export interface AIExamAnalysis {
  examId?: string;
  examTitleBn: string;
  score: number;
  totalMarks: number;
  accuracyPercentage: number;
  overallRemarkBn: string;
  strengthsBn: string[];
  weakAreasBn: string[];
  suggestedActionPlanBn: string;
  recommendedPracticeSubtopicIds?: string[];
  recommendedClassIds?: string[];
}

export interface AIRecommendationItem {
  id: string;
  type: 'course' | 'class' | 'question_set' | 'note' | 'model_test';
  titleBn: string;
  subtitleBn: string;
  subjectNameBn: string;
  topicNameBn?: string;
  reasonBn: string;
  actionScreen: ScreenType;
  actionParams?: Record<string, any>;
  priority: 'high' | 'medium' | 'normal';
}

export interface AIUsageState {
  userId: string;
  date: string;
  dailyRequestsUsed?: number;
  dailyRequestsLimit?: number;
  requestsCount?: number;
  maxDailyRequests?: number;
  assistantCount?: number;
  mathCount?: number;
  generatorCount?: number;
  notesCount?: number;
  studyPlanCount?: number;
  isPremiumUser: boolean;
}

// --- Subscription & Entitlement Models ---
export interface SubscriptionPlan {
  id: string;
  nameBn: string;
  nameEn: string;
  taglineBn?: string;
  descriptionBn: string;
  price: number; // in BDT
  originalPrice?: number;
  durationDays: number; // e.g. 30, 90, 180, 365
  intervalType: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'custom';
  featuresBn: string[];
  isActive: boolean;
  sortOrder: number;
  badgeBn?: string;
  isPopular?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EntitlementStatus = 'Active' | 'Expired' | 'Cancelled' | 'Suspended';
export type EntitlementSource = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'sslcommerz' | 'manual_admin' | 'promo' | 'system';

export interface Entitlement {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  planId: string;
  planNameBn: string;
  source: EntitlementSource;
  status: EntitlementStatus;
  startAt: string; // ISO String
  endAt: string; // ISO String
  createdAt: string;
  updatedAt: string;
  paymentId?: string;
  adminNote?: string;
  assignedByAdminId?: string;
}

// --- Payment & Purchase History ---
export type PaymentGatewayStatus = 'pending' | 'successful' | 'failed' | 'cancelled' | 'refunded';
export type PaymentProvider = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'sslcommerz' | 'manual_admin';

export interface PaymentTransaction {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  planId?: string;
  planNameBn: string;
  courseId?: string;
  courseTitleBn?: string;
  itemType: 'subscription' | 'single_course' | 'single_exam';
  amount: number;
  currency: 'BDT';
  paymentProvider: PaymentProvider;
  gatewayStatus: PaymentGatewayStatus;
  transactionId?: string;
  gatewayPaymentUrl?: string;
  paymentDate: string;
  isGatewayConfigured: boolean;
  gatewayRawResponse?: Record<string, any>;
  refundReason?: string;
  refundedAt?: string;
  invoiceNumber?: string;
}

export interface PaymentEvent {
  id: string;
  paymentId: string;
  eventType: 'initiated' | 'callback_received' | 'verified' | 'failed' | 'cancelled' | 'refunded';
  payload: Record<string, any>;
  timestamp: string;
}

// ============================================================================
// 📜 CERTIFICATE & VERIFICATION ARCHITECTURE
// ============================================================================

export type CertificateType = 'course_completion' | 'exam_achievement' | 'merit_award';
export type CertificateStatus = 'valid' | 'revoked' | 'expired';

export interface Certificate {
  id: string;
  certificateNumber: string; // e.g. 'HL-CERT-2026-0001'
  verificationCode: string; // Unique cryptographic token for public QR / lookup
  userId: string;
  studentName: string;
  studentRollNumber: string; // Authoritative permanent roll number
  type: CertificateType;
  titleBn: string;
  titleEn: string;
  courseId?: string;
  courseTitleBn?: string;
  examId?: string;
  examTitleBn?: string;
  grade?: string;
  scorePercentage?: number;
  issueDate: string; // ISO string
  expiryDate?: string;
  status: CertificateStatus;
  revokedReason?: string;
  revokedAt?: string;
  issuedByAdminId?: string;
  issuerNameBn: string;
  metadata?: Record<string, any>;
}

export interface CertificateVerificationResult {
  isValid: boolean;
  certificate?: Certificate;
  error?: string;
  verificationTimestamp: string;
}

// ============================================================================
// 🛒 COMMERCE, ORDERS & COUPON ARCHITECTURE
// ============================================================================

export interface CourseOrder {
  id: string;
  orderNumber: string; // e.g. 'HL-ORD-2026-0001'
  userId: string;
  studentRollNumber: string; // Authoritative permanent roll number
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  courseId: string;
  courseTitleBn: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  currency: 'BDT';
  couponCode?: string;
  paymentProvider: PaymentProvider;
  paymentStatus: PaymentGatewayStatus;
  transactionId?: string; // Gateway transaction ID or User submitted MFS Txn ID
  manualSenderNumber?: string;
  manualAdminNote?: string;
  adminApprovedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number; // percentage (e.g. 20) or fixed BDT (e.g. 100)
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  courseId?: string; // Optional course restriction
  expiryDate: string;
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
}

// --- Admin Audit Log ---
export type AdminActionType =
  | 'user_created'
  | 'user_deleted'
  | 'user_status_changed'
  | 'user_role_changed'
  | 'entitlement_granted'
  | 'entitlement_revoked'
  | 'question_published'
  | 'question_status_changed'
  | 'question_created'
  | 'question_deleted'
  | 'exam_created'
  | 'exam_published'
  | 'exam_archived'
  | 'exam_deleted'
  | 'course_created'
  | 'course_published'
  | 'course_archived'
  | 'course_deleted'
  | 'note_uploaded'
  | 'note_published'
  | 'note_archived'
  | 'premium_status_changed'
  | 'teacher_added'
  | 'teacher_approved'
  | 'teacher_rejected'
  | 'teacher_suspended'
  | 'teacher_revoked'
  | 'exam_approved'
  | 'exam_rejected'
  | 'direct_publish_toggled'
  | 'report_resolved'
  | 'report_rejected'
  | 'settings_updated'
  | 'subscription_plan_created'
  | 'subscription_plan_updated'
  | 'broadcast_sent'
  | 'result_corrected'
  | 'ad_created'
  | 'ad_updated'
  | 'ad_deleted'
  | 'ticket_replied'
  | 'ticket_status_changed'
  | 'backup_created'
  | 'backup_restored'
  | 'session_revoked'
  | 'bulk_users_imported';

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: AdminActionType | string;
  targetType: 'user' | 'teacher' | 'course' | 'class' | 'exam' | 'question' | 'note' | 'report' | 'settings' | 'subscription_plan' | 'entitlement' | 'result' | 'advertisement' | 'ticket' | 'backup' | 'security';
  targetId: string;
  targetTitle?: string;
  detailsBn: string;
  timestamp: string;
}

export interface SystemMonitorEvent {
  id: string;
  timestamp: string;
  category: 'api' | 'auth' | 'exam' | 'teacher_app' | 'database' | 'client' | 'system';
  severity: 'info' | 'warning' | 'error' | 'critical';
  moduleName: string;
  messageBn: string;
  detail?: string;
  endpoint?: string;
  statusCode?: number;
  userId?: string;
}

// --- Content Report Center ---
export type ContentReportIssueType =
  | 'wrong_question'
  | 'wrong_answer'
  | 'wrong_explanation'
  | 'broken_video'
  | 'broken_pdf'
  | 'inappropriate_content'
  | 'technical_issue'
  | 'other';

export interface ContentReportItem {
  id: string;
  contentType: 'question' | 'video' | 'pdf' | 'exam' | 'class' | 'note' | 'other';
  contentId: string;
  contentTitleBn: string;
  subjectNameBn?: string;
  reportedByUserId: string;
  reportedByUserName: string;
  issueType: ContentReportIssueType;
  descriptionBn: string;
  status: 'pending' | 'under_review' | 'resolved' | 'rejected';
  assignedToAdminId?: string;
  internalNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

// --- App Settings ---
export interface AppSettings {
  appName: string;
  taglineBn?: string;
  logoUrl: string;
  supportEmail: string;
  supportPhone: string;
  freeDailyAiLimit: number;
  premiumDailyAiLimit: number;
  allowFreeExamRetakes: boolean;
  requireEmailVerification: boolean;
  paymentGatewaySandbox: boolean;
  bkashEnabled: boolean;
  nagadEnabled: boolean;
  sslcommerzEnabled: boolean;
  leaderboardEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessageBn?: string;
  announcementBannerBn: string;
  announcementBannerActive: boolean;
  themeDefault?: 'light' | 'dark' | 'system';
  splashEnabled?: boolean;
  splashDurationSeconds?: number;
  otpRegistrationEnabled?: boolean;
  rollLoginEnabled?: boolean;
  privacyPolicyBn?: string;
  termsConditionsBn?: string;
  appVersion?: string;
  examDefaults: {
    marksPerQuestion: number;
    negativeMark: number;
    passPercentage: number;
  };
}

// --- Team Member & Granular Permission Types ---
export type TeamPermissionKey =
  // Question Permissions
  | 'question_view'
  | 'question_add'
  | 'question_edit'
  | 'question_delete'
  | 'answer_edit'
  | 'explanation_add'
  | 'explanation_edit'
  | 'question_publish'
  | 'question_unpublish'
  | 'question_review'
  // Video Permissions
  | 'video_view'
  | 'video_add'
  | 'video_edit'
  | 'video_delete'
  | 'video_publish'
  | 'video_unpublish'
  // Note Permissions
  | 'note_add'
  | 'note_edit'
  | 'note_delete'
  | 'note_publish'
  // Subject Permissions
  | 'subject_add'
  | 'subject_edit'
  | 'subject_delete'
  // Topic Permissions
  | 'topic_add'
  | 'topic_edit'
  | 'topic_delete'
  // Subtopic Permissions
  | 'subtopic_add'
  | 'subtopic_edit'
  | 'subtopic_delete'
  // Syllabus Permissions
  | 'syllabus_add'
  | 'syllabus_edit'
  | 'syllabus_delete'
  // Exam Permissions
  | 'exam_create'
  | 'exam_edit'
  | 'exam_delete'
  | 'exam_publish'
  | 'exam_unpublish'
  | 'exam_results_view'
  // Report Permissions
  | 'report_view'
  | 'report_review'
  | 'report_resolve';

export interface TeamPermissionGroup {
  id: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  iconName: string;
  permissions: {
    key: TeamPermissionKey;
    labelBn: string;
    labelEn: string;
    descriptionBn: string;
  }[];
}

export interface TeamMember {
  id: string;
  userId: string;
  email: string;
  name: string;
  avatarUrl?: string;
  photoURL?: string;
  phoneNumber?: string;
  phone?: string;
  status: 'active' | 'disabled';
  permissions: TeamPermissionKey[];
  addedAt: string;
  addedBy: string;
  lastActivityAt?: string;
  lastAction?: string;
  isVerified?: boolean;
}

// --- Trash & Soft Delete System ---
export interface TrashItem {
  id: string;
  contentType: 'question' | 'video' | 'note' | 'exam' | 'subject' | 'topic' | 'subtopic';
  contentId: string;
  titleBn: string;
  deletedByUserId: string;
  deletedByUserName: string;
  deletedByUserEmail: string;
  deletedAt: string;
  originalData: any;
  reason?: string;
}

// --- Security Alerts Model ---
export type SecurityAlertSeverity = 'critical' | 'warning' | 'info';
export type SecurityAlertType =
  | 'multiple_failed_logins'
  | 'unauthorized_admin_route_attempt'
  | 'unauthorized_api_request'
  | 'permission_escalation_attempt'
  | 'role_modification_attempt'
  | 'suspicious_firestore_access';

export interface SecurityAlert {
  id: string;
  type: SecurityAlertType;
  severity: SecurityAlertSeverity;
  titleBn: string;
  descriptionBn: string;
  ipAddress?: string;
  userEmail?: string;
  userId?: string;
  timestamp: string;
  status: 'active' | 'investigated' | 'resolved';
  resolvedAt?: string;
  resolvedBy?: string;
}

// --- Content Quality Checker Model ---
export interface QualityValidationIssue {
  type: 'error' | 'warning' | 'info';
  code: string;
  messageBn: string;
  field?: string;
}

export interface QuestionQualityReport {
  score: number; // 0 to 100
  status: 'passed' | 'warning' | 'failed';
  issues: QualityValidationIssue[];
  hasLatex: boolean;
  latexValid: boolean;
  duplicateFound: boolean;
  duplicateQuestionId?: string;
  duplicateSimilarity?: number;
}

// --- Database Backup Snapshot ---
export interface DatabaseBackupSnapshot {
  version: string;
  createdAt: string;
  createdBy: string;
  itemCounts: {
    questions: number;
    subjects: number;
    topics: number;
    subtopics: number;
    exams: number;
    courses: number;
    users: number;
    teamMembers: number;
  };
  data: {
    questions: any[];
    subjects: any[];
    topics: any[];
    subtopics: any[];
    exams: any[];
    courses: any[];
    teamMembers: any[];
    appSettings: any;
  };
}

// --- Study Tracker Models ---
export type StudyContentType =
  | 'book'
  | 'pdf'
  | 'note'
  | 'video'
  | 'course'
  | 'chapter'
  | 'topic'
  | 'question_set';

export type StudyItemStatus =
  | 'just_started'
  | 'in_progress'
  | 'incomplete'
  | 'completed'
  | 're_reading'
  | 'reset';

export interface StudyProgressRecord {
  itemId: string;
  completedUnits: number;
  totalUnits: number;
  percentage: number;
  status: StudyItemStatus;
  isBookmarked: boolean;
  isFavorite: boolean;
  personalNote: string;
  timeSpentSeconds: number;
  startedAt: string;
  lastActivityAt: string;
  lastUnitLabel?: string;
  resetCount: number;
  completedCount: number;
}

export interface StudyItem {
  id: string;
  sourceType: 'note' | 'course' | 'class' | 'universal_format' | 'subject';
  sourceId: string;
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  contentType: StudyContentType;
  contentTypeLabelBn: string;
  classNameBn?: string;
  courseNameBn?: string;
  subjectNameBn?: string;
  chapterNameBn?: string;
  unitLabelBn: string;
  totalUnits: number;
  completedUnits: number;
  percentage: number;
  remainingUnits: number;
  status: StudyItemStatus;
  statusLabelBn: string;
  isBookmarked: boolean;
  isFavorite: boolean;
  personalNote: string;
  timeSpentSeconds: number;
  startedAt?: string;
  lastActivityAt?: string;
  lastUnitLabel?: string;
  resetCount: number;
  completedCount: number;
  pdfUrl?: string;
  videoUrl?: string;
  contentMarkdownBn?: string;
  formatId?: string;
  courseId?: string;
  subjectId?: string;
  thumbnailUrl?: string;
  accessLevel?: 'free' | 'premium' | 'locked';
  tags?: string[];
}

export interface StudySessionLog {
  id: string;
  itemId: string;
  titleBn: string;
  durationSeconds: number;
  unitsDelta: number;
  recordedAt: string;
}

// --- Unified Question Bank Search Models ---
export type UnifiedQuestionKind =
  | 'MCQ'
  | 'Written'
  | 'Short Question'
  | 'Creative Question'
  | 'True / False'
  | 'Fill in the Blank';

export interface SavedSearchItem {
  id: string;
  name: string;
  query: string;
  filters: Record<string, any>;
  createdAt: string;
}

export interface UnifiedQuestionRecord {
  id: string;
  sourceKind: 'qbank' | 'universal_format' | 'exam' | 'note';
  sourceId: string;
  formatId?: string;
  formatTitleBn?: string;
  questionNumber?: number;
  questionBn: string;
  questionEn?: string;
  optionsBn: string[];
  correctIndex: number;
  correctAnswerTextBn: string;
  explanationBn?: string;
  shortcutFormulaBn?: string;
  stepByStepSolutionBn?: string;
  imageUrl?: string;
  imageCaptionBn?: string;
  referenceBn?: string;
  bookNameBn?: string;
  authorBn?: string;
  publisherBn?: string;
  pageNumber?: string;
  classNameBn?: string;
  courseNameBn?: string;
  subjectId?: string;
  subjectIds?: string[];
  subjectNameBn?: string;
  subjectNamesBn?: string[];
  chapterNameBn?: string;
  topicNameBn?: string;
  topicNamesBn?: string[];
  subtopicNameBn?: string;
  subtopicNamesBn?: string[];
  examNameBn?: string;
  examNamesBn?: string[];
  examTypeBn?: string;
  examTypesBn?: string[];
  boardNameBn?: string;
  yearBn?: string;
  yearsBn?: string[];
  questionTypes?: ('previous' | 'practice')[];
  questionTypeLabel: UnifiedQuestionKind;
  difficultyLabel: 'Easy' | 'Medium' | 'Hard';
  difficultyBn: 'সহজ' | 'মাঝারি' | 'কঠিন';
  tags: string[];
  pdfTitleBn?: string;
  pdfUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  accessLevel?: 'free' | 'premium' | 'locked';
  searchBlob: string;
  rawMcq?: MCQQuestion;
}
// --- Enterprise Admin Dashboard Models ---
export type AdminEnterpriseModuleId =
  | 'dashboard'
  | 'students'
  | 'study_management'
  | 'question_bank'
  | 'exam_management'
  | 'results_rankings'
  | 'notifications'
  | 'advertisements'
  | 'feedback_support'
  | 'admin_security'
  | 'reports_analytics'
  | 'app_settings';

export type AdminRolePreset = 'super_admin' | 'admin' | 'moderator' | 'content_manager';

export interface AdvertisementCampaign {
  id: string;
  titleBn: string;
  subtitleBn?: string;
  imageUrl: string;
  targetUrl: string;
  placement: 'home_banner' | 'study_banner' | 'exam_banner' | 'popup_card' | 'sidebar_card';
  status: 'active' | 'paused' | 'scheduled' | 'ended';
  startAt?: string;
  endAt?: string;
  impressionsCount: number;
  clicksCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketReply {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'admin' | 'student' | 'teacher';
  messageBn: string;
  createdAt: string;
}

export type SupportTicketCategory =
  | 'complaint'
  | 'feedback'
  | 'question_report'
  | 'bug_report'
  | 'support_message'
  | 'account_issue';

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userRollNumber?: string;
  category: SupportTicketCategory;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  subjectBn: string;
  messageBn: string;
  relatedContentId?: string;
  relatedContentTitle?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | 'reopened';
  assignedToUid?: string;
  assignedToName?: string;
  replies: SupportTicketReply[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface BackupSnapshotMeta {
  id: string;
  createdAt: string;
  createdBy: string;
  sizeBytes: number;
  type: 'manual' | 'auto';
  checksum: string;
  collectionsSummary: Record<string, number>;
}
