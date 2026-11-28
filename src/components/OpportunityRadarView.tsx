import React, { useMemo, useState } from 'react';
import { Plus, Radar, Trash2, Workflow } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SECTORS } from '../data/seedBuyers';
import {
  OpportunityPriority,
  OpportunitySource,
  OpportunityStatus,
} from '../types/platform';
import { useGlobalReach } from '../context/GlobalReachContext';

const PRIORITIES: OpportunityPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const SOURCES: OpportunitySource[] = [
  'Market Intelligence',
  'API Export',
  'Manual Research',
  'Partner Referral',
];
const STATUSES: OpportunityStatus[] = [
  'Open',
  'Evaluating',
  'Pursuing',
  'Won',
  'Archived',
];

const PRIORITY_STYLE: Record<OpportunityPriority, string> = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-sky-50 text-sky-700',
  High: 'bg-amber-50 text-amber-800',
  Critical: 'bg-rose-50 text-rose-700',
};

export const OpportunityRadarView: React.FC = () => {
  const {
    opportunities,
    buyers,
    workflowRules,
    saveOpportunity,
    updateOpportunityStatus,
    deleteOpportunity,
    setActiveView,
  } = useGlobalReach();

  const [title, setTitle] = useState('');
  const [country, setCountry] = useState('United Arab Emirates');
  const [industry, setIndustry] = useState<string>(SECTORS[0]);
  const [description, setDescription] = useState('');
  const [source, setSource] = useState<OpportunitySource>('Manual Research');
  const [priority, setPriority] = useState<OpportunityPriority>('High');
  const [score, setScore] = useState(82);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  );
  const [relatedBuyerId, setRelatedBuyerId] = useState('');
  const [statusFilter, setStatusFilter] = useState<OpportunityStatus | 'All'>('All');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const autoHighPriorityEnabled = workflowRules.some(
    (r) => r.enabled && r.triggerType === 'HIGH_PRIORITY_OPPORTUNITY',
  );

  const filteredOpps = useMemo(() => {
    if (statusFilter === 'All') return opportunities;
    return opportunities.filter((o) => o.status === statusFilter);
  }, [opportunities, statusFilter]);

  const byCountryChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of opportunities) {
      if (o.status === 'Archived') continue;
      map.set(o.country, (map.get(o.country) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([c, count]) => ({ country: c, count }));
  }, [opportunities]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !country.trim()) {
      setError('Opportunity title and target country are required.');
      return;
    }
    const linkedBuyer = buyers.find((b) => b.id === relatedBuyerId);
    setSaving(true);
    try {
      await saveOpportunity({
        title: title.trim(),
        country: country.trim(),
        industry,
        description: description.trim(),
        source,
        priority,
        score,
        status: 'Open',
        dueDate,
        relatedBuyerId,
        relatedCompanyName: linkedBuyer?.companyName || '',
      });
      setTitle('');
      setDescription('');
      setRelatedBuyerId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save opportunity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Opportunity Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <Radar size={16} className="text-[#635BFF]" />
              Add Opportunity
            </h2>
            {autoHighPriorityEnabled && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E9E4FF] text-[#635BFF] text-[10px] font-semibold">
                <Workflow size={11} />
                Auto-Task Active
              </span>
            )}
          </div>

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Opportunity Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Frankfurt Clinical Nursing Cohort"
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Country *
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Industry
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as OpportunityPriority)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Score (0-100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(Number(e.target.value) || 0)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as OpportunitySource)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link Saved Buyer
              </label>
              <select
                value={relatedBuyerId}
                onChange={(e) => setRelatedBuyerId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="">Optional...</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.companyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Brief / Rationale
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope, hiring volume, or qualification requirements..."
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>

          {(priority === 'High' || priority === 'Critical') &&
            autoHighPriorityEnabled && (
              <div className="text-[11px] text-[#635BFF] bg-[#F3F1FF] px-3 py-2 rounded-xl">
                Creating a {priority}-priority opportunity automatically queues a follow-up task and notification via Workflow Automation.
              </div>
            )}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-50"
          >
            <Plus size={14} />
            {saving ? 'Saving Opportunity...' : 'Save Opportunity'}
          </button>
        </form>

        {/* Opportunities Chart & List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-[#252447]">
                  Active Opportunities by Country
                </h3>
                <p className="text-xs text-slate-500">
                  Live distribution across non-archived radar items
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('workflow-automation')}
                className="text-xs font-semibold text-[#635BFF] hover:underline"
              >
                View Triggered Tasks
              </button>
            </div>
            {byCountryChart.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-400 border border-dashed border-indigo-100 rounded-xl">
                Add opportunities to visualize country concentration.
              </div>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCountryChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E4FF" />
                    <XAxis dataKey="country" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Opportunities" fill="#635BFF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#252447]">
                Opportunity Pipeline ({filteredOpps.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      statusFilter === st
                        ? 'bg-[#635BFF] text-white'
                        : 'bg-[#F3F1FF] text-[#252447] hover:bg-[#E9E4FF]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOpps.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No opportunities in this view yet.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOpps.map((opp) => (
                  <div
                    key={opp.id}
                    className="p-4 rounded-xl border border-indigo-100 hover:border-[#635BFF]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${PRIORITY_STYLE[opp.priority]}`}
                        >
                          {opp.priority}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#635BFF]">
                          Score {opp.score}/100
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {opp.country} · {opp.industry}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#252447]">
                        {opp.title}
                      </div>
                      {opp.description && (
                        <p className="text-xs text-slate-600">
                          {opp.description}
                        </p>
                      )}
                      <div className="text-[11px] text-slate-400">
                        Source: {opp.source}
                        {opp.relatedCompanyName
                          ? ` · Buyer: ${opp.relatedCompanyName}`
                          : ''}
                        {opp.dueDate ? ` · Due ${opp.dueDate}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={opp.status}
                        aria-label={`Status for ${opp.title}`}
                        onChange={(e) =>
                          updateOpportunityStatus(
                            opp.id,
                            e.target.value as OpportunityStatus,
                          )
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteOpportunity(opp.id)}
                        title="Delete opportunity"
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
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
