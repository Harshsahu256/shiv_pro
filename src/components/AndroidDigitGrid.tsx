/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DigitData, formatINR } from '../types';
import { Flame } from 'lucide-react';

interface AndroidDigitGridProps {
  digits: DigitData[];
  highestDigits: number[];
  highestAmount: number;
  resultDigit: number | null;
}

export const AndroidDigitGrid: React.FC<AndroidDigitGridProps> = ({
  digits,
  highestDigits,
  highestAmount,
  resultDigit,
}) => {
  // Visual display order: Row 1: 1 2 3 4 5 | Row 2: 6 7 8 9 0
  const visualOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  const orderedDigits = visualOrder
    .map((num) => digits.find((d) => d.digit === num))
    .filter((item): item is DigitData => item !== undefined);

  return (
    <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs">
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
          Digits 0–9 Board
        </span>
      </div>

      {/* Tight 5x2 grid: Row 1 (1 2 3 4 5), Row 2 (6 7 8 9 0) */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {orderedDigits.map((item) => {
          const isHighest = highestAmount > 0 && highestDigits.includes(item.digit);
          const isWinner = resultDigit === item.digit;

          return (
            <div
              key={item.digit}
              className={`relative rounded-xl p-1.5 sm:p-2 transition-all duration-150 cursor-default flex flex-col items-center justify-center text-center select-none ${
                /* Highest digit is larger than other digits and blinks in red */
                isHighest
                  ? 'blink-highest-card transform scale-105 z-10 h-16 sm:h-18 shadow-md ring-2 ring-rose-500'
                  : isWinner
                  ? 'bg-amber-50 border-2 border-amber-500 shadow-xs h-15 sm:h-17 ring-2 ring-amber-300'
                  : 'bg-slate-50 border border-slate-200 h-15 sm:h-17 shadow-2xs'
              }`}
            >
              {/* Badges for Highest / Winner */}
              {isHighest && (
                <span className="absolute -top-1.5 right-1 bg-rose-600 text-white text-[8px] font-black px-1 rounded-full uppercase flex items-center gap-0.5 shadow-2xs">
                  <Flame className="w-2 h-2" />
                </span>
              )}
              {isWinner && !isHighest && (
                <span className="absolute -top-1.5 right-1 bg-amber-500 text-slate-950 text-[8px] font-extrabold px-1 rounded-full uppercase shadow-2xs">
                  Result
                </span>
              )}

              {/* Digit Number */}
              <div
                className={`font-mono font-black leading-tight ${
                  isHighest
                    ? 'text-xl sm:text-2xl text-rose-700'
                    : 'text-base sm:text-lg text-slate-900'
                }`}
              >
                {item.digit}
              </div>

              {/* Cumulative Total Amount */}
              <div
                className={`font-mono text-[11px] sm:text-xs font-bold leading-tight truncate w-full px-0.5 ${
                  isHighest
                    ? 'text-rose-950 font-black'
                    : item.total > 0
                    ? 'text-slate-900 font-extrabold'
                    : 'text-slate-400 font-medium'
                }`}
              >
                {formatINR(item.total)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
