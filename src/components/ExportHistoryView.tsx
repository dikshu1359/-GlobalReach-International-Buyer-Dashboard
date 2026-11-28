import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, History } from 'lucide-react';
import { BuyerRecord, ExcelColumnKey } from '../types/buyer';
import { ExcelExportView } from './ExcelExportView';
import { useGlobalReach } from '../context/GlobalReachContext';

interface ExportHistoryViewProps {
  allBuyers: BuyerRecord[];
  filteredBuyers: BuyerRecord[];
  selectedBuyers: BuyerRecord[];
}

export const ExportHistoryView: React.FC<ExportHistoryViewProps> = ({
  allBuyers,
  filteredBuyers,
  selectedBuyers,
}) => {
  const { exportHistory, runExport } = useGlobalReach();
  const [formatFilter, setFormatFilter] = useState<'all' | 'xlsx' | 'csv' | 'json' | 'pdf'>('all');

  const filteredHistory = useMemo(() => {
    if (formatFilter === 'all') return exportHistory;
    return exportHistory.filter((item) => item.format === formatFilter);
  }, [exportHistory, formatFilter]);

  return (
    <div className="space-y-6">
      <ExcelExportView
        allBuyers={allBuyers}
        filteredBuyers={filteredBuyers}
        selectedBuyers={selectedBuyers}
        exportHistory={exportHistory}
        onRunExport={(
          records: BuyerRecord[],
          columns: ExcelColumnKey[],
          format: 'xlsx' | 'csv' | 'json',
          includeSummarySheet: boolean,
          scopeLabel: string,
        ) => runExport(records, columns, format, includeSummarySheet, scopeLabel)}
      />

      <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-[#635BFF]" />
            <h3 className="text-sm font-bold text-[#252447]">
              Complete Persisted Export Audit Log ({filteredHistory.length})
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'xlsx', 'csv', 'json', 'pdf'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase ${
                  formatFilter === fmt
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F3F1FF] text-[#252447] hover:bg-[#E9E4FF]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            <FileSpreadsheet size={24} className="mx-auto text-indigo-300 mb-2" />
            No exports recorded for this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-indigo-100 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">Filename</th>
                  <th className="py-2.5 px-3 font-semibold">Format</th>
                  <th className="py-2.5 px-3 font-semibold">Scope</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Records</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Columns</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F5F4FF]/70">
                    <td className="py-2.5 px-3 font-medium text-[#252447]">
                      {item.filename}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-md font-mono uppercase text-[10px] font-bold bg-[#E9E4FF] text-[#635BFF]">
                        {item.format}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.scopeLabel}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {item.recordCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {item.columnCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                      {item.exportedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
