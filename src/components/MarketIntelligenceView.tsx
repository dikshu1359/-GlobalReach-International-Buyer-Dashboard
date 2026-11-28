import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Compass,
  FileDown,
  Globe2,
  Info,
  Radar,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  COUNTRY_MARKET_BASELINES,
  GLOBAL_INDUSTRY_TRENDS,
  computeExplainableMarketScore,
} from '../data/marketIntelligenceData';
import { SECTORS } from '../data/seedBuyers';
import { exportPerformanceReportPdf } from '../utils/excelExport';
import { useGlobalReach } from '../context/GlobalReachContext';

export const MarketIntelligenceView: React.FC = () => {
  const {
    buyers,
    opportunities,
    researchCollections,
    saveResearchNote,
    saveOpportunity,
    recordExternalExport,
    setActiveView,
  } = useGlobalReach();

  const [selectedCountry, setSelectedCountry] = useState(
    COUNTRY_MARKET_BASELINES[0].country,
  );
  const [selectedIndustry, setSelectedIndustry] = useState<string>(SECTORS[0]);
  const [compareCountries, setCompareCountries] = useState<string[]>([
    'United Arab Emirates',
    'Saudi Arabia',
    'Germany',
  ]);
  const [onlyEmerging, setOnlyEmerging] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [savingOpp, setSavingOpp] = useState(false);

  const baseline = useMemo(
    () =>
      COUNTRY_MARKET_BASELINES.find((c) => c.country === selectedCountry) ??
      COUNTRY_MARKET_BASELINES[0],
    [selectedCountry],
  );

  const scoreBreakdown = useMemo(
    () =>
      computeExplainableMarketScore(
        selectedCountry,
        selectedIndustry,
        buyers,
        opportunities,
      ),
    [selectedCountry, selectedIndustry, buyers, opportunities],
  );

  const liveCountryStats = useMemo(() => {
    const inCountry = buyers.filter(
      (b) => b.country.toLowerCase() === selectedCountry.toLowerCase(),
    );
    const inSector = inCountry.filter((b) => b.sector === selectedIndustry);
    const totalDemand = inCountry.reduce((s, b) => s + b.annualDemand, 0);
    const converted = inCountry.filter((b) => b.stage === 'Converted').length;
    return {
      buyerCount: inCountry.length,
      sectorBuyerCount: inSector.length,
      totalDemand,
      converted,
    };
  }, [buyers, selectedCountry, selectedIndustry]);

  const comparisonRows = useMemo(() => {
    return compareCountries.map((countryName) => {
      const base = COUNTRY_MARKET_BASELINES.find((c) => c.country === countryName);
      const calc = computeExplainableMarketScore(
        countryName,
        selectedIndustry,
        buyers,
        opportunities,
      );
      const savedCount = buyers.filter(
        (b) => b.country.toLowerCase() === countryName.toLowerCase(),
      ).length;
      return {
        country: countryName,
        opportunityScore: calc.totalScore,
        demandGrowthPct: base?.demandGrowthPct ?? 0,
        regulatoryEase: base?.regulatoryEaseScore ?? 0,
        talentShortage: base?.talentShortageIndex ?? 0,
        savedBuyers: savedCount,
      };
    });
  }, [compareCountries, selectedIndustry, buyers, opportunities]);

  const filteredDirectory = useMemo(() => {
    return COUNTRY_MARKET_BASELINES.filter((c) =>
      onlyEmerging ? c.emergingMarket : true,
    );
  }, [onlyEmerging]);

  const toggleCompareCountry = (country: string) => {
    setCompareCountries((prev) => {
      if (prev.includes(country)) {
        return prev.length > 1 ? prev.filter((c) => c !== country) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), country];
      }
      return [...prev, country];
    });
  };

  const handleSaveResearch = async () => {
    setSavingNote(true);
    try {
      const summaryLines = [
        `Target Market: ${selectedCountry} (${baseline.region})`,
        `Industry Focus: ${selectedIndustry}`,
        `Visa Framework: ${baseline.visaFramework}`,
        `Explainable Opportunity Score: ${scoreBreakdown.totalScore}/100`,
        `Live Workspace Footprint: ${liveCountryStats.buyerCount} saved buyers (${liveCountryStats.totalDemand.toLocaleString()} annual roles, ${liveCountryStats.converted} converted).`,
        '',
        'Score Components:',
        ...scoreBreakdown.components.map(
          (c) => `- ${c.label} (${c.weightPct}%): ${c.rawValue}/100 [${c.sourceType}] — ${c.explanation}`,
        ),
        '',
        `Key Market Insight (Illustrative Baseline): ${baseline.keyInsight}`,
      ].join('\n');

      await saveResearchNote({
        collectionId: researchCollections[0]?.id || '',
        title: `${selectedCountry} · ${selectedIndustry} Market Brief`,
        category: 'Market Research',
        country: selectedCountry,
        industry: selectedIndustry,
        content: summaryLines,
        tags: [
          selectedCountry.toLowerCase().replace(/\s+/g, '-'),
          selectedIndustry.toLowerCase().split(' ')[0],
          'market-intelligence',
        ],
        attachmentName: '',
        attachmentSummary: '',
        opportunityScore: scoreBreakdown.totalScore,
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleCreateOpportunity = async () => {
    setSavingOpp(true);
    try {
      await saveOpportunity({
        title: `${selectedCountry} ${selectedIndustry} Corridor Expansion`,
        country: selectedCountry,
        industry: selectedIndustry,
        description: `Generated from Global Market Intelligence (Score ${scoreBreakdown.totalScore}/100). ${baseline.keyInsight}`,
        source: 'Market Intelligence',
        priority: scoreBreakdown.totalScore >= 80 ? 'High' : 'Medium',
        score: scoreBreakdown.totalScore,
        status: 'Open',
        dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        relatedBuyerId: '',
        relatedCompanyName: '',
      });
    } finally {
      setSavingOpp(false);
    }
  };

  const handleDownloadPdfReport = async () => {
    const filename = exportPerformanceReportPdf({
      title: `${selectedCountry} — ${selectedIndustry} Market Intelligence Report`,
      subtitle: `Explainable Opportunity Score: ${scoreBreakdown.totalScore}/100`,
      baseFilename: `globalreach-market-${selectedCountry.toLowerCase().replace(/\s+/g, '-')}`,
      sections: [
        {
          heading: '1. Live Workspace Data vs. Illustrative Baseline',
          lines: [
            `Live Saved Buyers in ${selectedCountry}: ${liveCountryStats.buyerCount} (${liveCountryStats.totalDemand.toLocaleString()} annual roles, ${liveCountryStats.converted} converted).`,
            `Illustrative Visa Framework: ${baseline.visaFramework}`,
            `Illustrative Country Demand Growth: +${baseline.demandGrowthPct}% · Regulatory Ease: ${baseline.regulatoryEaseScore}/100`,
          ],
        },
        {
          heading: '2. Explainable Opportunity Score Breakdown',
          lines: scoreBreakdown.components.map(
            (c) =>
              `${c.label} (${c.weightPct}% weight) [${c.sourceType}]: ${c.rawValue}/100 — ${c.explanation}`,
          ),
        },
        {
          heading: '3. Multi-Country Comparison Snapshot',
          lines: comparisonRows.map(
            (r) =>
              `${r.country}: Score ${r.opportunityScore}/100 | Growth +${r.demandGrowthPct}% | Saved Buyers ${r.savedBuyers}`,
          ),
        },
      ],
    });
    await recordExternalExport({
      filename,
      format: 'pdf',
      recordCount: comparisonRows.length,
      columnCount: 5,
      scopeLabel: `Market Report: ${selectedCountry}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Transparency Notice */}
      <div className="bg-white rounded-2xl border border-indigo-100 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-2.5 text-xs text-slate-600 max-w-3xl">
          <Info size={16} className="text-[#635BFF] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#252447]">Data Provenance:</strong> Country demand growth, regulatory ease, and skill shortage figures are labeled as{' '}
            <span className="font-semibold text-[#635BFF]">Illustrative Market Baselines</span> and blended transparently with your{' '}
            <span className="font-semibold text-emerald-700">Live Workspace Data</span> (70% baseline / 30% your real buyer & opportunity footprint).
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingNote}
            onClick={handleSaveResearch}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#252447] bg-[#F3F1FF] rounded-xl hover:bg-[#E9E4FF] disabled:opacity-50"
          >
            <BookmarkPlus size={14} className="text-[#635BFF]" />
            {savingNote ? 'Saving...' : 'Save to Knowledge'}
          </button>
          <button
            type="button"
            disabled={savingOpp}
            onClick={handleCreateOpportunity}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F5] disabled:opacity-50"
          >
            <Radar size={14} />
            {savingOpp ? 'Adding...' : 'Track Opportunity'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdfReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#252447] rounded-xl hover:bg-[#1B1752]"
          >
            <FileDown size={14} />
            PDF Report
          </button>
        </div>
      </div>

      {/* Country & Industry Selector + Explainable Score */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Select Target Country
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-medium bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                {COUNTRY_MARKET_BASELINES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country} ({c.region})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Select Industry Sector
              </label>
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-medium bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F5F4FF] border border-indigo-100">
              <div className="text-[11px] font-medium text-slate-500">
                Live Saved Buyers
              </div>
              <div className="mt-1 text-xl font-bold text-[#252447] font-mono tabular-nums">
                {liveCountryStats.buyerCount}
              </div>
              <div className="text-[10px] font-semibold text-emerald-700">
                Live Workspace Data
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F4FF] border border-indigo-100">
              <div className="text-[11px] font-medium text-slate-500">
                Live Annual Roles
              </div>
              <div className="mt-1 text-xl font-bold text-[#252447] font-mono tabular-nums">
                {liveCountryStats.totalDemand.toLocaleString()}
              </div>
              <div className="text-[10px] font-semibold text-emerald-700">
                {liveCountryStats.sectorBuyerCount} in {selectedIndustry.split(' ')[0]}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-indigo-100">
              <div className="text-[11px] font-medium text-slate-500">
                Demand Growth
              </div>
              <div className="mt-1 text-xl font-bold text-[#635BFF] font-mono tabular-nums">
                +{baseline.demandGrowthPct}%
              </div>
              <div className="text-[10px] text-slate-400">
                Illustrative Baseline
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-indigo-100">
              <div className="text-[11px] font-medium text-slate-500">
                Regulatory Ease
              </div>
              <div className="mt-1 text-xl font-bold text-[#0284C7] font-mono tabular-nums">
                {baseline.regulatoryEaseScore}/100
              </div>
              <div className="text-[10px] text-slate-400">
                Illustrative Baseline
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F4FF] border border-indigo-100 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#252447]">
                Visa & Licensing Framework
              </span>
              {baseline.emergingMarket && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#70DCC0]/30 text-emerald-900">
                  Emerging Growth Market
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-[#635BFF]">
              {baseline.visaFramework}
            </div>
            <p className="text-xs text-slate-600">{baseline.keyInsight}</p>
          </div>
        </div>

        {/* Explainable Market Opportunity Score Card */}
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#252447]">
                Explainable Opportunity Score
              </h3>
              <p className="text-xs text-slate-500">
                Weighted 100-point methodology
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] text-white flex items-center justify-center font-mono text-xl font-bold tabular-nums shadow-sm">
              {scoreBreakdown.totalScore}
            </div>
          </div>

          <div className="space-y-3">
            {scoreBreakdown.components.map((comp) => (
              <div key={comp.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#252447]">
                    {comp.label} ({comp.weightPct}%)
                  </span>
                  <span className="font-mono font-bold text-[#635BFF] tabular-nums">
                    +{comp.contribution}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#F3F1FF] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      comp.sourceType === 'Live Workspace Data'
                        ? 'bg-[#70DCC0]'
                        : 'bg-[#635BFF]'
                    }`}
                    style={{ width: `${Math.min(100, comp.rawValue)}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  <span
                    className={`font-semibold ${
                      comp.sourceType === 'Live Workspace Data'
                        ? 'text-emerald-700'
                        : 'text-slate-600'
                    }`}
                  >
                    [{comp.sourceType}]
                  </span>{' '}
                  {comp.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Country Comparison */}
      <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <Scale size={16} className="text-[#635BFF]" />
              Side-by-Side Country Comparison (Select 1–4 markets)
            </h3>
            <p className="text-xs text-slate-500">
              Compare explainable opportunity scores alongside regulatory ease and skill shortage baselines.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COUNTRY_MARKET_BASELINES.map((c) => {
              const active = compareCountries.includes(c.country);
              return (
                <button
                  key={c.country}
                  type="button"
                  onClick={() => toggleCompareCountry(c.country)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#635BFF] text-white'
                      : 'bg-[#F3F1FF] text-[#252447] hover:bg-[#E9E4FF]'
                  }`}
                >
                  {c.country}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonRows} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E4FF" />
                <XAxis dataKey="country" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="opportunityScore" name="Opportunity Score" fill="#635BFF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="regulatoryEase" name="Regulatory Ease" fill="#53B9F5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="talentShortage" name="Shortage Index" fill="#70DCC0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-indigo-100 text-slate-500">
                  <th className="py-2 px-2.5">Country</th>
                  <th className="py-2 px-2.5 text-right">Opp. Score</th>
                  <th className="py-2 px-2.5 text-right">Growth</th>
                  <th className="py-2 px-2.5 text-right">Ease</th>
                  <th className="py-2 px-2.5 text-right">Saved Buyers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50">
                {comparisonRows.map((row) => (
                  <tr key={row.country}>
                    <td className="py-2.5 px-2.5 font-semibold text-[#252447]">
                      {row.country}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-bold text-[#635BFF]">
                      {row.opportunityScore}/100
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-emerald-700">
                      +{row.demandGrowthPct}%
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      {row.regulatoryEase}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold">
                      {row.savedBuyers}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Global Industry Trends & Emerging Markets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <TrendingUp size={16} className="text-[#635BFF]" />
              Global Industry Trends (Illustrative Benchmarks)
            </h3>
          </div>
          <div className="space-y-3">
            {GLOBAL_INDUSTRY_TRENDS.map((t) => (
              <div
                key={t.sector}
                onClick={() => setSelectedIndustry(t.sector)}
                className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                  selectedIndustry === t.sector
                    ? 'bg-[#F3F1FF] border-[#635BFF]'
                    : 'bg-white border-indigo-100 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#252447]">
                    {t.sector}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="text-emerald-700 font-semibold">
                      +{t.globalDemandGrowthPct}% YoY
                    </span>
                    <span className="text-slate-500">
                      ~{t.avgPlacementCycleDays}d cycle
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-1">{t.trendSummary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#252447] flex items-center gap-2">
              <Globe2 size={16} className="text-[#635BFF]" />
              Country Market Explorer
            </h3>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyEmerging}
                onChange={(e) => setOnlyEmerging(e.target.checked)}
                className="rounded border-indigo-300 text-[#635BFF]"
              />
              Emerging Markets Only
            </label>
          </div>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {filteredDirectory.map((c) => (
              <div
                key={c.country}
                className="p-3 rounded-xl border border-indigo-100 hover:border-[#635BFF] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#252447]">
                      {c.country}
                    </span>
                    {c.emergingMarket && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#70DCC0]/25 text-emerald-800">
                        Emerging
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {c.topSectors.join(' · ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCountry(c.country)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F3F1FF] text-[#635BFF] hover:bg-[#E9E4FF] shrink-0"
                >
                  Inspect
                </button>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-indigo-50 flex justify-end">
            <button
              type="button"
              onClick={() => setActiveView('knowledge-workspace')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] hover:underline"
            >
              <Compass size={13} />
              View Saved Research Briefs
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
