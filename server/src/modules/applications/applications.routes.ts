import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { PassportShareLink } from '../assessments/passportShareLink.model.js';
import { SkillRecord } from '../assessments/skillRecord.model.js';
import { Company } from '../companies/company.model.js';
import { Job } from '../jobs/job.model.js';
import { Notification } from '../users/notification.model.js';
import { User } from '../users/user.model.js';
import { Application, type ApplicationStatus } from './application.model.js';
import { canTransitionApplicationStatus } from './applicationTransitions.js';

const applySchema = z.object({
  coverNote: z.string().trim().max(1500).optional(),
  sharedPassportToken: z.string().trim().max(120).optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['viewed', 'shortlisted', 'interview', 'offer', 'rejected']),
  note: z.string().trim().max(500).optional()
});

export const applicationsRouter = Router();

applicationsRouter.post(
  '/jobs/:id/apply',
  requireAuth,
  requireRole('candidate'),
  validate({ body: applySchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.id).lean();
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }
      if (!['approved', 'reconfirmation_due'].includes(job.status)) {
        throw new AppError(400, 'JOB_NOT_OPEN', 'This listing is not currently accepting applications.');
      }
      if (new Date(job.deadline) < new Date()) {
        throw new AppError(400, 'DEADLINE_PASSED', 'The application deadline for this role has passed.');
      }

      const existing = await Application.findOne({
        jobId: job._id,
        candidateId: req.user!.id
      }).lean();
      if (existing) {
        throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied to this listing.');
      }

      if (req.body.sharedPassportToken) {
        const shareLink = await PassportShareLink.findOne({
          token: req.body.sharedPassportToken,
          userId: req.user!.id,
          revokedAt: { $exists: false }
        }).lean();
        if (!shareLink || (shareLink.expiresAt && shareLink.expiresAt < new Date())) {
          throw new AppError(400, 'INVALID_PASSPORT_TOKEN', 'Selected Skill Passport share link is invalid or expired.');
        }
      }

      const candidate = await User.findById(req.user!.id).lean();
      const application = await Application.create({
        jobId: job._id,
        candidateId: req.user!.id,
        companyId: job.companyId,
        status: 'applied',
        coverNote: req.body.coverNote || '',
        resumeLinkSnapshot: candidate?.resumeLink || '',
        sharedPassportToken: req.body.sharedPassportToken || undefined,
        statusHistory: [
          {
            status: 'applied',
            changedByUserId: req.user!.id,
            changedByRole: 'candidate',
            note: 'Application submitted by candidate.',
            changedAt: new Date()
          }
        ]
      });

      const company = await Company.findById(job.companyId).lean();
      if (company) {
        await Notification.create({
          userId: company.ownerUserId,
          type: 'application_status',
          title: `New applicant for ${job.title}`,
          message: `${req.user!.name} applied to ${job.title}.`,
          link: `/employer/jobs/${job._id}/applicants`
        });
      }

      sendSuccess(res, { application }, 'Application submitted.', 201);
    } catch (err) {
      next(err);
    }
  }
);

applicationsRouter.get(
  '/me',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const applications = await Application.find({ candidateId: req.user!.id })
        .populate({
          path: 'jobId',
          select: 'title location workMode deadline status stipend',
          populate: { path: 'companyId', select: 'name domain reviewStatus' }
        })
        .sort({ appliedAt: -1 })
        .lean();

      sendSuccess(res, { applications });
    } catch (err) {
      next(err);
    }
  }
);

applicationsRouter.patch(
  '/me/:id/withdraw',
  requireAuth,
  requireRole('candidate'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const application = await Application.findById(req.params.id);
      if (!application) {
        throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
      }
      if (application.candidateId.toString() !== req.user!.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only withdraw your own applications.');
      }
      if (!canTransitionApplicationStatus(application.status, 'withdrawn')) {
        throw new AppError(400, 'INVALID_TRANSITION', `Cannot withdraw from status "${application.status}".`);
      }

      application.status = 'withdrawn';
      application.statusHistory.push({
        status: 'withdrawn',
        changedByUserId: application.candidateId,
        changedByRole: 'candidate',
        note: 'Withdrawn by candidate.',
        changedAt: new Date()
      });
      await application.save();

      sendSuccess(res, { application }, 'Application withdrawn.');
    } catch (err) {
      next(err);
    }
  }
);

applicationsRouter.get(
  '/employer/jobs/:jobId',
  requireAuth,
  requireRole('employer', 'admin'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const job = await Job.findById(req.params.jobId).lean();
      if (!job) {
        throw new AppError(404, 'JOB_NOT_FOUND', 'Listing not found.');
      }
      if (req.user!.role !== 'admin') {
        const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
        if (!company || job.companyId.toString() !== company._id.toString()) {
          throw new AppError(403, 'FORBIDDEN', 'You can only view applicants for your own listings.');
        }
      }

      const applications = await Application.find({ jobId: job._id })
        .populate('candidateId', 'name email skills education bio resumeLink')
        .sort({ appliedAt: -1 })
        .lean();

      // Only resolve Skill Passport records if the candidate explicitly shared a non-revoked token
      const enriched = await Promise.all(
        applications.map(async (app) => {
          let sharedSkillRecords: unknown[] = [];
          if (app.sharedPassportToken) {
            const link = await PassportShareLink.findOne({
              token: app.sharedPassportToken,
              revokedAt: { $exists: false }
            }).lean();
            if (link && (!link.expiresAt || link.expiresAt > new Date())) {
              sharedSkillRecords = await SkillRecord.find({
                _id: { $in: link.includedRecordIds }
              }).lean();
            }
          }
          return {
            ...app,
            sharedSkillRecords
          };
        })
      );

      sendSuccess(res, { job, applications: enriched });
    } catch (err) {
      next(err);
    }
  }
);

applicationsRouter.patch(
  '/:id/status',
  requireAuth,
  requireRole('employer', 'admin'),
  validate({ body: updateStatusSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const application = await Application.findById(req.params.id);
      if (!application) {
        throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
      }

      if (req.user!.role !== 'admin') {
        const company = await Company.findOne({ ownerUserId: req.user!.id }).lean();
        if (!company || application.companyId.toString() !== company._id.toString()) {
          throw new AppError(403, 'FORBIDDEN', 'You can only update applicants for your own company.');
        }
      }

      const nextStatus = req.body.status as ApplicationStatus;
      if (!canTransitionApplicationStatus(application.status, nextStatus)) {
        throw new AppError(
          400,
          'INVALID_STATUS_TRANSITION',
          `Transition from "${application.status}" to "${nextStatus}" is not allowed.`
        );
      }

      application.status = nextStatus;
      application.statusHistory.push({
        status: nextStatus,
        changedByUserId: application.candidateId, // replaced cleanly below via ObjectId cast
        changedByRole: req.user!.role,
        note: req.body.note || `Updated to ${nextStatus}`,
        changedAt: new Date()
      });
      // Set exact reviewer userId
      application.statusHistory[application.statusHistory.length - 1].changedByUserId =
        req.user!.id as unknown as typeof application.candidateId;

      await application.save();

      const job = await Job.findById(application.jobId).lean();
      await Notification.create({
        userId: application.candidateId,
        type: 'application_status',
        title: `Application status: ${nextStatus}`,
        message: `Your application for ${job?.title || 'an internship'} moved to "${nextStatus}".${
          req.body.note ? ` Note: ${req.body.note}` : ''
        }`,
        link: '/candidate/applications'
      });

      sendSuccess(res, { application }, 'Application status updated.');
    } catch (err) {
      next(err);
    }
  }
);
