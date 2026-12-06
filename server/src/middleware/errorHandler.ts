import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(_req: Request, res: Response): Response {
  return sendError(res, 404, 'NOT_FOUND', 'The requested endpoint was not found.');
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const formatted = err.errors.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message
    }));
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Please check the submitted fields.',
      formatted
    );
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, 400, 'INVALID_ID', 'Invalid resource identifier format.');
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    return sendError(
      res,
      409,
      'DUPLICATE_RESOURCE',
      'A record with these unique fields already exists.'
    );
  }

  const errMessage = err instanceof Error ? err.message : 'Unknown internal error';
  logger.error('Unhandled request error', {
    method: req.method,
    path: req.originalUrl,
    message: errMessage
  });

  return sendError(
    res,
    500,
    'INTERNAL_ERROR',
    'An unexpected server error occurred. Please try again later.'
  );
}
