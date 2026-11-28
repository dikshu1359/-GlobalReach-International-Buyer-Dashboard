import React, { useMemo, useState } from 'react';
import {
  Link2,
  MessageSquarePlus,
  Network,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  RelationshipInteractionRecord,
  RelationshipStatus,
  RelationshipType,
} from '../types/platform';
import { useGlobalReach } from '../context/GlobalReachContext';

const REL_TYPES: RelationshipType[] = [
  'Partner',
  'Subsidiary',
  'Supplier',
  'Joint Venture',
  'Client Group',
  'Referral Network',
];
const REL_STATUSES: RelationshipStatus[] = ['Active', 'Developing', 'Dormant'];
const CHANNELS: RelationshipInteractionRecord['channel'][] = [
  'Call',
  'Meeting',
  'Email Note',
  'Briefing',
];

export const RelationshipIntelligenceView: React.FC = () => {
  const {
    buyers,
    relationships,
    interactions,
    createRelationship,
    deleteRelationship,
    logRelationshipInteraction,
    setActiveView,
  } = useGlobalReach();

  const [sourceBuyerId, setSourceBuyerId] = useState('');
  const [targetBuyerId, setTargetBuyerId] = useState('');
  const [relationshipType, setRelationshipType] =
    useState<RelationshipType>('Partner');
  const [strength, setStrength] = useState(4);
  const [status, setStatus] = useState<RelationshipStatus>('Active');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [typeFilter, setTypeFilter] = useState<RelationshipType | 'All'>('All');
  const [minStrength, setMinStrength] = useState(1);
  const [selectedRelId, setSelectedRelId] = useState<string>('');

  const [channel, setChannel] =
    useState<RelationshipInteractionRecord['channel']>('Meeting');
  const [interactionSummary, setInteractionSummary] = useState('');
  const [interactionDate, setInteractionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [loggingInter, setLoggingInter] = useState(false);

  const filteredRels = useMemo(() => {
    return relationships.filter((r) => {
      if (typeFilter !== 'All' && r.relationshipType !== typeFilter) return false;
      if (r.strength < minStrength) return false;
      return true;
    });
  }, [relationships, typeFilter, minStrength]);

  const activeRel = useMemo(
    () =>
      filteredRels.find((r) => r.id === selectedRelId) ?? filteredRels[0] ?? null,
    [filteredRels, selectedRelId],
  );

  const activeInteractions = useMemo(() => {
    if (!activeRel) return [];
    return interactions.filter((i) => i.relationshipId === activeRel.id);
  }, [interactions, activeRel]);

  // SVG Network Graph positions computed purely from connected saved companies
  const graphLayout = useMemo(() => {
    const nodeMap = new Map<string, { id: string; label: string }>();
    for (const r of filteredRels) {
      nodeMap.set(r.sourceBuyerId, {
        id: r.sourceBuyerId,
        label: r.sourceCompanyName,
      });
      nodeMap.set(r.targetBuyerId, {
        id: r.targetBuyerId,
        label: r.targetCompanyName,
      });
    }
    const nodes = Array.from(nodeMap.values());
    const cx = 260;
    const cy = 150;
    const rx = 180;
    const ry = 105;
    const positioned = nodes.map((node, idx) => {
      const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...node,
        x: nodes.length === 1 ? cx : cx + Math.cos(angle) * rx,
        y: nodes.length === 1 ? cy : cy + Math.sin(angle) * ry,
      };
    });
    const posById = new Map(positioned.map((n) => [n.id, n]));
    return { nodes: positioned, posById };
  }, [filteredRels]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!sourceBuyerId || !targetBuyerId) {
      setError('Select both companies from your Buyer Database.');
      return;
    }
    if (sourceBuyerId === targetBuyerId) {
      setError('Choose two distinct buyer companies to connect.');
      return;
    }
    const sBuyer = buyers.find((b) => b.id === sourceBuyerId);
    const tBuyer = buyers.find((b) => b.id === targetBuyerId);
    if (!sBuyer || !tBuyer) {
      setError('Selected buyers were not found.');
      return;
    }
    setSaving(true);
    try {
      await createRelationship({
        sourceBuyerId,
        sourceCompanyName: sBuyer.companyName,
        targetBuyerId,
        targetCompanyName: tBuyer.companyName,
        relationshipType,
        strength,
        status,
        notes: notes.trim(),
      });
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRel || !interactionSummary.trim()) return;
    setLoggingInter(true);
    try {
      await logRelationshipInteraction({
        relationshipId: activeRel.id,
        channel,
        summary: interactionSummary.trim(),
        interactionDate,
      });
      setInteractionSummary('');
    } finally {
      setLoggingInter(false);
    }
  };

  return (
    <div className="space-y-6">
      {buyers.length < 2 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            Save at least 2 buyer companies in your Buyer Database to map real business relationships between them.
          </span>
          <button
            type="button"
            onClick={() => setActiveView('manual-entry')}
            className="px-3 py-1.5 rounded-xl bg-amber-900 text-white font-semibold"
          >
            Add Buyers
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Connect Buyers Form */}
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
        >
          <h2 className="text-sm font-bold text-[#252447] flex items-center gap-2">
            <Link2 size={16} className="text-[#635BFF]" />
            Connect Saved Buyers
          </h2>

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Primary Company
            </label>
            <select
              value={sourceBuyerId}
              onChange={(e) => setSourceBuyerId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="">Select saved buyer...</option>
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.companyName} ({b.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Connected Company
            </label>
            <select
              value={targetBuyerId}
              onChange={(e) => setTargetBuyerId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            >
              <option value="">Select partner company...</option>
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.companyName} ({b.country})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Relationship Type
              </label>
              <select
                value={relationshipType}
                onChange={(e) =>
                  setRelationshipType(e.target.value as RelationshipType)
                }
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {REL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as RelationshipStatus)
                }
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {REL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Relationship Strength: {strength} / 5
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="w-full accent-[#635BFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Context Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Joint contracting scope, referral arrangement, shared parent group..."
              className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={saving || buyers.length < 2}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
          >
            <Plus size={14} />
            {saving ? 'Connecting...' : 'Create Connection'}
          </button>
        </form>

        {/* Interactive Network Graph & Filters */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
                <Network size={16} className="text-[#635BFF]" />
                Interactive Relationship Network ({filteredRels.length} links)
              </h3>
              <p className="text-xs text-slate-500">
                Click any edge or list card to inspect interaction logs. Only user-created company connections are shown.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as RelationshipType | 'All')
                }
                aria-label="Filter relationship type"
                className="px-2.5 py-1.5 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="All">All Types</option>
                {REL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={minStrength}
                onChange={(e) => setMinStrength(Number(e.target.value))}
                aria-label="Minimum strength"
                className="px-2.5 py-1.5 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    Strength {n}+
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredRels.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-indigo-100 rounded-xl">
              No saved relationships match your filter yet. Connect two companies on the left to build the graph.
            </div>
          ) : (
            <div className="bg-[#F5F4FF] rounded-2xl border border-indigo-100 p-3 overflow-x-auto">
              <svg
                viewBox="0 0 520 300"
                className="w-full min-w-[420px] h-72 select-none"
                role="img"
                aria-label="Business Relationship Graph"
              >
                {filteredRels.map((rel) => {
                  const s = graphLayout.posById.get(rel.sourceBuyerId);
                  const t = graphLayout.posById.get(rel.targetBuyerId);
                  if (!s || !t) return null;
                  const isSel = activeRel?.id === rel.id;
                  const mx = (s.x + t.x) / 2;
                  const my = (s.y + t.y) / 2;
                  return (
                    <g
                      key={rel.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedRelId(rel.id)}
                    >
                      <line
                        x1={s.x}
                        y1={s.y}
                        x2={t.x}
                        y2={t.y}
                        stroke={isSel ? '#635BFF' : '#94A3B8'}
                        strokeWidth={isSel ? 3.5 : 1 + rel.strength * 0.5}
                        strokeOpacity={isSel ? 0.95 : 0.65}
                      />
                      <rect
                        x={mx - 36}
                        y={my - 10}
                        width={72}
                        height={18}
                        rx={6}
                        fill={isSel ? '#635BFF' : '#FFFFFF'}
                        stroke="#C7D2FE"
                      />
                      <text
                        x={mx}
                        y={my + 3}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="600"
                        fill={isSel ? '#FFFFFF' : '#252447'}
                      >
                        {rel.relationshipType}
                      </text>
                    </g>
                  );
                })}
                {graphLayout.nodes.map((node) => (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={18}
                      fill="#FFFFFF"
                      stroke="#635BFF"
                      strokeWidth={2.5}
                    />
                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="#635BFF"
                    >
                      {node.label.slice(0, 3).toUpperCase()}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 30}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#252447"
                    >
                      {node.label.length > 20
                        ? `${node.label.slice(0, 18)}…`
                        : node.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Connections Directory + Interaction Logger */}
      {filteredRels.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#252447]">
              Saved Relationships
            </h3>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {filteredRels.map((rel) => {
                const selected = activeRel?.id === rel.id;
                return (
                  <div
                    key={rel.id}
                    onClick={() => setSelectedRelId(rel.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer flex items-start justify-between gap-3 ${
                      selected
                        ? 'bg-[#F3F1FF] border-[#635BFF]'
                        : 'bg-white border-indigo-100 hover:border-indigo-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#252447]">
                        {rel.sourceCompanyName} ↔ {rel.targetCompanyName}
                      </div>
                      <div className="text-[11px] text-[#635BFF] font-semibold mt-0.5">
                        {rel.relationshipType} · Strength {rel.strength}/5 · {rel.status}
                      </div>
                      {rel.notes && (
                        <p className="text-xs text-slate-600 mt-1">{rel.notes}</p>
                      )}
                      <div className="text-[11px] text-slate-400 mt-1">
                        {rel.interactionCount} interaction(s) logged
                        {rel.lastInteractionDate
                          ? ` · Last ${rel.lastInteractionDate}`
                          : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRelationship(rel.id);
                      }}
                      title="Delete connection"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <MessageSquarePlus size={16} className="text-[#635BFF]" />
              Interaction Log{' '}
              {activeRel
                ? `(${activeRel.sourceCompanyName} ↔ ${activeRel.targetCompanyName})`
                : ''}
            </h3>

            {activeRel && (
              <form onSubmit={handleLogInteraction} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(
                        e.target.value as RelationshipInteractionRecord['channel'],
                      )
                    }
                    className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                  >
                    {CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={interactionDate}
                    onChange={(e) => setInteractionDate(e.target.value)}
                    className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={interactionSummary}
                    onChange={(e) => setInteractionSummary(e.target.value)}
                    placeholder="Record call takeaway, briefing outcome, or next milestone..."
                    className="flex-1 px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                  />
                  <button
                    type="submit"
                    disabled={loggingInter || !interactionSummary.trim()}
                    className="px-4 py-2 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
                  >
                    Log
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {activeInteractions.length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">
                  No interactions logged for this connection yet.
                </div>
              ) : (
                activeInteractions.map((inter) => (
                  <div
                    key={inter.id}
                    className="p-3 rounded-xl bg-[#F5F4FF] border border-indigo-100 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-[#252447]">
                      <span>{inter.channel}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {inter.interactionDate}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1">{inter.summary}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
