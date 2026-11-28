import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'node:http';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
      projectId?: string;
    };
    firebaseProjectId = raw.projectId || '';
  } catch {
    firebaseProjectId = '';
  }
}

if (firebaseProjectId && firebaseProjectId !== 'remixed-project-id') {
  if (!getApps().length) {
    initializeApp({ projectId: firebaseProjectId });
  }
}

interface AuthedRequest extends Request {
  authUser?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Sign in to continue.' });
    return;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const app = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
    const decoded = await getAuth(app).verifyIdToken(idToken);
    req.authUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:169.254.') ||
      lower.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validateExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Enter a valid HTTPS endpoint URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS external endpoints are permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Private or internal hostnames are not permitted.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('Private or loopback IP addresses are not permitted.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrBlockedIp(r.address))) {
    throw new Error('Endpoint resolves to a restricted network address.');
  }
  return parsed;
}

interface StrategyBuyerSummary {
  companyName: string;
  country: string;
  sector: string;
  stage: string;
  annualDemand: number;
  technique: string;
  followUpDate?: string;
}

interface StrategyOpportunitySummary {
  title: string;
  country: string;
  industry: string;
  priority: string;
  score: number;
  status: string;
}

interface StrategyTaskSummary {
  title: string;
  priority: string;
  status: string;
  dueDate?: string;
}

