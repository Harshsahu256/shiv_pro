/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthUser } from '../types';
import { LogOut, WifiOff } from 'lucide-react';

interface UserBarProps {
  currentUser: AuthUser;
  isOnline: boolean;
  sheetLang: 'en' | 'hi';
  onChangeLang: (lang: 'en' | 'hi') => void;
  onLogout: () => void;
}

export const UserBar: React.FC<UserBarProps> = ({
  currentUser,
  isOnline,
  sheetLang,
  onChangeLang,
  onLogout,
}) => {

  const getUserBadgeClasses = (color: string) => {
    switch (color) {
      case 'emerald':
        return 'bg-emerald-600 text-white ring-2 ring-emerald-500/20';
      case 'amber':
        return 'bg-amber-600 text-white ring-2 ring-amber-500/20';
      case 'indigo':
      default:
        return 'bg-indigo-600 text-white ring-2 ring-indigo-500/20';
    }
  };

  return (
    <div className="bg-white border-b border-slate-200 px-3 py-1.5 shadow-2xs">
      <div className="max-w-md mx-auto flex items-center justify-between gap-2">
        {/* Left: Active User profile info (Non-switchable) */}
        <div className="flex items-center gap-2 p-1 -ml-1">
          <div
            className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-black text-xs shadow-2xs ${getUserBadgeClasses(
              currentUser.color
            )}`}
          >
            {currentUser.avatar || currentUser.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-slate-800 leading-none">
                {currentUser.name}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono leading-none">
              @{currentUser.username}
            </span>
          </div>
        </div>

        {/* Right: Language Switch, Live Sync Status & Logout */}
        <div className="flex items-center gap-1.5">
          {/* Hindi / English Switch */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 gap-0.5"
            role="group"
            aria-label="Language Switch"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-1.5 py-0.5 text-[10px] font-extrabold rounded-md transition cursor-pointer ${
                sheetLang === 'en'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`px-1.5 py-0.5 text-[10px] font-extrabold rounded-md transition cursor-pointer ${
                sheetLang === 'hi'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिं
            </button>
          </div>

          {/* Sync status pill */}
          <div
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
            title={isOnline ? 'Real-time WebSocket/SSE connected' : 'Connecting to real-time sync...'}
          >
            {isOnline ? (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            ) : (
              <WifiOff className="w-2.5 h-2.5 text-slate-400" />
            )}
            <span className="hidden sm:inline">{isOnline ? 'Live Sync' : 'Offline'}</span>
          </div>

          {/* Logout Button */}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200/80 transition cursor-pointer select-none"
            title="Sign out of DigitLedger"
          >
            <LogOut className="w-3 h-3" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
};
