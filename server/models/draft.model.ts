/**
 * Draft Board Model & Validation
 */

export interface DigitAmountEntry {
  id: string;
  amount: number;
  addedAt: number;
}

export interface DigitData {
  digit: number; // 0 to 9
  total: number;
  entries: DigitAmountEntry[];
}

export interface QuickEntryMessage {
  id: string;
  rawText: string;
  digits: number[];
  amountPerDigit: number;
  totalAmount: number;
  timestamp: number;
}

export interface DraftState {
  digits: DigitData[];
  selectedResultDigit?: number | null;
  quickMessages?: QuickEntryMessage[];
  updatedAt: number;
}

export function createDefaultDraftState(): DraftState {
  return {
    digits: Array.from({ length: 10 }, (_, i) => ({
      digit: i,
      total: 0,
      entries: [],
    })),
    selectedResultDigit: null,
    quickMessages: [],
    updatedAt: Date.now(),
  };
}

export function validateDraftInput(data: unknown): { valid: boolean; errors: string[]; data?: Partial<DraftState> } {
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Request body must be an object'] };
  }

  const payload = data as Record<string, unknown>;
  const errors: string[] = [];

  if (payload.digits !== undefined) {
    if (!Array.isArray(payload.digits) || payload.digits.length !== 10) {
      errors.push('digits must be an array of exactly 10 digit objects (0-9)');
    }
  }

  if (payload.selectedResultDigit !== undefined && payload.selectedResultDigit !== null) {
    const val = payload.selectedResultDigit;
    if (typeof val !== 'number' || val < 0 || val > 9 || !Number.isInteger(val)) {
      errors.push('selectedResultDigit must be null or an integer from 0 to 9');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], data: payload as Partial<DraftState> };
}
