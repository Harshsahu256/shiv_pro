/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DigitData, formatINR } from '../types';
import { Plus, RotateCcw, X } from 'lucide-react';

interface CompactManualAmountEntryProps {
  selectedDigit: number;
  digitData: DigitData;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
  isLocked?: boolean;
}

export const CompactManualAmountEntry: React.FC<CompactManualAmountEntryProps> = ({
  selectedDigit,
  digitData,
  onAddAmount,
  onUndoLast,
  onClearDigit,
  isLocked = false,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAdd = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLocked) return;
    const cleanStr = amountStr.replace(/,/g, '').trim();
    const parsed = parseFloat(cleanStr);

    if (isNaN(parsed) || parsed <= 0) {
      setErrorMsg('Enter valid amount > 0');
      return;
    }

    setErrorMsg(null);
    onAddAmount(selectedDigit, parsed);
    setAmountStr('');
  };

  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs space-y-2">
      {/* Active Digit Banner */}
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

        {/* Undo and Clear Controls */}
        <div className="flex items-center gap-1.5">
          {digitData.entries.length > 0 && !isLocked && (
            <>
              <button
                type="button"
                onClick={() => onUndoLast(selectedDigit)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 shadow-2xs cursor-pointer transition active:scale-95"
                title="Undo last amount added to this digit"
              >
                <RotateCcw className="w-3 h-3 text-slate-500" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => onClearDigit(selectedDigit)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 shadow-2xs cursor-pointer transition active:scale-95"
                title="Clear this digit"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Compact Manual Amount Input Form */}
      <form onSubmit={handleAdd} className="space-y-1.5">
        <div className="flex items-stretch gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
              ₹
            </span>
            <input
              type="number"
              step="any"
              min="1"
              disabled={isLocked}
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={`Enter amount for Digit ${selectedDigit}...`}
              className="w-full pl-7 pr-3 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white shadow-2xs disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <button
            type="submit"
            disabled={!amountStr || isLocked}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 disabled:scale-100 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add to {selectedDigit}</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-[11px] text-rose-600 font-semibold px-1">{errorMsg}</p>
        )}
      </form>

      {/* Recent Entries History for selected digit */}
      {digitData.entries.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] text-slate-500 scrollbar-none pt-1 border-t border-slate-100">
          <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
            Digit {selectedDigit} History:
          </span>
          {digitData.entries.slice(-5).map((e) => (
            <span
              key={e.id}
              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono font-medium shrink-0 animate-tag-pop"
            >
              +{formatINR(e.amount)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
