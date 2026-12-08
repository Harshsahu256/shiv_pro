import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { getDBStatus } from './config/db.js';
import recordRoutes from './routes/recordRoutes.js';
import summaryRoutes from './routes/summaryRoutes.js';
import draftRoutes from './routes/draftRoutes.js';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Middleware
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Logging in non-test mode
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  const dbStatus = getDBStatus();
  return res.status(200).json({
    status: 'ok',
    service: 'DigitLedger Backend API',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      type: 'MongoDB Atlas',
      connected: dbStatus.isConnected,
      state: dbStatus.readyStateText,
      targetUri: dbStatus.uri,
      databaseName: dbStatus.databaseName,
      error: dbStatus.error,
    },
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/stats', summaryRoutes); // Alias for stats
app.use('/api/draft', draftRoutes);

// 404 Handler for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'NotFound',
    message: `API endpoint ${req.method} ${req.originalUrl} not found`,
  });
});

// Central Error Handler
app.use(errorHandler);

export default app;
