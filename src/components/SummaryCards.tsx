/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatINR } from '../types';
import { TrendingUp, TrendingDown, Flame, DollarSign, Award, Info } from 'lucide-react';

interface SummaryCardsProps {
  grandTotal: number;
  highestDigits: number[];
  highestAmount: number;
  resultDigit: number | null;
  profit: number | null;
  lose: number | null;
  onSelectResultDigit?: (digit: number) => void;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  grandTotal,
  highestDigits,
  highestAmount,
  resultDigit,
  profit,
  lose,
}) => {
  const hasResult = resultDigit !== null;
  const netPnL = hasResult && profit !== null && lose !== null ? profit - lose : null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
      {/* 1. Grand Total Card */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow">
        <div className="flex items-center justify-between text-slate-500 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider">Grand Total</span>
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-slate-900 tracking-tight">
          {formatINR(grandTotal)}
        </div>
        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
          Sum of all 10 digits (0–9)
        </p>
      </div>

      {/* 2. Highest Amount Digit Card */}
      <div className={`rounded-xl p-4 border transition-all ${
        highestAmount > 0
          ? 'bg-rose-50/50 border-rose-300 shadow-xs'
          : 'bg-white border-slate-200/80 shadow-xs'
      }`}>
        <div className="flex items-center justify-between text-slate-500 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-700 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-rose-600" />
            Highest Digit
          </span>
          {highestAmount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-rose-100 text-rose-700 animate-pulse">
              Peak
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          {highestAmount > 0 ? (
            <>
              <div className="flex items-center gap-1 flex-wrap">
                {highestDigits.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-rose-600 text-white font-mono font-bold text-sm shadow-xs"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <span className="text-sm font-semibold text-rose-600 font-mono">
                ({formatINR(highestAmount)})
              </span>
            </>
          ) : (
            <span className="text-xl font-bold text-slate-400">None</span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1 truncate">
          {highestAmount > 0
            ? highestDigits.length > 1
              ? `Tied between ${highestDigits.length} digits`
              : `Blinking red on digit board`
            : 'No amounts placed yet'}
        </p>
      </div>

      {/* 3. Result Digit Card */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow">
        <div className="flex items-center justify-between text-slate-500 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider">Result Digit</span>
          <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasResult ? (
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-mono font-extrabold text-base shadow-xs">
              {resultDigit}
            </span>
          ) : (
            <span className="text-sm font-medium text-slate-400 italic">
              Set in form below
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {hasResult ? 'Selected winning digit' : 'Waiting for draw result'}
        </p>
      </div>

      {/* 4. Total Card (Green) */}
      <div className="bg-emerald-50/70 rounded-xl p-4 border border-emerald-300 shadow-xs">
        <div className="flex items-center justify-between text-emerald-800 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            Total
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-200/70 text-emerald-800">
            Green
          </span>
        </div>
        <div className="text-2xl font-bold text-emerald-700 tracking-tight">
          {hasResult && profit !== null ? formatINR(profit) : '—'}
        </div>
        <p className="text-[11px] text-emerald-800/80 mt-1 truncate" title="Grand Total − (Result Digit Total × 10)">
          {hasResult ? 'Grand Total − (Winning Digit × 10)' : 'Grand Total − (Result × 10)'}
        </p>
      </div>

      {/* 5. Lose Card (Red) */}
      <div className="col-span-2 sm:col-span-1 bg-rose-50/70 rounded-xl p-4 border border-rose-300 shadow-xs">
        <div className="flex items-center justify-between text-rose-800 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
            Lose
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-200/70 text-rose-800">
            Red
          </span>
        </div>
        <div className="text-2xl font-bold text-rose-700 tracking-tight">
          {hasResult && lose !== null ? formatINR(lose) : '—'}
        </div>
        <p className="text-[11px] text-rose-800/80 mt-1 truncate" title="Result Digit Total × 10">
          {hasResult ? 'Result Digit Total × 10' : 'Result Digit × 10 payout'}
        </p>
      </div>
    </div>
  );
};
