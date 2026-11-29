import { Router, type Response } from 'express';
import {
  createRequireAuth,
  requireDatabaseReady,
  type AuthedRequest,
} from '../authMiddleware.js';
import { SAMPLE_STARTER_BUYERS } from '../sampleStarterData.js';
import { sanitizeUser, type DataStore } from '../store.js';
import type { StoredBuyer } from '../types.js';

const VALID_STAGES = new Set([
  'New',
  'Researching',
  'Contacted',
  'Interested',
  'Negotiation',
  'Converted',
  'On Hold',
]);
const VALID_TECHNIQUES = new Set(['API Export', 'Manual Export']);
const VALID_EXPORT_FORMATS = new Set(['xlsx', 'csv', 'json']);
const VALID_ALL_EXPORT_FORMATS = new Set(['xlsx', 'csv', 'json', 'pdf']);
const VALID_OPP_SOURCES = new Set([
  'Market Intelligence',
  'API Export',
  'Manual Research',
  'Partner Referral',
]);
const VALID_OPP_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const VALID_OPP_STATUSES = new Set([
  'Open',
  'Evaluating',
  'Pursuing',
  'Won',
  'Archived',
]);
const VALID_REL_TYPES = new Set([
  'Partner',
  'Subsidiary',
  'Supplier',
  'Joint Venture',
  'Client Group',
  'Referral Network',
]);
const VALID_REL_STATUSES = new Set(['Active', 'Developing', 'Dormant']);
const VALID_CHANNELS = new Set(['Call', 'Meeting', 'Email Note', 'Briefing']);
const VALID_TASK_PRIORITIES = new Set(['Low', 'Medium', 'High']);
const VALID_TASK_STATUSES = new Set(['Pending', 'In Progress', 'Completed']);
const VALID_RULE_TRIGGERS = new Set([
  'HIGH_PRIORITY_OPPORTUNITY',
  'BUYER_FOLLOWUP_DUE',
  'LEAD_STAGE_INTERESTED',
  'LEAD_STAGE_CONVERTED',
]);
const VALID_RULE_ACTIONS = new Set([
  'CREATE_FOLLOWUP_TASK',
  'CREATE_NOTIFICATION',
  'GENERATE_DRAFT_REMINDER',
]);
const VALID_NOTIF_CATEGORIES = new Set([
  'workflow',
  'opportunity',
  'buyer',
  'export',
  'system',
]);
const VALID_COMM_TYPES = new Set([
  'Business Email',
  'Partnership Proposal',
  'Meeting Request',
  'Follow-up',
  'Business Introduction',
]);
const VALID_TONES = new Set(['Executive', 'Consultative', 'Direct']);
const VALID_DRAFT_STATUSES = new Set(['Draft', 'Ready', 'Archived']);
const VALID_NOTE_CATEGORIES = new Set([
  'Market Research',
  'Country Comparison',
  'Strategy Note',
  'Company Dossier',
  'Saved Report',
]);
const VALID_KPI_TYPES = new Set([
  'BUYER_COUNT',
  'ANNUAL_DEMAND',
  'OPPORTUNITY_COUNT',
  'CONVERSION_RATE',
  'TASK_COMPLETION',
]);

