import { Subject, Topic, Subtopic, MCQQuestion, NoteItem, ClassItem, Exam } from '../types';
import {
  generateMathTopicsAndSubtopics,
  mathChaptersRaw,
  MATH_DIVISIONS,
  MathDivisionType,
} from '../data/mathCurriculumData';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';

const STORAGE_KEYS = {
  SUBJECTS: 'hasiblearn_subjects_v3',
  TOPICS: 'hasiblearn_topics_v3',
  SUBTOPICS: 'hasiblearn_subtopics_v3',
  MATH_VERSION: 'hasiblearn_math_curr_v2',
};

// Initial Subjects Data
export const initialSubjects: Subject[] = [
  {
    id: 'math',
    nameBn: 'উচ্চতর ও সাধারণ গণিত',
    nameEn: 'Mathematics',
    icon: 'Calculator',
    color: 'bg-blue-600',
    descriptionBn: 'পাটি গণিত, বীজগণিত, জ্যামিতি ও পূর্ণাঙ্গ প্র্যাকটিস সলিউশন',
    order: 1,
    isEnabled: true,
    topicsCount: 48,
    questionsCount: 4485,
    totalStudents: 14200,
    category: 'academic',
    popular: true,
    chaptersCount: 48,
  },
  {
    id: 'bangla',
    nameBn: 'বাংলা ১ম ও ২য় পত্র',
    nameEn: 'Bangla Language & Literature',
    icon: 'BookOpen',
    color: 'bg-emerald-600',
    descriptionBn: 'ধ্বনি ও বর্ণ, সন্ধি, সমাস, কারক ও বিখ্যাত সাহিত্যিকদের রচনাবলী',
    order: 2,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 320,
    totalStudents: 11800,
    category: 'academic',
    chaptersCount: 2,
  },
  {
    id: 'english',
    nameBn: 'ইংরেজি ব্যাকরণ ও সাহিত্য',
    nameEn: 'English Language',
    icon: 'GraduationCap',
    color: 'bg-indigo-600',
    descriptionBn: 'Parts of Speech, Tense, Voice, Preposition, Vocabulary & Idioms',
    order: 3,
    isEnabled: true,
    topicsCount: 3,
    questionsCount: 410,
    totalStudents: 15600,
    category: 'academic',
    popular: true,
    chaptersCount: 3,
  },
  {
    id: 'ict',
    nameBn: 'তথ্য ও যোগাযোগ প্রযুক্তি (ICT)',
    nameEn: 'Information & Communication Tech',
    icon: 'Cpu',
    color: 'bg-cyan-600',
    descriptionBn: 'সংখ্যা পদ্ধতি, ডিজিটাল লজিক, ওয়েব ডিজাইন ও সি প্রোগ্রামিং',
    order: 4,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 260,
    totalStudents: 9400,
    category: 'academic',
    chaptersCount: 2,
  },
  {
    id: 'science',
    nameBn: 'সাধারণ বিজ্ঞান ও পদার্থ-রসায়ন',
    nameEn: 'General Science & Physics',
    icon: 'Atom',
    color: 'bg-teal-600',
    descriptionBn: 'গতি, বল, পরমাণুর গঠন, রাসায়নিক বন্ধন ও জীবতত্ত্ব',
    order: 5,
    isEnabled: true,
    topicsCount: 3,
    questionsCount: 380,
    totalStudents: 10200,
    category: 'academic',
    chaptersCount: 3,
  },
  {
    id: 'gk',
    nameBn: 'সাধারণ জ্ঞান (বাংলাদেশ ও বিশ্ব)',
    nameEn: 'General Knowledge',
    icon: 'Globe',
    color: 'bg-amber-600',
    descriptionBn: 'মুক্তিযুদ্ধ, সংবিধান, ভূরাজনীতি ও সাম্প্রতিক আন্তর্জাতিক বিষয়াবলী',
    order: 6,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 520,
    totalStudents: 19800,
    category: 'job',
    popular: true,
    chaptersCount: 2,
  },
  {
    id: 'job_prep',
    nameBn: 'চাকরি ও বিসিএস স্পেশাল',
    nameEn: 'Job & BCS Preparation',
    icon: 'Briefcase',
    color: 'bg-rose-600',
    descriptionBn: 'বিসিএস প্রিলিমিনারি, প্রাইমারি শিক্ষক নিয়োগ ও ব্যাংক প্রস্তুতি',
    order: 7,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 680,
    totalStudents: 24500,
    category: 'job',
    chaptersCount: 2,
  },
  {
    id: 'admission',
    nameBn: 'বিশ্ববিদ্যালয় ও মেডিকেল ভর্তি',
    nameEn: 'University & Medical Admission',
    icon: 'Award',
    color: 'bg-purple-600',
    descriptionBn: 'মেডিকেল স্পেশাল বায়োলজি, ঢাবি ক/খ ইউনিট ও ইঞ্জিনিয়ারিং প্রশ্ন',
    order: 8,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 590,
    totalStudents: 18300,
    category: 'admission',
    popular: true,
    chaptersCount: 2,
  },
  {
    id: 'bd_affairs',
    nameBn: 'বাংলাদেশ বিষয়াবলি',
    nameEn: 'Bangladesh Affairs',
    icon: 'Flag',
    color: 'bg-emerald-700',
    descriptionBn: 'প্রাচীন বাংলা, মুক্তিযুদ্ধ, সংবিধান, অর্থনীতি, সংস্কৃতি ও মেগা প্রকল্প',
    order: 9,
    isEnabled: true,
    topicsCount: 3,
    questionsCount: 450,
    totalStudents: 22100,
    category: 'job',
    popular: true,
    chaptersCount: 3,
  },
  {
    id: 'intl_affairs',
    nameBn: 'আন্তর্জাতিক বিষয়াবলি',
    nameEn: 'International Affairs',
    icon: 'Globe',
    color: 'bg-sky-600',
    descriptionBn: 'জাতিসংঘ, বিশ্ব সংস্থা, আন্তর্জাতিক চুক্তি, ভূরাজনীতি ও সাম্প্রতিক বৈশ্বিক ঘটনাবলী',
    order: 10,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 380,
    totalStudents: 18400,
    category: 'job',
    popular: true,
    chaptersCount: 2,
  },
  {
    id: 'geography',
    nameBn: 'ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা',
    nameEn: 'Geography & Disaster Management',
    icon: 'Compass',
    color: 'bg-teal-700',
    descriptionBn: 'বাংলাদেশের সীমানা, নদীনালা, ভূপ্রকৃতি, বৈশ্বিক জলবায়ু পরিবর্তন ও দুর্যোগ মোকাবেলা',
    order: 11,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 240,
    totalStudents: 14200,
    category: 'job',
    chaptersCount: 2,
  },
  {
    id: 'ethics',
    nameBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    nameEn: 'Ethics, Values & Good Governance',
    icon: 'Shield',
    color: 'bg-amber-700',
    descriptionBn: 'সুশাসনের উপাদান, মূল্যবোধ, দুর্নীতি দমন কমিশন, মানবাধিকার ও নাগরিক দায়িত্ব',
    order: 12,
    isEnabled: true,
    topicsCount: 2,
    questionsCount: 210,
    totalStudents: 13900,
    category: 'job',
    chaptersCount: 2,
  },
  {
    id: 'mental_ability',
    nameBn: 'মানসিক দক্ষতা',
    nameEn: 'Mental Ability',
    icon: 'Sparkles',
    color: 'bg-violet-600',
    descriptionBn: 'ভাষাগত যৌক্তিক বিচার, সংখ্যাগত সমস্যা, স্থানিক সম্পর্ক, ঘড়ি-ক্যালেন্ডার ও সমীকরণ যুক্তি',
    order: 13,
    isEnabled: true,
    topicsCount: 3,
    questionsCount: 420,
    totalStudents: 21500,
    category: 'job',
    popular: true,
    chaptersCount: 3,
  },
];

// Generate Full Mathematics Curriculum (48 Chapters & 299 Subtopics)
const { topics: mathTopicsGenerated, subtopics: mathSubtopicsGenerated } =
  generateMathTopicsAndSubtopics();

