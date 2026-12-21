import { FormatQuestionItem } from '../types/universalFormat';
import { BCS_50TH_PART_1, RawBcs50thQuestion } from './bcs50thQuestionsPart1';
import { BCS_50TH_PART_2 } from './bcs50thQuestionsPart2';
import { BCS_50TH_PART_3 } from './bcs50thQuestionsPart3';

export type Bcs50thTopic =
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

export const BCS_50TH_TOPIC_LABELS: Record<Bcs50thTopic, string> = {
  bangla: 'বাংলা ভাষা ও সাহিত্য',
  english: 'English Language and Literature',
  bangladesh: 'বাংলাদেশ বিষয়াবলি',
  international: 'আন্তর্জাতিক বিষয়াবলি',
  geography: 'ভূগোল ও পরিবেশ',
  science: 'সাধারণ বিজ্ঞান',
  ict: 'কম্পিউটার ও তথ্য প্রযুক্তি',
  math: 'গাণিতিক যুক্তি',
  mental: 'মানসিক দক্ষতা',
  ethics: 'নৈতিকতা-মূল্যবোধ',
};

/**
 * Exact 50th BCS Preliminary (200 marks) question classification by syllabus topic.
 * Bangla 30 + English 30 + Bangladesh 25 + International 25 + Math 20
 * + Science 15 + ICT 15 + Mental Ability 15 + Ethics 15 + Geography 10 = 200.
 * Zero overlaps and zero cross-topic duplication.
 */
export const BCS_50TH_TOPIC_QUESTION_NUMBERS: Record<Bcs50thTopic, number[]> = {
  bangla: [
    15, 23, 35, 37, 58, 62, 67, 68, 82, 85,
    94, 96, 99, 101, 113, 115, 129, 134, 137, 141,
    147, 157, 165, 167, 170, 176, 178, 192, 197, 198,
  ],
  english: [
    4, 11, 14, 22, 27, 31, 40, 42, 45, 59,
    70, 81, 89, 114, 116, 125, 127, 128, 133, 139,
    142, 143, 154, 158, 162, 163, 181, 186, 189, 195,
  ],
  bangladesh: [
    5, 17, 19, 30, 49, 50, 51, 65, 76, 77,
    118, 123, 124, 126, 146, 151, 153, 159, 164, 166,
    172, 182, 183, 184, 200,
  ],
  international: [
    13, 16, 20, 25, 28, 38, 39, 48, 55, 75,
    79, 80, 86, 87, 91, 110, 136, 140, 145, 156,
    175, 177, 193, 194, 196,
  ],
  geography: [
    7, 24, 46, 97, 98, 100, 102, 104, 131, 173,
  ],
  science: [
    10, 34, 43, 53, 57, 64, 71, 83, 90, 106,
    130, 144, 169, 171, 185,
  ],
  ict: [
    1, 8, 26, 52, 88, 92, 103, 112, 117, 122,
    135, 150, 155, 179, 180,
  ],
  math: [
    6, 18, 32, 41, 44, 60, 61, 69, 78, 84,
    105, 108, 109, 119, 152, 160, 174, 187, 188, 199,
  ],
  mental: [
    9, 12, 33, 63, 66, 73, 74, 95, 111, 120,
    132, 138, 148, 149, 191,
  ],
  ethics: [
    2, 3, 21, 29, 36, 47, 54, 56, 72, 93,
    107, 121, 161, 168, 190,
  ],
};

export const BCS_50TH_RAW_QUESTIONS: RawBcs50thQuestion[] = [
  ...BCS_50TH_PART_1,
  ...BCS_50TH_PART_2,
  ...BCS_50TH_PART_3,
];

const QUESTION_TOPIC_BY_NUMBER = new Map<number, Bcs50thTopic>();
(Object.entries(BCS_50TH_TOPIC_QUESTION_NUMBERS) as [Bcs50thTopic, number[]][]).forEach(
  ([topic, numbers]) => {
    numbers.forEach((n) => QUESTION_TOPIC_BY_NUMBER.set(n, topic));
  }
);

export const BCS_50TH_TOPIC_FORMAT_IDS: Record<Bcs50thTopic, string> = {
  bangla: 'bcs_subj_bangla',
  english: 'bcs_subj_english',
  bangladesh: 'bcs_subj_bangladesh',
  international: 'bcs_subj_international',
  geography: 'bcs_subj_geography',
  science: 'bcs_subj_science',
  ict: 'bcs_subj_ict',
  math: 'bcs_subj_math',
  mental: 'bcs_subj_mental',
  ethics: 'bcs_subj_ethics',
};

function toFormatQuestion(
  item: RawBcs50thQuestion,
  formatId: string,
  id: string,
  questionNumber: number,
  topic: Bcs50thTopic | undefined,
  createdAt: string
): FormatQuestionItem {
  const topicLabel = topic ? BCS_50TH_TOPIC_LABELS[topic] : undefined;
  const tags = topicLabel
    ? ['50th BCS', '৫০তম বিসিএস', 'বিসিএস প্রিলিমিনারি', topicLabel]
    : ['50th BCS', '৫০তম বিসিএস', 'বিসিএস প্রিলিমিনারি', 'ধরলা'];
  return {
    id,
    formatId,
    questionNumber,
    questionBn: item.q,
    questionType: 'mcq',
    optionsBn: [...item.o],
    correctAnswerBn: item.o[item.a] || item.o[0],
    correctIndex: item.a,
    marks: 1,
    negativeMarks: 0.25,
    difficulty: 'medium',
    explanationBn: '',
    shortcutFormulaBn: '',
    tags,
    status: 'published',
    order: questionNumber,
    isDeleted: false,
    createdAt,
    updatedAt: createdAt,
  };
}

/** Full 200-question 50th BCS General Preliminary exam paper. */
export function buildBcs50thFormatQuestions(
  formatId: string,
  createdAt = '2026-01-30T00:00:00.000Z'
): FormatQuestionItem[] {
  return BCS_50TH_RAW_QUESTIONS.map((item) =>
    toFormatQuestion(
      item,
      formatId,
      `q_50th_${formatId}_${item.n}`,
      item.n,
      QUESTION_TOPIC_BY_NUMBER.get(item.n),
      createdAt
    )
  );
}

/** Topic-filtered 50th BCS questions containing ONLY items strictly belonging to the topic. */
export function buildBcs50thTopicQuestions(
  topic: Bcs50thTopic,
  formatId: string,
  createdAt = '2026-01-30T00:00:00.000Z'
): FormatQuestionItem[] {
  const numSet = new Set(BCS_50TH_TOPIC_QUESTION_NUMBERS[topic]);
  const filtered = BCS_50TH_RAW_QUESTIONS.filter((item) => numSet.has(item.n));
  return filtered.map((item, idx) =>
    toFormatQuestion(
      item,
      formatId,
      `q_50th_${topic}_${formatId}_${item.n}`,
      idx + 1,
      topic,
      createdAt
    )
  );
}
