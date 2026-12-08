/**
 * Draft Board Controller
 * Handlers for retrieving and updating active unsaved digit board state
 */
import { Request, Response } from 'express';
import { DraftService } from '../services/draft.service.js';
import { validateDraftInput } from '../models/draft.model.js';
import { SSEService } from '../services/sse.service.js';

export class DraftController {
  /**
   * GET /api/draft
   */
  static getDraft(_req: Request, res: Response): void {
    try {
      const draft = DraftService.getDraft();
      res.json({ success: true, data: draft });
    } catch (error) {
      console.error('[DraftController.getDraft] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error fetching draft' });
    }
  }

  /**
   * POST /api/draft
   */
  static saveDraft(req: Request, res: Response): void {
    try {
      const validation = validateDraftInput(req.body);
      if (!validation.valid || !validation.data) {
        res.status(400).json({ success: false, errors: validation.errors });
        return;
      }

      const updated = DraftService.saveDraft(validation.data);
      SSEService.broadcast('board:update', updated);
      res.json({ success: true, message: 'Draft saved', data: updated });
    } catch (error) {
      console.error('[DraftController.saveDraft] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error saving draft' });
    }
  }

  /**
   * DELETE /api/draft
   */
  static resetDraft(_req: Request, res: Response): void {
    try {
      const reset = DraftService.resetDraft();
      SSEService.broadcast('board:reset', reset);
      res.json({ success: true, message: 'Draft cleared', data: reset });
    } catch (error) {
      console.error('[DraftController.resetDraft] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error resetting draft' });
    }
  }
}

