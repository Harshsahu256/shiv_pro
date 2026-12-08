/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  DigitData,
  SavedRecord,
  AuthUser,
  ChatMessage,
  ClientLedgerEntry,
  ClientMetaInfo,
  WeekDayKey,
  formatDisplayDate,
  formatOnlyDate,
  formatOnlyTime,
  getLocalTodayISO,
} from './types';
import {
  getSavedRecords,
  saveRecordsToStorage,
  clearAllSavedRecordsFromStorage,
  getDraftState,
  saveDraftState,
  clearDraftState,
} from './utils/storage';
import { api } from './services/api';
import { LoginScreen } from './components/LoginScreen';
import { UserBar } from './components/UserBar';
import { TopSummaryCards } from './components/TopSummaryCards';
import { AndroidDigitGrid } from './components/AndroidDigitGrid';
import { SaveRecordModal } from './components/SaveRecordModal';
import { TodayRecordsList } from './components/TodayRecordsList';
import { SavedRecordsList } from './components/SavedRecordsList';
import { QuickEntryPage, QuickEntryBatchItem } from './components/QuickEntryPage';
import { ClientSheetPage } from './components/ClientSheetPage';
import { RecordDetailsModal } from './components/RecordDetailsModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Save, CheckCircle2, LayoutGrid, History, Zap, Users } from 'lucide-react';

const createEmptyDigits = (): DigitData[] => {
  return Array.from({ length: 10 }, (_, i) => ({
    digit: i,
    total: 0,
    entries: [],
  }));
};

