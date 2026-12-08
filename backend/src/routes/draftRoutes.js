import { Router } from 'express';
import { draftController } from '../controllers/draftController.js';

const router = Router();

router.get('/', draftController.getDraft);
router.post('/', draftController.saveDraft);
router.delete('/', draftController.resetDraft);

export default router;