function clipStr(val: unknown, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeBuyerPayload(raw: Record<string, unknown>) {
  const stage = typeof raw.stage === 'string' && VALID_STAGES.has(raw.stage)
    ? raw.stage
    : 'New';
  const technique =
    typeof raw.technique === 'string' && VALID_TECHNIQUES.has(raw.technique)
      ? raw.technique
      : 'Manual Export';
  const rawEmail = clipStr(raw.email, 200);
  return {
    companyName: clipStr(raw.companyName, 180) || 'International Buyer',
    country: clipStr(raw.country, 100) || 'International',
    city: clipStr(raw.city, 100) || '—',
    region: clipStr(raw.region, 60) || 'Europe',
    sector: clipStr(raw.sector, 80) || 'Healthcare & Nursing',
    contactName: clipStr(raw.contactName, 120) || 'Recruitment Desk',
    contactRole: clipStr(raw.contactRole, 120) || 'Talent Acquisition',
    email: rawEmail.length >= 3 ? rawEmail : 'desk@globalreach.app',
    phone: clipStr(raw.phone, 60) || '—',
    website: clipStr(raw.website, 300),
    licenseNumber: clipStr(raw.licenseNumber, 80) || 'PENDING',
    annualDemand: clampNum(raw.annualDemand, 0, 1000000, 1),
    stage,
    technique,
    followUpDate: clipStr(raw.followUpDate, 32),
    notes: clipStr(raw.notes, 2000),
    isSample: Boolean(raw.isSample),
  };
}

async function runWorkflowTriggers(
  store: DataStore,
  ownerId: string,
  notificationsEnabled: boolean,
  triggerType: string,
  context: {
    title: string;
    description: string;
    priority: string;
    dueDate?: string;
    relatedBuyerId?: string;
    relatedOpportunityId?: string;
    linkView?: string;
  },
) {
  const rules = await store.listWorkflowRules(ownerId);
  const matching = rules.filter((r) => r.enabled && r.triggerType === triggerType);
  for (const rule of matching) {
    if (rule.actionType === 'CREATE_FOLLOWUP_TASK') {
      await store.createTask(ownerId, {
        title: clipStr(context.title, 200),
        description: clipStr(context.description, 1000),
        priority: VALID_TASK_PRIORITIES.has(context.priority)
          ? context.priority
          : 'Medium',
        status: 'Pending',
        dueDate:
          clipStr(context.dueDate, 32) ||
          new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        relatedBuyerId: clipStr(context.relatedBuyerId, 128),
        relatedOpportunityId: clipStr(context.relatedOpportunityId, 128),
        dependsOnTaskId: '',
        triggeredByRuleId: rule.id,
        isAutomated: true,
      });
    }

    if (notificationsEnabled) {
      await store.createNotification(ownerId, {
        title: clipStr(`Workflow: ${rule.name}`, 180),
        message: clipStr(context.title, 600),
        category: 'workflow',
        read: false,
        linkView: clipStr(context.linkView || 'workflow-automation', 64),
      });
    }

    await store.updateWorkflowRule(ownerId, rule.id, {
      executionCount: rule.executionCount + 1,
      lastTriggeredAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
    });

    await store.createActivityLog(ownerId, {
      actionType: 'WORKFLOW_TRIGGERED',
      module: 'Workflow Automation',
      summary: clipStr(`Executed rule "${rule.name}": ${context.title}`, 400),
      entityId: rule.id,
    });
  }
}

export function createWorkspaceRouter(store: DataStore): Router {
  const router = Router();
  const dbGuard = requireDatabaseReady(store);
  const requireAuth = createRequireAuth(store);

  router.use(dbGuard);
  router.use(requireAuth);

  // Full workspace bootstrap scoped strictly to authenticated user
  router.get('/bootstrap', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    try {
      const payload = await store.getBootstrap(user.userId);
      if (!payload) {
        res.status(404).json({ error: 'Workspace user not found.' });
        return;
      }
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'Unable to load workspace data.' });
    }
  });

  // Profile & preferences
  router.patch('/profile', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    if (typeof body.displayName === 'string' || typeof body.fullName === 'string') {
      const name = clipStr(body.displayName ?? body.fullName, 120);
      if (name.length >= 2) patch.fullName = name;
    }
    if (typeof body.organization === 'string') {
      patch.organization = clipStr(body.organization, 160);
    }
    if (typeof body.roleTitle === 'string') {
      patch.roleTitle = clipStr(body.roleTitle, 120);
    }
    if (typeof body.defaultRegion === 'string') {
      patch.defaultRegion = clipStr(body.defaultRegion, 60) || 'All';
    }
    if (
      typeof body.defaultExportFormat === 'string' &&
      VALID_EXPORT_FORMATS.has(body.defaultExportFormat)
    ) {
      patch.defaultExportFormat = body.defaultExportFormat;
    }
    if (typeof body.notificationsEnabled === 'boolean') {
      patch.notificationsEnabled = body.notificationsEnabled;
    }
    if (typeof body.autoRuleHighPriorityTask === 'boolean') {
      patch.autoRuleHighPriorityTask = body.autoRuleHighPriorityTask;
    }
    if (typeof body.autoRuleFollowUpReminder === 'boolean') {
      patch.autoRuleFollowUpReminder = body.autoRuleFollowUpReminder;
    }

    const updated = await store.updateUserProfile(user.userId, patch);
    if (!updated) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'PROFILE_UPDATED',
      module: 'Settings',
      summary: 'Updated profile & workspace preferences.',
      entityId: user.userId,
    });
    res.json({ profile: sanitizeUser(updated) });
  });

  // Sample starter pack
  router.post('/sample-pack', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    try {
      const bootstrap = await store.getBootstrap(user.userId);
      if (!bootstrap) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const added = await store.importBuyers(user.userId, SAMPLE_STARTER_BUYERS);
      const allBuyers: StoredBuyer[] = [...added, ...bootstrap.buyers];
      const byName = new Map(allBuyers.map((b) => [b.companyName.toLowerCase(), b.id]));

      if (bootstrap.researchCollections.length === 0) {
        const col = await store.createResearchCollection(user.userId, {
          name: 'Priority Expansion Corridors',
          description:
            'Starter market research notes for GCC, EU Blue Card, and APAC hiring hubs.',
          color: '#635BFF',
        });
        await store.createResearchNote(user.userId, {
          collectionId: col.id,
          title: 'UAE & Germany Healthcare Licensing Readiness Brief',
          category: 'Market Research',
          country: 'Germany',
          industry: 'Healthcare & Nursing',
          content:
            'Sample research brief comparing MOHRE fast-track licensing against German B2 recognition timelines.',
          tags: ['healthcare', 'licensing', 'sample'],
          attachmentName: '',
          attachmentSummary: '',
          opportunityScore: 84,
        });
      }

      if (bootstrap.opportunities.length === 0) {
        await store.createOpportunity(user.userId, {
          title: 'GCC Healthcare ICU Nurse Expansion Cohort',
          country: 'United Arab Emirates',
          industry: 'Healthcare & Nursing',
          description:
            'Sample starter opportunity: quarterly nursing demand across Dubai hospital groups.',
          source: 'Market Intelligence',
          priority: 'High',
          score: 88,
          status: 'Pursuing',
          dueDate: '2026-12-12',
          relatedBuyerId: byName.get('al noor medical staffing llc') || '',
          relatedCompanyName: 'Al Noor Medical Staffing LLC',
        });
        await store.createOpportunity(user.userId, {
          title: 'Vision 2030 MEP Technicians Block Mobilization',
          country: 'Saudi Arabia',
          industry: 'Construction & MEP',
          description:
            'Sample starter opportunity: HVAC and electrical MEP workforce surge.',
          source: 'API Export',
          priority: 'Critical',
          score: 92,
          status: 'Open',
          dueDate: '2026-12-18',
          relatedBuyerId: byName.get('gulf horizon mep contracting') || '',
          relatedCompanyName: 'Gulf Horizon MEP Contracting',
        });
      }

      await store.createActivityLog(user.userId, {
        actionType: 'SAMPLE_DATA_LOADED',
        module: 'Workspace',
        summary: `Loaded ${added.length} sample international buyers and starter workspace records.`,
        entityId: '',
      });

      res.json({ addedCount: added.length });
    } catch {
      res.status(500).json({ error: 'Unable to load sample starter pack.' });
    }
  });

  router.delete('/sample-pack', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const removed = await store.clearSampleBuyers(user.userId);
    if (removed > 0) {
      await store.createActivityLog(user.userId, {
        actionType: 'SAMPLE_BUYERS_CLEARED',
        module: 'Buyer Database',
        summary: `Removed ${removed} sample buyer records.`,
        entityId: '',
      });
    }
    res.json({ removedCount: removed });
  });

  // Buyers CRUD
  router.post('/buyers', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const payload = sanitizeBuyerPayload(body);

    const created = await store.createBuyer(user.userId, payload);
    await store.createActivityLog(user.userId, {
      actionType: 'BUYER_CREATED',
      module: 'Buyer Database',
      summary: `Added buyer "${created.companyName}" (${created.country}, ${created.annualDemand} roles).`,
      entityId: created.id,
    });

    if (created.followUpDate) {
      await runWorkflowTriggers(
        store,
        user.userId,
        user.notificationsEnabled,
        'BUYER_FOLLOWUP_DUE',
        {
          title: `Follow up with ${created.companyName}`,
          description: `Scheduled follow-up for ${created.contactName} (${created.email}).`,
          priority: 'Medium',
          dueDate: created.followUpDate,
          relatedBuyerId: created.id,
          linkView: 'database',
        },
      );
    }

    res.status(201).json({ buyer: created });
  });

  router.put('/buyers/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const payload = sanitizeBuyerPayload(body);

    const updated = await store.updateBuyer(user.userId, id, {
      companyName: payload.companyName,
      country: payload.country,
      city: payload.city,
      region: payload.region,
      sector: payload.sector,
      contactName: payload.contactName,
      contactRole: payload.contactRole,
      email: payload.email,
      phone: payload.phone,
      website: payload.website,
      licenseNumber: payload.licenseNumber,
      annualDemand: payload.annualDemand,
      stage: payload.stage,
      technique: payload.technique,
      followUpDate: payload.followUpDate,
      notes: payload.notes,
    });

    if (!updated) {
      res.status(404).json({ error: 'Buyer record not found in your workspace.' });
      return;
    }

    await store.createActivityLog(user.userId, {
      actionType: 'BUYER_UPDATED',
      module: 'Buyer Database',
      summary: `Updated buyer record "${updated.companyName}".`,
      entityId: id,
    });

    res.json({ buyer: updated });
  });

  router.patch('/buyers/:id/stage', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const stage = typeof body.stage === 'string' ? body.stage : '';

    if (!VALID_STAGES.has(stage)) {
      res.status(400).json({ error: 'Invalid pipeline stage.' });
      return;
    }

    const updated = await store.updateBuyerStage(user.userId, id, stage);
    if (!updated) {
      res.status(404).json({ error: 'Buyer record not found in your workspace.' });
      return;
    }

    await store.createActivityLog(user.userId, {
      actionType: 'BUYER_STAGE_UPDATED',
      module: 'CRM Pipeline',
      summary: `Moved "${updated.companyName}" to ${stage}.`,
      entityId: id,
    });

    if (stage === 'Interested' || stage === 'Negotiation') {
      await runWorkflowTriggers(
        store,
        user.userId,
        user.notificationsEnabled,
        'LEAD_STAGE_INTERESTED',
        {
          title: `Prepare proposal for ${updated.companyName}`,
          description: `Buyer moved to ${stage} stage (${updated.annualDemand} positions).`,
          priority: 'High',
          relatedBuyerId: id,
          linkView: 'communication-studio',
        },
      );
    } else if (stage === 'Converted') {
      await runWorkflowTriggers(
        store,
        user.userId,
        user.notificationsEnabled,
        'LEAD_STAGE_CONVERTED',
        {
          title: `Lead converted: ${updated.companyName}`,
          description: `${updated.companyName} (${updated.country}) converted with ${updated.annualDemand} annual positions.`,
          priority: 'Medium',
          relatedBuyerId: id,
          linkView: 'performance-intelligence',
        },
      );
    }

    res.json({ buyer: updated });
  });

  router.post('/buyers/bulk-stage', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((x): x is string => typeof x === 'string').slice(0, 500)
      : [];
    const stage = typeof body.stage === 'string' ? body.stage : '';

    if (!VALID_STAGES.has(stage) || ids.length === 0) {
      res.status(400).json({ error: 'Valid buyer IDs and stage are required.' });
      return;
    }

    const modified = await store.bulkUpdateBuyerStage(user.userId, ids, stage);
    await store.createActivityLog(user.userId, {
      actionType: 'BULK_STAGE_UPDATE',
      module: 'CRM Pipeline',
      summary: `Updated ${modified} buyers to stage ${stage}.`,
      entityId: '',
    });

    res.json({ updatedCount: modified });
  });

  router.delete('/buyers/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const result = await store.deleteBuyer(user.userId, id);
    if (!result.deleted) {
      res.status(404).json({ error: 'Buyer record not found in your workspace.' });
      return;
    }

    await store.createActivityLog(user.userId, {
      actionType: 'BUYER_DELETED',
      module: 'Buyer Database',
      summary: `Deleted buyer record and cleaned up ${result.cleanedRelationships} linked relationships.`,
      entityId: id,
    });
    res.json({ ok: true });
  });

  router.post('/buyers/bulk-delete', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((x): x is string => typeof x === 'string').slice(0, 500)
      : [];
    if (ids.length === 0) {
      res.status(400).json({ error: 'Provide buyer IDs to delete.' });
      return;
    }
    const deletedCount = await store.bulkDeleteBuyers(user.userId, ids);
    await store.createActivityLog(user.userId, {
      actionType: 'BULK_BUYER_DELETE',
      module: 'Buyer Database',
      summary: `Deleted ${deletedCount} buyer records.`,
      entityId: '',
    });
    res.json({ deletedCount });
  });

  router.post('/buyers/import', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const rawItems = Array.isArray(body.buyers) ? body.buyers.slice(0, 500) : [];
    const sanitized = rawItems
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({ ...sanitizeBuyerPayload(item), isSample: false }));

    const added = await store.importBuyers(user.userId, sanitized);
    if (added.length > 0) {
      await store.createActivityLog(user.userId, {
        actionType: 'BUYERS_IMPORTED',
        module: added[0].technique,
        summary: `Synced ${added.length} buyers via ${added[0].technique}.`,
        entityId: '',
      });
    }
    res.status(201).json({ addedCount: added.length, buyers: added });
  });

  // Opportunities
  router.post('/opportunities', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const title = clipStr(body.title, 200);
    const country = clipStr(body.country, 100);
    const industry = clipStr(body.industry, 80);
    if (!title || !country || !industry) {
      res.status(400).json({ error: 'Title, country, and industry are required.' });
      return;
    }

    const opp = await store.createOpportunity(user.userId, {
      title,
      country,
      industry,
      description: clipStr(body.description, 2000),
      source:
        typeof body.source === 'string' && VALID_OPP_SOURCES.has(body.source)
          ? body.source
          : 'Manual Research',
      priority:
        typeof body.priority === 'string' && VALID_OPP_PRIORITIES.has(body.priority)
          ? body.priority
          : 'Medium',
      score: clampNum(body.score, 0, 100, 50),
      status:
        typeof body.status === 'string' && VALID_OPP_STATUSES.has(body.status)
          ? body.status
          : 'Open',
      dueDate: clipStr(body.dueDate, 32),
      relatedBuyerId: clipStr(body.relatedBuyerId, 128),
      relatedCompanyName: clipStr(body.relatedCompanyName, 180),
    });

    await store.createActivityLog(user.userId, {
      actionType: 'OPPORTUNITY_CREATED',
      module: 'Opportunity Radar',
      summary: `Created ${opp.priority}-priority opportunity "${opp.title}" (${opp.country}).`,
      entityId: opp.id,
    });

    if (opp.priority === 'High' || opp.priority === 'Critical') {
      await runWorkflowTriggers(
        store,
        user.userId,
        user.notificationsEnabled,
        'HIGH_PRIORITY_OPPORTUNITY',
        {
          title: `Follow-up: ${opp.title}`,
          description: `Automated follow-up created for ${opp.priority}-priority opportunity in ${opp.country} (${opp.industry}).`,
          priority: 'High',
          dueDate: opp.dueDate || undefined,
          relatedBuyerId: opp.relatedBuyerId,
          relatedOpportunityId: opp.id,
          linkView: 'opportunity-radar',
        },
      );
    }

    res.status(201).json({ opportunity: opp });
  });

  router.put('/opportunities/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const updated = await store.updateOpportunity(user.userId, id, {
      title: clipStr(body.title, 200) || undefined,
      country: clipStr(body.country, 100) || undefined,
      industry: clipStr(body.industry, 80) || undefined,
      description:
        typeof body.description === 'string' ? clipStr(body.description, 2000) : undefined,
      source:
        typeof body.source === 'string' && VALID_OPP_SOURCES.has(body.source)
          ? body.source
          : undefined,
      priority:
        typeof body.priority === 'string' && VALID_OPP_PRIORITIES.has(body.priority)
          ? body.priority
          : undefined,
      score: body.score !== undefined ? clampNum(body.score, 0, 100, 50) : undefined,
      status:
        typeof body.status === 'string' && VALID_OPP_STATUSES.has(body.status)
          ? body.status
          : undefined,
      dueDate: typeof body.dueDate === 'string' ? clipStr(body.dueDate, 32) : undefined,
      relatedBuyerId:
        typeof body.relatedBuyerId === 'string'
          ? clipStr(body.relatedBuyerId, 128)
          : undefined,
      relatedCompanyName:
        typeof body.relatedCompanyName === 'string'
          ? clipStr(body.relatedCompanyName, 180)
          : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Opportunity not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'OPPORTUNITY_UPDATED',
      module: 'Opportunity Radar',
      summary: `Updated opportunity "${updated.title}".`,
      entityId: id,
    });
    res.json({ opportunity: updated });
  });

  router.patch('/opportunities/:id/status', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const status = typeof body.status === 'string' ? body.status : '';
    if (!VALID_OPP_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid opportunity status.' });
      return;
    }
    const updated = await store.updateOpportunity(user.userId, id, { status });
    if (!updated) {
      res.status(404).json({ error: 'Opportunity not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'OPPORTUNITY_STATUS',
      module: 'Opportunity Radar',
      summary: `Changed "${updated.title}" status to ${status}.`,
      entityId: id,
    });
    res.json({ opportunity: updated });
  });

  router.delete('/opportunities/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteOpportunity(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Opportunity not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'OPPORTUNITY_DELETED',
      module: 'Opportunity Radar',
      summary: `Deleted opportunity ${id}.`,
      entityId: id,
    });
    res.json({ ok: true });
  });

  // Relationships & Interactions
  router.post('/relationships', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const sourceBuyerId = clipStr(body.sourceBuyerId, 128);
    const targetBuyerId = clipStr(body.targetBuyerId, 128);
    if (!sourceBuyerId || !targetBuyerId || sourceBuyerId === targetBuyerId) {
      res.status(400).json({ error: 'Select two distinct companies to connect.' });
      return;
    }

    const rel = await store.createRelationship(user.userId, {
      sourceBuyerId,
      sourceCompanyName: clipStr(body.sourceCompanyName, 180) || 'Source Buyer',
      targetBuyerId,
      targetCompanyName: clipStr(body.targetCompanyName, 180) || 'Target Buyer',
      relationshipType:
        typeof body.relationshipType === 'string' && VALID_REL_TYPES.has(body.relationshipType)
          ? body.relationshipType
          : 'Partner',
      strength: clampNum(body.strength, 1, 5, 3),
      status:
        typeof body.status === 'string' && VALID_REL_STATUSES.has(body.status)
          ? body.status
          : 'Active',
      notes: clipStr(body.notes, 1000),
    });

    await store.createActivityLog(user.userId, {
      actionType: 'RELATIONSHIP_CREATED',
      module: 'Relationship Intelligence',
      summary: `Connected ${rel.sourceCompanyName} ↔ ${rel.targetCompanyName} (${rel.relationshipType}).`,
      entityId: rel.id,
    });

    res.status(201).json({ relationship: rel });
  });

  router.put('/relationships/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const updated = await store.updateRelationship(user.userId, id, {
      relationshipType:
        typeof body.relationshipType === 'string' && VALID_REL_TYPES.has(body.relationshipType)
          ? body.relationshipType
          : undefined,
      strength: body.strength !== undefined ? clampNum(body.strength, 1, 5, 3) : undefined,
      status:
        typeof body.status === 'string' && VALID_REL_STATUSES.has(body.status)
          ? body.status
          : undefined,
      notes: typeof body.notes === 'string' ? clipStr(body.notes, 1000) : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Relationship not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'RELATIONSHIP_UPDATED',
      module: 'Relationship Intelligence',
      summary: `Updated relationship ${updated.sourceCompanyName} ↔ ${updated.targetCompanyName}.`,
      entityId: id,
    });
    res.json({ relationship: updated });
  });

  router.delete('/relationships/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteRelationship(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Relationship not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'RELATIONSHIP_DELETED',
      module: 'Relationship Intelligence',
      summary: `Removed relationship ${id}.`,
      entityId: id,
    });
    res.json({ ok: true });
  });

  router.post('/relationships/:id/interactions', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const relationshipId = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const summary = clipStr(body.summary, 600);
    const interactionDate =
      clipStr(body.interactionDate, 32) || new Date().toISOString().slice(0, 10);
    const channel =
      typeof body.channel === 'string' && VALID_CHANNELS.has(body.channel)
        ? body.channel
        : 'Call';

    if (!summary) {
      res.status(400).json({ error: 'Interaction summary is required.' });
      return;
    }

    const interaction = await store.logRelationshipInteraction(user.userId, {
      relationshipId,
      channel,
      summary,
      interactionDate,
    });
    if (!interaction) {
      res.status(404).json({ error: 'Relationship not found in your workspace.' });
      return;
    }

    await store.createActivityLog(user.userId, {
      actionType: 'INTERACTION_LOGGED',
      module: 'Relationship Intelligence',
      summary: `Logged ${channel} interaction for relationship ${relationshipId}.`,
      entityId: interaction.id,
    });
    res.status(201).json({ interaction });
  });

  // Tasks
  router.post('/tasks', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const title = clipStr(body.title, 200);
    if (!title) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }

    const task = await store.createTask(user.userId, {
      title,
      description: clipStr(body.description, 1000),
      priority:
        typeof body.priority === 'string' && VALID_TASK_PRIORITIES.has(body.priority)
          ? body.priority
          : 'Medium',
      status: 'Pending',
      dueDate: clipStr(body.dueDate, 32),
      relatedBuyerId: clipStr(body.relatedBuyerId, 128),
      relatedOpportunityId: clipStr(body.relatedOpportunityId, 128),
      dependsOnTaskId: clipStr(body.dependsOnTaskId, 128),
      triggeredByRuleId: clipStr(body.triggeredByRuleId, 128),
      isAutomated: Boolean(body.isAutomated),
    });

    await store.createActivityLog(user.userId, {
      actionType: 'TASK_CREATED',
      module: 'Workflow Automation',
      summary: `Created task "${task.title}".`,
      entityId: task.id,
    });

    res.status(201).json({ task });
  });

  router.patch('/tasks/:id/status', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const status = typeof body.status === 'string' ? body.status : '';
    if (!VALID_TASK_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid task status.' });
      return;
    }

    const task = await store.findTaskById(user.userId, id);
    if (!task) {
      res.status(404).json({ error: 'Task not found in your workspace.' });
      return;
    }

    if (status === 'Completed' && task.dependsOnTaskId) {
      const dep = await store.findTaskById(user.userId, task.dependsOnTaskId);
      if (dep && dep.status !== 'Completed') {
        res.status(400).json({
          error: `Complete prerequisite task "${dep.title}" before completing this task.`,
        });
        return;
      }
    }

    const updated = await store.updateTaskStatus(user.userId, id, status);
    await store.createActivityLog(user.userId, {
      actionType: 'TASK_STATUS_UPDATED',
      module: 'Workflow Automation',
      summary: `Marked task "${task.title}" as ${status}.`,
      entityId: id,
    });

    res.json({ task: updated });
  });

  router.delete('/tasks/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteTask(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Task not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'TASK_DELETED',
      module: 'Workflow Automation',
      summary: `Deleted task ${id}.`,
      entityId: id,
    });
    res.json({ ok: true });
  });

  // Workflow Rules
  router.post('/workflow-rules', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const name = clipStr(body.name, 160);
    const triggerType =
      typeof body.triggerType === 'string' && VALID_RULE_TRIGGERS.has(body.triggerType)
        ? body.triggerType
        : '';
    const actionType =
      typeof body.actionType === 'string' && VALID_RULE_ACTIONS.has(body.actionType)
        ? body.actionType
        : '';

    if (!name || !triggerType || !actionType) {
      res.status(400).json({ error: 'Rule name, triggerType, and actionType are required.' });
      return;
    }

    const rule = await store.createWorkflowRule(user.userId, {
      name,
      triggerType,
      actionType,
      enabled: Boolean(body.enabled ?? true),
      executionCount: 0,
      lastTriggeredAt: '',
    });

    await store.createActivityLog(user.userId, {
      actionType: 'WORKFLOW_RULE_CREATED',
      module: 'Workflow Automation',
      summary: `Created automation rule "${rule.name}".`,
      entityId: rule.id,
    });
    res.status(201).json({ rule });
  });

  router.patch('/workflow-rules/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.enabled !== 'boolean') {
      res.status(400).json({ error: 'Boolean enabled field is required.' });
      return;
    }
    const updated = await store.updateWorkflowRule(user.userId, id, {
      enabled: body.enabled,
    });
    if (!updated) {
      res.status(404).json({ error: 'Workflow rule not found in your workspace.' });
      return;
    }
    await store.createActivityLog(user.userId, {
      actionType: 'WORKFLOW_RULE_TOGGLED',
      module: 'Workflow Automation',
      summary: `${body.enabled ? 'Enabled' : 'Paused'} workflow rule "${updated.name}".`,
      entityId: id,
    });
    res.json({ rule: updated });
  });

  router.delete('/workflow-rules/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteWorkflowRule(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Workflow rule not found in your workspace.' });
      return;
    }
    res.json({ ok: true });
  });

  // Notifications
  router.patch('/notifications/:id/read', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const ok = await store.markNotificationRead(user.userId, id);
    if (!ok) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const updatedCount = await store.markAllNotificationsRead(user.userId);
    res.json({ ok: true, updatedCount });
  });

  // Communication Drafts
  router.post('/communication-drafts', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const subject = clipStr(body.subject, 240);
    const draftBody = clipStr(body.body, 6000);
    if (!subject || !draftBody) {
      res.status(400).json({ error: 'Subject and body are required.' });
      return;
    }

    const draft = await store.createCommunicationDraft(user.userId, {
      buyerId: clipStr(body.buyerId, 128),
      companyName: clipStr(body.companyName, 180),
      recipientEmail: clipStr(body.recipientEmail, 200),
      communicationType:
        typeof body.communicationType === 'string' &&
        VALID_COMM_TYPES.has(body.communicationType)
          ? body.communicationType
          : 'Business Email',
      subject,
      body: draftBody,
      tone:
        typeof body.tone === 'string' && VALID_TONES.has(body.tone)
          ? body.tone
          : 'Consultative',
      status:
        typeof body.status === 'string' && VALID_DRAFT_STATUSES.has(body.status)
          ? body.status
          : 'Draft',
    });

    await store.createActivityLog(user.userId, {
      actionType: 'DRAFT_SAVED',
      module: 'Communication Studio',
      summary: `Saved ${draft.communicationType} draft "${draft.subject}".`,
      entityId: draft.id,
    });
    res.status(201).json({ draft });
  });

  router.put('/communication-drafts/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const updated = await store.updateCommunicationDraft(user.userId, id, {
      buyerId: typeof body.buyerId === 'string' ? clipStr(body.buyerId, 128) : undefined,
      companyName:
        typeof body.companyName === 'string' ? clipStr(body.companyName, 180) : undefined,
      recipientEmail:
        typeof body.recipientEmail === 'string'
          ? clipStr(body.recipientEmail, 200)
          : undefined,
      communicationType:
        typeof body.communicationType === 'string' &&
        VALID_COMM_TYPES.has(body.communicationType)
          ? body.communicationType
          : undefined,
      subject: typeof body.subject === 'string' ? clipStr(body.subject, 240) : undefined,
      body: typeof body.body === 'string' ? clipStr(body.body, 6000) : undefined,
      tone:
        typeof body.tone === 'string' && VALID_TONES.has(body.tone) ? body.tone : undefined,
      status:
        typeof body.status === 'string' && VALID_DRAFT_STATUSES.has(body.status)
          ? body.status
          : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Draft not found in your workspace.' });
      return;
    }
    res.json({ draft: updated });
  });

  router.delete('/communication-drafts/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteCommunicationDraft(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Draft not found in your workspace.' });
      return;
    }
    res.json({ ok: true });
  });

  // Research Collections & Notes
  router.post('/research-collections', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const name = clipStr(body.name, 160);
    if (!name) {
      res.status(400).json({ error: 'Collection name is required.' });
      return;
    }

    const col = await store.createResearchCollection(user.userId, {
      name,
      description: clipStr(body.description, 800),
      color: clipStr(body.color, 32) || '#635BFF',
    });
    await store.createActivityLog(user.userId, {
      actionType: 'COLLECTION_CREATED',
      module: 'Knowledge Workspace',
      summary: `Created research collection "${col.name}".`,
      entityId: col.id,
    });
    res.status(201).json({ collection: col });
  });

  router.delete('/research-collections/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteResearchCollection(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Collection not found in your workspace.' });
      return;
    }
    res.json({ ok: true });
  });

  router.post('/research-notes', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const title = clipStr(body.title, 200);
    const content = clipStr(body.content, 12000);
    if (!title || !content) {
      res.status(400).json({ error: 'Note title and content are required.' });
      return;
    }

    const tags = Array.isArray(body.tags)
      ? body.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => clipStr(t, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const category =
      typeof body.category === 'string' && VALID_NOTE_CATEGORIES.has(body.category)
        ? body.category
        : 'Market Research';

    const note = await store.createResearchNote(user.userId, {
      collectionId: clipStr(body.collectionId, 128),
      title,
      category,
      country: clipStr(body.country, 100),
      industry: clipStr(body.industry, 80),
      content,
      tags,
      attachmentName: clipStr(body.attachmentName, 200),
      attachmentSummary: clipStr(body.attachmentSummary, 2000),
      opportunityScore:
        typeof body.opportunityScore === 'number'
          ? clampNum(body.opportunityScore, 0, 100, 50)
          : undefined,
    });

    await store.createActivityLog(user.userId, {
      actionType: 'RESEARCH_SAVED',
      module:
        category === 'Market Research' || category === 'Country Comparison'
          ? 'Global Market Intelligence'
          : 'Knowledge Workspace',
      summary: `Saved ${category}: "${note.title}".`,
      entityId: note.id,
    });
    res.status(201).json({ note });
  });

  router.put('/research-notes/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const tags = Array.isArray(body.tags)
      ? body.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => clipStr(t, 40))
          .filter(Boolean)
          .slice(0, 10)
      : undefined;

    const updated = await store.updateResearchNote(user.userId, id, {
      collectionId:
        typeof body.collectionId === 'string' ? clipStr(body.collectionId, 128) : undefined,
      title: typeof body.title === 'string' ? clipStr(body.title, 200) : undefined,
      category:
        typeof body.category === 'string' && VALID_NOTE_CATEGORIES.has(body.category)
          ? body.category
          : undefined,
      country: typeof body.country === 'string' ? clipStr(body.country, 100) : undefined,
      industry: typeof body.industry === 'string' ? clipStr(body.industry, 80) : undefined,
      content: typeof body.content === 'string' ? clipStr(body.content, 12000) : undefined,
      tags,
      attachmentName:
        typeof body.attachmentName === 'string'
          ? clipStr(body.attachmentName, 200)
          : undefined,
      attachmentSummary:
        typeof body.attachmentSummary === 'string'
          ? clipStr(body.attachmentSummary, 2000)
          : undefined,
      opportunityScore:
        typeof body.opportunityScore === 'number'
          ? clampNum(body.opportunityScore, 0, 100, 50)
          : undefined,
    });

    if (!updated) {
      res.status(404).json({ error: 'Research note not found in your workspace.' });
      return;
    }
    res.json({ note: updated });
  });

  router.delete('/research-notes/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteResearchNote(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Research note not found in your workspace.' });
      return;
    }
    res.json({ ok: true });
  });

  // Custom KPIs
  router.post('/custom-kpis', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const name = clipStr(body.name, 140);
    if (!name) {
      res.status(400).json({ error: 'KPI name is required.' });
      return;
    }
    const kpi = await store.createCustomKpi(user.userId, {
      name,
      metricType:
        typeof body.metricType === 'string' && VALID_KPI_TYPES.has(body.metricType)
          ? body.metricType
          : 'BUYER_COUNT',
      filterRegion: clipStr(body.filterRegion, 60) || 'All',
      filterSector: clipStr(body.filterSector, 80) || 'All',
      targetValue: clampNum(body.targetValue, 0, 10000000, 10),
    });

    await store.createActivityLog(user.userId, {
      actionType: 'CUSTOM_KPI_CREATED',
      module: 'Performance Intelligence',
      summary: `Created custom KPI "${kpi.name}".`,
      entityId: kpi.id,
    });
    res.status(201).json({ kpi });
  });

  router.delete('/custom-kpis/:id', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const id = clipStr(req.params.id, 128);
    const deleted = await store.deleteCustomKpi(user.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Custom KPI not found in your workspace.' });
      return;
    }
    res.json({ ok: true });
  });

  // Export History & Activity Logs
  router.post('/exports', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const filename = clipStr(body.filename, 240);
    if (!filename) {
      res.status(400).json({ error: 'Export filename is required.' });
      return;
    }
    const format =
      typeof body.format === 'string' && VALID_ALL_EXPORT_FORMATS.has(body.format)
        ? (body.format as 'xlsx' | 'csv' | 'json' | 'pdf')
        : 'xlsx';
    const timeLabel =
      clipStr(body.exportedAt, 60) ||
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const entry = await store.createExportHistory(user.userId, {
      filename,
      format,
      recordCount: clampNum(body.recordCount, 0, 100000, 0),
      columnCount: clampNum(body.columnCount, 0, 100, 0),
      scopeLabel: clipStr(body.scopeLabel, 160) || 'Workspace Export',
      exportedAt: timeLabel,
    });

    await store.createActivityLog(user.userId, {
      actionType: 'EXPORT_GENERATED',
      module: 'Export History',
      summary: `Exported ${entry.recordCount} records to ${entry.filename} (${entry.format.toUpperCase()}).`,
      entityId: entry.id,
    });

    res.status(201).json({ exportEntry: entry });
  });

  router.post('/activity-logs', async (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const actionType = clipStr(body.actionType, 80);
    const moduleName = clipStr(body.module, 80);
    const summary = clipStr(body.summary, 400);
    if (!actionType || !moduleName || !summary) {
      res.status(400).json({ error: 'actionType, module, and summary are required.' });
      return;
    }
    const log = await store.createActivityLog(user.userId, {
      actionType,
      module: moduleName,
      summary,
      entityId: clipStr(body.entityId, 128),
    });
    res.status(201).json({ log });
  });

  // Unused VALID_NOTIF_CATEGORIES kept exported/checked if needed later
  void VALID_NOTIF_CATEGORIES;

  return router;
}
