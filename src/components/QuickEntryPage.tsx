/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { formatINR, AuthUser, ChatMessage } from '../types';
import {
  Flame,
  DollarSign,
  Send,
  AlertCircle,
  RotateCcw,
  Clock,
  CheckCheck,
  ChevronDown,
  Trash2,
} from 'lucide-react';

export interface QuickEntryBatchItem {
  digits: number[];
  amount: number;
  rawLine: string;
}

export type { ChatMessage as QuickEntryMessage };

const isSameDay = (ts1: number, ts2: number) => {
  const d1 = new Date(ts1);
  const d2 = new Date(ts2);
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

const formatChatDateHeader = (timestamp: number) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(timestamp, today.getTime())) {
    return 'Today';
  } else if (isSameDay(timestamp, yesterday.getTime())) {
    return 'Yesterday';
  } else {
    return new Date(timestamp).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
};

interface QuickEntryPageProps {
  currentUser: AuthUser;
  grandTotal: number;
  highestDigits: number[];
  highestAmount: number;
  messages: ChatMessage[];
  onSubmitEntry: (
    entries: QuickEntryBatchItem[],
    rawText: string,
    isCalculation: boolean
  ) => boolean | Promise<boolean>;
  onResetBoard: () => void;
  onDeleteMessage?: (messageId: string) => void;
}

