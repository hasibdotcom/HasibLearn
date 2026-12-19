import React from 'react';
import { SubjectPrepIconKey } from '../../data/subjectPrepSeed';

interface SubjectPrepBadgeIconProps {
  iconKey?: SubjectPrepIconKey | string;
  title?: string;
  className?: string;
}

const GENERIC_KEYS = new Set(['', 'books', 'bcs', 'default']);

/**
 * Resolves a meaningful domain-specific icon key from a Bengali/English title
 * whenever no specific non-generic iconKey was explicitly set.
 */
export function resolveContextualIconKey(
  title?: string,
  fallbackKey?: SubjectPrepIconKey | string
): SubjectPrepIconKey {
  const cleanFallback = String(fallbackKey || '').trim() as SubjectPrepIconKey;
  if (cleanFallback && !GENERIC_KEYS.has(cleanFallback)) {
    return cleanFallback;
  }

  const raw = String(title || '').trim();
  if (!raw) return (cleanFallback || 'books') as SubjectPrepIconKey;

  const low = raw.toLowerCase();

  // Check more specific domains before broad keywords
  if (/ইন্টারভিউ|ভাইভা|মৌখিক|ক্যারিয়ার|ক্যারিয়ার|interview|viva|\bcv\b|resume|কর্পোরেট/.test(low)) {
    return 'interview';
  }
  if (/কম্পিউটার|আইসিটি|তথ্য\s*ও\s*যোগাযোগ|তথ্য\s*প্রযুক্তি|\bict\b|computer|প্রোগ্রামিং|নেটওয়ার্ক|নেটওয়ার্ক|সফটওয়্যার|সফটওয়্যার|হার্ডওয়্যার|হার্ডওয়্যার|ইন্টারনেট|সাইবার|ডেটাবেজ|database|algorithm|কোডিং|এআই/.test(low)) {
    return 'ict';
  }
  if (/গণিত|বীজগণিত|জ্যামিতি|পাটিগণিত|ত্রিকোণমিতি|পরিমিতি|পরিসংখ্যান|লগারিদম|বিন্যাস|সমাবেশ|সমীকরণ|ভগ্নাংশ|শতকরা|math|algebra|geometry|calculus|arithmetic|trigonometry/.test(low)) {
    return 'math';
  }
  if (/ইংরেজি|english|grammar|vocabulary|spelling|idiom|phrase|tense|voice|narration|synonym|antonym|preposition|clause/.test(low)) {
    return 'english';
  }
  if (/স্বাস্থ্য|চিকিৎসা|মেডিকেল|রোগ|পুষ্টি|ওষুধ|হাসপাতাল|ডাক্তার|health|medical|disease|nutrition|anatomy/.test(low)) {
    return 'health';
  }
  if (/কৃষি|ফসল|মৃত্তিকা|মৎস্য|প্রাণিসম্পদ|সেচ|agriculture|crop|fisheries/.test(low)) {
    return 'agriculture';
  }
  if (/বিজ্ঞান|পদার্থ|রসায়ন|রসায়ন|জীববিজ্ঞান|উদ্ভিদ|প্রাণি|পরমাণু|বিদ্যুৎ|আলো|শক্তি|মহাকাশ|কোষ|ডিএনএ|ভিটামিন|science|physics|chemistry|biology|atom/.test(low)) {
    return 'science';
  }
  if (/বাংলা(?!দেশ)|ব্যাকরণ|সাহিত্য|সন্ধি|সমাস|কারক|উপসর্গ|বাগধারা|প্রত্যয়|প্রত্যয়|ধ্বনি|বর্ণ|কবিতা|উপন্যাস|নাটক|গল্প|প্রবন্ধ|কবি|রবীন্দ্রনাথ|নজরুল|bangla|bengali/.test(low)) {
    return 'bangla';
  }
  if (/আইন|বিচার|আদালত|দণ্ডবিধি|দন্ডবিধি|সংবিধান|অনুচ্ছেদ|মৌলিক অধিকার|আইনসভা|জজ|law|judicial|court|penal|constitution/.test(low)) {
    return 'judicial';
  }
  if (/অর্থনীতি|বাজেট|মুদ্রা|জিডিপি|বাণিজ্য|রাজস্ব|economy|budget|finance|gdp|trade|commerce/.test(low)) {
    return 'economy';
  }
  if (/ব্যাংক|bank|সোনালী|জনতা|অগ্রণী|রূপালী|কেন্দ্রীয় ব্যাংক|কেন্দ্রীয় ব্যাংক/.test(low)) {
    return 'bank';
  }
  if (/আন্তর্জাতিক|বিশ্ব|জাতিসংঘ|সার্ক|ন্যাটো|ওআইসি|পররাষ্ট্র|বৈশ্বিক|পৃথিবী|মহাদেশ|international|world|\bun\b|global|geopolitics/.test(low)) {
    return 'international';
  }
  if (/বাংলাদেশ|মুক্তিযুদ্ধ|স্বাধীনতা|ভাষা\s*আন্দোলন|১৯৭১|১৯৫২|বঙ্গবন্ধু|প্রশাসন|জেলা|বিভাগ|সংসদ|জাতীয়|জাতীয়|bangladesh|liberation/.test(low)) {
    return 'bangladesh';
  }
  if (/ভূগোল|পরিবেশ|জলবায়ু|জলবায়ু|দুর্যোগ|নদী|সমুদ্র|পাহাড়|পাহাড়|বন্যা|ঘূর্ণিঝড়|ঘূর্ণিঝড়|আবহাওয়া|মানচিত্র|geography|environment|climate|river|disaster/.test(low)) {
    return 'geography';
  }
  if (/নৈতিকতা|মূল্যবোধ|সুশাসন|দুর্নীতি|জবাবদিহিতা|সততা|মানবাধিকার|ethics|governance|integrity|morality/.test(low)) {
    return 'ethics';
  }
  if (/মানসিক\s*দক্ষতা|বুদ্ধিমত্তা|যুক্তি|ধাঁধা|সিরিজ|আয়না|আয়না|ঘড়ি|ঘড়ি|mental|\biq\b|reasoning|aptitude|logic|puzzle/.test(low)) {
    return 'mental';
  }
  if (/ইতিহাস|সভ্যতা|প্রাচীন|মধ্যযুগ|মুঘল|ব্রিটিশ|সুলতানি|যুদ্ধ|বিপ্লব|history|ancient|empire|civilization/.test(low)) {
    return 'history';
  }
  if (/সাম্প্রতিক|সাধারণ\s*জ্ঞান|কারেন্ট|অ্যাফেয়ার্স|অ্যাফেয়ার্স|নোবেল|পুরস্কার|খেলাধুলা|বিশ্বকাপ|অলিম্পিক|সংবাদ|আলোচিত|current|recent|affairs|\bgk\b|general knowledge|news|award|sport/.test(low)) {
    return 'gk';
  }
  if (/শিক্ষক|নিবন্ধন|এনটিআরসিএ|ntrca|প্রাইমারি|প্রাথমিক\s*শিক্ষক|পাঠদান|teacher|pedagogy/.test(low)) {
    return 'teacher';
  }
  if (/মন্ত্রণালয়|মন্ত্রণালয়|অধিদপ্তর|পরিদপ্তর|সচিবালয়|সচিবালয়|পিএসসি|\bpsc\b|ministry|সরকারি\s*চাকরি/.test(low)) {
    return 'ministry';
  }
  if (/শিক্ষা\s*অফিসার|এটিইও|ateo|উপজেলা\s*শিক্ষা/.test(low)) {
    return 'edu_officer';
  }
  if (/ভর্তি|বিশ্ববিদ্যালয়|বিশ্ববিদ্যালয়|বুয়েট|বুয়েট|গুচ্ছ|admission|university|\bdu\b|buet/.test(low)) {
    return 'admission';
  }
  if (/লিখিত|রচনা|সারাংশ|সারমর্ম|ভাবসম্প্রসারণ|অনুবাদ|পত্র|দরখাস্ত|প্রতিবেদন|essay|written|comprehension|translation/.test(low)) {
    return 'writing';
  }
  if (/মডেল\s*টেস্ট|কুইজ|মক\s*টেস্ট|প্র্যাকটিস|পরীক্ষা|\bmcq\b|quiz|model\s*test|mock/.test(low)) {
    return 'quiz';
  }
  if (/জানুয়ারি|জানুয়ারি|ফেব্রুয়ারি|ফেব্রুয়ারি|মার্চ|এপ্রিল|(?:^|[\s,–\-/(])মে(?:$|[\s,–\-/)])|জুন|জুলাই|আগস্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর|বর্ষ|সাল|তারিখ|(?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2}/.test(low)) {
    return 'calendar';
  }
  if (/বিসিএস|\bbcs\b/.test(low)) {
    return 'bcs';
  }

  return (cleanFallback || 'books') as SubjectPrepIconKey;
}

