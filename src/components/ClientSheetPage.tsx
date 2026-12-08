/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ClientLedgerEntry,
  ClientMetaInfo,
  WeekDayKey,
  WEEK_DAYS_CONFIG,
  formatSignedAmount,
} from '../types';
import { ClientPrintModal } from './ClientPrintModal';
import { ConfirmModal } from './ConfirmModal';
import {
  Plus,
  Printer,
  Trash2,
  Users,
  X,
  Check,
  Lock,
  Eye,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';

interface ClientSheetPageProps {
  clients: ClientLedgerEntry[];
  clientMeta: ClientMetaInfo;
  sheetLang: 'en' | 'hi';
  onAddClient: (name: string) => Promise<{ success: boolean; message?: string }>;
  onUpdateDayAmount: (
    clientId: string,
    day: WeekDayKey,
    amount: number | null,
    unlockToken?: string
  ) => Promise<{ success: boolean; locked?: boolean; message?: string }>;
  onLockDay: (
    day: WeekDayKey,
    editPassword?: string
  ) => Promise<{ success: boolean; message?: string }>;
  onUnlockDay: (
    day: WeekDayKey,
    password: string
  ) => Promise<{ success: boolean; unlockToken?: string; message?: string }>;
  onDeleteClient: (clientId: string) => Promise<{ success: boolean; message?: string }>;
}

interface EditingCellState {
  client: ClientLedgerEntry;
  day: WeekDayKey;
  dayFull: string;
}

interface UnlockPromptState {
  client: ClientLedgerEntry;
  day: WeekDayKey;
  dayLabel: string;
}

export const ClientSheetPage: React.FC<ClientSheetPageProps> = ({
  clients,
  clientMeta,
  sheetLang,
  onAddClient,
  onUpdateDayAmount,
  onLockDay,
  onUnlockDay,
  onDeleteClient,
}) => {
  const isHi = sheetLang === 'hi';

  // Mobile-friendly Day Filter: 'all' shows Mon-Sat horizontally scrollable; single day shows zero-scroll 1-day view
  const [viewDay, setViewDay] = useState<'all' | WeekDayKey>('all');

  // Add Client Modal (Uncontrolled input + top-anchored layout so mobile Gboard never closes on language switch)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [isSubmittingClient, setIsSubmittingClient] = useState(false);
  const addInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isAddModalOpen) {
      if (addInputRef.current) {
        addInputRef.current.value = '';
      }
      const timer = setTimeout(() => {
        addInputRef.current?.focus({ preventScroll: true });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isAddModalOpen]);

  // Cell Amount Modal + optional server-verified unlock token for locked days
  const [editingCell, setEditingCell] = useState<EditingCellState | null>(null);
  const [activeUnlockToken, setActiveUnlockToken] = useState<string | undefined>(undefined);
  const [amountInput, setAmountInput] = useState('');
  const [signMode, setSignMode] = useState<'+' | '-'>('+');
  const [cellError, setCellError] = useState<string | null>(null);
  const [isSavingCell, setIsSavingCell] = useState(false);

  // First-time Save & Lock Warning Modal before first print of a day
  const [savePromptOpen, setSavePromptOpen] = useState(false);
  const [newLockPassword, setNewLockPassword] = useState('');
  const [saveLockError, setSaveLockError] = useState<string | null>(null);
  const [isLockingDay, setIsLockingDay] = useState(false);

  // Unlock Password Modal when trying to edit a locked day cell
  const [unlockPrompt, setUnlockPrompt] = useState<UnlockPromptState | null>(null);
  const [unlockPasswordInput, setUnlockPasswordInput] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isVerifyingUnlock, setIsVerifyingUnlock] = useState(false);

  // Print Modal (live or preview-only before saving)
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isPrintPreviewOnly, setIsPrintPreviewOnly] = useState(false);
  const [printWarning, setPrintWarning] = useState<string | null>(null);

  // Delete Client Confirmation
  const [clientToDelete, setClientToDelete] = useState<ClientLedgerEntry | null>(null);

  const lockedDaysSet = useMemo(
    () => new Set<WeekDayKey>(clientMeta.lockedDays || []),
    [clientMeta.lockedDays]
  );

  const visibleDays = useMemo(() => {
    if (viewDay === 'all') return WEEK_DAYS_CONFIG;
    return WEEK_DAYS_CONFIG.filter((d) => d.key === viewDay);
  }, [viewDay]);

  const getDayLabel = (day: (typeof WEEK_DAYS_CONFIG)[number], short = false) => {
    if (isHi) return short ? day.shortHi : day.fullHi;
    return short ? day.short : day.full;
  };

  // Column sums for footer row
  const dayTotals = useMemo(() => {
    const totals: Record<WeekDayKey, number> = {
      mon: 0,
      tue: 0,
      wed: 0,
      thu: 0,
      fri: 0,
      sat: 0,
    };
    clients.forEach((c) => {
      WEEK_DAYS_CONFIG.forEach((d) => {
        const val = c.days[d.key];
        if (typeof val === 'number' && !isNaN(val)) {
          totals[d.key] += val;
        }
      });
    });
    return totals;
  }, [clients]);

  // Latest saved (locked) day in Mon-Sat sequence; cumulative Total column moves right after this day
  const latestSavedDayIdx = useMemo(() => {
    for (let i = WEEK_DAYS_CONFIG.length - 1; i >= 0; i--) {
      if (lockedDaysSet.has(WEEK_DAYS_CONFIG[i].key)) {
        return i;
      }
    }
    return -1;
  }, [lockedDaysSet]);

  const latestSavedDayKey: WeekDayKey | null =
    latestSavedDayIdx >= 0 ? WEEK_DAYS_CONFIG[latestSavedDayIdx].key : null;

  const clientCumulativeTotals = useMemo(() => {
    const map: Record<string, number> = {};
    if (latestSavedDayIdx < 0) return map;

    const savedDaysSlice = WEEK_DAYS_CONFIG.slice(0, latestSavedDayIdx + 1);
    clients.forEach((client) => {
      let sum = 0;
      savedDaysSlice.forEach((d) => {
        const val = client.days[d.key];
        if (typeof val === 'number' && !isNaN(val)) {
          sum += val;
        }
      });
      map[client.id] = sum;
    });
    return map;
  }, [clients, latestSavedDayIdx]);

  const grandCumulativeTotal = useMemo(() => {
    if (latestSavedDayIdx < 0) return 0;
    return clients.reduce((acc, c) => acc + (clientCumulativeTotals[c.id] || 0), 0);
  }, [clients, clientCumulativeTotals, latestSavedDayIdx]);

  // Determine latest started day (Mon..Sat); blank cells on that day auto-fill to 0 when saving & printing
  const printReadiness = useMemo(() => {
    if (clients.length === 0) {
      return {
        isReady: false,
        activeDay: 'mon' as WeekDayKey,
        dayFull: isHi ? 'सोमवार' : 'Monday',
        filledCount: 0,
        unfilledCount: 0,
        totalClients: 0,
        message: isHi ? 'प्रिंट करने के लिए पहले क्लाइंट जोड़ें।' : 'Add clients first to print.',
      };
    }

    let latestDayCfg = WEEK_DAYS_CONFIG[0];
    for (let i = WEEK_DAYS_CONFIG.length - 1; i >= 0; i--) {
      const dayCfg = WEEK_DAYS_CONFIG[i];
      if (clients.some((c) => c.days[dayCfg.key] !== null && c.days[dayCfg.key] !== undefined)) {
        latestDayCfg = dayCfg;
        break;
      }
    }

    const filledCount = clients.filter(
      (c) => c.days[latestDayCfg.key] !== null && c.days[latestDayCfg.key] !== undefined
    ).length;

    return {
      isReady: true,
      activeDay: latestDayCfg.key,
      dayFull: isHi ? latestDayCfg.fullHi : latestDayCfg.full,
      filledCount,
      unfilledCount: clients.length - filledCount,
      totalClients: clients.length,
      message: `${isHi ? latestDayCfg.fullHi : latestDayCfg.full} (${filledCount}/${clients.length})`,
    };
  }, [clients, isHi]);

  const handlePrintClick = () => {
    if (!printReadiness.isReady) {
      setPrintWarning(printReadiness.message);
      setTimeout(() => setPrintWarning(null), 4000);
      return;
    }

    setPrintWarning(null);
    const activeDay = printReadiness.activeDay;

    // Already saved & locked -> open print sheet directly
    if (lockedDaysSet.has(activeDay)) {
      setIsPrintPreviewOnly(false);
      setIsPrintOpen(true);
      return;
    }

    // First print for this day -> show Save & Lock confirmation modal first
    setSaveLockError(null);
    setNewLockPassword('');
    setSavePromptOpen(true);
  };

  const handleConfirmSaveAndPrint = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!clientMeta.hasEditPassword) {
      const trimmedPass = newLockPassword.trim();
      if (trimmedPass.length < 4) {
        setSaveLockError(
          isHi
            ? 'कम से कम 4 अक्षरों का एडिट पासवर्ड सेट करें।'
            : 'Please set an edit password (at least 4 characters).'
        );
        return;
      }
    }

    setIsLockingDay(true);
    setSaveLockError(null);
    const res = await onLockDay(
      printReadiness.activeDay,
      !clientMeta.hasEditPassword ? newLockPassword.trim() : undefined
    );
    setIsLockingDay(false);

    if (!res.success) {
      setSaveLockError(res.message || 'Failed to save record.');
      return;
    }

    setNewLockPassword('');
    setSavePromptOpen(false);
    setIsPrintPreviewOnly(false);
    setIsPrintOpen(true);
  };

  const handleOpenPreviewBeforeSave = () => {
    setSavePromptOpen(false);
    setIsPrintPreviewOnly(true);
    setIsPrintOpen(true);
  };

  const handleUpgradePreviewToSaveAndPrint = async () => {
    // If edit password already exists, lock directly and unlock live print buttons
    if (clientMeta.hasEditPassword) {
      setIsLockingDay(true);
      const res = await onLockDay(printReadiness.activeDay);
      setIsLockingDay(false);
      if (res.success) {
        setIsPrintPreviewOnly(false);
      }
      return;
    }

    // Otherwise open Save & Lock modal to let owner choose the first-run edit password
    setIsPrintOpen(false);
    setIsPrintPreviewOnly(false);
    setSaveLockError(null);
    setNewLockPassword('');
    setSavePromptOpen(true);
  };

  // Handle Add Client submit
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = (addInputRef.current?.value || '').trim();
    if (!trimmed) {
      setAddError(isHi ? 'कृपया क्लाइंट का नाम लिखें।' : 'Please enter a client name.');
      addInputRef.current?.focus({ preventScroll: true });
      return;
    }

    setIsSubmittingClient(true);
    setAddError(null);
    const res = await onAddClient(trimmed);
    setIsSubmittingClient(false);

    if (!res.success) {
      setAddError(res.message || 'Failed to add client.');
      return;
    }

    if (addInputRef.current) {
      addInputRef.current.value = '';
    }
    setIsAddModalOpen(false);
  };

  // Open cell editor directly or prompt for password if day is locked
  const launchCellEditor = (
    client: ClientLedgerEntry,
    day: WeekDayKey,
    dayLabel: string,
    unlockToken?: string
  ) => {
    const existing = client.days[day];
    setEditingCell({ client, day, dayFull: dayLabel });
    setActiveUnlockToken(unlockToken);
    setCellError(null);

    if (existing === null || existing === undefined) {
      setSignMode('+');
      setAmountInput('');
    } else if (existing < 0) {
      setSignMode('-');
      setAmountInput(String(Math.abs(existing)));
    } else {
      setSignMode('+');
      setAmountInput(String(existing));
    }
  };

  const handleCellClick = (client: ClientLedgerEntry, day: WeekDayKey, dayLabel: string) => {
    if (lockedDaysSet.has(day)) {
      setUnlockPrompt({ client, day, dayLabel });
      setUnlockPasswordInput('');
      setUnlockError(null);
      return;
    }
    launchCellEditor(client, day, dayLabel);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPrompt) return;
    const trimmed = unlockPasswordInput.trim();
    if (!trimmed) {
      setUnlockError(isHi ? 'कृपया पासवर्ड दर्ज करें।' : 'Please enter the edit password.');
      return;
    }

    setIsVerifyingUnlock(true);
    setUnlockError(null);
    const res = await onUnlockDay(unlockPrompt.day, trimmed);
    setIsVerifyingUnlock(false);

    if (!res.success || !res.unlockToken) {
      setUnlockError(
        res.message || (isHi ? 'गलत पासवर्ड, पुनः प्रयास करें।' : 'Incorrect password.')
      );
      return;
    }

    const { client, day, dayLabel } = unlockPrompt;
    setUnlockPrompt(null);
    setUnlockPasswordInput('');
    launchCellEditor(client, day, dayLabel, res.unlockToken);
  };

  // Handle typing inside amount field (accepts +23,499 or -34,888 seamlessly)
  const handleAmountTextChange = (raw: string) => {
    setCellError(null);
    const trimmed = raw.trimStart();
    if (trimmed.startsWith('-')) {
      setSignMode('-');
      setAmountInput(trimmed.slice(1));
    } else if (trimmed.startsWith('+')) {
      setSignMode('+');
      setAmountInput(trimmed.slice(1));
    } else {
      setAmountInput(raw);
    }
  };

  // Parse cleaned numeric preview
  const parsedAmountPreview = useMemo(() => {
    const cleaned = amountInput.replace(/[₹,\s+]/g, '').trim();
    if (!cleaned) return null;
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return NaN;
    const num = Math.abs(parseFloat(cleaned));
    return signMode === '-' ? -num : num;
  }, [amountInput, signMode]);

  const handleSaveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCell) return;

    const cleaned = amountInput.replace(/[₹,\s+]/g, '').trim();
    let finalValue: number | null = null;

    if (cleaned !== '') {
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
        setCellError(
          isHi
            ? 'कृपया सही संख्या दर्ज करें (जैसे +23,499 या -34,888)।'
            : 'Please enter a valid number (e.g. +23,499 or -34,888).'
        );
        return;
      }
      const absNum = Math.abs(parseFloat(cleaned));
      finalValue = signMode === '-' ? -absNum : absNum;
      if (Object.is(finalValue, -0)) finalValue = 0;
    }

    setIsSavingCell(true);
    const res = await onUpdateDayAmount(
      editingCell.client.id,
      editingCell.day,
      finalValue,
      activeUnlockToken
    );
    setIsSavingCell(false);

    if (!res.success) {
      setCellError(res.message || 'Failed to save amount.');
      return;
    }

    setActiveUnlockToken(undefined);
    setEditingCell(null);
  };

  const handleClearCell = async () => {
    if (!editingCell) return;
    setIsSavingCell(true);
    const res = await onUpdateDayAmount(
      editingCell.client.id,
      editingCell.day,
      null,
      activeUnlockToken
    );
    setIsSavingCell(false);
    if (!res.success) {
      setCellError(res.message || 'Failed to clear cell.');
      return;
    }
    setActiveUnlockToken(undefined);
    setEditingCell(null);
  };

  const handleConfirmDeleteClient = async () => {
    if (!clientToDelete) return;
    await onDeleteClient(clientToDelete.id);
    setClientToDelete(null);
  };

  return (
    <div className="space-y-2 pb-6">
      {/* Top Action Header Card (Mobile Optimized) */}
      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/90 shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-slate-900 leading-tight truncate">
                  {isHi ? 'क्लाइंट शीट' : 'Client Sheet'}
                </h2>
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70 rounded-md shrink-0">
                  {clients.length}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer select-none"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isHi ? 'जोड़ें' : 'Add'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintClick}
              disabled={clients.length === 0}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 active:scale-95 text-xs font-bold rounded-xl shadow-xs transition cursor-pointer disabled:cursor-not-allowed select-none ${
                printReadiness.isReady
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-600 disabled:text-slate-400'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isHi ? 'प्रिंट' : 'Print'}</span>
            </button>
          </div>
        </div>

        {/* Incomplete Day Warning / Readiness Status */}
        {printWarning && (
          <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold animate-tag-pop">
            {printWarning}
          </div>
        )}

        {/* Mobile Quick Day Switch Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 pt-1 border-t border-slate-100 no-scrollbar">
          <button
            type="button"
            onClick={() => setViewDay('all')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer shrink-0 ${
              viewDay === 'all'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isHi ? 'सभी (सोम–शनि)' : 'All (Mon–Sat)'}
          </button>
          {WEEK_DAYS_CONFIG.map((day) => {
            const isLocked = lockedDaysSet.has(day.key);
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setViewDay(day.key)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer shrink-0 ${
                  viewDay === day.key
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isLocked && <Lock className="w-2.5 h-2.5 opacity-80" />}
                <span>{getDayLabel(day, true)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Weekly Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {clients.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {isHi ? 'अभी कोई क्लाइंट नहीं जुड़ा है' : 'No clients added yet'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto">
              {isHi
                ? 'पहला क्लाइंट जोड़ने और सोम–शनि की राशि भरने के लिए जोड़ें + दबाएँ।'
                : 'Tap Add + to add your first client and fill Mon–Sat amounts.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    <th className="py-2 px-1.5 text-center w-7 sticky left-0 z-20 bg-slate-50 border-r border-slate-200/70">
                      #
                    </th>
                    <th
                      className={`py-2 px-2 sticky left-7 z-20 bg-slate-50 border-r border-slate-200 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] ${
                        viewDay === 'all' ? 'w-[96px] min-w-[96px] max-w-[96px]' : 'min-w-[120px]'
                      }`}
                    >
                      {isHi ? 'नाम' : 'Name'}
                    </th>
                    {visibleDays.map((day) => {
                      const isLocked = lockedDaysSet.has(day.key);
                      const showTotalAfter = day.key === latestSavedDayKey;
                      return (
                        <React.Fragment key={day.key}>
                          <th
                            className={`py-2 px-2 text-right ${
                              viewDay === 'all' ? 'min-w-[74px]' : 'w-full'
                            }`}
                          >
                            <span className="inline-flex items-center justify-end gap-1">
                              {isLocked && (
                                <Lock
                                  className="w-2.5 h-2.5 text-amber-600 shrink-0"
                                  aria-label="Locked"
                                />
                              )}
                              <span>{getDayLabel(day, viewDay === 'all')}</span>
                            </span>
                          </th>
                          {showTotalAfter && (
                            <th className="py-2 px-2 text-right min-w-[78px] bg-indigo-50/90 text-indigo-800 border-x border-indigo-200/80 whitespace-nowrap">
                              {isHi ? 'कुल' : 'Total'}
                            </th>
                          )}
                        </React.Fragment>
                      );
                    })}
                    <th className="py-2 px-1 text-center w-8"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-xs">
                  {clients.map((client, index) => (
                    <tr
                      key={client.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Serial # */}
                      <td className="py-2 px-1.5 text-center font-mono font-bold text-slate-500 text-[11px] sticky left-0 z-10 bg-white group-hover:bg-slate-50 border-r border-slate-100">
                        {index + 1}
                      </td>

                      {/* Client Name */}
                      <td
                        className={`py-2 px-2 font-bold text-slate-900 text-xs sticky left-7 z-10 bg-white group-hover:bg-slate-50 border-r border-slate-200 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] truncate ${
                          viewDay === 'all' ? 'max-w-[96px]' : 'max-w-[140px]'
                        }`}
                        title={client.name}
                      >
                        {client.name}
                      </td>

                      {/* Visible Day Cells (Mon-Sat or single selected day) + Moving Saved Total */}
                      {visibleDays.map((day) => {
                        const val = client.days[day.key];
                        const isFilled = val !== null && val !== undefined;
                        const isPositive = isFilled && val > 0;
                        const isNegative = isFilled && val < 0;
                        const isLocked = lockedDaysSet.has(day.key);
                        const dayLabel = getDayLabel(day, false);
                        const showTotalAfter = day.key === latestSavedDayKey;
                        const cumTotal = clientCumulativeTotals[client.id] ?? 0;

                        return (
                          <React.Fragment key={day.key}>
                            <td className="p-1 text-right">
                              <button
                                type="button"
                                onClick={() => handleCellClick(client, day.key, dayLabel)}
                                className={`w-full py-1.5 px-1.5 rounded-lg font-mono text-[11px] font-bold text-right transition cursor-pointer border active:scale-95 ${
                                  isPositive
                                    ? 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 border-emerald-200/80'
                                    : isNegative
                                    ? 'bg-rose-50/80 hover:bg-rose-100 text-rose-700 border-rose-200/80'
                                    : isFilled
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                                    : 'bg-slate-50/60 hover:bg-indigo-50 text-slate-300 hover:text-indigo-500 border-slate-100 hover:border-indigo-200'
                                }`}
                                title={
                                  isLocked
                                    ? `${dayLabel} Locked — Password required to edit`
                                    : `Edit ${client.name} — ${dayLabel}`
                                }
                              >
                                {isFilled ? formatSignedAmount(val) : '—'}
                              </button>
                            </td>
                            {showTotalAfter && (
                              <td className="p-1 text-right bg-indigo-50/30 border-x border-indigo-100/80">
                                <div
                                  className={`w-full py-1.5 px-1.5 rounded-lg font-mono text-[11px] font-extrabold text-right whitespace-nowrap ${
                                    cumTotal > 0
                                      ? 'text-emerald-700 bg-emerald-50/60'
                                      : cumTotal < 0
                                      ? 'text-rose-700 bg-rose-50/60'
                                      : 'text-slate-600 bg-slate-100/80'
                                  }`}
                                  title={
                                    isHi
                                      ? `${dayLabel} तक का कुल`
                                      : `Overall total up to ${dayLabel}`
                                  }
                                >
                                  {cumTotal === 0 ? '0' : formatSignedAmount(cumTotal)}
                                </div>
                              </td>
                            )}
                          </React.Fragment>
                        );
                      })}

                      {/* Delete Client Row */}
                      <td className="p-0.5 text-center">
                        <button
                          type="button"
                          onClick={() => setClientToDelete(client)}
                          className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title={`Delete ${client.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

                {/* Daily Net Totals Footer */}
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-200 text-[11px] font-extrabold">
                    <td className="py-2 px-1.5 sticky left-0 z-10 bg-slate-50 border-r border-slate-200/70"></td>
                    <td className="py-2 px-2 text-slate-700 uppercase tracking-wider text-[10px] sticky left-7 z-10 bg-slate-50 border-r border-slate-200 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                      {isHi ? 'कुल' : 'Total'}
                    </td>
                    {visibleDays.map((day) => {
                      const sum = dayTotals[day.key];
                      const showTotalAfter = day.key === latestSavedDayKey;
                      return (
                        <React.Fragment key={day.key}>
                          <td
                            className={`py-2 px-2 text-right font-mono ${
                              sum > 0
                                ? 'text-emerald-700'
                                : sum < 0
                                ? 'text-rose-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {sum === 0 ? '0' : formatSignedAmount(sum)}
                          </td>
                          {showTotalAfter && (
                            <td
                              className={`py-2 px-2 text-right font-mono font-extrabold bg-indigo-50/70 border-x border-indigo-200/80 whitespace-nowrap ${
                                grandCumulativeTotal > 0
                                  ? 'text-emerald-700'
                                  : grandCumulativeTotal < 0
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {grandCumulativeTotal === 0
                                ? '0'
                                : formatSignedAmount(grandCumulativeTotal)}
                            </td>
                          )}
                        </React.Fragment>
                      );
                    })}
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {viewDay === 'all' && (
              <div className="px-3 py-1.5 bg-slate-50/70 border-t border-slate-100 text-[10px] text-slate-400 font-medium flex items-center justify-between gap-2">
                <span>
                  {isHi ? 'सोम–शनि के लिए बाएँ/दाएँ खिसकाएँ' : 'Swipe table left/right for Mon–Sat'}
                </span>
                <span>{isHi ? '1 दिन देखने हेतु ऊपर चुनें' : 'Tap day chip above for 1-day view'}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL 1: Add Client (Name Only — Top-anchored & Uncontrolled for stable Google Keyboard switching) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:items-center sm:pt-4 p-4 bg-slate-900/55">
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Add New Client"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {isHi ? 'क्लाइंट जोड़ें' : 'Add Client'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-4 space-y-4">
              <div>
                <label
                  htmlFor="client-name-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  {isHi ? 'नाम' : 'Name'}
                </label>
                <input
                  ref={addInputRef}
                  id="client-name-input"
                  type="text"
                  defaultValue=""
                  onInput={() => {
                    if (addError) setAddError(null);
                  }}
                  placeholder={isHi ? 'क्लाइंट का नाम लिखें' : 'Enter client name (English / हिंदी)'}
                  className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />

                {addError && (
                  <p className="text-xs font-semibold text-rose-600 mt-1.5">{addError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingClient}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {isSubmittingClient
                      ? isHi
                        ? 'जुड़ रहा है...'
                        : 'Adding...'
                      : isHi
                      ? 'क्लाइंट जोड़ें'
                      : 'Add Client'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: First-Time Save & Lock Warning Modal before Printing */}
      {savePromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 animate-tag-pop">
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Save Records Before Print"
          >
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-amber-950">
                  {isHi ? 'रिकॉर्ड सेव करें' : 'Save Records Warning'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSavePromptOpen(false)}
                className="p-1 text-amber-700/70 hover:text-amber-900 rounded-lg hover:bg-amber-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaveAndPrint} className="p-4 space-y-3.5">
              <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  {isHi
                    ? `${printReadiness.dayFull} का पहला प्रिंट निकालने से पहले रिकॉर्ड सेव होगा।`
                    : `Before printing ${printReadiness.dayFull} for the first time, records will be saved & locked.`}
                </p>

                {printReadiness.unfilledCount > 0 && (
                  <p className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-medium text-[11px]">
                    {isHi
                      ? `${printReadiness.unfilledCount} खाली क्लाइंट बॉक्स में अपने-आप 0 भर जाएगा।`
                      : `${printReadiness.unfilledCount} blank client cell(s) will auto-fill with 0.`}
                  </p>
                )}

                <p className="text-[11px] text-amber-800 font-semibold">
                  {isHi
                    ? 'सेव व प्रिंट होने के बाद बिना पासवर्ड के इस दिन की एंट्री बदली नहीं जा सकेगी।'
                    : 'Once saved & printed, this day locks against accidental edits (password required to edit).'}
                </p>
              </div>

              {!clientMeta.hasEditPassword && (
                <div>
                  <label
                    htmlFor="set-lock-password"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    {isHi
                      ? 'एडिट लॉक पासवर्ड सेट करें (कम से कम 4 अक्षर)'
                      : 'Set Edit Lock Password (min 4 chars)'}
                  </label>
                  <input
                    id="set-lock-password"
                    type="password"
                    autoFocus
                    value={newLockPassword}
                    onChange={(e) => {
                      setNewLockPassword(e.target.value);
                      if (saveLockError) setSaveLockError(null);
                    }}
                    placeholder={isHi ? 'पासवर्ड बनाएँ...' : 'Create edit password...'}
                    className="w-full px-3.5 py-2 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
                  />
                </div>
              )}

              {saveLockError && (
                <p className="text-xs font-semibold text-rose-600">{saveLockError}</p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleOpenPreviewBeforeSave}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isHi ? 'प्रीव्यू' : 'Preview'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSavePromptOpen(false)}
                    className="px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    {isHi ? 'रद्द' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isLockingDay}
                    className="inline-flex items-center gap-1 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>
                      {isLockingDay
                        ? isHi
                          ? 'सेव हो रहा...'
                          : 'Saving...'
                        : isHi
                        ? 'सेव और प्रिंट'
                        : 'Save & Print'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Unlock Locked Day Cell with Password */}
      {unlockPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 animate-tag-pop">
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Enter Edit Password"
          >
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">
                    {isHi ? 'पासवर्ड दर्ज करें' : 'Locked After Print'}
                  </h3>
                  <p className="text-[11px] font-semibold text-amber-700">
                    {unlockPrompt.client.name} — {unlockPrompt.dayLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnlockPrompt(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUnlockSubmit} className="p-4 space-y-4">
              <div>
                <p className="text-xs text-slate-600 mb-2.5">
                  {isHi
                    ? 'प्रिंट निकलने के बाद यह दिन लॉक हो गया है। एडिट करने के लिए पासवर्ड दर्ज करें।'
                    : 'This day is locked after printing. Enter your edit password to unlock this cell.'}
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={unlockPasswordInput}
                  onChange={(e) => {
                    setUnlockPasswordInput(e.target.value);
                    if (unlockError) setUnlockError(null);
                  }}
                  placeholder={isHi ? '4 अंकों का पासवर्ड...' : 'Enter 4-digit PIN...'}
                  className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
                />
                {unlockError && (
                  <p className="text-xs font-semibold text-rose-600 mt-1.5">{unlockError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setUnlockPrompt(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingUnlock}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {isVerifyingUnlock
                      ? isHi
                        ? 'जाँच हो रही...'
                        : 'Verifying...'
                      : isHi
                      ? 'अनलॉक और एडिट'
                      : 'Unlock & Edit'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Enter / Edit Day Amount (+ / -) */}
      {editingCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-tag-pop">
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Enter Client Day Amount"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 leading-tight">
                  {editingCell.client.name}
                </h3>
                <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                  {editingCell.dayFull} {isHi ? 'राशि' : 'Amount'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveUnlockToken(undefined);
                  setEditingCell(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCell} className="p-4 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  {isHi ? 'राशि (+23,499 या -34,888)' : 'Amount (+23,499 or -34,888)'}
                </label>

                <div className="flex items-center gap-2">
                  {/* +/- Sign Buttons */}
                  <div className="flex rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-50 p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => setSignMode('+')}
                      className={`px-3 py-2 text-sm font-black rounded-lg transition cursor-pointer ${
                        signMode === '+'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-500 hover:text-emerald-700'
                      }`}
                      title="Positive (+)"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignMode('-')}
                      className={`px-3 py-2 text-sm font-black rounded-lg transition cursor-pointer ${
                        signMode === '-'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-slate-500 hover:text-rose-700'
                      }`}
                      title="Negative (-)"
                    >
                      −
                    </button>
                  </div>

                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    value={amountInput}
                    onChange={(e) => handleAmountTextChange(e.target.value)}
                    placeholder="23,499"
                    className={`w-full px-3 py-2.5 text-base font-mono font-bold bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white transition ${
                      signMode === '+'
                        ? 'text-emerald-700 border-emerald-300 focus:ring-emerald-500'
                        : 'text-rose-700 border-rose-300 focus:ring-rose-500'
                    }`}
                  />
                </div>

                {/* Live Preview */}
                {parsedAmountPreview !== null && !isNaN(parsedAmountPreview) && (
                  <div className="mt-2 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                    <span className="text-slate-500 font-semibold">
                      {isHi ? 'सेव राशि:' : 'Saved Value:'}
                    </span>
                    <span
                      className={`font-mono font-extrabold ${
                        parsedAmountPreview > 0
                          ? 'text-emerald-700'
                          : parsedAmountPreview < 0
                          ? 'text-rose-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatSignedAmount(parsedAmountPreview, true)}
                    </span>
                  </div>
                )}

                {cellError && (
                  <p className="text-xs font-semibold text-rose-600 mt-1.5">{cellError}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleClearCell}
                  disabled={isSavingCell}
                  className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                >
                  {isHi ? 'हटाएँ' : 'Clear'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUnlockToken(undefined);
                      setEditingCell(null);
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingCell}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {isSavingCell
                        ? isHi
                          ? 'सेव हो रहा...'
                          : 'Saving...'
                        : isHi
                        ? 'सेव'
                        : 'Save'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Print Preview & Print Sheet */}
      <ClientPrintModal
        isOpen={isPrintOpen}
        clients={clients}
        activeDay={printReadiness.activeDay}
        isPreviewOnly={isPrintPreviewOnly}
        onRequestSaveAndLock={handleUpgradePreviewToSaveAndPrint}
        onClose={() => {
          setIsPrintOpen(false);
          setIsPrintPreviewOnly(false);
        }}
      />

      {/* MODAL 6: Delete Client Confirmation */}
      <ConfirmModal
        isOpen={clientToDelete !== null}
        title={isHi ? 'क्लाइंट हटाएँ' : 'Delete Client'}
        message={
          isHi
            ? `क्या आप "${clientToDelete?.name}" और उनकी सोम–शनि की सभी एंट्री हटाना चाहते हैं?`
            : `Are you sure you want to remove "${clientToDelete?.name}" and their Monday–Saturday entries?`
        }
        confirmLabel={isHi ? 'हटाएँ' : 'Delete'}
        cancelLabel={isHi ? 'रद्द करें' : 'Cancel'}
        isDestructive={true}
        onConfirm={handleConfirmDeleteClient}
        onCancel={() => setClientToDelete(null)}
      />
    </div>
  );
};
