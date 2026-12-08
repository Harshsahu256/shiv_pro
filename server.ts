/**
 * Full-Stack Application Server
 * Serves backend REST API routes under /api and integrates Vite middleware in development
 */
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './server/routes/index.js';
import { requestLogger } from './server/middleware/requestLogger.js';
import { errorHandler } from './server/middleware/errorHandler.js';
import { initMongoAtlas } from './server/config/database.js';
import { flushMongoQueues } from './server/config/mongoStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Connect to MongoDB Atlas and hydrate existing collections before accepting requests
  await initMongoAtlas().catch((err) => console.error('[Server] MongoDB Atlas init error:', err));

  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  const isProduction = process.env.NODE_ENV === 'production';

  // Core Middlewares
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(requestLogger);

  // API Routes
  app.use('/api', apiRouter);

  if (!isProduction) {
    // Development: mount Vite middlewares
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve built static client files
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // Central Error Handler
  app.use(errorHandler);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] DigitLedger server running on port ${PORT} (NODE_ENV=${process.env.NODE_ENV || 'development'})`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}, flushing MongoDB writes...`);
    await flushMongoQueues().catch(() => undefined);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