export const SubjectPrepBadgeIcon: React.FC<SubjectPrepBadgeIconProps> = ({
  iconKey = 'bcs',
  title,
  className = 'w-12 h-12',
}) => {
  const resolved = resolveContextualIconKey(title, iconKey);

  switch (resolved) {
    case 'english':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 21C10 12 18 6 28 6.5C39 7 47 13 47 23C47 34 42 46 30 48.5C18 51 9 43 9 32C9 26.5 10 24 10 21Z" fill="#E0E7FF" />
          <rect x="13" y="16" width="21" height="22" rx="4" fill="#4F46E5" stroke="#312E81" strokeWidth="1.3" />
          <text x="23.5" y="32.5" textAnchor="middle" fill="#FFFFFF" fontSize="14.5" fontWeight="900" fontFamily="system-ui, sans-serif">A</text>
          <rect x="26" y="23" width="17" height="17" rx="4" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
          <text x="34.5" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif">Z</text>
          <circle cx="39" cy="15" r="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
        </svg>
      );

    case 'science':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#CCFBF1" />
          <path d="M23 14H33M25 14V23L16 37C15 38.6 16.2 40.5 18 40.5H38C39.8 40.5 41 38.6 40 37L31 23V14" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 31.5H36.5L39.5 36.8C40.1 37.9 39.3 39.5 38 39.5H18C16.7 39.5 15.9 37.9 16.5 36.8L19.5 31.5Z" fill="#14B8A6" />
          <circle cx="24" cy="35" r="2" fill="#CCFBF1" />
          <circle cx="31.5" cy="36" r="1.5" fill="#99F6E4" />
          <circle cx="28" cy="26.5" r="1.6" fill="#0D9488" />
          <circle cx="38.5" cy="17" r="2.2" fill="#F59E0B" />
        </svg>
      );

    case 'bangla':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 19 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#FFE4E6" />
          <rect x="13" y="14" width="24" height="28" rx="4" fill="#FFFFFF" stroke="#059669" strokeWidth="1.6" />
          <rect x="13" y="14" width="24" height="6" rx="3" fill="#059669" />
          <text x="25" y="34" textAnchor="middle" fill="#BE123C" fontSize="16" fontWeight="900" fontFamily="sans-serif">ক</text>
          <path d="M32 37L43 18C44 16 42 14 40 16L30 33L29 39L32 37Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'math':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#DBEAFE" />
          <rect x="14" y="12" width="28" height="32" rx="5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.4" />
          <rect x="18" y="16" width="20" height="8" rx="2" fill="#BFDBFE" />
          <text x="28" y="22.8" textAnchor="middle" fill="#1E3A8A" fontSize="7.5" fontWeight="900" fontFamily="monospace">x²+y²</text>
          <rect x="18" y="27" width="8.5" height="6.5" rx="1.6" fill="#FFFFFF" />
          <text x="22.25" y="32.5" textAnchor="middle" fill="#2563EB" fontSize="8" fontWeight="900">+</text>
          <rect x="29.5" y="27" width="8.5" height="6.5" rx="1.6" fill="#FFFFFF" />
          <text x="33.75" y="32.5" textAnchor="middle" fill="#059669" fontSize="8" fontWeight="900">√</text>
          <rect x="18" y="35.5" width="8.5" height="5.5" rx="1.5" fill="#FDE68A" />
          <text x="22.25" y="40.2" textAnchor="middle" fill="#92400E" fontSize="7.5" fontWeight="900">π</text>
          <rect x="29.5" y="35.5" width="8.5" height="5.5" rx="1.5" fill="#34D399" />
          <text x="33.75" y="40.3" textAnchor="middle" fill="#064E3B" fontSize="7.5" fontWeight="900">=</text>
        </svg>
      );

    case 'interview':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#FEF3C7" />
          <rect x="12" y="22" width="25" height="19" rx="3.5" fill="#0F766E" stroke="#134E4A" strokeWidth="1.4" />
          <path d="M20 22V18.5C20 17.4 20.9 16.5 22 16.5H27C28.1 16.5 29 17.4 29 18.5V22" fill="none" stroke="#134E4A" strokeWidth="1.8" />
          <rect x="12" y="29" width="25" height="3" fill="#14B8A6" />
          <rect x="22.5" y="27.5" width="4" height="5.5" rx="1" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
          {/* Speech bubble + mic dot */}
          <path d="M29 12H42C43.7 12 45 13.3 45 15V22C45 23.7 43.7 25 42 25H35L31 28V25H29C27.3 25 26 23.7 26 22V15C26 13.3 27.3 12 29 12Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="32" cy="18.5" r="1.4" fill="#FFFFFF" />
          <circle cx="35.5" cy="18.5" r="1.4" fill="#FFFFFF" />
          <circle cx="39" cy="18.5" r="1.4" fill="#FFFFFF" />
        </svg>
      );

    case 'ict':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#CFFAFE" />
          <rect x="14" y="14" width="28" height="20" rx="3" fill="#0F172A" stroke="#0E7490" strokeWidth="1.6" />
          <rect x="17" y="17" width="22" height="14" rx="1.5" fill="#06B6D4" />
          <text x="28" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900" fontFamily="monospace">&lt;/&gt;</text>
          <path d="M10 35H46L43 40H13L10 35Z" fill="#0E7490" />
          <rect x="24" y="36.3" width="8" height="1.5" rx="0.7" fill="#A5F3FC" />
        </svg>
      );

    case 'bangladesh':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#DCFCE7" />
          <path d="M16 14V42" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="17" y="15" width="25" height="17" rx="2" fill="#006A4E" stroke="#064E3B" strokeWidth="1.2" />
          <circle cx="28.5" cy="23.5" r="5.5" fill="#F42A41" />
          <rect x="12.5" y="40.5" width="7" height="3" rx="1" fill="#78350F" />
        </svg>
      );

    case 'international':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#E0F2FE" />
          <circle cx="28" cy="28" r="14.5" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
          <ellipse cx="28" cy="28" rx="6.5" ry="14.5" fill="none" stroke="#E0F2FE" strokeWidth="1.4" />
          <path d="M13.5 28H42.5M16 20.5H40M16 35.5H40" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M23 18C26 19 29 22 27 25C25 27 21 26 20 23C19.5 21 21 17.5 23 18Z" fill="#34D399" />
          <path d="M33 27C35 28 38 31 36 35C34 37 30 35 30 32C30 29 31.5 26.5 33 27Z" fill="#34D399" />
        </svg>
      );

    case 'geography':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#E0F2FE" />
          <circle cx="36" cy="18" r="4" fill="#FBBF24" />
          <path d="M12 37L23 20L31 32L35 26L44 37H12Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M23 20L27 26H19L23 20Z" fill="#FFFFFF" />
          <path d="M12 37C16 35 20 39 24 37C28 35 32 39 36 37C40 35 42 36 44 37V40.5H12V37Z" fill="#0284C7" />
        </svg>
      );

    case 'ethics':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#FEF3C7" />
          <path d="M28 11L41 16V27C41 35 35.5 41 28 44C20.5 41 15 35 15 27V16L28 11Z" fill="#059669" stroke="#065F46" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M28 21.5C26 18.8 21.5 19.6 21.5 23.2C21.5 27 28 31.5 28 31.5C28 31.5 34.5 27 34.5 23.2C34.5 19.6 30 18.8 28 21.5Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'mental':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#EDE9FE" />
          <path d="M28 12C21.4 12 16 17.2 16 23.5C16 27.9 18.4 31.6 22 33.6V37H34V33.6C37.6 31.6 40 27.9 40 23.5C40 17.2 34.6 12 28 12Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
          <rect x="23" y="37" width="10" height="4" rx="1.2" fill="#7C3AED" />
          <rect x="24.5" y="41.5" width="7" height="2.5" rx="1" fill="#4C1D95" />
          <path d="M25 23L27.5 26L32 20" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'gk':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#E0F2FE" />
          <rect x="13" y="14" width="25" height="28" rx="3" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
          <rect x="17" y="18" width="17" height="7" rx="1.5" fill="#0D9488" />
          <path d="M17 29H34M17 33H29M17 37H32" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="39" cy="36" r="6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M39 33V36.5L41.5 38" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'economy':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#DCFCE7" />
          <rect x="15" y="29" width="6" height="12" rx="1.5" fill="#0D9488" />
          <rect x="25" y="23" width="6" height="18" rx="1.5" fill="#059669" />
          <rect x="35" y="16" width="6" height="25" rx="1.5" fill="#047857" />
          <path d="M14 25L24 19L30 22L41 12" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="41" cy="12" r="2.2" fill="#F59E0B" />
        </svg>
      );

    case 'health':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#FFE4E6" />
          <rect x="14" y="14" width="28" height="28" rx="7" fill="#FFFFFF" stroke="#E11D48" strokeWidth="1.6" />
          <rect x="25" y="19" width="6" height="18" rx="1.5" fill="#E11D48" />
          <rect x="19" y="25" width="18" height="6" rx="1.5" fill="#E11D48" />
        </svg>
      );

    case 'agriculture':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#ECFCCB" />
          <path d="M28 42V22" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 28C22 28 16 24 16 17C22 17 28 21 28 28Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M28 23C34 23 40 19 40 12C34 12 28 16 28 23Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.3" strokeLinejoin="round" />
          <ellipse cx="28" cy="42" rx="10" ry="2.8" fill="#854D0E" />
        </svg>
      );

    case 'history':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#FEF3C7" />
          <path d="M17 13H39M17 43H39" stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M20 13C20 22 28 24 28 28C28 32 20 34 20 43H36C36 34 28 32 28 28C28 24 36 22 36 13H20Z" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M23 41H33C33 38 30 35 28 34C26 35 23 38 23 41Z" fill="#F59E0B" />
          <path d="M24 18H32L28 23L24 18Z" fill="#F59E0B" />
        </svg>
      );

    case 'calendar':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#E0F2FE" />
          <rect x="13" y="16" width="30" height="26" rx="4.5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.6" />
          <path d="M13 20.5C13 18 15 16 17.5 16H38.5C41 16 43 18 43 20.5V24H13V20.5Z" fill="#0284C7" />
          <path d="M21 12.5V18M35 12.5V18" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="18" y="28.5" width="5" height="4.5" rx="1" fill="#0D9488" />
          <rect x="25.5" y="28.5" width="5" height="4.5" rx="1" fill="#CBD5E1" />
          <rect x="33" y="28.5" width="5" height="4.5" rx="1" fill="#CBD5E1" />
          <rect x="18" y="35" width="5" height="4" rx="1" fill="#CBD5E1" />
          <rect x="25.5" y="35" width="5" height="4" rx="1" fill="#F59E0B" />
        </svg>
      );

    case 'quiz':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#E0E7FF" />
          <rect x="15" y="13" width="26" height="31" rx="4" fill="#FFFFFF" stroke="#4338CA" strokeWidth="1.6" />
          <rect x="22" y="10" width="12" height="5" rx="2" fill="#4338CA" />
          <path d="M19.5 22L22 24.5L26 20" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M29 22.5H36.5M19.5 30H26M29 30H36.5M19.5 36.5H26M29 36.5H34" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'writing':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 18 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 9 32C9 26 10 23 10 20Z" fill="#F3E8FF" />
          <rect x="14" y="13" width="24" height="30" rx="3.5" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.5" />
          <path d="M18.5 21H33M18.5 26.5H31M18.5 32H28" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" />
          <path d="M31 35L42 20L45 22L34 37L29 39L31 35Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'teacher':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M11 19C11 11 19 6 29 7C39 8 47 13 48 22C49 32 45 45 35 48C23 51 11 45 9 34C7.5 26.5 11 22 11 19Z" fill="#E3F5E9" />
          <rect x="14" y="16" width="24" height="16" rx="3" fill="#1E7B4F" stroke="#134E32" strokeWidth="1.5" />
          <rect x="16.5" y="18.5" width="19" height="11" rx="1.5" fill="#2A9D68" />
          <path d="M20 22H31M20 26H27" stroke="#E8FFF1" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="38" cy="31" r="4.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.3" />
          <path d="M31.5 42C31.5 38.2 34.4 35.8 38 35.8C41.6 35.8 44.5 38.2 44.5 42" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M27 32L32 27" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'bank':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 21C10 12 18 7 28 7C39 7 47 13 47 23C47 34 42 46 31 48C19 50 10 43 9 32C8.5 27 10 24 10 21Z" fill="#E2F5EB" />
          <path d="M28 12L42 20H14L28 12Z" fill="#0F766E" stroke="#115E59" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="15" y="20" width="26" height="3" rx="1" fill="#14B8A6" />
          <rect x="17.5" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="26.25" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="35" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="14" y="37" width="28" height="4" rx="1.2" fill="#0F766E" />
          <circle cx="28" cy="16.5" r="1.6" fill="#FDE68A" />
        </svg>
      );

    case 'ministry':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M9 22C9 12 18 6 28 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 8.5 32C8.2 27 9 25 9 22Z" fill="#E3F4EA" />
          <path d="M28 10V15" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28 10.5H35L33.5 13H28V10.5Z" fill="#DC2626" />
          <path d="M21 20C21 16.5 24 14.5 28 14.5C32 14.5 35 16.5 35 20H21Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.3" />
          <rect x="14" y="20" width="28" height="18" rx="2" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.4" />
          <rect x="18" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="26" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="34" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="25.5" y="31.5" width="5" height="6.5" rx="0.8" fill="#0F766E" />
          <rect x="12" y="38" width="32" height="3.2" rx="1.2" fill="#115E59" />
        </svg>
      );

    case 'edu_officer':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M11 19C12 10 21 6 30 7C40 8 47 15 47 25C47 36 41 46 30 48C19 50 10 42 9 32C8.5 26 10.5 22 11 19Z" fill="#E4F5EC" />
          <path d="M28 12L40 16.5V27C40 34.5 34.8 40.5 28 43C21.2 40.5 16 34.5 16 27V16.5L28 12Z" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.6" />
          <path d="M20 22.5C22.8 21 25.5 21 28 22.8C30.5 21 33.2 21 36 22.5V33C33.2 31.6 30.5 31.6 28 33.2C25.5 31.6 22.8 31.6 20 33V22.5Z" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M28 22.8V33.2" stroke="#16A34A" strokeWidth="1.3" />
          <circle cx="28" cy="17.5" r="2" fill="#F59E0B" />
        </svg>
      );

    case 'judicial':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C11 11 19 6 29 6.5C39 7 47 14 47 24C47 35 42 46 31 48C19 50 10 43 9 32C8.5 26 9.5 23 10 20Z" fill="#E3F4EA" />
          <path d="M28 13V38" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 38H36" stroke="#1E3A8A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 18H40" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 18L12.5 28H19.5L16 18Z" stroke="#B45309" strokeWidth="1.2" fill="none" />
          <path d="M12 28C12 30.2 13.8 32 16 32C18.2 32 20 30.2 20 28H12Z" fill="#F59E0B" />
          <path d="M40 18L36.5 28H43.5L40 18Z" stroke="#B45309" strokeWidth="1.2" fill="none" />
          <path d="M36 28C36 30.2 37.8 32 40 32C42.2 32 44 30.2 44 28H36Z" fill="#F59E0B" />
          <circle cx="28" cy="13" r="2.2" fill="#F59E0B" />
        </svg>
      );

    case 'admission':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M11 20C11 11 19 6 29 7C39 8 47 14 47 24C47 35 42 46 31 48C19 50 10 42 9.5 32C9 26 11 23 11 20Z" fill="#E4F5EB" />
          <path d="M28 12L42 18.5L28 25L14 18.5L28 12Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 22V29.5C20 32.5 23.6 34.5 28 34.5C32.4 34.5 36 32.5 36 29.5V22" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" />
          <path d="M40 19.5V29" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="40" cy="30.5" r="2" fill="#F59E0B" />
          <rect x="20" y="36.5" width="16" height="4.5" rx="1.2" fill="#10B981" />
        </svg>
      );

    case 'books':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 21C10 12 18 7 28 7C39 7 47 13 47 23C47 34 42 46 31 48C19 50 10 43 9 32C8.5 27 10 24 10 21Z" fill="#E5F6EC" />
          <rect x="14" y="32" width="27" height="8" rx="2" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.2" />
          <rect x="17" y="34" width="21" height="4" rx="1" fill="#EFF6FF" />
          <rect x="16" y="23.5" width="26" height="8" rx="2" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
          <rect x="19" y="25.5" width="20" height="4" rx="1" fill="#F0FDF4" />
          <rect x="13" y="15" width="26" height="8" rx="2" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <rect x="16" y="17" width="20" height="4" rx="1" fill="#FFFBEB" />
          <path d="M33 15V26L35 24.5L37 26V15H33Z" fill="#EF4444" />
        </svg>
      );

    case 'bcs':
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M10 20C10 11 19 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9.5 43 9 32C8.7 26.5 10 23 10 20Z" fill="#E2F5EA" />
          <rect x="16" y="24" width="24" height="15" rx="2.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
          <path d="M20 29H31M20 33.5H27" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="34.5" cy="32.5" r="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
          <path d="M28 11L41 16.5L28 22L15 16.5L28 11Z" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M38.5 18V25" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="38.5" cy="25.5" r="1.4" fill="#F59E0B" />
        </svg>
      );
  }
};
