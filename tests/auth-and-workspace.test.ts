import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../server/app.ts';
import { isEmailConfigured, setMailSenderForTests } from '../server/email.ts';
import { MemoryTestStore, MongoDataStore, type DataStore } from '../server/store.ts';

class CookieJar {
  private cookies = new Map<string, string>();
  public lastSetCookies: string[] = [];

  capture(res: Response) {
    const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
    const rawList = typeof getSetCookie === 'function' ? getSetCookie.call(res.headers) : [];
    this.lastSetCookies = rawList;
    for (const line of rawList) {
      const [pair] = line.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (!value || /Max-Age=0/i.test(line)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  header(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }
}

async function apiRequest(
  baseUrl: string,
  jar: CookieJar | null,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    includeCsrf?: boolean;
    headers?: Record<string, string>;
  } = {},
) {
  const method = options.method || 'GET';
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (options.includeCsrf !== false && !headers['X-Requested-With']) {
    headers['X-Requested-With'] = 'XMLHttpRequest';
  }
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (jar) {
    const cookieHeader = jar.header();
    if (cookieHeader) headers.Cookie = cookieHeader;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (jar) {
    jar.capture(res);
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = { raw: text };
    }
  }
  return { status: res.status, headers: res.headers, json };
}

async function runTests() {
  let store: DataStore;
  let usingRealMongo = false;

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    store = new MongoDataStore();
    usingRealMongo = true;
  } else {
    store = new MemoryTestStore();
  }

  const { app } = createApp({ store });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object', 'Server failed to bind');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const emailA = `usera_${suffix}@example.com`;
  const emailB = `userb_${suffix}@example.com`;
  const initialPassword = 'StrongPassword1';
  const resetPassword = 'UpdatedPassword2';

  const jarA = new CookieJar();
  const jarB = new CookieJar();
  const anonJar = new CookieJar();

  let passed = 0;
  async function step(name: string, fn: () => Promise<void>) {
    await fn();
    passed += 1;
    console.log(`PASS [${passed}]: ${name}`);
  }

  try {
    await step('Health and capabilities endpoints report state accurately', async () => {
      const health = await apiRequest(baseUrl, null, '/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.json.ok, true);
      assert.equal(health.json.mongoConfigured, true);

      const caps = await apiRequest(baseUrl, null, '/api/capabilities');
      assert.equal(caps.status, 200);
      assert.equal(caps.json.mongoConfigured, true);
    });

    await step('Unauthenticated requests to protected routes and /api/auth/me are rejected with 401', async () => {
      const me = await apiRequest(baseUrl, anonJar, '/api/auth/me');
      assert.equal(me.status, 401);

      const boot = await apiRequest(baseUrl, anonJar, '/api/workspace/bootstrap');
      assert.equal(boot.status, 401);

      const createBuyer = await apiRequest(baseUrl, anonJar, '/api/workspace/buyers', {
        method: 'POST',
        body: { companyName: 'Unauthorized Co' },
      });
      assert.equal(createBuyer.status, 401);
    });

    await step('CSRF protection blocks mutating API calls missing X-Requested-With header', async () => {
      const res = await apiRequest(baseUrl, anonJar, '/api/auth/login', {
        method: 'POST',
        includeCsrf: false,
        body: { email: emailA, password: initialPassword },
      });
      assert.equal(res.status, 403);
    });

    await step('Registration validates inputs and rejects weak/mismatched passwords', async () => {
      const badEmail = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Test User',
          email: 'not-an-email',
          password: initialPassword,
          confirmPassword: initialPassword,
        },
      });
      assert.equal(badEmail.status, 400);

      const weakPw = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Test User',
          email: emailA,
          password: 'weak',
          confirmPassword: 'weak',
        },
      });
      assert.equal(weakPw.status, 400);

      const mismatch = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Test User',
          email: emailA,
          password: initialPassword,
          confirmPassword: 'DifferentPassword9',
        },
      });
      assert.equal(mismatch.status, 400);
    });

    await step('New user registration succeeds (201), hashes password, and never leaks passwordHash', async () => {
      const regA = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Alice International',
          email: emailA,
          password: initialPassword,
          confirmPassword: initialPassword,
        },
      });
      assert.equal(regA.status, 201);
      assert.equal(regA.json.ok, true);
      const userObj = regA.json.user as Record<string, unknown>;
      assert.equal(userObj.email, emailA);
      assert.equal(userObj.fullName, 'Alice International');
      assert.equal(userObj.passwordHash, undefined);

      const stored = await store.findUserByEmail(emailA);
      assert(stored, 'User should exist in store');
      assert.notEqual(stored.passwordHash, initialPassword);
      assert(stored.passwordHash.startsWith('$2'), 'Password must be bcrypt-hashed');
    });

    await step('Duplicate email registration is blocked with 409', async () => {
      const dup = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Alice Duplicate',
          email: emailA.toUpperCase(),
          password: initialPassword,
          confirmPassword: initialPassword,
        },
      });
      assert.equal(dup.status, 409);
    });

    await step('Login rejects incorrect credentials with 401', async () => {
      const wrong = await apiRequest(baseUrl, jarA, '/api/auth/login', {
        method: 'POST',
        body: {
          email: emailA,
          password: 'WrongPassword123',
          rememberMe: false,
        },
      });
      assert.equal(wrong.status, 401);
      assert.equal(jarA.get('gr_session'), undefined);
    });

    await step('Login succeeds with HttpOnly cookie and enforces Remember Me lifetime', async () => {
      const noRemember = await apiRequest(baseUrl, jarA, '/api/auth/login', {
        method: 'POST',
        body: {
          email: emailA,
          password: initialPassword,
          rememberMe: false,
        },
      });
      assert.equal(noRemember.status, 200);
      assert(jarA.get('gr_session'), 'Session cookie should be set');
      const cookieHeaderSession = jarA.lastSetCookies.find((c) => c.startsWith('gr_session='));
      assert(cookieHeaderSession && /HttpOnly/i.test(cookieHeaderSession));
      assert(!/Max-Age=/i.test(cookieHeaderSession), 'Session cookie should not have Max-Age when rememberMe=false');

      const withRemember = await apiRequest(baseUrl, jarA, '/api/auth/login', {
        method: 'POST',
        body: {
          email: emailA,
          password: initialPassword,
          rememberMe: true,
        },
      });
      assert.equal(withRemember.status, 200);
      const cookieHeaderRemember = jarA.lastSetCookies.find((c) => c.startsWith('gr_session='));
      assert(cookieHeaderRemember && /Max-Age=2592000/i.test(cookieHeaderRemember));
    });

    await step('Session persists across /api/auth/me and /api/workspace/bootstrap requests', async () => {
      const me = await apiRequest(baseUrl, jarA, '/api/auth/me');
      assert.equal(me.status, 200);
      assert.equal((me.json.user as Record<string, unknown>).email, emailA);

      const boot = await apiRequest(baseUrl, jarA, '/api/workspace/bootstrap');
      assert.equal(boot.status, 200);
      assert(Array.isArray(boot.json.workflowRules) && boot.json.workflowRules.length === 4);
    });

    await step('Logout clears session cookie and invalidates subsequent auth checks', async () => {
      const out = await apiRequest(baseUrl, jarA, '/api/auth/logout', { method: 'POST' });
      assert.equal(out.status, 200);
      assert.equal(jarA.get('gr_session'), undefined);

      const meAfter = await apiRequest(baseUrl, jarA, '/api/auth/me');
      assert.equal(meAfter.status, 401);
    });

    await step('Forgot password reports 503 when EMAIL_SERVICE_CONFIG is unconfigured, and dispatches reset token when configured', async () => {
      const prevConfig = process.env.EMAIL_SERVICE_CONFIG;
      delete process.env.EMAIL_SERVICE_CONFIG;
      setMailSenderForTests(null);

      const unconfigured = await apiRequest(baseUrl, null, '/api/auth/forgot-password', {
        method: 'POST',
        body: { email: emailA },
      });
      assert.equal(unconfigured.status, 503);
      assert.equal(unconfigured.json.emailConfigured, false);
      assert.equal(isEmailConfigured(), false);

      process.env.EMAIL_SERVICE_CONFIG = 're_test_dummy_key_12345';
      assert.equal(isEmailConfigured(), true);
      delete process.env.EMAIL_SERVICE_CONFIG;

      let capturedResetUrl = '';
      setMailSenderForTests(async (payload) => {
        capturedResetUrl = payload.resetUrl;
      });

      const forgotOk = await apiRequest(baseUrl, null, '/api/auth/forgot-password', {
        method: 'POST',
        body: { email: emailA },
      });
      assert.equal(forgotOk.status, 200);
      assert(capturedResetUrl.includes('/reset-password?token='), 'Reset URL must include token');
      const token = new URL(capturedResetUrl).searchParams.get('token') || '';
      assert(token.length >= 32, 'Reset token must be strong');

      // Invalid token fails
      const badReset = await apiRequest(baseUrl, null, '/api/auth/reset-password', {
        method: 'POST',
        body: {
          token: 'invalid_token_1234567890abcdef',
          password: resetPassword,
          confirmPassword: resetPassword,
        },
      });
      assert.equal(badReset.status, 400);

      // Valid token resets password
      const resetOk = await apiRequest(baseUrl, null, '/api/auth/reset-password', {
        method: 'POST',
        body: {
          token,
          password: resetPassword,
          confirmPassword: resetPassword,
        },
      });
      assert.equal(resetOk.status, 200);

      // Token cannot be reused
      const reuseReset = await apiRequest(baseUrl, null, '/api/auth/reset-password', {
        method: 'POST',
        body: {
          token,
          password: resetPassword,
          confirmPassword: resetPassword,
        },
      });
      assert.equal(reuseReset.status, 400);

      // Old password rejected, new password accepted
      const oldPwLogin = await apiRequest(baseUrl, jarA, '/api/auth/login', {
        method: 'POST',
        body: { email: emailA, password: initialPassword, rememberMe: false },
      });
      assert.equal(oldPwLogin.status, 401);

      const newPwLogin = await apiRequest(baseUrl, jarA, '/api/auth/login', {
        method: 'POST',
        body: { email: emailA, password: resetPassword, rememberMe: true },
      });
      assert.equal(newPwLogin.status, 200);

      setMailSenderForTests(null);
      if (prevConfig !== undefined) process.env.EMAIL_SERVICE_CONFIG = prevConfig;
    });

    let buyerAId = '';

    await step('Buyer creation, stage update, workflow triggers, and workspace persistence work', async () => {
      const created = await apiRequest(baseUrl, jarA, '/api/workspace/buyers', {
        method: 'POST',
        body: {
          companyName: 'Nordic Care Group',
          country: 'Norway',
          city: 'Oslo',
          region: 'Europe',
          sector: 'Healthcare & Nursing',
          contactName: 'Astrid Solberg',
          contactRole: 'VP Talent',
          email: 'astrid@nordiccare.example',
          phone: '+47 2200 1122',
          licenseNumber: 'NO-9921',
          annualDemand: 140,
          stage: 'New',
          technique: 'Manual Export',
          followUpDate: '2026-12-10',
          notes: 'Priority hospital group',
        },
      });
      assert.equal(created.status, 201);
      buyerAId = (created.json.buyer as Record<string, string>).id;
      assert(buyerAId);

      const stageUpdate = await apiRequest(
        baseUrl,
        jarA,
        `/api/workspace/buyers/${buyerAId}/stage`,
        {
          method: 'PATCH',
          body: { stage: 'Interested' },
        },
      );
      assert.equal(stageUpdate.status, 200);

      const boot = await apiRequest(baseUrl, jarA, '/api/workspace/bootstrap');
      assert.equal(boot.status, 200);
      const buyers = boot.json.buyers as Record<string, unknown>[];
      assert.equal(buyers.length, 1);
      assert.equal(buyers[0].companyName, 'Nordic Care Group');
      assert.equal(buyers[0].stage, 'Interested');

      const tasks = boot.json.tasks as Record<string, unknown>[];
      assert(tasks.some((t) => String(t.title).includes('Nordic Care Group')));
    });

    await step('Module APIs (opportunities, relationships, notes, drafts, KPIs, exports, strategy advisor) persist properly', async () => {
      const opp = await apiRequest(baseUrl, jarA, '/api/workspace/opportunities', {
        method: 'POST',
        body: {
          title: 'Norway Nursing Shortage',
          country: 'Norway',
          region: 'Europe',
          industry: 'Healthcare & Nursing',
          source: 'Market Intelligence',
          priority: 'High',
          score: 88,
          estimatedValue: 180000,
          status: 'Open',
          notes: 'Strong Q1 intake',
        },
      });
      assert.equal(opp.status, 201);

      const buyer2 = await apiRequest(baseUrl, jarA, '/api/workspace/buyers', {
        method: 'POST',
        body: {
          companyName: 'Nordic Clinical Staffing',
          country: 'Sweden',
          city: 'Stockholm',
          region: 'Europe',
          sector: 'Healthcare & Nursing',
          contactName: 'Erik Lind',
          contactRole: 'Operations Director',
          email: 'erik@nordicclinical.example',
          phone: '+46 8 555 123',
          licenseNumber: 'SE-4410',
          annualDemand: 80,
          stage: 'Researching',
          technique: 'API Export',
        },
      });
      assert.equal(buyer2.status, 201);
      const buyerA2Id = (buyer2.json.buyer as Record<string, string>).id;

      const rel = await apiRequest(baseUrl, jarA, '/api/workspace/relationships', {
        method: 'POST',
        body: {
          sourceBuyerId: buyerAId,
          sourceCompanyName: 'Nordic Care Group',
          targetBuyerId: buyerA2Id,
          targetCompanyName: 'Nordic Clinical Staffing',
          relationshipType: 'Partner',
          strength: 4,
          status: 'Active',
          notes: 'Executive intro completed',
        },
      });
      assert.equal(rel.status, 201);
      const relId = (rel.json.relationship as Record<string, string>).id;

      const interaction = await apiRequest(
        baseUrl,
        jarA,
        `/api/workspace/relationships/${relId}/interactions`,
        {
          method: 'POST',
          body: {
            channel: 'Call',
            summary: 'Aligned on nursing license timeline',
            interactionDate: '2026-11-29',
          },
        },
      );
      assert.equal(interaction.status, 201);

      const col = await apiRequest(baseUrl, jarA, '/api/workspace/research-collections', {
        method: 'POST',
        body: { name: 'Nordics 2027', description: 'Regulatory dossiers', color: '#635BFF' },
      });
      assert.equal(col.status, 201);

      const note = await apiRequest(baseUrl, jarA, '/api/workspace/research-notes', {
        method: 'POST',
        body: {
          title: 'Oslo Credentialing Rules',
          category: 'Market Research',
          country: 'Norway',
          sector: 'Healthcare & Nursing',
          tags: ['nursing', 'eu'],
          content: 'Helsedirektoratet authorization timeline notes.',
          collectionId: (col.json.collection as Record<string, string>).id,
        },
      });
      assert.equal(note.status, 201);

      const draft = await apiRequest(baseUrl, jarA, '/api/workspace/communication-drafts', {
        method: 'POST',
        body: {
          buyerId: buyerAId,
          companyName: 'Nordic Care Group',
          recipientEmail: 'astrid@nordiccare.example',
          communicationType: 'Partnership Proposal',
          subject: 'Nursing Talent Supply Proposal',
          body: 'Dear Astrid, following up on our discussion...',
          tone: 'Executive',
          status: 'Ready',
        },
      });
      assert.equal(draft.status, 201);

      const kpi = await apiRequest(baseUrl, jarA, '/api/workspace/custom-kpis', {
        method: 'POST',
        body: {
          name: 'Europe Healthcare Buyers',
          metricType: 'BUYER_COUNT',
          filterRegion: 'Europe',
          filterSector: 'Healthcare & Nursing',
          targetValue: 10,
        },
      });
      assert.equal(kpi.status, 201);

      const exp = await apiRequest(baseUrl, jarA, '/api/workspace/exports', {
        method: 'POST',
        body: {
          filename: 'nordic-buyers.xlsx',
          format: 'xlsx',
          recordCount: 1,
          columnCount: 10,
          scopeLabel: 'Europe Healthcare',
        },
      });
      assert.equal(exp.status, 201);

      const advisor = await apiRequest(baseUrl, jarA, '/api/strategy-advisor', {
        method: 'POST',
        body: {
          question: 'Which country should I target next based on my stored buyers?',
          buyers: [
            {
              companyName: 'Nordic Care Group',
              country: 'Norway',
              sector: 'Healthcare & Nursing',
              stage: 'Interested',
              annualDemand: 140,
              technique: 'Manual Export',
            },
          ],
          opportunities: [],
          tasks: [],
        },
      });
      assert.equal(advisor.status, 200);
      assert(String(advisor.json.reply).includes('Norway'));
    });

    await step('Strict workspace isolation: User B cannot view, modify, or delete User A data', async () => {
      const regB = await apiRequest(baseUrl, null, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Bob Separate',
          email: emailB,
          password: initialPassword,
          confirmPassword: initialPassword,
        },
      });
      assert.equal(regB.status, 201);

      const loginB = await apiRequest(baseUrl, jarB, '/api/auth/login', {
        method: 'POST',
        body: { email: emailB, password: initialPassword, rememberMe: false },
      });
      assert.equal(loginB.status, 200);

      const bootB = await apiRequest(baseUrl, jarB, '/api/workspace/bootstrap');
      assert.equal(bootB.status, 200);
      assert.equal((bootB.json.buyers as unknown[]).length, 0);
      assert.equal((bootB.json.opportunities as unknown[]).length, 0);
      assert.equal((bootB.json.communicationDrafts as unknown[]).length, 0);
      assert.equal((bootB.json.researchNotes as unknown[]).length, 0);
      assert.equal((bootB.json.exportHistory as unknown[]).length, 0);

      const crossUpdate = await apiRequest(
        baseUrl,
        jarB,
        `/api/workspace/buyers/${buyerAId}/stage`,
        {
          method: 'PATCH',
          body: { stage: 'Converted' },
        },
      );
      assert.equal(crossUpdate.status, 404);

      const crossDelete = await apiRequest(
        baseUrl,
        jarB,
        `/api/workspace/buyers/${buyerAId}`,
        { method: 'DELETE' },
      );
      assert.equal(crossDelete.status, 404);

      // Confirm User A's buyers are still untouched
      const bootA = await apiRequest(baseUrl, jarA, '/api/workspace/bootstrap');
      const buyersA = bootA.json.buyers as Record<string, unknown>[];
      assert.equal(buyersA.length, 2);
      const originalBuyer = buyersA.find((b) => b.id === buyerAId);
      assert(originalBuyer);
      assert.equal(originalBuyer.stage, 'Interested');
    });

    await step('Session cookie attributes adapt properly for local HTTP, top-level HTTPS, and embedded HTTPS iframe', async () => {
      const prevClientUrl = process.env.CLIENT_URL;
      process.env.CLIENT_URL =
        'https://global-reach-international-buyer-da.vercel.app,https://ais-dev-preview.run.app';

      try {
        // 1. Local HTTP
        const httpJar = new CookieJar();
        const httpLogin = await apiRequest(baseUrl, httpJar, '/api/auth/login', {
          method: 'POST',
          body: { email: emailA, password: resetPassword, rememberMe: false },
        });
        assert.equal(httpLogin.status, 200);
        const httpCookie = httpJar.lastSetCookies.find((c) => c.startsWith('gr_session=')) || '';
        assert(/HttpOnly/i.test(httpCookie));
        assert(/Path=\//i.test(httpCookie));
        assert(/SameSite=Lax/i.test(httpCookie));
        assert(!/;\s*Secure/i.test(httpCookie), 'Local HTTP must not set Secure flag');

        // 2. Top-level HTTPS (Vercel same-origin)
        const httpsJar = new CookieJar();
        const httpsLogin = await apiRequest(baseUrl, httpsJar, '/api/auth/login', {
          method: 'POST',
          headers: {
            'X-Forwarded-Proto': 'https',
            'X-Forwarded-Host': 'global-reach-international-buyer-da.vercel.app',
            Origin: 'https://global-reach-international-buyer-da.vercel.app',
            'Sec-Fetch-Site': 'same-origin',
          },
          body: { email: emailA, password: resetPassword, rememberMe: true },
        });
        assert.equal(httpsLogin.status, 200);
        const httpsCookie = httpsJar.lastSetCookies.find((c) => c.startsWith('gr_session=')) || '';
        assert(/HttpOnly/i.test(httpsCookie));
        assert(/Secure/i.test(httpsCookie));
        assert(/SameSite=Lax/i.test(httpsCookie));
        assert(!/SameSite=None/i.test(httpsCookie), 'Top-level same-origin HTTPS should use SameSite=Lax');

        // 3. Embedded HTTPS iframe (AI Studio preview proxy even when X-Forwarded-Proto is downgraded to http)
        const iframeJar = new CookieJar();
        const iframeLogin = await apiRequest(baseUrl, iframeJar, '/api/auth/login', {
          method: 'POST',
          headers: {
            'X-Forwarded-Proto': 'http',
            Origin: 'https://ais-dev-preview.run.app',
            'X-Embedded-Frame': '1',
          },
          body: { email: emailA, password: resetPassword, rememberMe: true },
        });
        assert.equal(iframeLogin.status, 200);
        const iframeCookie = iframeJar.lastSetCookies.find((c) => c.startsWith('gr_session=')) || '';
        assert(/HttpOnly/i.test(iframeCookie));
        assert(/Secure/i.test(iframeCookie));
        assert(/SameSite=None/i.test(iframeCookie));
        assert(/Partitioned/i.test(iframeCookie));
      } finally {
        if (prevClientUrl === undefined) {
          delete process.env.CLIENT_URL;
        } else {
          process.env.CLIENT_URL = prevClientUrl;
        }
      }
    });

    await step('Transient DB outage returns 503 without clearing gr_session cookie, and recovers cleanly', async () => {
      const origIsReady = store.isReady.bind(store);
      const origFindById = store.findUserById.bind(store);

      // Simulate transient disconnected store
      store.isReady = () => false;
      const disconnectedRes = await apiRequest(baseUrl, jarA, '/api/auth/me');
      assert.equal(disconnectedRes.status, 503);
      assert.equal(
        jarA.lastSetCookies.some((c) => c.startsWith('gr_session=') && /Max-Age=0/i.test(c)),
        false,
        '503 must NOT clear gr_session cookie',
      );
      assert(jarA.get('gr_session'), 'Session cookie must remain intact');

      // Simulate transient query exception while store reports ready
      store.isReady = origIsReady;
      store.findUserById = async () => {
        throw new Error('Transient socket timeout');
      };
      const queryErrRes = await apiRequest(baseUrl, jarA, '/api/workspace/bootstrap');
      assert.equal(queryErrRes.status, 503);
      assert(jarA.get('gr_session'), 'Query error must NOT clear gr_session cookie');

      // Restore store -> same cookie immediately authenticates cleanly
      store.findUserById = origFindById;
      const recoveredMe = await apiRequest(baseUrl, jarA, '/api/auth/me');
      assert.equal(recoveredMe.status, 200);
      assert.equal((recoveredMe.json.user as Record<string, unknown>).email, emailA);
    });

    await step('Browser refresh, multi-tab concurrency, and logout invalidation preserve strict session integrity', async () => {
      const tab1Jar = new CookieJar();
      const loginRes = await apiRequest(baseUrl, tab1Jar, '/api/auth/login', {
        method: 'POST',
        body: { email: emailA, password: resetPassword, rememberMe: true },
      });
      assert.equal(loginRes.status, 200);

      // Simulate browser refresh + second tab sharing the same gr_session cookie
      const sessionVal = tab1Jar.get('gr_session');
      assert(sessionVal);

      const [refreshMe, tab2Me] = await Promise.all([
        apiRequest(baseUrl, tab1Jar, '/api/auth/me'),
        apiRequest(baseUrl, null, '/api/auth/me', {
          headers: { Cookie: `gr_session=${sessionVal}` },
        }),
      ]);
      assert.equal(refreshMe.status, 200);
      assert.equal(tab2Me.status, 200);

      const [refreshBoot, tab2Boot] = await Promise.all([
        apiRequest(baseUrl, tab1Jar, '/api/workspace/bootstrap'),
        apiRequest(baseUrl, null, '/api/workspace/bootstrap', {
          headers: { Cookie: `gr_session=${sessionVal}` },
        }),
      ]);
      assert.equal(refreshBoot.status, 200);
      assert.equal(tab2Boot.status, 200);

      // Logout clears session cookie
      const logoutRes = await apiRequest(baseUrl, tab1Jar, '/api/auth/logout', { method: 'POST' });
      assert.equal(logoutRes.status, 200);
      assert.equal(tab1Jar.get('gr_session'), undefined);

      const postLogoutMe = await apiRequest(baseUrl, tab1Jar, '/api/auth/me');
      assert.equal(postLogoutMe.status, 401);
    });

    console.log(
      `\nALL ${passed} AUTH & WORKSPACE TESTS PASSED (store=${usingRealMongo ? 'MongoDataStore' : 'MemoryTestStore'}).`,
    );
  } finally {
    setMailSenderForTests(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (usingRealMongo) {
      await mongoose.disconnect();
    }
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
