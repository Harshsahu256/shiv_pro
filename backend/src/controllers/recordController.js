import { recordService } from '../services/recordService.js';
import { getDBStatus } from '../config/db.js';

export const recordController = {
  /**
   * GET /api/records
   */
  async getRecords(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(503).json({
          success: false,
          error: 'Database unavailable',
          message: 'Local MongoDB service is not connected. Please ensure MongoDB is running at ' + dbStatus.uri,
          dbStatus,
        });
      }

      const { search, date, digit } = req.query;
      const records = await recordService.getRecords({ search, date, digit });

      return res.status(200).json({
        success: true,
        data: records,
        meta: {
          total: records.length,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/records
   */
  async createRecord(req, res, next) {
    try {
      const dbStatus = getDBStatus();
      if (!dbStatus.isConnected) {
        return res.status(503).json({
          success: false,
          error: 'Database unavailable',
          message: 'Cannot save record: Local MongoDB service is not connected. Please ensure MongoDB is running at ' + dbStatus.uri,
          dbStatus,
        });
      }

      const record = await recordService.createRecord(req.body);

      return res.status(201).json({
        success: true,
        data: record,
        message: 'Record successfully saved to MongoDB',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/records/:id
   */
  async getRecordById(req, res, next) {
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

      const { id } = req.params;
      const record = await recordService.getRecordById(id);

      if (!record) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `Record with id ${id} not found`,
        });
      }

      return res.status(200).json({
        success: true,
        data: record,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/records/:id
   */
  async deleteRecord(req, res, next) {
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

      const { id } = req.params;
      const deleted = await recordService.deleteRecord(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `Record with id ${id} not found`,
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Record successfully deleted from MongoDB',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/records (Clear all records)
   */
  async clearAllRecords(req, res, next) {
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

      const count = await recordService.clearAllRecords();

      return res.status(200).json({
        success: true,
        message: `All ${count} records successfully cleared from MongoDB`,
        deletedCount: count,
      });
    } catch (error) {
      next(error);
    }
  },
};
