import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Globe2,
  Layers,
  PenLine,
  Radar,
  Sparkles,
  TrendingUp,
  Users,
  Webhook,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGlobalReach } from '../context/GlobalReachContext';
import { PIPELINE_STAGES } from '../data/seedBuyers';

interface DashboardOverviewViewProps {
  onOpenNewBuyer: () => void;
}

const CHART_PALETTE = [
  '#635BFF',
  '#53B9F5',
  '#70DCC0',
  '#B9A5FF',
  '#818CF8',
  '#34D399',
];

export const DashboardOverviewView: React.FC<DashboardOverviewViewProps> = ({
  onOpenNewBuyer,
}) => {
  const {
    buyers,
    opportunities,
    tasks,
    activityLogs,
    metrics,
    setActiveView,
    loadSampleStarterPack,
  } = useGlobalReach();

  const [loadingSamples, setLoadingSamples] = useState(false);

  const countryChartData = useMemo(() => {
    const map = new Map<string, { country: string; buyers: number; demand: number }>();
    for (const b of buyers) {
      const key = b.country || 'Unknown';
      const cur = map.get(key) ?? { country: key, buyers: 0, demand: 0 };
      cur.buyers += 1;
      cur.demand += b.annualDemand || 0;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => b.demand - a.demand)
      .slice(0, 7);
  }, [buyers]);

  const stageChartData = useMemo(() => {
    return PIPELINE_STAGES.map((stage) => ({
      stage,
      count: buyers.filter((b) => b.stage === stage).length,
    }));
  }, [buyers]);

  const sectorChartData = useMemo(() => {
    const map = new Map<string, { sector: string; buyers: number; demand: number }>();
    for (const b of buyers) {
      const cur = map.get(b.sector) ?? { sector: b.sector, buyers: 0, demand: 0 };
      cur.buyers += 1;
      cur.demand += b.annualDemand || 0;
      map.set(b.sector, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.buyers - a.buyers);
  }, [buyers]);

  const upcomingFollowUps = useMemo(() => {
    return buyers
      .filter((b) => b.followUpDate)
      .sort((a, b) => (a.followUpDate || '').localeCompare(b.followUpDate || ''))
      .slice(0, 5);
  }, [buyers]);

  const openTasks = useMemo(() => {
    return tasks.filter((t) => t.status !== 'Completed').slice(0, 5);
  }, [tasks]);

  const kpiCards = [
    {
      label: 'Total Buyers',
      value: metrics.totalBuyers,
      sub: `${metrics.totalAnnualDemand.toLocaleString()} annual positions`,
      icon: Users,
      accent: 'text-[#635BFF] bg-[#635BFF]/10',
    },
    {
      label: 'Total Countries',
      value: metrics.totalCountries,
      sub: 'Distinct destination markets',
      icon: Globe2,
      accent: 'text-[#0284C7] bg-[#53B9F5]/15',
    },
    {
      label: 'Total Industries',
      value: metrics.totalIndustries,
      sub: 'Active buyer sectors',
      icon: Layers,
      accent: 'text-violet-700 bg-[#B9A5FF]/25',
    },
    {
      label: 'Total Opportunities',
      value: metrics.totalOpportunities,
      sub: `${metrics.highPriorityOpportunities} high / critical priority`,
      icon: Radar,
      accent: 'text-emerald-700 bg-[#70DCC0]/25',
    },
    {
      label: 'Active Leads',
      value: metrics.activeLeads,
      sub: `${metrics.convertedLeads} converted (${metrics.conversionRate}%)`,
      icon: TrendingUp,
      accent: 'text-[#635BFF] bg-[#635BFF]/10',
    },
    {
      label: 'Pending Follow-Ups',
      value: metrics.pendingFollowUps,
      sub: `${metrics.completedTasks} tasks completed`,
      icon: CalendarClock,
      accent: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'Research Collections',
      value: metrics.researchCollectionsCount,
      sub: `${metrics.researchNotesCount} saved research briefs`,
      icon: FolderKanban,
      accent: 'text-[#0284C7] bg-[#53B9F5]/15',
    },
    {
      label: 'Recent Exports',
      value: metrics.recentExportsCount,
      sub: `API ${metrics.apiCount} · Manual ${metrics.manualCount}`,
      icon: FileSpreadsheet,
      accent: 'text-emerald-700 bg-[#70DCC0]/25',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Empty Workspace Onboarding Helper */}
      {buyers.length === 0 && opportunities.length === 0 && (
        <div className="bg-gradient-to-r from-[#635BFF] via-[#5968FF] to-[#53B9F5] rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-[#635BFF]/20">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 text-xs font-semibold">
              <Sparkles size={14} />
              Clean Private Workspace
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Your GLOBALREACH database is ready for your real buyers.
            </h2>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Every metric on this dashboard updates automatically from your persisted cloud records. Add your own international buyers manually, sync via API Export, or load the clearly labeled sample starter pack to explore all connected analytics immediately.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={loadingSamples}
                onClick={async () => {
                  setLoadingSamples(true);
                  try {
                    await loadSampleStarterPack();
                  } finally {
                    setLoadingSamples(false);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#252447] text-xs font-bold hover:bg-indigo-50 disabled:opacity-50"
              >
                <Sparkles size={14} className="text-[#635BFF]" />
                {loadingSamples ? 'Loading Starter Pack...' : 'Load Sample Starter Pack'}
              </button>
              <button
                type="button"
                onClick={onOpenNewBuyer}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 border border-white/30 text-white text-xs font-semibold hover:bg-white/25"
              >
                <PenLine size={14} />
                Add First Buyer
              </button>
              <button
                type="button"
                onClick={() => setActiveView('api-export')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 border border-white/30 text-white text-xs font-semibold hover:bg-white/25"
              >
                <Webhook size={14} />
                Open API Export
              </button>
              <button
                type="button"
                onClick={() => setActiveView('market-intelligence')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 border border-white/30 text-white text-xs font-semibold hover:bg-white/25"
              >
                <Compass size={14} />
                Market Intelligence
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic KPI Grid */}
      <section
        aria-label="Live Workspace Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    {card.label}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold text-[#252447] font-mono tabular-nums">
                    {card.value.toLocaleString()}
                  </div>
                </div>
                <div className={`p-2.5 rounded-xl ${card.accent}`}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="mt-2 text-xs text-slate-500">{card.sub}</div>
            </div>
          );
        })}
      </section>

      {/* Quick Navigation Actions */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Buyer Discovery', view: 'discovery' as const, icon: Compass },
          { label: 'API Export', view: 'api-export' as const, icon: Webhook },
          { label: 'Manual Entry', view: 'manual-entry' as const, icon: PenLine },
          { label: 'Buyer Database', view: 'database' as const, icon: Database },
          { label: 'Opportunity Radar', view: 'opportunity-radar' as const, icon: Radar },
          { label: 'Export Center', view: 'export-history' as const, icon: FileSpreadsheet },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <button
              key={q.view}
              type="button"
              onClick={() => setActiveView(q.view)}
              className="bg-white border border-indigo-100 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-[#252447] hover:border-[#635BFF] hover:text-[#635BFF] transition-colors shadow-xs"
            >
              <span className="flex items-center gap-2 truncate">
                <Icon size={15} className="text-[#635BFF] shrink-0" />
                <span className="truncate">{q.label}</span>
              </span>
              <ArrowRight size={13} className="shrink-0 opacity-60" />
            </button>
          );
        })}
      </section>

      {/* Live Recharts Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Countries Chart */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#252447]">
                Hiring Demand by Country
              </h3>
              <p className="text-xs text-slate-500">
                Calculated from annual demand across your saved buyers
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('market-intelligence')}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Compare Markets
            </button>
          </div>
          {countryChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400 border border-dashed border-indigo-100 rounded-xl">
              Add buyer records to plot country hiring demand.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countryChartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E4FF" />
                  <XAxis dataKey="country" tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E0E7FF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="demand" name="Annual Roles" radius={[6, 6, 0, 0]}>
                    {countryChartData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Pipeline Stage Distribution */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#252447]">
                Lead Pipeline Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Current buyer distribution from New to Converted
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('performance-intelligence')}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Conversion Funnel
            </button>
          </div>
          {buyers.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400 border border-dashed border-indigo-100 rounded-xl">
              No buyer stages tracked yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageChartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E4FF" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E0E7FF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Buyers" fill="#635BFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Row: Sectors + Follow-ups + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Industry Sector Mix */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#252447]">
              Industry Sectors
            </h3>
            <Building2 size={16} className="text-[#635BFF]" />
          </div>
          {sectorChartData.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Sector distribution will calculate automatically as buyers are added.
            </p>
          ) : (
            <div className="space-y-3">
              {sectorChartData.map((item) => {
                const pct =
                  metrics.totalBuyers > 0
                    ? Math.round((item.buyers / metrics.totalBuyers) * 100)
                    : 0;
                return (
                  <div key={item.sector} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#252447] truncate">
                        {item.sector}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {item.buyers} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3F1FF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#635BFF] to-[#53B9F5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Follow-Ups & Tasks */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#252447]">
              Follow-Ups & Open Tasks
            </h3>
            <button
              type="button"
              onClick={() => setActiveView('workflow-automation')}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Manage Tasks
            </button>
          </div>

          {openTasks.length === 0 && upcomingFollowUps.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No pending follow-up tasks or scheduled buyer check-ins.
            </p>
          ) : (
            <div className="space-y-2.5">
              {openTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-xl bg-[#F5F4FF] border border-indigo-100 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#252447] truncate">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t.isAutomated ? 'Automated Rule Task · ' : ''}
                      Due {t.dueDate || 'Unscheduled'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white text-[#635BFF] border border-indigo-100 shrink-0">
                    {t.priority}
                  </span>
                </div>
              ))}
              {upcomingFollowUps.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveView('database')}
                  className="w-full text-left p-2.5 rounded-xl bg-white border border-indigo-100 hover:border-[#635BFF] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#252447] truncate">
                      {b.companyName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {b.country} · {b.stage}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#0284C7] shrink-0">
                    {b.followUpDate}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity Feed */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#252447]">
              Recent Activity History
            </h3>
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Full Audit Log
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Actions across buyers, exports, opportunities, and workflows appear here.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {activityLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2.5 text-xs pb-2.5 border-b border-indigo-50 last:border-0"
                >
                  <CheckCircle2
                    size={14}
                    className="text-[#70DCC0] shrink-0 mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-[#252447]">
                      {log.summary}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {log.module} · {log.createdAt.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
