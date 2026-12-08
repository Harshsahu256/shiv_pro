/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DigitData, formatINR } from '../types';
import { DigitCard } from './DigitCard';
import { Zap, Plus, Layers } from 'lucide-react';

interface DigitBoardProps {
  digits: DigitData[];
  highestDigits: number[];
  highestAmount: number;
  resultDigit: number | null;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
  onBatchAdd?: (selectedDigits: number[], amount: number) => void;
}

export const DigitBoard: React.FC<DigitBoardProps> = ({
  digits,
  highestDigits,
  highestAmount,
  resultDigit,
  onAddAmount,
  onUndoLast,
  onClearDigit,
  onBatchAdd,
}) => {
  const [showBatchBar, setShowBatchBar] = useState(false);
  const [batchAmount, setBatchAmount] = useState('');
  const [selectedBatchDigits, setSelectedBatchDigits] = useState<number[]>([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  ]);

  const handleToggleDigit = (d: number) => {
    setSelectedBatchDigits((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  const handleSelectAll = () => {
    if (selectedBatchDigits.length === 10) {
      setSelectedBatchDigits([]);
    } else {
      setSelectedBatchDigits([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  };

  const handleApplyBatch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseFloat(batchAmount.replace(/,/g, '').trim());
    if (isNaN(parsed) || parsed <= 0 || selectedBatchDigits.length === 0) return;

    if (onBatchAdd) {
      onBatchAdd(selectedBatchDigits, parsed);
    } else {
      selectedBatchDigits.forEach((d) => onAddAmount(d, parsed));
    }
    setBatchAmount('');
  };

  return (
    <div className="space-y-4">
      {/* Board Title & Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Main Digit Board (0–9)
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
              10 Digits
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Amounts add cumulatively to each digit's total. Highest total digit blinks with red alert.
          </p>
        </div>

        {/* Quick Batch Entry Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBatchBar(!showBatchBar)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${
              showBatchBar
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{showBatchBar ? 'Hide Multi-Digit Entry' : 'Quick Multi-Digit Entry'}</span>
          </button>
        </div>
      </div>

      {/* Multi-Digit Batch Entry Bar (Collapsible) */}
      {showBatchBar && (
        <div className="bg-gradient-to-r from-indigo-50 via-white to-indigo-50/50 p-4 rounded-2xl border border-indigo-200/80 shadow-xs animate-tag-pop">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider block">
                Multi-Digit Quick Entry
              </span>
              <p className="text-xs text-slate-600">
                Add an amount to multiple digits simultaneously
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-slate-500">Target digits:</span>
              <div className="flex items-center gap-1 flex-wrap">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                  const isSel = selectedBatchDigits.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleToggleDigit(d)}
                      className={`w-7 h-7 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                        isSel
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 underline ml-1 cursor-pointer"
              >
                {selectedBatchDigits.length === 10 ? 'Clear all' : 'Select all 0-9'}
              </button>
            </div>

            <form onSubmit={handleApplyBatch} className="flex items-center gap-2">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={batchAmount}
                  onChange={(e) => setBatchAmount(e.target.value)}
                  placeholder="Amount"
                  className="w-28 pl-6 pr-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={!batchAmount || selectedBatchDigits.length === 0}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Apply to {selectedBatchDigits.length} Digits</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Grid of 10 digits (Row 1: 1 2 3 4 5, Row 2: 6 7 8 9 0) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
          .map((num) => digits.find((d) => d.digit === num))
          .filter((item): item is DigitData => item !== undefined)
          .map((item) => {
          const isHighest = highestAmount > 0 && highestDigits.includes(item.digit);
          const isWinner = resultDigit !== null && resultDigit === item.digit;

          return (
            <DigitCard
              key={item.digit}
              digitData={item}
              isHighest={isHighest}
              isResultWinner={isWinner}
              onAddAmount={onAddAmount}
              onUndoLast={onUndoLast}
              onClearDigit={onClearDigit}
            />
          );
        })}
      </div>
    </div>
  );
};
