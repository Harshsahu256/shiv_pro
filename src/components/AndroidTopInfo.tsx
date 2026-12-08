/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatINR } from '../types';
import { Flame, Award, TrendingUp, TrendingDown, RotateCcw, Sparkles, CheckCircle2, Lock } from 'lucide-react';

interface AndroidTopInfoProps {
  grandTotal: number;
  highestDigits: number[];
  highestAmount: number;
  isRecordSaved: boolean;
  savedResultDigit: number | null;
  profit: number | null;
  lose: number | null;
  onResetBoard: () => void;
  onLoadExample: () => void;
  savedCount: number;
}

export const AndroidTopInfo: React.FC<AndroidTopInfoProps> = ({
  grandTotal,
  highestDigits,
  highestAmount,
  isRecordSaved,
  savedResultDigit,
  profit,
  lose,
  onResetBoard,
  onLoadExample,
  savedCount,
}) => {
  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs space-y-2">
      {/* App Header & Compact Grand Total Bar */}
      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 rounded-md bg-indigo-600 text-white font-mono font-bold text-xs flex items-center justify-center shadow-xs">
            0-9
          </span>
          <div>
            <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight leading-none">
              DigitLedger
            </h1>
          </div>
        </div>

        {/* Compact Grand Total & Header Actions */}
        <div className="flex items-center gap-1.5">
          <div className="px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-950 font-mono font-bold text-xs flex items-center gap-1">
            <span className="text-[9px] text-indigo-500 uppercase font-semibold">Grand Total:</span>
            <span>{formatINR(grandTotal)}</span>
          </div>

          <button
            type="button"
            onClick={onLoadExample}
            title="Load Example Data"
            className="p-1 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 cursor-pointer transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onResetBoard}
            title="Start New Round / Clear Board"
            className="p-1 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 cursor-pointer transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Requirement 1: Top Information
          - Highest Digit: Displayed in larger size, blinking in red.
          - Result Digit: Shown ONLY AFTER a record has been saved.
            Once saved, displayed at the top, read-only and cannot be changed.
      */}
      <div className={`grid gap-2 ${isRecordSaved && savedResultDigit !== null ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {/* Highest Digit Card (Always at top, larger size, blinking in red) */}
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
            <div className="flex items-baseline gap-1.5 mt-0.5">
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

        {/* Result Digit Card: ONLY SHOWN AFTER RECORD HAS BEEN SAVED. Read-only, cannot be changed. */}
        {isRecordSaved && savedResultDigit !== null && (
          <div className="p-2 rounded-xl bg-amber-50/70 border-2 border-amber-400 flex items-center justify-between animate-tag-pop">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                  <Award className="w-3 h-3 text-amber-600" />
                  Result Digit
                </span>
                <span className="text-[8px] font-bold uppercase px-1 py-0.2 bg-amber-200 text-amber-900 rounded flex items-center gap-0.5">
                  <Lock className="w-2 h-2" /> Saved
                </span>
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-mono font-black text-2xl text-amber-950 leading-none">
                  {savedResultDigit}
                </span>
                <span className="text-[10px] font-semibold text-amber-800">
                  (Read-Only)
                </span>
              </div>
            </div>

            <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-mono font-black text-sm flex items-center justify-center shadow-2xs">
              {savedResultDigit}
            </div>
          </div>
        )}
      </div>

      {/* Total & Lose Strip (Clean & Compact) */}
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        {/* Total (Green) */}
        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Total
            </span>
          </div>
          <span className="text-xs sm:text-sm font-black font-mono text-emerald-700">
            {profit !== null ? formatINR(profit) : '—'}
          </span>
        </div>

        {/* Lose (Red) */}
        <div className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
              Lose
            </span>
          </div>
          <span className="text-xs sm:text-sm font-black font-mono text-rose-700">
            {lose !== null ? formatINR(lose) : '—'}
          </span>
        </div>
      </div>
    </div>
  );
};