export default function App() {
  // Authentication State: 3 Authorized Users (User 1, User 2, User 3)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => api.getStoredUser());
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Navigation State: 4 Pages / Tabs
  // 'quick' (Quick Entry) | 'board' (Digit Board) | 'records' (Saved Records) | 'clients' (Client Sheet Mon-Sat)
  const [activeTab, setActiveTab] = useState<'quick' | 'board' | 'records' | 'clients'>('quick');

  // Hindi / English sheet UI language switch (controlled from top header)
  const [sheetLang, setSheetLang] = useState<'en' | 'hi'>('en');

  // Client Weekly Sheet (Mon-Sat)
  const [clients, setClients] = useState<ClientLedgerEntry[]>([]);
  const [clientMeta, setClientMeta] = useState<ClientMetaInfo>({
    lockedDays: [],
    hasEditPassword: false,
  });

  // Quick Entry WhatsApp Group Chat Messages
  const [quickMessages, setQuickMessages] = useState<ChatMessage[]>([]);

  // 1. Current Digits State on Homepage (Clean initial state, no pre-filled amounts)
  const [digits, setDigits] = useState<DigitData[]>(() => {
    const draft = getDraftState<{ digits: DigitData[] }>();
    if (draft && Array.isArray(draft.digits) && draft.digits.length === 10) {
      return draft.digits;
    }
    return createEmptyDigits();
  });

  // 2. Saved Records State
  const [records, setRecords] = useState<SavedRecord[]>(() => getSavedRecords());

  // Grand Total of current unsaved board
  const grandTotal = useMemo(() => {
    return digits.reduce((sum, item) => sum + item.total, 0);
  }, [digits]);

  // Highest Amount Digit(s) on current unsaved board
  const { highestDigits, highestAmount } = useMemo(() => {
    let max = 0;
    digits.forEach((d) => {
      if (d.total > max) {
        max = d.total;
      }
    });

    if (max === 0) {
      return { highestDigits: [], highestAmount: 0 };
    }

    const tiedDigits = digits.filter((d) => d.total === max).map((d) => d.digit);
    return { highestDigits: tiedDigits, highestAmount: max };
  }, [digits]);

  // 4. Result Digit State & Real-Time Profit / Lose
  const [selectedResultDigit, setSelectedResultDigit] = useState<number | null>(null);

  // Total amount placed on the selected winning result digit
  const winningDigitTotal = useMemo(() => {
    if (selectedResultDigit === null) return 0;
    const digitObj = digits.find((d) => d.digit === selectedResultDigit);
    return digitObj ? digitObj.total : 0;
  }, [digits, selectedResultDigit]);

  // Exact Formula: Profit = Grand Total − (Winning Digit Total × 10)
  const liveProfit = useMemo(() => {
    if (selectedResultDigit === null) return null;
    return grandTotal - (winningDigitTotal * 10);
  }, [selectedResultDigit, grandTotal, winningDigitTotal]);

  // Exact Formula: Lose = Winning Digit Total × 10
  const liveLose = useMemo(() => {
    if (selectedResultDigit === null) return null;
    return winningDigitTotal * 10;
  }, [selectedResultDigit, winningDigitTotal]);

  // 5. Save Record Modal & Notification
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // 6. View Details & Delete Modals
  const [selectedRecordForView, setSelectedRecordForView] = useState<SavedRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<SavedRecord | null>(null);
  const [showClearBoardConfirm, setShowClearBoardConfirm] = useState(false);
  const [showClearAllRecordsConfirm, setShowClearAllRecordsConfirm] = useState(false);

  // Check auth session on startup
  useEffect(() => {
    api.getMe().then((user) => {
      if (user) {
        setCurrentUser(user);
      }
    });
  }, []);

  // Fetch initial data and subscribe to real-time events via Server-Sent Events (SSE)
  useEffect(() => {
    if (!currentUser) return;

    // Fetch initial saved records
    api.getRecords().then((backendRecords) => {
      if (backendRecords && backendRecords.length > 0) {
        setRecords(backendRecords);
      }
    });

    // Fetch initial draft board
    api.getDraft().then((draft) => {
      if (draft && Array.isArray(draft.digits) && draft.digits.length === 10) {
        setDigits(draft.digits);
        if (draft.selectedResultDigit !== undefined) {
          setSelectedResultDigit(draft.selectedResultDigit);
        }
      }
    });

    // Fetch shared group chat messages
    api.getChatMessages().then((msgs) => {
      if (msgs && msgs.length > 0) {
        setQuickMessages(msgs);
      }
    });

    // Fetch client weekly ledger entries & locked-day metadata
    api.getClients().then(({ clients: loadedClients, meta }) => {
      setClients(loadedClients);
      setClientMeta(meta);
    });

    // Subscribe to instant Server-Sent Events (SSE) from other users
    const unsubscribe = api.subscribeToEvents({
      onChatMessage: (message, draft) => {
        setQuickMessages((prev) => {
          // If already in list with exact ID, update with authoritative server data
          if (prev.some((m) => m.id === message.id)) {
            return prev.map((m) => (m.id === message.id ? message : m));
          }
          // Idempotency check: if already in list from same user with identical text within 3s, replace optimistic copy
          const dupIdx = prev.findIndex(
            (m) =>
              m.userId === message.userId &&
              m.rawText === message.rawText &&
              Math.abs(m.timestamp - message.timestamp) < 3000
          );
          if (dupIdx !== -1) {
            const copy = [...prev];
            copy[dupIdx] = message;
            return copy;
          }
          return [...prev, message];
        });
        if (draft && Array.isArray(draft.digits) && draft.digits.length === 10) {
          setDigits(draft.digits);
        }
      },

      onChatUndo: (data) => {
        if (data.removedMessageId) {
          setQuickMessages((prev) => prev.filter((m) => m.id !== data.removedMessageId));
        } else {
          setQuickMessages((prev) => prev.slice(0, -1));
        }
        if (data.draft && Array.isArray(data.draft.digits) && data.draft.digits.length === 10) {
          setDigits(data.draft.digits);
        }
      },
      onChatDelete: (data) => {
        if (data.removedMessageId) {
          setQuickMessages((prev) => prev.filter((m) => m.id !== data.removedMessageId));
        }
        if (data.draft && Array.isArray(data.draft.digits) && data.draft.digits.length === 10) {
          setDigits(data.draft.digits);
        }
      },
      onChatClear: () => {
        setQuickMessages([]);
      },
      onBoardUpdate: (draft) => {
        if (draft && Array.isArray(draft.digits) && draft.digits.length === 10) {
          setDigits(draft.digits);
        }
        if (draft?.selectedResultDigit !== undefined) {
          setSelectedResultDigit(draft.selectedResultDigit);
        }
      },
      onBoardReset: (draft) => {
        if (draft && Array.isArray(draft.digits)) {
          setDigits(draft.digits);
        } else {
          setDigits(createEmptyDigits());
        }
        setSelectedResultDigit(null);
        // Chat messages are permanent like WhatsApp, do not clear
      },
      onRecordCreated: (rec) => {
        setRecords((prev) => {
          if (prev.some((r) => r.id === rec.id)) return prev;
          return [rec, ...prev];
        });
      },
      onRecordDeleted: ({ id }) => {
        setRecords((prev) => prev.filter((r) => r.id !== id));
      },
      onRecordCleared: () => {
        setRecords([]);
      },
      onClientsUpdate: (updatedClients, meta) => {
        setClients(updatedClients);
        if (meta) {
          setClientMeta(meta);
        }
      },
      onStatusChange: (online) => {
        setIsOnline(online);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser]);

  // Auto-persist draft board to local storage
  useEffect(() => {
    saveDraftState({ digits });
  }, [digits]);

  // Auto-persist records to local cache
  useEffect(() => {
    saveRecordsToStorage(records);
  }, [records]);

  // Handle Logout
  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
  };


  // Quick Entry Handler: adds or subtracts amount separately to each selected digit occurrence, supports multiline batches, negative amounts, and general notes
  const handleQuickSubmit = async (
    entries: QuickEntryBatchItem[],
    rawText: string,
    isCalculation: boolean
  ): Promise<boolean> => {
    if (!currentUser) return false;
    if (!rawText || !rawText.trim() || !entries || entries.length === 0) {
      return false;
    }
    const now = Date.now();
    const msgId = `msg-${now}-${Math.random().toString(36).substring(2, 7)}`;

    // 1. Snapshot previous totals before applying changes
    const previousTotals: Record<number, number> = {};
    digits.forEach((d) => {
      previousTotals[d.digit] = d.total;
    });

    let allDigitsInMsg: number[] = [];
    let netTotalApplied = 0;

    if (isCalculation && entries.length > 0) {
      const digitDeltas: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
      const newEntriesMap: Record<number, { id: string; amount: number; addedAt: number }[]> = {
        0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [],
      };

      entries.forEach((item, lineIdx) => {
        const lineAmount = item.amount;
        const countMap: Record<number, number> = {};
        for (const d of item.digits) {
          countMap[d] = (countMap[d] || 0) + 1;
          allDigitsInMsg.push(d);
        }

        for (let d = 0; d <= 9; d++) {
          const count = countMap[d] || 0;
          if (count > 0) {
            const appliedForDigit = lineAmount * count;
            digitDeltas[d] += appliedForDigit;
            netTotalApplied += appliedForDigit;

            for (let i = 0; i < count; i++) {
              newEntriesMap[d].push({
                id: `entry-${msgId}-${d}-${lineIdx}-${i}`,
                amount: lineAmount,
                addedAt: now,
              });
            }
          }
        }
      });

      // Update local state optimistically
      setDigits((prev) =>
        prev.map((item) => {
          const delta = digitDeltas[item.digit] || 0;
          const entriesToAdd = newEntriesMap[item.digit] || [];
          const updatedTotal = Math.max(0, item.total + delta);
          return {
            ...item,
            total: updatedTotal,
            entries: [...item.entries, ...entriesToAdd],
          };
        })
      );
    }

    // 2. Add message to local chat optimistically
    const newMsg: ChatMessage = {
      id: msgId,
      userId: currentUser.id,
      userName: currentUser.name,
      userColor: currentUser.color,
      userAvatar: currentUser.avatar,
      rawText,
      type: isCalculation ? 'calculation' : 'chat',
      digits: allDigitsInMsg,
      amountPerDigit: entries.length === 1 ? entries[0].amount : 0,
      totalAmount: netTotalApplied,
      timestamp: now,
      previousTotals: isCalculation ? previousTotals : undefined,
      lineDetails: entries.map((e) => ({
        digits: e.digits,
        amount: e.amount,
        total: e.amount * e.digits.length,
        raw: e.rawLine,
      })),
    };
    setQuickMessages((prev) => {
      if (prev.some((m) => m.id === msgId)) return prev;
      return [...prev, newMsg];
    });

    // 3. Send to shared backend API (broadcasts to User 1, User 2, User 3 in real-time)
    const res = await api.sendChatMessage({
      id: msgId,
      rawText,
      type: isCalculation ? 'calculation' : 'chat',
      digits: allDigitsInMsg,
      amountPerDigit: entries.length === 1 ? entries[0].amount : 0,
      totalAmount: netTotalApplied,
      lineDetails: newMsg.lineDetails,
      previousTotals: isCalculation ? previousTotals : undefined,
    });

    if (res.success && res.data) {
      setQuickMessages((prev) => {
        const index = prev.findIndex((m) => m.id === msgId || m.id === res.data!.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = res.data!;
          return updated;
        }
        return [...prev, res.data!];
      });
    }

    if (res.success && res.draft && Array.isArray(res.draft.digits)) {
      setDigits(res.draft.digits);
    }


    // 4. Toast alert
    if (isCalculation) {
      if (entries.length === 1) {
        const entry = entries[0];
        if (entry.amount >= 0) {
          setSaveSuccessMsg(`Added: ${entry.rawLine} (+₹${Math.abs(netTotalApplied).toLocaleString('en-IN')})`);
        } else {
          setSaveSuccessMsg(`Subtracted: ${entry.rawLine} (-₹${Math.abs(netTotalApplied).toLocaleString('en-IN')})`);
        }
      } else {
        setSaveSuccessMsg(
          `Processed: ${entries.length} entries (${netTotalApplied >= 0 ? '+' : '-'}₹${Math.abs(netTotalApplied).toLocaleString('en-IN')})`
        );
      }
    } else {
      setSaveSuccessMsg('Chat note shared with group.');
    }
    setTimeout(() => setSaveSuccessMsg(null), 3200);

    return true;
  };

  // Undo last quick entry in shared chat
  const handleUndoLastQuickEntry = async () => {
    if (quickMessages.length === 0) return;
    const lastMsg = quickMessages[quickMessages.length - 1];
    setQuickMessages((prev) => prev.slice(0, -1));

    if (lastMsg.previousTotals) {
      setDigits((prev) =>
        prev.map((item) => {
          const prevTotal = lastMsg.previousTotals?.[item.digit];
          const restoredTotal = prevTotal !== undefined ? prevTotal : item.total;
          const updatedEntries = item.entries.filter((e) => !e.id.includes(lastMsg.id));
          return {
            ...item,
            total: restoredTotal,
            entries: updatedEntries,
          };
        })
      );
    }

    await api.undoLastChatMessage();
  };

  const handleDeleteQuickMessage = async (messageId: string) => {
    // Optimistic update
    setQuickMessages((prev) => prev.filter((m) => m.id !== messageId));

    const res = await api.deleteChatMessage(messageId);
    if (!res.success) {
      setSaveSuccessMsg(res.message || 'Failed to delete message');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
      api.getChatMessages().then((msgs) => {
        if (msgs) setQuickMessages(msgs);
      });
      api.getDraft().then((draft) => {
        if (draft && Array.isArray(draft.digits)) setDigits(draft.digits);
      });
      return;
    }

    if (res.draft && Array.isArray(res.draft.digits)) {
      setDigits(res.draft.digits);
    }

    setSaveSuccessMsg('Message deleted and calculation reversed successfully.');
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };



  const handleResetBoard = () => {
    if (grandTotal > 0) {
      setShowClearBoardConfirm(true);
    } else {
      performClearBoard();
    }
  };

  const performClearBoard = () => {
    setDigits(createEmptyDigits());
    // Chat messages are kept permanently like WhatsApp
    setSelectedResultDigit(null);
    clearDraftState();
    api.resetDraft();
    setShowClearBoardConfirm(false);
  };

  // Save Record: stores record, clears homepage data to empty state
  const handleConfirmSaveRecord = (resultDigit: number, title: string) => {
    const now = Date.now();
    const todayISO = getLocalTodayISO();
    const digitTotalsMap: Record<number, number> = {};
    digits.forEach((d) => {
      digitTotalsMap[d.digit] = d.total;
    });

    const winningDigitTotal = digitTotalsMap[resultDigit] || 0;
    const calculatedProfit = grandTotal - (winningDigitTotal * 10);
    const calculatedLose = winningDigitTotal * 10;

    const newRecord: SavedRecord = {
      id: `record-${now}-${Math.random().toString(36).substring(2, 7)}`,
      title,
      resultDigit,
      grandTotal,
      digitTotals: digitTotalsMap,
      profit: calculatedProfit,
      lose: calculatedLose,
      netPnL: calculatedProfit,
      dateFormatted: formatDisplayDate(now),
      timeFormatted: formatOnlyTime(now),
      dateISO: todayISO,
      timestamp: now,
    };

    // 1. Save completed record to Saved Records state & cache
    setRecords((prev) => [newRecord, ...prev]);

    // 2. Persist to backend database API
    api.createRecord(newRecord);

    // 3. Clear all homepage data: reset top summary cards to initial empty state
    setSelectedResultDigit(null);

    // 4. Clear digit-wise amounts for a completely fresh record
    setDigits(createEmptyDigits());
    clearDraftState();
    api.resetDraft();

    // 5. Reset Quick Entry messages for a fresh empty session
    setQuickMessages([]);
    api.clearChatMessages();

    setSaveSuccessMsg(`Record "${title}" saved! All homepage values reset for a fresh record.`);
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  const handleConfirmDeleteRecord = () => {
    if (!recordToDelete) return;
    const toDeleteId = recordToDelete.id;
    setRecords((prev) => prev.filter((r) => r.id !== toDeleteId));
    api.deleteRecord(toDeleteId);
    setRecordToDelete(null);
  };

  const handleConfirmClearAllRecords = () => {
    setRecords([]);
    clearAllSavedRecordsFromStorage();
    api.clearAllRecords();
    setShowClearAllRecordsConfirm(false);
    setSaveSuccessMsg('All saved records cleared successfully.');
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Client Weekly Sheet Handlers
  const handleAddClient = async (name: string) => {
    const res = await api.addClient(name);
    if (res.success && Array.isArray(res.clients)) {
      setClients(res.clients);
    }
    if (res.meta) setClientMeta(res.meta);
    return { success: res.success, message: res.message };
  };

  const handleUpdateClientDayAmount = async (
    clientId: string,
    day: WeekDayKey,
    amount: number | null,
    unlockToken?: string
  ) => {
    const res = await api.updateClientDay(clientId, day, amount, unlockToken);
    if (res.success && Array.isArray(res.clients)) {
      setClients(res.clients);
    }
    if (res.meta) setClientMeta(res.meta);
    return { success: res.success, locked: res.locked, message: res.message };
  };

  const handleLockClientDay = async (day: WeekDayKey, editPassword?: string) => {
    const res = await api.lockClientDay(day, editPassword);
    if (res.success && Array.isArray(res.clients)) {
      setClients(res.clients);
    }
    if (res.meta) setClientMeta(res.meta);
    return { success: res.success, message: res.message };
  };

  const handleUnlockClientDay = async (day: WeekDayKey, password: string) => {
    return api.unlockClientDay(day, password);
  };

  const handleDeleteClient = async (clientId: string) => {
    const res = await api.deleteClient(clientId);
    if (res.success && Array.isArray(res.clients)) {
      setClients(res.clients);
    }
    if (res.meta) setClientMeta(res.meta);
    return { success: res.success, message: res.message };
  };

  const autoDateFormatted = useMemo(() => formatOnlyDate(Date.now()), []);
  const autoTimeFormatted = useMemo(() => formatOnlyTime(Date.now()), []);

  // If user is not authenticated, display login screen
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  return (
    <div
      className={`bg-slate-100/80 text-slate-900 font-sans antialiased ${
        activeTab === 'quick'
          ? 'h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden'
          : 'min-h-screen pb-10'
      }`}
    >
      {/* Top User Bar (Shows logged-in user, language switch, live sync, logout) */}
      <UserBar
        currentUser={currentUser}
        isOnline={isOnline}
        sheetLang={sheetLang}
        onChangeLang={setSheetLang}
        onLogout={handleLogout}
      />

      {/* Mobile-First Frame: max-w-md across all tabs */}
      <div
        className={`max-w-md w-full mx-auto px-2 sm:px-3 pt-1 sm:pt-1.5 ${
          activeTab === 'quick' ? 'flex-1 min-h-0 flex flex-col' : 'space-y-2'
        }`}
      >
        {/* 4-Page Navigation Tabs */}
        <nav className="w-full flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/90 shadow-2xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className={`flex-1 py-1.5 px-1 text-[10px] sm:text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'quick'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Quick Entry</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('board')}
            className={`flex-1 py-1.5 px-1 text-[10px] sm:text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'board'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>Digit Board</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`flex-1 py-1.5 px-1 text-[10px] sm:text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'records'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>Records ({records.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('clients')}
            className={`flex-1 py-1.5 px-1 text-[10px] sm:text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'clients'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Clients</span>
          </button>
        </nav>

        {/* Success Alert Banner */}
        {saveSuccessMsg && (
          <div className="flex items-center gap-2 p-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-semibold border border-emerald-200 shadow-xs animate-tag-pop shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="flex-1">{saveSuccessMsg}</span>
          </div>
        )}

        {/* PAGE 1: QUICK ENTRY */}
        {activeTab === 'quick' && (
          <section aria-label="Quick Entry Page" className="flex-1 min-h-0 flex flex-col pt-1 pb-1.5 sm:pb-2">
            <QuickEntryPage
              currentUser={currentUser}
              grandTotal={grandTotal}
              highestDigits={highestDigits}
              highestAmount={highestAmount}
              messages={quickMessages}
              onSubmitEntry={handleQuickSubmit}
              onResetBoard={handleResetBoard}
              onDeleteMessage={handleDeleteQuickMessage}
            />
          </section>
        )}

        {/* PAGE 2: DIGIT BOARD (Live synchronized across all 3 users) */}
        {activeTab === 'board' && (
          <div className="space-y-2">

            {/* 1. Top Summary Cards: Highest Digit, Result Digit, Profit, Lose */}
            <section aria-label="Top Summary Cards">
              <TopSummaryCards
                grandTotal={grandTotal}
                highestDigits={highestDigits}
                highestAmount={highestAmount}
                savedResultDigit={selectedResultDigit}
                savedProfit={liveProfit}
                savedLose={liveLose}
                onResetBoard={handleResetBoard}
              />
            </section>

            {/* 2. Digits 0–9 Board (5x2 tight grid - strictly view-only) */}
            <section aria-label="Digits Board">
              <AndroidDigitGrid
                digits={digits}
                highestDigits={highestDigits}
                highestAmount={highestAmount}
                resultDigit={selectedResultDigit}
              />
            </section>

            {/* 3. Prominent Save Record Button */}
            <section aria-label="Save Record Action">
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(true)}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition select-none"
              >
                <Save className="w-4 h-4" />
                <span>Save Record</span>
              </button>
            </section>

            {/* 4. Today's Records List (Filtered by current date) */}
            <section aria-label="Today's Records">
              <TodayRecordsList
                records={records}
                onViewDetails={(rec) => setSelectedRecordForView(rec)}
                onNavigateToAllRecords={() => setActiveTab('records')}
              />
            </section>
          </div>
        )}

        {/* PAGE 3: SAVED RECORDS (Synchronized records database) */}
        {activeTab === 'records' && (
          <div className="space-y-2">
            <section aria-label="All Saved Records History">
              <SavedRecordsList
                records={records}
                onViewDetails={(rec) => setSelectedRecordForView(rec)}
                onDeleteRecord={(rec) => setRecordToDelete(rec)}
                onClearAllRecords={() => setShowClearAllRecordsConfirm(true)}
              />
            </section>
          </div>
        )}

        {/* PAGE 4: CLIENT SHEET (Mon-Sat Weekly Ledger & Print Split) */}
        {activeTab === 'clients' && (
          <section aria-label="Client Weekly Ledger Sheet">
            <ClientSheetPage
              clients={clients}
              clientMeta={clientMeta}
              sheetLang={sheetLang}
              onAddClient={handleAddClient}
              onUpdateDayAmount={handleUpdateClientDayAmount}
              onLockDay={handleLockClientDay}
              onUnlockDay={handleUnlockClientDay}
              onDeleteClient={handleDeleteClient}
            />
          </section>
        )}
      </div>

      {/* MODALS */}
      {/* 1. Save Record Modal Form (Empty Title input, Result selected inside modal) */}
      <SaveRecordModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        digits={digits}
        grandTotal={grandTotal}
        autoDateFormatted={autoDateFormatted}
        autoTimeFormatted={autoTimeFormatted}
        onConfirmSave={handleConfirmSaveRecord}
        initialResultDigit={selectedResultDigit}
      />

      {/* 4. Record Details Inspection Modal */}
      <RecordDetailsModal
        record={selectedRecordForView}
        onClose={() => setSelectedRecordForView(null)}
      />

      {/* 5. Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={recordToDelete !== null}
        title="Delete Record"
        message={`Are you sure you want to delete "${recordToDelete?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleConfirmDeleteRecord}
        onCancel={() => setRecordToDelete(null)}
      />

      {/* 6. Clear Board Confirmation Modal */}
      <ConfirmModal
        isOpen={showClearBoardConfirm}
        title="Clear Board / New Round"
        message="This will reset current unsaved amounts to ₹0 for a fresh round. Your saved records remain completely safe."
        confirmLabel="Clear Board"
        cancelLabel="Cancel"
        isDestructive={false}
        onConfirm={performClearBoard}
        onCancel={() => setShowClearBoardConfirm(false)}
      />

      {/* 7. Clear All Records Confirmation Modal */}
      <ConfirmModal
        isOpen={showClearAllRecordsConfirm}
        title="Clear All Saved Records"
        message="Are you sure you want to delete all saved records? All records will be removed from storage."
        confirmLabel="Clear All Records"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleConfirmClearAllRecords}
        onCancel={() => setShowClearAllRecordsConfirm(false)}
      />
    </div>
  );
}
