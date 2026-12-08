import Draft from '../models/Draft.js';
import { getDBStatus } from '../config/db.js';

export const draftController = {
  /**
   * GET /api/draft
   */
  async getDraft(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(200).json({
          success: false,
          message: 'MongoDB offline, client using local state',
          data: null,
        });
      }

      let draft = await Draft.findOne({ key: 'active_draft' }).lean();
      if (!draft) {
        draft = {
          digits: Array.from({ length: 10 }, (_, i) => ({
            digit: i,
            total: 0,
            entries: [],
          })),
          selectedResultDigit: null,
          quickMessages: [],
          updatedAt: Date.now(),
        };
      }

      return res.status(200).json({
        success: true,
        data: draft,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/draft
   */
  async saveDraft(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(200).json({
          success: false,
          message: 'MongoDB offline, draft not saved to DB',
        });
      }

      const { digits, selectedResultDigit, quickMessages } = req.body;

      const draft = await Draft.findOneAndUpdate(
        { key: 'active_draft' },
        {
          digits: digits || [],
          selectedResultDigit: selectedResultDigit ?? null,
          quickMessages: quickMessages || [],
          updatedAt: Date.now(),
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      return res.status(200).json({
        success: true,
        data: draft,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/draft
   */
  async resetDraft(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(200).json({ success: true });
      }

      await Draft.deleteOne({ key: 'active_draft' });
      return res.status(200).json({
        success: true,
        message: 'Draft board reset successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};
