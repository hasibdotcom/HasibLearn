import { FormatQuestionItem } from '../types/universalFormat';
import { Bcs50thTopic, BCS_50TH_TOPIC_LABELS } from './bcs50thQuestions';
import { BCS_47TH_PART1_QUESTIONS } from './bcs47thQuestionsPart1';
import { BCS_47TH_PART2_QUESTIONS } from './bcs47thQuestionsPart2';

export type Bcs47thTopic = Bcs50thTopic;

export interface RawBcs47thQuestion {
  n: number;
  topic: Bcs47thTopic;
  q: string;
  o: [string, string, string, string];
  a: 0 | 1 | 2 | 3 | -1;
  img?: string;
}

/**
 * ৪৭তম বিসিএস প্রিলিমিনারি (১৯.০৯.২০২৫; সময়: ১২০ মিনিট; পূর্ণমান: ২০০)
 * Strictly Question (+ diagram image where present), 4 Options, and Correct Answer ONLY
 * (zero explanation, zero shortcut, zero citation/page text).
 */
export const BCS_47TH_RAW_QUESTIONS: RawBcs47thQuestion[] = [
  ...BCS_47TH_PART1_QUESTIONS,
  ...BCS_47TH_PART2_QUESTIONS,
];

function toFormatQuestion47(
  item: RawBcs47thQuestion,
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
    tags: ['47th BCS', '৪৭তম বিসিএস', 'বিসিএস প্রিলিমিনারি', topicLabel],
    status: 'published',
    order: questionNumber,
    isDeleted: false,
    createdAt,
    updatedAt: createdAt,
  };
}

/** Full 200-question 47th BCS General Preliminary paper (19.09.2025). */
export function buildBcs47thFormatQuestions(
  formatId: string,
  createdAt = '2025-09-19T00:00:00.000Z'
): FormatQuestionItem[] {
  return BCS_47TH_RAW_QUESTIONS.map((item) =>
    toFormatQuestion47(item, formatId, `q_47th_${formatId}_${item.n}`, item.n, createdAt)
  );
}

/** Topic-filtered 47th BCS questions strictly belonging to the matching subject. */
export function buildBcs47thTopicQuestions(
  topic: Bcs47thTopic,
  formatId: string,
  startOrder = 1,
  createdAt = '2025-09-19T00:00:00.000Z'
): FormatQuestionItem[] {
  const filtered = BCS_47TH_RAW_QUESTIONS.filter((item) => item.topic === topic);
  return filtered.map((item, idx) =>
    toFormatQuestion47(
      item,
      formatId,
      `q_47th_${topic}_${formatId}_${item.n}`,
      startOrder + idx,
      createdAt
    )
  );
}
