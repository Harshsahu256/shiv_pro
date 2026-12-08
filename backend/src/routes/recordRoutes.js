import { Router } from 'express';
import { recordController } from '../controllers/recordController.js';

const router = Router();

router.get('/', recordController.getRecords);
router.post('/', recordController.createRecord);
router.delete('/', recordController.clearAllRecords);
router.get('/:id', recordController.getRecordById);
router.delete('/:id', recordController.deleteRecord);

export default router;
