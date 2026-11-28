import { BuyerRecord, IndustrySector, Region } from '../types/buyer';
import { OpportunityRecord } from '../types/platform';

export interface CountryMarketBaseline {
  country: string;
  region: Region;
  visaFramework: string;
  demandGrowthPct: number;
  regulatoryEaseScore: number; // 0-100
  wageCompetitivenessScore: number; // 0-100
  talentShortageIndex: number; // 0-100
  emergingMarket: boolean;
  topSectors: IndustrySector[];
  keyInsight: string;
  sampleLabel: 'Illustrative Market Baseline';
}

export const COUNTRY_MARKET_BASELINES: CountryMarketBaseline[] = [
  {
    country: 'United Arab Emirates',
    region: 'Middle East',
    visaFramework: 'MOHRE Golden & Skilled Employment Permits',
    demandGrowthPct: 18.4,
    regulatoryEaseScore: 84,
    wageCompetitivenessScore: 79,
    talentShortageIndex: 88,
    emergingMarket: false,
    topSectors: ['Healthcare & Nursing', 'IT & Engineering', 'Construction & MEP'],
    keyInsight: 'Fast-track employer quotas in Dubai & Abu Dhabi hospital and aviation corridors.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Saudi Arabia',
    region: 'Middle East',
    visaFramework: 'Qiwa / Musaned Block Visa Quotas',
    demandGrowthPct: 24.8,
    regulatoryEaseScore: 72,
    wageCompetitivenessScore: 82,
    talentShortageIndex: 93,
    emergingMarket: true,
    topSectors: ['Construction & MEP', 'Logistics & Supply Chain', 'Healthcare & Nursing'],
    keyInsight: 'High-volume Vision 2030 infrastructure & facility management mobilization.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Germany',
    region: 'Europe',
    visaFramework: 'EU Blue Card & Skilled Immigration Act (FEG)',
    demandGrowthPct: 15.2,
    regulatoryEaseScore: 68,
    wageCompetitivenessScore: 85,
    talentShortageIndex: 91,
    emergingMarket: false,
    topSectors: ['Healthcare & Nursing', 'IT & Engineering', 'Manufacturing'],
    keyInsight: 'Acute shortage in clinical nursing & embedded engineering with relaxed recognition tracks.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Singapore',
    region: 'Asia-Pacific',
    visaFramework: 'MOM Employment Pass & S Pass (COMPASS)',
    demandGrowthPct: 14.1,
    regulatoryEaseScore: 81,
    wageCompetitivenessScore: 86,
    talentShortageIndex: 78,
    emergingMarket: false,
    topSectors: ['Hospitality & Tourism', 'Manufacturing', 'IT & Engineering'],
    keyInsight: 'Semiconductor cleanroom & integrated resort expansion drives steady S-Pass demand.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'United Kingdom',
    region: 'Europe',
    visaFramework: 'UKVI Health & Care Worker / Skilled Worker Sponsor',
    demandGrowthPct: 12.6,
    regulatoryEaseScore: 70,
    wageCompetitivenessScore: 77,
    talentShortageIndex: 84,
    emergingMarket: false,
    topSectors: ['Healthcare & Nursing', 'Logistics & Supply Chain', 'IT & Engineering'],
    keyInsight: 'Licensed sponsor trusts prioritize OSCE-ready clinical cohorts and logistics planners.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Japan',
    region: 'Asia-Pacific',
    visaFramework: 'Specified Skilled Worker (SSW) & Engineer/Specialist',
    demandGrowthPct: 19.7,
    regulatoryEaseScore: 64,
    wageCompetitivenessScore: 74,
    talentShortageIndex: 90,
    emergingMarket: true,
    topSectors: ['Logistics & Supply Chain', 'Manufacturing', 'Hospitality & Tourism'],
    keyInsight: 'Expanded SSW caps across warehousing, food manufacturing, and hospitality.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Canada',
    region: 'North America',
    visaFramework: 'LMIA Global Talent Stream & Provincial Nominee',
    demandGrowthPct: 13.8,
    regulatoryEaseScore: 71,
    wageCompetitivenessScore: 84,
    talentShortageIndex: 82,
    emergingMarket: false,
    topSectors: ['Construction & MEP', 'Healthcare & Nursing', 'IT & Engineering'],
    keyInsight: 'Consistent skilled trades & healthcare intake across Ontario, BC, and Alberta.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Qatar',
    region: 'Middle East',
    visaFramework: 'MOL Unified Employment Visa Portal',
    demandGrowthPct: 16.5,
    regulatoryEaseScore: 75,
    wageCompetitivenessScore: 80,
    talentShortageIndex: 83,
    emergingMarket: true,
    topSectors: ['Construction & MEP', 'Hospitality & Tourism', 'Logistics & Supply Chain'],
    keyInsight: 'Sustained rail, port, and energy maintenance staffing cycles.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Australia',
    region: 'Asia-Pacific',
    visaFramework: 'Subclass 482 Skills in Demand Sponsor',
    demandGrowthPct: 14.9,
    regulatoryEaseScore: 76,
    wageCompetitivenessScore: 88,
    talentShortageIndex: 85,
    emergingMarket: false,
    topSectors: ['Manufacturing', 'Construction & MEP', 'Healthcare & Nursing'],
    keyInsight: 'Regional manufacturing and trade technician sponsorship thresholds remain favorable.',
    sampleLabel: 'Illustrative Market Baseline',
  },
  {
    country: 'Netherlands',
    region: 'Europe',
    visaFramework: 'IND Recognized Sponsor Highly Skilled Migrant',
    demandGrowthPct: 11.4,
    regulatoryEaseScore: 79,
    wageCompetitivenessScore: 83,
    talentShortageIndex: 77,
    emergingMarket: false,
    topSectors: ['Logistics & Supply Chain', 'IT & Engineering', 'Manufacturing'],
    keyInsight: 'Rotterdam maritime & cold-chain hubs anchor recurring technical staffing needs.',
    sampleLabel: 'Illustrative Market Baseline',
  },
];