// Non-Math Topics
const nonMathTopics: Topic[] = [
  // Bangla Topics
  {
    id: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'বাংলা ব্যাকরণ ও নির্মিতি',
    nameEn: 'Bangla Grammar',
    descriptionBn: 'ধ্বনি ও বর্ণ, সন্ধি, সমাস, কারক, বিভক্তি ও বাগধারা',
    order: 1,
    isEnabled: true,
    subtopicsCount: 5,
    questionsCount: 190,
  },
  {
    id: 'top_bangla_literature',
    subjectId: 'bangla',
    nameBn: 'বাংলা সাহিত্য (প্রাচীন, মধ্য ও আধুনিক)',
    nameEn: 'Bangla Literature',
    descriptionBn: 'চর্যাপদ, মঙ্গলকাব্য, রবীন্দ্রনাথ, নজরুল ও মুক্তিযুদ্ধভিত্তিক সাহিত্য',
    order: 2,
    isEnabled: true,
    subtopicsCount: 4,
    questionsCount: 130,
  },

  // English Topics
  {
    id: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'English Grammar Mastery',
    nameEn: 'Grammar',
    descriptionBn: 'Parts of Speech, Tenses, Right Forms of Verbs, Voice & Narration',
    order: 1,
    isEnabled: true,
    subtopicsCount: 5,
    questionsCount: 220,
  },
  {
    id: 'top_english_vocab',
    subjectId: 'english',
    nameBn: 'Vocabulary & Idioms',
    nameEn: 'Vocabulary',
    descriptionBn: 'Synonyms, Antonyms, Idioms, Phrasal Verbs & Spelling',
    order: 2,
    isEnabled: true,
    subtopicsCount: 4,
    questionsCount: 140,
  },
  {
    id: 'top_english_lit',
    subjectId: 'english',
    nameBn: 'English Literature',
    nameEn: 'Literature',
    descriptionBn: 'Elizabethan, Romantic & Victorian Periods',
    order: 3,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 50,
  },

  // ICT Topics
  {
    id: 'top_ict_digital',
    subjectId: 'ict',
    nameBn: 'সংখ্যা পদ্ধতি ও ডিজিটাল লজিক',
    nameEn: 'Number Systems & Logic Gates',
    descriptionBn: 'বাইনারি, অক্টাল, হেক্সাডেসিমেল ও লজিক গেইট সার্কিট',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 140,
  },
  {
    id: 'top_ict_web',
    subjectId: 'ict',
    nameBn: 'ওয়েব ডিজাইন ও সি প্রোগ্রামিং',
    nameEn: 'Web & C Programming',
    descriptionBn: 'HTML ট্যাগ, সি কোডিং বেসিক, লুপ ও ডেটাবেজ এসকিউএল',
    order: 2,
    isEnabled: true,
    subtopicsCount: 3,
    questionsCount: 120,
  },

  // Science Topics
  {
    id: 'top_sci_physics',
    subjectId: 'science',
    nameBn: 'পদার্থবিজ্ঞান (Physics)',
    nameEn: 'Physics',
    descriptionBn: 'গতি, বল, কাজ-শক্তি-ক্ষমতা ও তড়িৎ',
    order: 1,
    isEnabled: true,
    subtopicsCount: 3,
    questionsCount: 150,
  },
  {
    id: 'top_sci_chem',
    subjectId: 'science',
    nameBn: 'রসায়ন (Chemistry)',
    nameEn: 'Chemistry',
    descriptionBn: 'পরমাণু, পর্যায় সারণি ও রাসায়নিক বন্ধন',
    order: 2,
    isEnabled: true,
    subtopicsCount: 3,
    questionsCount: 130,
  },
  {
    id: 'top_sci_bio',
    subjectId: 'science',
    nameBn: 'জীববিজ্ঞান (Biology)',
    nameEn: 'Biology',
    descriptionBn: 'কোষ, জিনতত্ত্ব, মানবদেহ ও উদ্ভিদবিদ্যা',
    order: 3,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 100,
  },

  // GK Topics
  {
    id: 'top_gk_bd',
    subjectId: 'gk',
    nameBn: 'বাংলাদেশ বিষয়াবলী (Bangladesh Affairs)',
    nameEn: 'Bangladesh Affairs',
    descriptionBn: 'ইতিহাস, মুক্তিযুদ্ধ, সংবিধান, অর্থনীতি ও সাম্প্রতিক অর্জন',
    order: 1,
    isEnabled: true,
    subtopicsCount: 4,
    questionsCount: 310,
  },
  {
    id: 'top_gk_intl',
    subjectId: 'gk',
    nameBn: 'আন্তর্জাতিক বিষয়াবলী (International Affairs)',
    nameEn: 'International Affairs',
    descriptionBn: 'জাতিসংঘ, বিশ্ব সংস্থা, আন্তর্জাতিক চুক্তি ও ভূরাজনীতি',
    order: 2,
    isEnabled: true,
    subtopicsCount: 3,
    questionsCount: 210,
  },

  // Job Prep Topics
  {
    id: 'top_job_bcs',
    subjectId: 'job_prep',
    nameBn: 'বিসিএস প্রিলিমিনারি স্পেশাল',
    nameEn: 'BCS Preliminary',
    descriptionBn: 'বিসিএস মানসিক দক্ষতা, গাণিতিক যুক্তি ও বিগত সালের প্রশ্নব্যাংক',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 270,
  },
  {
    id: 'top_job_primary',
    subjectId: 'job_prep',
    nameBn: 'প্রাইমারি ও শিক্ষক নিবন্ধন',
    nameEn: 'Primary & NTRCA',
    descriptionBn: 'প্রাইমারি শিক্ষক নিয়োগ প্রশ্ন ও পেডাগজি',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 280,
  },

  // Admission Topics
  {
    id: 'top_adm_medical',
    subjectId: 'admission',
    nameBn: 'মেডিকেল ও ডেন্টাল ভর্তি প্রস্তুতি',
    nameEn: 'Medical Admission',
    descriptionBn: 'মেডিকেল বায়োলজি ও কেমিস্ট্রি স্পেশাল শর্টকাট',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 320,
  },
  {
    id: 'top_adm_du',
    subjectId: 'admission',
    nameBn: 'ঢাকা বিশ্ববিদ্যালয় ক ও খ ইউনিট',
    nameEn: 'DU Admission',
    descriptionBn: 'ঢাবি বিগত বছর ও স্ট্যান্ডার্ড প্রশ্ন সেট',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 270,
  },

  // BD Affairs Topics
  {
    id: 'top_bd_liberation',
    subjectId: 'bd_affairs',
    nameBn: 'মুক্তিযুদ্ধ ও স্বাধীনতা সংগ্রাম',
    nameEn: 'Liberation War & History',
    descriptionBn: '১৯৪৭ থেকে ১৯৭১, ৭ই মার্চের ভাষণ, সেক্টরসমূহ ও বীরশ্রেষ্ঠগণ',
    order: 1,
    isEnabled: true,
    subtopicsCount: 3,
    questionsCount: 160,
  },
  {
    id: 'top_bd_constitution',
    subjectId: 'bd_affairs',
    nameBn: 'সংবিধান ও বিচার ব্যবস্থা',
    nameEn: 'Constitution & Judiciary',
    descriptionBn: 'সংবিধানের মৌলিক নীতিমালা, গুরুত্বপূর্ণ অনুচ্ছেদ ও সংশোধনী',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 140,
  },
  {
    id: 'top_bd_economy',
    subjectId: 'bd_affairs',
    nameBn: 'জাতীয় অর্থনীতি ও মেগা প্রকল্প',
    nameEn: 'Economy & National Planning',
    descriptionBn: 'জাতীয় বাজেট, রাজস্ব নীতি, পঞ্চবার্ষিকী পরিকল্পনা ও উন্নয়ন প্রকল্প',
    order: 3,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 150,
  },

  // International Affairs Topics
  {
    id: 'top_intl_un',
    subjectId: 'intl_affairs',
    nameBn: 'জাতিসংঘ ও আন্তর্জাতিক সংস্থা',
    nameEn: 'UN & Global Organizations',
    descriptionBn: 'UN, World Bank, IMF, WTO, BRICS, ASEAN, SAARC',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 190,
  },
  {
    id: 'top_intl_geopolitics',
    subjectId: 'intl_affairs',
    nameBn: 'আন্তর্জাতিক ভূরাজনীতি ও চুক্তি',
    nameEn: 'Geopolitics & Treaties',
    descriptionBn: 'সীমানা বিরোধ, জলবায়ু সম্মেলন, বিশ্ব বাণিজ্য ও আন্তর্জাতিক নিরাপত্তা',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 190,
  },

  // Geography & Environment Topics
  {
    id: 'top_geo_bd',
    subjectId: 'geography',
    nameBn: 'বাংলাদেশের প্রাকৃতিক ভূগোল ও সম্পদ',
    nameEn: 'Physical Geography of Bangladesh',
    descriptionBn: 'সীমানা, নদী ব্যবস্থা, পাহাড়-পর্বত ও প্রাকৃতিক খনিজ সম্পদ',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 120,
  },
  {
    id: 'top_geo_disaster',
    subjectId: 'geography',
    nameBn: 'জলবায়ু পরিবর্তন ও দুর্যোগ ব্যবস্থাপনা',
    nameEn: 'Climate Change & Disaster Management',
    descriptionBn: 'গ্রিনহাউস গ্যাস, সাইক্লোন, ভূমিকম্প প্রস্তুতি ও দুর্যোগ হ্রাস নীতি',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 120,
  },

  // Ethics, Values & Governance Topics
  {
    id: 'top_ethics_governance',
    subjectId: 'ethics',
    nameBn: 'সুশাসন ও জনসেবা মূল্যবোধ',
    nameEn: 'Good Governance & Public Values',
    descriptionBn: 'সুশাসনের ৮টি উপাদান, বিশ্বব্যাংক নীতিমালা, স্বচ্ছতা ও জবাবদিহিতা',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 110,
  },
  {
    id: 'top_ethics_values',
    subjectId: 'ethics',
    nameBn: 'নৈতিকতা ও দুর্নীতি প্রতিরোধ',
    nameEn: 'Ethics & Anti-Corruption',
    descriptionBn: 'সামাজিক মূল্যবোধ, সততা, দুর্নীতি দমন আইন ও নৈতিক আচরণবিধি',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 100,
  },

  // Mental Ability Topics
  {
    id: 'top_ma_reasoning',
    subjectId: 'mental_ability',
    nameBn: 'ভাষাগত ও যৌক্তিক বিচার',
    nameEn: 'Verbal & Logical Reasoning',
    descriptionBn: 'সাদৃশ্য বিচার, বিপরীত শব্দ যুক্তি, হেঁয়ালি ও ভাষাগত দক্ষতা',
    order: 1,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 140,
  },
  {
    id: 'top_ma_math_logic',
    subjectId: 'mental_ability',
    nameBn: 'সাংখ্যিক যুক্তি ও প্যাটার্ন ধারা',
    nameEn: 'Numerical Logic & Number Series',
    descriptionBn: 'সংখ্যার ধারা, মিসিং নম্বর, অনুপাত যুক্তি ও সমীকরণ ধাঁধা',
    order: 2,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 140,
  },
  {
    id: 'top_ma_spatial',
    subjectId: 'mental_ability',
    nameBn: 'স্থানিক সম্পর্ক ও দিক নির্ণয়',
    nameEn: 'Spatial Reasoning & Directions',
    descriptionBn: 'দিক নির্ণয়, আয়নায় প্রতিবিম্ব, রক্তের সম্পর্ক ও ঘড়ি-ক্যালেন্ডার',
    order: 3,
    isEnabled: true,
    subtopicsCount: 2,
    questionsCount: 140,
  },
];

