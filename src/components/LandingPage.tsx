import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  Compass,
  Database,
  FileSpreadsheet,
  Globe2,
  Menu,
  Network,
  PenLine,
  Radar,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  Webhook,
  Workflow,
  X,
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
import { BuyerRecord, DashboardView, ExportHistoryEntry } from '../types/buyer';
import { API_CATALOG_BUYERS, SEED_BUYERS } from '../data/seedBuyers';
import { GlobalReachGlobe } from './GlobalReachGlobe';

interface LandingPageProps {
  buyers: BuyerRecord[];
  exportHistory: ExportHistoryEntry[];
  isAuthenticated: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onExploreDashboard: (targetTab?: DashboardView) => void;
}

const ILLUSTRATIVE_STATS = [
  { label: 'International Buyers', value: '645+', note: 'Illustrative sample benchmark' },
  { label: 'Countries Covered', value: '24', note: 'Illustrative sample benchmark' },
  { label: 'Industries', value: '12', note: 'Illustrative sample benchmark' },
  { label: 'Export Activities', value: '1,420', note: 'Illustrative sample benchmark' },
];

const CORE_FEATURES = [
  {
    title: 'International Buyer Discovery',
    description:
      'Find and explore potential international business buyers across priority hiring corridors and sectors.',
    icon: Search,
    accent: 'bg-[#635BFF]/12 text-[#635BFF]',
  },
  {
    title: 'API Export',
    description:
      'Automated JSON feed imports from the Registry catalog or custom HTTPS endpoints with server-side validation.',
    icon: Webhook,
    accent: 'bg-[#53B9F5]/15 text-[#0284C7]',
  },
  {
    title: 'Manual Export',
    description:
      'Add verified buyer records manually or bulk-import .xlsx and .csv spreadsheets with duplicate detection.',
    icon: PenLine,
    accent: 'bg-[#B9A5FF]/25 text-[#5B4CE6]',
  },
  {
    title: 'Global Market Intelligence',
    description:
      'Analyze country demand, compare markets side-by-side, inspect explainable opportunity scores, and save reports.',
    icon: Compass,
    accent: 'bg-[#70DCC0]/25 text-[#0F766E]',
  },
  {
    title: 'Opportunity Radar & Strategy AI',
    description:
      'Track high-priority opportunities and ask grounded strategy questions against your live stored workspace data.',
    icon: Radar,
    accent: 'bg-[#635BFF]/12 text-[#635BFF]',
  },
  {
    title: 'Relationship & Workflow Automation',
    description:
      'Visualize company connections, run rule-based follow-up automations, and export formatted Excel, CSV, JSON, or PDF.',
    icon: Workflow,
    accent: 'bg-[#53B9F5]/15 text-[#0284C7]',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discover',
    description: 'Research target international countries, industries, and employer demand.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Collect',
    description: 'Import buyers via API Export endpoints, spreadsheets, or manual entry.',
    icon: Upload,
  },
  {
    step: '03',
    title: 'Organize & Automate',
    description: 'Connect relationships, track opportunities, and trigger follow-up workflows.',
    icon: Database,
  },
  {
    step: '04',
    title: 'Export & Scale',
    description: 'Download .xlsx, .csv, .json, and PDF reports backed by live metrics.',
    icon: FileSpreadsheet,
  },
];

const HERO_PARTICLES = [
  { top: '14%', left: '8%', size: 6, delay: 0 },
  { top: '28%', left: '22%', size: 4, delay: 0.6 },
  { top: '65%', left: '12%', size: 5, delay: 1.1 },
  { top: '20%', left: '78%', size: 6, delay: 0.3 },
  { top: '76%', left: '86%', size: 5, delay: 0.9 },
  { top: '46%', left: '52%', size: 4, delay: 1.4 },
];

const CHART_COLORS = ['#635BFF', '#53B9F5', '#70DCC0', '#B9A5FF', '#4F46E5', '#0EA5E9'];

