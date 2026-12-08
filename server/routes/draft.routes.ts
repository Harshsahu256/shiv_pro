/**
 * Draft Board Routes
 */
import { Router } from 'express';
import { DraftController } from '../controllers/draft.controller.js';

const router = Router();

router.get('/', DraftController.getDraft);
router.post('/', DraftController.saveDraft);
router.delete('/', DraftController.resetDraft);

export default router;
