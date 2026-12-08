/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SavedRecord, formatINR } from '../types';
import { Eye, Trash2, Search, Download, History, Award } from 'lucide-react';

interface SavedRecordsTableProps {
  records: SavedRecord[];
  onViewDetails: (record: SavedRecord) => void;
  onDeleteRecord: (record: SavedRecord) => void;
  onClearAllRecords?: () => void;
}

export const SavedRecordsTable: React.FC<SavedRecordsTableProps> = ({
  records,
  onViewDetails,
  onDeleteRecord,
  onClearAllRecords,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredRecords = records.filter((r) => {
    const term = searchTerm.toLowerCase();
    return (
      r.title.toLowerCase().includes(term) ||
      r.resultDigit.toString().includes(term) ||
      r.dateFormatted.toLowerCase().includes(term)
    );
  });

  const exportCSV = () => {
    if (records.length === 0) return;
    const headers = ['Title', 'Result', 'Grand Total', 'Total', 'Lose', 'Date'];
    const rows = records.map((r) => [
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
    link.setAttribute('download', `digit_ledger_records_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Header and Filter Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" />
              Saved Records
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
              {records.length} {records.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Historical records retain their exact digit totals, Total, and Lose figures.
          </p>
        </div>

        {/* Search & Export Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search records..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white w-40 sm:w-52"
            />
          </div>

          {records.length > 0 && (
            <button
              onClick={exportCSV}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer border border-slate-200"
              title="Export records to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-bold text-[11px] tracking-wider">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4 text-center">Result</th>
              <th className="py-3 px-4 text-right">Grand Total</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Lose</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <History className="w-8 h-8 text-slate-300 stroke-1" />
                    <p className="text-sm font-medium text-slate-500">
                      {searchTerm ? 'No matching records found' : 'No records saved yet'}
                    </p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      {searchTerm
                        ? 'Try modifying your search query'
                        : 'Add amounts on the digit board, pick a winning result digit, and click "Save Record".'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-slate-50/70 transition-colors group"
                >
                  {/* Title */}
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    <span className="block max-w-[220px] truncate" title={record.title}>
                      {record.title}
                    </span>
                  </td>

                  {/* Result */}
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-black font-mono text-xs shadow-2xs">
                      {record.resultDigit}
                    </span>
                  </td>

                  {/* Grand Total */}
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800">
                    {formatINR(record.grandTotal)}
                  </td>

                  {/* Total (ALWAYS GREEN) */}
                  <td className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                      {formatINR(record.profit)}
                    </span>
                  </td>

                  {/* Lose (ALWAYS RED) */}
                  <td className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200">
                      {formatINR(record.lose)}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {record.dateFormatted}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetails(record)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer border border-indigo-200"
                        title="View complete digit breakdown and calculations"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