export const LandingPage: React.FC<LandingPageProps> = ({
  buyers,
  exportHistory,
  isAuthenticated,
  onOpenLogin,
  onOpenRegister,
  onExploreDashboard,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<
    'overview' | 'database' | 'intelligence' | 'exports'
  >('overview');

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState('');

  // Show authenticated live workspace records when signed in, or clearly labeled sample preview records on public landing
  const previewBuyers = isAuthenticated && buyers.length > 0 ? buyers : SEED_BUYERS;
  const isShowingSamplePreview = !isAuthenticated || buyers.length === 0;

  const liveMetrics = useMemo(() => {
    const countriesMap = new Map<string, { country: string; buyers: number; demand: number }>();
    for (const b of previewBuyers) {
      const existing = countriesMap.get(b.country) ?? {
        country: b.country,
        buyers: 0,
        demand: 0,
      };
      existing.buyers += 1;
      existing.demand += b.annualDemand;
      countriesMap.set(b.country, existing);
    }

    const countryChartData = Array.from(countriesMap.values())
      .sort((a, b) => b.demand - a.demand)
      .slice(0, 6);

    const convertedCount = previewBuyers.filter((b) => b.stage === 'Converted').length;
    const totalDemand = previewBuyers.reduce((acc, b) => acc + b.annualDemand, 0);

    return {
      totalBuyers: previewBuyers.length,
      countriesCovered: countriesMap.size,
      convertedCount,
      totalDemand,
      countryChartData,
    };
  }, [previewBuyers]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      return;
    }
    setContactStatus(
      `Inquiry noted for ${contactName.trim()}. Public contact form is a preview — sign in to use your workspace Communication Studio.`,
    );
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  return (
    <div id="home" className="min-h-screen bg-[#F3F1FF] text-[#252447] overflow-x-hidden">
      {/* 1. Sticky Responsive Navbar */}
      <header className="sticky top-0 z-40 bg-[#0F0C29]/90 backdrop-blur-md border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#home"
            className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <Globe2 size={20} className="text-[#70DCC0]" />
            GLOBALREACH
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-indigo-100"
          >
            <a href="#home" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#about" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#contact" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 text-sm font-medium text-indigo-100 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Dashboard' : 'Login'}
            </button>
            <button
              type="button"
              onClick={isAuthenticated ? () => onExploreDashboard('overview') : onOpenRegister}
              className="px-4 py-2 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] shadow-md shadow-[#635BFF]/30 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg text-indigo-100 hover:bg-white/10"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#16123E] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-indigo-100">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Home</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">How It Works</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">About</a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Contact</a>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="flex-1 py-2 text-sm font-medium text-white border border-white/25 rounded-xl"
              >
                {isAuthenticated ? 'Dashboard' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (isAuthenticated) onExploreDashboard('overview');
                  else onOpenRegister();
                }}
                className="flex-1 py-2 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5]"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Dark Navy & Purple Gradient Hero Section */}
      <section className="relative bg-gradient-to-br from-[#0F0C29] via-[#1B1752] to-[#292074] text-white pt-12 pb-20 lg:pt-16 lg:pb-24 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-[540px] h-[540px] rounded-full bg-[#635BFF]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/5 w-[480px] h-[480px] rounded-full bg-[#53B9F5]/20 blur-3xl"
        />

        {HERO_PARTICLES.map((p, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            animate={{ y: [0, -10, 0], opacity: [0.35, 0.85, 0.35] }}
            transition={{ duration: 4 + idx * 0.5, repeat: Infinity, delay: p.delay }}
            style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
            className="pointer-events-none absolute rounded-full bg-[#70DCC0]"
          />
        ))}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs sm:text-sm font-semibold text-[#70DCC0] tracking-wide">
              Discover Global Opportunities · Connect With the Right Buyers · Grow Without Borders
            </p>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
              Discover Global Buyers. Expand Your Business Beyond Borders.
            </h1>

            <p className="text-base sm:text-lg text-indigo-100/90 leading-relaxed max-w-xl">
              Find potential international buyers, analyze market opportunity scores, map business relationships, automate follow-ups, and export structured Excel datasets from one connected platform.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#platform-preview"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] shadow-lg shadow-[#635BFF]/30 hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                Explore Platform
                <ArrowRight size={16} />
              </a>
              <button
                type="button"
                onClick={isAuthenticated ? () => onExploreDashboard('overview') : onOpenRegister}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-white/10 border border-white/25 rounded-xl hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                {isAuthenticated ? 'Open Workspace' : 'Get Started'}
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-indigo-200">
              <span>API &amp; Manual Export</span>
              <span aria-hidden="true">·</span>
              <span>Market Intelligence &amp; Opportunity Radar</span>
              <span aria-hidden="true">·</span>
              <span>Drag globe to inspect corridors</span>
            </div>
          </motion.div>

          {/* 3D Interactive Globe Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl bg-[#110E36]/85 border border-indigo-400/25 shadow-2xl shadow-black/40 p-4 sm:p-6">
              <div className="h-[350px] sm:h-[420px] w-full relative">
                <GlobalReachGlobe />
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { country: 'USA', count: '250 Buyers', accent: 'border-t-[#53B9F5]' },
                  { country: 'UK', count: '180 Buyers', accent: 'border-t-[#70DCC0]' },
                  { country: 'Canada', count: '120 Buyers', accent: 'border-t-[#B9A5FF]' },
                  { country: 'Australia', count: '95 Buyers', accent: 'border-t-[#635BFF]' },
                ].map((item) => (
                  <div
                    key={item.country}
                    className={`bg-white/95 rounded-xl px-3 py-2.5 border border-indigo-100 border-t-2 ${item.accent}`}
                  >
                    <div className="text-xs font-bold text-[#252447]">{item.country}</div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-[#635BFF] mt-0.5">
                      {item.count}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Illustrative sample
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-indigo-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#252447] truncate">
                      Al Noor Medical Staffing LLC
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Dubai, UAE · Healthcare · Sample Record
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0F766E] tabular-nums shrink-0">
                    185 roles
                  </span>
                </div>

                <div className="bg-white/95 rounded-xl px-3.5 py-2.5 border border-indigo-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#252447] truncate">
                      Connected Intelligence Suite
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Radar · Network Graph · .XLSX / PDF
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#635BFF] shrink-0">
                    16 Modules
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Illustrative Statistics Section */}
      <section className="-mt-8 relative z-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-white border border-indigo-200/80 rounded-2xl shadow-lg shadow-indigo-950/5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-indigo-100">
            <div>
              <h2 className="text-lg font-bold text-[#252447]">
                Global Recruitment Network Overview
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Illustrative benchmark metrics. Sign in to track live buyer counts, conversion rates, and exports from your private database.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#635BFF]">
              Clearly Labeled Sample Benchmarks
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
            {ILLUSTRATIVE_STATS.map((stat) => (
              <div key={stat.label} className="space-y-1">
                <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                <div className="text-3xl font-bold text-[#252447] font-mono tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs text-slate-400">{stat.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Features Section */}
      <section id="features" className="py-16 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="max-w-2xl space-y-3 mb-10">
          <p className="text-xs font-semibold text-[#635BFF] tracking-wide">
            Unified Platform Capabilities
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#252447] [text-wrap:balance]">
            Everything needed to discover, connect, automate, and export global buyers
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Built around one connected data core so every buyer update, opportunity score, and workflow rule stays synchronized.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CORE_FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="bg-white border border-indigo-100 rounded-2xl p-6 shadow-xs hover:shadow-lg hover:shadow-indigo-950/5 hover:-translate-y-0.5 transition-all"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${feature.accent}`}
                >
                  <Icon size={20} />
                </div>
                <h3 className="text-lg font-bold text-[#252447]">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <p className="text-xs font-semibold text-[#635BFF] tracking-wide">
            How It Works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#252447]">
            Four connected stages from market insight to export
          </h2>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-[#635BFF]/30 via-[#53B9F5]/40 to-[#70DCC0]/40"
          />
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                className="relative bg-white border border-indigo-100 rounded-2xl p-6 shadow-xs"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] text-white flex items-center justify-center shadow-sm">
                    <Icon size={20} />
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#635BFF] tabular-nums">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#252447]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 6. Interactive Platform Preview */}
      <section id="platform-preview" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#635BFF] tracking-wide">
              {isShowingSamplePreview ? 'Interactive Sample Workspace Preview' : 'Live Workspace Preview'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#252447]">
              Inside the GLOBALREACH Command Center
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {isShowingSamplePreview
                ? 'Explore sample buyer records, country demand charts, and intelligence tools below. Sign in to connect your persistent database.'
                : 'Previewing live counts and records directly from your authenticated database.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExploreDashboard('overview')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl bg-[#252447] hover:bg-[#191836] transition-colors whitespace-nowrap shrink-0"
          >
            Open Full Dashboard
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="bg-white border border-indigo-200/80 rounded-2xl shadow-xl shadow-indigo-950/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-3 bg-[#E9E4FF]/65 border-b lg:border-b-0 lg:border-r border-indigo-200/70 p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 px-2 pb-4 border-b border-indigo-200/70">
                <Globe2 size={16} className="text-[#635BFF]" />
                <span className="text-sm font-bold text-[#252447]">GLOBALREACH</span>
              </div>
              <div className="mt-3 flex lg:flex-col gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'overview', label: 'Analytics & Overview', icon: BarChart3 },
                    { id: 'database', label: 'Buyer Database', icon: Database },
                    { id: 'intelligence', label: 'Intelligence Modules', icon: Sparkles },
                    { id: 'exports', label: 'API & Export Activity', icon: FileSpreadsheet },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`px-3 py-2 text-left text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                        previewTab === tab.id
                          ? 'bg-[#635BFF] text-white shadow-sm'
                          : 'text-[#252447] hover:bg-white/70'
                      }`}
                    >
                      <Icon size={14} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden lg:block pt-4 border-t border-indigo-200/70 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-[#252447]">
                {isShowingSamplePreview ? 'Sample Preview Data' : 'Live Cloud Sync'}
              </div>
              <div className="font-mono tabular-nums">
                {liveMetrics.totalBuyers} buyer records
              </div>
            </div>
          </div>

          <div className="lg:col-span-9 p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F3F1FF] border border-indigo-100">
                <div className="text-xs text-slate-500">Total Buyers</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#252447]">
                  {liveMetrics.totalBuyers}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F3F1FF] border border-indigo-100">
                <div className="text-xs text-slate-500">Countries</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#252447]">
                  {liveMetrics.countriesCovered}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F3F1FF] border border-indigo-100">
                <div className="text-xs text-slate-500">Converted Leads</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#0F766E]">
                  {liveMetrics.convertedCount}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F3F1FF] border border-indigo-100">
                <div className="text-xs text-slate-500">Annual Demand</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#635BFF]">
                  {liveMetrics.totalDemand.toLocaleString()}
                </div>
              </div>
            </div>

            {previewTab === 'overview' && (
              <div className="border border-indigo-100 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-[#252447]">
                    Annual Hiring Demand by Country ({isShowingSamplePreview ? 'Sample Preview' : 'Live Data'})
                  </h3>
                  <span className="text-xs text-slate-500">Top 6 countries</span>
                </div>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={liveMetrics.countryChartData}
                      margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="country" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="demand" name="Annual Demand" radius={[6, 6, 0, 0]}>
                        {liveMetrics.countryChartData.map((entry, idx) => (
                          <Cell
                            key={entry.country}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {previewTab === 'database' && (
              <div className="border border-indigo-100 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F3F1FF] border-b border-indigo-100 text-slate-600">
                      <th className="px-3.5 py-2.5">Company</th>
                      <th className="px-3.5 py-2.5">Country</th>
                      <th className="px-3.5 py-2.5">Sector</th>
                      <th className="px-3.5 py-2.5 text-right">Demand</th>
                      <th className="px-3.5 py-2.5">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewBuyers.slice(0, 5).map((b) => (
                      <tr key={b.id}>
                        <td className="px-3.5 py-2.5 font-semibold text-[#252447]">{b.companyName}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{b.country}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{b.sector}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-medium">
                          {b.annualDemand}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#635BFF] font-semibold">{b.stage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {previewTab === 'intelligence' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    title: 'Global Market Intelligence',
                    desc: 'Country comparisons, explainable Market Opportunity Scores, and saved market reports.',
                    icon: Compass,
                    view: 'market-intelligence' as DashboardView,
                  },
                  {
                    title: 'Business Strategy Advisor',
                    desc: 'Ask target country and matching-company strategy questions grounded in your saved data.',
                    icon: Bot,
                    view: 'ai-advisor' as DashboardView,
                  },
                  {
                    title: 'Business Relationship Graph',
                    desc: 'Connect companies, map partnerships/subsidiaries, and log interaction timelines.',
                    icon: Network,
                    view: 'relationships' as DashboardView,
                  },
                  {
                    title: 'Smart Workflow Automation',
                    desc: 'Trigger follow-up tasks and reminders automatically when opportunities or stages change.',
                    icon: Workflow,
                    view: 'workflow-automation' as DashboardView,
                  },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.title}
                      type="button"
                      onClick={() => onExploreDashboard(mod.view)}
                      className="text-left p-4 rounded-xl border border-indigo-100 bg-[#F3F1FF]/60 hover:bg-[#F3F1FF] transition-colors space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-sm font-bold text-[#252447]">
                        <Icon size={16} className="text-[#635BFF]" />
                        {mod.title}
                      </div>
                      <p className="text-xs text-slate-600">{mod.desc}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {previewTab === 'exports' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-indigo-100 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F3F1FF] border-b border-indigo-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#252447]">Registry API Feed (Sample)</span>
                    <button
                      type="button"
                      onClick={() => onExploreDashboard('api-export')}
                      className="font-semibold text-[#635BFF]"
                    >
                      Open API Export →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {API_CATALOG_BUYERS.slice(0, 3).map((item) => (
                      <div key={item.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-[#252447] truncate">{item.companyName}</div>
                          <div className="text-slate-500 truncate">{item.city}, {item.country}</div>
                        </div>
                        <span className="font-mono font-semibold text-[#635BFF] shrink-0">
                          {item.annualDemand}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-indigo-100 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#252447]">Recent Export Activity</h3>
                    <button
                      type="button"
                      onClick={() => onExploreDashboard('export-history')}
                      className="text-xs font-semibold text-[#635BFF]"
                    >
                      Export Center →
                    </button>
                  </div>
                  {exportHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      Sign in and generate .xlsx, .csv, .json, or .pdf reports to track export audit logs here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {exportHistory.slice(0, 3).map((exp) => (
                        <div key={exp.id} className="py-2 flex items-center justify-between text-xs">
                          <span className="font-mono font-medium text-[#252447] truncate">{exp.filename}</span>
                          <span className="font-mono text-slate-500 shrink-0">{exp.exportedAt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Why GLOBALREACH */}
      <section id="about" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold text-[#635BFF] tracking-wide">Why GLOBALREACH</p>
            <h2 className="text-3xl font-bold tracking-tight text-[#252447] [text-wrap:balance]">
              Built for agencies managing cross-border buyer intelligence
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Replace disconnected spreadsheets with a real-time database connecting buyer discovery, opportunity scoring, relationship mapping, and export execution.
            </p>
            <ul className="space-y-3 pt-2">
              {[
                'Connected single-source-of-truth buyer & CRM pipeline',
                'API Export & Manual spreadsheet import with deduplication',
                'Explainable country & industry Market Opportunity Scores',
                'Rule-driven follow-up tasks & dependency tracking',
                'Instant .xlsx, .csv, .json & PDF intelligence reporting',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-[#70DCC0]/25 text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
                    <Check size={13} />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white border border-indigo-200/80 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#635BFF]/10 text-[#635BFF] flex items-center justify-center">
                  <Webhook size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#252447]">API Export</h3>
                  <p className="text-xs text-slate-500">Automated feed retrieval</p>
                </div>
              </div>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>· Built-in Registry API demo catalog</li>
                <li>· Custom HTTPS JSON endpoint proxy</li>
                <li>· One-click directory synchronization</li>
                <li>· Raw JSON payload inspection</li>
              </ul>
            </div>

            <div className="bg-white border border-indigo-200/80 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#70DCC0]/25 text-[#0F766E] flex items-center justify-center">
                  <PenLine size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#252447]">Manual Export</h3>
                  <p className="text-xs text-slate-500">Human-led research</p>
                </div>
              </div>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>· Structured employer registration</li>
                <li>· Bulk .xlsx &amp; .csv sheet parsing</li>
                <li>· Duplicate check before database merge</li>
                <li>· Scheduled follow-up date triggers</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CTA */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-r from-[#0F0C29] via-[#2B2278] to-[#635BFF] text-white p-8 sm:p-12 shadow-xl shadow-indigo-950/15 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to Expand Into New International Markets?
            </h2>
            <p className="text-sm sm:text-base text-indigo-100">
              Create an account or sign in to initialize your persistent GLOBALREACH workspace and start tracking buyers, opportunities, and exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenRegister}
              className="px-5 py-3 text-sm font-semibold text-[#252447] bg-white rounded-xl hover:bg-indigo-50 transition-colors whitespace-nowrap"
            >
              Create Your Workspace
            </button>
            <button
              type="button"
              onClick={() => onExploreDashboard('overview')}
              className="px-5 py-3 text-sm font-semibold text-white border border-white/30 bg-white/10 rounded-xl hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* 9. Contact & Footer */}
      <footer id="contact" className="mt-12 bg-white border-t border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <div className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-[#252447]">
              <Globe2 size={20} className="text-[#635BFF]" />
              GLOBALREACH
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              International Buyer Intelligence &amp; Opportunity Management Platform for recruitment agencies and global business development teams.
            </p>
            <div className="text-xs text-slate-500 flex items-center gap-2 pt-1">
              <ShieldCheck size={14} className="text-[#635BFF]" />
              <span>Cloud-Persisted Buyer Intelligence</span>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-2.5 text-sm">
            <div className="font-bold text-[#252447]">Navigation</div>
            <ul className="space-y-1.5 text-slate-600">
              <li><a href="#home" className="hover:text-[#635BFF]">Home</a></li>
              <li><a href="#features" className="hover:text-[#635BFF]">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-[#635BFF]">How It Works</a></li>
              <li><a href="#about" className="hover:text-[#635BFF]">About</a></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2.5 text-sm">
            <div className="font-bold text-[#252447]">Modules</div>
            <ul className="space-y-1.5 text-slate-600">
              <li>
                <button type="button" onClick={() => onExploreDashboard('database')} className="hover:text-[#635BFF]">
                  Buyer Database
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onExploreDashboard('market-intelligence')} className="hover:text-[#635BFF]">
                  Market Intelligence
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onExploreDashboard('opportunity-radar')} className="hover:text-[#635BFF]">
                  Opportunity Radar
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onExploreDashboard('export-history')} className="hover:text-[#635BFF]">
                  Export History
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="text-sm font-bold text-[#252447]">Contact</div>
            <form onSubmit={handleContactSubmit} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your name"
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#635BFF]"
                />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Email address"
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#635BFF]"
                />
              </div>
              <textarea
                rows={2}
                required
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Ask about international buyer workflows..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#635BFF]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg bg-[#635BFF] hover:bg-[#4B44D6]"
              >
                <Send size={12} />
                Send Message
              </button>
            </form>
            {contactStatus && (
              <p className="text-xs font-medium text-emerald-700">{contactStatus}</p>
            )}
          </div>
        </div>

        <div className="border-t border-indigo-100 py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} GLOBALREACH. International Buyer Intelligence Platform.</span>
          <span>Discover Global Opportunities. Connect With the Right Buyers. Grow Without Borders.</span>
        </div>
      </footer>
    </div>
  );
};
