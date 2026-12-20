import { FormatQuestionItem } from '../types/universalFormat';
import { BCS_50TH_PART_1, RawBcs50thQuestion } from './bcs50thQuestionsPart1';
import { BCS_50TH_PART_2 } from './bcs50thQuestionsPart2';
import { BCS_50TH_PART_3 } from './bcs50thQuestionsPart3';

export const BCS_50TH_RAW_QUESTIONS: RawBcs50thQuestion[] = [
  ...BCS_50TH_PART_1,
  ...BCS_50TH_PART_2,
  ...BCS_50TH_PART_3,
];

export function buildBcs50thFormatQuestions(
  formatId: string,
  createdAt = '2026-01-30T00:00:00.000Z'
): FormatQuestionItem[] {
  return BCS_50TH_RAW_QUESTIONS.map((item) => ({
    id: `q_50th_${formatId}_${item.n}`,
    formatId,
    questionNumber: item.n,
    questionBn: item.q,
    questionType: 'mcq',
    optionsBn: [...item.o],
    correctAnswerBn: item.o[item.a] || item.o[0],
    correctIndex: item.a,
    marks: 1,
    negativeMarks: 0.5,
    difficulty: 'medium',
    explanationBn: item.e || '',
    shortcutFormulaBn: '',
    tags: ['50th BCS', '৫০তম বিসিএস', 'বিসিএস প্রিলিমিনারি', 'ধরলা'],
    status: 'published',
    order: item.n,
    isDeleted: false,
    createdAt,
    updatedAt: createdAt,
  }));
}
