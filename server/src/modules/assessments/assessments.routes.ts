import crypto from 'node:crypto';
import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { Company } from '../companies/company.model.js';
import { Job } from '../jobs/job.model.js';
import { User } from '../users/user.model.js';
import { Assessment } from './assessment.model.js';
import { AssessmentAttempt } from './assessmentAttempt.model.js';
import { PassportShareLink } from './passportShareLink.model.js';
import { scoreAssessmentSubmission } from './scoring.service.js';
import { SkillRecord } from './skillRecord.model.js';

const testCaseSchema = z.object({
  label: z.string().trim().min(2).max(120),
  inputSummary: z.string().trim().min(1).max(300),
  expectedOutput: z.string().trim().min(1).max(300),
  requiredPatterns: z.array(z.string().min(1)).default([]),
  forbiddenPatterns: z.array(z.string().min(1)).default([]),
  isHidden: z.boolean().default(false)
});

const questionInputSchema = z.object({
  questionId: z.string().trim().min(1),
  kind: z.enum(['mcq', 'code_debug_mcq', 'code_task']),
  prompt: z.string().trim().min(10).max(2000),
  codeSnippet: z.string().max(6000).optional(),
  language: z.enum(['typescript', 'javascript', 'python', 'cpp', 'pseudocode']).optional(),
  options: z.array(z.string().trim().min(1)).default([]),
  correctOptionIndex: z.number().int().min(0).optional(),
  starterCode: z.string().max(6000).optional(),
  testCases: z.array(testCaseSchema).default([]),
  explanation: z.string().trim().min(5).max(1500),
  points: z.number().int().min(1).max(100).default(10),
  skillTag: z.string().trim().min(2).max(80)
});

const createAssessmentSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().min(15).max(1500),
  topic: z.string().trim().min(2).max(100),
  assessmentType: z.enum(['general_dsa', 'company_procedure']),
  jobId: z.string().trim().optional(),
  procedureContext: z.string().trim().max(1500).optional(),
  difficulty: z.enum(['foundational', 'intermediate', 'advanced']).default('intermediate'),
  version: z.string().trim().min(1).max(20).default('1.0.0'),
  durationMinutes: z.number().int().min(5).max(180).default(30),
  passingPercentage: z.number().int().min(30).max(100).default(60),
  published: z.boolean().default(true),
  questions: z.array(questionInputSchema).min(1).max(30)
});

const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionIndex: z.number().int().min(0).optional(),
        submittedCode: z.string().max(10000).optional()
      })
    )
    .max(50)
});

const createShareLinkSchema = z.object({
  label: z.string().trim().min(2).max(120),
  includedRecordIds: z.array(z.string().min(1)).min(1, 'Select at least one skill record to share'),
  includeProfileSummary: z.boolean().default(true),
  expiresInDays: z.number().int().min(1).max(180).optional()
});

function sanitizeQuestionsForCandidate(
  questions: Array<{
    questionId: string;
    kind: string;
    prompt: string;
    codeSnippet?: string;
    language?: string;
    options: string[];
    starterCode?: string;
    testCases: Array<{
      label: string;
      inputSummary: string;
      expectedOutput: string;
      isHidden: boolean;
    }>;
    points: number;
    skillTag: string;
  }>
) {
  return questions.map((q) => ({
    questionId: q.questionId,
    kind: q.kind,
    prompt: q.prompt,
    codeSnippet: q.codeSnippet,
    language: q.language,
    options: q.options,
    starterCode: q.starterCode,
    visibleTestCases: (q.testCases || [])
      .filter((tc) => !tc.isHidden)
      .map((tc) => ({
        label: tc.label,
        inputSummary: tc.inputSummary,
        expectedOutput: tc.expectedOutput
      })),
    hiddenTestCaseCount: (q.testCases || []).filter((tc) => tc.isHidden).length,
    points: q.points,
    skillTag: q.skillTag
  }));
}

export const assessmentsRouter = Router();

assessmentsRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const typeFilter = req.query.type as string | undefined;
    const companyId = req.query.companyId as string | undefined;
    const filter: Record<string, unknown> = { published: true };

    if (typeFilter === 'general_dsa' || typeFilter === 'company_procedure') {
      filter.assessmentType = typeFilter;
    }
    if (companyId) {
      filter.companyId = companyId;
    }

    const assessments = await Assessment.find(filter)
      .select('-questions.correctOptionIndex -questions.explanation -questions.testCases.requiredPatterns -questions.testCases.forbiddenPatterns')
      .populate('companyId', 'name domain reviewStatus')
      .populate('jobId', 'title')
      .sort({ assessmentType: 1, createdAt: -1 })
      .lean();

    const formatted = assessments.map((a) => ({
      ...a,
      questionCount: a.questions.length,
      totalPoints: a.questions.reduce((sum, q) => sum + q.points, 0),
      questions: undefined
    }));

    sendSuccess(res, { assessments: formatted });
  } catch (err) {
    next(err);
  }
});

assessmentsRouter.get(
  '/employer/mine',
  requireAuth,
  requireRole('employer', 'admin'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
      if (!company) {
        return sendSuccess(res, { assessments: [] });
      }
      const assessments = await Assessment.find({ companyId: company._id })
        .populate('jobId', 'title')
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, { assessments });
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.post(
  '/',
  requireAuth,
  requireRole('employer', 'admin'),
  validate({ body: createAssessmentSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      let companyId: string | undefined;
      if (req.user!.role === 'employer') {
        if (req.body.assessmentType !== 'company_procedure') {
          throw new AppError(
            403,
            'FORBIDDEN',
            'Employers can create company procedure & requirement assessments. General DSA assessments are managed by platform admins.'
          );
        }
        const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
        if (!company) {
          throw new AppError(400, 'COMPANY_REQUIRED', 'Create your company profile first.');
        }
        companyId = company._id.toString();

        if (req.body.jobId) {
          const job = await Job.findById(req.body.jobId).lean();
          if (!job || job.companyId.toString() !== companyId) {
            throw new AppError(400, 'INVALID_JOB', 'Linked job must belong to your company.');
          }
        }
      }

      const baseSlug = req.body.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
      const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;

      const assessment = await Assessment.create({
        ...req.body,
        slug,
        companyId: companyId || undefined,
        jobId: req.body.jobId || undefined,
        createdByUserId: req.user!.id
      });

      if (req.body.jobId) {
        await Job.findByIdAndUpdate(req.body.jobId, {
          $set: { requiredAssessmentId: assessment._id }
        });
      }

      sendSuccess(res, { assessment }, 'Assessment created.', 201);
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.get(
  '/attempts/mine',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const attempts = await AssessmentAttempt.find({ userId: req.user!.id })
        .populate('assessmentId', 'title topic assessmentType difficulty version companyId')
        .sort({ startedAt: -1 })
        .limit(30)
        .lean();
      sendSuccess(res, { attempts });
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.post(
  '/:id/attempts',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const assessment = await Assessment.findById(req.params.id).lean();
      if (!assessment || !assessment.published) {
        throw new AppError(404, 'ASSESSMENT_NOT_FOUND', 'Published assessment not found.');
      }

      // Reuse active non-expired attempt if one already exists
      const existingActive = await AssessmentAttempt.findOne({
        assessmentId: assessment._id,
        userId: req.user!.id,
        status: 'in_progress',
        expiresAt: { $gt: new Date() }
      }).lean();

      if (existingActive) {
        return sendSuccess(res, {
          attempt: existingActive,
          assessment: {
            id: assessment._id,
            title: assessment.title,
            description: assessment.description,
            topic: assessment.topic,
            assessmentType: assessment.assessmentType,
            procedureContext: assessment.procedureContext,
            difficulty: assessment.difficulty,
            version: assessment.version,
            durationMinutes: assessment.durationMinutes,
            passingPercentage: assessment.passingPercentage,
            questions: sanitizeQuestionsForCandidate(assessment.questions)
          }
        });
      }

      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + assessment.durationMinutes * 60 * 1000);
      const maxScore = assessment.questions.reduce((sum, q) => sum + q.points, 0);

      const attempt = await AssessmentAttempt.create({
        assessmentId: assessment._id,
        assessmentVersion: assessment.version,
        userId: req.user!.id,
        status: 'in_progress',
        startedAt,
        expiresAt,
        maxScore
      });

      sendSuccess(
        res,
        {
          attempt,
          assessment: {
            id: assessment._id,
            title: assessment.title,
            description: assessment.description,
            topic: assessment.topic,
            assessmentType: assessment.assessmentType,
            procedureContext: assessment.procedureContext,
            difficulty: assessment.difficulty,
            version: assessment.version,
            durationMinutes: assessment.durationMinutes,
            passingPercentage: assessment.passingPercentage,
            questions: sanitizeQuestionsForCandidate(assessment.questions)
          }
        },
        'Assessment attempt started.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.post(
  '/attempts/:attemptId/submit',
  requireAuth,
  requireRole('candidate'),
  validate({ body: submitAttemptSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const attempt = await AssessmentAttempt.findById(req.params.attemptId);
      if (!attempt) {
        throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Assessment attempt not found.');
      }
      if (attempt.userId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only submit your own attempt.');
      }
      if (attempt.status !== 'in_progress') {
        throw new AppError(409, 'ALREADY_SUBMITTED', 'This assessment attempt has already been submitted.');
      }

      const now = new Date();
      // Allow a 60s network grace period past expiresAt, otherwise flag expired
      const graceDeadline = new Date(attempt.expiresAt.getTime() + 60 * 1000);
      if (now > graceDeadline) {
        attempt.status = 'expired';
        attempt.completedAt = now;
        await attempt.save();
        throw new AppError(400, 'ATTEMPT_EXPIRED', 'The time window for this assessment attempt has expired.');
      }

      const assessment = await Assessment.findById(attempt.assessmentId).lean();
      if (!assessment) {
        throw new AppError(404, 'ASSESSMENT_NOT_FOUND', 'Assessment definition no longer exists.');
      }

      const scored = scoreAssessmentSubmission(assessment, req.body.answers);

      attempt.answers = req.body.answers;
      attempt.questionResults = scored.questionResults;
      attempt.score = scored.score;
      attempt.maxScore = scored.maxScore;
      attempt.percentage = scored.percentage;
      attempt.passed = scored.passed;
      attempt.status = 'submitted';
      attempt.completedAt = now;
      await attempt.save();

      sendSuccess(res, { attempt }, 'Attempt scored server-side.');
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.post(
  '/attempts/:attemptId/publish-to-passport',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const attempt = await AssessmentAttempt.findById(req.params.attemptId).lean();
      if (!attempt) {
        throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found.');
      }
      if (attempt.userId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only add your own assessment results.');
      }
      if (attempt.status !== 'submitted') {
        throw new AppError(400, 'NOT_SUBMITTED', 'Only completed attempts can be added to Skill Passport.');
      }

      const existing = await SkillRecord.findOne({
        userId: req.user!.id,
        evidenceId: attempt._id
      }).lean();
      if (existing) {
        throw new AppError(409, 'ALREADY_IN_PASSPORT', 'This attempt is already recorded in your Skill Passport.');
      }

      const assessment = await Assessment.findById(attempt.assessmentId).lean();
      if (!assessment) {
        throw new AppError(404, 'ASSESSMENT_NOT_FOUND', 'Assessment not found.');
      }

      const record = await SkillRecord.create({
        userId: req.user!.id,
        skill: assessment.topic,
        category: assessment.assessmentType,
        sourceType:
          assessment.assessmentType === 'company_procedure'
            ? 'company_assessment'
            : 'platform_assessment',
        score: attempt.score,
        maxScore: attempt.maxScore,
        percentage: attempt.percentage,
        evidenceId: attempt._id,
        assessmentId: assessment._id,
        companyId: assessment.companyId,
        assessmentVersion: attempt.assessmentVersion,
        achievedAt: attempt.completedAt || new Date(),
        visibility: 'private',
        validityNote: `Scored ${attempt.percentage}% on ${assessment.title} (v${attempt.assessmentVersion}). Private by default.`
      });

      sendSuccess(res, { record }, 'Added to Skill Passport (private by default).', 201);
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.get(
  '/passport/mine',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [records, shareLinks] = await Promise.all([
        SkillRecord.find({ userId: req.user!.id })
          .populate('assessmentId', 'title assessmentType version')
          .populate('companyId', 'name domain')
          .sort({ achievedAt: -1 })
          .lean(),
        PassportShareLink.find({ userId: req.user!.id }).sort({ createdAt: -1 }).lean()
      ]);
      sendSuccess(res, { records, shareLinks });
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.post(
  '/passport/share-links',
  requireAuth,
  requireRole('candidate'),
  validate({ body: createShareLinkSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const ownedRecords = await SkillRecord.find({
        _id: { $in: req.body.includedRecordIds },
        userId: req.user!.id
      }).lean();

      if (ownedRecords.length !== req.body.includedRecordIds.length) {
        throw new AppError(403, 'FORBIDDEN', 'You can only share your own Skill Passport records.');
      }

      const expiresAt = req.body.expiresInDays
        ? new Date(Date.now() + req.body.expiresInDays * 24 * 60 * 60 * 1000)
        : undefined;

      const token = crypto.randomBytes(16).toString('hex');
      const link = await PassportShareLink.create({
        userId: req.user!.id,
        token,
        label: req.body.label,
        includedRecordIds: req.body.includedRecordIds,
        includeProfileSummary: req.body.includeProfileSummary,
        expiresAt
      });

      sendSuccess(res, { shareLink: link }, 'Shareable Skill Passport link created.', 201);
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.delete(
  '/passport/share-links/:id',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const link = await PassportShareLink.findById(req.params.id);
      if (!link) {
        throw new AppError(404, 'SHARE_LINK_NOT_FOUND', 'Share link not found.');
      }
      if (link.userId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only revoke your own share links.');
      }
      link.revokedAt = new Date();
      await link.save();
      sendSuccess(res, { shareLink: link }, 'Share link revoked.');
    } catch (err) {
      next(err);
    }
  }
);

assessmentsRouter.get('/passport/shared/:token', async (req, res: Response, next: NextFunction) => {
  try {
    const link = await PassportShareLink.findOne({ token: req.params.token });
    if (!link) {
      throw new AppError(404, 'SHARE_LINK_NOT_FOUND', 'Shared Skill Passport not found.');
    }
    if (link.revokedAt) {
      throw new AppError(410, 'SHARE_LINK_REVOKED', 'This Skill Passport share link has been revoked by the candidate.');
    }
    if (link.expiresAt && link.expiresAt < new Date()) {
      throw new AppError(410, 'SHARE_LINK_EXPIRED', 'This Skill Passport share link has expired.');
    }

    link.accessCount += 1;
    await link.save();

    const [records, owner] = await Promise.all([
      SkillRecord.find({ _id: { $in: link.includedRecordIds } })
        .populate('assessmentId', 'title assessmentType version')
        .populate('companyId', 'name')
        .lean(),
      link.includeProfileSummary
        ? User.findById(link.userId).select('name education skills').lean()
        : Promise.resolve(null)
    ]);

    sendSuccess(res, {
      passport: {
        label: link.label,
        createdAt: link.createdAt,
        expiresAt: link.expiresAt,
        candidateSummary: owner,
        records,
        disclaimer:
          'Candidate-controlled assessment record. Shows score, assessment version, and completion timestamp; does not constitute a universal certification.'
      }
    });
  } catch (err) {
    next(err);
  }
});
