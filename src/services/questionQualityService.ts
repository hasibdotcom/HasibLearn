import { MCQQuestion, QuestionQualityReport, QualityValidationIssue } from '../types';

class QuestionQualityService {
  /**
   * Run comprehensive validation on a question draft
   */
  public evaluateQuestion(
    question: Partial<MCQQuestion>,
    existingQuestions: MCQQuestion[] = []
  ): QuestionQualityReport {
    const issues: QualityValidationIssue[] = [];
    let score = 100;
    let hasLatex = false;
    let latexValid = true;

    const qText = (question.questionBn || '').trim();
    const options = question.options || [];
    const correctIdx = question.correctOptionIndex;
    const explanation = (question.explanationBn || '').trim();

    // 1. Question Text Checks
    if (!qText) {
      issues.push({
        type: 'error',
        code: 'EMPTY_QUESTION_TEXT',
        messageBn: 'প্রশ্নের মূল টেক্সট ফাঁকা রাখা যাবে না।',
        field: 'questionBn',
      });
      score -= 35;
    } else if (qText.length < 8) {
      issues.push({
        type: 'warning',
        code: 'SHORT_QUESTION_TEXT',
        messageBn: 'প্রশ্নের টেক্সট অত্যন্ত সংক্ষিপ্ত। শিক্ষার্থীদের বোঝার সুবিধার্থে বিস্তারিত লিখুন।',
        field: 'questionBn',
      });
      score -= 10;
    }

    // 2. Options Checks
    if (!options || options.length < 4) {
      issues.push({
        type: 'error',
        code: 'INCOMPLETE_OPTIONS',
        messageBn: 'অবশ্যই ৪টি পূর্ণাঙ্গ অপশন প্রদান করতে হবে।',
        field: 'options',
      });
      score -= 30;
    } else {
      let emptyOptCount = 0;
      (options as any[]).forEach((opt) => {
        const text = typeof opt === 'string' ? opt : (opt?.textBn || opt?.text || '');
        if (!text || !String(text).trim()) {
          emptyOptCount++;
        }
      });

      if (emptyOptCount > 0) {
        issues.push({
          type: 'error',
          code: 'EMPTY_OPTION_FOUND',
          messageBn: `অপশনগুলোর মধ্যে ${emptyOptCount}টি অপশন ফাঁকা রয়েছে।`,
          field: 'options',
        });
        score -= 20 * emptyOptCount;
      }

      // Check duplicate options
      const normalizedOpts = (options as any[])
        .map((o) => {
          const text = typeof o === 'string' ? o : (o?.textBn || o?.text || '');
          return String(text || '').trim().toLowerCase();
        })
        .filter(Boolean);
      const uniqueOpts = new Set(normalizedOpts);
      if (uniqueOpts.size < normalizedOpts.length) {
        issues.push({
          type: 'warning',
          code: 'DUPLICATE_OPTIONS',
          messageBn: 'একাধিক অপশনের টেক্সট একই রকম পাওয়া গেছে। বিকল্পগুলো বৈচিত্র্যময় করুন।',
          field: 'options',
        });
        score -= 15;
      }
    }

    // 3. Correct Answer Checks
    if (correctIdx === undefined || correctIdx === null || correctIdx < 0 || correctIdx > 3) {
      issues.push({
        type: 'error',
        code: 'INVALID_CORRECT_ANSWER',
        messageBn: 'সঠিক উত্তর (ক, খ, গ, ঘ) নির্বাচন করা হয়নি।',
        field: 'correctOptionIndex',
      });
      score -= 30;
    }

    // 4. Explanation Checks
    if (!explanation) {
      issues.push({
        type: 'warning',
        code: 'MISSING_EXPLANATION',
        messageBn: 'প্রশ্নের ব্যাখ্যা ফাঁকা। শিক্ষার্থীদের ধারণার স্পষ্টতার জন্য নির্ভুল ব্যাখ্যা যোগ করা উত্তম।',
        field: 'explanationBn',
      });
      score -= 15;
    } else if (explanation.length < 15) {
      issues.push({
        type: 'info',
        code: 'SHORT_EXPLANATION',
        messageBn: 'ব্যাখ্যা আরেকটু বিস্তারিত ও তথ্যবহুল করলে শিক্ষার্থীদের জন্য সহায়ক হবে।',
        field: 'explanationBn',
      });
      score -= 5;
    }

    // 5. KaTeX / LaTeX Syntax Validation
    const fullContent = `${qText} ${options.join(' ')} ${explanation}`;
    if (fullContent.includes('$') || fullContent.includes('\\frac') || fullContent.includes('\\sqrt')) {
      hasLatex = true;
      const latexCheck = this.validateLatexSyntax(fullContent);
      if (!latexCheck.valid) {
        latexValid = false;
        issues.push({
          type: 'error',
          code: 'INVALID_LATEX_SYNTAX',
          messageBn: `গাণিতিক সমীকরণ / KaTeX সিনট্যাক্স ত্রুটি: ${latexCheck.reasonBn}`,
          field: 'latex',
        });
        score -= 20;
      }
    }

    // 6. Mobile Layout & Overflow Check
    const overflowCheck = this.checkMobileTextOverflow(qText, options, explanation);
    if (overflowCheck.hasIssue) {
      issues.push({
        type: 'warning',
        code: 'MOBILE_OVERFLOW_RISK',
        messageBn: overflowCheck.messageBn,
        field: 'layout',
      });
      score -= 10;
    }

    // 7. Duplicate Question Detection
    const duplicateCheck = this.detectDuplicateQuestion(qText, question.id, existingQuestions);
    let duplicateFound = false;
    let duplicateQuestionId: string | undefined;
    let duplicateSimilarity: number | undefined;

    if (duplicateCheck.isDuplicate) {
      duplicateFound = true;
      duplicateQuestionId = duplicateCheck.matchingId;
      duplicateSimilarity = duplicateCheck.similarityPercentage;
      issues.push({
        type: 'warning',
        code: 'DUPLICATE_QUESTION_DETECTED',
        messageBn: `অনুরূপ প্রশ্ন ব্যাংকে ইতিমধ্যে বিদ্যমান (${duplicateCheck.similarityPercentage}% মিল পাওয়া গেছে)।`,
        field: 'questionBn',
      });
      score -= 25;
    }

    // Clamp score
    const finalScore = Math.max(0, Math.min(100, Math.round(score)));
    let status: QuestionQualityReport['status'] = 'passed';
    if (issues.some((i) => i.type === 'error')) {
      status = 'failed';
    } else if (issues.some((i) => i.type === 'warning') || finalScore < 80) {
      status = 'warning';
    }

    return {
      score: finalScore,
      status,
      issues,
      hasLatex,
      latexValid,
      duplicateFound,
      duplicateQuestionId,
      duplicateSimilarity,
    };
  }

