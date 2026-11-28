import React, { useMemo, useState } from 'react';
import { Code2, Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  BuyerRecord,
  ExcelColumnKey,
  ExportHistoryEntry,
} from '../types/buyer';
import {
  ALL_EXCEL_COLUMNS,
  EXCEL_COLUMN_META,
  exportPerformanceReportPdf,
} from '../utils/excelExport';
import { useGlobalReach } from '../context/GlobalReachContext';

interface ExcelExportViewProps {
  allBuyers: BuyerRecord[];
  filteredBuyers: BuyerRecord[];
  selectedBuyers: BuyerRecord[];
  exportHistory: ExportHistoryEntry[];
  onRunExport: (
    records: BuyerRecord[],
    columns: ExcelColumnKey[],
    format: 'xlsx' | 'csv' | 'json',
    includeSummarySheet: boolean,
    scopeLabel: string,
  ) => Promise<void> | void;
}

type ExportScope = 'all' | 'filtered' | 'selected' | 'api' | 'manual';

const ESSENTIAL_COLUMNS: ExcelColumnKey[] = [
  'companyName',
  'country',
  'city',
  'sector',
  'contactName',
  'email',
  'phone',
  'licenseNumber',
  'annualDemand',
  'stage',
  'technique',
  'followUpDate',
];

