/**
 * Calculation Routes
 */
import { Router } from 'express';
import { CalculationController } from '../controllers/calculation.controller.js';

const router = Router();

router.post('/', CalculationController.calculate);
router.post('/parse-entry', CalculationController.parseEntry);

export default router;
