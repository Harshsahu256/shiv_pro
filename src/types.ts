/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserThemeColor = 'indigo' | 'emerald' | 'amber';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  color: UserThemeColor;
  avatar: string;
}

export interface ChatMessageLineDetail {
  digits: number[];
  amount: number;
  total: number;
  raw: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userColor: UserThemeColor;
  userAvatar: string;
  rawText: string;
  type: 'calculation' | 'chat';
  digits: number[];
  amountPerDigit: number;
  totalAmount: number;
  timestamp: number;
  previousTotals?: Record<number, number>;
  lineDetails?: ChatMessageLineDetail[];
}

export interface DigitAmountEntry {
  id: string;
  amount: number;
  addedAt: number;
}

export interface DigitData {
  digit: number; // 0 to 9
  total: number;
  entries: DigitAmountEntry[];
}


export type WeekDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export const WEEK_DAYS_CONFIG: {
  key: WeekDayKey;
  short: string;
  full: string;
  shortHi: string;
  fullHi: string;
}[] = [
  { key: 'mon', short: 'Mon', full: 'Monday', shortHi: 'सोम', fullHi: 'सोमवार' },
  { key: 'tue', short: 'Tue', full: 'Tuesday', shortHi: 'मंगल', fullHi: 'मंगलवार' },
  { key: 'wed', short: 'Wed', full: 'Wednesday', shortHi: 'बुध', fullHi: 'बुधवार' },
  { key: 'thu', short: 'Thu', full: 'Thursday', shortHi: 'गुरु', fullHi: 'गुरुवार' },
  { key: 'fri', short: 'Fri', full: 'Friday', shortHi: 'शुक्र', fullHi: 'शुक्रवार' },
  { key: 'sat', short: 'Sat', full: 'Saturday', shortHi: 'शनि', fullHi: 'शनिवार' },
];

export interface ClientDaysMap {
  mon: number | null;
  tue: number | null;
  wed: number | null;
  thu: number | null;
  fri: number | null;
  sat: number | null;
}

export interface ClientLedgerEntry {
  id: string;
  name: string;
  days: ClientDaysMap;
  createdAt: number;
  updatedAt: number;
}

export interface ClientMetaInfo {
  lockedDays: WeekDayKey[];
  hasEditPassword: boolean;
}

export interface SavedRecord {
  id: string;
  title: string;
  resultDigit: number; // 0 to 9
  grandTotal: number;
  digitTotals: Record<number, number>; // {0: ₹..., 1: ₹..., etc}
  profit: number; // Grand Total - (Winning Digit Total * 10)
  lose: number; // Winning Digit Total * 10
  netPnL: number; // Profit - Lose
  dateFormatted: string;
  timeFormatted?: string;
  dateISO: string; // YYYY-MM-DD for date filtering
  timestamp: number;
}

/**
 * Format a number as Indian Rupee (INR) currency
 */
export function formatINR(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) {
    return '₹0';
  }
  const isNegative = value < 0;
  const absVal = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(absVal);
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

/**
 * Format signed amount with explicit + or - and Indian commas (e.g. +23,499 or -34,888)
 */
export function formatSignedAmount(value: number | undefined | null, withRupee = false): string {
  if (value === undefined || value === null || isNaN(value)) {
    return withRupee ? '₹0' : '0';
  }
  const absVal = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(absVal);
  const prefix = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${prefix}${withRupee ? '₹' : ''}${formatted}`;
}

/**
 * Format timestamp to friendly Indian/Standard date string
 */
export function formatDisplayDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatOnlyDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatOnlyTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getLocalTodayISO(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
