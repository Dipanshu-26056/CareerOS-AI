import type { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200
): Response {
  const payload: { data: T; message?: string } = { data };
  if (message) {
    payload.message = message;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): Response {
  const errorBody: { code: string; message: string; details?: unknown } = {
    code,
    message
  };
  if (details !== undefined) {
    errorBody.details = details;
  }
  return res.status(statusCode).json({ error: errorBody });
}
