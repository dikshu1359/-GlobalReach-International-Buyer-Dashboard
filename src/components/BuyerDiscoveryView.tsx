import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Globe2,
  Plus,
  Radar,
  Search,
  Sparkles,
} from 'lucide-react';
import { API_CATALOG_BUYERS, REGIONS, SECTORS } from '../data/seedBuyers';
import { COUNTRY_MARKET_BASELINES } from '../data/marketIntelligenceData';
import { BuyerRecord, IndustrySector, Region } from '../types/buyer';
import { useGlobalReach } from '../context/GlobalReachContext';

export const BuyerDiscoveryView: React.FC = () => {
  const {
    buyers,
    importBuyers,
    saveOpportunity,
    setActiveView,
  } = useGlobalReach();

  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<Region | 'All'>('All');
  const [sector, setSector] = useState<IndustrySector | 'All'>('All');
  const [importingId, setImportingId] = useState<string | null>(null);
  const [trackingId, setTrackingId] = useState<string | null>(null);

  const savedKeys = useMemo(() => {
    return new Set(
      buyers.map((b) => `${b.companyName.toLowerCase()}::${b.email.toLowerCase()}`),
    );
  }, [buyers]);

  const isSaved = (b: BuyerRecord) =>
    savedKeys.has(`${b.companyName.toLowerCase()}::${b.email.toLowerCase()}`);

  const prospects = useMemo(() => {
    return API_CATALOG_BUYERS.filter((b) => {
      if (region !== 'All' && b.region !== region) return false;
      if (sector !== 'All' && b.sector !== sector) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${b.companyName} ${b.country} ${b.city} ${b.sector} ${b.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, region, sector]);

  const corridorCards = useMemo(() => {
    return COUNTRY_MARKET_BASELINES.slice(0, 4).map((m) => {
      const savedInCountry = buyers.filter(
        (b) => b.country.toLowerCase() === m.country.toLowerCase(),
      );
      return {
        ...m,
        savedCount: savedInCountry.length,
        savedDemand: savedInCountry.reduce((s, b) => s + b.annualDemand, 0),
      };
    });
  }, [buyers]);

  return (
    <div className="space-y-6">
      {/* Priority Corridors Banner */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {corridorCards.map((c) => (
          <div
            key={c.country}
            className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#635BFF]">
                  {c.region}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F3F1FF] text-[#5A5785]">
                  Illustrative Baseline
                </span>
              </div>
              <h3 className="text-base font-bold text-[#252447] mt-1">
                {c.country}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {c.keyInsight}
              </p>
            </div>
            <div className="pt-2 border-t border-indigo-50 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Saved in DB:{' '}
                <strong className="font-mono text-[#252447]">
                  {c.savedCount}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveView('market-intelligence')}
                className="font-semibold text-[#635BFF] hover:underline inline-flex items-center gap-1"
              >
                <Compass size={12} />
                Analyze
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Search & Filter Bar */}
      <section className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <Sparkles size={15} className="text-[#635BFF]" />
              International Buyer Prospect Directory (Sample Registry Feed)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Filter curated international employer prospects and save matching companies directly into your persistent Buyer Database or Opportunity Radar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('api-export')}
            className="px-3 py-1.5 text-xs font-semibold text-[#635BFF] bg-[#E9E4FF] rounded-xl hover:bg-[#DDD5FF]"
          >
            Connect Custom API Endpoint
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, country, city, or skill..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-100 rounded-xl focus:outline-none focus:border-[#635BFF]"
            />
          </div>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as Region | 'All')}
            aria-label="Filter discovery by region"
            className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-100 rounded-xl focus:outline-none focus:border-[#635BFF]"
          >
            <option value="All">All Regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value as IndustrySector | 'All')}
            aria-label="Filter discovery by sector"
            className="px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-100 rounded-xl focus:outline-none focus:border-[#635BFF]"
          >
            <option value="All">All Industry Sectors</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Prospect Cards */}
      {prospects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center text-sm text-slate-500">
          No catalog prospects match your current filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {prospects.map((buyer) => {
            const alreadySaved = isSaved(buyer);
            return (
              <div
                key={buyer.id}
                className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#635BFF]/60 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#F3F1FF] text-[#635BFF]">
                      <Globe2 size={11} />
                      {buyer.country} · {buyer.city}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#252447] tabular-nums">
                      {buyer.annualDemand} roles/yr
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#252447]">
                    {buyer.companyName}
                  </h3>
                  <div className="text-xs font-medium text-slate-600">
                    {buyer.sector} · License {buyer.licenseNumber}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {buyer.notes}
                  </p>
                  <div className="pt-1 text-xs text-slate-600">
                    Contact: <span className="font-medium">{buyer.contactName}</span> ({buyer.contactRole})
                  </div>
                </div>

                <div className="pt-3 border-t border-indigo-50 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={alreadySaved || importingId === buyer.id}
                    onClick={async () => {
                      setImportingId(buyer.id);
                      try {
                        await importBuyers([{ ...buyer, isSample: false }]);
                      } finally {
                        setImportingId(null);
                      }
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors ${
                      alreadySaved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[#635BFF] text-white hover:bg-[#5249F5]'
                    }`}
                  >
                    {alreadySaved ? (
                      <>
                        <Check size={13} />
                        Saved in Database
                      </>
                    ) : (
                      <>
                        <Plus size={13} />
                        {importingId === buyer.id ? 'Saving...' : 'Save to Database'}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={trackingId === buyer.id}
                    onClick={async () => {
                      setTrackingId(buyer.id);
                      try {
                        await saveOpportunity({
                          title: `${buyer.companyName} — ${buyer.sector} Intake`,
                          country: buyer.country,
                          industry: buyer.sector,
                          description: buyer.notes,
                          source: 'API Export',
                          priority: buyer.annualDemand >= 150 ? 'High' : 'Medium',
                          score: Math.min(96, 65 + Math.round(buyer.annualDemand / 10)),
                          status: 'Open',
                          dueDate: new Date(Date.now() + 14 * 86400000)
                            .toISOString()
                            .slice(0, 10),
                          relatedBuyerId: '',
                          relatedCompanyName: buyer.companyName,
                        });
                      } finally {
                        setTrackingId(null);
                      }
                    }}
                    title="Track as opportunity in Opportunity Radar"
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#252447] bg-[#F3F1FF] rounded-xl hover:bg-[#E9E4FF]"
                  >
                    <Radar size={13} className="text-[#635BFF]" />
                    {trackingId === buyer.id ? '...' : 'Track'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
