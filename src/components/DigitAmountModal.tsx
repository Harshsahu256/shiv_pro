/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { DigitData, formatINR } from '../types';
import { Plus, X, RotateCcw, Trash2, Award, Check } from 'lucide-react';

interface DigitAmountModalProps {
  digitData: DigitData | null;
  isOpen: boolean;
  onClose: () => void;
  onAddAmount: (digit: number, amount: number) => void;
  onUndoLast: (digit: number) => void;
  onClearDigit: (digit: number) => void;
  isLocked?: boolean;
  isResultDigit?: boolean;
  onSetResultDigit?: (digit: number) => void;
}

export const DigitAmountModal: React.FC<DigitAmountModalProps> = ({
  digitData,
  isOpen,
  onClose,
  onAddAmount,
  onUndoLast,
  onClearDigit,
  isLocked = false,
  isResultDigit = false,
  onSetResultDigit,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setAmountStr('');
      setErrorMsg(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
    }
  }, [isOpen, digitData?.digit]);

  if (!isOpen || !digitData) return null;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLocked) return;

    const cleanStr = amountStr.replace(/,/g, '').trim();
    const parsed = parseFloat(cleanStr);

    if (isNaN(parsed) || parsed <= 0) {
      setErrorMsg('Please enter a valid amount > 0');
      return;
    }

    onAddAmount(digitData.digit, parsed);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-tag-pop">
      <div
        className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-mono font-black text-lg flex items-center justify-center shadow-xs">
              {digitData.digit}
            </span>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-none">
                Digit {digitData.digit}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Current Total: <strong className="text-white font-mono">{formatINR(digitData.total)}</strong>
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

        {/* Amount Input Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Enter Amount to Add
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-base">
                ₹
              </span>
              <input
                ref={inputRef}
                type="number"
                step="any"
                min="1"
                disabled={isLocked}
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Amount (e.g. 500)"
                className="w-full pl-8 pr-3 py-3 text-base font-bold font-mono rounded-xl border-2 border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
              />
            </div>

            {errorMsg && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 px-1">{errorMsg}</p>
            )}
          </div>

          {/* Touch-Friendly + Add Button */}
          <button
            type="submit"
            disabled={!amountStr || isLocked}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 disabled:opacity-40 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add to Digit {digitData.digit}</span>
          </button>

          {/* Set / Toggle as Result Digit from Digit Board */}
          {onSetResultDigit && (
            <button
              type="button"
              onClick={() => {
                onSetResultDigit(digitData.digit);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                isResultDigit
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs'
                  : 'bg-amber-50 hover:bg-amber-100/70 text-amber-900 border border-amber-200'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {isResultDigit
                  ? `Digit ${digitData.digit} Selected as Result Digit ✓`
                  : `Set Digit ${digitData.digit} as Result Digit`}
              </span>
            </button>
          )}

          {/* Quick Undo & Clear Controls for this digit */}
          {digitData.entries.length > 0 && !isLocked && (
            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => onUndoLast(digitData.digit)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Undo Last (+{formatINR(digitData.entries[digitData.entries.length - 1]?.amount)})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearDigit(digitData.digit);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset Digit</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