export interface GlobalIndustryTrend {
  sector: IndustrySector;
  globalDemandGrowthPct: number;
  avgPlacementCycleDays: number;
  complianceIntensity: 'Moderate' | 'High' | 'Strict';
  trendSummary: string;
}

export const GLOBAL_INDUSTRY_TRENDS: GlobalIndustryTrend[] = [
  {
    sector: 'Healthcare & Nursing',
    globalDemandGrowthPct: 21.3,
    avgPlacementCycleDays: 58,
    complianceIntensity: 'Strict',
    trendSummary: 'Licensing exam preparation (OSCE/NCLEX/B2) differentiates high-converting agencies.',
  },
  {
    sector: 'Construction & MEP',
    globalDemandGrowthPct: 23.0,
    avgPlacementCycleDays: 34,
    complianceIntensity: 'Moderate',
    trendSummary: 'Mega-project block mobilizations favor partners with pre-tested trade hubs.',
  },
  {
    sector: 'IT & Engineering',
    globalDemandGrowthPct: 16.4,
    avgPlacementCycleDays: 42,
    complianceIntensity: 'Moderate',
    trendSummary: 'Embedded systems, industrial automation, and cloud security roles command highest fees.',
  },
  {
    sector: 'Logistics & Supply Chain',
    globalDemandGrowthPct: 17.8,
    avgPlacementCycleDays: 31,
    complianceIntensity: 'Moderate',
    trendSummary: 'Cold-chain, maritime port dispatch, and automated fulfillment centers lead hiring.',
  },
  {
    sector: 'Hospitality & Tourism',
    globalDemandGrowthPct: 15.1,
    avgPlacementCycleDays: 28,
    complianceIntensity: 'Moderate',
    trendSummary: 'Seasonal resort and culinary cohorts show rapid contract turnaround.',
  },
  {
    sector: 'Manufacturing',
    globalDemandGrowthPct: 14.5,
    avgPlacementCycleDays: 39,
    complianceIntensity: 'High',
    trendSummary: 'Semiconductor cleanroom & CNC precision trades drive cross-border sponsorship.',
  },
];

export interface ExplainableOpportunityScore {
  totalScore: number;
  components: {
    label: string;
    weightPct: number;
    rawValue: number;
    contribution: number;
    sourceType: 'Live Workspace Data' | 'Illustrative Market Baseline';
    explanation: string;
  }[];
}

