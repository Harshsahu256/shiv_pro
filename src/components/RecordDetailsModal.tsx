/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SavedRecord, formatINR } from '../types';
import { X, Award, TrendingUp, TrendingDown, Calendar, Layers, CheckCircle } from 'lucide-react';

interface RecordDetailsModalProps {
  record: SavedRecord | null;
  onClose: () => void;
}

export const RecordDetailsModal: React.FC<RecordDetailsModalProps> = ({
  record,
  onClose,
}) => {
  if (!record) return null;

  const resultAmt = record.digitTotals[record.resultDigit] || 0;
  const digitsList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-tag-pop"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 uppercase tracking-wider">
                Saved Record Details
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {record.dateFormatted}
              </span>
            </div>
            <h3 className="text-xl font-bold tracking-tight text-white">
              {record.title}
            </h3>
          </div>

          <button
            onClick={onClose}
            type="button"
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Winning Result
              </span>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black font-mono text-base flex items-center justify-center shadow-xs">
                  {record.resultDigit}
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  Digit {record.resultDigit}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Grand Total
              </span>
              <div className="text-lg font-bold font-mono text-slate-900">
                {formatINR(record.grandTotal)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1 mb-1">
                <TrendingUp className="w-3 h-3 text-emerald-600" />
                Total
              </span>
              <div className="text-lg font-black font-mono text-emerald-700">
                {formatINR(record.profit)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1 mb-1">
                <TrendingDown className="w-3 h-3 text-rose-600" />
                Lose
              </span>
              <div className="text-lg font-black font-mono text-rose-700">
                {formatINR(record.lose)}
              </div>
            </div>
          </div>

          {/* Formula Breakdown Verification */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-indigo-600" />
              Calculations Formula Verification
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-white border border-emerald-200">
                <span className="font-semibold text-emerald-800 block mb-1">
                  Total = Grand Total − (Winning Digit Total × 10)
                </span>
                <p className="font-mono text-emerald-950">
                  {formatINR(record.grandTotal)} − ({formatINR(resultAmt)} × 10) ={' '}
                  <span className="font-bold text-emerald-700">{formatINR(record.profit)}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  (Winning Digit Total on Result Digit {record.resultDigit} = {formatINR(resultAmt)})
                </p>
              </div>

              <div className="p-3 rounded-lg bg-white border border-rose-200">
                <span className="font-semibold text-rose-800 block mb-1">
                  Lose = Total on Result Digit × 10
                </span>
                <p className="font-mono text-rose-950">
                  {formatINR(resultAmt)} × 10 ={' '}
                  <span className="font-bold text-rose-700">{formatINR(record.lose)}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  (10x payout liability on winning digit)
                </p>
              </div>
            </div>
          </div>

          {/* Complete Digit-Wise Totals (0-9) Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                Digit-Wise Totals Breakdown (0–9)
              </h4>
              <span className="text-xs text-slate-500">
                Active Result Digit is highlighted
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {digitsList.map((d) => {
                const amt = record.digitTotals[d] || 0;
                const isWinner = record.resultDigit === d;
                const pct = record.grandTotal > 0 ? (amt / record.grandTotal) * 100 : 0;

                return (
                  <div
                    key={d}
                    className={`p-3 rounded-xl border transition ${
                      isWinner
                        ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`w-6 h-6 rounded flex items-center justify-center font-mono font-bold text-xs ${
                          isWinner
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {d}
                      </span>
                      {isWinner && (
                        <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-amber-200 text-amber-900">
                          Winner
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold font-mono text-slate-900 mt-1">
                      {formatINR(amt)}
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isWinner ? 'bg-amber-500' : 'bg-indigo-500'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {pct.toFixed(1)}% of total
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl transition cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
