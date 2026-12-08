/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ClientLedgerEntry,
  WeekDayKey,
  WEEK_DAYS_CONFIG,
  formatSignedAmount,
} from '../types';
import { downloadClientSheetPdf, shareClientSheetOnWhatsApp } from '../utils/clientPrintPdf';
import { Printer, Download, X } from 'lucide-react';

interface ClientPrintModalProps {
  isOpen: boolean;
  clients: ClientLedgerEntry[];
  activeDay: WeekDayKey;
  isPreviewOnly?: boolean;
  onRequestSaveAndLock?: () => void;
  onClose: () => void;
}

const HINDI_DAY_ONLY: Record<WeekDayKey, string> = {
  mon: 'सोमवार',
  tue: 'मंगलवार',
  wed: 'बुधवार',
  thu: 'गुरुवार',
  fri: 'शुक्रवार',
  sat: 'शनिवार',
};

function formatDDMMYYYY(timestamp: number): string {
  const d = new Date(timestamp);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

interface SheetContentProps {
  hindiDayLabel: string;
  dateFormatted: string;
  plusList: { id: string; name: string; amount: number }[];
  minusList: { id: string; name: string; amount: number }[];
  netFinalAmount: number;
  isPrintPortal?: boolean;
}

const SheetContent: React.FC<SheetContentProps> = ({
  hindiDayLabel,
  dateFormatted,
  plusList,
  minusList,
  netFinalAmount,
  isPrintPortal = false,
}) => {
  const nameColClass = isPrintPortal
    ? 'py-[3px] pr-3 font-medium align-baseline max-w-[175px] truncate'
    : 'py-[3px] pr-2 font-medium align-baseline max-w-[92px] sm:max-w-[140px] truncate';

  const tableTextClass = isPrintPortal
    ? 'w-full border-collapse text-[13px] text-black'
    : 'w-full border-collapse text-[11px] sm:text-xs text-black';

  const maxRows = Math.max(plusList.length, minusList.length);

  return (
    <div
      className={
        isPrintPortal
          ? 'bg-white px-4 py-3 text-black w-full'
          : 'bg-white px-3 py-4 sm:px-6 sm:py-5 shadow-xs rounded-lg'
      }
    >
      {/* Top Header Row: शुभ | Ganesha Image | लाभ */}
      <div className="flex items-start justify-between px-0.5">
        <span
          className={
            isPrintPortal
              ? 'text-xl font-extrabold text-red-600 leading-none pt-1'
              : 'text-base sm:text-lg font-extrabold text-red-600 leading-none pt-1'
          }
        >
          शुभ
        </span>

        <div className="flex flex-col items-center">
          {/* Ganesha Illustration cropped cleanly from attached asset */}
          <div className="w-[58px] h-[49px] relative overflow-hidden mx-auto">
            <img
              src="/assets/aistudio/Devotional_Ganesha_Calendar_Page__1__545da21c.png"
              alt="Shree Ganesh"
              loading="eager"
              decoding="sync"
              className="absolute w-[430px] max-w-none h-auto left-1/2 -translate-x-1/2 -top-[4px] pointer-events-none select-none"
            />
          </div>
          <p
            className={
              isPrintPortal
                ? 'text-sm font-extrabold text-red-600 mt-1 text-center'
                : 'text-xs sm:text-sm font-extrabold text-red-600 mt-1 text-center'
            }
          >
            ॥ श्री गणेशाय नमः ॥
          </p>
          <p
            className={
              isPrintPortal
                ? 'text-sm font-extrabold text-blue-900 mt-0.5 text-center'
                : 'text-xs sm:text-sm font-extrabold text-blue-900 mt-0.5 text-center'
            }
          >
            {hindiDayLabel}&nbsp;&nbsp;|&nbsp;&nbsp;{dateFormatted}
          </p>
        </div>

        <span
          className={
            isPrintPortal
              ? 'text-xl font-extrabold text-red-600 leading-none pt-1'
              : 'text-base sm:text-lg font-extrabold text-red-600 leading-none pt-1'
          }
        >
          लाभ
        </span>
      </div>

      {/* Unified Two-Column Client Table: Both Left (+) and Right (-) finish before श्री appears below */}
      <div className="mt-6 text-black">
        <table className={tableTextClass}>
          <tbody>
            {Array.from({ length: maxRows }, (_, idx) => {
              const leftItem = plusList[idx];
              const rightItem = minusList[idx];

              return (
                <tr key={idx}>
                  {/* LEFT SIDE (+) */}
                  <td className="py-[3px] pr-1.5 font-mono text-slate-600 align-baseline whitespace-nowrap">
                    {leftItem ? `${idx + 1}.` : ''}
                  </td>
                  <td className={nameColClass}>{leftItem ? leftItem.name : ''}</td>
                  <td className="py-[3px] font-mono font-semibold text-right tabular-nums align-baseline whitespace-nowrap">
                    {leftItem
                      ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(
                          Math.abs(leftItem.amount)
                        )
                      : ''}
                  </td>

                  {/* CENTER GAP */}
                  <td className="w-full min-w-[14px]" />

                  {/* RIGHT SIDE (-) */}
                  <td className="py-[3px] pr-1.5 font-mono text-slate-600 align-baseline whitespace-nowrap">
                    {rightItem ? `${idx + 1}.` : ''}
                  </td>
                  <td className={nameColClass}>{rightItem ? rightItem.name : ''}</td>
                  <td className="py-[3px] font-mono font-semibold text-right tabular-nums align-baseline whitespace-nowrap">
                    {rightItem
                      ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(
                          Math.abs(rightItem.amount)
                        )
                      : ''}
                  </td>
                </tr>
              );
            })}

            {/* Double vertical gap below whichever side has the last client row */}
            {(plusList.length > 0 || minusList.length > 0) && (
              <tr aria-hidden="true">
                <td colSpan={7} className="h-7" />
              </tr>
            )}

            {/* Final श्री Net Balance placed AFTER both Left & Right lists end (+ on Right side, - on Left side) */}
            {netFinalAmount > 0 && (
              <tr>
                <td colSpan={5} />
                <td className="pr-2 text-base sm:text-lg font-extrabold text-red-600 align-baseline">
                  श्री
                </td>
                <td className="font-mono font-extrabold text-sm sm:text-base text-emerald-700 text-right tabular-nums align-baseline whitespace-nowrap">
                  {formatSignedAmount(netFinalAmount)}
                </td>
              </tr>
            )}

            {netFinalAmount < 0 && (
              <tr>
                <td />
                <td className="pr-2 text-base sm:text-lg font-extrabold text-red-600 align-baseline">
                  श्री
                </td>
                <td className="font-mono font-extrabold text-sm sm:text-base text-red-600 text-right tabular-nums align-baseline whitespace-nowrap">
                  {formatSignedAmount(netFinalAmount)}
                </td>
                <td colSpan={4} />
              </tr>
            )}

            {netFinalAmount === 0 && (plusList.length > 0 || minusList.length > 0) && (
              <tr>
                <td />
                <td className="pr-2 text-base sm:text-lg font-extrabold text-red-600 align-baseline">
                  श्री
                </td>
                <td className="font-mono font-extrabold text-sm sm:text-base text-black text-right tabular-nums align-baseline whitespace-nowrap">
                  0
                </td>
                <td colSpan={4} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ClientPrintModal: React.FC<ClientPrintModalProps> = ({
  isOpen,
  clients,
  activeDay,
  isPreviewOnly = false,
  onRequestSaveAndLock,
  onClose,
}) => {
  const hindiDayLabel = HINDI_DAY_ONLY[activeDay] || 'सोमवार';
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState(false);
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(() => Date.now());

  useEffect(() => {
    if (isOpen) {
      setCurrentTimestamp(Date.now());
    } else {
      setPrintNotice(null);
    }
  }, [isOpen]);

  // Compute cumulative running total for each client from Monday up to activeDay (inclusive)
  const { plusList, minusList, netFinalAmount } = useMemo(() => {
    const plus: { id: string; name: string; amount: number }[] = [];
    const minus: { id: string; name: string; amount: number }[] = [];
    let plusSum = 0;
    let minusAbsSum = 0;

    const activeIdx = WEEK_DAYS_CONFIG.findIndex((d) => d.key === activeDay);
    const daysUpToActive =
      activeIdx >= 0 ? WEEK_DAYS_CONFIG.slice(0, activeIdx + 1) : [WEEK_DAYS_CONFIG[0]];

    clients.forEach((client) => {
      let cumulativeVal = 0;
      daysUpToActive.forEach((d) => {
        const dayVal = client.days[d.key];
        if (typeof dayVal === 'number' && !isNaN(dayVal)) {
          cumulativeVal += dayVal;
        }
      });

      if (cumulativeVal > 0) {
        plus.push({ id: client.id, name: client.name, amount: cumulativeVal });
        plusSum += cumulativeVal;
      } else if (cumulativeVal < 0) {
        minus.push({ id: client.id, name: client.name, amount: cumulativeVal });
        minusAbsSum += Math.abs(cumulativeVal);
      }
    });

    const net = plusSum - minusAbsSum;

    return {
      plusList: plus,
      minusList: minus,
      netFinalAmount: net,
    };
  }, [clients, activeDay]);

  if (!isOpen) return null;

  const todayFormatted = formatDDMMYYYY(currentTimestamp);
  const dayEngLabel = WEEK_DAYS_CONFIG.find((d) => d.key === activeDay)?.full || 'Monday';

  const buildFreshPdfPayload = () => {
    const liveDateFormatted = formatDDMMYYYY(Date.now());
    setCurrentTimestamp(Date.now());
    const safeDateStr = liveDateFormatted.replace(/\//g, '-');
    return {
      hindiDayLabel,
      dateFormatted: liveDateFormatted,
      plusList,
      minusList,
      netFinalAmount,
      fileName: `Client_Sheet_${dayEngLabel}_${safeDateStr}.pdf`,
    };
  };

  const triggerPdfDownload = async (fallbackNote?: string) => {
    setIsGeneratingPdf(true);
    try {
      await downloadClientSheetPdf(buildFreshPdfPayload());
      setPrintNotice(
        fallbackNote || 'PDF downloaded! Check your mobile File Manager / Downloads folder.'
      );
    } catch {
      setPrintNotice('Could not generate PDF. Please open the app in Chrome/Safari to print.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleWhatsAppShare = async () => {
    setPrintNotice(null);
    setIsSharingWhatsApp(true);
    try {
      const outcome = await shareClientSheetOnWhatsApp(buildFreshPdfPayload());
      if (outcome === 'shared-file') {
        setPrintNotice('Shared PDF slip directly via Share Sheet.');
      } else if (outcome === 'shared-text') {
        setPrintNotice('Shared ledger summary & PDF download link.');
      } else if (outcome === 'whatsapp-link') {
        setPrintNotice('Opening WhatsApp to share sheet...');
      }
    } catch {
      setPrintNotice('Could not open WhatsApp share. Try downloading PDF and sharing from File Manager.');
    } finally {
      setIsSharingWhatsApp(false);
    }
  };

  const handlePrint = () => {
    setPrintNotice(null);
    let printTriggered = false;
    const markTriggered = () => {
      printTriggered = true;
    };
    window.addEventListener('beforeprint', markTriggered);
    window.addEventListener('afterprint', markTriggered);
    const startedAt = Date.now();

    try {
      window.print();
    } catch {
      // Fall through to PDF fallback below
    }

    const elapsed = Date.now() - startedAt;
    const isInPrintMedia =
      typeof window.matchMedia === 'function' && window.matchMedia('print').matches;

    setTimeout(() => {
      window.removeEventListener('beforeprint', markTriggered);
      window.removeEventListener('afterprint', markTriggered);
      // If mobile webview / iframe blocked window.print(), download PDF to File Manager automatically
      if (!printTriggered && !isInPrintMedia && elapsed < 150) {
        triggerPdfDownload(
          'Direct print dialog unavailable in this view — PDF downloaded to File Manager / Downloads!'
        );
      }
    }, 350);
  };

  return (
    <>
      <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-tag-pop overflow-y-auto">
        <div
          className="w-full max-w-md sm:max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94dvh]"
          role="dialog"
          aria-modal="true"
          aria-label="Print Client Sheet"
        >
          {/* Top Non-Printable Controls */}
          <div className="px-2.5 sm:px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-red-50 text-red-600 border border-red-200 flex items-center justify-center shrink-0">
                <Printer className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                {hindiDayLabel}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPreviewOnly ? (
                <>
                  {onRequestSaveAndLock && (
                    <button
                      type="button"
                      onClick={onRequestSaveAndLock}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[11px] font-bold rounded-xl shadow-xs transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Save &amp; Print</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    disabled={isSharingWhatsApp}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#25D366] hover:bg-[#1ebe5d] active:scale-95 disabled:opacity-60 text-white text-[11px] font-bold rounded-xl shadow-xs transition cursor-pointer"
                    title="Share on WhatsApp"
                    aria-label="Share on WhatsApp"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
                    </svg>
                    <span className="hidden xs:inline sm:inline">
                      {isSharingWhatsApp ? '...' : 'Share'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerPdfDownload()}
                    disabled={isGeneratingPdf}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 active:scale-95 disabled:opacity-60 text-white text-[11px] font-bold rounded-xl shadow-xs transition cursor-pointer"
                    title="Download PDF to File Manager"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isGeneratingPdf ? '...' : 'PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-[11px] font-bold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {isPreviewOnly && (
            <div className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] font-semibold">
              Preview Mode — Save &amp; Lock record to enable Print, PDF &amp; WhatsApp Share.
            </div>
          )}

          {printNotice && (
            <div className="px-3.5 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-[11px] font-semibold">
              {printNotice}
            </div>
          )}

          {/* Clean Plain White Printable Sheet Preview */}
          <div className="p-2 sm:p-4 overflow-y-auto flex-1 bg-slate-100/60">
            <div id="client-print-sheet">
              <SheetContent
                hindiDayLabel={hindiDayLabel}
                dateFormatted={todayFormatted}
                plusList={plusList}
                minusList={minusList}
                netFinalAmount={netFinalAmount}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Portal directly to document.body so @media print prints full A4 page with zero modal clipping */}
      {createPortal(
        <div id="client-print-portal">
          <SheetContent
            hindiDayLabel={hindiDayLabel}
            dateFormatted={todayFormatted}
            plusList={plusList}
            minusList={minusList}
            netFinalAmount={netFinalAmount}
            isPrintPortal={true}
          />
        </div>,
        document.body
      )}
    </>
  );
};
