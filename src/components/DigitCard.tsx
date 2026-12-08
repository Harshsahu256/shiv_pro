/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DigitData, formatINR } from '../types';
import { Plus, RotateCcw, Flame, Check, History, X } from 'lucide-react';

interface DigitCardProps {
  digitData: DigitData;
  isHighest: boolean;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
  isResultWinner?: boolean;
}

const PRESET_AMOUNTS = [100, 500, 1000, 2000];

export const DigitCard: React.FC<DigitCardProps> = ({
  digitData,
  isHighest,
  onAddAmount,
  onUndoLast,
  onClearDigit,
  isResultWinner,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseFloat(inputValue.replace(/,/g, '').trim());
    if (isNaN(parsed) || parsed <= 0) {
      setInputError('Enter a valid amount > 0');
      return;
    }
    setInputError(null);
    onAddAmount(digitData.digit, parsed);
    setInputValue('');
  };

  const handleQuickAdd = (amt: number) => {
    setInputError(null);
    onAddAmount(digitData.digit, amt);
  };

  return (
    <div
      className={`relative rounded-2xl bg-white p-4 transition-all duration-300 border shadow-xs ${
        isHighest
          ? 'blink-highest-card z-10'
          : isResultWinner
          ? 'border-amber-400 bg-amber-50/20 ring-2 ring-amber-300/60'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-md'
      }`}
    >
      {/* Top Header: Digit Badge & Status */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {/* Big Digit Pill */}
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono font-black text-2xl shadow-xs transition-colors ${
              isHighest
                ? 'bg-rose-600 text-white shadow-rose-200'
                : isResultWinner
                ? 'bg-amber-500 text-slate-950 shadow-amber-200'
                : 'bg-slate-900 text-white'
            }`}
          >
            {digitData.digit}
          </div>

          <div>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 block">
              Digit {digitData.digit}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              {isHighest && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-rose-600 text-white shadow-xs">
                  <Flame className="w-2.5 h-2.5" /> Highest
                </span>
              )}
              {isResultWinner && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900">
                  <Check className="w-2.5 h-2.5" /> Winning Result
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Individual Digit Actions */}
        {digitData.entries.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onUndoLast(digitData.digit)}
              type="button"
              title="Undo last added amount on this digit"
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onClearDigit(digitData.digit)}
              type="button"
              title="Reset this digit to ₹0"
              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer text-xs"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Cumulative Live Total Display */}
      <div className="mb-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100/90 flex flex-col justify-center">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Cumulative Total
        </span>
        <div
          className={`text-2xl font-extrabold tracking-tight font-mono transition-colors ${
            isHighest
              ? 'text-rose-700'
              : digitData.total > 0
              ? 'text-slate-900'
              : 'text-slate-400'
          }`}
        >
          {formatINR(digitData.total)}
        </div>
      </div>

      {/* Amount Input & Add Form */}
      <form onSubmit={handleSubmit} className="space-y-2 mb-3">
        <div className="flex items-stretch gap-1.5">
          <div className="relative flex-1">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
              ₹
            </span>
            <input
              type="number"
              step="any"
              min="1"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (inputError) setInputError(null);
              }}
              placeholder="Amount"
              className="w-full pl-6 pr-2 py-1.5 text-sm font-semibold rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            />
          </div>

          <button
            type="submit"
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-lg font-medium text-xs flex items-center justify-center gap-1 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {inputError && (
          <p className="text-[11px] text-rose-600 font-medium">{inputError}</p>
        )}

        {/* Quick Amount Chips */}
        <div className="grid grid-cols-4 gap-1">
          {PRESET_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => handleQuickAdd(amt)}
              className="px-1.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-md transition-colors cursor-pointer border border-slate-200/60"
            >
              +{amt >= 1000 ? `${amt / 1000}k` : amt}
            </button>
          ))}
        </div>
      </form>

      {/* Visible History of amounts entered against this digit */}
      <div className="pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between mb-1.5 text-[11px] text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <History className="w-3 h-3 text-slate-400" />
            Added History ({digitData.entries.length})
          </span>
          {digitData.entries.length > 0 && (
            <span className="text-[10px] text-slate-400">
              Latest at right
            </span>
          )}
        </div>

        {digitData.entries.length === 0 ? (
          <div className="py-2 text-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg">
            No entries yet
          </div>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-h-16 scrollbar-thin">
            {digitData.entries.map((entry, idx) => (
              <span
                key={entry.id || idx}
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0 animate-tag-pop"
              >
                +{formatINR(entry.amount)}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
