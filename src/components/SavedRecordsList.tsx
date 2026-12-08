/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { SavedRecord, formatINR } from '../types';
import { Eye, Trash2, Calendar, Filter, RotateCcw, Download, History, Award, X } from 'lucide-react';

interface SavedRecordsListProps {
  records: SavedRecord[];
  onViewDetails: (record: SavedRecord) => void;
  onDeleteRecord: (record: SavedRecord) => void;
  onClearAllRecords?: () => void;
}

export const SavedRecordsList: React.FC<SavedRecordsListProps> = ({
  records,
  onViewDetails,
  onDeleteRecord,
  onClearAllRecords,
}) => {
  // Date filter inputs
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  // Active filter state
  const [appliedFilters, setAppliedFilters] = useState<{ from: string; to: string } | null>(null);
  // Toggle visibility of filter row (collapsed by default to maximize mobile view)
  const [showFilter, setShowFilter] = useState(false);

  const handleApplyFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fromDate && !toDate) {
      setAppliedFilters(null);
      return;
    }
    setAppliedFilters({ from: fromDate, to: toDate });
  };

  const handleResetFilter = () => {
    setFromDate('');
    setToDate('');
    setAppliedFilters(null);
  };

  // Filtered records
  const filteredRecords = useMemo(() => {
    if (!appliedFilters) return records;
    return records.filter((r) => {
      const recDate = r.dateISO;
      if (!recDate) return true;
      if (appliedFilters.from && recDate < appliedFilters.from) {
        return false;
      }
      if (appliedFilters.to && recDate > appliedFilters.to) {
        return false;
      }
      return true;
    });
  }, [records, appliedFilters]);

  const exportCSV = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['Title', 'Result', 'Grand Total', 'Total', 'Lose', 'Date'];
    const rows = filteredRecords.map((r) => [
      `"${r.title.replace(/"/g, '""')}"`,
      r.resultDigit,
      r.grandTotal,
      r.profit,
      r.lose,
      `"${r.dateFormatted}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `records_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Ultra-compact Mobile-optimized Header */}
      <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <History className="w-4 h-4 text-indigo-600 shrink-0" />
          <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">Saved Records</h3>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 shrink-0">
            {filteredRecords.length}
          </span>
        </div>

        {/* Action icons row at the end of the header */}
        <div className="flex items-center gap-1 shrink-0">
          {records.length > 0 && onClearAllRecords && (
            <button
              type="button"
              onClick={onClearAllRecords}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition cursor-pointer border border-rose-200"
              title="Clear all saved records"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Clear All</span>
            </button>
          )}

          {records.length > 0 && (
            <button
              type="button"
              onClick={exportCSV}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer border border-slate-200"
              title="Export CSV"
            >
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">Export</span>
            </button>
          )}

          {/* Filter icon at the very end of the header: toggles filter drawer */}
          <button
            type="button"
            onClick={() => setShowFilter((prev) => !prev)}
            className={`relative inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border select-none ${
              showFilter || appliedFilters
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
            title="Click to open/close date filters"
          >
            <Filter className="w-3 h-3" />
            <span className="text-[11px]">Filter</span>
            {appliedFilters && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 absolute -top-0.5 -right-0.5 ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      {/* Date Filters Section (Collapsible: only opens when clicking Filter icon) */}
      {showFilter && (
        <form
          onSubmit={(e) => {
            handleApplyFilter(e);
            setShowFilter(false);
          }}
          className="p-2 sm:p-2.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs animate-tag-pop"
        >
          <div className="flex items-center gap-2 flex-1">
            <div className="flex items-center gap-1 flex-1">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider shrink-0">
                From:
              </span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-medium text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1 flex-1">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider shrink-0">
                To:
              </span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-medium text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Filter & Reset & Close Buttons */}
          <div className="flex items-center gap-1.5 shrink-0 justify-end">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-2xs transition cursor-pointer"
            >
              <span>Apply</span>
            </button>

            <button
              type="button"
              onClick={handleResetFilter}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs border border-slate-300 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilter(false)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition cursor-pointer"
              title="Close filter panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      )}

      {/* Active Filter Pill Bar (Shown when filter is active and panel is collapsed) */}
      {appliedFilters && !showFilter && (
        <div className="px-3 py-1 bg-indigo-50/70 border-b border-indigo-100 text-[11px] text-indigo-900 flex items-center justify-between">
          <span className="truncate">
            Filter: {appliedFilters.from || 'Start'} → {appliedFilters.to || 'Present'} ({filteredRecords.length} records)
          </span>
          <button
            type="button"
            onClick={handleResetFilter}
            className="text-[11px] font-bold text-indigo-700 underline cursor-pointer shrink-0 ml-2"
          >
            Clear
          </button>
        </div>
      )}

      {/* Content: Mobile Card List on Mobile, Table on Desktop */}
      {filteredRecords.length === 0 ? (
        <div className="py-12 px-4 text-center text-slate-400">
          <History className="w-8 h-8 text-slate-300 mx-auto mb-2 stroke-1" />
          <p className="text-sm font-semibold text-slate-600">
            {appliedFilters ? 'No records match selected date range' : 'No saved records yet'}
          </p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            {appliedFilters
              ? 'Try widening your From/To date filter.'
              : 'Add amounts to the digits, select a result digit, and click "Save Record".'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card View (optimized for small touch screens) */}
          <div className="divide-y divide-slate-100 block sm:hidden">
            {filteredRecords.map((record) => (
              <div key={record.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 tracking-tight">
                      {record.title}
                    </h4>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {record.dateFormatted}
                    </span>
                  </div>

                  {/* Result Digit Pill */}
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] font-bold uppercase text-slate-400">
                      Result
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-black font-mono text-xs flex items-center justify-center shadow-xs">
                      {record.resultDigit}
                    </span>
                  </div>
                </div>

                {/* Amounts Grid */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Grand Total</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(record.grandTotal)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-800 block uppercase font-bold">Total</span>
                    <span className="font-mono font-extrabold text-emerald-700">
                      {formatINR(record.profit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-rose-800 block uppercase font-bold">Lose</span>
                    <span className="font-mono font-extrabold text-rose-700">
                      {formatINR(record.lose)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewDetails(record)}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteRecord(record)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-bold text-[11px] tracking-wider">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-3 text-center">Result</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Lose</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {record.title}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-black font-mono text-xs shadow-2xs">
                        {record.resultDigit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {formatINR(record.grandTotal)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                        {formatINR(record.profit)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200">
                        {formatINR(record.lose)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {record.dateFormatted}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetails(record)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer border border-indigo-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(record)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
