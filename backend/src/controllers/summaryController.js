import { recordService } from '../services/recordService.js';
import { getDBStatus } from '../config/db.js';
import { formatINR } from '../utils/calculations.js';

export const summaryController = {
  /**
   * GET /api/summary
   * Provides summary card statistics: GRAND TOTAL | LOSE | HISAB
   */
  async getSummary(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(503).json({
          success: false,
          error: 'Database unavailable',
          message: 'Local MongoDB service is not connected.',
          dbStatus,
        });
      }

      const { date } = req.query;
      const stats = await recordService.getSummary({ date });

      return res.status(200).json({
        success: true,
        data: {
          grandTotal: stats.grandTotal,
          lose: stats.totalLose,
          hisab: stats.totalHisab,
          // Formatted versions for convenience
          formatted: {
            grandTotal: formatINR(stats.grandTotal),
            lose: formatINR(stats.totalLose),
            hisab: formatINR(stats.totalHisab),
          },
          totalRecords: stats.totalRecords,
          digitFrequency: stats.digitFrequency,
          averageTurnover: stats.averageTurnover,
          // Legacy aliases for backward compatibility
          totalTurnover: stats.grandTotal,
          totalProfit: stats.totalHisab,
          totalLose: stats.totalLose,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};
