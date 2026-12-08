/**
 * Record Model & Validation
 */

export interface SavedRecord {
  id: string;
  title: string;
  resultDigit: number; // 0 to 9
  grandTotal: number;
  digitTotals: Record<number, number>; // {0: ₹..., 1: ₹..., etc}
  profit: number; // Grand Total - (Winning Digit Total * 10)
  lose: number; // Winning Digit Total * 10
  netPnL: number; // Profit - Lose
  dateFormatted: string;
  timeFormatted?: string;
  dateISO: string; // YYYY-MM-DD
  timestamp: number;
}

export interface CreateRecordInput {
  title: string;
  resultDigit: number;
  digitTotals: Record<number, number>;
  grandTotal?: number;
  profit?: number;
  lose?: number;
  dateFormatted?: string;
  timeFormatted?: string;
  dateISO?: string;
  timestamp?: number;
}

export interface UpdateRecordInput {
  title?: string;
  resultDigit?: number;
  digitTotals?: Record<number, number>;
}

export interface RecordFilterQuery {
  search?: string;
  dateISO?: string;
  resultDigit?: number;
  limit?: number;
  offset?: number;
  sortBy?: 'timestamp' | 'grandTotal' | 'profit';
  sortOrder?: 'asc' | 'desc';
}

export function validateRecordInput(data: unknown): { valid: boolean; errors: string[]; data?: CreateRecordInput } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const payload = data as Partial<CreateRecordInput>;

  if (typeof payload.title !== 'string' || !payload.title.trim()) {
    errors.push('title is required and must be a non-empty string');
  }

  if (typeof payload.resultDigit !== 'number' || payload.resultDigit < 0 || payload.resultDigit > 9 || !Number.isInteger(payload.resultDigit)) {
    errors.push('resultDigit must be an integer between 0 and 9');
  }

  if (!payload.digitTotals || typeof payload.digitTotals !== 'object') {
    errors.push('digitTotals must be an object mapping digits 0-9 to amounts');
  } else {
    for (let i = 0; i <= 9; i++) {
      const val = payload.digitTotals[i];
      if (val !== undefined && (typeof val !== 'number' || val < 0 || isNaN(val))) {
        errors.push(`digitTotals[${i}] must be a non-negative number`);
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: {
      title: payload.title!.trim(),
      resultDigit: payload.resultDigit!,
      digitTotals: payload.digitTotals!,
      grandTotal: payload.grandTotal,
      profit: payload.profit,
      lose: payload.lose,
      dateFormatted: payload.dateFormatted,
      timeFormatted: payload.timeFormatted,
      dateISO: payload.dateISO,
      timestamp: payload.timestamp,
    },
  };
}
