/**
 * server/bcsCrossAppSync.ts
 *
 * Strictly accurate, idempotent cross-app BCS question router & multi-exam reference tagger.
 * - Reads ONLY real verified questions from `bcs_prev_*` formats.
 * - Merges exact-duplicate questions across exams (same normalized stem + sorted normalized options)
 *   so every question carries ALL appearing exam references in `examAppearances`, `examNamesBn`,
 *   and `examSourceBn` without duplicating questions.
 * - Routes every question strictly to its matching topic/chapter across:
 *     1. `bcs_subj_gk` (`সাধারণ জ্ঞান` = Bangladesh + International)
 *     2. `sp_<subj>_exam_bcs` (`বিষয়ভিত্তিক প্রস্তুতি → পরীক্ষা ভিত্তিক → বিসিএস প্রিলিমিনারি`)
 *     3. `sp_<subj>_year_*` (`বিষয়ভিত্তিক প্রস্তুতি → অধ্যায় ভিত্তিক`), including new clean chapters
 *        for `sp_gk` and `sp_mental`
 *     4. `sp_law_exam_bcs` (STRICTLY verified constitution/act/ordinance/court questions only)
 *     5. `sf_special_*` & `sf_chap_*` (`স্পেশাল ফিচার` matching subjects & chapters)
 *     6. `fmt_f6_confusion` (`অনলাইন স্টাডি রুম → কনফিউশন প্রশ্নোত্তর` — strictly unkeyed/ambiguous
 *        questions with `correctIndex === -1`)
 * - Preserves manually added admin questions (only updates deterministic `xapp_*` entries).
 * - Preserves ZERO explanations/shortcuts/citations and `negativeMarks: 0.25`.
 */

const BN_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

function normText(input: unknown): string {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => BN_DIGITS[d] || d)
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\s।,.?!:;“”"'’‘\-–—()\[\]{}]+/g, '')
    .trim();
}

function getExactDupKey(q: any): string {
  const stem = normText(q?.questionBn || q?.questionText || '');
  if (!stem) return `id:${q?.id || ''}`;
  const opts = Array.isArray(q?.optionsBn) ? q.optionsBn : [];
  const sig = opts.map(normText).filter(Boolean).sort().join('|');
  return sig ? `${stem}||${sig}` : stem;
}

type CoreTopic =
  | 'bangla'
  | 'english'
  | 'bangladesh'
  | 'international'
  | 'geography'
  | 'science'
  | 'ict'
  | 'math'
  | 'mental'
  | 'ethics';

const LABEL_TO_TOPIC: Record<string, CoreTopic> = {
  'বাংলা ভাষা ও সাহিত্য': 'bangla',
  'English Language and Literature': 'english',
  'বাংলাদেশ বিষয়াবলি': 'bangladesh',
  'বাংলাদেশ বিষয়াবলি': 'bangladesh',
  'আন্তর্জাতিক বিষয়াবলি': 'international',
  'আন্তর্জাতিক বিষয়াবলি': 'international',
  'ভূগোল ও পরিবেশ': 'geography',
  'ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা': 'geography',
  'সাধারণ বিজ্ঞান': 'science',
  'কম্পিউটার ও তথ্য প্রযুক্তি': 'ict',
  'গাণিতিক যুক্তি': 'math',
  'মানসিক দক্ষতা': 'mental',
  'নৈতিকতা-মূল্যবোধ': 'ethics',
  'নৈতিকতা, মূল্যবোধ ও সুশাসন': 'ethics',
};

function detectCoreTopic(q: any): CoreTopic | null {
  const tags: string[] = Array.isArray(q?.tags) ? q.tags : [];
  for (let i = tags.length - 1; i >= 0; i--) {
    const t = String(tags[i] || '').trim();
    if (LABEL_TO_TOPIC[t]) return LABEL_TO_TOPIC[t];
  }
  return null;
}

function extractExamYear(fmt: any): string {
  const sub = String(fmt?.subtitleBn || fmt?.metadata?.examDate || '');
  const m = sub.match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : '';
}

function hasAny(text: string, re: RegExp): boolean {
  return re.test(text);
}

