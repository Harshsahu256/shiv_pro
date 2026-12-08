/**
 * Calculation Service
 * Centralizes all core game and ledger arithmetic according to exact business formulas:
 * 1. Grand Total = sum of amounts on all digits 0-9
 * 2. Winning Digit Total = amount placed on result digit
 * 3. Lose = Winning Digit Total * 10
 * 4. Profit (Hisab) = Grand Total - (Winning Digit Total * 10)
 */

export interface CalculationResult {
  grandTotal: number;
  winningDigit: number;
  winningDigitTotal: number;
  lose: number;
  profit: number; // Hisab
  netPnL: number;
}

export class CalculationService {
  /**
   * Compute Grand Total, Winning Digit Total, Lose, and Profit (Hisab).
   * Exact Formula: Profit = Grand Total - (Winning Digit Total * 10)
   */
  static calculateGameSummary(digitTotals: Record<number, number>, winningDigit: number): CalculationResult {
    let grandTotal = 0;
    for (let i = 0; i <= 9; i++) {
      const amt = Number(digitTotals[i]) || 0;
      grandTotal += amt;
    }

    const winningDigitTotal = Number(digitTotals[winningDigit]) || 0;
    const lose = winningDigitTotal * 10;
    const profit = grandTotal - lose;

    return {
      grandTotal,
      winningDigit,
      winningDigitTotal,
      lose,
      profit,
      netPnL: profit,
    };
  }

  /**
   * Parse quick entry string format e.g. "1234 = 400", "1 2 4 5 = 200", "11223 = 100".
   * Supports:
   * 1. Unspaced digit combinations (e.g. 1234)
   * 2. Spaced digit combinations (e.g. 1 2 3 4)
   * 3. Repeated digits counted separately (e.g. 11223 = 100 adds 100 twice to 1, twice to 2, once to 3)
   */
  static parseQuickEntry(rawInput: string): {
    valid: boolean;
    digits: number[];
    amount: number;
    countPerDigit: Record<number, number>;
    totalAddition: number;
    error?: string;
  } {
    const text = rawInput.trim();
    if (!text) {
      return { valid: false, digits: [], amount: 0, countPerDigit: {}, totalAddition: 0, error: 'Input is empty' };
    }

    // Split by '=', ':', or '-'
    const separatorMatch = text.match(/[=:\-]/);
    if (!separatorMatch) {
      return {
        valid: false,
        digits: [],
        amount: 0,
        countPerDigit: {},
        totalAddition: 0,
        error: 'Format should be: <digits> = <amount> (e.g. 1234 = 200)',
      };
    }

    const sepIndex = separatorMatch.index!;
    const digitsPart = text.slice(0, sepIndex).trim();
    const amountPart = text.slice(sepIndex + 1).trim();

    const amount = parseInt(amountPart.replace(/[^0-9]/g, ''), 10);
    if (isNaN(amount) || amount <= 0) {
      return {
        valid: false,
        digits: [],
        amount: 0,
        countPerDigit: {},
        totalAddition: 0,
        error: 'Please enter a valid positive amount after =',
      };
    }

    // Extract all digits sequentially to preserve order and repetitions
    const extractedDigits: number[] = [];
    const countPerDigit: Record<number, number> = {};

    for (const char of digitsPart) {
      if (char >= '0' && char <= '9') {
        const d = parseInt(char, 10);
        extractedDigits.push(d);
        countPerDigit[d] = (countPerDigit[d] || 0) + 1;
      }
    }

    if (extractedDigits.length === 0) {
      return {
        valid: false,
        digits: [],
        amount,
        countPerDigit: {},
        totalAddition: 0,
        error: 'No valid digits (0-9) found before =',
      };
    }

    const totalAddition = amount * extractedDigits.length;

    return {
      valid: true,
      digits: extractedDigits,
      amount,
      countPerDigit,
      totalAddition,
    };
  }
}
