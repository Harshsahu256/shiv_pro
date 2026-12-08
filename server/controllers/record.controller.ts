/**
 * Record Controller
 * Request handlers for Saved Records endpoints
 */
import { Request, Response } from 'express';
import { RecordService } from '../services/record.service.js';
import { validateRecordInput, RecordFilterQuery } from '../models/record.model.js';
import { SSEService } from '../services/sse.service.js';

export class RecordController {
  /**
   * GET /api/records
   */
  static listRecords(req: Request, res: Response): void {
    try {
      const query: RecordFilterQuery = {
        search: req.query.search as string,
        dateISO: req.query.date as string || req.query.dateISO as string,
        resultDigit: req.query.digit !== undefined ? parseInt(req.query.digit as string, 10) : undefined,
        limit: req.query.limit !== undefined ? parseInt(req.query.limit as string, 10) : undefined,
        offset: req.query.offset !== undefined ? parseInt(req.query.offset as string, 10) : undefined,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as any,
      };

      const result = RecordService.listRecords(query);
      res.json({
        success: true,
        data: result.records,
        meta: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
        },
      });
    } catch (error) {
      console.error('[RecordController.listRecords] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error fetching records' });
    }
  }

  /**
   * GET /api/records/:id
   */
  static getRecordById(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const record = RecordService.getRecordById(id);
      if (!record) {
        res.status(404).json({ success: false, error: `Record with id "${id}" not found` });
        return;
      }
      res.json({ success: true, data: record });
    } catch (error) {
      console.error('[RecordController.getRecordById] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error fetching record' });
    }
  }

  /**
   * POST /api/records
   */
  static createRecord(req: Request, res: Response): void {
    try {
      const validation = validateRecordInput(req.body);
      if (!validation.valid || !validation.data) {
        res.status(400).json({ success: false, errors: validation.errors });
        return;
      }

      const created = RecordService.createRecord(validation.data);
      SSEService.broadcast('record:created', created);
      res.status(201).json({
        success: true,
        message: 'Record saved successfully',
        data: created,
      });
    } catch (error) {
      console.error('[RecordController.createRecord] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error creating record' });
    }
  }

  /**
   * PUT /api/records/:id
   */
  static updateRecord(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const updated = RecordService.updateRecord(id, req.body);
      if (!updated) {
        res.status(404).json({ success: false, error: `Record with id "${id}" not found` });
        return;
      }
      SSEService.broadcast('record:updated', updated);
      res.json({ success: true, message: 'Record updated successfully', data: updated });
    } catch (error) {
      console.error('[RecordController.updateRecord] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error updating record' });
    }
  }

  /**
   * DELETE /api/records/:id
   */
  static deleteRecord(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const deleted = RecordService.deleteRecord(id);
      if (!deleted) {
        res.status(404).json({ success: false, error: `Record with id "${id}" not found` });
        return;
      }
      SSEService.broadcast('record:deleted', { id });
      res.json({ success: true, message: `Record "${id}" deleted successfully` });
    } catch (error) {
      console.error('[RecordController.deleteRecord] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error deleting record' });
    }
  }

  /**
   * DELETE /api/records
   */
  static clearAllRecords(_req: Request, res: Response): void {
    try {
      RecordService.clearAllRecords();
      SSEService.broadcast('record:cleared', {});
      res.json({ success: true, message: 'All saved records cleared successfully' });
    } catch (error) {
      console.error('[RecordController.clearAllRecords] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error clearing records' });
    }
  }


  /**
   * GET /api/records/export
   */
  static exportRecords(_req: Request, res: Response): void {
    try {
      const { records } = RecordService.listRecords();
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="digit-ledger-records-${Date.now()}.json"`);
      res.json({ exportedAt: new Date().toISOString(), records });
    } catch (error) {
      console.error('[RecordController.exportRecords] Error:', error);
      res.status(500).json({ success: false, error: 'Internal server error exporting records' });
    }
  }
}
