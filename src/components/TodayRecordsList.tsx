/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { SavedRecord, formatINR, getLocalTodayISO } from '../types';
import { Clock, Eye, Calendar, ArrowRight, CheckCircle2 } from 'lucide-react';

interface TodayRecordsListProps {
  records: SavedRecord[];
  onViewDetails: (record: SavedRecord) => void;
  onNavigateToAllRecords: () => void;
}

export const TodayRecordsList: React.FC<TodayRecordsListProps> = ({
  records,
  onViewDetails,
  onNavigateToAllRecords,
}) => {
  const todayISO = useMemo(() => getLocalTodayISO(), []);

  // Filter ONLY records matching today's local date (Requirement 3)
  const todayRecords = useMemo(() => {
    return records.filter((r) => r.dateISO === todayISO);
  }, [records, todayISO]);

  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <h3 className="font-bold text-xs sm:text-sm text-slate-900 tracking-tight">
            Today's Records
          </h3>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            {todayRecords.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onNavigateToAllRecords}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
        >
          <span>All Records</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Records List for Today */}
      {todayRecords.length === 0 ? (
        <div className="py-4 px-2 text-center text-slate-400 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
          <p className="text-xs font-semibold text-slate-500">
            No records saved today yet
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Add amounts, tap Save Record, and today's completed rounds will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {todayRecords.map((rec) => (
            <div
              key={rec.id}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition space-y-1.5"
            >
              {/* Row 1: Title & Result Digit Badge */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <span className="font-bold text-xs text-slate-900 truncate block">
                    {rec.title}
                  </span>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {rec.timeFormatted || rec.dateFormatted}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[9px] font-bold uppercase text-slate-400">
                    Result:
                  </span>
                  <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 font-black font-mono text-xs flex items-center justify-center shadow-2xs">
                    {rec.resultDigit}
                  </span>
                </div>
              </div>

              {/* Row 2: Totals, Profit (Green) & Lose (Red) */}
              <div className="grid grid-cols-3 gap-1 text-center bg-white p-1.5 rounded-lg border border-slate-100 text-[11px]">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">
                    Grand Total
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatINR(rec.grandTotal)}
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-bold text-emerald-800 uppercase block">
                    Total
                  </span>
                  <span className="font-mono font-black text-emerald-700">
                    {formatINR(rec.profit)}
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-bold text-rose-800 uppercase block">
                    Lose
                  </span>
                  <span className="font-mono font-black text-rose-700">
                    {formatINR(rec.lose)}
                  </span>
                </div>
              </div>

              {/* Row 3: Action */}
              <div className="flex items-center justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => onViewDetails(rec)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>View Details</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
