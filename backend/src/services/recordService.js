import Record from '../models/Record.js';
import { calculateRecordPnL } from '../utils/calculations.js';

export const recordService = {
  /**
   * Create and persist a new round record in MongoDB
   */
  async createRecord(payload) {
    const {
      title,
      resultDigit,
      digitTotals,
      dateFormatted,
      timeFormatted,
      dateISO,
      timestamp = Date.now(),
    } = payload;

    if (!title || !title.trim()) {
      const err = new Error('Title is required to save a record');
      err.status = 400;
      throw err;
    }

    if (resultDigit === undefined || resultDigit === null || isNaN(resultDigit) || resultDigit < 0 || resultDigit > 9) {
      const err = new Error('A valid result digit between 0 and 9 is required');
      err.status = 400;
      throw err;
    }

    // Perform authoritative calculation of grandTotal, lose, hisab
    const pnl = calculateRecordPnL(digitTotals || {}, resultDigit);

    // Format fallback dates if missing
    const now = new Date(timestamp);
    const resolvedDateISO = dateISO || now.toISOString().split('T')[0];
    const resolvedDateFormatted =
      dateFormatted ||
      now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    const resolvedTimeFormatted =
      timeFormatted ||
      now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

    const newRecord = new Record({
      title: title.trim(),
      resultDigit: pnl.resultDigit,
      digitTotals: pnl.digitTotals,
      grandTotal: pnl.grandTotal,
      lose: pnl.lose,
      profit: pnl.profit,
      hisab: pnl.hisab,
      netPnL: pnl.netPnL,
      dateFormatted: resolvedDateFormatted,
      timeFormatted: resolvedTimeFormatted,
      dateISO: resolvedDateISO,
      timestamp,
    });

    const saved = await newRecord.save();
    return saved.toJSON();
  },

  /**
   * Retrieve records with optional filtering and search
   */
  async getRecords(filter = {}) {
    const query = {};

    if (filter.search && filter.search.trim()) {
      query.title = { $regex: filter.search.trim(), $options: 'i' };
    }

    if (filter.date && filter.date.trim()) {
      query.dateISO = filter.date.trim();
    }

    if (filter.digit !== undefined && filter.digit !== null && filter.digit !== '') {
      const d = Number(filter.digit);
      if (!isNaN(d) && d >= 0 && d <= 9) {
        query.resultDigit = d;
      }
    }

    const records = await Record.find(query).sort({ timestamp: -1 }).lean();

    return records.map((doc) => {
      const id = doc._id ? doc._id.toString() : doc.id;
      let digitTotals = doc.digitTotals;
      if (digitTotals instanceof Map) {
        digitTotals = Object.fromEntries(digitTotals);
      }
      delete doc._id;
      delete doc.__v;
      return {
        ...doc,
        id,
        digitTotals: digitTotals || {},
      };
    });
  },

  /**
   * Retrieve a single record by ID
   */
  async getRecordById(id) {
    const doc = await Record.findById(id).lean();
    if (!doc) return null;
    const recordId = doc._id ? doc._id.toString() : doc.id;
    let digitTotals = doc.digitTotals;
    if (digitTotals instanceof Map) {
      digitTotals = Object.fromEntries(digitTotals);
    }
    delete doc._id;
    delete doc.__v;
    return {
      ...doc,
      id: recordId,
      digitTotals: digitTotals || {},
    };
  },

  /**
   * Delete a record by ID
   */
  async deleteRecord(id) {
    const result = await Record.findByIdAndDelete(id);
    return !!result;
  },

  /**
   * Clear all records
   */
  async clearAllRecords() {
    const result = await Record.deleteMany({});
    return result.deletedCount;
  },

  /**
   * Aggregate statistics for summary cards: GRAND TOTAL, LOSE, and HISAB
   */
  async getSummary(filter = {}) {
    const match = {};
    if (filter.date) {
      match.dateISO = filter.date;
    }

    const aggregation = await Record.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          grandTotal: { $sum: '$grandTotal' },
          totalLose: { $sum: '$lose' },
          totalHisab: { $sum: '$hisab' },
          totalProfit: { $sum: '$profit' },
        },
      },
    ]);

    // Frequency of winning digits 0-9
    const digitAgg = await Record.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$resultDigit',
          count: { $sum: 1 },
        },
      },
    ]);

    const digitFrequency = {};
    for (let i = 0; i <= 9; i++) {
      digitFrequency[i] = 0;
    }
    digitAgg.forEach((item) => {
      if (item._id !== null && item._id !== undefined) {
        digitFrequency[item._id] = item.count;
      }
    });

    const base = aggregation[0] || {
      totalRecords: 0,
      grandTotal: 0,
      totalLose: 0,
      totalHisab: 0,
      totalProfit: 0,
    };

    return {
      totalRecords: base.totalRecords,
      grandTotal: base.grandTotal,
      totalLose: base.totalLose,
      totalHisab: base.totalHisab,
      totalProfit: base.totalProfit,
      // For backward compatibility with existing stats response
      totalTurnover: base.grandTotal,
      digitFrequency,
      averageTurnover: base.totalRecords > 0 ? Math.round(base.grandTotal / base.totalRecords) : 0,
    };
  },
};
