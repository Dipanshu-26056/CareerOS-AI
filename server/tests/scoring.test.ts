import { describe, expect, it } from 'vitest';
import { scoreAssessmentSubmission } from '../src/modules/assessments/scoring.service.js';
import type { IAssessment } from '../src/modules/assessments/assessment.model.js';

describe('Assessment Server-Side Scoring Engine', () => {
  const sampleAssessment: Pick<IAssessment, 'questions' | 'passingPercentage'> = {
    passingPercentage: 60,
    questions: [
      {
        questionId: 'dsa-1',
        kind: 'code_debug_mcq',
        prompt: 'Fix binary search loop',
        options: ['left = mid + 1', 'right = mid + 1'],
        correctOptionIndex: 0,
        testCases: [],
        explanation: 'Ensures window shrinks.',
        points: 25,
        skillTag: 'Binary Search'
      },
      {
        questionId: 'dsa-2',
        kind: 'code_task',
        prompt: 'Implement O(n) twoSumIndices with Map',
        options: [],
        testCases: [
          {
            label: 'Uses Map lookup',
            inputSummary: '[2,7,11,15], 9',
            expectedOutput: '[0,1]',
            requiredPatterns: ['new Map', 'target -', '.has('],
            forbiddenPatterns: ['re:for\\s*\\([^)]*\\)[^{]*\\{[^}]*for\\s*\\('],
            isHidden: false
          },
          {
            label: 'Hidden return check',
            inputSummary: '[3,2,4], 6',
            expectedOutput: '[1,2]',
            requiredPatterns: ['return ['],
            forbiddenPatterns: [],
            isHidden: true
          }
        ],
        explanation: 'Map lookup avoids quadratic loop.',
        points: 75,
        skillTag: 'Arrays & Hashing'
      }
    ]
  };

  it('scores full points when MCQ and deterministic code task checks pass', () => {
    const result = scoreAssessmentSubmission(sampleAssessment, [
      { questionId: 'dsa-1', selectedOptionIndex: 0 },
      {
        questionId: 'dsa-2',
        submittedCode: `
          function twoSum(nums: number[], target: number) {
            const seen = new Map<number, number>();
            for (let i = 0; i < nums.length; i++) {
              const comp = target - nums[i];
              if (seen.has(comp)) return [seen.get(comp)!, i];
              seen.set(nums[i], i);
            }
            return [];
          }
        `
      }
    ]);

    expect(result.score).toBe(100);
    expect(result.maxScore).toBe(100);
    expect(result.percentage).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.questionResults[1].testCaseResults?.[1].label).toBe('Hidden edge-case check');
  });

  it('rejects nested O(n^2) loop forbidden pattern in code_task', () => {
    const result = scoreAssessmentSubmission(sampleAssessment, [
      { questionId: 'dsa-1', selectedOptionIndex: 1 },
      {
        questionId: 'dsa-2',
        submittedCode: `
          function twoSum(nums: number[], target: number) {
            const m = new Map();
            for (let i = 0; i < nums.length; i++) {
              for (let j = i + 1; j < nums.length; j++) {
                if (nums[i] + nums[j] === target - 0 && m.has(0)) return [i, j];
              }
            }
            return [];
          }
        `
      }
    ]);

    expect(result.questionResults[0].earnedPoints).toBe(0);
    expect(result.questionResults[1].testCaseResults?.[0].passed).toBe(false);
    expect(result.passed).toBe(false);
  });
});
