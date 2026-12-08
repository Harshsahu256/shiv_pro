/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { formatINR } from '../types';
import { Save, AlertCircle, CheckCircle2, Calculator, Info } from 'lucide-react';

interface SaveRecordFormProps {
  title: string;
  setTitle: (val: string) => void;
  resultDigit: number | null;
  setResultDigit: (val: number | null) => void;
  grandTotal: number;
  resultDigitAmount: number;
  profit: number | null;
  lose: number | null;
  onSaveRecord: () => void;
  savedSuccessMessage?: string | null;
}

export const SaveRecordForm: React.FC<SaveRecordFormProps> = ({
  title,
  setTitle,
  resultDigit,
  setResultDigit,
  grandTotal,
  resultDigitAmount,
  profit,
  lose,
  onSaveRecord,
  savedSuccessMessage,
}) => {
  const [touched, setTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleResultChange = (val: string) => {
    const trimmed = val.trim();
    if (trimmed === '') {
      setResultDigit(null);
      return;
    }
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && num >= 0 && num <= 9) {
      setResultDigit(num);
      setErrorMessage(null);
    } else {
      // Invalid input
      setErrorMessage('Result must be a single digit between 0 and 9.');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);

    if (!title.trim()) {
      setErrorMessage('Please enter a record Title.');
      return;
    }
    if (resultDigit === null || resultDigit < 0 || resultDigit > 9) {
      setErrorMessage('Please enter or select a valid Result digit (0–9).');
      return;
    }

    setErrorMessage(null);
    onSaveRecord();
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calculator className="w-5 h-5 text-indigo-600" />
            Save Record Form
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter Title and Result digit (0–9). Total and Lose recalculate in real-time.
          </p>
        </div>

        {savedSuccessMessage && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200 animate-tag-pop">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedSuccessMessage}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-5">
        {/* The 4 Required Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Field 1: Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              1. Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="e.g. Round 1 - Morning Draw"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white shadow-2xs"
            />
            <p className="text-[11px] text-slate-400">Name or identifier of this record</p>
          </div>

          {/* Field 2: Result (0–9) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Result (0–9) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="9"
                value={resultDigit !== null ? resultDigit : ''}
                onChange={(e) => handleResultChange(e.target.value)}
                placeholder="0 to 9"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white shadow-2xs"
              />
              {resultDigit !== null && (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                  <span className="w-6 h-6 rounded-md bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">
                    {resultDigit}
                  </span>
                </div>
              )}
            </div>

            {/* Quick 0-9 Select Buttons */}
            <div className="flex items-center gap-1 pt-1 overflow-x-auto scrollbar-none">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setResultDigit(d);
                    setErrorMessage(null);
                  }}
                  className={`w-6 h-6 shrink-0 rounded text-xs font-mono font-bold transition cursor-pointer ${
                    resultDigit === d
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Field 3: Lose (Red) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-rose-800">
                3. Lose (Red)
              </label>
              <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                Auto
              </span>
            </div>
            <div className="w-full px-3.5 py-2.5 rounded-xl border-2 border-rose-300 bg-rose-50 text-rose-700 text-base font-black font-mono flex items-center justify-between shadow-2xs">
              <span>{lose !== null ? formatINR(lose) : '—'}</span>
              <span className="text-[10px] font-bold text-rose-800 bg-rose-200/80 px-2 py-0.5 rounded-full">
                Red
              </span>
            </div>
            <p className="text-[11px] text-rose-700/80">
              Winning Digit Total ({formatINR(resultDigitAmount)}) × 10
            </p>
          </div>

          {/* Field 4: Hisab */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                4. Hisab
              </label>
              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                Auto
              </span>
            </div>
            <div className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-base font-black font-mono flex items-center justify-between shadow-2xs">
              <span
                className={`transition-colors ${
                  profit === null
                    ? 'text-slate-400'
                    : profit > 0
                    ? 'text-emerald-600 blink-hisab-green motion-reduce:animate-none'
                    : profit < 0
                    ? 'text-rose-600 blink-hisab-red motion-reduce:animate-none'
                    : 'text-slate-900'
                }`}
              >
                {profit !== null ? formatINR(profit) : '—'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Grand Total ({formatINR(grandTotal)}) − (Winning Digit Total ({formatINR(resultDigitAmount)}) × 10)
            </p>
          </div>
        </div>

        {/* Live Calculation Formula Explanation Strip */}
        {resultDigit !== null && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 text-xs text-slate-700 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Info className="w-4 h-4 text-indigo-600" />
              <span>Calculation Breakdown for Result Digit {resultDigit}:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <strong>Total Formula:</strong> {formatINR(grandTotal)} − ({formatINR(resultDigitAmount)} × 10) = <span className="font-bold text-emerald-700">{formatINR(profit ?? 0)}</span>
              </div>
              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                <strong>Lose Formula:</strong> {formatINR(resultDigitAmount)} (Digit {resultDigit}) × 10 = <span className="font-bold text-rose-700">{formatINR(lose ?? 0)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Validation Error Message */}
        {errorMessage && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Save Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="text-xs text-slate-500">
            {resultDigit === null ? (
              <span className="text-amber-600 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Please select or enter a winning Result digit (0–9)
              </span>
            ) : !title.trim() ? (
              <span className="text-amber-600 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Please give this record a title
              </span>
            ) : (
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ready to save: Title & Result verified
              </span>
            )}
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl font-bold text-sm shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Record</span>
          </button>
        </div>
      </form>
    </div>
  );
};