  /**
   * Validate LaTeX braces and equation delimiters
   */
  private validateLatexSyntax(text: string): { valid: boolean; reasonBn?: string } {
    // 1. Check dollar sign matching
    const singleDollarCount = (text.match(/(?<!\\)\$/g) || []).length;
    if (singleDollarCount % 2 !== 0) {
      return {
        valid: false,
        reasonBn: 'ডলার সাইন ($) জোড় বেজোড় হয়ে গেছে। প্রতি $ এর বিপরীতে সমাপনী $ থাকা আবশ্যক।',
      };
    }

    // 2. Check balanced curly braces inside equations
    let openBraces = 0;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{' && (i === 0 || text[i - 1] !== '\\')) {
        openBraces++;
      } else if (text[i] === '}' && (i === 0 || text[i - 1] !== '\\')) {
        openBraces--;
        if (openBraces < 0) {
          return {
            valid: false,
            reasonBn: 'অতিরিক্ত বা অযাচিত বন্ধনী ( } ) পাওয়া গেছে।',
          };
        }
      }
    }

    if (openBraces !== 0) {
      return {
        valid: false,
        reasonBn: 'বন্ধনী ( { } ) সঠিকভাবে বন্ধ করা হয়নি।',
      };
    }

    return { valid: true };
  }

  /**
   * Check for mobile text overflow / long unbreaking tokens
   */
  private checkMobileTextOverflow(
    qText: string,
    options: string[],
    explanation: string
  ): { hasIssue: boolean; messageBn: string } {
    const tokens = `${qText} ${options.join(' ')} ${explanation}`.split(/\s+/);
    for (const token of tokens) {
      // If a single word without spaces or hyphens exceeds 38 characters (except clean LaTeX)
      if (token.length > 38 && !token.includes('\\') && !token.includes('$')) {
        return {
          hasIssue: true,
          messageBn: `খুব দীর্ঘ শব্দ পাওয়া গেছে ("${token.slice(0, 20)}...") যা মোবাইল স্ক্রিনে ওভারফ্লো করতে পারে। স্পেস বা হাইফেন ব্যবহার করুন।`,
        };
      }
    }

    for (let i = 0; i < options.length; i++) {
      if (options[i] && options[i].length > 250) {
        return {
          hasIssue: true,
          messageBn: `অপশন (${i + 1}) অতিরিক্ত দীর্ঘ (${options[i].length} অক্ষর)। মোবাইল স্ক্রিনে পড়তে অসুবিধা হতে পারে।`,
        };
      }
    }

    return { hasIssue: false, messageBn: '' };
  }

  /**
   * Compute similarity percentage against existing questions in database
   */
  private detectDuplicateQuestion(
    newQuestionText: string,
    currentId?: string,
    existingQuestions: MCQQuestion[] = []
  ): { isDuplicate: boolean; similarityPercentage: number; matchingId?: string } {
    if (!newQuestionText || newQuestionText.length < 10) {
      return { isDuplicate: false, similarityPercentage: 0 };
    }

    const cleanNew = this.cleanTextForComparison(newQuestionText);
    if (!cleanNew) return { isDuplicate: false, similarityPercentage: 0 };

    for (const existing of existingQuestions) {
      if (currentId && existing.id === currentId) continue;
      const cleanExisting = this.cleanTextForComparison(existing.questionBn);
      if (!cleanExisting) continue;

      const sim = this.calculateJaccardSimilarity(cleanNew, cleanExisting);
      if (sim >= 0.82) {
        return {
          isDuplicate: true,
          similarityPercentage: Math.round(sim * 100),
          matchingId: existing.id,
        };
      }
    }

    return { isDuplicate: false, similarityPercentage: 0 };
  }

  private cleanTextForComparison(text: string): string {
    return (text || '')
      .toLowerCase()
      .replace(/[\?\!\,\.\:\;\-\_\(\)\[\]\{\}\$]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private calculateJaccardSimilarity(strA: string, strB: string): number {
    const wordsA = new Set(strA.split(' ').filter((w) => w.length > 2));
    const wordsB = new Set(strB.split(' ').filter((w) => w.length > 2));

    if (wordsA.size === 0 || wordsB.size === 0) return 0;

    let intersectionCount = 0;
    wordsA.forEach((w) => {
      if (wordsB.has(w)) intersectionCount++;
    });

    const unionSize = wordsA.size + wordsB.size - intersectionCount;
    return unionSize > 0 ? intersectionCount / unionSize : 0;
  }
}

export const questionQualityService = new QuestionQualityService();
