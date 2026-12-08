/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DigitData, formatINR } from '../types';
import { RotateCcw, X, Plus, Settings2, Check, ArrowRight } from 'lucide-react';

interface OneClickAmountEntryProps {
  selectedDigit: number;
  digitData: DigitData;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
  quickAmounts: number[];
  onUpdateQuickAmounts: (newAmounts: number[]) => void;
}

export const OneClickAmountEntry: React.FC<OneClickAmountEntryProps> = ({
  selectedDigit,
  digitData,
  onAddAmount,
  onUndoLast,
  onClearDigit,
  quickAmounts,
  onUpdateQuickAmounts,
}) => {
  const [manualAmount, setManualAmount] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [configInput, setConfigInput] = useState(quickAmounts.join(', '));

  const handleQuickClick = (amt: number) => {
    onAddAmount(selectedDigit, amt);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(manualAmount.replace(/,/g, '').trim());
    if (isNaN(parsed) || parsed <= 0) {
      setManualError('Enter a valid amount > 0');
      return;
    }
    setManualError(null);
    onAddAmount(selectedDigit, parsed);
    setManualAmount('');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = configInput
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !isNaN(n) && n > 0);
    if (parts.length > 0) {
      onUpdateQuickAmounts(parts);
      setShowConfig(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3.5">
      {/* Active Digit Banner */}
      <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-indigo-600 text-white font-mono font-black text-lg flex items-center justify-center shadow-xs">
            {selectedDigit}
          </span>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Active Selected Digit
            </span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              Total: {formatINR(digitData.total)}
            </span>
          </div>
        </div>

        {/* Action Controls for Selected Digit */}
        <div className="flex items-center gap-1.5">
          {digitData.entries.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onUndoLast(selectedDigit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 shadow-2xs transition cursor-pointer"
                title="Undo last added amount on this digit"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => onClearDigit(selectedDigit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 shadow-2xs transition cursor-pointer"
                title="Reset this digit's total to ₹0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setConfigInput(quickAmounts.join(', '));
              setShowConfig(!showConfig);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
            title="Configure quick amount buttons"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Amount Buttons (Immediate One-Click Addition) */}
      <div>
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            One-Click Amount Entry
          </span>
          <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Tap adds immediately
          </span>
        </div>

        {/* Large Touch-friendly Quick Buttons Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {quickAmounts.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => handleQuickClick(amt)}
              className="py-3 px-2 rounded-xl bg-indigo-50/70 hover:bg-indigo-600 active:scale-95 text-indigo-900 hover:text-white font-mono font-bold text-sm sm:text-base border border-indigo-200 hover:border-indigo-600 shadow-2xs transition-all duration-150 flex flex-col items-center justify-center cursor-pointer"
            >
              <span className="text-xs text-indigo-500 hover:text-indigo-200 font-semibold mb-0.5">
                +Add
              </span>
              <span>{formatINR(amt)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Manual Amount Entry / Configuration Section */}
      <div className="pt-2 border-t border-slate-100">
        {showConfig ? (
          <form onSubmit={handleSaveConfig} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Configure Quick Buttons</span>
              <button
                type="button"
                onClick={() => setShowConfig(false)}
                className="text-xs text-slate-500 hover:text-slate-700 underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Enter comma-separated amounts (e.g. 50, 100, 200, 500, 1000, 2000, 5000):
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={configInput}
                onChange={(e) => setConfigInput(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
                ₹
              </span>
              <input
                type="number"
                step="any"
                min="1"
                value={manualAmount}
                onChange={(e) => {
                  setManualAmount(e.target.value);
                  if (manualError) setManualError(null);
                }}
                placeholder="Or enter any custom manual amount..."
                className="w-full pl-7 pr-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={!manualAmount}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to Digit {selectedDigit}</span>
            </button>
          </form>
        )}

        {manualError && (
          <p className="text-[11px] text-rose-600 font-semibold mt-1">{manualError}</p>
        )}
      </div>

      {/* Recent Entries Strip for active digit */}
      {digitData.entries.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] text-slate-500 scrollbar-none">
          <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
            Digit {selectedDigit} History:
          </span>
          {digitData.entries.slice(-6).map((e) => (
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
