import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Mail,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BuyerRecord,
  ExportTechnique,
  IndustrySector,
  PipelineStage,
  Region,
} from '../types/buyer';
import { PIPELINE_STAGES, REGIONS, SECTORS } from '../data/seedBuyers';
import { useGlobalReach } from '../context/GlobalReachContext';

interface BuyerDirectoryViewProps {
  buyers: BuyerRecord[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: (ids: string[]) => void;
  onSelectBuyer: (buyer: BuyerRecord) => void;
  onUpdateStage: (id: string, stage: PipelineStage) => Promise<void> | void;
  onBulkUpdateStage: (ids: string[], stage: PipelineStage) => Promise<void> | void;
  onBulkDelete: (ids: string[]) => Promise<void> | void;
  onQuickExport: (records: BuyerRecord[], scopeLabel: string) => Promise<void> | void;
  onOpenNewBuyer: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  regionFilter: Region | 'All';
  onRegionFilterChange: (r: Region | 'All') => void;
  sectorFilter: IndustrySector | 'All';
  onSectorFilterChange: (s: IndustrySector | 'All') => void;
  stageFilter: PipelineStage | 'All';
  onStageFilterChange: (st: PipelineStage | 'All') => void;
  techniqueFilter: ExportTechnique | 'All';
  onTechniqueFilterChange: (t: ExportTechnique | 'All') => void;
}

type SortField = 'companyName' | 'country' | 'annualDemand' | 'updatedAt';

const STAGE_TEXT_COLOR: Record<PipelineStage, string> = {
  New: 'text-slate-700',
  Researching: 'text-[#635BFF]',
  Contacted: 'text-amber-700',
  Interested: 'text-sky-700',
  Negotiation: 'text-violet-700',
  Converted: 'text-emerald-700',
  'On Hold': 'text-rose-700',
};

export const BuyerDirectoryView: React.FC<BuyerDirectoryViewProps> = ({
  buyers,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onSelectBuyer,
  onUpdateStage,
  onBulkUpdateStage,
  onBulkDelete,
  onQuickExport,
  onOpenNewBuyer,
  searchQuery,
  onSearchChange,
  regionFilter,
  onRegionFilterChange,
  sectorFilter,
  onSectorFilterChange,
  stageFilter,
  onStageFilterChange,
  techniqueFilter,
  onTechniqueFilterChange,
}) => {
  const { setActiveView, setPreselectedBuyerId } = useGlobalReach();
  const [sortField, setSortField] = useState<SortField>('annualDemand');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const sortedBuyers = useMemo(() => {
    const copy = [...buyers];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'annualDemand') {
        cmp = a.annualDemand - b.annualDemand;
      } else {
        cmp = a[sortField].localeCompare(b[sortField]);
      }
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [buyers, sortField, sortAsc]);

  const visibleIds = sortedBuyers.map((b) => b.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    regionFilter !== 'All' ||
    sectorFilter !== 'All' ||
    stageFilter !== 'All' ||
    techniqueFilter !== 'All';

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'companyName' || field === 'country');
    }
  };

  const resetFilters = () => {
    onSearchChange('');
    onRegionFilterChange('All');
    onSectorFilterChange('All');
    onStageFilterChange('All');
    onTechniqueFilterChange('All');
  };

  return (
    <div className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs">
      {/* Filter & Technique Toolbar */}
      <div className="p-4 border-b border-indigo-100 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search company, country, contact, email, or license..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#F3F1FF]/60 border border-indigo-100 rounded-xl text-[#252447] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#635BFF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1FF] rounded-xl border border-indigo-100">
            {(['All', 'API Export', 'Manual Export'] as const).map((tech) => (
              <button
                key={tech}
                type="button"
                onClick={() => onTechniqueFilterChange(tech)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  techniqueFilter === tech
                    ? 'bg-white text-[#252447] shadow-xs'
                    : 'text-slate-600 hover:text-[#252447]'
                }`}
              >
                {tech === 'All' ? 'All Sources' : tech}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) =>
                onRegionFilterChange(e.target.value as Region | 'All')
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#635BFF]"
            >
              <option value="All">All Regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by sector"
              value={sectorFilter}
              onChange={(e) =>
                onSectorFilterChange(e.target.value as IndustrySector | 'All')
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#635BFF]"
            >
              <option value="All">All Sectors</option>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by pipeline stage"
              value={stageFilter}
              onChange={(e) =>
                onStageFilterChange(e.target.value as PipelineStage | 'All')
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#635BFF]"
            >
              <option value="All">All Stages</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#635BFF] hover:text-[#4B44D6] whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {sortedBuyers.length} buyer{sortedBuyers.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() =>
                onQuickExport(
                  sortedBuyers,
                  hasActiveFilters ? 'Filtered Database' : 'All Buyer Database',
                )
              }
              disabled={sortedBuyers.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#252447] bg-white border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Download size={13} />
              Export View (.xlsx)
            </button>
          </div>
        </div>

        {/* Bulk Selection Bar */}
        {selectedIds.length > 0 && (
          <div className="pt-2.5 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#252447] tabular-nums">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Bulk update stage"
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value as PipelineStage | '';
                  if (val) {
                    onBulkUpdateStage(selectedIds, val);
                    e.target.value = '';
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#635BFF]"
              >
                <option value="" disabled>
                  Set lead stage...
                </option>
                {PIPELINE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const chosen = sortedBuyers.filter((b) =>
                    selectedIds.includes(b.id),
                  );
                  onQuickExport(chosen, `${chosen.length} Selected Buyers`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] whitespace-nowrap shrink-0"
              >
                <Download size={13} />
                Export Selected
              </button>
              <button
                type="button"
                onClick={() => onBulkDelete(selectedIds)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-xl hover:bg-rose-50 whitespace-nowrap shrink-0"
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* High-Density Data Grid */}
      {sortedBuyers.length === 0 ? (
        <div className="py-16 px-6 text-center">
          <p className="text-sm font-bold text-[#252447]">
            No matching international buyers found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your filters or add a new buyer via Manual Entry, API Export, or Buyer Discovery.
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewBuyer}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0]"
            >
              <Plus size={14} />
              Add Buyer
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-indigo-100 bg-[#F3F1FF]/60 text-xs font-semibold text-slate-600">
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all visible buyers"
                    checked={allVisibleSelected}
                    onChange={() => onToggleSelectAll(visibleIds)}
                    className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
                  />
                </th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('companyName')}
                    className="inline-flex items-center gap-1 hover:text-[#252447] whitespace-nowrap"
                  >
                    Buyer &amp; Sector
                    <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('country')}
                    className="inline-flex items-center gap-1 hover:text-[#252447] whitespace-nowrap"
                  >
                    Country &amp; Region
                    <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-3 py-2.5 whitespace-nowrap">Primary Contact</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Follow-Up</th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('annualDemand')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#252447] whitespace-nowrap ml-auto"
                  >
                    Annual Demand
                    <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-3 py-2.5 whitespace-nowrap">Lead Stage</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Source</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sortedBuyers.map((buyer) => {
                const isSelected = selectedIds.includes(buyer.id);
                return (
                  <tr
                    key={buyer.id}
                    className={`h-12 transition-colors ${
                      isSelected ? 'bg-[#F3F1FF]' : 'hover:bg-[#F3F1FF]/45'
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${buyer.companyName}`}
                        checked={isSelected}
                        onChange={() => onToggleSelect(buyer.id)}
                        className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
                      />
                    </td>
                    <td className="px-3 py-2.5 max-w-[260px]">
                      <button
                        type="button"
                        onClick={() => onSelectBuyer(buyer)}
                        className="text-left group block w-full"
                      >
                        <div className="font-semibold text-[#252447] group-hover:text-[#635BFF] truncate">
                          {buyer.companyName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {buyer.sector}
                        </div>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="text-[#252447] text-xs font-semibold">
                        {buyer.country}
                      </div>
                      <div className="text-xs text-slate-500">
                        {buyer.city} · {buyer.region}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 max-w-[210px]">
                      <div className="text-xs font-medium text-[#252447] truncate">
                        {buyer.contactName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {buyer.email}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {buyer.followUpDate || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-[#252447] tabular-nums">
                        {buyer.annualDemand.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <select
                        aria-label={`Pipeline stage for ${buyer.companyName}`}
                        value={buyer.stage}
                        onChange={(e) =>
                          onUpdateStage(buyer.id, e.target.value as PipelineStage)
                        }
                        className={`text-xs font-semibold bg-transparent border border-transparent hover:border-indigo-200 focus:border-[#635BFF] rounded-lg px-1.5 py-1 focus:outline-none ${STAGE_TEXT_COLOR[buyer.stage]}`}
                      >
                        {PIPELINE_STAGES.map((st) => (
                          <option key={st} value={st} className="text-[#252447]">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="text-xs text-slate-600">
                        {buyer.technique}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          title="Draft email in Communication Studio"
                          onClick={() => {
                            setPreselectedBuyerId(buyer.id);
                            setActiveView('communication-studio');
                          }}
                          className="p-1.5 text-slate-500 hover:text-[#635BFF] rounded-lg hover:bg-indigo-50"
                        >
                          <Mail size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectBuyer(buyer)}
                          className="text-xs font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                        >
                          Inspect
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
