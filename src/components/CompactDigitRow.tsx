/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DigitData, formatINR } from '../types';
import { Flame } from 'lucide-react';

interface CompactDigitRowProps {
  digits: DigitData[];
  selectedDigit: number;
  onSelectDigit: (digit: number) => void;
  highestDigits: number[];
  highestAmount: number;
  resultDigit: number | null;
}

export const CompactDigitRow: React.FC<CompactDigitRowProps> = ({
  digits,
  selectedDigit,
  onSelectDigit,
  highestDigits,
  highestAmount,
  resultDigit,
}) => {
  return (
    <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <span>Digits Board (0–9)</span>
          <span className="text-[11px] font-normal text-slate-500 lowercase">
            — tap a box to select
          </span>
        </span>
        <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
          Scroll horizontally on small screens
        </span>
      </div>

      {/* Single horizontal row of compact boxes */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-3 px-1 scrollbar-none snap-x">
        {digits.map((item) => {
          const isHighest = highestAmount > 0 && highestDigits.includes(item.digit);
          const isSelected = selectedDigit === item.digit;
          const isWinner = resultDigit === item.digit;

          return (
            <button
              key={item.digit}
              type="button"
              onClick={() => onSelectDigit(item.digit)}
              className={`relative shrink-0 snap-center rounded-xl p-2 sm:p-2.5 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center text-center select-none ${
                /* Requirement: Highest digit is LARGER than other digits and blinks in red */
                isHighest
                  ? 'blink-highest-card transform scale-110 sm:scale-115 min-w-[76px] sm:min-w-[88px] h-20 sm:h-22 z-10 shadow-md ring-2 ring-rose-500'
                  : isSelected
                  ? 'bg-indigo-50/80 border-2 border-indigo-600 shadow-sm min-w-[66px] sm:min-w-[78px] h-18 sm:h-20 ring-2 ring-indigo-200'
                  : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 min-w-[66px] sm:min-w-[78px] h-18 sm:h-20 shadow-2xs'
              }`}
            >
              {/* Top badges: Winner or Highest */}
              {isHighest && (
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase tracking-tighter flex items-center gap-0.5 shadow-xs">
                  <Flame className="w-2.5 h-2.5" /> High
                </span>
              )}
              {isWinner && !isHighest && (
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-tighter shadow-xs">
                  Win
                </span>
              )}

              {/* Digit Number */}
              <div
                className={`font-mono font-black transition-all ${
                  isHighest
                    ? 'text-xl sm:text-2xl text-rose-700'
                    : isSelected
                    ? 'text-lg sm:text-xl text-indigo-700'
                    : 'text-base sm:text-lg text-slate-900'
                }`}
              >
                {item.digit}
              </div>

              {/* Cumulative Total */}
              <div
                className={`font-mono text-xs sm:text-xs font-bold mt-0.5 tracking-tight truncate max-w-[68px] ${
                  isHighest
                    ? 'text-rose-900 font-extrabold'
                    : item.total > 0
                    ? isSelected
                      ? 'text-indigo-900 font-bold'
                      : 'text-slate-800'
                    : 'text-slate-400 font-medium'
                }`}
                title={formatINR(item.total)}
              >
                {formatINR(item.total)}
              </div>

              {/* Selected subtle pill indicator */}
              {isSelected && (
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
