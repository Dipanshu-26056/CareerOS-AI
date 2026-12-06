import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getDatabaseHealth } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { aiRouter } from './modules/ai/ai.routes.js';
import { applicationsRouter } from './modules/applications/applications.routes.js';
import { assessmentsRouter } from './modules/assessments/assessments.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { companiesRouter } from './modules/companies/companies.routes.js';
import { jobsRouter } from './modules/jobs/jobs.routes.js';
import { trustRouter } from './modules/trust/trust.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { sendSuccess } from './utils/response.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS']
    })
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    const db = getDatabaseHealth();
    sendSuccess(res, {
      status: 'ok',
      service: 'careeros-ai-api',
      timestamp: new Date().toISOString(),
      database: db
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/me', usersRouter);
  app.use('/api/companies', companiesRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/applications', applicationsRouter);
  app.use('/api/trust', trustRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/assessments', assessmentsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
