import type { IAssessment, IAssessmentQuestion } from './assessment.model.js';
import type { IAttemptAnswer, IQuestionResult } from './assessmentAttempt.model.js';

function normalizeCode(code: string): string {
  return code
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesPattern(normalizedCode: string, pattern: string): boolean {
  // Patterns can be regex-like prefixed with "re:" or literal token substrings
  if (pattern.startsWith('re:')) {
    const regexBody = pattern.slice(3);
    return new RegExp(regexBody, 'i').test(normalizedCode);
  }
  const normalizedPattern = pattern.replace(/\s+/g, ' ').trim();
  return normalizedCode.includes(normalizedPattern);
}

export function scoreAssessmentSubmission(
  assessment: Pick<IAssessment, 'questions' | 'passingPercentage'>,
  submittedAnswers: IAttemptAnswer[]
): {
  questionResults: IQuestionResult[];
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
} {
  const answerMap = new Map(submittedAnswers.map((a) => [a.questionId, a]));

  let score = 0;
  let maxScore = 0;
  const questionResults: IQuestionResult[] = [];

  for (const question of assessment.questions) {
    maxScore += question.points;
    const answer = answerMap.get(question.questionId);
    const result = scoreSingleQuestion(question, answer);
    score += result.earnedPoints;
    questionResults.push(result);
  }

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const passed = percentage >= assessment.passingPercentage;

  return {
    questionResults,
    score,
    maxScore,
    percentage,
    passed
  };
}

function scoreSingleQuestion(
  question: IAssessmentQuestion,
  answer?: IAttemptAnswer
): IQuestionResult {
  if (question.kind === 'mcq' || question.kind === 'code_debug_mcq') {
    const selected = answer?.selectedOptionIndex;
    const isCorrect =
      typeof selected === 'number' &&
      typeof question.correctOptionIndex === 'number' &&
      selected === question.correctOptionIndex;

    return {
      questionId: question.questionId,
      skillTag: question.skillTag,
      earnedPoints: isCorrect ? question.points : 0,
      maxPoints: question.points,
      passed: isCorrect,
      feedback: isCorrect
        ? `Correct. ${question.explanation}`
        : `Incorrect. ${question.explanation}`
    };
  }

  // Deterministic preconfigured code_task evaluation (no arbitrary eval on Express server)
  const rawCode = answer?.submittedCode || '';
  const normalized = normalizeCode(rawCode);

  if (!normalized || normalized.length < 12) {
    return {
      questionId: question.questionId,
      skillTag: question.skillTag,
      earnedPoints: 0,
      maxPoints: question.points,
      passed: false,
      feedback: 'No substantive implementation was submitted.',
      testCaseResults: question.testCases.map((tc) => ({
        label: tc.isHidden ? 'Hidden edge-case test' : tc.label,
        passed: false,
        isHidden: tc.isHidden
      }))
    };
  }

  const tcResults = question.testCases.map((tc) => {
    const hasRequired = tc.requiredPatterns.every((p) => matchesPattern(normalized, p));
    const hasNoForbidden = tc.forbiddenPatterns.every((p) => !matchesPattern(normalized, p));
    return {
      label: tc.isHidden ? 'Hidden edge-case check' : tc.label,
      passed: hasRequired && hasNoForbidden,
      isHidden: tc.isHidden
    };
  });

  const passedCount = tcResults.filter((t) => t.passed).length;
  const totalCases = Math.max(1, tcResults.length);
  const earnedPoints = Math.round((passedCount / totalCases) * question.points);
  const allPassed = passedCount === tcResults.length;

  return {
    questionId: question.questionId,
    skillTag: question.skillTag,
    earnedPoints,
    maxPoints: question.points,
    passed: allPassed,
    feedback: allPassed
      ? `Passed all ${totalCases} deterministic test checks. ${question.explanation}`
      : `Passed ${passedCount}/${totalCases} checks. ${question.explanation}`,
    testCaseResults: tcResults
  };
}
