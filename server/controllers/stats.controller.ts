/**
 * Statistics & Analytics Controller
 */
import { Request, Response } from 'express';
import { RecordService } from '../services/record.service.js';

export class StatsController {
  /**
   * GET /api/stats
   */
  static getStats(_req: Request, res: Response): void {
    try {
      const stats = RecordService.getStatistics();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('[StatsController.getStats] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error computing statistics' });
    }
  }
}
