/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { DigitData, formatINR } from '../types';
import { X, Save, Calendar, Clock, Award, AlertCircle } from 'lucide-react';

interface SaveRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  digits: DigitData[];
  grandTotal: number;
  autoDateFormatted: string;
  autoTimeFormatted: string;
  onConfirmSave: (resultDigit: number, title: string) => void;
  initialResultDigit?: number | null;
}

export const SaveRecordModal: React.FC<SaveRecordModalProps> = ({
  isOpen,
  onClose,
  digits,
  grandTotal,
  autoDateFormatted,
  autoTimeFormatted,
  onConfirmSave,
  initialResultDigit = null,
}) => {
  // Requirement 1: Keep Title field empty. Do not auto-fill or generate any title.
  const [title, setTitle] = useState('');
  const [selectedResultDigit, setSelectedResultDigit] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(''); // Always starts empty when modal is opened
      setSelectedResultDigit(initialResultDigit ?? null);
      setErrorMessage(null);
    }
  }, [isOpen, initialResultDigit]);

  if (!isOpen) return null;

  // Total amount placed on selected winning result digit
  const resultDigitAmount =
    selectedResultDigit !== null
      ? digits.find((d) => d.digit === selectedResultDigit)?.total || 0
      : 0;

  // Profit: Grand Total − (Winning Digit Total × 10)
  // Step 1: Calculate Grand Total of all amounts across digits 0–9
  // Step 2: Calculate total amount allocated to selected Winning Result Digit (resultDigitAmount)
  // Step 3: Multiply Winning Digit Total by 10 (resultDigitAmount * 10)
  // Step 4: Subtract multiplied Winning Digit Total from Grand Total
  const calculatedProfit =
    selectedResultDigit !== null ? grandTotal - (resultDigitAmount * 10) : null;

  // Lose: Winning Digit Total × 10 (in red)
  const calculatedLose =
    selectedResultDigit !== null ? resultDigitAmount * 10 : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Please enter a record Title.');
      return;
    }
    if (selectedResultDigit === null) {
      setErrorMessage('Please select a Result Digit (0–9) to save this record.');
      return;
    }
    setErrorMessage(null);
    onConfirmSave(selectedResultDigit, title.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-tag-pop">
      <div
        className="w-full max-w-sm sm:max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold">
              <Save className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">Save Record</h3>
              <p className="text-[11px] text-slate-400">Enter title, select result & save</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-3.5 sm:p-4 space-y-3">
          {/* Requirement 1: Manual Title Input (Always starts empty, no auto-fill) */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Enter record title manually..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-2xs"
            />
          </div>

          {/* Date & Time Row */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-0.5">
                <Calendar className="w-3 h-3 text-indigo-600" />
                Date
              </span>
              <span className="font-semibold text-xs text-slate-800 block">
                {autoDateFormatted}
              </span>
            </div>

            <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-0.5">
                <Clock className="w-3 h-3 text-indigo-600" />
                Time
              </span>
              <span className="font-semibold text-xs text-slate-800 block">
                {autoTimeFormatted}
              </span>
            </div>
          </div>

          {/* Result Digit Selection (0–9) */}
          <div className="p-2.5 rounded-xl bg-amber-50/70 border-2 border-amber-300 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-600" />
                Select Result Digit (0–9) <span className="text-rose-500">*</span>
              </span>
              {selectedResultDigit !== null && (
                <span className="text-xs font-mono font-bold text-amber-900">
                  Total on Digit {selectedResultDigit}: {formatINR(resultDigitAmount)}
                </span>
              )}
            </div>

            {/* 0-9 Select Chips */}
            <div className="grid grid-cols-10 gap-1 pt-0.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedResultDigit(d);
                    setErrorMessage(null);
                  }}
                  className={`py-2 rounded-lg font-mono font-bold text-xs transition cursor-pointer flex items-center justify-center ${
                    selectedResultDigit === d
                      ? 'bg-amber-500 text-slate-950 font-black ring-2 ring-amber-300 shadow-2xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Summary Cards: GRAND TOTAL | LOSE | HISAB */}
          <div className="grid grid-cols-3 gap-2 text-center pt-0.5">
            {/* 1. Grand Total */}
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Grand Total
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-slate-900 block mt-0.5">
                {formatINR(grandTotal)}
              </span>
            </div>

            {/* 2. Lose */}
            <div className="p-2 rounded-xl bg-rose-50 border border-rose-300">
              <span className="text-[9px] font-bold uppercase tracking-wider text-rose-800 block">
                Lose
              </span>
              <span className="text-xs sm:text-sm font-black font-mono text-rose-700 block mt-0.5">
                {calculatedLose !== null ? formatINR(calculatedLose) : '—'}
              </span>
            </div>

            {/* 3. Hisab (Neutral card, dynamic blinking value) */}
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Hisab
              </span>
              <span
                className={`text-xs sm:text-sm font-black font-mono block mt-0.5 transition-colors ${
                  calculatedProfit === null
                    ? 'text-slate-400'
                    : calculatedProfit > 0
                    ? 'text-emerald-600 blink-hisab-green motion-reduce:animate-none'
                    : calculatedProfit < 0
                    ? 'text-rose-600 blink-hisab-red motion-reduce:animate-none'
                    : 'text-slate-900'
                }`}
              >
                {calculatedProfit !== null ? formatINR(calculatedProfit) : '—'}
              </span>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Record</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
