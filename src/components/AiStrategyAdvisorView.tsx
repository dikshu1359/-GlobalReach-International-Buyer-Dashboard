import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { useGlobalReach } from '../context/GlobalReachContext';
import { DashboardView } from '../types/buyer';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: string;
}

const SUGGESTED_PROMPTS = [
  'Which country should I target next based on my stored buyers?',
  'Which buyers in my database match Healthcare & Nursing?',
  'Show my near-conversion leads and pending follow-up priorities.',
  'Summarize my top-scoring opportunities and execution bottlenecks.',
];

export const AiStrategyAdvisorView: React.FC = () => {
  const {
    buyers,
    opportunities,
    tasks,
    capabilities,
    getAuthToken,
    setActiveView,
    logActivity,
  } = useGlobalReach();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: capabilities.geminiConfigured
        ? 'Connected to Live Gemini Strategy Advisor. Ask any question about your saved buyers, target countries, conversion pipeline, or priority opportunities.'
        : 'Running in Rule-Based Workspace Analyzer (Demo Mode) because no server GEMINI_API_KEY is configured. All recommendations are computed deterministically from your real stored buyers, opportunities, and tasks.',
      mode: capabilities.geminiConfigured ? 'live-ai' : 'rule-based-demo',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAsk = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    setError('');
    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Authentication session required to query Strategy Advisor.');
      }

      const res = await fetch('/api/strategy-advisor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: q,
          buyers: buyers.map((b) => ({
            companyName: b.companyName,
            country: b.country,
            sector: b.sector,
            stage: b.stage,
            annualDemand: b.annualDemand,
            technique: b.technique,
            followUpDate: b.followUpDate,
          })),
          opportunities: opportunities.map((o) => ({
            title: o.title,
            country: o.country,
            industry: o.industry,
            priority: o.priority,
            score: o.score,
            status: o.status,
          })),
          tasks: tasks.map((t) => ({
            title: t.title,
            priority: t.priority,
            status: t.status,
            dueDate: t.dueDate,
          })),
        }),
      });

      const payload = (await res.json()) as {
        reply?: string;
        mode?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error || 'Strategy Advisor request failed.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: payload.reply || 'No response returned.',
          mode: payload.mode,
        },
      ]);
      await logActivity(
        'ADVISOR_QUERY',
        'AI Strategy Advisor',
        `Queried advisor: "${q.slice(0, 90)}"`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach Strategy Advisor.',
      );
    } finally {
      setLoading(false);
    }
  };

  const quickLinks: { label: string; view: DashboardView }[] = [
    { label: 'Buyer Database', view: 'database' },
    { label: 'Market Intelligence', view: 'market-intelligence' },
    { label: 'Opportunity Radar', view: 'opportunity-radar' },
    { label: 'Workflow Tasks', view: 'workflow-automation' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Strategy Context Panel */}
      <aside className="space-y-4">
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#252447]">
              Advisor Engine Mode
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                capabilities.geminiConfigured
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-[#E9E4FF] text-[#635BFF]'
              }`}
            >
              {capabilities.geminiConfigured
                ? 'Live Gemini AI'
                : 'Rule-Based Workspace Analyzer (Demo Mode)'}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {capabilities.geminiConfigured
              ? 'Queries are answered via server-side Gemini grounded strictly in your stored Firestore records.'
              : 'No GEMINI_API_KEY is configured on the server. The advisor computes answers deterministically from your live Firestore buyers, opportunities, and follow-up tasks without inventing data.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Live Context Grounding
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#F5F4FF]">
              <div className="font-mono text-lg font-bold text-[#252447]">
                {buyers.length}
              </div>
              <div className="text-[10px] text-slate-500">Buyers</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F5F4FF]">
              <div className="font-mono text-lg font-bold text-[#635BFF]">
                {opportunities.length}
              </div>
              <div className="text-[10px] text-slate-500">Opportunities</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F5F4FF]">
              <div className="font-mono text-lg font-bold text-emerald-700">
                {tasks.filter((t) => t.status !== 'Completed').length}
              </div>
              <div className="text-[10px] text-slate-500">Open Tasks</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Suggested Strategy Prompts
          </h3>
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleAsk(prompt)}
              disabled={loading}
              className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F5F4FF] hover:bg-[#E9E4FF] text-xs font-medium text-[#252447] transition-colors flex items-center justify-between gap-2"
            >
              <span>{prompt}</span>
              <Sparkles size={13} className="text-[#635BFF] shrink-0" />
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-xs space-y-2">
          <div className="text-xs font-bold text-[#252447]">Jump to Module</div>
          <div className="grid grid-cols-2 gap-2">
            {quickLinks.map((q) => (
              <button
                key={q.view}
                type="button"
                onClick={() => setActiveView(q.view)}
                className="px-2.5 py-2 rounded-xl border border-indigo-100 text-[11px] font-semibold text-[#252447] hover:border-[#635BFF] flex items-center justify-between"
              >
                <span className="truncate">{q.label}</span>
                <ArrowRight size={12} className="text-[#635BFF] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Chat Workspace */}
      <section className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 shadow-xs flex flex-col min-h-[540px] max-h-[720px]">
        <div className="px-5 py-4 border-b border-indigo-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] text-white flex items-center justify-center">
              <Bot size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#252447]">
                Business Strategy Advisor
              </h2>
              <p className="text-[11px] text-slate-500">
                Grounded in your live authenticated workspace records
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#E9E4FF] text-[#635BFF] flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F5F4FF] text-[#252447] border border-indigo-100'
                }`}
              >
                {m.text}
                {m.mode && (
                  <div className="mt-2 pt-1.5 border-t border-indigo-200/50 text-[10px] text-slate-500">
                    Source:{' '}
                    {m.mode === 'live-ai'
                      ? 'Gemini Live Model'
                      : 'Deterministic Workspace Analyzer (Demo Mode)'}
                  </div>
                )}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-[#252447] text-white flex items-center justify-center shrink-0">
                  <User size={15} />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-500 italic">
              Analyzing your saved buyers, opportunities, and tasks...
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <ShieldAlert size={14} />
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="p-4 border-t border-indigo-100 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about target markets, matching buyers, pipeline priorities..."
            className="flex-1 px-4 py-2.5 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
          >
            <Send size={14} />
            Ask Advisor
          </button>
        </form>
      </section>
    </div>
  );
};