export const ExcelExportView: React.FC<ExcelExportViewProps> = ({
  allBuyers,
  filteredBuyers,
  selectedBuyers,
  exportHistory,
  onRunExport,
}) => {
  const { recordExternalExport, setActiveNotice } = useGlobalReach();
  const [scope, setScope] = useState<ExportScope>('all');
  const [columns, setColumns] = useState<ExcelColumnKey[]>(ESSENTIAL_COLUMNS);
  const [includeSummarySheet, setIncludeSummarySheet] = useState<boolean>(true);
  const [exporting, setExporting] = useState(false);

  const recordsForScope = useMemo(() => {
    switch (scope) {
      case 'filtered':
        return filteredBuyers;
      case 'selected':
        return selectedBuyers;
      case 'api':
        return allBuyers.filter((b) => b.technique === 'API Export');
      case 'manual':
        return allBuyers.filter((b) => b.technique === 'Manual Export');
      default:
        return allBuyers;
    }
  }, [scope, allBuyers, filteredBuyers, selectedBuyers]);

  const scopeLabelMap: Record<ExportScope, string> = {
    all: 'All Buyers',
    filtered: 'Database Filtered View',
    selected: 'Selected Rows',
    api: 'API Export Records',
    manual: 'Manual Export Records',
  };

  const toggleColumn = (key: ExcelColumnKey) => {
    setColumns((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key],
    );
  };

  const handleExportFormat = async (format: 'xlsx' | 'csv' | 'json') => {
    setExporting(true);
    try {
      await onRunExport(
        recordsForScope,
        columns,
        format,
        includeSummarySheet,
        scopeLabelMap[scope],
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    if (recordsForScope.length === 0) return;
    setExporting(true);
    try {
      const totalDemand = recordsForScope.reduce(
        (sum, b) => sum + b.annualDemand,
        0,
      );
      const filename = exportPerformanceReportPdf({
        title: `Buyer Directory Export (${scopeLabelMap[scope]})`,
        subtitle: `${recordsForScope.length} records · ${totalDemand.toLocaleString()} annual demand`,
        sections: [
          {
            heading: 'Included Buyer Records (Summary)',
            lines: recordsForScope
              .slice(0, 45)
              .map(
                (b, idx) =>
                  `${idx + 1}. ${b.companyName} | ${b.country} | ${b.sector} | ${b.stage} | ${b.annualDemand} roles | ${b.email}`,
              ),
          },
        ],
        baseFilename: 'globalreach-buyers-directory',
      });
      await recordExternalExport({
        filename,
        format: 'pdf',
        recordCount: recordsForScope.length,
        columnCount: columns.length,
        scopeLabel: scopeLabelMap[scope],
      });
      setActiveNotice(`Exported PDF directory report: ${filename}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Configuration Panel */}
        <div className="xl:col-span-5 bg-white border border-indigo-100 rounded-2xl p-5 space-y-5 shadow-xs">
          <div className="pb-4 border-b border-indigo-100">
            <h2 className="text-base font-bold text-[#252447]">
              Multi-Format Export Builder &amp; History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Export organized buyer datasets to Excel (.xlsx), CSV, JSON, or PDF and maintain an audit trail.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              1. Record Scope
            </label>
            <div className="space-y-1.5">
              {(
                [
                  { id: 'all', label: 'All Database Buyers', count: allBuyers.length },
                  {
                    id: 'api',
                    label: 'API Export Technique Only',
                    count: allBuyers.filter((b) => b.technique === 'API Export').length,
                  },
                  {
                    id: 'manual',
                    label: 'Manual Export Technique Only',
                    count: allBuyers.filter((b) => b.technique === 'Manual Export').length,
                  },
                  {
                    id: 'filtered',
                    label: 'Current Database Filters',
                    count: filteredBuyers.length,
                  },
                  {
                    id: 'selected',
                    label: 'Checked Rows in Database',
                    count: selectedBuyers.length,
                  },
                ] as const
              ).map((option) => (
                <label
                  key={option.id}
                  className={`flex items-center justify-between px-3 py-2 border rounded-xl cursor-pointer text-xs transition-colors ${
                    scope === option.id
                      ? 'border-[#635BFF] bg-[#F3F1FF] text-[#252447] font-semibold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="export-scope"
                      checked={scope === option.id}
                      onChange={() => setScope(option.id)}
                      className="text-[#635BFF] focus:ring-[#635BFF]"
                    />
                    {option.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {option.count}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700">
                2. Columns ({columns.length} selected)
              </label>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setColumns(ALL_EXCEL_COLUMNS)}
                  className="text-[#635BFF] hover:text-[#4B44D6] font-semibold"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setColumns(ESSENTIAL_COLUMNS)}
                  className="text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Essential
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {ALL_EXCEL_COLUMNS.map((col) => (
                <label
                  key={col}
                  className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={columns.includes(col)}
                    onChange={() => toggleColumn(col)}
                    className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
                  />
                  <span className="truncate">{EXCEL_COLUMN_META[col].label}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={includeSummarySheet}
              onChange={(e) => setIncludeSummarySheet(e.target.checked)}
              className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
            />
            Include &ldquo;Regional Summary&rdquo; worksheet in .xlsx workbook
          </label>

          <div className="pt-2 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={exporting || recordsForScope.length === 0 || columns.length === 0}
              onClick={() => handleExportFormat('xlsx')}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] disabled:opacity-40 whitespace-nowrap"
            >
              <FileSpreadsheet size={14} />
              Download Excel (.xlsx)
            </button>
            <button
              type="button"
              disabled={exporting || recordsForScope.length === 0 || columns.length === 0}
              onClick={() => handleExportFormat('csv')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#252447] border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] disabled:opacity-40 whitespace-nowrap"
            >
              <Download size={13} />
              CSV
            </button>
            <button
              type="button"
              disabled={exporting || recordsForScope.length === 0 || columns.length === 0}
              onClick={() => handleExportFormat('json')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#252447] border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] disabled:opacity-40 whitespace-nowrap"
            >
              <Code2 size={13} />
              JSON
            </button>
            <button
              type="button"
              disabled={exporting || recordsForScope.length === 0}
              onClick={handleExportPdf}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F766E] bg-[#70DCC0]/20 border border-[#70DCC0]/50 rounded-xl hover:bg-[#70DCC0]/30 disabled:opacity-40 whitespace-nowrap"
            >
              <FileText size={13} />
              Download Summary PDF
            </button>
          </div>
        </div>

        {/* Right: Live Sheet Preview & Export Log */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-indigo-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#252447]">
                  Dataset Preview
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {recordsForScope.length} row{recordsForScope.length === 1 ? '' : 's'} · {columns.length} column{columns.length === 1 ? '' : 's'}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Sheet 1: Buyer Records
              </span>
            </div>

            {recordsForScope.length === 0 || columns.length === 0 ? (
              <div className="py-12 px-6 text-center text-xs text-slate-500">
                Select at least one record and one column to preview spreadsheet output.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-indigo-100 bg-[#F3F1FF]/60 text-slate-600 font-semibold">
                      {columns.map((col) => (
                        <th
                          key={col}
                          className="px-3 py-2 whitespace-nowrap border-r border-slate-100 last:border-r-0"
                        >
                          {EXCEL_COLUMN_META[col].label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recordsForScope.slice(0, 12).map((row) => (
                      <tr key={row.id} className="hover:bg-[#F3F1FF]/40">
                        {columns.map((col) => (
                          <td
                            key={col}
                            className={`px-3 py-2 whitespace-nowrap border-r border-slate-100 last:border-r-0 ${
                              col === 'annualDemand'
                                ? 'font-mono tabular-nums text-right'
                                : col === 'licenseNumber'
                                  ? 'font-mono text-slate-600'
                                  : 'text-[#252447]'
                            }`}
                          >
                            {String(row[col] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-indigo-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#252447]">
                Export History ({exportHistory.length})
              </h3>
              <span className="text-xs text-slate-500">Persisted per workspace</span>
            </div>
            {exportHistory.length === 0 ? (
              <div className="py-8 px-5 text-xs text-slate-500 text-center">
                No exports generated yet. Download an .xlsx, .csv, .json, or .pdf file above to record an audit trail.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {exportHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-[#252447] truncate">
                        {entry.filename}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {entry.format.toUpperCase()} · {entry.scopeLabel} · {entry.recordCount} rows · {entry.columnCount} columns
                      </div>
                    </div>
                    <span className="text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                      {entry.exportedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
