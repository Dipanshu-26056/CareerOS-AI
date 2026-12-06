import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { Application } from '../applications/application.model.js';
import { Assessment } from '../assessments/assessment.model.js';
import { Company } from '../companies/company.model.js';
import { VerificationReview } from '../trust/verificationReview.model.js';
import { Job } from './job.model.js';
import { SavedJob } from './savedJob.model.js';

const hiringStepSchema = z.object({
  stepOrder: z.number().int().min(1).max(15),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(400)
});

const createJobSchema = z.object({
  title: z.string().trim().min(3).max(140),
  category: z
    .enum(['software_engineering', 'data_science', 'product', 'design', 'devops', 'other'])
    .default('software_engineering'),
  description: z.string().trim().min(30).max(8000),
  skills: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
  location: z.string().trim().min(2).max(120),
  workMode: z.enum(['remote', 'hybrid', 'onsite']).default('hybrid'),
  stipend: z.object({
    amount: z.number().min(0).default(0),
    currency: z.string().trim().min(1).max(10).default('INR'),
    period: z.enum(['month', 'week', 'lump_sum']).default('month'),
    disclosed: z.boolean().default(true)
  }),
  durationWeeks: z.number().int().min(2).max(52).default(12),
  deadline: z.coerce.date(),
  applicationDestination: z
    .enum(['platform', 'external_company_domain', 'external_ats'])
    .default('platform'),
  externalApplyUrl: z.union([z.string().trim().url(), z.literal('')]).optional(),
  submitForReview: z.boolean().default(true),
  requiredAssessmentId: z.string().trim().optional(),
  hiringProcedureSteps: z.array(hiringStepSchema).max(10).optional()
});

const listJobsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().optional(),
  workMode: z.enum(['remote', 'hybrid', 'onsite']).optional(),
  skill: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});

export const jobsRouter = Router();

