/**
 * Saved Records Routes
 */
import { Router } from 'express';
import { RecordController } from '../controllers/record.controller.js';

const router = Router();

// Export records
router.get('/export', RecordController.exportRecords);

// CRUD operations
router.get('/', RecordController.listRecords);
router.get('/:id', RecordController.getRecordById);
router.post('/', RecordController.createRecord);
router.put('/:id', RecordController.updateRecord);
router.delete('/:id', RecordController.deleteRecord);
router.delete('/', RecordController.clearAllRecords);

export default router;
