import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skipInTest = (): boolean => env.nodeEnv === 'test';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in a few minutes.'
    }
  }
});

export const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'AI request limit reached. Please wait a few minutes before trying again.'
    }
  }
});
