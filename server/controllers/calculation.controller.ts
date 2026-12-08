/**
 * Calculation Controller
 * Exposes endpoints for calculating Grand Total, Winning Total, Lose, Hisab/Profit, and parsing quick entries
 */
import { Request, Response } from 'express';
import { CalculationService } from '../services/calculation.service.js';

export class CalculationController {
  /**
   * POST /api/calculate
   * Body: { digitTotals: Record<number, number>, winningDigit: number }
   * Formula: Profit = Grand Total - (Winning Digit Total * 10)
   */
  static calculate(req: Request, res: Response): void {
    try {
      const { digitTotals, winningDigit } = req.body;
      if (!digitTotals || typeof digitTotals !== 'object') {
        res.status(400).json({ success: false, error: 'digitTotals must be an object mapping digits 0-9 to amounts' });
        return;
      }

      if (winningDigit === undefined || typeof winningDigit !== 'number' || winningDigit < 0 || winningDigit > 9) {
        res.status(400).json({ success: false, error: 'winningDigit must be an integer between 0 and 9' });
        return;
      }

      const result = CalculationService.calculateGameSummary(digitTotals, winningDigit);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error('[CalculationController.calculate] Error:', error);
      res.status(500).json({ success: false, error: 'Calculation failed' });
    }
  }

  /**
   * POST /api/calculate/parse-entry
   * Body: { rawInput: string }
   * Supports unspaced combinations, spaced combinations, repeated digits
   */
  static parseEntry(req: Request, res: Response): void {
    try {
      const { rawInput } = req.body;
      if (typeof rawInput !== 'string') {
        res.status(400).json({ success: false, error: 'rawInput must be a string' });
        return;
      }

      const parsed = CalculationService.parseQuickEntry(rawInput);
      if (!parsed.valid) {
        res.status(400).json({ success: false, error: parsed.error });
        return;
      }

      res.json({ success: true, data: parsed });
    } catch (error) {
      console.error('[CalculationController.parseEntry] Error:', error);
      res.status(500).json({ success: false, error: 'Parsing failed' });
    }
  }
}