// High-precision chapter classifiers (return format ID or null)
function classifyBanglaChapter(text: string): string {
  if (
    hasAny(
      text,
      /চর্যাপদ|শ্রীকৃষ্ণকীর্তন|লুইপা|কাহ্নপা|ভুসুকুপা|শবরপা|কুক্কুরীপা|শূন্যপুরাণ|রামাই\s*পণ্ডিত|হলায়ুধ|প্রাচীন\s*যুগ|সহজযানী|বজ্রযানী|সন্ধ্যা\s*ভাষা|দোহা|বড়ু\s*চণ্ডীদাস/
    )
  ) {
    return 'sp_bangla_year_ancient';
  }
  if (
    hasAny(
      text,
      /মঙ্গলকাব্য|চণ্ডীমঙ্গল|মনসামঙ্গল|অন্নদামঙ্গল|বৈষ্ণব|ব্রজবুলি|আলাওল|পদ্মাবতী|নূরনামা|নুরনামা|ইউসুফ|জুলেখা|দৌলত\s*উজির|সাবিরিদ|জৈনুদ্দিন|রসুল\s*বিজয়|গীতগোবিন্দ|জয়দেব|যশোরাজ|চৈতন্য|রোসাঙ্গ|আরাকান|ময়মনসিংহ\s*গীতিকা|মধ্যযুগ|পুথি|পুঁথি|সৈয়দ\s*সুলতান|সৈয়দ\s*নূরুদ্দীন|কাঁকিল্যা|মুকুন্দরাম|ভারতচন্দ্র|বিজয়গুপ্ত/
    )
  ) {
    return 'sp_bangla_year_medieval';
  }
  if (
    hasAny(
      text,
      /ধ্বনি|বর্ণ|স্বরবর্ণ|ব্যঞ্জনবর্ণ|স্বরধ্বনি|ব্যঞ্জনধ্বনি|যৌগিক\s*স্বর|অক্ষর|মুক্তাক্ষর|বদ্ধাক্ষর|বানান|সন্ধি|সমাস|প্রত্যয়|উপসর্গ|অনুসর্গ|কারক|বিভক্তি|পদ\b|অব্যয়|সর্বনাম|বিশেষ্য|বিশেষণ|ক্রিয়া|বাচ্য|বচন|লিঙ্গ|বাক্য|বাগধারা|বিপরীত|সমার্থক|সমার্থ\b|প্রতিশব্দ|পারিভাষিক|পরিভাষা|এক\s*কথায়|বিরাম|যতি|ণ-ত্ব|ষ-ত্ব|নত্ব|ষত্ব|শব্দ\b|ব্যাকরণ|তৎসম|তদ্ভব|দেশি|বিদেশি|গ্রিক|ফারসি|আরবি|পর্তুগিজ|যৌগিক\s*শব্দ|যোগরূঢ়|যোগরুঢ়|রূঢ়ি|প্রমিত|কৃদন্ত|তদ্ধিত|উপপদ|প্রবাদ|উচ্চারণ|ছন্দ|অমিত্রাক্ষর|অলংকার|পদাশ্রিত|দ্বিরুক্ত|ভাষা\s*চিন্তার|ভাষা\s*আন্দোলন\s*নয়|উক্তিটি\s*কোন\s*ভাষা|সংস্কৃত\s*শব্দ|প্রত্যয়-সাধিত|সন্ধিবিচ্ছেদ|বিপরীতার্থক|ধ্বনিতত্ত্ব|ধ্বনিবিজ্ঞান|pedagogy/i
    )
  ) {
    return 'sp_bangla_year_grammar';
  }
  return 'sp_bangla_year_modern';
}

function classifyEnglishChapter(text: string): string {
  if (
    hasAny(
      text,
      /\b(novel|poem|poet|poetry|play|drama|dramatist|tragedy|comedy|sonnet|stanza|shakespeare|shakespearean|orwell|wordsworth|tennyson|shelley|keats|byron|dickens|austen|hardy|bronte|arnold|coleridge|marvell|donne|milton|pope|chaucer|yeats|eliot|frost|hemingway|joyce|shaw|woolf|protagonist|character|author|wrote|written by|composed by|victorian|romantic|elizabethan|jacobean|renaissance|metaphysical|augustan|epic|ballad|ode|elegy|lyric|satire|allegory|metaphor|simile|irony|oxymoron|literary|desdemona|elizabeth bennett|ozymandias|ulysses|don juan|clym yeobringht|clym yeobright|to his coy mistress|black death|wuthering heights|hamlet|macbeth|othello|king lear|pride and prejudice|jane eyre|tempest|merchant of venice|faust|paradise lost|waste land|animal farm|1984)\b/i
    )
  ) {
    return 'sp_english_year_literature15';
  }
  if (
    hasAny(
      text,
      /\b(correct sentence|identify the correct|choose the correct|grammatically correct|incorrect sentence|which sentence is correct)\b/i
    )
  ) {
    return 'sp_english_year_corrections5';
  }
  if (
    hasAny(
      text,
      /\b(synonym|synonyms|antonym|antonyms|meaning of|means\b|idiom|phrase|spelt|spelling|correctly spelt|vocabulary|one word|prefix|suffix|plural|singular|masculine|feminine|proverb|expression|meteorology|millennium|adieu|achilles|arrogant|altitude|choir|acme|related to)\b/i
    )
  ) {
    return 'sp_english_year_words10';
  }
  return 'sp_english_year_grammar5';
}

