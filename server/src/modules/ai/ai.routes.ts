import crypto from 'node:crypto';
import { Router, type NextFunction, type Response } from 'express';
import { env } from '../../config/env.js';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { aiRateLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { SkillRecord } from '../assessments/skillRecord.model.js';
import { User } from '../users/user.model.js';
import {
  createPrepPlanSchema,
  jobAnalysisInputSchema,
  startInterviewSchema,
  submitInterviewTurnSchema,
  updatePrepTasksSchema
} from './ai.schemas.js';
import {
  analyzeJobDescription,
  evaluateInterviewTurn,
  generateInitialInterviewQuestion,
  PROMPT_VERSION
} from './ai.service.js';
import { InterviewSession } from './interviewSession.model.js';
import { PrepPlan } from './prepPlan.model.js';

export const aiRouter = Router();

aiRouter.post(
  '/job-analysis',
  requireAuth,
  aiRateLimiter,
  validate({ body: jobAnalysisInputSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { analysis, modelVersion, promptVersion } = await analyzeJobDescription(req.body);
      sendSuccess(res, {
        analysis,
        meta: {
          isAiGenerated: true,
          modelVersion,
          promptVersion,
          disclaimer:
            'AI-generated breakdown based only on the supplied job text. Verify official requirements with the employer.'
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.post(
  '/prep-plans',
  requireAuth,
  requireRole('candidate'),
  aiRateLimiter,
  validate({ body: createPrepPlanSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [user, skillRecords] = await Promise.all([
        User.findById(req.user!.id).lean(),
        SkillRecord.find({ userId: req.user!.id }).lean()
      ]);

      const selfReportedSkills = user?.skills || [];
      const assessedSkillNames = Array.from(
        new Set(
          skillRecords
            .filter((r) => r.sourceType !== 'self_reported')
            .map((r) => r.skill)
        )
      );

      const { analysis, modelVersion, promptVersion } = await analyzeJobDescription({
        jobTitle: req.body.roleTitle,
        description: req.body.description
      });

      const lowerAssessed = new Set(assessedSkillNames.map((s) => s.toLowerCase()));
      const lowerSelf = new Set(selfReportedSkills.map((s) => s.toLowerCase()));

      const requirements = analysis.requiredSkills.map((reqSkill) => {
        const key = reqSkill.name.toLowerCase();
        const isAssessed = Array.from(lowerAssessed).some(
          (a) => a.includes(key) || key.includes(a)
        );
        const isSelf = Array.from(lowerSelf).some((s) => s.includes(key) || key.includes(s));
        return {
          name: reqSkill.name,
          importance: reqSkill.importance,
          evidenceInText: reqSkill.evidenceInText,
          status: (isAssessed ? 'assessed' : isSelf ? 'self_reported' : 'missing') as
            | 'assessed'
            | 'self_reported'
            | 'missing'
        };
      });

      const tasks = analysis.prepTasks.map((task, idx) => {
        const matchedReq = requirements[idx];
        const statusPrefix =
          matchedReq?.status === 'assessed'
            ? 'Refresh'
            : matchedReq?.status === 'self_reported'
              ? 'Validate via assessment'
              : 'Learn & practice';
        return {
          id: crypto.randomUUID(),
          title: `${statusPrefix}: ${task.title}`,
          objective: `Build demonstrable confidence for ${matchedReq?.name || req.body.roleTitle} and prepare concise examples.`,
          reason: task.reason,
          estimatedMinutes: matchedReq?.status === 'missing' ? 90 : 45,
          sourcePhrase: matchedReq?.evidenceInText,
          status: 'todo' as const,
          order: idx
        };
      });

      const plan = await PrepPlan.create({
        userId: req.user!.id,
        jobId: req.body.jobId || undefined,
        roleTitle: req.body.roleTitle,
        companyName: req.body.companyName || undefined,
        roleSummary: analysis.roleSummary,
        requirements,
        selfReportedSkills,
        assessedSkills: assessedSkillNames,
        uncertainties: analysis.uncertainties,
        tasks,
        promptVersion,
        modelVersion,
        isAiGenerated: true
      });

      sendSuccess(
        res,
        {
          plan,
          disclaimer:
            'Preparation plan separates assessed skills from self-reported skills. Completing this plan does not guarantee an interview or selection.'
        },
        'Personalized preparation plan created.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.get(
  '/prep-plans',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const plans = await PrepPlan.find({ userId: req.user!.id })
        .sort({ generatedAt: -1 })
        .limit(20)
        .lean();
      sendSuccess(res, { plans });
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.patch(
  '/prep-plans/:id/tasks',
  requireAuth,
  requireRole('candidate'),
  validate({ body: updatePrepTasksSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const plan = await PrepPlan.findById(req.params.id);
      if (!plan) {
        throw new AppError(404, 'PREP_PLAN_NOT_FOUND', 'Preparation plan not found.');
      }
      if (plan.userId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only modify your own preparation plan.');
      }
      plan.tasks = req.body.tasks;
      await plan.save();
      sendSuccess(res, { plan }, 'Preparation plan tasks updated.');
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.post(
  '/interviews',
  requireAuth,
  requireRole('candidate'),
  aiRateLimiter,
  validate({ body: startInterviewSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const initial = generateInitialInterviewQuestion({
        roleTitle: req.body.roleTitle,
        difficulty: req.body.difficulty,
        roleContext: req.body.roleContext
      });

      const session = await InterviewSession.create({
        userId: req.user!.id,
        jobId: req.body.jobId || undefined,
        roleTitle: req.body.roleTitle,
        difficulty: req.body.difficulty,
        roleContext: req.body.roleContext,
        status: 'active',
        maxTurns: 4,
        turns: [
          {
            turnNumber: 1,
            question: initial.question,
            topic: initial.topic
          }
        ],
        promptVersion: PROMPT_VERSION,
        modelVersion: env.openaiApiKey ? env.openaiModel : 'deterministic-interviewer-v1'
      });

      sendSuccess(
        res,
        {
          session,
          disclaimer:
            'Feedback is AI-generated for practice only and may be imperfect. It is never used as an automated hiring decision.'
        },
        'Mock interview started.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.get(
  '/interviews',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const sessions = await InterviewSession.find({ userId: req.user!.id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
      sendSuccess(res, { sessions });
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.post(
  '/interviews/:id/turns',
  requireAuth,
  requireRole('candidate'),
  aiRateLimiter,
  validate({ body: submitInterviewTurnSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const session = await InterviewSession.findById(req.params.id);
      if (!session) {
        throw new AppError(404, 'INTERVIEW_NOT_FOUND', 'Interview session not found.');
      }
      if (session.userId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only participate in your own interview session.');
      }
      if (session.status === 'completed') {
        throw new AppError(400, 'INTERVIEW_COMPLETED', 'This mock interview session is already complete.');
      }

      const currentTurn = session.turns[session.turns.length - 1];
      if (!currentTurn || currentTurn.candidateAnswer) {
        throw new AppError(400, 'NO_PENDING_QUESTION', 'No pending question to answer.');
      }

      const { evaluation, modelVersion } = await evaluateInterviewTurn({
        roleTitle: session.roleTitle,
        difficulty: session.difficulty,
        roleContext: session.roleContext,
        turnNumber: currentTurn.turnNumber,
        maxTurns: session.maxTurns,
        question: currentTurn.question,
        answer: req.body.answer
      });

      currentTurn.candidateAnswer = req.body.answer;
      currentTurn.rubricScores = evaluation.rubricScores;
      currentTurn.evidenceQuote = evaluation.evidenceQuote;
      currentTurn.feedback = evaluation.feedback;
      currentTurn.nextSteps = evaluation.nextSteps;
      currentTurn.answeredAt = new Date();
      session.modelVersion = modelVersion;

      if (currentTurn.turnNumber < session.maxTurns && evaluation.followUpQuestion) {
        session.turns.push({
          turnNumber: currentTurn.turnNumber + 1,
          question: evaluation.followUpQuestion,
          topic: evaluation.followUpTopic || 'Follow-up'
        });
      } else {
        session.status = 'completed';
        const answeredTurns = session.turns.filter((t) => t.rubricScores);
        const avg =
          answeredTurns.reduce(
            (sum, t) =>
              sum +
              ((t.rubricScores!.correctness +
                t.rubricScores!.reasoning +
                t.rubricScores!.clarity +
                t.rubricScores!.technicalKnowledge) /
                4),
            0
          ) / Math.max(1, answeredTurns.length);
        session.overallFeedback = `Completed ${answeredTurns.length} questions with an average rubric score of ${avg.toFixed(
          1
        )}/5.0. Review each turn's evidence quote and next steps before your real interview.`;
      }

      await session.save();
      sendSuccess(res, { session }, 'Answer evaluated.');
    } catch (err) {
      next(err);
    }
  }
);
