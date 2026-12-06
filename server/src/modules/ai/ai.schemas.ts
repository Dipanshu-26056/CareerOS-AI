import { z } from 'zod';

export const jobAnalysisInputSchema = z.object({
  jobTitle: z.string().trim().min(2).max(160),
  roleCategory: z.string().trim().max(80).optional(),
  description: z
    .string()
    .trim()
    .min(30, 'Job description must be at least 30 characters')
    .max(8000, 'Job description cannot exceed 8000 characters')
});

export const jobAnalysisOutputSchema = z.object({
  roleSummary: z.string().min(10).max(1000),
  requiredSkills: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        importance: z.enum(['high', 'medium', 'low']),
        evidenceInText: z.string().max(400)
      })
    )
    .max(20),
  preferredSkills: z.array(z.string().max(80)).max(15),
  interviewTopics: z.array(z.string().max(120)).max(15),
  prepTasks: z
    .array(
      z.object({
        title: z.string().min(3).max(200),
        reason: z.string().min(3).max(400)
      })
    )
    .max(12),
  uncertainties: z.array(z.string().max(300)).max(10)
});

export const createPrepPlanSchema = z.object({
  jobId: z.string().trim().optional(),
  roleTitle: z.string().trim().min(2).max(160),
  companyName: z.string().trim().max(140).optional(),
  description: z.string().trim().min(30).max(8000)
});

export const updatePrepTasksSchema = z.object({
  tasks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(2).max(200),
        objective: z.string().trim().min(2).max(500),
        reason: z.string().trim().min(2).max(400),
        estimatedMinutes: z.number().int().min(5).max(600),
        sourcePhrase: z.string().max(400).optional(),
        status: z.enum(['todo', 'in_progress', 'done', 'dismissed']),
        order: z.number().int().min(0)
      })
    )
    .max(30)
});

export const startInterviewSchema = z.object({
  jobId: z.string().trim().optional(),
  roleTitle: z.string().trim().min(2).max(160),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']).default('intermediate'),
  roleContext: z.string().trim().min(15).max(4000)
});

export const submitInterviewTurnSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(10, 'Please provide a fuller answer (at least 10 characters)')
    .max(5000)
});

export const interviewFeedbackOutputSchema = z.object({
  rubricScores: z.object({
    correctness: z.number().int().min(1).max(5),
    reasoning: z.number().int().min(1).max(5),
    clarity: z.number().int().min(1).max(5),
    technicalKnowledge: z.number().int().min(1).max(5)
  }),
  evidenceQuote: z.string().min(3).max(600),
  feedback: z.string().min(10).max(1500),
  nextSteps: z.array(z.string().min(3).max(240)).min(1).max(4),
  followUpQuestion: z.string().min(10).max(1000).optional(),
  followUpTopic: z.string().min(2).max(120).optional()
});

export type JobAnalysisOutput = z.infer<typeof jobAnalysisOutputSchema>;
export type InterviewFeedbackOutput = z.infer<typeof interviewFeedbackOutputSchema>;
