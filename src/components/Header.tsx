/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RotateCcw, Sparkles, Layers, History, ShieldAlert } from 'lucide-react';

interface HeaderProps {
  onResetBoard: () => void;
  onLoadExample: () => void;
  savedCount: number;
  totalPool: number;
}

export const Header: React.FC<HeaderProps> = ({
  onResetBoard,
  onLoadExample,
  savedCount,
  totalPool,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 sm:py-4 gap-3">
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm ring-1 ring-indigo-500/20 font-mono font-bold text-lg">
              0-9
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  DigitLedger
                </h1>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Live Engine
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Digit-wise Amount Board • Live Cumulative Totals • Instant Profit & Loss Calculation
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={onLoadExample}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer border border-slate-200"
              title="Load prompt example: Digit 1=₹2600, Digit 2=₹400, Digit 5=₹500"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Load Prompt Example</span>
            </button>

            <button
              onClick={onResetBoard}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer border border-rose-200"
              title="Reset all current board entries to ₹0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Board</span>
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block mx-1" />

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-50 rounded-lg border border-slate-200">
              <History className="w-3.5 h-3.5 text-slate-400" />
              <span>Saved Records: <strong>{savedCount}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
