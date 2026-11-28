import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { BuyerRecord, IndustrySector, Region } from '../types/buyer';
import { API_CATALOG_BUYERS, REGIONS, SECTORS } from '../data/seedBuyers';
import { mapRawRowsToBuyers } from '../utils/excelExport';
import { useGlobalReach } from '../context/GlobalReachContext';

interface ApiDiscoveryViewProps {
  existingBuyers: BuyerRecord[];
  onImportBuyers: (records: BuyerRecord[]) => Promise<number>;
  onDirectExport: (records: BuyerRecord[], scopeLabel: string) => Promise<void> | void;
}

type SourceMode = 'registry' | 'custom';

export const ApiDiscoveryView: React.FC<ApiDiscoveryViewProps> = ({
  existingBuyers,
  onImportBuyers,
  onDirectExport,
}) => {
  const { getAuthToken } = useGlobalReach();
  const [sourceMode, setSourceMode] = useState<SourceMode>('registry');
  const [region, setRegion] = useState<Region | 'All'>('All');
  const [sector, setSector] = useState<IndustrySector | 'All'>('All');
  const [minDemand, setMinDemand] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [customUrl, setCustomUrl] = useState<string>(
    import.meta.env.VITE_BUYER_API_URL || '',
  );
  const [bearerToken, setBearerToken] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string>('');
  const [results, setResults] = useState<BuyerRecord[]>(API_CATALOG_BUYERS);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    API_CATALOG_BUYERS.map((b) => b.id),
  );
  const [showJson, setShowJson] = useState<boolean>(false);
  const [lastImportMsg, setLastImportMsg] = useState<string>('');

  const existingKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const b of existingBuyers) {
      keys.add(`${b.companyName.toLowerCase()}::${b.email.toLowerCase()}`);
    }
    return keys;
  }, [existingBuyers]);

  const isAlreadyInDb = (record: BuyerRecord) =>
    existingKeys.has(
      `${record.companyName.toLowerCase()}::${record.email.toLowerCase()}`,
    );

  const filteredResults = useMemo(() => {
    return results.filter((b) => {
      if (region !== 'All' && b.region !== region) return false;
      if (sector !== 'All' && b.sector !== sector) return false;
      if (b.annualDemand < minDemand) return false;
      if (keyword.trim()) {
        const q = keyword.toLowerCase();
        const hay =
          `${b.companyName} ${b.country} ${b.city} ${b.notes} ${b.licenseNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [results, region, sector, minDemand, keyword]);

  const handleRunQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    setFetchError('');
    setLastImportMsg('');

    if (sourceMode === 'registry') {
      setIsLoading(true);
      setTimeout(() => {
        setResults(API_CATALOG_BUYERS);
        setSelectedIds(API_CATALOG_BUYERS.map((b) => b.id));
        setIsLoading(false);
      }, 150);
      return;
    }

    if (!customUrl.trim()) {
      setFetchError('Enter a valid HTTPS JSON endpoint URL to query.');
      return;
    }

    setIsLoading(true);
    try {
      const idToken = await getAuthToken();
      if (!idToken) {
        throw new Error('Authentication session required to query external endpoints.');
      }

      const response = await fetch('/api/api-export/fetch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          url: customUrl.trim(),
          bearerToken: bearerToken.trim(),
        }),
      });

      const data = (await response.json()) as {
        payload?: unknown;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const payload = data.payload;
      const rawArray = Array.isArray(payload)
        ? payload
        : typeof payload === 'object' &&
            payload !== null &&
            Array.isArray((payload as { data?: unknown }).data)
          ? (payload as { data: unknown[] }).data
          : typeof payload === 'object' &&
              payload !== null &&
              Array.isArray((payload as { results?: unknown }).results)
            ? (payload as { results: unknown[] }).results
            : [];

      const mapped = mapRawRowsToBuyers(
        rawArray as Record<string, unknown>[],
        'API Export',
      );
      if (mapped.length === 0) {
        setFetchError(
          'Endpoint responded, but no buyer objects with a company name field were found.',
        );
      } else {
        setResults(mapped);
        setSelectedIds(mapped.map((b) => b.id));
      }
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? `API request failed: ${err.message}`
          : 'Unable to fetch records from the custom endpoint.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = filteredResults.map((b) => b.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const selectedRecords = filteredResults.filter((b) =>
    selectedIds.includes(b.id),
  );

  const handleImportSelected = async () => {
    setIsSyncing(true);
    setFetchError('');
    try {
      const addedCount = await onImportBuyers(selectedRecords);
      setLastImportMsg(
        addedCount > 0
          ? `Synced ${addedCount} new buyer${addedCount === 1 ? '' : 's'} into your database.`
          : 'All selected buyers are already present in your database.',
      );
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to sync buyers.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Query Builder Panel */}
      <div className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-indigo-100">
          <div>
            <h2 className="text-base font-bold text-[#252447]">
              API Buyer Discovery &amp; Export
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Use the GlobalReach Registry API demo catalog or connect your own authorized HTTPS JSON endpoint via the server-side proxy.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1FF] rounded-xl border border-indigo-100">
            <button
              type="button"
              onClick={() => setSourceMode('registry')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                sourceMode === 'registry'
                  ? 'bg-white text-[#252447] shadow-xs'
                  : 'text-slate-600 hover:text-[#252447]'
              }`}
            >
              GlobalReach Registry API (Demo)
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('custom')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                sourceMode === 'custom'
                  ? 'bg-white text-[#252447] shadow-xs'
                  : 'text-slate-600 hover:text-[#252447]'
              }`}
            >
              Custom HTTPS Endpoint
            </button>
          </div>
        </div>

        <form onSubmit={handleRunQuery} className="mt-4 space-y-4">
          {sourceMode === 'custom' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-[#635BFF] font-medium">
                <ShieldCheck size={14} />
                Requests are validated and routed securely through the GLOBALREACH backend proxy (HTTPS only).
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    HTTPS JSON Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="https://api.example.com/v1/international-buyers"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bearer Token (Optional, never saved)
                  </label>
                  <input
                    type="password"
                    value={bearerToken}
                    onChange={(e) => setBearerToken(e.target.value)}
                    placeholder="Optional API token"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as Region | 'All')}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Industry Sector
              </label>
              <select
                value={sector}
                onChange={(e) =>
                  setSector(e.target.value as IndustrySector | 'All')
                }
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                <option value="All">All Sectors</option>
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Min. Annual Demand
              </label>
              <input
                type="number"
                min={0}
                value={minDemand}
                onChange={(e) => setMinDemand(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Keyword / Country
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. Qatar, nurses, MEP"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw
                  size={13}
                  className={isLoading ? 'animate-spin' : ''}
                />
                {isLoading ? 'Querying...' : 'Fetch API Buyers'}
              </button>
            </div>
          </div>
        </form>

        {fetchError && (
          <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {fetchError}
          </div>
        )}

        {lastImportMsg && (
          <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
            {lastImportMsg}
          </div>
        )}
      </div>

      {/* Results Table & JSON Payload Toggle */}
      <div className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="font-bold text-[#252447] tabular-nums">
              {filteredResults.length} API record{filteredResults.length === 1 ? '' : 's'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {selectedRecords.length} selected for action
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Code2 size={13} />
              {showJson ? 'Hide JSON Payload' : 'Inspect JSON'}
            </button>
            <button
              type="button"
              onClick={() =>
                onDirectExport(selectedRecords, 'API Discovery Export')
              }
              disabled={selectedRecords.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Download size={13} />
              Direct Excel Export
            </button>
            <button
              type="button"
              onClick={handleImportSelected}
              disabled={selectedRecords.length === 0 || isSyncing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F0] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Database size={13} />
              {isSyncing ? 'Syncing...' : 'Sync to Database'}
            </button>
          </div>
        </div>

        {showJson && (
          <div className="bg-[#16133E] text-indigo-100 p-4 border-b border-indigo-100 overflow-x-auto max-h-64">
            <pre className="text-xs font-mono leading-relaxed">
              {JSON.stringify(
                {
                  source:
                    sourceMode === 'registry'
                      ? 'globalreach-registry-demo-catalog'
                      : customUrl,
                  total: filteredResults.length,
                  records: filteredResults,
                },
                null,
                2,
              )}
            </pre>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-indigo-100 bg-[#F3F1FF]/60 text-xs font-semibold text-slate-600">
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all API results"
                    checked={
                      filteredResults.length > 0 &&
                      filteredResults.every((b) => selectedIds.includes(b.id))
                    }
                    onChange={toggleAllVisible}
                    className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
                  />
                </th>
                <th className="px-3 py-2.5">Company &amp; Sector</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Contact</th>
                <th className="px-3 py-2.5">License ID</th>
                <th className="px-3 py-2.5 text-right">Annual Demand</th>
                <th className="px-4 py-2.5 text-right">Database Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredResults.map((item) => {
                const synced = isAlreadyInDb(item);
                const checked = selectedIds.includes(item.id);
                return (
                  <tr key={item.id} className="h-12 hover:bg-[#F3F1FF]/40">
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.companyName}`}
                        checked={checked}
                        onChange={() => toggleSelect(item.id)}
                        className="rounded border-slate-300 text-[#635BFF] focus:ring-[#635BFF]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#252447] text-sm">
                        {item.companyName}
                      </div>
                      <div className="text-xs text-slate-500">{item.sector}</div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="text-xs font-medium text-[#252447]">
                        {item.country}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.city} · {item.region}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-xs font-medium text-[#252447]">
                        {item.contactName}
                      </div>
                      <div className="text-xs text-slate-500">{item.email}</div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-600">
                        {item.licenseNumber}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-[#252447] tabular-nums">
                        {item.annualDemand.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {synced ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <Check size={13} />
                          In Database
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">New record</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
