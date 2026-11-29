import React, { useMemo, useState } from 'react';
import {
  Activity,
  FileDown,
  FileSpreadsheet,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PIPELINE_STAGES, REGIONS, SECTORS } from '../data/seedBuyers';
import { CustomKpiMetricType } from '../types/platform';
import {
  ALL_EXCEL_COLUMNS,
  exportPerformanceReportPdf,
} from '../utils/excelExport';
import { useGlobalReach } from '../context/GlobalReachContext';

const KPI_TYPES: { value: CustomKpiMetricType; label: string }[] = [
  { value: 'BUYER_COUNT', label: 'Saved Buyers Count' },
  { value: 'ANNUAL_DEMAND', label: 'Annual Hiring Demand' },
  { value: 'OPPORTUNITY_COUNT', label: 'Active Opportunities' },
  { value: 'CONVERSION_RATE', label: 'Conversion Rate (%)' },
  { value: 'TASK_COMPLETION', label: 'Task Completion Rate (%)' },
];

export const PerformanceIntelligenceView: React.FC = () => {
  const {
    buyers,
    opportunities,
    tasks,
    customKpis,
    metrics,
    createCustomKpi,
    deleteCustomKpi,
    runExport,
    recordExternalExport,
  } = useGlobalReach();

  const [kpiName, setKpiName] = useState('');
  const [metricType, setMetricType] =
    useState<CustomKpiMetricType>('BUYER_COUNT');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterSector, setFilterSector] = useState('All');
  const [targetValue, setTargetValue] = useState(10);
  const [savingKpi, setSavingKpi] = useState(false);

  const funnelData = useMemo(() => {
    return PIPELINE_STAGES.map((stage) => {
      const subset = buyers.filter((b) => b.stage === stage);
      return {
        stage,
        buyers: subset.length,
        demand: subset.reduce((s, b) => s + b.annualDemand, 0),
      };
    });
  }, [buyers]);

  const countryPerformance = useMemo(() => {
    const map = new Map<
      string,
      { country: string; buyers: number; converted: number; demand: number }
    >();
    for (const b of buyers) {
      const cur = map.get(b.country) ?? {
        country: b.country,
        buyers: 0,
        converted: 0,
        demand: 0,
      };
      cur.buyers += 1;
      cur.demand += b.annualDemand;
      if (b.stage === 'Converted') cur.converted += 1;
      map.set(b.country, cur);
    }
    return Array.from(map.values())
      .map((row) => ({
        ...row,
        conversionPct:
          row.buyers > 0 ? Math.round((row.converted / row.buyers) * 100) : 0,
      }))
      .sort((a, b) => b.demand - a.demand);
  }, [buyers]);

  const evaluateKpi = (
    type: CustomKpiMetricType,
    region: string,
    sector: string,
  ): number => {
    const filteredBuyers = buyers.filter(
      (b) =>
        (region === 'All' || b.region === region) &&
        (sector === 'All' || b.sector === sector),
    );
    switch (type) {
      case 'BUYER_COUNT':
        return filteredBuyers.length;
      case 'ANNUAL_DEMAND':
        return filteredBuyers.reduce((s, b) => s + b.annualDemand, 0);
      case 'OPPORTUNITY_COUNT':
        return opportunities.filter(
          (o) =>
            o.status !== 'Archived' &&
            (sector === 'All' || o.industry === sector),
        ).length;
      case 'CONVERSION_RATE': {
        if (filteredBuyers.length === 0) return 0;
        const conv = filteredBuyers.filter((b) => b.stage === 'Converted').length;
        return Math.round((conv / filteredBuyers.length) * 100);
      }
      case 'TASK_COMPLETION': {
        if (tasks.length === 0) return 0;
        const done = tasks.filter((t) => t.status === 'Completed').length;
        return Math.round((done / tasks.length) * 100);
      }
      default:
        return 0;
    }
  };

  const handleCreateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kpiName.trim()) return;
    setSavingKpi(true);
    try {
      await createCustomKpi({
        name: kpiName.trim(),
        metricType,
        filterRegion,
        filterSector,
        targetValue: Math.max(1, targetValue),
      });
      setKpiName('');
    } finally {
      setSavingKpi(false);
    }
  };

  const handleDownloadPdf = async () => {
    const filename = exportPerformanceReportPdf({
      title: 'Business Performance & Conversion Intelligence Report',
      subtitle: `${metrics.totalBuyers} Buyers · ${metrics.conversionRate}% Conversion Rate`,
      baseFilename: 'globalreach-performance-report',
      sections: [
        {
          heading: '1. Live Workspace KPIs',
          lines: [
            `Total Buyers: ${metrics.totalBuyers} | Annual Demand: ${metrics.totalAnnualDemand.toLocaleString()} roles`,
            `Converted Leads: ${metrics.convertedLeads} (${metrics.conversionRate}%) | Active Leads: ${metrics.activeLeads}`,
            `Open Opportunities: ${metrics.totalOpportunities} (${metrics.highPriorityOpportunities} High/Critical)`,
            `Tasks Completed: ${metrics.completedTasks} | Pending Tasks: ${metrics.pendingFollowUps}`,
          ],
        },
        {
          heading: '2. Country Conversion Performance',
          lines: countryPerformance.length
            ? countryPerformance.map(
                (r) =>
                  `${r.country}: ${r.buyers} buyers, ${r.converted} converted (${r.conversionPct}%), ${r.demand.toLocaleString()} annual roles`,
              )
            : ['No buyer records saved yet.'],
        },
      ],
    });
    await recordExternalExport({
      filename,
      format: 'pdf',
      recordCount: buyers.length,
      columnCount: 5,
      scopeLabel: 'Performance Intelligence Report',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="bg-white rounded-2xl border border-indigo-100 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Activity size={18} className="text-[#635BFF]" />
          <div>
            <h2 className="text-sm font-bold text-[#252447]">
              Live Conversion & Performance Analytics
            </h2>
            <p className="text-xs text-slate-500">
              All metrics and custom KPI formulas evaluate directly from persisted MongoDB workspace records.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={buyers.length === 0}
            onClick={() =>
              runExport(
                buyers,
                ALL_EXCEL_COLUMNS,
                'xlsx',
                true,
                'Performance Export',
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F1FF] text-[#252447] text-xs font-semibold hover:bg-[#E9E4FF] disabled:opacity-40"
          >
            <FileSpreadsheet size={14} className="text-[#635BFF]" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#252447] text-white text-xs font-semibold hover:bg-[#1B1752]"
          >
            <FileDown size={14} />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Funnel & Country Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#252447]">
            Lead Conversion Funnel
          </h3>
          {buyers.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400 border border-dashed border-indigo-100 rounded-xl">
              Add buyers to measure funnel conversion across stages.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E4FF" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="buyers" name="Buyers" fill="#635BFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#252447]">
            Country Yield Breakdown
          </h3>
          {countryPerformance.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No country performance data yet.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-indigo-100 text-slate-500">
                    <th className="py-2 px-2">Country</th>
                    <th className="py-2 px-2 text-right">Buyers</th>
                    <th className="py-2 px-2 text-right">Converted</th>
                    <th className="py-2 px-2 text-right">Conv. Rate</th>
                    <th className="py-2 px-2 text-right">Demand</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50">
                  {countryPerformance.map((row) => (
                    <tr key={row.country}>
                      <td className="py-2 px-2 font-semibold text-[#252447]">
                        {row.country}
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {row.buyers}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-emerald-700">
                        {row.converted}
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {row.conversionPct}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-semibold">
                        {row.demand.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Custom KPI Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreateKpi}
          className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
        >
          <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
            <Target size={16} className="text-[#635BFF]" />
            Custom KPI Builder
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              KPI Label *
            </label>
            <input
              type="text"
              value={kpiName}
              onChange={(e) => setKpiName(e.target.value)}
              placeholder="e.g. Middle East Healthcare Demand"
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Metric Calculation
            </label>
            <select
              value={metricType}
              onChange={(e) =>
                setMetricType(e.target.value as CustomKpiMetricType)
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              {KPI_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Region Filter
              </label>
              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="All">All Regions</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Sector Filter
              </label>
              <select
                value={filterSector}
                onChange={(e) => setFilterSector(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="All">All Sectors</option>
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Target Goal
            </label>
            <input
              type="number"
              min={1}
              value={targetValue}
              onChange={(e) => setTargetValue(Number(e.target.value) || 1)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={savingKpi || !kpiName.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
          >
            <Plus size={14} />
            {savingKpi ? 'Creating...' : 'Create Custom KPI'}
          </button>
        </form>

        <section className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#252447]">
            Active Custom KPIs ({customKpis.length})
          </h3>
          {customKpis.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Create custom KPIs to track region-specific demand, conversion rates, or task execution targets in real time.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {customKpis.map((kpi) => {
                const actual = evaluateKpi(
                  kpi.metricType,
                  kpi.filterRegion,
                  kpi.filterSector,
                );
                const pct =
                  kpi.targetValue > 0
                    ? Math.min(100, Math.round((actual / kpi.targetValue) * 100))
                    : 0;
                const isPct =
                  kpi.metricType === 'CONVERSION_RATE' ||
                  kpi.metricType === 'TASK_COMPLETION';
                return (
                  <div
                    key={kpi.id}
                    className="p-4 rounded-xl bg-[#F5F4FF] border border-indigo-100 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#252447]">
                          {kpi.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {kpi.filterRegion} · {kpi.filterSector}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCustomKpi(kpi.id)}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Remove KPI"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xl font-bold text-[#635BFF] tabular-nums">
                        {actual.toLocaleString()}
                        {isPct ? '%' : ''}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        Target {kpi.targetValue.toLocaleString()}
                        {isPct ? '%' : ''} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#635BFF] to-[#70DCC0]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
