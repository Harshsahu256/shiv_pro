/**
 * Chat Message Model for Shared WhatsApp Group-Style Quick Entry
 */
import { UserThemeColor } from './user.model.js';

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

export interface SendMessagePayload {
  id?: string;
  rawText: string;
  type?: 'calculation' | 'chat';
  digits?: number[];
  amountPerDigit?: number;
  totalAmount?: number;
  lineDetails?: ChatMessageLineDetail[];
  previousTotals?: Record<number, number>;
}

