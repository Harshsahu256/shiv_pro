/**
 * Client Weekly Ledger Model & Validation
 */

export type WeekDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export const WEEK_DAYS: WeekDayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export interface ClientDaysMap {
  mon: number | null;
  tue: number | null;
  wed: number | null;
  thu: number | null;
  fri: number | null;
  sat: number | null;
}

export interface ClientLedgerEntry {
  id: string;
  name: string;
  days: ClientDaysMap;
  createdAt: number;
  updatedAt: number;
}

export interface ClientMetaStored {
  lockedDays: WeekDayKey[];
  editPasswordSalt?: string;
  editPasswordHash?: string;
  updatedAt: number;
}

export interface ClientMetaPublic {
  lockedDays: WeekDayKey[];
  hasEditPassword: boolean;
}

export function createEmptyDays(): ClientDaysMap {
  return {
    mon: null,
    tue: null,
    wed: null,
    thu: null,
    fri: null,
    sat: null,
  };
}

export function isValidWeekDay(day: unknown): day is WeekDayKey {
  return typeof day === 'string' && (WEEK_DAYS as string[]).includes(day);
}

export function validateClientName(name: unknown): { valid: boolean; error?: string; cleanName?: string } {
  if (typeof name !== 'string' || !name.trim()) {
    return { valid: false, error: 'Client name is required.' };
  }
  const cleanName = name.trim();
  if (cleanName.length > 80) {
    return { valid: false, error: 'Client name must be 80 characters or fewer.' };
  }
  return { valid: true, cleanName };
}

export function validateDayAmount(amount: unknown): { valid: boolean; error?: string; value?: number | null } {
  if (amount === null || amount === undefined || amount === '') {
    return { valid: true, value: null };
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return { valid: false, error: 'Amount must be a valid finite number.' };
  }
  if (Math.abs(amount) > 1_000_000_000) {
    return { valid: false, error: 'Amount exceeds allowed limit.' };
  }
  return { valid: true, value: amount };
}
