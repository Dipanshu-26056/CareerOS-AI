import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { clearAuthCookie, requireAuth, type AuthenticatedRequest } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/response.js';
import { serializeSafeUser } from '../auth/auth.service.js';
import { Notification } from './notification.model.js';
import { User } from './user.model.js';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  interests: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  bio: z.string().trim().max(800).optional(),
  resumeLink: z
    .union([z.string().trim().url('Resume link must be a valid URL'), z.literal('')])
    .optional(),
  education: z
    .object({
      institution: z.string().trim().max(160).optional(),
      degree: z.string().trim().max(120).optional(),
      fieldOfStudy: z.string().trim().max(120).optional(),
      graduationYear: z.number().int().min(1990).max(2035).optional()
    })
    .optional()
});

export const usersRouter = Router();

usersRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user || user.isDeleted) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }
    sendSuccess(res, { user: serializeSafeUser(user) });
  } catch (err) {
    next(err);
  }
});

usersRouter.patch(
  '/',
  requireAuth,
  validate({ body: updateProfileSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const updated = await User.findOneAndUpdate(
        { _id: req.user!.id, isDeleted: false },
        { $set: req.body },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
      }
      sendSuccess(res, { user: serializeSafeUser(updated) }, 'Profile updated.');
    } catch (err) {
      next(err);
    }
  }
);

usersRouter.delete('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const deletedEmail = `deleted_${req.user!.id}@removed.careeros.local`;
    await User.findByIdAndUpdate(req.user!.id, {
      $set: {
        name: 'Deleted User',
        email: deletedEmail,
        skills: [],
        interests: [],
        bio: '',
        resumeLink: '',
        education: undefined,
        isDeleted: true
      }
    });
    clearAuthCookie(res);
    sendSuccess(
      res,
      { deleted: true },
      'Account profile deactivated and personal details cleared.'
    );
  } catch (err) {
    next(err);
  }
});

usersRouter.get(
  '/notifications',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const notifications = await Notification.find({ userId: req.user!.id })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      sendSuccess(res, { notifications });
    } catch (err) {
      next(err);
    }
  }
);

usersRouter.patch(
  '/notifications/:id/read',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user!.id },
        { $set: { read: true } },
        { new: true }
      ).lean();
      if (!notification) {
        throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
      }
      sendSuccess(res, { notification });
    } catch (err) {
      next(err);
    }
  }
);
