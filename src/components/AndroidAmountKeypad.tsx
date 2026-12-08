/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DigitData, formatINR } from '../types';
import { RotateCcw, X } from 'lucide-react';

interface AndroidAmountKeypadProps {
  selectedDigit: number;
  digitData: DigitData;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
}

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000, 2000, 5000, 10000];

export const AndroidAmountKeypad: React.FC<AndroidAmountKeypadProps> = ({
  selectedDigit,
  digitData,
  onAddAmount,
  onUndoLast,
  onClearDigit,
}) => {
  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs space-y-2">
      {/* Selected Digit Information Strip */}
      <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-mono font-black text-base flex items-center justify-center shadow-xs">
            {selectedDigit}
          </span>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Active Digit
            </span>
            <span className="font-mono font-bold text-slate-900 text-xs">
              Total: {formatINR(digitData.total)}
            </span>
          </div>
        </div>

        {/* Undo & Clear for Selected Digit */}
        <div className="flex items-center gap-1.5">
          {digitData.entries.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onUndoLast(selectedDigit)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 shadow-2xs cursor-pointer transition"
                title="Undo last amount on this digit"
              >
                <RotateCcw className="w-3 h-3 text-slate-500" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => onClearDigit(selectedDigit)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 shadow-2xs cursor-pointer transition"
                title="Clear this digit"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Requirement 2: Quick Amount Buttons (Single Tap Adds Immediately, No Manual Fields) */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5 px-0.5">
          One-Click Quick Amounts
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onAddAmount(selectedDigit, amt)}
              className="py-3 px-1 rounded-xl bg-indigo-50/80 active:bg-indigo-600 active:text-white text-indigo-950 font-mono font-bold text-xs sm:text-sm border border-indigo-200/90 shadow-2xs transition-transform active:scale-95 flex flex-col items-center justify-center cursor-pointer select-none"
            >
              <span className="text-[9px] text-indigo-500 uppercase font-semibold">
                +Add
              </span>
              <span>{formatINR(amt)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
