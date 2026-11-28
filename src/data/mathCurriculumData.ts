import { Topic, Subtopic } from '../types';

export const MATH_DIVISIONS = [
  { id: 'arithmetic', nameBn: 'পাটি গণিত', nameEn: 'Arithmetic', order: 1 },
  { id: 'algebra', nameBn: 'বীজগণিত', nameEn: 'Algebra', order: 2 },
  { id: 'geometry', nameBn: 'জ্যামিতি', nameEn: 'Geometry', order: 3 },
] as const;

export type MathDivisionType = 'পাটি গণিত' | 'বীজগণিত' | 'জ্যামিতি';

export interface RawMathChapter {
  id: string;
  nameBn: string;
  nameEn?: string;
  division: MathDivisionType;
  subtopics: {
    nameBn: string;
    partBn?: string;
  }[];
}

// Complete Mathematics Curriculum Source of Truth
export const mathChaptersRaw: RawMathChapter[] = [
  // ==========================================
  // ১. পাটি গণিত (22 Chapters)
  // ==========================================
  {
    id: 'top_math_ari_number',
    nameBn: 'সংখ্যা (Number)',
    nameEn: 'Number',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'বিভিন্ন ধরনের সংখ্যা' },
      { nameBn: 'মূলদ - অমূলদ ও জটিল সংখ্যা' },
      { nameBn: 'ক্রমিক ও ধারাবাহিক সংখ্যা' },
      { nameBn: 'বিভাজ্য ও ভাজক সংখ্যা বের করা' },
      { nameBn: 'সমীকরণের মাধ্যমে সংখ্যা বের করা' },
      { nameBn: 'দুই অঙ্ক বিশিষ্ট সংখ্যা' },
      { nameBn: 'সংখ্যার বিবিধ প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_unitary',
    nameBn: 'ঐকিক নিয়ম (Unitary Method)',
    nameEn: 'Unitary Method',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'ঐকিক নিয়মের সাধারণ প্রশ্ন' },
      { nameBn: 'সময় ও কাজের ঐকিক নিয়ম' },
      { nameBn: 'একটি ক্লু বাদ দিয়ে লেখার ঐকিক' },
      { nameBn: 'যাওয়া-আসা বা কমা-বাড়ার ঐকিক' },
      { nameBn: 'তিন ও চার ধাপের ঐকিক' },
      { nameBn: 'MDH Method' },
      { nameBn: 'পুরুষ-মহিলা-বালকের ঐকিক' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_lcm_hcf',
    nameBn: 'ল.সা.গু ও গ.সা.গু (L.C.M and H.C.F)',
    nameEn: 'L.C.M and H.C.F',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'গ.সা.গু সম্পর্কিত বিভিন্ন প্রশ্ন' },
      { nameBn: 'ল.সা.গু সম্পর্কিত বিভিন্ন প্রশ্ন' },
      { nameBn: 'দুটি সংখ্যার ল.সা.গু ও গ.সা.গু' },
      { nameBn: 'অনুপাতের ল.সা.গু ও গ.সা.গু' },
      { nameBn: 'ভগ্নাংশের ল.সা.গু ও গ.সা.গু' },
      { nameBn: 'দশমিকের ল.সা.গু ও গ.সা.গু' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_fraction',
    nameBn: 'ভগ্নাংশ (Fraction)',
    nameEn: 'Fraction',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'বৃহত্তম ও ক্ষুদ্রতম ভগ্নাংশ নির্ণয়' },
      { nameBn: 'ভগ্নাংশের সাধারণ প্রশ্ন' },
      { nameBn: 'ভগ্নাংশের মান বের করা' },
      { nameBn: 'ভগ্নাংশ তৈরি করা' },
      { nameBn: 'খুঁটি ও ট্যাংক সংক্রান্ত প্রশ্ন' },
      { nameBn: 'ভগ্নাংশের ভগ্নাংশ' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'ভগ্নাংশের লব ও হরের হ্রাস বৃদ্ধি' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_decimal_fraction',
    nameBn: 'দশমিক সংখ্যা ও ভগ্নাংশ (Decimal Fraction)',
    nameEn: 'Decimal Fraction',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'দশমিক সংখ্যার বড়-ছোট নির্ণয় করা' },
      { nameBn: 'দশমিক সংখ্যার যোগ এবং বিয়োগ' },
      { nameBn: 'দশমিক সংখ্যার গুণ এবং ভাগ' },
      { nameBn: 'দশমিক সংখ্যার সরল' },
      { nameBn: 'পৌনঃপুনিক দশমিক ভগ্নাংশ' },
    ],
  },
  {
    id: 'top_math_ari_simplification',
    nameBn: 'সরলীকরণ (Simplification)',
    nameEn: 'Simplification',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'যোগ এবং বিয়োগ সংক্রান্ত প্রশ্ন' },
      { nameBn: 'গুণ এবং ভাগ সংক্রান্ত প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_square_root',
    nameBn: 'বর্গ ও বর্গমূল (Square & Square root)',
    nameEn: 'Square & Square root',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'বিভিন্ন সংখ্যার বর্গ বের করা' },
      { nameBn: 'বিভিন্ন সংখ্যার বর্গমূল বের করা' },
      { nameBn: 'ঘন ও ঘনমূল সংক্রান্ত প্রশ্ন' },
      { nameBn: 'পূর্ণ বর্গ সংখ্যা তৈরি করা' },
      { nameBn: 'যত-তত আকারে থাকলে বর্গমূল বের করা' },
    ],
  },
  {
    id: 'top_math_ari_train_speed',
    nameBn: 'ট্রেন ও গতিবেগ (Train & Speed)',
    nameEn: 'Train & Speed',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'সময় বের করা' },
      { nameBn: 'ট্রেন বা সেতুর দৈর্ঘ্য বের করা' },
      { nameBn: 'গতিবেগ বের করা' },
      { nameBn: 'দুটি ট্রেন সংক্রান্ত প্রশ্ন' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_boat_stream',
    nameBn: 'নৌকা ও স্রোত (Boat and Stream)',
    nameEn: 'Boat and Stream',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'বিভিন্ন গতিবেগ বের করা' },
      { nameBn: 'গড় গতিবেগ বের করা' },
      { nameBn: 'সময় বের করা' },
      { nameBn: 'ঘণ্টার পরিবর্তে মিনিট দেয়া থাকলে' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান করা' },
    ],
  },
  {
    id: 'top_math_ari_time_distance_speed',
    nameBn: 'সময়, দূরত্ব ও গতিবেগ (Time distance & speed)',
    nameEn: 'Time distance & speed',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'গতিবেগের উপর সাধারণ কিছু প্রশ্ন' },
      { nameBn: 'সময় বের করা' },
      { nameBn: 'দূরত্ব বের করা' },
      { nameBn: 'গতিবেগ বের করা' },
      { nameBn: 'গড় গতিবেগ বের করা' },
      { nameBn: 'গতিবেগের সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'এই অধ্যায়ের উপর গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_time_work_pipes',
    nameBn: 'সময়-কাজ এবং নল-চৌবাচ্চা (Time Work & Pipes - Cistern)',
    nameEn: 'Time Work & Pipes - Cistern',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: "দু'জন কাজ করলে বা দুটি নল থাকলে" },
      { nameBn: "দু'য়ের অধিক নল থাকলে বা দু' জনের বেশি কাজ করলে" },
      { nameBn: 'পূর্ণ অংশ না থেকে ভগ্নাংশ দেয়া থাকলে' },
      { nameBn: 'একটি নল বন্ধ হয়ে গেলে বা কাজ থেকে একজন চলে গেলে' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু নিয়মের প্রশ্ন (ক.ধারণক্ষমতা, খ.দক্ষ, গ.১দিন পর পর কাজ করা, ঘ.জোড়া জোড়া কাজ করা, ঙ.পারিশ্রমিক বন্টন করা)' },
    ],
  },
  {
    id: 'top_math_ari_average',
    nameBn: 'গড় (Average)',
    nameEn: 'Average',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'গড়ের সাধারণ কিছু প্রশ্ন' },
      { nameBn: 'বিভিন্ন সংখ্যার গড়' },
      { nameBn: 'ধারাবাহিক সংখ্যার গড়' },
      { nameBn: 'ক্রিকেটের গড় সংক্রান্ত প্রশ্ন' },
      { nameBn: 'বয়সের গড় সংক্রান্ত প্রশ্ন' },
      { nameBn: 'গড়ের হ্রাস-বৃদ্ধি সংক্রান্ত প্রশ্ন' },
      { nameBn: 'একটির জায়গায় আরেকটি আসলে' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_percentage',
    nameBn: 'শতকরা (Percentage)',
    nameEn: 'Percentage',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'শতকরার ম্যাজিক টেবিল ও তার ব্যবহার' },
      { nameBn: 'শতকরার উপর সাধারণ কিছু প্রশ্ন' },
      { nameBn: 'শতকরা হার বা % বের করা' },
      { nameBn: 'শতকরা বা % এর মান বের করা' },
      { nameBn: 'শতকরার শতকরা বা দুই বার শতকরা' },
      { nameBn: 'শতকরার কম/বেশি বা ছোট/বড়' },
      { nameBn: 'মূল্য এবং খরচ সম্পর্কিত শতকরা' },
      { nameBn: 'শতকরার হ্রাস-বৃদ্ধি' },
      { nameBn: 'কমিশন সংক্রান্ত শতকরার প্রশ্ন' },
      { nameBn: 'ভোট এবং জনসংখ্যার শতকরা' },
      { nameBn: 'শতকরার সমীকরণ সংক্রান্ত প্রশ্ন' },
      { nameBn: 'পাশ বা ফেলের শতকরা' },
      { nameBn: 'দুটি ভিন্ন অংশের শতকরার একত্রে হিসেব' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_profit_loss',
    nameBn: 'লাভ-ক্ষতি (Profit and Loss)',
    nameEn: 'Profit and Loss',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'সাধারণ লাভ বা ক্ষতির প্রশ্ন' },
      { nameBn: 'লাভ বা ক্ষতির শতকরা হার বের করা' },
      { nameBn: 'লাভ বা ক্ষতির পরিমাণ বের করা' },
      { nameBn: 'ক্রয়মূল্য বা বিক্রয়মূল্য বের করা' },
      { nameBn: 'বিক্রয়মূল্য আরো কিছু বেশি হলে ক্রয়মূল্য বের করা' },
      { nameBn: 'অনুপাত এবং ভগ্নাংশ আকারে লাভ-ক্ষতি' },
      { nameBn: 'লাভ-ক্ষতির হ্রাস-বৃদ্ধি' },
      { nameBn: 'দুই ধাপে লাভ বা ক্ষতি হলে' },
      { nameBn: 'কমিশন বা ছাড় দিয়ে বিক্রি' },
      { nameBn: 'সংখ্যা জাতীয় প্রশ্নের লাভ-ক্ষতি' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'লাভ-ক্ষতির বিবিধ' },
      { nameBn: 'এই অধ্যায়ের উপর গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_interest',
    nameBn: 'সরল ও যৌগিক মুনাফা (Simple & Compound interest)',
    nameEn: 'Simple & Compound interest',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'মোট সুদ বের করা' },
      { nameBn: 'সুদাসল বের করা' },
      { nameBn: 'সুদের হার বের করা' },
      { nameBn: 'সুদের সময় বের করা' },
      { nameBn: 'সুদাসল দ্বিগুণ, তিনগুণ বা চারগুণ হলে' },
      { nameBn: 'আসল বা মূলধন বের করা' },
      { nameBn: 'ভগ্নাংশের সুদকষা' },
      { nameBn: 'সুদের হার হ্রাস বা বৃদ্ধি হলে' },
      { nameBn: 'সমীকরণের মাধ্যমে সমাধান' },
      { nameBn: 'প্রশ্নে যত-তত - যত থাকলে' },
      { nameBn: 'চক্রবৃদ্ধি বা যৌগিক মুনাফার আলোচনা' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_ratio_proportion',
    nameBn: 'অনুপাত-সমানুপাত (Ratio-Proportion)',
    nameEn: 'Ratio-Proportion',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'অনুপাতের সাধারণ প্রশ্ন' },
      { nameBn: 'সমানুপাত বের করা' },
      { nameBn: 'ভগ্নাংশ বা দশমিক সংখ্যার অনুপাত' },
      { nameBn: 'দুটি ভিন্ন অনুপাতকে ধারাবাহিক অনুপাতে সাজানো' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'কুকুর খরগোশ ও বিবিধ অনুপাত' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_alligation',
    nameBn: 'এলিগেশন (Rule of Alligation)',
    nameEn: 'Rule of Alligation',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'সাধারণ প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'গড়ের প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'সমীকরণের প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'শতকরার প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'লাভ-ক্ষতি অধ্যায়ে Alligation এর প্রয়োগ' },
      { nameBn: 'সরল মুনাফার প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'গতিবেগের প্রশ্নে Alligation এর প্রয়োগ' },
      { nameBn: 'বিবিধ প্রশ্নে Alligation এর প্রয়োগ' },
    ],
  },
  {
    id: 'top_math_ari_mixture',
    nameBn: 'মিশ্রণ (Mixture)',
    nameEn: 'Mixture',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'মিশ্রণের সাধারণ প্রশ্ন' },
      { nameBn: 'অনুপাত আকারে মিশ্রণ' },
      { nameBn: '% বা শতকরা আকারে মিশ্রণ' },
    ],
  },
  {
    id: 'top_math_ari_partnership',
    nameBn: 'অংশীদারি কারবার (Partnership)',
    nameEn: 'Partnership',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'অংশীদারির সাধারণ প্রশ্ন' },
      { nameBn: 'কিছুদিন পর কেউ যোগ দিলে বা চলে গেলে' },
      { nameBn: 'বিনিয়োগ সম্পর্কিত প্রশ্ন' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'সময় বের করা' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_ari_ages',
    nameBn: 'বয়স সংক্রান্ত সমস্যা (Problem on Ages)',
    nameEn: 'Problem on Ages',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'বয়সের উপর সাধারণ প্রশ্ন' },
      { nameBn: 'গড় সম্পর্কিত বয়সের অংক' },
      { nameBn: 'অনুপাত সম্পর্কিত বয়সের অংক' },
      { nameBn: 'দুটি ভিন্ন সময়ের অনুপাত দেয়া থাকলে' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান' },
      { nameBn: 'বয়সের বিবিধ অংক' },
    ],
  },
  {
    id: 'top_math_ari_measurement_unit',
    nameBn: 'পরিমাপ ও একক (Measurement & Unit)',
    nameEn: 'Measurement & Unit',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'দৈর্ঘ্যের পরিমাপ' },
      { nameBn: 'ক্ষেত্রফল পরিমাপ' },
      { nameBn: 'ওজনের পরিমাপ' },
      { nameBn: 'তরল পদার্থের আয়তন পরিমাপ' },
      { nameBn: 'সময় সংক্রান্ত হিসেব' },
      { nameBn: 'আন্তর্জাতিক গণনা পদ্ধতি' },
    ],
  },
  {
    id: 'top_math_ari_special_part',
    nameBn: 'Special Part',
    nameEn: 'Special Part',
    division: 'পাটি গণিত',
    subtopics: [
      { nameBn: 'রোমান সংখ্যা ও ইংরেজি বর্ণ' },
      { nameBn: 'গণিতের কাটাকাটি' },
      { nameBn: 'ভুল থেকে শিখে রাখুন' },
      { nameBn: 'শূন্য যুক্ত সংখ্যার কাটাকাটি' },
      { nameBn: 'ভগ্নাংশের কাটাকাটি' },
      { nameBn: 'দ্রুত বর্গ বের করার টেকনিক' },
    ],
  },

  // ==========================================
  // ২. বীজগণিত (16 Chapters)
  // ==========================================
  {
    id: 'top_math_alg_operations',
    nameBn: 'মান নির্ণয় ও সূত্র প্রয়োগ (Algebraic Operations)',
    nameEn: 'Algebraic Operations',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সূত্রের উপর সাধারণ প্রশ্ন' },
      { nameBn: 'মুখে মুখে মান নির্ণয়' },
      { nameBn: 'বর্গের সূত্রের প্রয়োগ' },
      { nameBn: 'পূর্ববর্গ রাশি তৈরি' },
      { nameBn: 'ঘন-এর সূত্রের প্রয়োগ' },
      { nameBn: 'তিনটি রাশির বর্গ ও ঘন সম্পর্কিত প্রশ্ন' },
      { nameBn: 'এই অধ্যায়ের সবচেয়ে গুরুত্বপূর্ণ কিছু প্রশ্ন' },
      { nameBn: 'বিবিধ প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_factorization',
    nameBn: 'উৎপাদকে বিশ্লেষণ (Factorization)',
    nameEn: 'Factorization',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সাধারণ উৎপাদকের প্রশ্ন' },
      { nameBn: 'Middle term এর মাধ্যমে উৎপাদক নির্ণয়' },
      { nameBn: 'ভাগশেষ উপপাদ্যের মাধ্যমে উৎপাদক নির্ণয়' },
      { nameBn: 'বহুপদী রাশির উৎপাদক নির্ণয়' },
      { nameBn: 'উৎপাদকের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_function',
    nameBn: 'ফাংশন (Function)',
    nameEn: 'Function',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'ফাংশনের উপর বিভিন্ন প্রশ্ন' },
      { nameBn: 'ভগ্নাংশ আকারে আসলে' },
      { nameBn: 'ফাংশনের মাধ্যমে ভাগশেষ বের করা' },
    ],
  },
  {
    id: 'top_math_alg_lcm_hcf_frac',
    nameBn: 'বীজগাণিতীক রাশির ল.সা.গু-গ.সা.গু ও ভগ্নাংশ',
    nameEn: 'Algebraic LCM, HCF & Fractions',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'ল.সা.গু নির্ণয়' },
      { nameBn: 'গ.সা.গু নির্ণয়' },
      { nameBn: 'বীজগণিতীয় ভগ্নাংশ' },
    ],
  },
  {
    id: 'top_math_alg_exponent',
    nameBn: 'সূচক (Exponent)',
    nameEn: 'Exponent',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সাধারণ সূচকের প্রশ্ন' },
      { nameBn: 'সূচকের মান নির্ণয়' },
      { nameBn: 'সূচকের সমাধান' },
      { nameBn: 'সূচকের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_logarithm',
    nameBn: 'লগারিদম (Logarithm)',
    nameEn: 'Logarithm',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'Log- সূত্র সম্পর্কিত সমস্যা' },
      { nameBn: 'Log- এর যোগ-বিয়োগ-গুণ-ভাগ' },
      { nameBn: 'Log- এর মান নির্ণয়' },
      { nameBn: 'Log- এর সমাধান' },
      { nameBn: 'Log- এর বেস পরিবর্তন' },
      { nameBn: 'Log- এর বিবিধ' },
    ],
  },
  {
    id: 'top_math_alg_series',
    nameBn: 'সমান্তর ও গুণোত্তর ধারা (Series)',
    nameEn: 'Series',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সমান্তর ধারার পদের মান বের করা' },
      { nameBn: 'সমান্তর ধারার পদের ক্রম বের করা' },
      { nameBn: 'সমান্তর ধারার পদসংখ্যা বের করা' },
      { nameBn: 'সমান্তর ধারার সমষ্টি বের করা' },
      { nameBn: 'বর্গ ও ঘন সংখ্যার সমষ্টি বের করা' },
      { nameBn: 'গুণোত্তর ধারার পদের ক্রম বের করা' },
      { nameBn: 'গুণোত্তর ধারার পদের মান বের করা' },
      { nameBn: 'গুণোত্তর ধারার পদের সমষ্টি বের করা' },
      { nameBn: 'অসীম ধারার সমষ্টি বের করা' },
      { nameBn: 'এই অধ্যায়ের গুরুত্বপূর্ণ কিছু প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_simple_equation',
    nameBn: 'সরল সমীকরণ ও প্রয়োগ (Simple Equation & Application)',
    nameEn: 'Simple Equation & Application',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সাধারণ সমীকরণের প্রশ্ন', partBn: 'Part-1 — সরল সমীকরণ' },
      { nameBn: 'সমাধান সেট বের করা', partBn: 'Part-1 — সরল সমীকরণ' },
      { nameBn: 'বর্গমূল আকারে থাকা সমীকরণ', partBn: 'Part-1 — সরল সমীকরণ' },
      { nameBn: 'সংখ্যার সমীকরণ', partBn: 'Part-2 — সমীকরণের প্রয়োগ' },
      { nameBn: 'ভগ্নাংশের সমীকরণ', partBn: 'Part-2 — সমীকরণের প্রয়োগ' },
      { nameBn: 'সমীকরণ সাজিয়ে সমাধান (গুরুত্বপূর্ণ)', partBn: 'Part-2 — সমীকরণের প্রয়োগ' },
      { nameBn: 'সমীকরণের বিবিধ', partBn: 'Part-2 — সমীকরণের প্রয়োগ' },
    ],
  },
  {
    id: 'top_math_alg_simultaneous_equation',
    nameBn: 'সরল সহ-সমীকরণ (Simultaneous Equation)',
    nameEn: 'Simultaneous Equation',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সহ-সমীকরণের সাধারণ প্রশ্ন' },
      { nameBn: 'প্রতিস্থাপন পদ্ধতিতে সমাধান' },
      { nameBn: 'অপনয়ন পদ্ধতিতে সমাধান' },
      { nameBn: 'সহ-সমীকরণের প্রয়োগ' },
    ],
  },
  {
    id: 'top_math_alg_quadratic_equation',
    nameBn: 'দ্বিঘাত সমীকরণ',
    nameEn: 'Quadratic Equation',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'দ্বিঘাত সমীকরণের উপর বিভিন্ন প্রশ্ন' },
      { nameBn: 'বিবিধ প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_set_venn',
    nameBn: 'সেট ও ভেনচিত্র (Set & Venn Diagram)',
    nameEn: 'Set & Venn Diagram',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সেটের উপর সাধারণ প্রশ্ন', partBn: 'Part-1 — সেট' },
      { nameBn: 'তালিকা পদ্ধতির সেট', partBn: 'Part-1 — সেট' },
      { nameBn: 'সেট গঠন পদ্ধতি', partBn: 'Part-1 — সেট' },
      { nameBn: 'উপসেট সংখ্যা নির্ণয়', partBn: 'Part-1 — সেট' },
      { nameBn: 'সংযোগ সেট ও ছেদ সেট', partBn: 'Part-1 — সেট' },
      { nameBn: 'সেট এর বিবিধ প্রশ্ন', partBn: 'Part-1 — সেট' },
      { nameBn: 'ভেনচিত্রের সূত্র ও প্রয়োগ', partBn: 'Part-2 — ভেনচিত্র' },
      { nameBn: "(A∪B)' বা কোনটিই নয় বের করা", partBn: 'Part-2 — ভেনচিত্র' },
      { nameBn: '(A∩B) বা উভয়টিই বের করা', partBn: 'Part-2 — ভেনচিত্র' },
      { nameBn: 'U সর্বমোট সংখ্যা বের করা', partBn: 'Part-2 — ভেনচিত্র' },
      { nameBn: 'উভয়টি করে বা করে না এরকম কেউ না থাকলে', partBn: 'Part-2 — ভেনচিত্র' },
      { nameBn: 'তিনটি বৃত্ত সম্পর্কিত ভেনচিত্রের প্রশ্ন', partBn: 'Part-2 — ভেনচিত্র' },
    ],
  },
  {
    id: 'top_math_alg_permutation',
    nameBn: 'বিন্যাস (Permutation)',
    nameEn: 'Permutation',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'বিন্যাসের গুণন বিধি' },
      { nameBn: 'বিন্যাসের সাধারণ প্রশ্ন' },
      { nameBn: 'ভিন্ন ভিন্ন উপাদানের বিন্যাস' },
      { nameBn: 'একই উপাদান পুনরাবৃত্তি হলে বিন্যাস' },
      { nameBn: 'কিছু উপাদান একত্রে রেখে বা না রেখে বিন্যাস' },
      { nameBn: 'বিভিন্ন শর্ত প্রয়োগে বিন্যাস' },
      { nameBn: 'বিভিন্ন সংখ্যা গঠন' },
      { nameBn: 'বৃত্তাকার বা চক্রাকার বিন্যাস' },
      { nameBn: 'বিন্যাসের বিবিধ' },
    ],
  },
  {
    id: 'top_math_alg_combination',
    nameBn: 'সমাবেশ (Combination)',
    nameEn: 'Combination',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সমাবেশের সাধারণ প্রশ্ন' },
      { nameBn: 'করমর্দন ও খেলার সংখ্যা বের করা' },
      { nameBn: 'কমিটি বা দল গঠন করা' },
      { nameBn: 'নির্দিষ্ট ব্যক্তি বা বস্তুকে রেখে সমাবেশ' },
      { nameBn: 'শব্দের বর্ণ থেকে কিছু বর্ণ বাছাই করা' },
      { nameBn: 'যানবাহনে যাতায়াতের উপায়' },
      { nameBn: 'কর্ণ, ত্রিভুজ ও চতুর্ভুজ সংখ্যা বের করা' },
      { nameBn: 'বিন্যাস ও সমাবেশের মিশ্র সমস্যা' },
      { nameBn: 'সমাবেশের বিবিধ প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_alg_probability',
    nameBn: 'সম্ভাব্যতা (Probability)',
    nameEn: 'Probability',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'সম্ভাব্যতার সাধারণ প্রশ্ন' },
      { nameBn: 'মুদ্রা সংক্রান্ত সম্ভাব্যতার প্রশ্ন' },
      { nameBn: 'ছক্কা সংক্রান্ত সম্ভাব্যতার প্রশ্ন' },
      { nameBn: 'তাস সংক্রান্ত সম্ভাব্যতার প্রশ্ন' },
      { nameBn: 'বল সংক্রান্ত সম্ভাব্যতার প্রশ্ন' },
      { nameBn: 'সংখ্যা সংক্রান্ত সম্ভাব্যতার প্রশ্ন' },
      { nameBn: 'সমাবেশের সূত্রের মাধ্যমে সম্ভাব্যতা নির্ণয়' },
      { nameBn: 'সম্ভাব্যতার সূত্র প্রয়োগে সমাধান' },
    ],
  },
  {
    id: 'top_math_alg_inequality',
    nameBn: 'অসমতা (Inequality)',
    nameEn: 'Inequality',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'অসমতার সাধারণ প্রশ্ন' },
      { nameBn: 'অসমতার ধনাত্মক অথবা ঋণাত্মক' },
      { nameBn: 'ভগ্নাংশের অসমতা' },
      { nameBn: 'অসমতার সমাধান' },
      { nameBn: 'দ্বিঘাত অসমতা' },
      { nameBn: 'অসমতার বিবিধ' },
    ],
  },
  {
    id: 'top_math_alg_statistics',
    nameBn: 'পরিসংখ্যান (Statistics)',
    nameEn: 'Statistics',
    division: 'বীজগণিত',
    subtopics: [
      { nameBn: 'গড়, মধ্যক ও প্রচুরক নির্ণয়' },
      { nameBn: 'বিস্তার পরিমাপ ও পরিসর' },
      { nameBn: 'গণসংখ্যা নিবেশন সারণি ও পাইচিত্র' },
      { nameBn: 'গড় ব্যবধান ও পরিমিত ব্যবধান' },
      { nameBn: 'পরিসংখ্যানের সাধারণ ও বিবিধ সমস্যা' },
    ],
  },

  // ==========================================
  // ৩. জ্যামিতি (10 Chapters)
  // ==========================================
  {
    id: 'top_math_geo_line_angle',
    nameBn: 'রেখা ও কোণ (Line & Angle)',
    nameEn: 'Line & Angle',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'রেখা, রেখাংশ ও রশ্মির বৈশিষ্ট্য' },
      { nameBn: 'সন্নিহিত, পূরক ও সম্পূরক কোণ' },
      { nameBn: 'বিপ্রতীপ কোণ ও একান্তর-অনুরূপ কোণ' },
      { nameBn: 'সমান্তরাল রেখা ও ছেদক সংক্রান্ত কোণ' },
      { nameBn: 'কোণের পরিমাপ ও বিবিধ সমস্যা' },
    ],
  },
  {
    id: 'top_math_geo_triangle',
    nameBn: 'ত্রিভুজ (Triangle)',
    nameEn: 'Triangle',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'ত্রিভুজের গুরুত্বপূর্ণ অনুসিদ্ধান্ত' },
      { nameBn: 'ত্রিভুজের উপর সাধারণ প্রশ্ন' },
      { nameBn: 'সমকোণী ত্রিভুজ সংক্রান্ত সমস্যা' },
      { nameBn: 'সমবাহু ত্রিভুজ সংক্রান্ত সমস্যা' },
      { nameBn: 'সমদ্বিবাহু ত্রিভুজ সংক্রান্ত সমস্যা' },
      { nameBn: 'বিষমবাহু ত্রিভুজ সংক্রান্ত সমস্যা' },
      { nameBn: 'ত্রিভুজের অংকে ত্রিকোণমিতির প্রয়োগ' },
    ],
  },
  {
    id: 'top_math_geo_quadrilateral',
    nameBn: 'চতুর্ভুজ (Quadrilateral)',
    nameEn: 'Quadrilateral',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'আয়তক্ষেত্র সম্পর্কিত আলোচনা' },
      { nameBn: 'বর্গ সম্পর্কিত আলোচনা ও প্রশ্ন' },
      { nameBn: 'বর্গক্ষেত্র এবং আয়তক্ষেত্রের হ্রাস-বৃদ্ধি' },
      { nameBn: 'রম্বস সম্পর্কিত আলোচনা' },
      { nameBn: 'সামান্তরিক সম্পর্কিত আলোচনা' },
      { nameBn: 'ট্রাপিজিয়াম সম্পর্কিত আলোচনা' },
    ],
  },
  {
    id: 'top_math_geo_polygon',
    nameBn: 'বহুভুজ (Polygon)',
    nameEn: 'Polygon',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'বহিঃস্থ এবং অন্তঃস্থ কোণের পরিমাপ নির্ণয়' },
      { nameBn: 'বাহুর সংখ্যা নির্ণয়' },
      { nameBn: 'অন্তঃকোণ গুলোর সমষ্টি বের করা' },
    ],
  },
  {
    id: 'top_math_geo_circle',
    nameBn: 'বৃত্ত (Circle)',
    nameEn: 'Circle',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'বৃত্ত সম্পর্কিত বিভিন্ন অনুসিদ্ধান্ত' },
      { nameBn: 'বৃত্তের উপর সাধারণ প্রশ্ন' },
      { nameBn: 'বৃত্তের ব্যাস ও ব্যাসার্ধ হ্রাস-বৃদ্ধি' },
      { nameBn: 'পরিধি ও ক্ষেত্রফল নির্ণয় সম্পর্কিত প্রশ্ন' },
      { nameBn: 'বৃত্তের ভেতরে কোন চিত্র অন্তর্লিখিত হলে' },
      { nameBn: 'বৃত্তচাপ সম্পর্কিত বিভিন্ন প্রশ্ন' },
      { nameBn: 'চাকা সম্পর্কিত বিভিন্ন প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_geo_solid_geometry',
    nameBn: 'ঘন জ্যামিতি (Solid Geometry)',
    nameEn: 'Solid Geometry',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'ঘনক সম্পর্কিত প্রশ্ন' },
      { nameBn: 'ঘনবস্তু সম্পর্কিত প্রশ্ন' },
      { nameBn: 'বেলন সম্পর্কিত প্রশ্ন' },
      { nameBn: 'কোণক সম্পর্কিত প্রশ্ন' },
      { nameBn: 'গোলক সম্পর্কিত প্রশ্ন' },
      { nameBn: 'চৌবাচ্চার ধারণ ক্ষমতা সম্পর্কিত প্রশ্ন' },
    ],
  },
  {
    id: 'top_math_geo_cartesian_geometry',
    nameBn: 'স্থানাঙ্ক জ্যামিতি (Curtasian Geometry)',
    nameEn: 'Cartesian Geometry',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'বিন্দুর স্থানাঙ্ক ব্যবস্থা' },
      { nameBn: 'দুইটি নির্দিষ্ট বিন্দুর দূরত্ব নির্ণয়' },
      { nameBn: 'ঢাল' },
      { nameBn: 'দুটি রেখা সমান্তরাল ও লম্ব হওয়ার শর্ত' },
      { nameBn: 'সরলরেখা সমীকরণ নির্ণয়' },
      { nameBn: 'ত্রিভুজের ক্ষেত্রফল ও ৩টি বিন্দু সমরেখ হওয়ার শর্ত' },
      { nameBn: 'সরলরেখার উপর বিন্দু সংক্রান্ত' },
      { nameBn: 'দুটি সরলরেখার ছেদবিন্দু নির্ণয়' },
      { nameBn: 'তিনটি সরলরেখা দ্বারা আবদ্ধ ত্রিভুজের প্রকৃতি' },
      { nameBn: 'বিভিন্ন সমীকরণ যাচাই' },
      { nameBn: 'বিবিধ' },
    ],
  },
  {
    id: 'top_math_geo_trigonometry',
    nameBn: 'ত্রিকোণমিতি (Trigonometry)',
    nameEn: 'Trigonometry',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'ত্রিকোণমিতির সাধারণ প্রশ্ন' },
      { nameBn: '৯০° অপেক্ষা বড় ত্রিকোণমিতির অনুপাত' },
      { nameBn: 'পিথাগোরাসের সূত্রের প্রয়োগ' },
      { nameBn: 'উচ্চতা বের কর' },
      { nameBn: 'অতিভুজের দৈর্ঘ্য নির্ণয়' },
      { nameBn: 'ভূমির দৈর্ঘ্য বের করা' },
      { nameBn: 'কোণের পরিমাণ বের করা' },
    ],
  },
  {
    id: 'top_math_geo_mensuration',
    nameBn: 'পরিমিতি (Mensuration)',
    nameEn: 'Mensuration',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: 'ভেতরে বা বাইরে রাস্তা সংক্রান্ত প্রশ্ন' },
      { nameBn: 'বর্গ এবং আয়তক্ষেত্র সম্পর্কিত প্রশ্ন' },
      { nameBn: 'সামান্তরিক, রম্বস ও ট্রাপিজিয়াম সম্পর্কিত প্রশ্ন' },
      { nameBn: 'খরচ সংক্রান্ত বিভিন্ন প্রশ্ন' },
      { nameBn: 'বৃত্ত সম্পর্কিত বিভিন্ন প্রশ্ন' },
      { nameBn: 'ঘন জ্যামিতি সম্পর্কিত প্রশ্ন' },
      { nameBn: 'ইট বা টাইলসের সংখ্যা বের করা' },
    ],
  },
  {
    id: 'top_math_geo_bcs_previous',
    nameBn: 'বিগত বিসিএস-প্রিলি পরীক্ষার প্রশ্ন এবং উত্তর',
    nameEn: 'Previous BCS Preli Questions & Answers',
    division: 'জ্যামিতি',
    subtopics: [
      { nameBn: '৪৬তম ও ৪৫তম বিসিএস প্রিলিমিনারি গণিত প্রশ্ন ও সমাধান' },
      { nameBn: '৪৪তম ও ৪৩তম বিসিএস প্রিলিমিনারি গণিত প্রশ্ন ও সমাধান' },
      { nameBn: '৪২তম ও ৪১তম বিসিএস প্রিলিমিনারি গণিত প্রশ্ন ও সমাধান' },
      { nameBn: '৪০তম ও ৩৮তম বিসিএস প্রিলিমিনারি গণিত প্রশ্ন ও সমাধান' },
      { nameBn: '৩৭তম থেকে ৩৫তম বিসিএস প্রিলিমিনারি গণিত প্রশ্ন ও সমাধান' },
      { nameBn: '৩৪তম থেকে ১০ম বিসিএস প্রিলিমিনারি গণিত বাছাইকৃত প্রশ্নব্যাংক' },
    ],
  },
];