export function computeExplainableMarketScore(
  country: string,
  industry: string,
  buyers: BuyerRecord[],
  opportunities: OpportunityRecord[],
): ExplainableOpportunityScore {
  const baseline = COUNTRY_MARKET_BASELINES.find(
    (c) => c.country.toLowerCase() === country.toLowerCase(),
  );
  const trend = GLOBAL_INDUSTRY_TRENDS.find(
    (t) => t.sector.toLowerCase() === industry.toLowerCase(),
  );

  const matchingBuyers = buyers.filter(
    (b) =>
      b.country.toLowerCase() === country.toLowerCase() &&
      (!industry || industry === 'All' || b.sector === industry),
  );
  const countryBuyers = buyers.filter(
    (b) => b.country.toLowerCase() === country.toLowerCase(),
  );
  const liveDemand = (matchingBuyers.length ? matchingBuyers : countryBuyers).reduce(
    (sum, b) => sum + b.annualDemand,
    0,
  );
  const convertedCount = countryBuyers.filter((b) => b.stage === 'Converted').length;
  const liveConversionBonus =
    countryBuyers.length > 0
      ? Math.min(100, Math.round((convertedCount / countryBuyers.length) * 100))
      : 0;
  const livePresenceScore = Math.min(
    100,
    countryBuyers.length * 18 + Math.min(40, Math.round(liveDemand / 15)),
  );
  const openOppCount = opportunities.filter(
    (o) =>
      o.country.toLowerCase() === country.toLowerCase() &&
      o.status !== 'Archived',
  ).length;
  const oppMomentumScore = Math.min(100, openOppCount * 25 + liveConversionBonus * 0.5);

  const shortageScore = baseline?.talentShortageIndex ?? 72;
  const growthScore = Math.min(
    100,
    Math.round(((baseline?.demandGrowthPct ?? 12) + (trend?.globalDemandGrowthPct ?? 14)) * 2.1),
  );
  const regulatoryScore = baseline?.regulatoryEaseScore ?? 70;

  const components = [
    {
      label: 'Illustrative Talent Shortage Index',
      weightPct: 25,
      rawValue: shortageScore,
      contribution: Math.round(shortageScore * 0.25),
      sourceType: 'Illustrative Market Baseline' as const,
      explanation: `${country} employer skill gap index (${shortageScore}/100).`,
    },
    {
      label: 'Illustrative Sector & Country Growth',
      weightPct: 25,
      rawValue: growthScore,
      contribution: Math.round(growthScore * 0.25),
      sourceType: 'Illustrative Market Baseline' as const,
      explanation: `Combined ${baseline?.demandGrowthPct ?? 12}% country & ${trend?.globalDemandGrowthPct ?? 14}% sector growth.`,
    },
    {
      label: 'Visa & Regulatory Ease',
      weightPct: 20,
      rawValue: regulatoryScore,
      contribution: Math.round(regulatoryScore * 0.2),
      sourceType: 'Illustrative Market Baseline' as const,
      explanation: `${baseline?.visaFramework ?? 'Standard employment sponsorship'} (${regulatoryScore}/100).`,
    },
    {
      label: 'Live Workspace Buyer Footprint',
      weightPct: 20,
      rawValue: livePresenceScore,
      contribution: Math.round(livePresenceScore * 0.2),
      sourceType: 'Live Workspace Data' as const,
      explanation: `${countryBuyers.length} saved buyers (${liveDemand.toLocaleString()} annual roles) in your database.`,
    },
    {
      label: 'Live Conversion & Radar Momentum',
      weightPct: 10,
      rawValue: Math.round(oppMomentumScore),
      contribution: Math.round(oppMomentumScore * 0.1),
      sourceType: 'Live Workspace Data' as const,
      explanation: `${convertedCount} converted buyers & ${openOppCount} active opportunities in ${country}.`,
    },
  ];

  const totalScore = Math.min(
    100,
    Math.max(0, components.reduce((acc, c) => acc + c.contribution, 0)),
  );

  return { totalScore, components };
}
