/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SavedRecord } from '../types';

const RECORDS_STORAGE_KEY = 'digit_ledger_saved_records_v3';
const DRAFT_STORAGE_KEY = 'digit_ledger_board_draft_v3';

// One-time cleanup of all previous test, sample, and dummy records
if (typeof window !== 'undefined') {
  try {
    const isWiped = localStorage.getItem('digit_ledger_records_wiped_clean_v3');
    if (!isWiped) {
      localStorage.removeItem('digit_ledger_saved_records_v1');
      localStorage.removeItem('digit_ledger_saved_records_v2');
      localStorage.removeItem('digit_ledger_saved_records_v3');
      localStorage.removeItem('digit_ledger_board_draft_v1');
      localStorage.removeItem('digit_ledger_board_draft_v2');
      localStorage.removeItem('digit_ledger_board_draft_v3');
      localStorage.setItem('digit_ledger_records_wiped_clean_v3', 'true');
    }
  } catch {
    // Ignore error
  }
}

export function getSavedRecords(): SavedRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item: any) => ({
        ...item,
        dateISO: item.dateISO || (item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
      }));
    }
    return [];
  } catch (err) {
    console.error('Failed to load saved records from localStorage:', err);
    return [];
  }
}

export function saveRecordsToStorage(records: SavedRecord[]): void {
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to persist records to localStorage:', err);
  }
}

export function clearAllSavedRecordsFromStorage(): void {
  try {
    localStorage.removeItem(RECORDS_STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear records:', err);
  }
}

export function saveDraftState(data: unknown): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save draft board:', err);
  }
}

export function getDraftState<T>(): T | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function clearDraftState(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore error
  }
}
