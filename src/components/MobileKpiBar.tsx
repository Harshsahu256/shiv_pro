/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatINR } from '../types';
import { TrendingUp, TrendingDown, Flame, Award, Save, RotateCcw, Sparkles } from 'lucide-react';

interface MobileKpiBarProps {
  grandTotal: number;
  highestDigits: number[];
  highestAmount: number;
  resultDigit: number | null;
  setResultDigit: (digit: number) => void;
  profit: number | null;
  lose: number | null;
  onOpenSaveModal: () => void;
  onResetBoard: () => void;
  onLoadExample: () => void;
}

export const MobileKpiBar: React.FC<MobileKpiBarProps> = ({
  grandTotal,
  highestDigits,
  highestAmount,
  resultDigit,
  setResultDigit,
  profit,
  lose,
  onOpenSaveModal,
  onResetBoard,
  onLoadExample,
}) => {
  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3.5">
      {/* Top Row: Grand Total + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Grand Total
          </span>
          <div className="text-3xl sm:text-4xl font-black font-mono text-slate-900 tracking-tight">
            {formatINR(grandTotal)}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onLoadExample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer border border-slate-200"
            title="Load prompt example"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Example</span>
          </button>

          <button
            type="button"
            onClick={onResetBoard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer border border-rose-200"
            title="Reset board to 0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Board</span>
          </button>

          {/* Prominent Save Record Button */}
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Record</span>
          </button>
        </div>
      </div>

      {/* Middle Row: Highest Digit + Profit & Lose Live KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Highest Digit KPI */}
        <div
          className={`p-3 rounded-xl border transition ${
            highestAmount > 0
              ? 'bg-rose-50/70 border-rose-300'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1 mb-1">
            <Flame className="w-3 h-3 text-rose-600" />
            Highest Digit
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {highestAmount > 0 ? (
              <>
                {highestDigits.map((d) => (
                  <span
                    key={d}
                    className="w-6 h-6 rounded bg-rose-600 text-white font-mono font-black text-xs flex items-center justify-center animate-pulse"
                  >
                    {d}
                  </span>
                ))}
                <span className="text-xs font-bold font-mono text-rose-800">
                  ({formatINR(highestAmount)})
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold text-slate-400">None</span>
            )}
          </div>
        </div>

        {/* Selected Result Digit */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
            <Award className="w-3 h-3 text-amber-500" />
            Result Digit
          </span>
          <div className="flex items-center gap-1.5">
            {resultDigit !== null ? (
              <span className="w-6 h-6 rounded bg-amber-500 text-slate-950 font-mono font-black text-xs flex items-center justify-center">
                {resultDigit}
              </span>
            ) : (
              <span className="text-xs text-slate-400 font-medium italic">
                Choose 0–9 below
              </span>
            )}
          </div>
        </div>

        {/* Total (Green) */}
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1 mb-1">
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            Total (Green)
          </span>
          <div className="text-lg font-black font-mono text-emerald-700">
            {profit !== null ? formatINR(profit) : '—'}
          </div>
        </div>

        {/* Lose (Red) */}
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-300">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1 mb-1">
            <TrendingDown className="w-3 h-3 text-rose-600" />
            Lose (Red)
          </span>
          <div className="text-lg font-black font-mono text-rose-700">
            {lose !== null ? formatINR(lose) : '—'}
          </div>
        </div>
      </div>

      {/* Quick Result Selector Strip (0 to 9) */}
      <div className="flex items-center gap-1.5 pt-1 overflow-x-auto scrollbar-none">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
          Pick Result:
        </span>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setResultDigit(d)}
            className={`w-7 h-7 shrink-0 rounded-lg font-mono font-bold text-xs transition cursor-pointer flex items-center justify-center ${
              resultDigit === d
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300 shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
};
