/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatINR } from '../types';
import { Flame, Award, RotateCcw } from 'lucide-react';

interface TopSummaryCardsProps {
  grandTotal: number;
  highestDigits: number[];
  highestAmount: number;
  savedResultDigit: number | null;
  savedProfit?: number | null;
  savedLose?: number | null;
  onResetBoard: () => void;
  onLoadExample?: () => void;
}

export const TopSummaryCards: React.FC<TopSummaryCardsProps> = ({
  grandTotal,
  highestDigits,
  highestAmount,
  savedResultDigit,
  savedProfit: _savedProfit,
  savedLose: _savedLose,
  onResetBoard,
  onLoadExample: _onLoadExample,
}) => {
  const isResultSaved = savedResultDigit !== null;

  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs space-y-2">
      {/* Header Bar with Grand Total and Actions */}
      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 rounded-md bg-indigo-600 text-white font-mono font-bold text-xs flex items-center justify-center shadow-xs">
            0-9
          </span>
          <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight leading-none">
            DigitLedger
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-950 font-mono font-bold text-xs flex items-center gap-1">
            <span className="text-[9px] text-indigo-500 uppercase font-semibold">Grand Total:</span>
            <span>{formatINR(grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Requirement: Highest Digit and Result Digit cards (Strictly View-Only) */}
      <div className="grid grid-cols-2 gap-2">
        {/* Card 1: Highest Digit */}
        <div
          className={`p-2 rounded-xl border flex items-center justify-between transition ${
            highestAmount > 0
              ? 'blink-highest-card border-rose-400'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1">
              <Flame className="w-3 h-3 text-rose-600" />
              Highest Digit
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              {highestAmount > 0 ? (
                <>
                  <div className="flex items-center gap-1">
                    {highestDigits.map((d) => (
                      <span
                        key={d}
                        className="font-mono font-black text-2xl text-rose-700 leading-none"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-bold font-mono text-rose-900">
                    ({formatINR(highestAmount)})
                  </span>
                </>
              ) : (
                <span className="text-sm font-bold text-slate-400 leading-none">
                  None (₹0)
                </span>
              )}
            </div>
          </div>

          {highestAmount > 0 && (
            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-rose-600 text-white rounded">
              Peak
            </span>
          )}
        </div>

        {/* Card 2: Result Digit (Strictly View-Only on Main Board) */}
        <div
          className={`p-2 rounded-xl border flex items-center justify-between transition select-none ${
            isResultSaved
              ? 'bg-amber-50/80 border-2 border-amber-400 shadow-2xs'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                <Award className="w-3 h-3 text-amber-600" />
                Result Digit
              </span>
              {isResultSaved && (
                <span className="text-[8px] font-bold uppercase px-1 py-0.2 bg-amber-200 text-amber-900 rounded flex items-center gap-0.5">
                  Saved
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-1 mt-0.5">
              {isResultSaved ? (
                <span className="font-mono font-black text-2xl text-amber-950 leading-none">
                  {savedResultDigit}
                </span>
              ) : (
                <span className="text-xs font-semibold text-slate-400 italic">
                  —
                </span>
              )}
            </div>
          </div>

          {isResultSaved ? (
            <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-mono font-black text-sm flex items-center justify-center shadow-2xs">
              {savedResultDigit}
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-500 font-mono font-bold text-xs flex items-center justify-center">
              ?
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
