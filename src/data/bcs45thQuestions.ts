import { FormatQuestionItem } from '../types/universalFormat';
import { Bcs50thTopic, BCS_50TH_TOPIC_LABELS } from './bcs50thQuestions';
import { BCS_45TH_PART1_QUESTIONS } from './bcs45thQuestionsPart1';
import { BCS_45TH_PART2_QUESTIONS } from './bcs45thQuestionsPart2';

export type Bcs45thTopic = Bcs50thTopic;

export interface RawBcs45thQuestion {
  n: number;
  topic: Bcs45thTopic;
  q: string;
  o: [string, string, string, string];
  a: 0 | 1 | 2 | 3 | -1;
  img?: string;
}

/**
 * ৪৫তম বিসিএস প্রিলিমিনারি টেস্ট (১৯/০৫/২০২৩; সেট: ০২, কোড: মনপুরা; পূর্ণমান: ২০০)
 * Strictly Question (+ diagram image where present), 4 Options, and Correct Answer ONLY
 * (zero explanation, zero shortcut, zero citation/page text).
 */
export const BCS_45TH_RAW_QUESTIONS: RawBcs45thQuestion[] = [
  ...BCS_45TH_PART1_QUESTIONS,
  ...BCS_45TH_PART2_QUESTIONS,
];

function toFormatQuestion45(
  item: RawBcs45thQuestion,
  formatId: string,
  id: string,
  questionNumber: number,
  createdAt: string
): FormatQuestionItem {
  const topicLabel = BCS_50TH_TOPIC_LABELS[item.topic];
  const ansIdx: 0 | 1 | 2 | 3 | null =
    item.a === 0 || item.a === 1 || item.a === 2 || item.a === 3 ? item.a : null;
  return {
    id,
    formatId,
    questionNumber,
    questionBn: item.q,
    questionType: 'mcq',
    optionsBn: [...item.o],
    correctAnswerBn: ansIdx !== null ? item.o[ansIdx] : '',
    correctIndex: ansIdx !== null ? ansIdx : -1,
    ...(item.img ? { imageUrl: item.img } : {}),
    marks: 1,
    negativeMarks: 0.25,
    difficulty: 'medium',
    explanationBn: '',
    shortcutFormulaBn: '',
    tags: ['45th BCS', '৪৫তম বিসিএস', 'বিসিএস প্রিলিমিনারি', topicLabel],
    status: 'published',
    order: questionNumber,
    isDeleted: false,
    createdAt,
    updatedAt: createdAt,
  };
}

/** Full 200-question 45th BCS General Preliminary paper (19/05/2023). */
export function buildBcs45thFormatQuestions(
  formatId: string,
  createdAt = '2023-05-19T00:00:00.000Z'
): FormatQuestionItem[] {
  return BCS_45TH_RAW_QUESTIONS.map((item) =>
    toFormatQuestion45(item, formatId, `q_45th_${formatId}_${item.n}`, item.n, createdAt)
  );
}

/** Topic-filtered 45th BCS questions strictly belonging to the matching subject. */
export function buildBcs45thTopicQuestions(
  topic: Bcs45thTopic,
  formatId: string,
  startOrder = 1,
  createdAt = '2023-05-19T00:00:00.000Z'
): FormatQuestionItem[] {
  const filtered = BCS_45TH_RAW_QUESTIONS.filter((item) => item.topic === topic);
  return filtered.map((item, idx) =>
    toFormatQuestion45(
      item,
      formatId,
      `q_45th_${formatId}_${item.n}`,
      startOrder + idx,
      createdAt
    )
  );
}
