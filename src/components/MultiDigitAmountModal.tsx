/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { formatINR } from '../types';
import { X, Plus, Layers, Check, AlertCircle } from 'lucide-react';

interface MultiDigitAmountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMultiDigitAmount: (selectedDigits: number[], amount: number) => void;
}

export const MultiDigitAmountModal: React.FC<MultiDigitAmountModalProps> = ({
  isOpen,
  onClose,
  onAddMultiDigitAmount,
}) => {
  const [selectedDigits, setSelectedDigits] = useState<number[]>([]);
  const [amountStr, setAmountStr] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedDigits([]);
      setAmountStr('');
      setErrorMsg(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleDigit = (d: number) => {
    setErrorMsg(null);
    setSelectedDigits((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  const handleSelectAll = () => {
    setErrorMsg(null);
    if (selectedDigits.length === 10) {
      setSelectedDigits([]);
    } else {
      setSelectedDigits([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (selectedDigits.length === 0) {
      setErrorMsg('Please select at least one digit (0–9).');
      return;
    }

    const cleanStr = amountStr.replace(/,/g, '').trim();
    const parsed = parseFloat(cleanStr);

    if (isNaN(parsed) || parsed <= 0) {
      setErrorMsg('Please enter a valid amount > 0.');
      return;
    }

    setErrorMsg(null);
    // Add the entered amount separately to each selected digit
    onAddMultiDigitAmount(selectedDigits, parsed);

    // Requirement 8: Clear selection and amount input after successfully adding
    setSelectedDigits([]);
    setAmountStr('');
    onClose();
  };

  const parsedAmount = parseFloat(amountStr.replace(/,/g, '').trim());
  const isValidAmount = !isNaN(parsedAmount) && parsedAmount > 0;
  const totalApplied = isValidAmount ? parsedAmount * selectedDigits.length : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-tag-pop">
      <div
        className="w-full max-w-sm sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-none">
                Multiple Digit Entry
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Apply one amount to multiple digits simultaneously
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-3.5 sm:p-4 space-y-3.5">
          {/* Step 1: Select Digits (0–9) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700">
                1. Select Digits (Tap to toggle) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
              >
                {selectedDigits.length === 10 ? 'Deselect All' : 'Select All 0–9'}
              </button>
            </div>

            {/* Digits 0–9 as small selectable boxes */}
            <div className="grid grid-cols-10 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const isSelected = selectedDigits.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleToggleDigit(d)}
                    className={`py-2 rounded-lg font-mono font-bold text-xs sm:text-sm transition cursor-pointer flex flex-col items-center justify-center select-none ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300 font-black'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <span>{d}</span>
                  </button>
                );
              })}
            </div>

            {/* Selection Status Badge */}
            <div className="text-[11px] text-slate-600 font-medium flex items-center justify-between px-0.5">
              <span>
                Selected:{' '}
                <strong className="text-indigo-700">
                  {selectedDigits.length > 0
                    ? `${selectedDigits.length} digit${selectedDigits.length > 1 ? 's' : ''} (${selectedDigits.join(', ')})`
                    : 'None (tap digits above)'}
                </strong>
              </span>
              {selectedDigits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDigits([])}
                  className="text-slate-400 hover:text-rose-600 text-[10px] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Step 2: Manual Amount Input */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700">
              2. Enter Amount (Applied to each selected digit) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm">
                ₹
              </span>
              <input
                ref={inputRef}
                type="number"
                step="any"
                min="1"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Amount (e.g. 100)"
                className="w-full pl-7 pr-3 py-2.5 text-sm font-bold font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white shadow-2xs"
              />
            </div>
          </div>

          {/* Dynamic Calculation Helper Preview */}
          {selectedDigits.length > 0 && isValidAmount && (
            <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 font-medium space-y-0.5 animate-tag-pop">
              <div className="flex items-center gap-1 font-bold text-indigo-900">
                <Check className="w-3.5 h-3.5 text-indigo-600" />
                <span>Summary Preview:</span>
              </div>
              <p className="font-mono text-[11px] text-indigo-900">
                Adds <strong className="text-indigo-700">{formatINR(parsedAmount)}</strong> to each of the {selectedDigits.length} digits ({selectedDigits.join(', ')})
              </p>
              <p className="text-[10px] text-indigo-600">
                Total added across pool: <strong>+{formatINR(totalApplied)}</strong>
              </p>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedDigits.length === 0 || !amountStr}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {selectedDigits.length > 0 && isValidAmount
                  ? `Add ${formatINR(parsedAmount)} to ${selectedDigits.length} Digits`
                  : 'Add Amount'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
