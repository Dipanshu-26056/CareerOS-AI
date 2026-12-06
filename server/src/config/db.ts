import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';
import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

export async function connectDatabase(): Promise<typeof mongoose> {
  if (!env.mongodbUri) {
    throw new Error(
      'MONGODB_URI is not set. Add your MongoDB Atlas or local MongoDB connection string in server/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000
  });

  logger.info('Connected to MongoDB', {
    host: connection.connection.host,
    dbName: connection.connection.name
  });

  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseHealth(): { connected: boolean; state: string } {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] || 'unknown'
  };
}
