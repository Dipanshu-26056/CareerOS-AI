import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { Company } from '../companies/company.model.js';
import { Job } from '../jobs/job.model.js';
import { Notification } from '../users/notification.model.js';
import { Report } from './report.model.js';
import { VerificationReview } from './verificationReview.model.js';

const createReportSchema = z.object({
  category: z.enum([
    'misleading_details',
    'expired_listing',
    'suspicious_external_link',
    'unpaid_undisclosed',
    'harassment_or_spam',
    'other'
  ]),
  details: z.string().trim().min(10, 'Please explain the issue (at least 10 characters)').max(1500)
});

const reviewCompanySchema = z.object({
  status: z.enum([
    'under_review',
    'more_info_requested',
    'identity_reviewed',
    'company_details_reviewed',
    'rejected',
    'revoked'
  ]),
  evidenceType: z
    .enum(['domain_check', 'recruiter_authorization', 'appeal'])
    .default('domain_check'),
  reason: z.string().trim().min(5, 'Please provide a clear review reason').max(800)
});

const reviewJobSchema = z.object({
  status: z.enum(['approved', 'rejected', 'reconfirmation_due', 'closed']),
  reason: z.string().trim().min(5, 'Please provide a clear review reason').max(800)
});

const resolveReportSchema = z.object({
  status: z.enum(['investigating', 'resolved_action_taken', 'dismissed']),
  resolutionNote: z.string().trim().min(5).max(800),
  closeListing: z.boolean().optional()
});

export const trustRouter = Router();

trustRouter.post(
  '/jobs/:id/report',
  requireAuth,
  validate({ body: createReportSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id).lean();
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }

      const report = await Report.create({
        jobId: job._id,
        companyId: job.companyId,
        reporterId: req.user!.id,
        category: req.body.category,
        details: req.body.details,
        status: 'open'
      });

      sendSuccess(
        res,
        {
          report: {
            id: report._id,
            jobId: report.jobId,
            category: report.category,
            status: report.status,
            createdAt: report.createdAt
          }
        },
        'Report submitted for reviewer triage. Your identity is kept private from employers.',
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

trustRouter.get(
  '/admin/queue',
  requireAuth,
  requireRole('admin'),
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [pendingCompanies, pendingJobs, openReports, recentReviews] = await Promise.all([
        Company.find({
          reviewStatus: { $in: ['submitted', 'under_review', 'more_info_requested'] }
        })
          .sort({ updatedAt: 1 })
          .lean(),
        Job.find({ status: { $in: ['pending_review', 'reconfirmation_due'] } })
          .populate('companyId', 'name domain reviewStatus')
          .sort({ createdAt: 1 })
          .lean(),
        Report.find({ status: { $in: ['open', 'investigating'] } })
          .populate('jobId', 'title status')
          .populate('companyId', 'name domain')
          .sort({ createdAt: 1 })
          .lean(),
        VerificationReview.find()
          .populate('companyId', 'name domain')
          .populate('jobId', 'title')
          .populate('reviewerId', 'name email')
          .sort({ createdAt: -1 })
          .limit(30)
          .lean()
      ]);

      sendSuccess(res, {
        pendingCompanies,
        pendingJobs,
        openReports,
        recentReviews
      });
    } catch (err) {
      next(err);
    }
  }
);

trustRouter.post(
  '/admin/companies/:id/review',
  requireAuth,
  requireRole('admin'),
  validate({ body: reviewCompanySchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const company = await Company.findById(req.params.id);
      if (!company) {
        throw new AppError(404, 'COMPANY_NOT_FOUND', 'Company not found.');
      }

      company.reviewStatus = req.body.status;
      company.reviewedBy = req.user!.id as unknown as typeof company.ownerUserId;
      company.reviewedAt = new Date();
      company.reviewNote = req.body.reason;
      await company.save();

      const review = await VerificationReview.create({
        targetType: 'company',
        companyId: company._id,
        evidenceType: req.body.evidenceType,
        status: req.body.status,
        reviewerId: req.user!.id,
        reason: req.body.reason
      });

      await Notification.create({
        userId: company.ownerUserId,
        type: 'verification_update',
        title: `Company review: ${req.body.status}`,
        message: `Reviewer decision for ${company.name}: ${req.body.reason}`,
        link: '/employer/company'
      });

      sendSuccess(res, { company, review }, 'Company review decision recorded.');
    } catch (err) {
      next(err);
    }
  }
);

trustRouter.post(
  '/admin/jobs/:id/review',
  requireAuth,
  requireRole('admin'),
  validate({ body: reviewJobSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id);
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }

      job.status = req.body.status;
      job.reviewedBy = req.user!.id as unknown as typeof job.createdByUserId;
      job.reviewedAt = new Date();
      job.reviewNote = req.body.reason;
      if (req.body.status === 'approved') {
        job.confirmedAt = new Date();
      }
      await job.save();

      const review = await VerificationReview.create({
        targetType: 'job',
        companyId: job.companyId,
        jobId: job._id,
        evidenceType: 'listing_details',
        status: req.body.status === 'approved' ? 'approved' : req.body.status === 'rejected' ? 'rejected' : 'revoked',
        reviewerId: req.user!.id,
        reason: req.body.reason
      });

      const company = await Company.findById(job.companyId).lean();
      if (company) {
        await Notification.create({
          userId: company.ownerUserId,
          type: 'verification_update',
          title: `Listing "${job.title}": ${req.body.status}`,
          message: req.body.reason,
          link: '/employer/jobs'
        });
      }

      sendSuccess(res, { job, review }, 'Listing review decision recorded.');
    } catch (err) {
      next(err);
    }
  }
);

trustRouter.patch(
  '/admin/reports/:id',
  requireAuth,
  requireRole('admin'),
  validate({ body: resolveReportSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const report = await Report.findById(req.params.id);
      if (!report) {
        throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found.');
      }

      report.status = req.body.status;
      report.resolutionNote = req.body.resolutionNote;
      report.reviewedBy = req.user!.id as unknown as typeof report.reporterId;
      report.reviewedAt = new Date();
      await report.save();

      if (req.body.closeListing) {
        await Job.findByIdAndUpdate(report.jobId, {
          $set: { status: 'closed', reviewNote: `Closed after report review: ${req.body.resolutionNote}` }
        });
      }

      sendSuccess(res, { report }, 'Report updated.');
    } catch (err) {
      next(err);
    }
  }
);
