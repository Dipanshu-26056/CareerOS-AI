import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { Job } from '../jobs/job.model.js';
import { VerificationReview } from '../trust/verificationReview.model.js';
import { Company } from './company.model.js';

const upsertCompanySchema = z.object({
  name: z.string().trim().min(2).max(120),
  domain: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Please enter a valid domain (e.g. acme.io)'),
  website: z.string().trim().url('Please enter a valid website URL'),
  contactEmail: z.string().trim().email('Please enter a valid contact email'),
  industry: z.string().trim().min(2).max(80),
  size: z.string().trim().min(1).max(40),
  location: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(2000),
  evidenceSummary: z.string().trim().max(1500).optional(),
  evidenceLinks: z.array(z.string().trim().url()).max(5).optional()
});

const submitVerificationSchema = z.object({
  evidenceType: z.enum(['domain_check', 'recruiter_authorization', 'appeal']).default('domain_check'),
  submittedNotes: z.string().trim().min(10, 'Please summarize your verification evidence').max(1500),
  evidenceLinks: z.array(z.string().trim().url()).max(5).optional()
});

export const companiesRouter = Router();

companiesRouter.get(
  '/employer/me',
  requireAuth,
  requireRole('employer', 'admin'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
      if (!company) {
        return sendSuccess(res, { company: null, reviews: [] });
      }
      const reviews = await VerificationReview.find({ companyId: company._id })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();
      sendSuccess(res, { company, reviews });
    } catch (err) {
      next(err);
    }
  }
);

companiesRouter.post(
  '/employer/me',
  requireAuth,
  requireRole('employer'),
  validate({ body: upsertCompanySchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const existing = await Company.findOne({ ownerUserId: req.user!.id });
      if (existing) {
        throw new AppError(409, 'COMPANY_EXISTS', 'You already have a company profile. Update it instead.');
      }

      const company = await Company.create({
        ...req.body,
        ownerUserId: req.user!.id,
        reviewStatus: 'draft'
      });

      sendSuccess(res, { company }, 'Company profile created. Submit evidence for verification review.', 201);
    } catch (err) {
      next(err);
    }
  }
);

companiesRouter.patch(
  '/employer/me',
  requireAuth,
  requireRole('employer'),
  validate({ body: upsertCompanySchema.partial() }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findOne({ ownerUserId: req.user!.id });
      if (!company) {
        throw new AppError(404, 'COMPANY_NOT_FOUND', 'Create a company profile first.');
      }

      Object.assign(company, req.body);
      await company.save();

      sendSuccess(res, { company }, 'Company profile updated.');
    } catch (err) {
      next(err);
    }
  }
);

companiesRouter.post(
  '/:id/verification',
  requireAuth,
  requireRole('employer'),
  validate({ body: submitVerificationSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findById(req.params.id);
      if (!company) {
        throw new AppError(404, 'COMPANY_NOT_FOUND', 'Company not found.');
      }
      if (company.ownerUserId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only submit verification for your own company.');
      }

      if (req.body.evidenceLinks) {
        company.evidenceLinks = req.body.evidenceLinks;
      }
      company.evidenceSummary = req.body.submittedNotes;
      company.reviewStatus = 'submitted';
      await company.save();

      const review = await VerificationReview.create({
        targetType: 'company',
        companyId: company._id,
        evidenceType: req.body.evidenceType,
        submittedNotes: req.body.submittedNotes,
        status: 'submitted'
      });

      sendSuccess(
        res,
        { company, review },
        'Company verification evidence submitted for reviewer inspection.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

companiesRouter.get('/:id', async (req, res: Response, next: NextFunction) => {
  try {
    const company = await Company.findById(req.params.id).lean();
    if (!company) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Company not found.');
    }

    const activeJobs = await Job.find({
      companyId: company._id,
      status: { $in: ['approved', 'reconfirmation_due'] }
    })
      .sort({ createdAt: -1 })
      .lean();

    sendSuccess(res, {
      company: {
        id: company._id,
        name: company.name,
        domain: company.domain,
        website: company.website,
        industry: company.industry,
        size: company.size,
        location: company.location,
        description: company.description,
        reviewStatus: company.reviewStatus,
        reviewedAt: company.reviewedAt
      },
      activeJobs
    });
  } catch (err) {
    next(err);
  }
});