function classifyMathChapter(text: string): string {
  if (hasAny(text, /\\log|\\ln|লগারিদম|সূচক|ধারা|সমান্তর|গুণোত্তর|পঞ্চম\s*পদ|তম\s*পদ|সমষ্টি|অনুক্রম|2\^\{?x|4\^\{?x|3\^\{?x/)) {
    return 'sp_math_year_log_series';
  }
  if (hasAny(text, /সম্ভাবনা|সম্ভাব্যতা|বিন্যাস|সমাবেশ|ফ্যাক্টরিয়াল|অংকগুলি|অঙ্কগুলি|গঠন\s*করা\s*যাবে|সাজানো|ছক্কা|মুদ্রা|ক্রিকেট\s*টিম/)) {
    return 'sp_math_year_probability';
  }
  if (hasAny(text, /\\sin|\\cos|\\tan|\\cot|\\sec|\\csc|\\theta|ত্রিকোণমিতি|পরিমিতি|বৃত্তচাপ|রেডিয়ান|উন্নতি\s*কোণ|অবনতি\s*কোণ|উচ্চতা\s*ও\s*দূরত্ব/)) {
    return 'sp_math_year_trig';
  }
  if (
    hasAny(
      text,
      /ত্রিভুজ|চতুর্ভুজ|বর্গক্ষেত্র|আয়তক্ষেত্র|আয়তাকার|রম্বস|ট্রাপিজিয়াম|সামান্তরিক|বৃত্ত|ব্যাস|ব্যাসার্ধ|জ্যা|স্পর্শক|কোণ|সরলরেখা|স্থানাঙ্ক|বাহু|কর্ণ|বহুভুজ|ঘনক|সিলিন্ডার|গোলক|ক্ষেত্রফল|পরিসীমা|আয়তন|সমকোণী|পীথাগোরাস|পিথাগোরাস/
    )
  ) {
    return 'sp_math_year_geometry';
  }
  if (
    hasAny(
      text,
      /শতকরা|\\%|লাভ|ক্ষতি|সুদ|মুনাফা|আসল|বেতন|বয়স|গড়|কাজ\s*কর|সময়|গতি|ট্রেন|নৌকা|স্রোত|মিশ্রণ|মৌলিক\s*সংখ্যা|ভগ্নাংশ|দশমিক|টাকা|দাম|বিক্রি|ক্রয়|লভ্যাংশ|জনসংখ্যা|বর্গমূল|ভাগশেষ|বিভাজ্য|অনুপাত\s*নয়|পূর্ণসংখ্যা|ধারাবাহিক/
    )
  ) {
    return 'sp_math_year_arithmetic';
  }
  return 'sp_math_year_algebra';
}

function classifyBdChapter(text: string): string {
  if (
    hasAny(
      text,
      /সংবিধান|অনুচ্ছেদ|তফসিল|সংশোধনী|মৌলিক\s*অধিকার|নাগরিকত্ব|ন্যায়পাল|কোর্ট\s*অব\s*রেকর্ড|নির্বাচন\s*কমিশন|রিট|অধ্যাদেশ|পারিবারিক\s*আদালত|আইন\b|সুপ্রিম|সুপ্রীম|হাইকোর্ট|হাই\s*কোর্ট|বিচার\s*বিভাগ|অ্যাটর্নি/
    )
  ) {
    return 'sp_bd_year_constitution';
  }
  if (
    hasAny(
      text,
      /সংসদ|রাষ্ট্রপতি|প্রধানমন্ত্রী|স্পিকার|স্পীকার|মন্ত্রিসভা|সরকার\s*ব্যবস্থা|সরকারি\s*কর্ম\s*কমিশন|সরকারী\s*কর্ম\s*কমিশন|স্থানীয়\s*সরকার|উপজেলা|পৌরসভা|সিটি\s*কর্পোরেশন|মন্ত্রণালয়|প্রশাসন|সচিবালয়|নির্বাহী|আইনসভা|চীফ\s*হুইপ/
    )
  ) {
    return 'sp_bd_year_govt';
  }
  if (
    hasAny(
      text,
      /অর্থনীতি|বাজেট|জিডিপি|GDP|ব্যাংক|মুদ্রা|কর\b|ট্যাক্স|ভ্যাট|e-?\s*tin|রেমিট্যান্স|রপ্তানি|আমদানি|পঞ্চবার্ষিকী|দারিদ্র্য|মুদ্রাস্ফীতি|মানি\s*লন্ডারিং|শেয়ার|ঋণ|রাজস্ব|অর্থনৈতিক/i
    )
  ) {
    return 'sp_bd_year_economy';
  }
  if (
    hasAny(
      text,
      /শিল্প|বাণিজ্য|গার্মেন্টস|পোশাক|বস্ত্র|সার\b|ইউরিয়া|চিনি|কাগজ|সিমেন্ট|বিসিক|ইপিজেড|বিজিএমইএ|ভৌগলিক\s*নির্দেশক|ভৌগোলিক\s*নির্দেশক|\bGI\b/i
    )
  ) {
    return 'sp_bd_year_industry';
  }
  if (
    hasAny(
      text,
      /কৃষি|ধান|গম|পাট|চা\b|ফসল|মাটি|সেচ|মৎস্য|মাছ|ইলিশ|পশু|বন\s*গবেষণা|গবাদি|বৃক্ষ|ফল|আলু|বীজ/
    )
  ) {
    return 'sp_bd_year_agri';
  }
  if (
    hasAny(
      text,
      /জনসংখ্যা|জনশুমারি|আদমশুমারি|নৃ-গোষ্ঠী|নৃগোষ্ঠী|উপজাতি|মনিপুরী|চাকমা|মারমা|সাঁওতাল|গারো|খাসিয়া|রাখাইন|মুরং|সাক্ষরতা|জন্মহার|মৃত্যুহার|ঘনত্ব|অভিবাসন/
    )
  ) {
    return 'sp_bd_year_population';
  }
  if (
    hasAny(
      text,
      /জাতিসংঘ|কূটনীতি|কূটনৈতিক|ডিপ্লোমেটিক|পররাষ্ট্র|আন্তর্জাতিক|চুক্তি|সীমান্ত|রোহিঙ্গা|শান্তিরক্ষী|দূতাবাস|marine\s*protected|সমুদ্রসীমা|ভারত-বাংলাদেশ/i
    )
  ) {
    return 'sp_bd_year_global';
  }
  return 'sp_bd_year_national';
}

function classifyIntlChapter(text: string): string {
  if (
    hasAny(
      text,
      /জাতিসংঘ|UN\b|UNESCO|WHO|ILO|IMF|WTO|SAARC|NATO|EU\b|ইউরোপীয়|ASEAN|BIMSTEC|BRICS|G-?20|G-?7|OIC|ECB|সদর\s*দপ্তর|সদস্য|TIFA|IRRI|আন্তর্জাতিক\s*ধান|ইউনিসেফ|বিশ্বব্যাংক|সদর\s*দফতর|কেন্দ্রীয়\s*ব্যাংক/i
    )
  ) {
    return 'sp_intl_year_orgs_4';
  }
  if (
    hasAny(
      text,
      /পরিবেশ|জলবায়ু|কার্বন|COP\b|গ্রিনহাউস|গ্রিন\s*হাউস|প্যারিস\s*চুক্তি|ওজোন|কিয়োটো|দূষণ|সমুদ্র|মহাসাগর|ট্রেঞ্চ|মরুভূমি|ডিজার্ট|প্রণালী|হ্রদ|দ্বীপ|মহাদেশ|উপত্যকা|বন্দর|elephant\s*pass|পাস\b/i
    )
  ) {
    return 'sp_intl_year_env_4';
  }
  if (
    hasAny(
      text,
      /যুদ্ধ|নিরাপত্তা|পারমাণবিক|অস্ত্র|ক্ষেপণাস্ত্র|সামরিক|সীমান্ত|বিরোধ|সংঘাত|সন্ত্রাস|গোয়েন্দা|সাইবার|প্রতিরক্ষা|জোট|বেল্ট\s*অ্যান্ড\s*রোড|সিকিম|ট্রাম্প|প্রেসিডেন্ট|ফর্দো|fordow/i
    )
  ) {
    return 'sp_intl_year_security_4';
  }
  if (
    hasAny(
      text,
      /পুরস্কার|নোবেল|অস্কার|বুকার|পুলিৎজার|পদক|সম্মাননা|বিশ্বকাপ|ফিফা|অলিম্পিক/i
    )
  ) {
    return 'sp_intl_year_awards_2';
  }
  return 'sp_intl_year_history_4';
}

function classifyScienceChapter(text: string): string {
  if (
    hasAny(
      text,
      /রসায়ন|এসিড|অ্যাসিড|ক্ষার|লবণ|অক্সাইড|গ্যাস|পরমাণু|অণু\b|মৌল|পর্যায়|পারমাণবিক|nacl|sio|zno|so_?3|no\b|hno|n_?2o|ph\b|কার্বন|হাইড্রোজেন|অক্সিজেন|নাইট্রোজেন|আর্সেনিক|হ্যালোজেন|ধাতু|অধাতু|বিক্রিয়া|পলিমার|প্লাস্টিক|সিরামিক|hplc|কেলাস|দূষক|চার্লস|বয়েল|প্যারাচুম্বক|ডায়াচুম্বক|ফেরোচুম্বক|এসিট|সালফার|ক্লোরিন/i
    )
  ) {
    return 'sp_science_year_4';
  }
  if (
    hasAny(
      text,
      /জীব|কোষ|ক্রোমোজম|ক্রোমোজোম|ডিএনএ|DNA|আরএনএ|RNA|জিন|রক্ত|হৃৎপিণ্ড|হৃদপিণ্ড|ফুসফুস|কিডনি|লিভার|যকৃৎ|মস্তিষ্ক|স্নায়ু|হরমোন|এনজাইম|ভিটামিন|খাদ্য|শর্করা|আমিষ|চর্বি|রোগ|ভাইরাস|ব্যাকটেরিয়া|অণুজীব|ছত্রাক|উদ্ভিদ|প্রাণী|সালোকসংশ্লেষণ|শ্বসন|প্রজনন|বাস্তুসংস্থান|চিকিৎসা|ভ্যাকসিন|ইনসুলিন|অ্যান্টিবায়োটিক|ডেঙ্গু|ম্যালেরিয়া|ক্যান্সার|মানবদেহ|মাইটোকন্ড্রিয়া|পেশি|অস্থি|ইনফেকশন|টিউবারকিউলোসিস|ডায়াবেটিস|এনিমিয়া|লিউকোসাইট|লোহিত|শ্বেত|হিমোগ্লোবিন|থাইরয়েড|ইমিউন|অ্যান্টিবডি|অ্যান্টিজেন|শরীর|অঙ্গ|ত্বক|চোখ|কান|কিডনী|মাসিক|গর্ভ|হাইপারটেনশন|স্ট্রোক|হার্ট|ফ্লু|হেপাটাইটিস|কোভিড|টিটেনাস|পোলিও|হাম|যক্ষ্মা|নিউমোনিয়া|ম্যালেরিয়া|কলেরা|টাইফয়েড/i
    )
  ) {
    return 'sp_science_year_2';
  }
  if (
    hasAny(
      text,
      /আধুনিক|নিউক্লিয়ার|তেজস্ক্রিয়|এক্স-রে|লেজার|কোয়ান্টাম|আপেক্ষিকতা|মহাকাশ|গ্রহ|নক্ষত্র|সূর্য|চাঁদ|ছায়াপথ|বিশ্ব\s*ব্রহ্মাণ্ড|বিশ্বব্রহ্মাণ্ড|ন্যানো|স্যাটেলাইট|রকেট|ইলেকট্রন|প্রোটন|নিউট্রন|রেডিও\s*ওয়েভ|মাইক্রোওয়েভ|টেলিভিশন/
    )
  ) {
    return 'sp_science_year_3';
  }
  return 'sp_science_year_1';
}

function classifyIctChapter(text: string): string {
  if (
    hasAny(
      text,
      /বাইনারি|অক্টাল|হেক্সাডেসিমেল|ডেসিমেল|বিট|বাইট|সংখ্যা\s*পদ্ধতি|লজিক|গেইট|গেট|\bNOR\b|\bNAND\b|\bXOR\b|\bAND\b|\bOR\b|প্রোগ্রামিং|কোড|পাইথন|জাভা|অ্যালগরিদম|ফ্লোচার্ট|কম্পাইলার|ডেটাবেজ|DBMS|SQL|বুলিয়ান|রেজিস্টার|Register|অ্যাড্রেস\s*লাইন|address\s*লাইন|ASCII/i
    )
  ) {
    return 'sp_ict_year_5';
  }
  if (
    hasAny(
      text,
      /CPU|ALU|GPU|RAM|ROM|মেমোরি|হার্ডডিস্ক|প্রসেসর|মাদারবোর্ড|ক্যাশ|ইনপুট|আউটপুট|হার্ডওয়্যার|কিবোর্ড|মাউস|প্রিন্টার|স্ক্যানার|মনিটর|এমবেডেড|অপারেটিং\s*সিস্টেম|BIOS|ক্লক\s*স্পিড/i
    )
  ) {
    return 'sp_ict_year_6';
  }
  if (
    hasAny(
      text,
      /ইন্টারনেট|নেটওয়ার্ক|LAN|WAN|MAN|রাউটার|সুইচ|হাব|ব্রিজ|প্রোটোকল|TCP|IPv4|IPv6|\bIP\b|DNS|HTTP|HTTPS|FTP|SMTP|URL|ওয়েব|ব্রাউজার|ইমেইল|ফায়ারওয়াল|ক্লাউড|সাইবার|Phishing|Spyware|ভাইরাস|ম্যালওয়্যার|সোশ্যাল|ব্লুটুথ|ওয়াইফাই|5G|৫জি|টপোলজি/i
    )
  ) {
    return 'sp_ict_year_4';
  }
  return 'sp_ict_year_9';
}

function classifyGeoChapter(text: string): string {
  if (hasAny(text, /দুর্যোগ|সিডর|ঘূর্ণিঝড়|সাইক্লোন|বন্যা|ভূমিকম্প|এপিসেন্টার|ফোকাস|ফল্ট|সুনামি|খরা|জলোচ্ছ্বাস|ভূমিধস|বজ্রপাত/)) {
    return 'sp_geo_year_5';
  }
  if (hasAny(text, /জলবায়ু|গ্রিনহাউস|গ্রিন\s*হাউস|গ্রিন\s*হাউজ|ওজোন|কার্বন|উষ্ণায়ন|বৈশ্বিক|তাপমাত্রা|বায়ুমণ্ডল|বৃষ্টিপাত|মৌসুমী|ঋতু|সিএফসি|CFC/i)) {
    return 'sp_geo_year_3';
  }
  if (hasAny(text, /গ্যাস|খনিজ|কয়লা|পেট্রোলিয়াম|সম্পদ|বন\b|সুন্দরবন|নদী|হালদা|কর্ণফুল|পদ্মা|মেঘনা|যমুনা|হাওর|বিল|পাহাড়|পর্বত|সমুদ্রসীমা|অক্সিজেন|পানি|মৃত্তিকা|মাটি/)) {
    return 'sp_geo_year_4';
  }
  return 'sp_geo_year_1';
}

function classifyEthicsChapter(text: string): string {
  if (hasAny(text, /সুশাসন|স্বচ্ছতা|জবাবদিহিতা|আইনের\s*শাসন|বিশ্বব্যাংক|মত\s*প্রকাশ|গণতন্ত্র|অংশগ্রহণ|প্রশাসন|সহস্রাব্দ|উন্নয়ন/)) {
    return 'sp_ethics_year_2';
  }
  if (hasAny(text, /মূল্যবোধ|ভালো-মন্দ|সহনশীলতা|সামাজিক|অর্থনৈতিক|রাজনৈতিক|চেতনা/)) {
    return 'sp_ethics_year_3';
  }
  return 'sp_ethics_year_1';
}

function classifyMentalChapter(q: any, text: string): string {
  if (q?.imageUrl || hasAny(text, /চিত্র|আয়না|প্রতিবিম্ব|ত্রিভুজ|আকৃতি|নকশা|প্রতিকৃতি|বর্গ|কোণ|ঘড়ি|দিক|উত্তর|দক্ষিণ|পূর্ব|পশ্চিম/)) {
    return 'sp_mental_year_spatial';
  }
  if (hasAny(text, /সিরিজ|ধারা|সংখ্যা|পরের|কত\s*হবে|পয়সা|ফুট|টাকা|বয়স|দিন|মাস|বার\b|×|\+|\-|%|অনুপাত|গড়|সময়|সেকেন্ড|মিনিট/)) {
    return 'sp_mental_year_series';
  }
  return 'sp_mental_year_verbal';
}

function isStrictLawOrConstitutionQuestion(topic: CoreTopic, text: string): boolean {
  if (topic !== 'bangladesh' && topic !== 'ethics') return false;
  return hasAny(
    text,
    /সংবিধান|অনুচ্ছেদ|তফসিল|সংশোধনী|কোর্ট\s*অব\s*রেকর্ড|সুপ্রিম\s*কোর্ট|সুপ্রীম\s*কোর্ট|হাইকোর্ট|হাই\s*কোর্ট|বিচার\s*বিভাগ|অধ্যাদেশ|পারিবারিক\s*আদালত|মানি\s*লন্ডারিং\s*প্রতিরোধ\s*আইন|আইনের\s*শাসন|রিট\b|ফৌজদারি|দেওয়ানি|ন্যায়পাল/
  );
}

const CORE_TO_SP_EXAM: Record<CoreTopic, string> = {
  bangla: 'sp_bangla_exam_bcs',
  english: 'sp_english_exam_bcs',
  math: 'sp_math_exam_bcs',
  bangladesh: 'sp_bd_exam_bcs',
  international: 'sp_intl_exam_bcs',
  science: 'sp_science_exam_bcs',
  ict: 'sp_ict_exam_bcs',
  ethics: 'sp_ethics_exam_bcs',
  geography: 'sp_geo_exam_bcs',
  mental: 'sp_mental_exam_bcs',
};

const NEW_CHAPTER_FORMAT_DEFS = [
  {
    id: 'sp_gk_year_bd',
    titleBn: 'বাংলাদেশ বিষয়াবলি',
    titleEn: 'Bangladesh Affairs',
    subjectKey: 'subj_prep_gk',
    subjectTitleBn: 'সাধারণ জ্ঞান',
    order: 11501,
    iconName: 'BookOpen',
  },
  {
    id: 'sp_gk_year_intl',
    titleBn: 'আন্তর্জাতিক বিষয়াবলি',
    titleEn: 'International Affairs',
    subjectKey: 'subj_prep_gk',
    subjectTitleBn: 'সাধারণ জ্ঞান',
    order: 11502,
    iconName: 'Globe',
  },
  {
    id: 'sp_mental_year_series',
    titleBn: 'সংখ্যা সিরিজ ও গাণিতিক যুক্তি',
    titleEn: 'Number Series & Logical Math',
    subjectKey: 'subj_prep_mental',
    subjectTitleBn: 'মানসিক দক্ষতা',
    order: 12501,
    iconName: 'Brain',
  },
  {
    id: 'sp_mental_year_spatial',
    titleBn: 'চিত্র, আয়না ও স্থানিক দক্ষতা',
    titleEn: 'Diagrams, Mirror & Spatial Ability',
    subjectKey: 'subj_prep_mental',
    subjectTitleBn: 'মানসিক দক্ষতা',
    order: 12502,
    iconName: 'Compass',
  },
  {
    id: 'sp_mental_year_verbal',
    titleBn: 'ভাষাগত ও বিশ্লেষণাত্মক দক্ষতা',
    titleEn: 'Verbal & Analytical Reasoning',
    subjectKey: 'subj_prep_mental',
    subjectTitleBn: 'মানসিক দক্ষতা',
    order: 12503,
    iconName: 'BookOpen',
  },
];

interface CanonicalEntry {
  dupKey: string;
  base: any;
  topic: CoreTopic;
  appearances: Array<{ examName: string; year: string; boardOrSet: string }>;
  examNames: string[];
  examIds: string[];
}

export interface CrossAppSyncReport {
  totalUniqueQuestions: number;
  multiExamQuestions: number;
  updatedFormatIds: string[];
  formatCounts: Record<string, number>;
}

export function syncAllBcsQuestionsAcrossApp(
  store: Map<string, any>,
  tombstones: Set<string>
): CrossAppSyncReport {
  const updatedIds = new Set<string>();
  const now = new Date().toISOString();

  // 1. Collect all real verified `bcs_prev_*` exams that actually contain questions
  const prevExams = Array.from(store.values())
    .filter(
      (f) =>
        f &&
        typeof f.id === 'string' &&
        f.id.startsWith('bcs_prev_') &&
        !f.isDeleted &&
        !tombstones.has(f.id) &&
        Array.isArray(f.questions) &&
        f.questions.length >= 10
    )
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

  if (prevExams.length === 0) {
    return { totalUniqueQuestions: 0, multiExamQuestions: 0, updatedFormatIds: [], formatCounts: {} };
  }

  // 2. Build canonical deduplicated bank with ALL exam appearances merged
  const SUBJ_ID_TO_TOPIC: Record<string, CoreTopic> = {
    bcs_subj_bangla: 'bangla',
    bcs_subj_english: 'english',
    bcs_subj_bangladesh: 'bangladesh',
    bcs_subj_international: 'international',
    bcs_subj_geography: 'geography',
    bcs_subj_science: 'science',
    bcs_subj_ict: 'ict',
    bcs_subj_math: 'math',
    bcs_subj_mental: 'mental',
    bcs_subj_ethics: 'ethics',
  };
  const dupKeyToTopic = new Map<string, CoreTopic>();
  for (const [subjId, coreTopic] of Object.entries(SUBJ_ID_TO_TOPIC)) {
    const sf = store.get(subjId);
    if (!sf || !Array.isArray(sf.questions)) continue;
    for (const q of sf.questions) {
      if (!q || q.isDeleted) continue;
      const k = getExactDupKey(q);
      if (k && !dupKeyToTopic.has(k)) {
        dupKeyToTopic.set(k, coreTopic);
      }
    }
  }

  const canonicalMap = new Map<string, CanonicalEntry>();

  for (const examFmt of prevExams) {
    const examTitle = String(examFmt.titleBn || examFmt.id).trim();
    const year = extractExamYear(examFmt);
    for (const q of examFmt.questions) {
      if (!q || q.isDeleted || !String(q.questionBn || '').trim()) continue;
      const dupKey = getExactDupKey(q);
      const topic = detectCoreTopic(q) || dupKeyToTopic.get(dupKey) || null;
      if (!topic) continue;
      const appearance = { examName: examTitle, year, boardOrSet: '' };
      const existing = canonicalMap.get(dupKey);
      if (existing) {
        if (!existing.examNames.includes(examTitle)) {
          existing.examNames.push(examTitle);
          existing.appearances.push(appearance);
        }
        if (!existing.examIds.includes(examFmt.id)) {
          existing.examIds.push(examFmt.id);
        }
        // Prefer richer entry if the earlier copy lacked image
        if (!existing.base.imageUrl && q.imageUrl) {
          existing.base = { ...existing.base, imageUrl: q.imageUrl };
        }
      } else {
        canonicalMap.set(dupKey, {
          dupKey,
          base: q,
          topic,
          appearances: [appearance],
          examNames: [examTitle],
          examIds: [examFmt.id],
        });
      }
    }
  }

  const canonicalList = Array.from(canonicalMap.values());
  const multiExamCount = canonicalList.filter((c) => c.examNames.length > 1).length;

  // 3. Ensure `bcs_prev_*` & `bcs_subj_*` carry merged multi-exam references (`examAppearances`, `examNamesBn`, `examSourceBn`)
  const stampRefsOnMap = (fmtId: string) => {
    const fmt = store.get(fmtId);
    if (!fmt || !Array.isArray(fmt.questions) || fmt.questions.length === 0) return;
    let changed = false;
    const nextQs = fmt.questions.map((q: any) => {
      if (!q) return q;
      const entry = canonicalMap.get(getExactDupKey(q));
      if (!entry) return q;
      const prevNames = Array.isArray(q.examNamesBn) ? q.examNamesBn.join('|') : '';
      const nextNames = entry.examNames.join('|');
      const prevSrc = String(q.examSourceBn || '');
      const nextSrc = entry.examNames[0] || prevSrc;
      const prevAppsLen = Array.isArray(q.examAppearances) ? q.examAppearances.length : 0;
      if (prevNames !== nextNames || prevSrc !== nextSrc || prevAppsLen !== entry.appearances.length) {
        changed = true;
        return {
          ...q,
          examSourceBn: nextSrc,
          examNamesBn: [...entry.examNames],
          examAppearances: entry.appearances.map((a) => ({ ...a })),
          negativeMarks: 0.25,
        };
      }
      return q;
    });
    if (changed) {
      store.set(fmtId, { ...fmt, questions: nextQs, updatedAt: now });
      updatedIds.add(fmtId);
    }
  };

  for (const examFmt of prevExams) stampRefsOnMap(examFmt.id);
  for (const subjId of [
    'bcs_subj_bangla',
    'bcs_subj_english',
    'bcs_subj_bangladesh',
    'bcs_subj_international',
    'bcs_subj_geography',
    'bcs_subj_science',
    'bcs_subj_ict',
    'bcs_subj_math',
    'bcs_subj_mental',
    'bcs_subj_ethics',
  ]) {
    stampRefsOnMap(subjId);
  }

  // 4. Create the 5 clean missing chapter formats for GK & Mental Ability (if not tombstoned)
  for (const def of NEW_CHAPTER_FORMAT_DEFS) {
    if (tombstones.has(def.id)) continue;
    if (!store.has(def.id)) {
      store.set(def.id, {
        id: def.id,
        key: def.id,
        categoryGroup: 'subject_prep',
        titleBn: def.titleBn,
        titleEn: def.titleEn,
        subtitleBn: def.subjectTitleBn,
        subtitleEn: def.titleEn,
        descriptionBn: `${def.subjectTitleBn} — ${def.titleBn}`,
        iconName: def.iconName,
        themeColor: 'from-emerald-600 to-teal-700',
        order: def.order,
        accessLevel: 'free',
        status: 'published',
        leftTabTitleBn: 'পরীক্ষা ভিত্তিক',
        rightTabTitleBn: 'অধ্যায় ভিত্তিক',
        questions: [],
        exams: [],
        videos: [],
        pdfs: [],
        files: [],
        metadata: {
          subjectKey: def.subjectKey,
          subjectTitleBn: def.subjectTitleBn,
          subType: 'year',
          tabType: 'right',
          iconKey: 'books',
          entryKind: 'chapter',
        },
        isSystemDefault: true,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      });
      updatedIds.add(def.id);
    }
  }

  // 5. Route every canonical question into strictly matching target format buckets
  const buckets = new Map<string, CanonicalEntry[]>();
  const addTo = (formatId: string, entry: CanonicalEntry) => {
    let arr = buckets.get(formatId);
    if (!arr) {
      arr = [];
      buckets.set(formatId, arr);
    }
    arr.push(entry);
  };

  for (const entry of canonicalList) {
    const q = entry.base;
    const text = `${q.questionBn || ''} ${(q.optionsBn || []).join(' ')}`;

    // A. `sp_<subj>_exam_bcs`
    addTo(CORE_TO_SP_EXAM[entry.topic], entry);

    // B. `সাধারণ জ্ঞান` (Bangladesh + International)
    if (entry.topic === 'bangladesh' || entry.topic === 'international') {
      addTo('bcs_subj_gk', entry);
      addTo('sp_gk_exam_bcs', entry);
      addTo(entry.topic === 'bangladesh' ? 'sp_gk_year_bd' : 'sp_gk_year_intl', entry);
    }

    // C. Strict Law / Constitution
    if (isStrictLawOrConstitutionQuestion(entry.topic, text)) {
      addTo('sp_law_exam_bcs', entry);
    }

    // D. Subject chapters (`sp_<subj>_year_*`) & Special Features (`sf_special_*`, `sf_chap_*`)
    switch (entry.topic) {
      case 'bangla': {
        const ch = classifyBanglaChapter(text);
        addTo(ch, entry);
        addTo('sf_special_3', entry); // বাংলা ভাষা ও সাহিত্য
        if (ch === 'sp_bangla_year_grammar') addTo('sf_chap_1', entry);
        break;
      }
      case 'english': {
        const ch = classifyEnglishChapter(text);
        addTo(ch, entry);
        if (ch === 'sp_english_year_grammar5' || ch === 'sp_english_year_corrections5') {
          addTo('sf_special_1', entry); // ইংরেজি ব্যাকরণ
          addTo('sf_chap_2', entry); // English Grammar chapter
        }
        break;
      }
      case 'math': {
        const ch = classifyMathChapter(text);
        addTo(ch, entry);
        if (ch === 'sp_math_year_arithmetic') addTo('sf_chap_3', entry);
        if (ch === 'sp_math_year_geometry' || ch === 'sp_math_year_trig') addTo('sf_chap_4', entry);
        break;
      }
      case 'bangladesh': {
        const ch = classifyBdChapter(text);
        addTo(ch, entry);
        addTo('sf_special_8', entry); // সাধারণ জ্ঞান (বাংলাদেশ)
        if (ch === 'sp_bd_year_constitution') addTo('sf_chap_5', entry);
        if (hasAny(text, /নদী|হাওর|বিল|পাহাড়|সুন্দরবন|সমুদ্র|খনিজ|গ্যাস|কয়লা|আয়তন|জেলা|সৌরবিদ্যুৎ|বন\s/)) {
          addTo('sf_chap_6', entry);
        }
        break;
      }
      case 'international': {
        const ch = classifyIntlChapter(text);
        addTo(ch, entry);
        addTo('sf_special_9', entry); // সাধারণ জ্ঞান (আন্তর্জাতিক)
        break;
      }
      case 'science': {
        const ch = classifyScienceChapter(text);
        addTo(ch, entry);
        addTo('sf_special_2', entry); // গুরুত্বপূর্ণ সাধারণ বিজ্ঞান
        break;
      }
      case 'ict': {
        const ch = classifyIctChapter(text);
        addTo(ch, entry);
        addTo('sf_special_10', entry); // কম্পিউটার ও তথ্যপ্রযুক্তি
        break;
      }
      case 'geography': {
        const ch = classifyGeoChapter(text);
        addTo(ch, entry);
        addTo('sf_chap_6', entry); // বাংলাদেশের নদ-নদী, ভূ-প্রকৃতি ও সম্পদ
        break;
      }
      case 'ethics': {
        const ch = classifyEthicsChapter(text);
        addTo(ch, entry);
        addTo('sf_chap_8', entry); // নৈতিকতা, মূল্যবোধ ও সুশাসন অধ্যায়
        break;
      }
      case 'mental': {
        const ch = classifyMentalChapter(q, text);
        addTo(ch, entry);
        addTo('sf_chap_7', entry); // মানসিক দক্ষতা অধ্যায়
        break;
      }
    }

    // E. Online Study Room → কনফিউশন প্রশ্নোত্তর (strictly unkeyed/ambiguous real questions only)
    if (q.correctIndex === -1) {
      addTo('fmt_f6_confusion', entry);
    }
  }

  // 6. Write each bucket idempotently while preserving any manually added non-auto questions
  const formatCounts: Record<string, number> = {};
  for (const [formatId, entries] of buckets.entries()) {
    if (tombstones.has(formatId)) continue;
    const fmt = store.get(formatId);
    if (!fmt || fmt.isDeleted) continue;

    // Preserve any admin-created/manual questions (those NOT prefixed with `xapp_`)
    const existingList = Array.isArray(fmt.questions) ? fmt.questions : [];
    const manualQuestions = existingList.filter(
      (q: any) => q && typeof q.id === 'string' && !q.id.startsWith('xapp_')
    );
    const manualKeys = new Set(manualQuestions.map(getExactDupKey));

    const autoQuestions: any[] = [];
    const seenKeys = new Set<string>();
    entries.forEach((entry) => {
      if (seenKeys.has(entry.dupKey) || manualKeys.has(entry.dupKey)) return;
      seenKeys.add(entry.dupKey);
      const src = entry.base;
      const orderNum = manualQuestions.length + autoQuestions.length + 1;
      autoQuestions.push({
        id: `xapp_${formatId}_${String(src.id || orderNum).replace(/[^a-zA-Z0-9_-]/g, '_')}`,
        formatId,
        questionNumber: orderNum,
        questionBn: src.questionBn,
        questionType: src.questionType || 'mcq',
        optionsBn: Array.isArray(src.optionsBn) ? [...src.optionsBn] : [],
        correctAnswerBn: src.correctAnswerBn ?? '',
        correctIndex: typeof src.correctIndex === 'number' ? src.correctIndex : -1,
        ...(src.imageUrl ? { imageUrl: src.imageUrl } : {}),
        marks: 1,
        negativeMarks: 0.25,
        difficulty: src.difficulty || 'medium',
        explanationBn: '',
        shortcutFormulaBn: '',
        examSourceBn: entry.examNames[0] || '',
        examNamesBn: [...entry.examNames],
        examAppearances: entry.appearances.map((a) => ({ ...a })),
        tags: Array.isArray(src.tags) ? [...src.tags] : [],
        status: 'published',
        order: orderNum,
        isDeleted: false,
        createdAt: src.createdAt || now,
        updatedAt: now,
      });
    });

    const nextQuestions = [...manualQuestions, ...autoQuestions];
    formatCounts[formatId] = nextQuestions.length;

    // Compare signature to avoid unnecessary rewrites & Firestore churn
    const prevSig = existingList
      .map((q: any) => `${q?.id}:${(q?.examNamesBn || []).join(',')}`)
      .join('|');
    const nextSig = nextQuestions
      .map((q: any) => `${q?.id}:${(q?.examNamesBn || []).join(',')}`)
      .join('|');

    if (prevSig !== nextSig) {
      store.set(formatId, {
        ...fmt,
        questions: nextQuestions,
        updatedAt: now,
      });
      updatedIds.add(formatId);
    }
  }

  return {
    totalUniqueQuestions: canonicalList.length,
    multiExamQuestions: multiExamCount,
    updatedFormatIds: Array.from(updatedIds),
    formatCounts,
  };
}
