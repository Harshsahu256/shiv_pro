/**
 * Server Configuration & Environment Variables
 */
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV !== 'production',
  dataDir: path.resolve(process.cwd(), 'data'),
  recordsFile: path.resolve(process.cwd(), 'data', 'records.json'),
  draftFile: path.resolve(process.cwd(), 'data', 'draft.json'),
  usersFile: path.resolve(process.cwd(), 'data', 'users.json'),
  chatFile: path.resolve(process.cwd(), 'data', 'chat_messages.json'),
  sessionsFile: path.resolve(process.cwd(), 'data', 'sessions.json'),
  clientsFile: path.resolve(process.cwd(), 'data', 'clients.json'),
  clientMetaFile: path.resolve(process.cwd(), 'data', 'client_meta.json'),
  appUrl: process.env.APP_URL || 'http://localhost:3000',
};

