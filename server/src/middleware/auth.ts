import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type UserRole } from '../modules/users/user.model.js';
import { AppError } from '../utils/AppError.js';

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn']
  });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/'
  });
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Your session has expired or is invalid.');
    }

    const user = await User.findOne({ _id: decoded.userId, isDeleted: false }).lean();
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists.');
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
    const user = await User.findOne({ _id: decoded.userId, isDeleted: false }).lean();
    if (user) {
      req.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      };
    }
  } catch {
    // Ignore invalid optional token on public routes
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          'FORBIDDEN',
          `This action requires one of the following roles: ${allowedRoles.join(', ')}.`
        )
      );
    }
    next();
  };
}
