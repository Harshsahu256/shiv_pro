/**
 * Business Calculation Engine for DigitLedger
 * Preserves exact mathematical rules:
 * - Grand Total: Sum of all amounts allocated across digits 0-9
 * - Result / Winning Digit: 0-9
 * - Lose: Winning Digit Amount * 10
 * - Hisab (Net Profit/Loss): Grand Total - (Winning Digit Amount * 10)
 */

export const calculateRecordPnL = (digitTotals = {}, resultDigit = 0) => {
  const normResultDigit = Number(resultDigit);

  // Compute Grand Total across 0-9
  let grandTotal = 0;
  const normalizedDigitTotals = {};

  for (let d = 0; d <= 9; d++) {
    const rawVal = digitTotals[d] !== undefined ? digitTotals[d] : (digitTotals[String(d)] || 0);
    const amount = Math.max(0, Number(rawVal) || 0);
    normalizedDigitTotals[d] = amount;
    grandTotal += amount;
  }

  // Winning Digit Amount
  const winningDigitTotal = normalizedDigitTotals[normResultDigit] || 0;

  // Exact Formula: Lose = Winning Digit Total * 10
  const lose = winningDigitTotal * 10;

  // Exact Formula: Hisab (Profit) = Grand Total - (Winning Digit Total * 10)
  const hisab = grandTotal - lose;
  const profit = hisab; // Profit and Hisab refer to the same settlement value
  const netPnL = hisab;

  return {
    digitTotals: normalizedDigitTotals,
    resultDigit: normResultDigit,
    winningDigitTotal,
    grandTotal,
    lose,
    hisab,
    profit,
    netPnL,
  };
};

export const formatINR = (value) => {
  if (value === undefined || value === null || isNaN(value)) {
    return '₹0';
  }
  const isNegative = value < 0;
  const absVal = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(absVal);
  return `${isNegative ? '-' : ''}₹${formatted}`;
};
