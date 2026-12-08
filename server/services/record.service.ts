/**
 * Record Service
 * Handles business logic, query filtering, calculations, and data persistence for Saved Records.
 */
import { config } from '../config/env.js';
import { readJsonFile, writeJsonFile } from '../config/database.js';
import { SavedRecord, CreateRecordInput, UpdateRecordInput, RecordFilterQuery } from '../models/record.model.js';
import { CalculationService } from './calculation.service.js';

export class RecordService {
  private static getRecords(): SavedRecord[] {
    return readJsonFile<SavedRecord[]>(config.recordsFile, []);
  }

  private static saveRecords(records: SavedRecord[]): void {
    writeJsonFile(config.recordsFile, records);
  }

  /**
   * List records with flexible search, filtering, sorting, and pagination
   */
  static listRecords(filter: RecordFilterQuery = {}): {
    records: SavedRecord[];
    total: number;
    limit: number;
    offset: number;
  } {
    let records = this.getRecords();

    // 1. Filter by dateISO
    if (filter.dateISO) {
      records = records.filter((r) => r.dateISO === filter.dateISO);
    }

    // 2. Filter by resultDigit
    if (filter.resultDigit !== undefined) {
      records = records.filter((r) => r.resultDigit === filter.resultDigit);
    }

    // 3. Search in title
    if (filter.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      records = records.filter((r) => r.title.toLowerCase().includes(q));
    }

    // 4. Sort
    const sortBy = filter.sortBy || 'timestamp';
    const sortOrder = filter.sortOrder || 'desc';

    records.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'timestamp') {
        comparison = a.timestamp - b.timestamp;
      } else if (sortBy === 'grandTotal') {
        comparison = a.grandTotal - b.grandTotal;
      } else if (sortBy === 'profit') {
        comparison = a.profit - b.profit;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    const total = records.length;
    const offset = filter.offset ? Math.max(0, filter.offset) : 0;
    const limit = filter.limit && filter.limit > 0 ? filter.limit : total;

    const pagedRecords = records.slice(offset, offset + limit);

    return {
      records: pagedRecords,
      total,
      limit,
      offset,
    };
  }

  /**
   * Retrieve a single record by ID
   */
  static getRecordById(id: string): SavedRecord | null {
    const records = this.getRecords();
    return records.find((r) => r.id === id) || null;
  }

  /**
   * Create a new record with guaranteed correct calculations and timestamps
   */
  static createRecord(input: CreateRecordInput): SavedRecord {
    const records = this.getRecords();
    const now = input.timestamp || Date.now();

    // Compute exact formulas
    const calc = CalculationService.calculateGameSummary(input.digitTotals, input.resultDigit);

    const d = new Date(now);
    const dateISO = input.dateISO || d.toISOString().split('T')[0];
    const dateFormatted =
      input.dateFormatted ||
      d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

    const timeFormatted =
      input.timeFormatted ||
      d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

    const newRecord: SavedRecord = {
      id: `rec-${now}-${Math.random().toString(36).substring(2, 8)}`,
      title: input.title,
      resultDigit: input.resultDigit,
      grandTotal: calc.grandTotal,
      digitTotals: input.digitTotals,
      profit: calc.profit,
      lose: calc.lose,
      netPnL: calc.profit,
      dateFormatted,
      timeFormatted,
      dateISO,
      timestamp: now,
    };

    records.unshift(newRecord);
    this.saveRecords(records);
    return newRecord;
  }

  /**
   * Update an existing record
   */
  static updateRecord(id: string, input: UpdateRecordInput): SavedRecord | null {
    const records = this.getRecords();
    const index = records.findIndex((r) => r.id === id);
    if (index === -1) {
      return null;
    }

    const existing = records[index];
    const updatedTitle = input.title !== undefined ? input.title.trim() : existing.title;
    const updatedResultDigit = input.resultDigit !== undefined ? input.resultDigit : existing.resultDigit;
    const updatedDigitTotals = input.digitTotals !== undefined ? input.digitTotals : existing.digitTotals;

    const calc = CalculationService.calculateGameSummary(updatedDigitTotals, updatedResultDigit);

    const updatedRecord: SavedRecord = {
      ...existing,
      title: updatedTitle,
      resultDigit: updatedResultDigit,
      digitTotals: updatedDigitTotals,
      grandTotal: calc.grandTotal,
      profit: calc.profit,
      lose: calc.lose,
      netPnL: calc.profit,
    };

    records[index] = updatedRecord;
    this.saveRecords(records);
    return updatedRecord;
  }

  /**
   * Delete a record by ID
   */
  static deleteRecord(id: string): boolean {
    const records = this.getRecords();
    const filtered = records.filter((r) => r.id !== id);
    if (filtered.length === records.length) {
      return false;
    }
    this.saveRecords(filtered);
    return true;
  }

  /**
   * Clear all records
   */
  static clearAllRecords(): void {
    this.saveRecords([]);
  }

  /**
   * Calculate aggregated statistics across all saved records
   */
  static getStatistics(): {
    totalRecords: number;
    totalTurnover: number;
    totalProfit: number;
    totalLose: number;
    digitFrequency: Record<number, number>;
    averageTurnover: number;
  } {
    const records = this.getRecords();
    const digitFrequency: Record<number, number> = {};
    for (let i = 0; i <= 9; i++) {
      digitFrequency[i] = 0;
    }

    let totalTurnover = 0;
    let totalProfit = 0;
    let totalLose = 0;

    for (const r of records) {
      totalTurnover += r.grandTotal || 0;
      totalProfit += r.profit || 0;
      totalLose += r.lose || 0;
      digitFrequency[r.resultDigit] = (digitFrequency[r.resultDigit] || 0) + 1;
    }

    const totalRecords = records.length;
    const averageTurnover = totalRecords > 0 ? Math.round(totalTurnover / totalRecords) : 0;

    return {
      totalRecords,
      totalTurnover,
      totalProfit,
      totalLose,
      digitFrequency,
      averageTurnover,
    };
  }
}