// Initial Topics Combined
export const initialTopics: Topic[] = [...mathTopicsGenerated, ...nonMathTopics];

// Non-Math Subtopics
const nonMathSubtopics: Subtopic[] = [
  // Bangla Subtopics
  {
    id: 'sub_ban_gra_sound',
    topicId: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'ধ্বনি, বর্ণ ও উচ্চারণ রীতি',
    nameEn: 'Phonetics & Pronunciation',
    descriptionBn: 'স্বরধ্বনি, ব্যঞ্জনধ্বনি, উচ্চারণ স্থান ও নত্ব-ষত্ব বিধান',
    order: 1,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ban_gra_sandhi',
    topicId: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'সন্ধি ও সমাস নির্ণয়',
    nameEn: 'Sandhi & Compound Words (Samas)',
    descriptionBn: 'স্বরসন্ধি, ব্যঞ্জনসন্ধি ও ৬ প্রকার সমাসের চেনার সহজ উপায়',
    order: 2,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ban_gra_karak',
    topicId: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'কারক ও বিভক্তি',
    nameEn: 'Case & Inflexions (Karak)',
    descriptionBn: 'কর্তা, কর্ম, করণ, অপাদান, অধিকরণ কারক শনাক্তকরণ',
    order: 3,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_ban_gra_pad',
    topicId: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'পদ প্রকরণ ও উপসর্গ-অনুসর্গ',
    nameEn: 'Parts of Speech & Prefixes',
    descriptionBn: 'বিশেষ্য, বিশেষণ, সর্বনাম, অব্যয় ও খাঁটি বাংলা উপসর্গ',
    order: 4,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_ban_gra_bagdhara',
    topicId: 'top_bangla_grammar',
    subjectId: 'bangla',
    nameBn: 'বাগধারা, প্রবাদ ও বাক্য সংকোচন',
    nameEn: 'Idioms & One-word Substitutions',
    descriptionBn: 'বিসিএস ও বোর্ড পরীক্ষায় বারবার আসা গুরুত্বপূর্ণ বাগধারা',
    order: 5,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // Bangla Literature Subtopics
  {
    id: 'sub_ban_lit_ancient_medieval',
    topicId: 'top_bangla_literature',
    subjectId: 'bangla',
    nameBn: 'চর্যাপদ ও মধ্যযুগীয় সাহিত্য',
    nameEn: 'Charyapada & Medieval Literature',
    descriptionBn: 'চর্যাপদের আবিষ্কারক, পদকর্তা, শ্রীকৃষ্ণকীর্তন, বৈষ্ণব পদাবলী ও মঙ্গলকাব্য',
    order: 1,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ban_lit_rabindra_nazrul',
    topicId: 'top_bangla_literature',
    subjectId: 'bangla',
    nameBn: 'রবীন্দ্রনাথ ও নজরুল সাহিত্য কর্ম',
    nameEn: 'Rabindranath & Nazrul Works',
    descriptionBn: 'গীতাঞ্জলি, সঞ্চিতা, অগ্নিবীণা, উপন্যাস, ছোটগল্প ও ছদ্মনামসমূহ',
    order: 2,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ban_lit_modern_era',
    topicId: 'top_bangla_literature',
    subjectId: 'bangla',
    nameBn: 'আধুনিক যুগ, উপন্যাস, নাটক ও কবিতা',
    nameEn: 'Modern Era, Novels & Plays',
    descriptionBn: 'মাইকেল মধুসূদন, বঙ্কিমচন্দ্র, শরৎচন্দ্র, জসীমউদ্দীন ও শামসুর রাহমান',
    order: 3,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ban_lit_liberation',
    topicId: 'top_bangla_literature',
    subjectId: 'bangla',
    nameBn: 'মুক্তিযুদ্ধভিত্তিক সাহিত্য ও সাময়িকী',
    nameEn: 'Liberation War Literature & Periodicals',
    descriptionBn: 'মুক্তিযুদ্ধভিত্তিক উপন্যাস, নাটক, চলচ্চিত্র ও সমসাময়িক সাহিত্যিক পুরস্কার',
    order: 4,
    isEnabled: true,
    questionsCount: 30,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // English Subtopics
  {
    id: 'sub_eng_gra_parts',
    topicId: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'Parts of Speech & Tenses Masterclass',
    nameEn: 'Parts of Speech & Tenses',
    descriptionBn: 'Noun, Pronoun, Adjective, Adverb identification and 12 Tenses',
    order: 1,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 2,
    classesCount: 3,
    examsCount: 1,
  },
  {
    id: 'sub_eng_gra_verbs',
    topicId: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'Right Forms of Verbs & Subject-Verb Agreement',
    nameEn: 'Right Forms of Verbs & Agreement',
    descriptionBn: 'Crucial grammar rules for competitive exams and boards',
    order: 2,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_gra_prep',
    topicId: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'Appropriate Prepositions & Phrasal Verbs',
    nameEn: 'Appropriate Prepositions',
    descriptionBn: 'Frequently tested prepositions with mnemonic tricks',
    order: 3,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_gra_voice',
    topicId: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'Voice Change & Direct-Indirect Narration',
    nameEn: 'Voice & Narration',
    descriptionBn: 'Active to Passive, Imperative and interrogative transformations',
    order: 4,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_gra_clauses',
    topicId: 'top_english_grammar',
    subjectId: 'english',
    nameBn: 'Clauses, Conditionals & Sentence Correction',
    nameEn: 'Clauses & Conditionals',
    descriptionBn: '1st, 2nd, 3rd conditionals and noun/adverbial clauses',
    order: 5,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // English Vocabulary Subtopics
  {
    id: 'sub_eng_vocab_syn_ant',
    topicId: 'top_english_vocab',
    subjectId: 'english',
    nameBn: 'Synonyms & Antonyms Masterclass',
    nameEn: 'Synonyms & Antonyms',
    descriptionBn: 'High frequency words, contextual meanings and roots',
    order: 1,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_vocab_idioms',
    topicId: 'top_english_vocab',
    subjectId: 'english',
    nameBn: 'Idioms, Phrases & Proverbs',
    nameEn: 'Idioms & Phrases',
    descriptionBn: 'Previous BCS and job exam idioms with Bengali meanings',
    order: 2,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_vocab_phrasal',
    topicId: 'top_english_vocab',
    subjectId: 'english',
    nameBn: 'Phrasal Verbs & Prepositional Idioms',
    nameEn: 'Phrasal Verbs',
    descriptionBn: 'Look into, put off, bring about and key collocations',
    order: 3,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_eng_vocab_spelling',
    topicId: 'top_english_vocab',
    subjectId: 'english',
    nameBn: 'Spelling, One Word Substitution & Foreign Words',
    nameEn: 'Spelling & One Word Substitution',
    descriptionBn: 'Confusing spellings, Latin-French terms and single word definitions',
    order: 4,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // English Literature Subtopics
  {
    id: 'sub_eng_lit_elizabethan',
    topicId: 'top_english_lit',
    subjectId: 'english',
    nameBn: 'Elizabethan & Renaissance Literature',
    nameEn: 'Elizabethan & Renaissance',
    descriptionBn: 'Shakespeare plays, Marlowe, Spenser, Bacon and Metaphysical poets',
    order: 1,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_lit_romantic_victorian',
    topicId: 'top_english_lit',
    subjectId: 'english',
    nameBn: 'Romantic & Victorian Periods',
    nameEn: 'Romantic & Victorian Eras',
    descriptionBn: 'Wordsworth, Coleridge, Keats, Shelley, Tennyson & Dickens',
    order: 2,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_eng_lit_modern',
    topicId: 'top_english_lit',
    subjectId: 'english',
    nameBn: 'Modern & 20th Century English Literature',
    nameEn: 'Modern & 20th Century Literature',
    descriptionBn: 'T.S. Eliot, G.B. Shaw, W.B. Yeats, Hemingway and Nobel laureates',
    order: 3,
    isEnabled: true,
    questionsCount: 30,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // ICT Subtopics
  {
    id: 'sub_ict_num_convert',
    topicId: 'top_ict_digital',
    subjectId: 'ict',
    nameBn: 'সংখ্যা পদ্ধতি ও রূপান্তর (Binary/Octal/Hex)',
    nameEn: 'Number System Conversions',
    descriptionBn: 'দশমিক থেকে বাইনারি, অক্টাল, হেক্সাডেসিমেল ও ২-এর পরিপূরক',
    order: 1,
    isEnabled: true,
    questionsCount: 75,
    notesCount: 2,
    classesCount: 3,
    examsCount: 1,
  },
  {
    id: 'sub_ict_logic_gates',
    topicId: 'top_ict_digital',
    subjectId: 'ict',
    nameBn: 'বুলিয়ান অ্যালজেব্রা ও লজিক গেইট (AND/OR/NOT/NAND)',
    nameEn: 'Boolean Algebra & Logic Gates',
    descriptionBn: 'মৌলিক ও যৌগিক গেইট, সত্যক সারণি ও সার্বজনীন গেইট প্রমাণ',
    order: 2,
    isEnabled: true,
    questionsCount: 65,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ict_html',
    topicId: 'top_ict_web',
    subjectId: 'ict',
    nameBn: 'HTML ও ওয়েব পেজ স্ট্রাকচার',
    nameEn: 'HTML & Web Page Structure',
    descriptionBn: 'টেবিল, হাইপারলিংক, ইমেজ ও ফর্ম তৈরির মৌলিক কোড',
    order: 1,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ict_c_prog',
    topicId: 'top_ict_web',
    subjectId: 'ict',
    nameBn: 'সি প্রোগ্রামিং (ভেরিয়েবল, কন্ডিশন ও লুপ)',
    nameEn: 'C Programming Core',
    descriptionBn: 'if-else, for/while loop, array ও ফাংশনের কোডিং সমাধান',
    order: 2,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ict_sql',
    topicId: 'top_ict_web',
    subjectId: 'ict',
    nameBn: 'ডেটাবেজ ম্যানেজমেন্ট ও SQL কুয়েরি',
    nameEn: 'Database Management & SQL',
    descriptionBn: 'DBMS, Primary Key, Foreign Key ও কুয়েরি কমান্ডসমূহ',
    order: 3,
    isEnabled: true,
    questionsCount: 35,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // GK Subtopics
  {
    id: 'sub_gk_bd_liberation',
    topicId: 'top_gk_bd',
    subjectId: 'gk',
    nameBn: 'ভাষা আন্দোলন ও মহান মুক্তিযুদ্ধ (১৯৫২-১৯৭১)',
    nameEn: 'Liberation War & Language Movement',
    descriptionBn: '৬ দফা, আগরতলা মামলা, ৭ই মার্চের ভাষণ, সেক্টর কমান্ডার ও বীরশ্রেষ্ঠগণ',
    order: 1,
    isEnabled: true,
    questionsCount: 90,
    notesCount: 3,
    classesCount: 3,
    examsCount: 1,
  },
  {
    id: 'sub_gk_bd_constitution',
    topicId: 'top_gk_bd',
    subjectId: 'gk',
    nameBn: 'বাংলাদেশের সংবিধান ও সরকার ব্যবস্থা',
    nameEn: 'Bangladesh Constitution & Governance',
    descriptionBn: 'সংবিধানের মূলনীতি, মৌলিক অধিকার, গুরুত্বপূর্ণ অনুচ্ছেদ ও সংশোধনী',
    order: 2,
    isEnabled: true,
    questionsCount: 80,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_gk_bd_geo',
    topicId: 'top_gk_bd',
    subjectId: 'gk',
    nameBn: 'ভৌগোলিক অবস্থান, নদ-নদী ও প্রাকৃতিক সম্পদ',
    nameEn: 'Geography, Rivers & Resources',
    descriptionBn: 'নদ-নদীর উৎপত্তি ও মিলনস্থল, পাহাড়, সমুদ্র সৈকত ও খনিজ সম্পদ',
    order: 3,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_gk_bd_mega',
    topicId: 'top_gk_bd',
    subjectId: 'gk',
    nameBn: 'সাম্প্রতিক মেগা প্রকল্প ও অর্থনৈতিক অর্জন',
    nameEn: 'Mega Projects & Economic Milestones',
    descriptionBn: 'পদ্মা সেতু, মেট্রোরেল, বঙ্গবন্ধু টানেল ও জাতীয় বাজেট',
    order: 4,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // GK International Subtopics
  {
    id: 'sub_gk_intl_orgs',
    topicId: 'top_gk_intl',
    subjectId: 'gk',
    nameBn: 'আন্তর্জাতিক সংস্থা ও বিশ্ব নেতৃত্ব',
    nameEn: 'International Organizations & Leaders',
    descriptionBn: 'জাতিসংঘ, বিশ্বব্যাংক, আইএমএফ, সার্ক, আসিয়ান, ব্রিকস ও আন্তর্জাতিক সম্মেলন',
    order: 1,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_gk_intl_treaties',
    topicId: 'top_gk_intl',
    subjectId: 'gk',
    nameBn: 'ঐতিহাসিক চুক্তি, যুদ্ধ ও সীমারেখা',
    nameEn: 'Treaties, Wars & Demarcation Lines',
    descriptionBn: 'প্রথম ও দ্বিতীয় বিশ্বযুদ্ধ, ঠান্ডা লড়াই, ভার্সাই চুক্তি ও প্রণালীসমূহ',
    order: 2,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_gk_intl_current',
    topicId: 'top_gk_intl',
    subjectId: 'gk',
    nameBn: 'সাম্প্রতিক বৈশ্বিক ভূরাজনীতি ও সামিট',
    nameEn: 'Current Global Affairs & Geopolitics',
    descriptionBn: 'কপ জলবায়ু সম্মেলন, জি-২০, নোবেল পুরস্কার ও সাম্প্রতিক বিশ্ব ঘটনাবলী',
    order: 3,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // Job Prep Subtopics
  {
    id: 'sub_job_mental_ability',
    topicId: 'top_job_bcs',
    subjectId: 'job_prep',
    nameBn: 'বিসিএস মানসিক দক্ষতা ও লজিক্যাল রিজনিং',
    nameEn: 'BCS Mental Ability & Reasoning',
    descriptionBn: 'ভাষাগত যুক্তি, সংখ্যাগত ধাঁধা, দিক নির্ণয় ও সম্পর্ক শনাক্তকরণ',
    order: 1,
    isEnabled: true,
    questionsCount: 120,
    notesCount: 2,
    classesCount: 3,
    examsCount: 1,
  },
  {
    id: 'sub_job_math_shortcut',
    topicId: 'top_job_bcs',
    subjectId: 'job_prep',
    nameBn: 'গাণিতিক যুক্তি ও শর্টকাট কৌশল',
    nameEn: 'Math Shortcuts for Job Exams',
    descriptionBn: '১০ সেকেন্ডে অংক সমাধানের শর্টকাট কৌশল ও বিগত সালের প্রশ্নব্যাংক',
    order: 2,
    isEnabled: true,
    questionsCount: 150,
    notesCount: 2,
    classesCount: 3,
    examsCount: 1,
  },
  {
    id: 'sub_job_pri_pedagogy',
    topicId: 'top_job_primary',
    subjectId: 'job_prep',
    nameBn: 'প্রাথমিক শিক্ষক নিয়োগ মডেল ও বিগত প্রশ্নব্যাংক',
    nameEn: 'Primary Teacher Exam Past Papers',
    descriptionBn: 'প্রাথমিক সহকারী শিক্ষক ও প্রাক-প্রাথমিক বিগত ১০ বছরের প্রশ্নোত্তর',
    order: 1,
    isEnabled: true,
    questionsCount: 140,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_job_ntrca_special',
    topicId: 'top_job_primary',
    subjectId: 'job_prep',
    nameBn: 'শিক্ষক নিবন্ধন (NTRCA) ও সাধারণ জ্ঞান',
    nameEn: 'NTRCA Preparation & Pedagogy',
    descriptionBn: '১৮তম ও ১৭তম শিক্ষক নিবন্ধন স্কুল ও কলেজ পর্যায় বিগত প্রশ্ন',
    order: 2,
    isEnabled: true,
    questionsCount: 140,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },

  // General Science Subtopics
  {
    id: 'sub_sci_phy_motion_force',
    topicId: 'top_sci_physics',
    subjectId: 'science',
    nameBn: 'গতি, বল, মহাকর্ষ ও নিউটনের গতিসূত্র',
    nameEn: 'Motion, Force & Gravity',
    descriptionBn: 'নিউটনের সূত্রসমূহ, অভিকর্ষজ ত্বরণ g, ভর ও ওজন এবং ঘর্ষণ বল',
    order: 1,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_phy_work_energy',
    topicId: 'top_sci_physics',
    subjectId: 'science',
    nameBn: 'কাজ, শক্তি, ক্ষমতা ও পদার্থের অবস্থা',
    nameEn: 'Work, Power, Energy & Matter',
    descriptionBn: 'গতিশক্তি, স্থিতিশক্তি, আর্কিমিডিসের নীতি ও প্লবতা',
    order: 2,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_phy_light_wave',
    topicId: 'top_sci_physics',
    subjectId: 'science',
    nameBn: 'শব্দ, আলো, তড়িৎ ও আধুনিক পদার্থবিজ্ঞান',
    nameEn: 'Sound, Light & Modern Physics',
    descriptionBn: 'আলোর প্রতিফলন ও প্রতিসরণ, শব্দের বেগ, ওহমের সূত্র ও এক্স-রে',
    order: 3,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_chem_structure',
    topicId: 'top_sci_chem',
    subjectId: 'science',
    nameBn: 'পরমাণুর গঠন, পর্যায় সারণি ও তেজস্ক্রিয়তা',
    nameEn: 'Atomic Structure & Periodic Table',
    descriptionBn: 'ইলেকট্রন বিন্যাস, আইসোটোপ, পর্যায়বৃত্ত ধর্ম ও তেজস্ক্রিয় রশ্মি',
    order: 1,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_chem_bonding',
    topicId: 'top_sci_chem',
    subjectId: 'science',
    nameBn: 'রাসায়নিক বন্ধন, জারণ-বিজারণ ও দ্রবণ',
    nameEn: 'Chemical Bonds, Redox & Solutions',
    descriptionBn: 'আয়নিক ও সমযোজী বন্ধন, জারণ সংখ্যা, pH মান ও বাফার দ্রবণ',
    order: 2,
    isEnabled: true,
    questionsCount: 45,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_chem_acids_env',
    topicId: 'top_sci_chem',
    subjectId: 'science',
    nameBn: 'এসিড, ক্ষারক, ধাতু-অধাতু ও পরিবেশ রসায়ন',
    nameEn: 'Acids, Bases, Metals & Polymers',
    descriptionBn: 'মৃদু ও তীব্র এসিড, ক্ষার, সংকর ধাতু, গ্রিনহাউস গ্যাস ও পলিমার',
    order: 3,
    isEnabled: true,
    questionsCount: 40,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_sci_bio_cell_genetics',
    topicId: 'top_sci_bio',
    subjectId: 'science',
    nameBn: 'কোষ, ডিএনএ, আরএনএ ও বংশগতিবিদ্যা',
    nameEn: 'Cell Biology & Genetics',
    descriptionBn: 'মাইটোকনড্রিয়া, ক্রোমোজোম, মেন্ডেলের সূত্র ও জেনেটিক ইঞ্জিনিয়ারিং',
    order: 1,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_sci_bio_human_physiology',
    topicId: 'top_sci_bio',
    subjectId: 'science',
    nameBn: 'মানব শারীরতত্ত্ব, রক্ত সংবহন ও পুষ্টি-ভিটামিন',
    nameEn: 'Human Physiology & Nutrition',
    descriptionBn: 'রক্তের গ্রুপ, হৃৎপিণ্ড, খাদ্য উপাদান, ভিটামিনের অভাবজনিত রোগ ও হরমোন',
    order: 2,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },

  // Admission Subtopics
  {
    id: 'sub_adm_med_bio',
    topicId: 'top_adm_medical',
    subjectId: 'admission',
    nameBn: 'মেডিকেল স্পেশাল বায়োলজি ও শর্টকাট টেকনিক',
    nameEn: 'Medical Biology Special',
    descriptionBn: 'মেডিকেল ভর্তি পরীক্ষার মানব শারীরতত্ত্ব, জিনতত্ত্ব ও উদ্ভিদ শারীরতত্ত্ব',
    order: 1,
    isEnabled: true,
    questionsCount: 160,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_adm_med_chem',
    topicId: 'top_adm_medical',
    subjectId: 'admission',
    nameBn: 'মেডিকেল কেমিস্ট্রি ও ক্লিনিক্যাল বেসিক্স',
    nameEn: 'Medical Chemistry & Shortcuts',
    descriptionBn: 'জৈব যৌগের সমাণুতা, পরিমাণগত রসায়ন ও ক্লিনিক্যাল প্রশ্নব্যাংক',
    order: 2,
    isEnabled: true,
    questionsCount: 160,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_adm_du_ka',
    topicId: 'top_adm_du',
    subjectId: 'admission',
    nameBn: 'ঢাকা বিশ্ববিদ্যালয় ‘ক’ ইউনিট বিগত প্রশ্নব্যাংক ও সমাধান',
    nameEn: 'DU Ka Unit Past Questions',
    descriptionBn: 'পদার্থ, রসায়ন, গণিত ও বায়োলজি বিগত ২০ বছরের প্রশ্ন সমাধান',
    order: 1,
    isEnabled: true,
    questionsCount: 140,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_adm_du_kha',
    topicId: 'top_adm_du',
    subjectId: 'admission',
    nameBn: 'ঢাকা বিশ্ববিদ্যালয় ‘খ’ ও ‘ঘ’ ইউনিট সাধারণ জ্ঞান ও অ্যানালিটিক্স',
    nameEn: 'DU Kha & Gha Unit GK & Reasoning',
    descriptionBn: 'বাংলা সাহিত্য, ইংরেজি ভোকাবুলারি ও বাংলাদেশ-আন্তর্জাতিক সমসাময়িক বিষয়াবলি',
    order: 2,
    isEnabled: true,
    questionsCount: 130,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },

  // BD Affairs Subtopics
  {
    id: 'sub_bd_liberation_events',
    topicId: 'top_bd_liberation',
    subjectId: 'bd_affairs',
    nameBn: 'মুক্তিযুদ্ধের প্রধান ঘটনাবলি ও সেক্টরসমূহ',
    nameEn: 'Liberation War Events & Sectors',
    descriptionBn: '৭ই মার্চের ভাষণ, ১১টি সেক্টর, মুজিবনগর সরকার ও ঐতিহাসিক অপারেশনসমূহ',
    order: 1,
    isEnabled: true,
    questionsCount: 60,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_bd_liberation_heroes',
    topicId: 'top_bd_liberation',
    subjectId: 'bd_affairs',
    nameBn: 'বীরশ্রেষ্ঠ ও জাতীয় বীরদের অবদান',
    nameEn: 'National Heroes & Bir Sreshtho',
    descriptionBn: '৭ জন বীরশ্রেষ্ঠ ও বিশিষ্ট মুক্তিযোদ্ধাদের পরিচিতি ও খেতাব',
    order: 2,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_bd_const_articles',
    topicId: 'top_bd_constitution',
    subjectId: 'bd_affairs',
    nameBn: 'সংবিধানের মূলনীতি ও গুরুত্বপূর্ণ অনুচ্ছেদ',
    nameEn: 'Constitution Articles & Principles',
    descriptionBn: '৪টি মূলনীতি, মৌলিক অধিকার (অনুচ্ছেদ ২৭-৪৪), জরুরি অবস্থা ও সংশোধনীসমূহ',
    order: 1,
    isEnabled: true,
    questionsCount: 75,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_bd_economy_projects',
    topicId: 'top_bd_economy',
    subjectId: 'bd_affairs',
    nameBn: 'অর্থনৈতিক সমীক্ষা, বাজেট ও মেগা প্রকল্প',
    nameEn: 'Economic Survey, Budget & Mega Projects',
    descriptionBn: 'জিডিপি প্রবৃদ্ধি, মুদ্রাস্ফীতি, পদ্মা সেতু, রূপপুর, মাতারবাড়ি ও মেট্রোরেল',
    order: 1,
    isEnabled: true,
    questionsCount: 65,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },

  // International Affairs Subtopics
  {
    id: 'sub_intl_un_agencies',
    topicId: 'top_intl_un',
    subjectId: 'intl_affairs',
    nameBn: 'জাতিসংঘ, নিরাপত্তা পরিষদ ও বিশেষায়িত সংস্থা',
    nameEn: 'UN & Specialized Agencies',
    descriptionBn: 'UN General Assembly, Security Council, UNESCO, WHO, UNHCR, ILO',
    order: 1,
    isEnabled: true,
    questionsCount: 85,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_intl_treaties_lines',
    topicId: 'top_intl_geopolitics',
    subjectId: 'intl_affairs',
    nameBn: 'আন্তর্জাতিক সীমারেখা, প্রণালী ও ঐতিহাসিক চুক্তি',
    nameEn: 'Boundaries, Straits & Treaties',
    descriptionBn: 'ম্যাকমোহন, ডুরান্ড, রেডক্লিফ, মালাক্কা প্রণালী, প্যারিস জলবায়ু চুক্তি ও জেনেভা কনভেনশন',
    order: 1,
    isEnabled: true,
    questionsCount: 80,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },

  // Geography & Environment Subtopics
  {
    id: 'sub_geo_bd_physiography',
    topicId: 'top_geo_bd',
    subjectId: 'geography',
    nameBn: 'বাংলাদেশের ভূপ্রকৃতি, পর্বত ও নদী ব্যবস্থা',
    nameEn: 'Physiography, Mountains & Rivers',
    descriptionBn: 'টারশিয়ারি পাহাড়, প্লাইস্টোসিন সোপান, প্রধান নদনদী ও ছিটমহল সীমানা',
    order: 1,
    isEnabled: true,
    questionsCount: 65,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_geo_climate_disaster',
    topicId: 'top_geo_disaster',
    subjectId: 'geography',
    nameBn: 'গ্রিনহাউস গ্যাস, বৈশ্বিক উষ্ণায়ন ও দুর্যোগ প্রশমন',
    nameEn: 'Greenhouse Effect & Disaster Risk',
    descriptionBn: 'ওজোন স্তর ক্ষয়, সাইক্লোন সতর্কবার্তা, ভূমিকম্প বলয় ও বাংলাদেশ ডেল্টা প্ল্যান ২১০০',
    order: 1,
    isEnabled: true,
    questionsCount: 60,
    notesCount: 1,
    classesCount: 2,
    examsCount: 1,
  },

  // Ethics & Governance Subtopics
  {
    id: 'sub_ethics_governance_core',
    topicId: 'top_ethics_governance',
    subjectId: 'ethics',
    nameBn: 'সুশাসনের ধারণা, উপাদান ও বিশ্বব্যাংকের সংজ্ঞা',
    nameEn: 'Concepts of Good Governance',
    descriptionBn: 'অংশগ্রহণ, স্বচ্ছতা, আইনের শাসন, জবাবদিহিতা ও ই-গভর্ন্যান্স',
    order: 1,
    isEnabled: true,
    questionsCount: 55,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },
  {
    id: 'sub_ethics_anti_corruption',
    topicId: 'top_ethics_values',
    subjectId: 'ethics',
    nameBn: 'দুর্নীতি প্রতিরোধ, তথ্যের অধিকার ও সততা চার্টার',
    nameEn: 'Anti-Corruption & Right to Info',
    descriptionBn: 'দুদক আইন, তথ্য অধিকার আইন ২০০৯, সিটিজেন চার্টার ও নৈতিক মূল্যবোধ',
    order: 1,
    isEnabled: true,
    questionsCount: 50,
    notesCount: 1,
    classesCount: 1,
    examsCount: 1,
  },

  // Mental Ability Subtopics
  {
    id: 'sub_ma_verbal_reasoning',
    topicId: 'top_ma_reasoning',
    subjectId: 'mental_ability',
    nameBn: 'ভাষাগত সাদৃশ্য, বিপরীত শব্দ ও সম্পর্ক বিচার',
    nameEn: 'Verbal Reasoning & Analogies',
    descriptionBn: 'শব্দজোড় সাদৃশ্য (Analogy), বর্ণমালা ক্রম ও অর্থপূর্ণ বিন্যাস',
    order: 1,
    isEnabled: true,
    questionsCount: 70,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ma_number_series',
    topicId: 'top_ma_math_logic',
    subjectId: 'mental_ability',
    nameBn: 'সাংখ্যিক ধারা, মিসিং নম্বর ও ধাঁধা',
    nameEn: 'Number Series & Mathematical Puzzles',
    descriptionBn: 'সমান্তর ও গুণোত্তর ধারা, ভগ্নাংশ ও জ্যামিতিক প্যাটার্ন সমাধান',
    order: 1,
    isEnabled: true,
    questionsCount: 75,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
  {
    id: 'sub_ma_directions_clock',
    topicId: 'top_ma_spatial',
    subjectId: 'mental_ability',
    nameBn: 'দিক নির্ণয়, ঘড়ির কোণ, আয়না ও রক্তের সম্পর্ক',
    nameEn: 'Directions, Clocks, Mirrors & Relations',
    descriptionBn: 'ঘণ্টা ও মিনিটের কাঁটার মধ্যবর্তী কোণ, দর্পণে প্রতিচ্ছবি ও দূরত্বের সমস্যা',
    order: 1,
    isEnabled: true,
    questionsCount: 75,
    notesCount: 2,
    classesCount: 2,
    examsCount: 1,
  },
];

// Initial Subtopics Combined
export const initialSubtopics: Subtopic[] = [
  ...mathSubtopicsGenerated,
  ...nonMathSubtopics,
];

export class HierarchyService {
  private subjects: Subject[] = [];
  private topics: Topic[] = [];
  private subtopics: Subtopic[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress = false;

  constructor() {
    this.loadFromStorage();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' && event.payload?.entity === 'hierarchy')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  private createSnapshot() {
    return {
      subjects: JSON.parse(JSON.stringify(this.subjects)) as Subject[],
      topics: JSON.parse(JSON.stringify(this.topics)) as Topic[],
      subtopics: JSON.parse(JSON.stringify(this.subtopics)) as Subtopic[],
    };
  }

  private restoreSnapshot(snapshot: {
    subjects: Subject[];
    topics: Topic[];
    subtopics: Subtopic[];
  }): void {
    this.subjects = snapshot.subjects;
    this.topics = snapshot.topics;
    this.subtopics = snapshot.subtopics;
    this.recalculateCounts();
    this.saveToStorage();
  }

  public async syncFromBackend(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/hierarchy', { timeoutMs: 4500 });
      if (res.ok && res.data?.success && res.data.initialized) {
        if (Array.isArray(res.data.subjects)) this.subjects = res.data.subjects;
        if (Array.isArray(res.data.topics)) this.topics = res.data.topics;
        if (Array.isArray(res.data.subtopics)) this.subtopics = res.data.subtopics;
        this.recalculateCounts();
        this.saveToStorage();
      }
    } catch {
      // keep cached hierarchy
    } finally {
      this.syncInProgress = false;
    }
  }

  private async persistHierarchyToBackend(snapshot: {
    subjects: Subject[];
    topics: Topic[];
    subtopics: Subtopic[];
  }): Promise<void> {
    const res = await safeApiFetch('/api/admin/hierarchy', {
      method: 'PUT',
      body: JSON.stringify({
        subjects: this.subjects,
        topics: this.topics,
        subtopics: this.subtopics,
      }),
    });
    if (!res.ok || !res.data?.success) {
      this.restoreSnapshot(snapshot);
      throw new Error(res.data?.error || 'সিলেবাস ও বিষয় পরিবর্তন সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }
    if (Array.isArray(res.data.subjects)) this.subjects = res.data.subjects;
    if (Array.isArray(res.data.topics)) this.topics = res.data.topics;
    if (Array.isArray(res.data.subtopics)) this.subtopics = res.data.subtopics;
    this.recalculateCounts();
    this.saveToStorage();
  }

  private normalizeText(text: string): string {
    return (text || '')
      .toLowerCase()
      .replace(/[\s\-_()\/\\.,]/g, '')
      .trim();
  }

  private loadFromStorage() {
    try {
      const savedSubs = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
      const savedTops = localStorage.getItem(STORAGE_KEYS.TOPICS);
      const savedSubtops = localStorage.getItem(STORAGE_KEYS.SUBTOPICS);

      if (!savedSubs || !savedTops || !savedSubtops) {
        // Initial setup
        this.subjects = [...initialSubjects];
        this.topics = [...initialTopics];
        this.subtopics = [...initialSubtopics];
        localStorage.setItem(STORAGE_KEYS.MATH_VERSION, 'v4_combined');
      } else {
        const parsedSubs: Subject[] = JSON.parse(savedSubs);
        const parsedTops: Topic[] = JSON.parse(savedTops);
        const parsedSubtops: Subtopic[] = JSON.parse(savedSubtops);

        // 1. Non-destructive Subject Merge
        const mergedSubs = [...parsedSubs];
        initialSubjects.forEach((initSub) => {
          if (!mergedSubs.some((s) => s.id === initSub.id)) {
            mergedSubs.push(initSub);
          }
        });
        this.subjects = mergedSubs;

        // 2. Non-destructive Topic Merge (Compare by ID or normalized name)
        const mergedTops = [...parsedTops];
        initialTopics.forEach((initTop) => {
          const normInitName = this.normalizeText(initTop.nameBn);
          const existingIdx = mergedTops.findIndex(
            (t) =>
              t.id === initTop.id ||
              (t.subjectId === initTop.subjectId && this.normalizeText(t.nameBn) === normInitName)
          );

          if (existingIdx === -1) {
            // Missing topic -> Add
            mergedTops.push(initTop);
          } else {
            // Exists -> Retain existing, but ensure division/branch metadata is preserved if missing
            const existing = mergedTops[existingIdx];
            if (initTop.division && !existing.division) {
              existing.division = initTop.division;
            }
            if (initTop.branchBn && !existing.branchBn) {
              existing.branchBn = initTop.branchBn;
            }
          }
        });
        this.topics = mergedTops;

        // 3. Non-destructive Subtopic Merge (Compare by ID or topicId + normalized name)
        const mergedSubtops = [...parsedSubtops];
        initialSubtopics.forEach((initSubtop) => {
          const normInitName = this.normalizeText(initSubtop.nameBn);
          const exists = mergedSubtops.some(
            (st) =>
              st.id === initSubtop.id ||
              (st.topicId === initSubtop.topicId &&
                this.normalizeText(st.nameBn) === normInitName)
          );

          if (!exists) {
            // Missing subtopic -> Add
            mergedSubtops.push(initSubtop);
          }
        });
        this.subtopics = mergedSubtops;

        localStorage.setItem(STORAGE_KEYS.MATH_VERSION, 'v4_combined');
      }

      this.recalculateCounts();
      this.saveToStorage();
    } catch (e) {
      console.warn('Hierarchy storage error, falling back to defaults', e);
      this.subjects = [...initialSubjects];
      this.topics = [...initialTopics];
      this.subtopics = [...initialSubtopics];
      this.recalculateCounts();
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(this.subjects));
      localStorage.setItem(STORAGE_KEYS.TOPICS, JSON.stringify(this.topics));
      localStorage.setItem(STORAGE_KEYS.SUBTOPICS, JSON.stringify(this.subtopics));
    } catch (e) {
      console.error('Failed to save hierarchy to storage', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private recalculateCounts() {
    // Recalculate topics count and questions count
    this.topics.forEach((t) => {
      const subs = this.subtopics.filter((st) => st.topicId === t.id && st.isEnabled);
      t.subtopicsCount = subs.length;
      const qSum = subs.reduce((acc, st) => acc + (st.questionsCount || 0), 0);
      t.questionsCount = qSum > 0 ? qSum : (t.questionsCount || 0);
    });

    this.subjects.forEach((s) => {
      const tops = this.topics.filter((t) => t.subjectId === s.id && t.isEnabled);
      s.topicsCount = tops.length;
      s.chaptersCount = tops.length; // backward compatibility
      const qSum = tops.reduce((acc, t) => acc + (t.questionsCount || 0), 0);
      s.questionsCount = qSum > 0 ? qSum : (s.questionsCount || 0);
    });
  }

  // ================= SUBJECT CRUD =================
  public getSubjects(category?: string, enabledOnly: boolean = false): Subject[] {
    let result = [...this.subjects];
    if (enabledOnly) {
      result = result.filter((s) => s.isEnabled);
    }
    if (category && category !== 'all') {
      result = result.filter((s) => s.category === category);
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getSubjectById(id: string): Subject | undefined {
    return this.subjects.find((s) => s.id === id);
  }

  public createSubject(data: {
    nameBn: string;
    nameEn: string;
    descriptionBn: string;
    icon?: string;
    color?: string;
    imageUrl?: string;
    category: 'academic' | 'admission' | 'job' | 'skills' | 'other';
    popular?: boolean;
  }): Subject {
    const snapshot = this.createSnapshot();
    const maxOrder = this.subjects.reduce((max, s) => Math.max(max, s.order || 0), 0);
    const newSubject: Subject = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn.trim(),
      descriptionBn: data.descriptionBn.trim(),
      icon: data.icon || 'BookOpen',
      color: data.color || 'bg-blue-600',
      imageUrl: data.imageUrl,
      order: maxOrder + 1,
      isEnabled: true,
      topicsCount: 0,
      questionsCount: 0,
      totalStudents: 100,
      category: data.category,
      popular: !!data.popular,
      chaptersCount: 0,
    };

    this.subjects.push(newSubject);
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
    return newSubject;
  }

  public async createSubjectAsync(data: {
    nameBn: string;
    nameEn: string;
    descriptionBn: string;
    icon?: string;
    color?: string;
    imageUrl?: string;
    category: 'academic' | 'admission' | 'job' | 'skills' | 'other';
    popular?: boolean;
  }): Promise<Subject> {
    const snapshot = this.createSnapshot();
    const maxOrder = this.subjects.reduce((max, s) => Math.max(max, s.order || 0), 0);
    const newSubject: Subject = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn.trim(),
      descriptionBn: data.descriptionBn.trim(),
      icon: data.icon || 'BookOpen',
      color: data.color || 'bg-blue-600',
      imageUrl: data.imageUrl,
      order: maxOrder + 1,
      isEnabled: true,
      topicsCount: 0,
      questionsCount: 0,
      totalStudents: 100,
      category: data.category,
      popular: !!data.popular,
      chaptersCount: 0,
    };
    this.subjects.push(newSubject);
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return newSubject;
  }

  public updateSubject(id: string, data: Partial<Subject>): Subject | undefined {
    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) return undefined;
    const snapshot = this.createSnapshot();
    this.subjects[idx] = { ...this.subjects[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
    return this.subjects[idx];
  }

  public async updateSubjectAsync(id: string, data: Partial<Subject>): Promise<Subject> {
    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('বিষয় খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    this.subjects[idx] = { ...this.subjects[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return this.subjects.find((s) => s.id === id) || this.subjects[idx];
  }

  public deleteSubject(id: string): boolean {
    const initialLen = this.subjects.length;
    const snapshot = this.createSnapshot();
    this.subjects = this.subjects.filter((s) => s.id !== id);
    if (this.subjects.length < initialLen) {
      const topicIdsToDelete = this.topics.filter((t) => t.subjectId === id).map((t) => t.id);
      this.topics = this.topics.filter((t) => t.subjectId !== id);
      this.subtopics = this.subtopics.filter((st) => !topicIdsToDelete.includes(st.topicId));
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return true;
    }
    return false;
  }

  public async deleteSubjectAsync(id: string): Promise<boolean> {
    const initialLen = this.subjects.length;
    const snapshot = this.createSnapshot();
    this.subjects = this.subjects.filter((s) => s.id !== id);
    if (this.subjects.length >= initialLen) return false;
    const topicIdsToDelete = this.topics.filter((t) => t.subjectId === id).map((t) => t.id);
    this.topics = this.topics.filter((t) => t.subjectId !== id);
    this.subtopics = this.subtopics.filter((st) => !topicIdsToDelete.includes(st.topicId));
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return true;
  }

  public toggleSubjectStatus(id: string): boolean {
    const s = this.subjects.find((item) => item.id === id);
    if (s) {
      const snapshot = this.createSnapshot();
      s.isEnabled = !s.isEnabled;
      this.recalculateCounts();
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return s.isEnabled;
    }
    return false;
  }

  public async toggleSubjectStatusAsync(id: string): Promise<boolean> {
    const s = this.subjects.find((item) => item.id === id);
    if (!s) throw new Error('বিষয় খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    s.isEnabled = !s.isEnabled;
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return s.isEnabled;
  }

  public reorderSubjects(orderedIds: string[]) {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const s = this.subjects.find((item) => item.id === id);
      if (s) s.order = idx + 1;
    });
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
  }

  public async reorderSubjectsAsync(orderedIds: string[]): Promise<void> {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const s = this.subjects.find((item) => item.id === id);
      if (s) s.order = idx + 1;
    });
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
  }

  // ================= TOPIC CRUD & DIVISIONS =================
  public getTopics(
    subjectId?: string,
    enabledOnly: boolean = false,
    division?: string
  ): Topic[] {
    let result = [...this.topics];
    if (subjectId && subjectId !== 'all') {
      result = result.filter((t) => t.subjectId === subjectId);
    }
    if (division && division !== 'all') {
      result = result.filter(
        (t) => t.division === division || t.branchBn === division
      );
    }
    if (enabledOnly) {
      result = result.filter((t) => t.isEnabled);
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getAllSubjects(enabledOnly: boolean = false): Subject[] {
    return this.getSubjects(undefined, enabledOnly);
  }

  public getAllTopics(enabledOnly: boolean = false): Topic[] {
    return this.getTopics(undefined, enabledOnly);
  }

  public getSubtopicsByTopicId(topicId: string, enabledOnly: boolean = false): Subtopic[] {
    return this.getSubtopics(topicId, enabledOnly);
  }

  public getAllSubtopics(enabledOnly: boolean = false): Subtopic[] {
    let result = [...this.subtopics];
    if (enabledOnly) {
      result = result.filter((st) => st.isEnabled);
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getDivisions(subjectId: string = 'math'): string[] {
    if (subjectId === 'math') {
      return ['পাটি গণিত', 'বীজগণিত', 'জ্যামিতি'];
    }
    const topics = this.getTopics(subjectId);
    const set = new Set<string>();
    topics.forEach((t) => {
      if (t.division) set.add(t.division);
      else if (t.branchBn) set.add(t.branchBn);
    });
    return Array.from(set);
  }

  public getTopicsByDivision(
    subjectId: string = 'math',
    division: string,
    enabledOnly: boolean = false
  ): Topic[] {
    return this.getTopics(subjectId, enabledOnly, division);
  }

  public getTopicById(id: string): Topic | undefined {
    return this.topics.find((t) => t.id === id);
  }

  public createTopic(data: {
    subjectId: string;
    nameBn: string;
    nameEn?: string;
    descriptionBn?: string;
    division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
    branchBn?: string;
  }): Topic {
    const snapshot = this.createSnapshot();
    const existing = this.topics.filter((t) => t.subjectId === data.subjectId);
    const maxOrder = existing.reduce((max, t) => Math.max(max, t.order || 0), 0);

    const newTopic: Topic = {
      id: `top_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      subjectId: data.subjectId,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn?.trim(),
      descriptionBn: data.descriptionBn?.trim(),
      order: maxOrder + 1,
      isEnabled: true,
      subtopicsCount: 0,
      questionsCount: 0,
      division: data.division,
      branchBn: data.branchBn || data.division,
    };

    this.topics.push(newTopic);
    this.recalculateCounts();
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
    return newTopic;
  }

  public async createTopicAsync(data: {
    subjectId: string;
    nameBn: string;
    nameEn?: string;
    descriptionBn?: string;
    division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
    branchBn?: string;
  }): Promise<Topic> {
    const snapshot = this.createSnapshot();
    const existing = this.topics.filter((t) => t.subjectId === data.subjectId);
    const maxOrder = existing.reduce((max, t) => Math.max(max, t.order || 0), 0);

    const newTopic: Topic = {
      id: `top_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      subjectId: data.subjectId,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn?.trim(),
      descriptionBn: data.descriptionBn?.trim(),
      order: maxOrder + 1,
      isEnabled: true,
      subtopicsCount: 0,
      questionsCount: 0,
      division: data.division,
      branchBn: data.branchBn || data.division,
    };

    this.topics.push(newTopic);
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return newTopic;
  }

  public updateTopic(id: string, data: Partial<Topic>): Topic | undefined {
    const idx = this.topics.findIndex((t) => t.id === id);
    if (idx === -1) return undefined;
    const snapshot = this.createSnapshot();
    this.topics[idx] = { ...this.topics[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
    return this.topics[idx];
  }

  public async updateTopicAsync(id: string, data: Partial<Topic>): Promise<Topic> {
    const idx = this.topics.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('অধ্যায় খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    this.topics[idx] = { ...this.topics[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return this.topics.find((t) => t.id === id) || this.topics[idx];
  }

  public deleteTopic(id: string): boolean {
    const initialLen = this.topics.length;
    const snapshot = this.createSnapshot();
    this.topics = this.topics.filter((t) => t.id !== id);
    if (this.topics.length < initialLen) {
      this.subtopics = this.subtopics.filter((st) => st.topicId !== id);
      this.recalculateCounts();
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return true;
    }
    return false;
  }

  public async deleteTopicAsync(id: string): Promise<boolean> {
    const initialLen = this.topics.length;
    const snapshot = this.createSnapshot();
    this.topics = this.topics.filter((t) => t.id !== id);
    if (this.topics.length >= initialLen) return false;
    this.subtopics = this.subtopics.filter((st) => st.topicId !== id);
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return true;
  }

  public toggleTopicStatus(id: string): boolean {
    const t = this.topics.find((item) => item.id === id);
    if (t) {
      const snapshot = this.createSnapshot();
      t.isEnabled = !t.isEnabled;
      this.recalculateCounts();
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return t.isEnabled;
    }
    return false;
  }

  public async toggleTopicStatusAsync(id: string): Promise<boolean> {
    const t = this.topics.find((item) => item.id === id);
    if (!t) throw new Error('অধ্যায় খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    t.isEnabled = !t.isEnabled;
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return t.isEnabled;
  }

  public reorderTopics(subjectId: string, orderedIds: string[]) {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const t = this.topics.find((item) => item.id === id && item.subjectId === subjectId);
      if (t) t.order = idx + 1;
    });
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
  }

  public async reorderTopicsAsync(subjectId: string, orderedIds: string[]): Promise<void> {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const t = this.topics.find((item) => item.id === id && item.subjectId === subjectId);
      if (t) t.order = idx + 1;
    });
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
  }

  // ================= SUBTOPIC CRUD =================
  public getSubtopics(
    topicId?: string,
    enabledOnly: boolean = false,
    division?: string
  ): Subtopic[] {
    let result = [...this.subtopics];
    if (topicId && topicId !== 'all') {
      result = result.filter((st) => st.topicId === topicId);
    }
    if (division && division !== 'all') {
      result = result.filter((st) => st.division === division);
    }
    if (enabledOnly) {
      result = result.filter((st) => st.isEnabled);
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getSubtopicsBySubject(
    subjectId: string,
    enabledOnly: boolean = false,
    division?: string
  ): Subtopic[] {
    const topics = this.getTopics(subjectId, enabledOnly, division);
    const topicIds = topics.map((t) => t.id);
    let result = this.subtopics.filter((st) => topicIds.includes(st.topicId));
    if (enabledOnly) {
      result = result.filter((st) => st.isEnabled);
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getSubtopicById(id: string): Subtopic | undefined {
    return this.subtopics.find((st) => st.id === id);
  }

  public createSubtopic(data: {
    topicId: string;
    subjectId?: string;
    nameBn: string;
    nameEn?: string;
    descriptionBn?: string;
    division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
    partBn?: string;
  }): Subtopic {
    const snapshot = this.createSnapshot();
    const parentTopic = this.getTopicById(data.topicId);
    const subjectId = data.subjectId || parentTopic?.subjectId || 'math';
    const division = data.division || parentTopic?.division;
    const existing = this.subtopics.filter((st) => st.topicId === data.topicId);
    const maxOrder = existing.reduce((max, st) => Math.max(max, st.order || 0), 0);

    const newSubtopic: Subtopic = {
      id: `subtop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      topicId: data.topicId,
      subjectId,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn?.trim(),
      descriptionBn: data.descriptionBn?.trim(),
      order: maxOrder + 1,
      isEnabled: true,
      questionsCount: 0,
      notesCount: 0,
      classesCount: 0,
      examsCount: 0,
      division,
      partBn: data.partBn,
    };

    this.subtopics.push(newSubtopic);
    this.recalculateCounts();
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
    return newSubtopic;
  }

  public async createSubtopicAsync(data: {
    topicId: string;
    subjectId?: string;
    nameBn: string;
    nameEn?: string;
    descriptionBn?: string;
    division?: 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি' | string;
    partBn?: string;
  }): Promise<Subtopic> {
    const snapshot = this.createSnapshot();
    const parentTopic = this.getTopicById(data.topicId);
    const subjectId = data.subjectId || parentTopic?.subjectId || 'math';
    const division = data.division || parentTopic?.division;
    const existing = this.subtopics.filter((st) => st.topicId === data.topicId);
    const maxOrder = existing.reduce((max, st) => Math.max(max, st.order || 0), 0);

    const newSubtopic: Subtopic = {
      id: `subtop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      topicId: data.topicId,
      subjectId,
      nameBn: data.nameBn.trim(),
      nameEn: data.nameEn?.trim(),
      descriptionBn: data.descriptionBn?.trim(),
      order: maxOrder + 1,
      isEnabled: true,
      questionsCount: 0,
      notesCount: 0,
      classesCount: 0,
      examsCount: 0,
      division,
      partBn: data.partBn,
    };

    this.subtopics.push(newSubtopic);
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return newSubtopic;
  }

  public updateSubtopic(id: string, data: Partial<Subtopic>, skipRemote: boolean = false): Subtopic | undefined {
    const idx = this.subtopics.findIndex((st) => st.id === id);
    if (idx === -1) return undefined;
    const snapshot = this.createSnapshot();
    this.subtopics[idx] = { ...this.subtopics[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    if (!skipRemote) {
      this.persistHierarchyToBackend(snapshot).catch(() => {});
    }
    return this.subtopics[idx];
  }

  public async updateSubtopicAsync(id: string, data: Partial<Subtopic>): Promise<Subtopic> {
    const idx = this.subtopics.findIndex((st) => st.id === id);
    if (idx === -1) throw new Error('সাবটপিক খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    this.subtopics[idx] = { ...this.subtopics[idx], ...data };
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return this.subtopics.find((st) => st.id === id) || this.subtopics[idx];
  }

  public deleteSubtopic(id: string): boolean {
    const initialLen = this.subtopics.length;
    const snapshot = this.createSnapshot();
    this.subtopics = this.subtopics.filter((st) => st.id !== id);
    if (this.subtopics.length < initialLen) {
      this.recalculateCounts();
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return true;
    }
    return false;
  }

  public async deleteSubtopicAsync(id: string): Promise<boolean> {
    const initialLen = this.subtopics.length;
    const snapshot = this.createSnapshot();
    this.subtopics = this.subtopics.filter((st) => st.id !== id);
    if (this.subtopics.length >= initialLen) return false;
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return true;
  }

  public toggleSubtopicStatus(id: string): boolean {
    const st = this.subtopics.find((item) => item.id === id);
    if (st) {
      const snapshot = this.createSnapshot();
      st.isEnabled = !st.isEnabled;
      this.recalculateCounts();
      this.saveToStorage();
      this.persistHierarchyToBackend(snapshot).catch(() => {});
      return st.isEnabled;
    }
    return false;
  }

  public async toggleSubtopicStatusAsync(id: string): Promise<boolean> {
    const st = this.subtopics.find((item) => item.id === id);
    if (!st) throw new Error('সাবটপিক খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createSnapshot();
    st.isEnabled = !st.isEnabled;
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
    return st.isEnabled;
  }

  public reorderSubtopics(topicId: string, orderedIds: string[]) {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const st = this.subtopics.find((item) => item.id === id && item.topicId === topicId);
      if (st) st.order = idx + 1;
    });
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
  }

  public async reorderSubtopicsAsync(topicId: string, orderedIds: string[]): Promise<void> {
    const snapshot = this.createSnapshot();
    orderedIds.forEach((id, idx) => {
      const st = this.subtopics.find((item) => item.id === id && item.topicId === topicId);
      if (st) st.order = idx + 1;
    });
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
  }

  public updateSubtopicQuestionCount(subtopicId: string, delta: number) {
    const st = this.subtopics.find((s) => s.id === subtopicId);
    if (st) {
      st.questionsCount = Math.max(0, (st.questionsCount || 0) + delta);
      this.recalculateCounts();
      this.saveToStorage();
    }
  }

  public setSubtopicQuestionCountsFromMap(countsBySubtopic: Record<string, number>) {
    this.subtopics.forEach((st) => {
      st.questionsCount = countsBySubtopic[st.id] || 0;
    });
    this.recalculateCounts();
    this.saveToStorage();
  }

  public resetAllQuestionCounts() {
    this.subtopics.forEach((st) => {
      st.questionsCount = 0;
    });
    this.recalculateCounts();
    this.saveToStorage();
  }

  // Reset to factory defaults helper
  public resetToDefaults() {
    const snapshot = this.createSnapshot();
    this.subjects = [...initialSubjects];
    this.topics = [...initialTopics];
    this.subtopics = [...initialSubtopics];
    this.recalculateCounts();
    this.saveToStorage();
    this.persistHierarchyToBackend(snapshot).catch(() => {});
  }

  public async resetToDefaultsAsync(): Promise<void> {
    const snapshot = this.createSnapshot();
    this.subjects = [...initialSubjects];
    this.topics = [...initialTopics];
    this.subtopics = [...initialSubtopics];
    this.recalculateCounts();
    this.saveToStorage();
    await this.persistHierarchyToBackend(snapshot);
  }
}

export const hierarchyService = new HierarchyService();
