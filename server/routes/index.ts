/**
 * Main API Router
 */
import { Router } from 'express';
import { isAtlasConnected } from '../config/database.js';
import recordRoutes from './record.routes.js';
import draftRoutes from './draft.routes.js';
import calculationRoutes from './calculation.routes.js';
import statsRoutes from './stats.routes.js';
import authRoutes from './auth.routes.js';
import chatRoutes from './chat.routes.js';
import clientRoutes from './client.routes.js';

const apiRouter = Router();

// Health Check
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'DigitLedger Backend API',
    mongoConnected: isAtlasConnected(),
    uptime: process.uptime(),
    timestamp: Date.now(),
  });
});

// Resource Routers
apiRouter.use('/auth', authRoutes);
apiRouter.use('/chat', chatRoutes);
apiRouter.use('/clients', clientRoutes);
apiRouter.use('/records', recordRoutes);
apiRouter.use('/draft', draftRoutes);
apiRouter.use('/calculate', calculationRoutes);
apiRouter.use('/stats', statsRoutes);

export default apiRouter;