function buildRuleBasedStrategyReply(
  question: string,
  buyers: StrategyBuyerSummary[],
  opportunities: StrategyOpportunitySummary[],
  tasks: StrategyTaskSummary[],
): string {
  const q = question.toLowerCase();
  const totalBuyers = buyers.length;
  const converted = buyers.filter((b) => b.stage === 'Converted').length;
  const convRate = totalBuyers > 0 ? Math.round((converted / totalBuyers) * 100) : 0;

  const byCountry = new Map<string, { buyers: number; demand: number; converted: number }>();
  const bySector = new Map<string, { buyers: number; demand: number }>();
  for (const b of buyers) {
    const c = byCountry.get(b.country) ?? { buyers: 0, demand: 0, converted: 0 };
    c.buyers += 1;
    c.demand += Number(b.annualDemand) || 0;
    if (b.stage === 'Converted') c.converted += 1;
    byCountry.set(b.country, c);

    const s = bySector.get(b.sector) ?? { buyers: 0, demand: 0 };
    s.buyers += 1;
    s.demand += Number(b.annualDemand) || 0;
    bySector.set(b.sector, s);
  }

  const topCountries = Array.from(byCountry.entries())
    .sort((a, b) => b[1].demand - a[1].demand)
    .slice(0, 3);
  const topSectors = Array.from(bySector.entries())
    .sort((a, b) => b[1].demand - a[1].demand)
    .slice(0, 3);

  const highOpps = opportunities
    .filter((o) => o.priority === 'High' || o.priority === 'Critical')
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const pendingTasks = tasks.filter((t) => t.status !== 'Completed');
  const activePipeline = buyers.filter(
    (b) => b.stage === 'Interested' || b.stage === 'Negotiation',
  );

  if (totalBuyers === 0 && opportunities.length === 0) {
    return [
      'Your workspace currently has 0 stored buyers and 0 tracked opportunities.',
      '',
      'Recommended First Steps:',
      '1. Open Buyer Discovery or Manual Entry to add your target international buyers (or load the sample starter pack).',
      '2. Explore Global Market Intelligence to benchmark priority corridors and save high-scoring regions to Opportunity Radar.',
      '3. Once buyers are saved, ask me for country rankings, pipeline bottleneck checks, or matching buyer recommendations.',
    ].join('\n');
  }

  const sections: string[] = [];

  if (q.includes('country') || q.includes('market') || q.includes('where') || q.includes('target')) {
    sections.push(
      `Based on your ${totalBuyers} stored buyer records (${convRate}% converted):`,
      topCountries.length
        ? `• Top Demand Countries: ${topCountries
            .map(
              ([country, stats]) =>
                `${country} (${stats.demand.toLocaleString()} annual roles across ${stats.buyers} buyer${stats.buyers === 1 ? '' : 's'}, ${stats.converted} converted)`,
            )
            .join('; ')}.`
        : '• No country demand breakdown available yet.',
    );
  } else if (q.includes('match') || q.includes('compan') || q.includes('buyer') || q.includes('lead')) {
    const matched = buyers
      .filter((b) =>
        `${b.companyName} ${b.country} ${b.sector} ${b.stage}`.toLowerCase().includes(
          q.split(/\s+/).find((w) => w.length > 3 && !['which', 'match', 'buyer', 'buyers', 'company', 'companies', 'about', 'focus'].includes(w)) || '',
        ),
      )
      .slice(0, 4);
    const list = matched.length ? matched : buyers.slice(0, 4);
    sections.push(
      `Matching Buyers in Your Database (${list.length} shown):`,
      ...list.map(
        (b) =>
          `• ${b.companyName} (${b.country} · ${b.sector}) — Stage: ${b.stage}, Demand: ${b.annualDemand.toLocaleString()} roles`,
      ),
    );
  } else {
    sections.push(
      `Workspace Strategy Snapshot (${totalBuyers} buyers · ${opportunities.length} opportunities · ${pendingTasks.length} pending tasks):`,
      topCountries.length
        ? `• Leading Corridors: ${topCountries.map(([c, st]) => `${c} (${st.demand.toLocaleString()} roles)`).join(', ')}.`
        : '• Add buyers with country demand to rank corridors.',
      topSectors.length
        ? `• Highest-Demand Sectors: ${topSectors.map(([s, st]) => `${s} (${st.buyers} buyers, ${st.demand.toLocaleString()} roles)`).join(', ')}.`
        : '',
    );
  }

  if (activePipeline.length > 0) {
    sections.push(
      '',
      `Near-Conversion Pipeline (${activePipeline.length} in Interested/Negotiation):`,
      ...activePipeline
        .slice(0, 3)
        .map(
          (b) =>
            `• ${b.companyName} (${b.country}) — ${b.stage}, ${b.annualDemand.toLocaleString()} positions`,
        ),
    );
  }

  if (highOpps.length > 0) {
    sections.push(
      '',
      'Priority Opportunities to Act On:',
      ...highOpps.map(
        (o) => `• [${o.priority} · Score ${o.score}] ${o.title} (${o.country} · ${o.industry})`,
      ),
    );
  }

  if (pendingTasks.length > 0) {
    sections.push(
      '',
      `Execution Queue: You have ${pendingTasks.length} open follow-up task${pendingTasks.length === 1 ? '' : 's'} — prioritize "${pendingTasks[0].title}"${pendingTasks[0].dueDate ? ` (due ${pendingTasks[0].dueDate})` : ''}.`,
    );
  }

  return sections.filter((line) => line !== undefined).join('\n');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/capabilities', (_req: Request, res: Response) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      emailSendingConfigured: false,
      firebaseProjectConfigured: Boolean(
        firebaseProjectId && firebaseProjectId !== 'remixed-project-id',
      ),
    });
  });

  app.post(
    '/api/api-export/fetch',
    requireFirebaseAuth,
    async (req: AuthedRequest, res: Response) => {
      const body = req.body as { url?: unknown; bearerToken?: unknown };
      const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
      const token =
        typeof body?.bearerToken === 'string' ? body.bearerToken.trim() : '';

      if (!rawUrl) {
        res.status(400).json({ error: 'Endpoint URL is required.' });
        return;
      }

      try {
        const validated = await validateExternalUrl(rawUrl);
        const headers: Record<string, string> = {
          Accept: 'application/json',
          'User-Agent': 'GlobalReach-Workspace/1.0',
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const upstream = await fetch(validated.toString(), {
          method: 'GET',
          headers,
          redirect: 'manual',
          signal: AbortSignal.timeout(8000),
        });

        if (upstream.status >= 300 && upstream.status < 400) {
          res.status(400).json({
            error: 'Redirect responses from external endpoints are blocked for security.',
          });
          return;
        }

        if (!upstream.ok) {
          res.status(upstream.status).json({
            error: `Upstream endpoint returned HTTP ${upstream.status}.`,
          });
          return;
        }

        const text = await upstream.text();
        if (text.length > 1_000_000) {
          res.status(413).json({
            error: 'Endpoint response exceeded the 1 MB limit.',
          });
          return;
        }

        const parsed: unknown = JSON.parse(text);
        res.json({ payload: parsed });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to fetch external endpoint.';
        res.status(400).json({ error: message });
      }
    },
  );

  app.post(
    '/api/strategy-advisor',
    requireFirebaseAuth,
    async (req: AuthedRequest, res: Response) => {
      const body = req.body as {
        question?: unknown;
        buyers?: unknown;
        opportunities?: unknown;
        tasks?: unknown;
      };
      const question =
        typeof body?.question === 'string' ? body.question.trim() : '';
      if (!question || question.length > 1000) {
        res.status(400).json({ error: 'Provide a strategy question (1-1000 characters).' });
        return;
      }

      const buyers = Array.isArray(body?.buyers)
        ? (body.buyers.slice(0, 100) as StrategyBuyerSummary[])
        : [];
      const opportunities = Array.isArray(body?.opportunities)
        ? (body.opportunities.slice(0, 100) as StrategyOpportunitySummary[])
        : [];
      const tasks = Array.isArray(body?.tasks)
        ? (body.tasks.slice(0, 100) as StrategyTaskSummary[])
        : [];

      const geminiKey = process.env.GEMINI_API_KEY?.trim();
      if (!geminiKey) {
        const reply = buildRuleBasedStrategyReply(
          question,
          buyers,
          opportunities,
          tasks,
        );
        res.json({ mode: 'rule-based-demo', reply });
        return;
      }

      try {
        const contextPayload = {
          buyerCount: buyers.length,
          buyers: buyers.slice(0, 30),
          opportunities: opportunities.slice(0, 20),
          tasks: tasks.slice(0, 20),
        };

        const geminiRes = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are the GLOBALREACH Business Strategy Advisor for an international recruitment and buyer intelligence workspace. Answer concisely using ONLY the stored workspace data below—never invent companies, contracts, or metrics not present in the context.\n\nWorkspace Context:\n${JSON.stringify(contextPayload)}\n\nUser Question: ${question}`,
                    },
                  ],
                },
              ],
            }),
            signal: AbortSignal.timeout(15000),
          },
        );

        if (!geminiRes.ok) {
          const fallback = buildRuleBasedStrategyReply(
            question,
            buyers,
            opportunities,
            tasks,
          );
          res.json({
            mode: 'rule-based-demo',
            reply: `${fallback}\n\n(Note: Live AI model returned status ${geminiRes.status}; showing deterministic workspace analysis.)`,
          });
          return;
        }

        const json = (await geminiRes.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const aiText =
          json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          buildRuleBasedStrategyReply(question, buyers, opportunities, tasks);
        res.json({ mode: 'live-ai', reply: aiText });
      } catch {
        const fallback = buildRuleBasedStrategyReply(
          question,
          buyers,
          opportunities,
          tasks,
        );
        res.json({ mode: 'rule-based-demo', reply: fallback });
      }
    },
  );

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(3000, '0.0.0.0', () => {
    console.log('GLOBALREACH server listening on http://0.0.0.0:3000');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
