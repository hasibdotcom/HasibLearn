import { FormatQuestionItem } from '../types/universalFormat';
import { Bcs50thTopic, BCS_50TH_TOPIC_LABELS } from './bcs50thQuestions';
import { BCS_46TH_PART1_QUESTIONS } from './bcs46thQuestionsPart1';
import { BCS_46TH_PART2_QUESTIONS } from './bcs46thQuestionsPart2';

export type Bcs46thTopic = Bcs50thTopic;

export interface RawBcs46thQuestion {
  n: number;
  topic: Bcs46thTopic;
  q: string;
  o: [string, string, string, string];
  a: 0 | 1 | 2 | 3 | -1;
  img?: string;
}

/**
 * ৪৬তম বিসিএস প্রিলিমিনারি (২৬.০৪.২০২৪; সময়: ১২০ মিনিট; পূর্ণমান: ২০০)
 * Strictly Question (+ diagram image where present), 4 Options, and Correct Answer ONLY
 * (zero explanation, zero shortcut, zero citation/page text).
 */
export const BCS_46TH_RAW_QUESTIONS: RawBcs46thQuestion[] = [
  ...BCS_46TH_PART1_QUESTIONS,
  ...BCS_46TH_PART2_QUESTIONS,
];

function toFormatQuestion46(
  item: RawBcs46thQuestion,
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
    tags: ['46th BCS', '৪৬তম বিসিএস', 'বিসিএস প্রিলিমিনারি', topicLabel],
    status: 'published',
    order: questionNumber,
    isDeleted: false,
    createdAt,
    updatedAt: createdAt,
  };
}

/** Full 200-question 46th BCS General Preliminary paper (26/04/2024). */
export function buildBcs46thFormatQuestions(
  formatId: string,
  createdAt = '2024-04-26T00:00:00.000Z'
): FormatQuestionItem[] {
  return BCS_46TH_RAW_QUESTIONS.map((item) =>
    toFormatQuestion46(item, formatId, `q_46th_${formatId}_${item.n}`, item.n, createdAt)
  );
}

/** Topic-filtered 46th BCS questions strictly belonging to the matching subject. */
export function buildBcs46thTopicQuestions(
  topic: Bcs46thTopic,
  formatId: string,
  startOrder = 1,
  createdAt = '2024-04-26T00:00:00.000Z'
): FormatQuestionItem[] {
  const filtered = BCS_46TH_RAW_QUESTIONS.filter((item) => item.topic === topic);
  return filtered.map((item, idx) =>
    toFormatQuestion46(
      item,
      formatId,
      `q_46th_${formatId}_${item.n}`,
      startOrder + idx,
      createdAt
    )
  );
}