export const QuickEntryPage: React.FC<QuickEntryPageProps> = ({
  currentUser,
  grandTotal,
  highestDigits,
  highestAmount,
  messages,
  onSubmitEntry,
  onResetBoard,
  onDeleteMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);
  const [unreadCountBelow, setUnreadCountBelow] = useState(0);
  const [activeDeleteMenuMsgId, setActiveDeleteMenuMsgId] = useState<string | null>(null);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);
  const longPressTimerRef = useRef<any>(null);

  const startLongPress = (msgId: string, isSelf: boolean) => {
    if (!isSelf) return;
    longPressTimerRef.current = setTimeout(() => {
      setActiveDeleteMenuMsgId(msgId);
    }, 2000); // 2 seconds hold
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };


  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior });
      setShowScrollBottomBtn(false);
      setUnreadCountBelow(0);
    }
  };

  // WhatsApp-style smooth scrolling: auto-scroll to bottom on mount and on message additions
  const prevMessagesCountRef = useRef(messages.length);
  useEffect(() => {
    const isNewMessage = messages.length > prevMessagesCountRef.current;
    prevMessagesCountRef.current = messages.length;

    const container = chatContainerRef.current;
    if (!container) return;

    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 120;

    if (isNearBottom || messages.length <= 1) {
      scrollToBottom('smooth');
    } else if (isNewMessage) {
      setShowScrollBottomBtn(true);
      setUnreadCountBelow((prev) => prev + 1);
    }
  }, [messages.length]);

  const handleChatScroll = () => {
    const container = chatContainerRef.current;
    if (!container) return;
    const distanceToBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    if (distanceToBottom > 120) {
      setShowScrollBottomBtn(true);
    } else {
      setShowScrollBottomBtn(false);
      setUnreadCountBelow(0);
    }
  };

  /**
   * Helper to get user theme classes
   */
  const getUserTheme = (color?: string) => {
    switch (color) {
      case 'emerald':
        return {
          text: 'text-emerald-700',
          badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          avatarBg: 'bg-emerald-600 text-white',
          dot: 'bg-emerald-500',
        };
      case 'amber':
        return {
          text: 'text-amber-700',
          badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
          avatarBg: 'bg-amber-600 text-white',
          dot: 'bg-amber-500',
        };
      case 'indigo':
      default:
        return {
          text: 'text-indigo-700',
          badgeBg: 'bg-indigo-100 text-indigo-800 border-indigo-300',
          avatarBg: 'bg-indigo-600 text-white',
          dot: 'bg-indigo-500',
        };
    }
  };

  /**
   * Strict Validator & Parser supporting:
   * 1. Dot-separated multiple digits: "1.2.3=100", "1.2=100", "1.2.3.4=100", "5.6.7=250"
   * 2. Negative amounts (subtractions): "1.2.3=-100", "1=-100", "5.6.7=-250"
   * 3. Single digits: "1=100", "1=-100", "0=50"
   * 4. Spaced/comma/unspaced: "1 2 3 = 100", "1,2,3=100", "1234=400", "1232=2000", "005=300"
   * 5. Multiline text: each line is parsed as an individual entry; empty/blank lines are skipped.
   * Only valid formats are accepted. Empty, incomplete, or invalid inputs are rejected with clear errors.
   */
  const parseEntry = (
    input: string
  ): { valid: boolean; isCalculation: boolean; entries?: QuickEntryBatchItem[]; error?: string } => {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        valid: false,
        isCalculation: false,
        error: 'Please enter an entry (e.g. 1.2.3=100 or 1.2.3=-100).',
      };
    }

    const rawLines = input.split(/\r?\n/);
    const nonBlankLines = rawLines.map((l) => l.trim()).filter((l) => l.length > 0);

    if (nonBlankLines.length === 0) {
      return {
        valid: false,
        isCalculation: false,
        error: 'Please enter a valid entry (e.g. 1.2.3=100 or 1.2.3=-100).',
      };
    }

    const parsedEntries: QuickEntryBatchItem[] = [];

    for (let idx = 0; idx < nonBlankLines.length; idx++) {
      const line = nonBlankLines[idx];
      const lineLabel = nonBlankLines.length > 1 ? ` (Line ${idx + 1})` : '';

      // Must have '=' sign
      if (!line.includes('=')) {
        return {
          valid: false,
          isCalculation: true,
          error: `Missing "=" in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
        };
      }

      const parts = line.split('=');
      if (parts.length > 2) {
        return {
          valid: false,
          isCalculation: true,
          error: `Only one "=" allowed per entry in "${line}"${lineLabel}.`,
        };
      }
      if (parts.length < 2) {
        return {
          valid: false,
          isCalculation: true,
          error: `Incomplete entry in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
        };
      }

      const leftPart = parts[0].trim();
      const rightPart = parts[1].trim();

      if (!leftPart) {
        return {
          valid: false,
          isCalculation: true,
          error: `Missing digits before "=" in "${line}"${lineLabel} (e.g. 1.2.3=100).`,
        };
      }

      if (!rightPart) {
        return {
          valid: false,
          isCalculation: true,
          error: `Missing amount after "=" in "${line}"${lineLabel} (e.g. 1.2.3=100).`,
        };
      }

      // Check left part for illegal characters (allow 0-9, dot, comma, plus, space)
      if (/[^0-9.,+\s]/.test(leftPart)) {
        return {
          valid: false,
          isCalculation: true,
          error: `Invalid character in digits "${leftPart}"${lineLabel}. Only digits 0-9 are allowed.`,
        };
      }

      // Parse amount (allows negative like -100, commas, currency symbol)
      const cleanAmountStr = rightPart.replace(/[₹,\s]/g, '').trim();
      if (!/^-?\d+(\.\d+)?$/.test(cleanAmountStr)) {
        return {
          valid: false,
          isCalculation: true,
          error: `Invalid amount "${rightPart}" in "${line}"${lineLabel}. Enter a valid number (e.g. 100 or -100).`,
        };
      }

      const amount = parseFloat(cleanAmountStr);
      if (isNaN(amount) || amount === 0) {
        return {
          valid: false,
          isCalculation: true,
          error: `Amount cannot be zero in "${line}"${lineLabel}. Enter a non-zero number.`,
        };
      }

      // Parse digits: support dots (1.2.3), commas (1,2,3), spaces (1 2 3), or unspaced (1234)
      const rawTokens = leftPart.split(/[.,+\s]+/).map((s) => s.trim()).filter(Boolean);

      if (rawTokens.length === 0) {
        return {
          valid: false,
          isCalculation: true,
          error: `No digits specified before "=" in "${line}"${lineLabel} (e.g. 1.2.3=100).`,
        };
      }

      const parsedDigits: number[] = [];
      for (const token of rawTokens) {
        for (let i = 0; i < token.length; i++) {
          const char = token[i];
          const digitNum = parseInt(char, 10);
          if (isNaN(digitNum) || digitNum < 0 || digitNum > 9) {
            return {
              valid: false,
              isCalculation: true,
              error: `Invalid digit "${char}" in "${line}"${lineLabel}. Digits must be from 0 to 9.`,
            };
          }
          parsedDigits.push(digitNum);
        }
      }

      if (parsedDigits.length === 0) {
        return {
          valid: false,
          isCalculation: true,
          error: `Please enter at least one valid digit 0–9 in "${line}"${lineLabel}.`,
        };
      }

      parsedEntries.push({
        digits: parsedDigits,
        amount,
        rawLine: line,
      });
    }

    return { valid: true, isCalculation: true, entries: parsedEntries };
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isSubmitting || isSubmittingRef.current) return;

    // Validate input before submission: if empty, incomplete, or invalid, show simple error and do not submit
    const parseResult = parseEntry(inputText);
    if (!parseResult.valid) {
      setErrorMessage(parseResult.error || 'Invalid entry format. Format: digit=amount (e.g. 1.2.3=100)');
      textareaRef.current?.focus();
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const currentText = inputText;

    try {
      const success = await onSubmitEntry(
        parseResult.entries || [],
        currentText,
        parseResult.isCalculation
      );
      if (success) {
        setInputText('');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send message');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-slate-100/90 rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* 1. TOP SUMMARY: Highest Digit & Grand Total (Compact side-by-side) */}
      <div className="px-2.5 py-1.5 bg-white border-b border-slate-200 shrink-0">
        <div className="grid grid-cols-2 gap-2">
          {/* Card 1: Highest Digit */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between transition ${
              highestAmount > 0
                ? 'blink-highest-card border-rose-400 bg-rose-50/40'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1 leading-none">
                <Flame className="w-3 h-3 text-rose-600" />
                Highest Digit
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                {highestAmount > 0 ? (
                  <>
                    <div className="flex items-center gap-0.5">
                      {highestDigits.map((d) => (
                        <span
                          key={d}
                          className="font-mono font-black text-base sm:text-lg text-rose-700 leading-none"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] font-bold font-mono text-rose-900 leading-none">
                      ({formatINR(highestAmount)})
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-bold text-slate-400 leading-none">None (₹0)</span>
                )}
              </div>
            </div>

            {highestAmount > 0 && (
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-rose-600 text-white rounded">
                Peak
              </span>
            )}
          </div>

          {/* Card 2: Grand Total */}
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 leading-none">
                <DollarSign className="w-3 h-3 text-indigo-600" />
                Grand Total
              </span>
              <div className="text-base sm:text-lg font-black font-mono text-slate-900 mt-0.5 leading-none">
                {formatINR(grandTotal)}
              </div>
            </div>
            <div className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-700 font-mono font-bold text-[10px] flex items-center justify-center">
              ₹
            </div>
          </div>
        </div>
      </div>

      {/* 2. EXPANDED MESSAGES DISPLAY AREA (WhatsApp-style smooth scrolling) */}
      <div className="relative flex-1 min-h-0 flex flex-col bg-[#eae6df]/30 bg-gradient-to-b from-slate-100/70 to-slate-200/50">
        <div
          ref={chatContainerRef}
          onScroll={handleChatScroll}
          className="flex-1 min-h-0 overflow-y-auto whatsapp-chat-scroll p-2.5 sm:p-3 space-y-2"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400 space-y-1 select-none">
              <div className="w-9 h-9 rounded-xl bg-white shadow-2xs border border-slate-200 flex items-center justify-center text-indigo-600 font-bold text-sm">
                💬
              </div>
              <p className="text-xs font-bold text-slate-600">
                No entries yet
              </p>
              <p className="text-[11px] text-slate-400">
                Enter amounts below to calculate and add to the board.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 pb-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Entries ({messages.length})
                </span>
              </div>

              {messages.map((msg, idx) => {
                const isSelf = msg.userId === currentUser.id || msg.userName === currentUser.name;
                const senderTheme = getUserTheme(msg.userColor);

                // Date separator logic like WhatsApp
                const prevMsg = idx > 0 ? messages[idx - 1] : null;
                const showDateHeader =
                  !prevMsg || !isSameDay(prevMsg.timestamp, msg.timestamp);

                return (
                  <React.Fragment key={msg.id || idx}>
                    {showDateHeader && (
                      <div className="flex justify-center my-1 select-none">
                        <span className="bg-white/85 backdrop-blur-xs text-slate-500 text-[9.5px] font-bold px-2.5 py-0.5 rounded-full shadow-2xs border border-slate-200/80 uppercase tracking-wider">
                          {formatChatDateHeader(msg.timestamp)}
                        </span>
                      </div>
                    )}

                    <div
                      className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'} animate-tag-pop relative`}
                      onMouseDown={() => startLongPress(msg.id, isSelf)}
                      onMouseUp={cancelLongPress}
                      onMouseLeave={cancelLongPress}
                      onTouchStart={() => startLongPress(msg.id, isSelf)}
                      onTouchEnd={cancelLongPress}
                      onTouchCancel={cancelLongPress}
                    >
                      {/* Sender Header (Username) */}
                      <div className={`flex items-center gap-1 mb-0.5 ${isSelf ? 'mr-1' : 'ml-1'}`}>
                        <span
                          className={`w-3.5 h-3.5 rounded-full flex items-center justify-center font-mono font-bold text-[8px] ${senderTheme.avatarBg}`}
                        >
                          {msg.userAvatar || msg.userName.substring(0, 2).toUpperCase()}
                        </span>
                        <span className={`text-[10px] font-bold ${senderTheme.text}`}>
                          {msg.userName}
                        </span>
                      </div>

                      {/* WhatsApp-Style Delete Popover Menu on Long Press (2s) */}
                      {activeDeleteMenuMsgId === msg.id && isSelf && (
                        <div className="absolute -top-7 right-0 z-20 bg-slate-900 text-white px-2.5 py-1 rounded-lg shadow-xl flex items-center gap-2 animate-tag-pop text-xs">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveDeleteMenuMsgId(null);
                              setConfirmDeleteMsgId(msg.id);
                            }}
                            className="flex items-center gap-1 text-rose-400 hover:text-white font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveDeleteMenuMsgId(null);
                            }}
                            className="text-slate-400 hover:text-white ml-1 text-xs cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      )}

                      {/* Chat Message Bubble (Only text and time) */}
                      <div
                        className={`px-3 py-1.5 shadow-2xs max-w-[88%] text-left transition ${
                          isSelf
                            ? 'bg-[#d9fdd3] text-slate-900 rounded-2xl rounded-tr-xs border border-[#c1f5b8]'
                            : 'bg-white text-slate-900 rounded-2xl rounded-tl-xs border border-slate-200/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <span className="font-mono font-bold text-xs sm:text-sm text-slate-900 whitespace-pre-wrap break-words leading-snug">
                            {msg.rawText}
                          </span>
                          <div className="text-[9px] text-slate-500 flex items-center gap-1 shrink-0 pt-0.5 select-none">
                            <div className="flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5 opacity-60" />
                              <span>
                                {new Date(msg.timestamp).toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true,
                                })}
                              </span>
                              {isSelf && <CheckCheck className="w-3 h-3 text-emerald-600" />}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Confirmation Dialog before Deletion */}
                    {confirmDeleteMsgId && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs">
                        <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl border border-slate-200 space-y-4 animate-tag-pop">
                          <h3 className="text-base font-bold text-slate-900">Confirm Delete</h3>
                          <p className="text-xs text-slate-600">
                            Are you sure you want to delete this message? Its calculation will be reversed from the board and saved records.
                          </p>
                          <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMsgId(null)}
                              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const idToDel = confirmDeleteMsgId;
                                setConfirmDeleteMsgId(null);
                                if (onDeleteMessage && idToDel) {
                                  onDeleteMessage(idToDel);
                                }
                              }}
                              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              <div ref={chatBottomRef} />
            </div>
          )}
        </div>

        {/* WhatsApp-Style Floating Scroll-to-Bottom Button */}
        {showScrollBottomBtn && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow-md border border-slate-200/90 flex items-center justify-center hover:bg-slate-50 active:scale-95 transition cursor-pointer z-10 select-none animate-tag-pop"
            title="Scroll to latest messages"
          >
            <ChevronDown className="w-4 h-4 text-slate-600" />
            {unreadCountBelow > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white font-mono font-bold text-[9px] flex items-center justify-center shadow-xs">
                {unreadCountBelow}
              </span>
            )}
          </button>
        )}
      </div>

      {/* 3. SIMPLIFIED FIXED BOTTOM INPUT AREA (ONLY TWO ELEMENTS: Text Input & OK Button) */}
      <div className="p-2 sm:p-2.5 bg-white border-t border-slate-200 shrink-0">
        {/* Error Notification if any */}
        {errorMessage && (
          <div className="mb-1.5 flex items-center gap-1.5 p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold animate-tag-pop">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="flex-1">{errorMessage}</span>
          </div>
        )}

        {/* Side-by-side: Message Text Field + OK Button */}
        <form onSubmit={handleSend} className="flex items-end gap-2">
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              rows={2}
              enterKeyHint="enter"
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              onKeyDown={(e) => {
                // Pressing Enter creates a new line in textarea instead of submitting
                if (e.key === 'Enter') {
                  return;
                }

                // Allow standard navigation keys
                if (
                  e.key === 'Backspace' ||
                  e.key === 'Delete' ||
                  e.key === 'ArrowLeft' ||
                  e.key === 'ArrowRight' ||
                  e.key === 'ArrowUp' ||
                  e.key === 'ArrowDown' ||
                  e.key === 'Tab' ||
                  e.key === 'Escape' ||
                  e.ctrlKey ||
                  e.metaKey
                ) {
                  return;
                }
              }}
              placeholder="e.g. 1.2.3=100 or 1.2.3=-100&#10;Press Enter for next line"
              className="w-full px-3 py-2 text-xs sm:text-sm font-semibold font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50 focus:bg-white shadow-2xs resize-none min-h-[46px] max-h-[90px] leading-snug"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-[46px] px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0 select-none"
          >
            <span>{isSubmitting ? '...' : 'OK'}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