jobsRouter.get(
  '/',
  validate({ query: listJobsQuerySchema }),
  async (req, res: Response, next: NextFunction) => {
    try {
      const { q, category, workMode, skill, page, limit } = req.query as unknown as z.infer<
        typeof listJobsQuerySchema
      >;

      const filter: Record<string, unknown> = {
        status: { $in: ['approved', 'reconfirmation_due'] }
      };

      if (category && category !== 'all') {
        filter.category = category;
      }
      if (workMode) {
        filter.workMode = workMode;
      }
      if (skill) {
        filter.skills = { $regex: new RegExp(skill, 'i') };
      }
      if (q) {
        filter.$or = [
          { title: { $regex: new RegExp(q, 'i') } },
          { description: { $regex: new RegExp(q, 'i') } },
          { skills: { $regex: new RegExp(q, 'i') } }
        ];
      }

      const skip = (page - 1) * limit;
      const [jobs, total] = await Promise.all([
        Job.find(filter)
          .populate('companyId', 'name domain website location reviewStatus reviewedAt')
          .populate('requiredAssessmentId', 'title assessmentType difficulty durationMinutes version')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Job.countDocuments(filter)
      ]);

      sendSuccess(res, {
        jobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit))
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.get(
  '/employer/mine',
  requireAuth,
  requireRole('employer', 'admin'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
      if (!company) {
        return sendSuccess(res, { jobs: [] });
      }

      const jobs = await Job.find({ companyId: company._id })
        .populate('requiredAssessmentId', 'title assessmentType version published')
        .sort({ createdAt: -1 })
        .lean();

      const jobIds = jobs.map((j) => j._id);
      const counts = await Application.aggregate([
        { $match: { jobId: { $in: jobIds } } },
        { $group: { _id: '$jobId', total: { $sum: 1 } } }
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.total]));

      const enriched = jobs.map((j) => ({
        ...j,
        applicantCount: countMap.get(j._id.toString()) || 0
      }));

      sendSuccess(res, { jobs: enriched });
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.get(
  '/saved/mine',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const saved = await SavedJob.find({ userId: req.user!.id })
        .populate({
          path: 'jobId',
          populate: { path: 'companyId', select: 'name domain reviewStatus reviewedAt location' }
        })
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, { savedJobs: saved });
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.get('/:id', async (req, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id)
        .populate('companyId', 'name domain website location industry size description reviewStatus reviewedAt')
        .populate('requiredAssessmentId', 'title slug description assessmentType procedureContext difficulty durationMinutes version passingPercentage')
        .lean();

      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }

      if (!['approved', 'reconfirmation_due', 'closed'].includes(job.status)) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'This listing is not currently public.');
      }

      sendSuccess(res, { job });
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.post(
  '/',
  requireAuth,
  requireRole('employer'),
  validate({ body: createJobSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id });
      if (!company) {
        throw new AppError(
          400,
          'COMPANY_REQUIRED',
          'Create your company profile before submitting a listing.'
        );
      }

      if (req.body.requiredAssessmentId) {
        const assessment = await Assessment.findById(req.body.requiredAssessmentId).lean();
        if (!assessment || assessment.companyId?.toString() !== company._id.toString()) {
          throw new AppError(400, 'INVALID_ASSESSMENT', 'Linked assessment must belong to your company.');
        }
      }

      const initialStatus = req.body.submitForReview ? 'pending_review' : 'draft';
      const job = await Job.create({
        ...req.body,
        companyId: company._id,
        createdByUserId: req.user!.id,
        // Enforce review rule: a new employer listing cannot start as approved
        status: initialStatus,
        requiredAssessmentId: req.body.requiredAssessmentId || undefined
      });

      if (initialStatus === 'pending_review') {
        await VerificationReview.create({
          targetType: 'job',
          companyId: company._id,
          jobId: job._id,
          evidenceType: 'listing_details',
          submittedNotes: `Listing "${job.title}" submitted for review.`,
          status: 'submitted'
        });
      }

      sendSuccess(
        res,
        { job },
        initialStatus === 'pending_review'
          ? 'Listing submitted and is pending reviewer approval before going public.'
          : 'Listing saved as draft.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.patch(
  '/:id',
  requireAuth,
  requireRole('employer', 'admin'),
  validate({ body: createJobSchema.partial() }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id);
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }

      if (req.user!.role !== 'admin') {
        const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
        if (!company || job.companyId.toString() !== company._id.toString()) {
          throw new AppError(403, 'FORBIDDEN', 'You can only edit listings belonging to your company.');
        }
      }

      const wasApproved = job.status === 'approved';
      Object.assign(job, req.body);

      if (req.body.submitForReview && job.status === 'draft') {
        job.status = 'pending_review';
      } else if (wasApproved && (req.body.title || req.body.description || req.body.externalApplyUrl)) {
        // Material edits require re-review to prevent bait-and-switch listings
        job.status = 'pending_review';
      }

      await job.save();
      sendSuccess(res, { job }, 'Listing updated.');
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.post(
  '/:id/reconfirm',
  requireAuth,
  requireRole('employer'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
      const job = await Job.findById(req.params.id);
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }
      if (!company || job.companyId.toString() !== company._id.toString()) {
        throw new AppError(403, 'FORBIDDEN', 'You can only reconfirm your own listings.');
      }
      if (!['approved', 'reconfirmation_due'].includes(job.status)) {
        throw new AppError(400, 'INVALID_STATE', 'Only approved or due listings can be reconfirmed.');
      }

      job.status = 'approved';
      job.confirmedAt = new Date();
      await job.save();

      await VerificationReview.create({
        targetType: 'job',
        companyId: company._id,
        jobId: job._id,
        evidenceType: 'freshness_reconfirm',
        submittedNotes: 'Employer reconfirmed listing is still active and accepting candidates.',
        status: 'approved',
        reviewerId: req.user!.id,
        reason: 'Employer freshness confirmation recorded.'
      });

      sendSuccess(res, { job }, 'Listing freshness reconfirmed.');
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.post(
  '/:id/close',
  requireAuth,
  requireRole('employer', 'admin'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id);
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }
      if (req.user!.role !== 'admin') {
        const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
        if (!company || job.companyId.toString() !== company._id.toString()) {
          throw new AppError(403, 'FORBIDDEN', 'You can only close your own listings.');
        }
      }
      job.status = 'closed';
      await job.save();
      sendSuccess(res, { job }, 'Listing closed.');
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.post(
  '/:id/save',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id).lean();
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }
      await SavedJob.updateOne(
        { userId: req.user!.id, jobId: job._id },
        { $setOnInsert: { userId: req.user!.id, jobId: job._id } },
        { upsert: true }
      );
      sendSuccess(res, { saved: true }, 'Job saved.');
    } catch (err) {
      next(err);
    }
  }
);

jobsRouter.delete(
  '/:id/save',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await SavedJob.deleteOne({ userId: req.user!.id, jobId: req.params.id });
      sendSuccess(res, { saved: false }, 'Removed from saved jobs.');
    } catch (err) {
      next(err);
    }
  }
);