// Helper to generate Topics and Subtopics structured array for hierarchyService
export function generateMathTopicsAndSubtopics(): {
  topics: Topic[];
  subtopics: Subtopic[];
} {
  const topics: Topic[] = [];
  const subtopics: Subtopic[] = [];

  mathChaptersRaw.forEach((ch, chIdx) => {
    const topicId = ch.id;
    const subtopicsCount = ch.subtopics.length;

    topics.push({
      id: topicId,
      subjectId: 'math',
      nameBn: ch.nameBn,
      nameEn: ch.nameEn || '',
      descriptionBn: `${ch.division} - ${ch.nameBn} অধ্যায় ও গুরুত্বপূর্ণ প্রশ্নব্যাংক`,
      order: chIdx + 1,
      isEnabled: true,
      subtopicsCount,
      questionsCount: subtopicsCount * 15,
      division: ch.division,
      branchBn: ch.division,
    });

    ch.subtopics.forEach((sub, subIdx) => {
      // Deterministic clean subtopic ID
      const safeSuffix = sub.nameBn
        .replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '_')
        .replace(/_+/g, '_')
        .substring(0, 30);
      const subtopicId = `sub_${topicId}_${subIdx + 1}`;

      subtopics.push({
        id: subtopicId,
        topicId: topicId,
        subjectId: 'math',
        nameBn: sub.nameBn,
        nameEn: '',
        descriptionBn: sub.partBn ? `${sub.partBn} — ${sub.nameBn}` : sub.nameBn,
        order: subIdx + 1,
        isEnabled: true,
        questionsCount: 15,
        notesCount: 1,
        classesCount: 1,
        examsCount: 1,
        partBn: sub.partBn,
        division: ch.division,
      });
    });
  });

  return { topics, subtopics };
}
