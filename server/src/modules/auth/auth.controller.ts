import type { NextFunction, Request, Response } from 'express';
import { clearAuthCookie, setAuthCookie, type AuthenticatedRequest } from '../../middleware/auth.js';
import { sendSuccess } from '../../utils/response.js';
import { loginUser, registerUser, serializeSafeUser } from './auth.service.js';
import { User } from '../users/user.model.js';
import { AppError } from '../../utils/AppError.js';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { user, token } = await registerUser(req.body);
    setAuthCookie(res, token);
    sendSuccess(res, { user }, 'Account created successfully.', 201);
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { user, token } = await loginUser(req.body);
    setAuthCookie(res, token);
    sendSuccess(res, { user }, 'Signed in successfully.');
  } catch (err) {
    next(err);
  }
}

export function logoutHandler(_req: Request, res: Response): void {
  clearAuthCookie(res);
  sendSuccess(res, { loggedOut: true }, 'Signed out successfully.');
}

export async function meHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
    }
    const user = await User.findById(req.user.id).lean();
    if (!user || user.isDeleted) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found.');
    }
    sendSuccess(res, { user: serializeSafeUser(user) });
  } catch (err) {
    next(err);
  }
}
