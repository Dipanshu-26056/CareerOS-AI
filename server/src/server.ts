import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  try {
    await connectDatabase();
  } catch (err) {
    logger.error('Failed to connect to MongoDB on startup', {
      message: err instanceof Error ? err.message : 'Unknown DB error'
    });
    process.exit(1);
  }

  const app = createApp();
  app.listen(env.port, () => {
    logger.info('CareerOS AI server listening', {
      port: env.port,
      nodeEnv: env.nodeEnv,
      clientOrigin: env.clientOrigin
    });
  });
}

bootstrap();
