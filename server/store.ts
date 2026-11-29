import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  ActivityLogModel,
  BuyerModel,
  CommunicationDraftModel,
  CustomKpiModel,
  ExportHistoryModel,
  NotificationModel,
  OpportunityModel,
  RelationshipInteractionModel,
  RelationshipModel,
  ResearchCollectionModel,
  ResearchNoteModel,
  TaskModel,
  UserModel,
  WorkflowRuleModel,
} from './models.ts';
import type {
  SanitizedUser,
  StoredActivityLog,
  StoredBuyer,
  StoredCommunicationDraft,
  StoredCustomKpi,
  StoredExportHistory,
  StoredNotification,
  StoredOpportunity,
  StoredRelationship,
  StoredRelationshipInteraction,
  StoredResearchCollection,
  StoredResearchNote,
  StoredTask,
  StoredUser,
  StoredWorkflowRule,
  WorkspaceBootstrapPayload,
} from './types.ts';

export function makeId(prefix: string): string {
  const rand = crypto.randomBytes(4).toString('hex');
  return `${prefix}_${Date.now()}_${rand}`;
}

function isoDate(val: unknown): string {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'string' && val) return val.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function isoDateTime(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

export function sanitizeUser(user: StoredUser): SanitizedUser {
  return {
    userId: user.userId,
    fullName: user.fullName,
    email: user.email,
    accountStatus: user.accountStatus,
    organization: user.organization,
    roleTitle: user.roleTitle,
    defaultRegion: user.defaultRegion,
    defaultExportFormat: user.defaultExportFormat,
    notificationsEnabled: user.notificationsEnabled,
    autoRuleHighPriorityTask: user.autoRuleHighPriorityTask,
    autoRuleFollowUpReminder: user.autoRuleFollowUpReminder,
    createdAt: isoDateTime(user.createdAt),
    updatedAt: isoDateTime(user.updatedAt),
  };
}

export interface DataStore {
  isReady(): boolean;
  // User & Auth
  createUser(params: {
    fullName: string;
    email: string;
    passwordHash: string;
  }): Promise<StoredUser>;
  findUserByEmail(email: string): Promise<StoredUser | null>;
  findUserById(userId: string): Promise<StoredUser | null>;
  updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        StoredUser,
        | 'fullName'
        | 'organization'
        | 'roleTitle'
        | 'defaultRegion'
        | 'defaultExportFormat'
        | 'notificationsEnabled'
        | 'autoRuleHighPriorityTask'
        | 'autoRuleFollowUpReminder'
      >
    >,
  ): Promise<StoredUser | null>;
  setPasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void>;
  findUserByValidResetToken(tokenHash: string): Promise<StoredUser | null>;
  updateUserPasswordAndClearReset(
    userId: string,
    newPasswordHash: string,
  ): Promise<void>;

  // Workspace bootstrap
  getBootstrap(userId: string): Promise<WorkspaceBootstrapPayload | null>;

  // Buyers
  createBuyer(
    ownerId: string,
    data: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredBuyer>;
  updateBuyer(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredBuyer | null>;
  updateBuyerStage(
    ownerId: string,
    id: string,
    stage: string,
  ): Promise<StoredBuyer | null>;
  bulkUpdateBuyerStage(
    ownerId: string,
    ids: string[],
    stage: string,
  ): Promise<number>;
  deleteBuyer(ownerId: string, id: string): Promise<{ deleted: boolean; cleanedRelationships: number }>;
  bulkDeleteBuyers(ownerId: string, ids: string[]): Promise<number>;
  importBuyers(
    ownerId: string,
    items: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ): Promise<StoredBuyer[]>;
  clearSampleBuyers(ownerId: string): Promise<number>;

  // Opportunities
  createOpportunity(
    ownerId: string,
    data: Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredOpportunity>;
  updateOpportunity(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredOpportunity | null>;
  deleteOpportunity(ownerId: string, id: string): Promise<boolean>;

  // Relationships & Interactions
  createRelationship(
    ownerId: string,
    data: Omit<
      StoredRelationship,
      'id' | 'ownerId' | 'lastInteractionDate' | 'interactionCount' | 'createdAt' | 'updatedAt'
    >,
  ): Promise<StoredRelationship>;
  updateRelationship(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredRelationship, 'relationshipType' | 'strength' | 'status' | 'notes'>>,
  ): Promise<StoredRelationship | null>;
  deleteRelationship(ownerId: string, id: string): Promise<boolean>;
  logRelationshipInteraction(
    ownerId: string,
    params: {
      relationshipId: string;
      channel: string;
      summary: string;
      interactionDate: string;
    },
  ): Promise<StoredRelationshipInteraction | null>;

  // Tasks
  createTask(
    ownerId: string,
    data: Omit<StoredTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredTask>;
  findTaskById(ownerId: string, id: string): Promise<StoredTask | null>;
  updateTaskStatus(
    ownerId: string,
    id: string,
    status: string,
  ): Promise<StoredTask | null>;
  deleteTask(ownerId: string, id: string): Promise<boolean>;

  // Workflow Rules
  createWorkflowRule(
    ownerId: string,
    data: Omit<StoredWorkflowRule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredWorkflowRule>;
  updateWorkflowRule(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredWorkflowRule, 'enabled' | 'executionCount' | 'lastTriggeredAt'>>,
  ): Promise<StoredWorkflowRule | null>;
  listWorkflowRules(ownerId: string): Promise<StoredWorkflowRule[]>;
  deleteWorkflowRule(ownerId: string, id: string): Promise<boolean>;

  // Notifications
  createNotification(
    ownerId: string,
    data: Omit<StoredNotification, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredNotification>;
  markNotificationRead(ownerId: string, id: string): Promise<boolean>;
  markAllNotificationsRead(ownerId: string): Promise<number>;

  // Communication Drafts
  createCommunicationDraft(
    ownerId: string,
    data: Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCommunicationDraft>;
  updateCommunicationDraft(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredCommunicationDraft | null>;
  deleteCommunicationDraft(ownerId: string, id: string): Promise<boolean>;

  // Research Collections & Notes
  createResearchCollection(
    ownerId: string,
    data: Omit<StoredResearchCollection, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchCollection>;
  deleteResearchCollection(ownerId: string, id: string): Promise<boolean>;
  createResearchNote(
    ownerId: string,
    data: Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchNote>;
  updateResearchNote(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredResearchNote | null>;
  deleteResearchNote(ownerId: string, id: string): Promise<boolean>;

  // Custom KPIs
  createCustomKpi(
    ownerId: string,
    data: Omit<StoredCustomKpi, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCustomKpi>;
  deleteCustomKpi(ownerId: string, id: string): Promise<boolean>;

  // Export History & Activity Logs
  createExportHistory(
    ownerId: string,
    data: Omit<StoredExportHistory, 'id' | 'ownerId'>,
  ): Promise<StoredExportHistory>;
  createActivityLog(
    ownerId: string,
    data: Omit<StoredActivityLog, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredActivityLog>;
}

function mapDocUser(doc: Record<string, unknown>): StoredUser {
  return {
    userId: String(doc.userId),
    fullName: String(doc.fullName),
    email: String(doc.email),
    passwordHash: String(doc.passwordHash),
    accountStatus: (doc.accountStatus as StoredUser['accountStatus']) || 'active',
    organization: String(doc.organization || ''),
    roleTitle: String(doc.roleTitle || ''),
    defaultRegion: String(doc.defaultRegion || 'All'),
    defaultExportFormat:
      (doc.defaultExportFormat as StoredUser['defaultExportFormat']) || 'xlsx',
    notificationsEnabled: Boolean(doc.notificationsEnabled ?? true),
    autoRuleHighPriorityTask: Boolean(doc.autoRuleHighPriorityTask ?? true),
    autoRuleFollowUpReminder: Boolean(doc.autoRuleFollowUpReminder ?? true),
    resetPasswordTokenHash: doc.resetPasswordTokenHash
      ? String(doc.resetPasswordTokenHash)
      : undefined,
    resetPasswordExpiresAt:
      doc.resetPasswordExpiresAt instanceof Date
        ? doc.resetPasswordExpiresAt
        : null,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt : new Date(),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt : new Date(),
  };
}

function mapBuyer(d: Record<string, unknown>): StoredBuyer {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    companyName: String(d.companyName || ''),
    country: String(d.country || ''),
    city: String(d.city || ''),
    region: String(d.region || 'Europe'),
    sector: String(d.sector || 'Healthcare & Nursing'),
    contactName: String(d.contactName || ''),
    contactRole: String(d.contactRole || ''),
    email: String(d.email || ''),
    phone: String(d.phone || ''),
    website: String(d.website || ''),
    licenseNumber: String(d.licenseNumber || ''),
    annualDemand: Number(d.annualDemand) || 0,
    stage: String(d.stage || 'New'),
    technique: String(d.technique || 'Manual Export'),
    followUpDate: String(d.followUpDate || ''),
    notes: String(d.notes || ''),
    isSample: Boolean(d.isSample),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapOpportunity(d: Record<string, unknown>): StoredOpportunity {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    title: String(d.title || ''),
    country: String(d.country || ''),
    industry: String(d.industry || ''),
    description: String(d.description || ''),
    source: String(d.source || 'Manual Research'),
    priority: String(d.priority || 'Medium'),
    score: Number(d.score) || 0,
    status: String(d.status || 'Open'),
    dueDate: String(d.dueDate || ''),
    relatedBuyerId: String(d.relatedBuyerId || ''),
    relatedCompanyName: String(d.relatedCompanyName || ''),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapRelationship(d: Record<string, unknown>): StoredRelationship {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    sourceBuyerId: String(d.sourceBuyerId || ''),
    sourceCompanyName: String(d.sourceCompanyName || ''),
    targetBuyerId: String(d.targetBuyerId || ''),
    targetCompanyName: String(d.targetCompanyName || ''),
    relationshipType: String(d.relationshipType || 'Partner'),
    strength: Number(d.strength) || 3,
    status: String(d.status || 'Active'),
    notes: String(d.notes || ''),
    lastInteractionDate: String(d.lastInteractionDate || ''),
    interactionCount: Number(d.interactionCount) || 0,
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapInteraction(d: Record<string, unknown>): StoredRelationshipInteraction {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    relationshipId: String(d.relationshipId || ''),
    channel: String(d.channel || 'Call'),
    summary: String(d.summary || ''),
    interactionDate: String(d.interactionDate || ''),
    createdAt: isoDateTime(d.createdAt),
  };
}

function mapTask(d: Record<string, unknown>): StoredTask {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    title: String(d.title || ''),
    description: String(d.description || ''),
    priority: String(d.priority || 'Medium'),
    status: String(d.status || 'Pending'),
    dueDate: String(d.dueDate || ''),
    relatedBuyerId: String(d.relatedBuyerId || ''),
    relatedOpportunityId: String(d.relatedOpportunityId || ''),
    dependsOnTaskId: String(d.dependsOnTaskId || ''),
    triggeredByRuleId: String(d.triggeredByRuleId || ''),
    isAutomated: Boolean(d.isAutomated),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapWorkflowRule(d: Record<string, unknown>): StoredWorkflowRule {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    name: String(d.name || ''),
    triggerType: String(d.triggerType || 'HIGH_PRIORITY_OPPORTUNITY'),
    actionType: String(d.actionType || 'CREATE_FOLLOWUP_TASK'),
    enabled: Boolean(d.enabled),
    executionCount: Number(d.executionCount) || 0,
    lastTriggeredAt: String(d.lastTriggeredAt || ''),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapNotification(d: Record<string, unknown>): StoredNotification {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    title: String(d.title || ''),
    message: String(d.message || ''),
    category: String(d.category || 'system'),
    read: Boolean(d.read),
    linkView: String(d.linkView || ''),
    createdAt: isoDateTime(d.createdAt),
  };
}

function mapDraft(d: Record<string, unknown>): StoredCommunicationDraft {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    buyerId: String(d.buyerId || ''),
    companyName: String(d.companyName || ''),
    recipientEmail: String(d.recipientEmail || ''),
    communicationType: String(d.communicationType || 'Business Email'),
    subject: String(d.subject || ''),
    body: String(d.body || ''),
    tone: String(d.tone || 'Consultative'),
    status: String(d.status || 'Draft'),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapCollection(d: Record<string, unknown>): StoredResearchCollection {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    name: String(d.name || ''),
    description: String(d.description || ''),
    color: String(d.color || '#635BFF'),
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapNote(d: Record<string, unknown>): StoredResearchNote {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    collectionId: String(d.collectionId || ''),
    title: String(d.title || ''),
    category: String(d.category || 'Market Research'),
    country: String(d.country || ''),
    industry: String(d.industry || ''),
    content: String(d.content || ''),
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    attachmentName: String(d.attachmentName || ''),
    attachmentSummary: String(d.attachmentSummary || ''),
    opportunityScore:
      typeof d.opportunityScore === 'number' ? d.opportunityScore : undefined,
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapCustomKpi(d: Record<string, unknown>): StoredCustomKpi {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    name: String(d.name || ''),
    metricType: String(d.metricType || 'BUYER_COUNT'),
    filterRegion: String(d.filterRegion || 'All'),
    filterSector: String(d.filterSector || 'All'),
    targetValue: Number(d.targetValue) || 0,
    createdAt: isoDate(d.createdAt),
    updatedAt: isoDate(d.updatedAt),
  };
}

function mapExportHistory(d: Record<string, unknown>): StoredExportHistory {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    filename: String(d.filename || ''),
    format: (d.format as StoredExportHistory['format']) || 'xlsx',
    recordCount: Number(d.recordCount) || 0,
    columnCount: Number(d.columnCount) || 0,
    scopeLabel: String(d.scopeLabel || ''),
    exportedAt: String(d.exportedAt || isoDate(d.createdAt)),
  };
}

function mapActivityLog(d: Record<string, unknown>): StoredActivityLog {
  return {
    id: String(d.id),
    ownerId: String(d.ownerId),
    actionType: String(d.actionType || ''),
    module: String(d.module || ''),
    summary: String(d.summary || ''),
    entityId: String(d.entityId || ''),
    createdAt: isoDateTime(d.createdAt),
  };
}

async function seedDefaultWorkspaceForUser(store: DataStore, userId: string) {
  const defaultRules = [
    {
      name: 'High-Priority Opportunity → Auto Follow-Up Task',
      triggerType: 'HIGH_PRIORITY_OPPORTUNITY',
      actionType: 'CREATE_FOLLOWUP_TASK',
      enabled: true,
      executionCount: 0,
      lastTriggeredAt: '',
    },
    {
      name: 'Buyer Follow-Up Date → Scheduled Reminder Task',
      triggerType: 'BUYER_FOLLOWUP_DUE',
      actionType: 'CREATE_FOLLOWUP_TASK',
      enabled: true,
      executionCount: 0,
      lastTriggeredAt: '',
    },
    {
      name: 'Interested / Negotiation Stage → Lead Notification',
      triggerType: 'LEAD_STAGE_INTERESTED',
      actionType: 'CREATE_NOTIFICATION',
      enabled: true,
      executionCount: 0,
      lastTriggeredAt: '',
    },
    {
      name: 'Converted Lead → Milestone Notification',
      triggerType: 'LEAD_STAGE_CONVERTED',
      actionType: 'CREATE_NOTIFICATION',
      enabled: true,
      executionCount: 0,
      lastTriggeredAt: '',
    },
  ];
  for (const r of defaultRules) {
    await store.createWorkflowRule(userId, r);
  }
  await store.createActivityLog(userId, {
    actionType: 'WORKSPACE_INIT',
    module: 'Workspace',
    summary: 'Initialized private MongoDB GLOBALREACH workspace and default workflow rules.',
    entityId: userId,
  });
}

export class MongoDataStore implements DataStore {
  isReady(): boolean {
    return mongoose.connection.readyState === 1;
  }

  async createUser(params: {
    fullName: string;
    email: string;
    passwordHash: string;
  }): Promise<StoredUser> {
    const userId = makeId('usr');
    const created = await UserModel.create({
      userId,
      fullName: params.fullName,
      email: params.email.toLowerCase(),
      passwordHash: params.passwordHash,
      accountStatus: 'active',
    });
    const user = mapDocUser(created.toObject() as Record<string, unknown>);
    await seedDefaultWorkspaceForUser(this, userId);
    return user;
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).lean();
    return doc ? mapDocUser(doc as Record<string, unknown>) : null;
  }

  async findUserById(userId: string): Promise<StoredUser | null> {
    const doc = await UserModel.findOne({ userId }).lean();
    return doc ? mapDocUser(doc as Record<string, unknown>) : null;
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        StoredUser,
        | 'fullName'
        | 'organization'
        | 'roleTitle'
        | 'defaultRegion'
        | 'defaultExportFormat'
        | 'notificationsEnabled'
        | 'autoRuleHighPriorityTask'
        | 'autoRuleFollowUpReminder'
      >
    >,
  ): Promise<StoredUser | null> {
    const doc = await UserModel.findOneAndUpdate(
      { userId },
      { $set: patch },
      { new: true },
    ).lean();
    return doc ? mapDocUser(doc as Record<string, unknown>) : null;
  }

  async setPasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await UserModel.updateOne(
      { userId },
      {
        $set: {
          resetPasswordTokenHash: tokenHash,
          resetPasswordExpiresAt: expiresAt,
        },
      },
    );
  }

  async findUserByValidResetToken(tokenHash: string): Promise<StoredUser | null> {
    const doc = await UserModel.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).lean();
    return doc ? mapDocUser(doc as Record<string, unknown>) : null;
  }

  async updateUserPasswordAndClearReset(
    userId: string,
    newPasswordHash: string,
  ): Promise<void> {
    await UserModel.updateOne(
      { userId },
      {
        $set: { passwordHash: newPasswordHash },
        $unset: { resetPasswordTokenHash: 1, resetPasswordExpiresAt: 1 },
      },
    );
  }

  async getBootstrap(userId: string): Promise<WorkspaceBootstrapPayload | null> {
    const user = await this.findUserById(userId);
    if (!user) return null;

    const [
      buyers,
      opportunities,
      relationships,
      interactions,
      tasks,
      workflowRules,
      notifications,
      communicationDrafts,
      researchCollections,
      researchNotes,
      customKpis,
      exportHistory,
      activityLogs,
    ] = await Promise.all([
      BuyerModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      OpportunityModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      RelationshipModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      RelationshipInteractionModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      TaskModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      WorkflowRuleModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      NotificationModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      CommunicationDraftModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      ResearchCollectionModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      ResearchNoteModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      CustomKpiModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      ExportHistoryModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
      ActivityLogModel.find({ ownerId: userId }).sort({ createdAt: -1 }).lean(),
    ]);

    return {
      profile: sanitizeUser(user),
      buyers: buyers.map((d) => mapBuyer(d as Record<string, unknown>)),
      opportunities: opportunities.map((d) => mapOpportunity(d as Record<string, unknown>)),
      relationships: relationships.map((d) => mapRelationship(d as Record<string, unknown>)),
      interactions: interactions.map((d) => mapInteraction(d as Record<string, unknown>)),
      tasks: tasks.map((d) => mapTask(d as Record<string, unknown>)),
      workflowRules: workflowRules.map((d) => mapWorkflowRule(d as Record<string, unknown>)),
      notifications: notifications.map((d) => mapNotification(d as Record<string, unknown>)),
      communicationDrafts: communicationDrafts.map((d) => mapDraft(d as Record<string, unknown>)),
      researchCollections: researchCollections.map((d) => mapCollection(d as Record<string, unknown>)),
      researchNotes: researchNotes.map((d) => mapNote(d as Record<string, unknown>)),
      customKpis: customKpis.map((d) => mapCustomKpi(d as Record<string, unknown>)),
      exportHistory: exportHistory.map((d) => mapExportHistory(d as Record<string, unknown>)),
      activityLogs: activityLogs.map((d) => mapActivityLog(d as Record<string, unknown>)),
    };
  }

  async createBuyer(
    ownerId: string,
    data: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredBuyer> {
    const id = makeId('buy');
    const created = await BuyerModel.create({ id, ownerId, ...data });
    return mapBuyer(created.toObject() as Record<string, unknown>);
  }

  async updateBuyer(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredBuyer | null> {
    const updated = await BuyerModel.findOneAndUpdate(
      { id, ownerId },
      { $set: data },
      { new: true },
    ).lean();
    return updated ? mapBuyer(updated as Record<string, unknown>) : null;
  }

  async updateBuyerStage(
    ownerId: string,
    id: string,
    stage: string,
  ): Promise<StoredBuyer | null> {
    const updated = await BuyerModel.findOneAndUpdate(
      { id, ownerId },
      { $set: { stage } },
      { new: true },
    ).lean();
    return updated ? mapBuyer(updated as Record<string, unknown>) : null;
  }

  async bulkUpdateBuyerStage(
    ownerId: string,
    ids: string[],
    stage: string,
  ): Promise<number> {
    const res = await BuyerModel.updateMany(
      { id: { $in: ids }, ownerId },
      { $set: { stage } },
    );
    return res.modifiedCount;
  }

  async deleteBuyer(
    ownerId: string,
    id: string,
  ): Promise<{ deleted: boolean; cleanedRelationships: number }> {
    const del = await BuyerModel.deleteOne({ id, ownerId });
    if (del.deletedCount === 0) {
      return { deleted: false, cleanedRelationships: 0 };
    }
    const rels = await RelationshipModel.find({
      ownerId,
      $or: [{ sourceBuyerId: id }, { targetBuyerId: id }],
    }).lean();
    const relIds = rels.map((r) => String((r as Record<string, unknown>).id));
    if (relIds.length > 0) {
      await RelationshipModel.deleteMany({ id: { $in: relIds }, ownerId });
      await RelationshipInteractionModel.deleteMany({
        relationshipId: { $in: relIds },
        ownerId,
      });
    }
    await OpportunityModel.updateMany(
      { ownerId, relatedBuyerId: id },
      { $set: { relatedBuyerId: '' } },
    );
    return { deleted: true, cleanedRelationships: relIds.length };
  }

  async bulkDeleteBuyers(ownerId: string, ids: string[]): Promise<number> {
    const res = await BuyerModel.deleteMany({ id: { $in: ids }, ownerId });
    if (res.deletedCount > 0) {
      const rels = await RelationshipModel.find({
        ownerId,
        $or: [{ sourceBuyerId: { $in: ids } }, { targetBuyerId: { $in: ids } }],
      }).lean();
      const relIds = rels.map((r) => String((r as Record<string, unknown>).id));
      if (relIds.length > 0) {
        await RelationshipModel.deleteMany({ id: { $in: relIds }, ownerId });
        await RelationshipInteractionModel.deleteMany({
          relationshipId: { $in: relIds },
          ownerId,
        });
      }
      await OpportunityModel.updateMany(
        { ownerId, relatedBuyerId: { $in: ids } },
        { $set: { relatedBuyerId: '' } },
      );
    }
    return res.deletedCount;
  }

  async importBuyers(
    ownerId: string,
    items: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ): Promise<StoredBuyer[]> {
    if (items.length === 0) return [];
    const existing = await BuyerModel.find({ ownerId }).lean();
    const existingKeys = new Set(
      existing.map((b) => {
        const rec = b as Record<string, unknown>;
        return `${String(rec.companyName || '').toLowerCase()}::${String(rec.email || '').toLowerCase()}`;
      }),
    );
    const toInsert = [];
    for (const item of items) {
      const key = `${item.companyName.toLowerCase()}::${item.email.toLowerCase()}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      toInsert.push({ id: makeId('imp'), ownerId, ...item });
    }
    if (toInsert.length === 0) return [];
    const inserted = await BuyerModel.insertMany(toInsert);
    return inserted.map((d) => mapBuyer(d.toObject() as Record<string, unknown>));
  }

  async clearSampleBuyers(ownerId: string): Promise<number> {
    const res = await BuyerModel.deleteMany({ ownerId, isSample: true });
    return res.deletedCount;
  }

  async createOpportunity(
    ownerId: string,
    data: Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredOpportunity> {
    const id = makeId('opp');
    const created = await OpportunityModel.create({ id, ownerId, ...data });
    return mapOpportunity(created.toObject() as Record<string, unknown>);
  }

  async updateOpportunity(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredOpportunity | null> {
    const updated = await OpportunityModel.findOneAndUpdate(
      { id, ownerId },
      { $set: data },
      { new: true },
    ).lean();
    return updated ? mapOpportunity(updated as Record<string, unknown>) : null;
  }

  async deleteOpportunity(ownerId: string, id: string): Promise<boolean> {
    const res = await OpportunityModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createRelationship(
    ownerId: string,
    data: Omit<
      StoredRelationship,
      'id' | 'ownerId' | 'lastInteractionDate' | 'interactionCount' | 'createdAt' | 'updatedAt'
    >,
  ): Promise<StoredRelationship> {
    const id = makeId('rel');
    const created = await RelationshipModel.create({
      id,
      ownerId,
      ...data,
      lastInteractionDate: '',
      interactionCount: 0,
    });
    return mapRelationship(created.toObject() as Record<string, unknown>);
  }

  async updateRelationship(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredRelationship, 'relationshipType' | 'strength' | 'status' | 'notes'>>,
  ): Promise<StoredRelationship | null> {
    const updated = await RelationshipModel.findOneAndUpdate(
      { id, ownerId },
      { $set: patch },
      { new: true },
    ).lean();
    return updated ? mapRelationship(updated as Record<string, unknown>) : null;
  }

  async deleteRelationship(ownerId: string, id: string): Promise<boolean> {
    const res = await RelationshipModel.deleteOne({ id, ownerId });
    if (res.deletedCount > 0) {
      await RelationshipInteractionModel.deleteMany({ relationshipId: id, ownerId });
      return true;
    }
    return false;
  }

  async logRelationshipInteraction(
    ownerId: string,
    params: {
      relationshipId: string;
      channel: string;
      summary: string;
      interactionDate: string;
    },
  ): Promise<StoredRelationshipInteraction | null> {
    const rel = await RelationshipModel.findOneAndUpdate(
      { id: params.relationshipId, ownerId },
      {
        $set: { lastInteractionDate: params.interactionDate },
        $inc: { interactionCount: 1 },
      },
      { new: true },
    ).lean();
    if (!rel) return null;
    const id = makeId('inter');
    const created = await RelationshipInteractionModel.create({
      id,
      ownerId,
      ...params,
    });
    return mapInteraction(created.toObject() as Record<string, unknown>);
  }

  async createTask(
    ownerId: string,
    data: Omit<StoredTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredTask> {
    const id = makeId('task');
    const created = await TaskModel.create({ id, ownerId, ...data });
    return mapTask(created.toObject() as Record<string, unknown>);
  }

  async findTaskById(ownerId: string, id: string): Promise<StoredTask | null> {
    const doc = await TaskModel.findOne({ id, ownerId }).lean();
    return doc ? mapTask(doc as Record<string, unknown>) : null;
  }

  async updateTaskStatus(
    ownerId: string,
    id: string,
    status: string,
  ): Promise<StoredTask | null> {
    const updated = await TaskModel.findOneAndUpdate(
      { id, ownerId },
      { $set: { status } },
      { new: true },
    ).lean();
    return updated ? mapTask(updated as Record<string, unknown>) : null;
  }

  async deleteTask(ownerId: string, id: string): Promise<boolean> {
    const res = await TaskModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createWorkflowRule(
    ownerId: string,
    data: Omit<StoredWorkflowRule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredWorkflowRule> {
    const id = makeId('rule');
    const created = await WorkflowRuleModel.create({ id, ownerId, ...data });
    return mapWorkflowRule(created.toObject() as Record<string, unknown>);
  }

  async updateWorkflowRule(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredWorkflowRule, 'enabled' | 'executionCount' | 'lastTriggeredAt'>>,
  ): Promise<StoredWorkflowRule | null> {
    const updated = await WorkflowRuleModel.findOneAndUpdate(
      { id, ownerId },
      { $set: patch },
      { new: true },
    ).lean();
    return updated ? mapWorkflowRule(updated as Record<string, unknown>) : null;
  }

  async listWorkflowRules(ownerId: string): Promise<StoredWorkflowRule[]> {
    const docs = await WorkflowRuleModel.find({ ownerId }).sort({ createdAt: -1 }).lean();
    return docs.map((d) => mapWorkflowRule(d as Record<string, unknown>));
  }

  async deleteWorkflowRule(ownerId: string, id: string): Promise<boolean> {
    const res = await WorkflowRuleModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createNotification(
    ownerId: string,
    data: Omit<StoredNotification, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredNotification> {
    const id = makeId('notif');
    const created = await NotificationModel.create({ id, ownerId, ...data });
    return mapNotification(created.toObject() as Record<string, unknown>);
  }

  async markNotificationRead(ownerId: string, id: string): Promise<boolean> {
    const res = await NotificationModel.updateOne(
      { id, ownerId },
      { $set: { read: true } },
    );
    return res.matchedCount > 0;
  }

  async markAllNotificationsRead(ownerId: string): Promise<number> {
    const res = await NotificationModel.updateMany(
      { ownerId, read: false },
      { $set: { read: true } },
    );
    return res.modifiedCount;
  }

  async createCommunicationDraft(
    ownerId: string,
    data: Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCommunicationDraft> {
    const id = makeId('draft');
    const created = await CommunicationDraftModel.create({ id, ownerId, ...data });
    return mapDraft(created.toObject() as Record<string, unknown>);
  }

  async updateCommunicationDraft(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredCommunicationDraft | null> {
    const updated = await CommunicationDraftModel.findOneAndUpdate(
      { id, ownerId },
      { $set: data },
      { new: true },
    ).lean();
    return updated ? mapDraft(updated as Record<string, unknown>) : null;
  }

  async deleteCommunicationDraft(ownerId: string, id: string): Promise<boolean> {
    const res = await CommunicationDraftModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createResearchCollection(
    ownerId: string,
    data: Omit<StoredResearchCollection, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchCollection> {
    const id = makeId('col');
    const created = await ResearchCollectionModel.create({ id, ownerId, ...data });
    return mapCollection(created.toObject() as Record<string, unknown>);
  }

  async deleteResearchCollection(ownerId: string, id: string): Promise<boolean> {
    const res = await ResearchCollectionModel.deleteOne({ id, ownerId });
    if (res.deletedCount > 0) {
      await ResearchNoteModel.updateMany(
        { ownerId, collectionId: id },
        { $set: { collectionId: '' } },
      );
      return true;
    }
    return false;
  }

  async createResearchNote(
    ownerId: string,
    data: Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchNote> {
    const id = makeId('note');
    const created = await ResearchNoteModel.create({ id, ownerId, ...data });
    return mapNote(created.toObject() as Record<string, unknown>);
  }

  async updateResearchNote(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredResearchNote | null> {
    const updated = await ResearchNoteModel.findOneAndUpdate(
      { id, ownerId },
      { $set: data },
      { new: true },
    ).lean();
    return updated ? mapNote(updated as Record<string, unknown>) : null;
  }

  async deleteResearchNote(ownerId: string, id: string): Promise<boolean> {
    const res = await ResearchNoteModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createCustomKpi(
    ownerId: string,
    data: Omit<StoredCustomKpi, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCustomKpi> {
    const id = makeId('kpi');
    const created = await CustomKpiModel.create({ id, ownerId, ...data });
    return mapCustomKpi(created.toObject() as Record<string, unknown>);
  }

  async deleteCustomKpi(ownerId: string, id: string): Promise<boolean> {
    const res = await CustomKpiModel.deleteOne({ id, ownerId });
    return res.deletedCount > 0;
  }

  async createExportHistory(
    ownerId: string,
    data: Omit<StoredExportHistory, 'id' | 'ownerId'>,
  ): Promise<StoredExportHistory> {
    const id = makeId('exp');
    const created = await ExportHistoryModel.create({ id, ownerId, ...data });
    return mapExportHistory(created.toObject() as Record<string, unknown>);
  }

  async createActivityLog(
    ownerId: string,
    data: Omit<StoredActivityLog, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredActivityLog> {
    const id = makeId('log');
    const created = await ActivityLogModel.create({ id, ownerId, ...data });
    return mapActivityLog(created.toObject() as Record<string, unknown>);
  }
}

/**
 * In-memory test adapter strictly for automated tests when MONGODB_URI is not provisioned in CI/sandbox.
 */
export class MemoryTestStore implements DataStore {
  private users = new Map<string, StoredUser>();
  private buyers: StoredBuyer[] = [];
  private opportunities: StoredOpportunity[] = [];
  private relationships: StoredRelationship[] = [];
  private interactions: StoredRelationshipInteraction[] = [];
  private tasks: StoredTask[] = [];
  private workflowRules: StoredWorkflowRule[] = [];
  private notifications: StoredNotification[] = [];
  private drafts: StoredCommunicationDraft[] = [];
  private collections: StoredResearchCollection[] = [];
  private notes: StoredResearchNote[] = [];
  private kpis: StoredCustomKpi[] = [];
  private exports: StoredExportHistory[] = [];
  private logs: StoredActivityLog[] = [];

  isReady(): boolean {
    return true;
  }

  async createUser(params: {
    fullName: string;
    email: string;
    passwordHash: string;
  }): Promise<StoredUser> {
    const normEmail = params.email.toLowerCase();
    for (const u of this.users.values()) {
      if (u.email === normEmail) {
        const err = new Error('Duplicate email') as Error & { code?: number };
        err.code = 11000;
        throw err;
      }
    }
    const now = new Date();
    const userId = makeId('usr');
    const user: StoredUser = {
      userId,
      fullName: params.fullName,
      email: normEmail,
      passwordHash: params.passwordHash,
      accountStatus: 'active',
      organization: 'International Talent Desk',
      roleTitle: 'Business Development Lead',
      defaultRegion: 'All',
      defaultExportFormat: 'xlsx',
      notificationsEnabled: true,
      autoRuleHighPriorityTask: true,
      autoRuleFollowUpReminder: true,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(userId, user);
    await seedDefaultWorkspaceForUser(this, userId);
    return { ...user };
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const norm = email.toLowerCase();
    for (const u of this.users.values()) {
      if (u.email === norm) return { ...u };
    }
    return null;
  }

  async findUserById(userId: string): Promise<StoredUser | null> {
    const u = this.users.get(userId);
    return u ? { ...u } : null;
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        StoredUser,
        | 'fullName'
        | 'organization'
        | 'roleTitle'
        | 'defaultRegion'
        | 'defaultExportFormat'
        | 'notificationsEnabled'
        | 'autoRuleHighPriorityTask'
        | 'autoRuleFollowUpReminder'
      >
    >,
  ): Promise<StoredUser | null> {
    const u = this.users.get(userId);
    if (!u) return null;
    const updated: StoredUser = { ...u, ...patch, updatedAt: new Date() };
    this.users.set(userId, updated);
    return { ...updated };
  }

  async setPasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const u = this.users.get(userId);
    if (!u) return;
    u.resetPasswordTokenHash = tokenHash;
    u.resetPasswordExpiresAt = expiresAt;
    u.updatedAt = new Date();
  }

  async findUserByValidResetToken(tokenHash: string): Promise<StoredUser | null> {
    const now = Date.now();
    for (const u of this.users.values()) {
      if (
        u.resetPasswordTokenHash === tokenHash &&
        u.resetPasswordExpiresAt &&
        u.resetPasswordExpiresAt.getTime() > now
      ) {
        return { ...u };
      }
    }
    return null;
  }

  async updateUserPasswordAndClearReset(
    userId: string,
    newPasswordHash: string,
  ): Promise<void> {
    const u = this.users.get(userId);
    if (!u) return;
    u.passwordHash = newPasswordHash;
    u.resetPasswordTokenHash = undefined;
    u.resetPasswordExpiresAt = null;
    u.updatedAt = new Date();
  }

  async getBootstrap(userId: string): Promise<WorkspaceBootstrapPayload | null> {
    const u = await this.findUserById(userId);
    if (!u) return null;
    return {
      profile: sanitizeUser(u),
      buyers: this.buyers.filter((b) => b.ownerId === userId),
      opportunities: this.opportunities.filter((o) => o.ownerId === userId),
      relationships: this.relationships.filter((r) => r.ownerId === userId),
      interactions: this.interactions.filter((i) => i.ownerId === userId),
      tasks: this.tasks.filter((t) => t.ownerId === userId),
      workflowRules: this.workflowRules.filter((r) => r.ownerId === userId),
      notifications: this.notifications.filter((n) => n.ownerId === userId),
      communicationDrafts: this.drafts.filter((d) => d.ownerId === userId),
      researchCollections: this.collections.filter((c) => c.ownerId === userId),
      researchNotes: this.notes.filter((n) => n.ownerId === userId),
      customKpis: this.kpis.filter((k) => k.ownerId === userId),
      exportHistory: this.exports.filter((e) => e.ownerId === userId),
      activityLogs: this.logs.filter((l) => l.ownerId === userId),
    };
  }

  async createBuyer(
    ownerId: string,
    data: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredBuyer> {
    const today = isoDate(new Date());
    const rec: StoredBuyer = {
      id: makeId('buy'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.buyers.unshift(rec);
    return rec;
  }

  async updateBuyer(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredBuyer | null> {
    const idx = this.buyers.findIndex((b) => b.id === id && b.ownerId === ownerId);
    if (idx === -1) return null;
    this.buyers[idx] = { ...this.buyers[idx], ...data, updatedAt: isoDate(new Date()) };
    return this.buyers[idx];
  }

  async updateBuyerStage(ownerId: string, id: string, stage: string): Promise<StoredBuyer | null> {
    return this.updateBuyer(ownerId, id, { stage });
  }

  async bulkUpdateBuyerStage(ownerId: string, ids: string[], stage: string): Promise<number> {
    let count = 0;
    const set = new Set(ids);
    for (const b of this.buyers) {
      if (b.ownerId === ownerId && set.has(b.id)) {
        b.stage = stage;
        b.updatedAt = isoDate(new Date());
        count += 1;
      }
    }
    return count;
  }

  async deleteBuyer(
    ownerId: string,
    id: string,
  ): Promise<{ deleted: boolean; cleanedRelationships: number }> {
    const before = this.buyers.length;
    this.buyers = this.buyers.filter((b) => !(b.id === id && b.ownerId === ownerId));
    if (this.buyers.length === before) return { deleted: false, cleanedRelationships: 0 };
    const relIds = this.relationships
      .filter((r) => r.ownerId === ownerId && (r.sourceBuyerId === id || r.targetBuyerId === id))
      .map((r) => r.id);
    const relSet = new Set(relIds);
    this.relationships = this.relationships.filter((r) => !relSet.has(r.id));
    this.interactions = this.interactions.filter((i) => !relSet.has(i.relationshipId));
    for (const o of this.opportunities) {
      if (o.ownerId === ownerId && o.relatedBuyerId === id) o.relatedBuyerId = '';
    }
    return { deleted: true, cleanedRelationships: relIds.length };
  }

  async bulkDeleteBuyers(ownerId: string, ids: string[]): Promise<number> {
    let count = 0;
    for (const id of ids) {
      const r = await this.deleteBuyer(ownerId, id);
      if (r.deleted) count += 1;
    }
    return count;
  }

  async importBuyers(
    ownerId: string,
    items: Omit<StoredBuyer, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ): Promise<StoredBuyer[]> {
    const keys = new Set(
      this.buyers
        .filter((b) => b.ownerId === ownerId)
        .map((b) => `${b.companyName.toLowerCase()}::${b.email.toLowerCase()}`),
    );
    const added: StoredBuyer[] = [];
    for (const item of items) {
      const key = `${item.companyName.toLowerCase()}::${item.email.toLowerCase()}`;
      if (keys.has(key)) continue;
      keys.add(key);
      const created = await this.createBuyer(ownerId, item);
      added.push(created);
    }
    return added;
  }

  async clearSampleBuyers(ownerId: string): Promise<number> {
    const before = this.buyers.length;
    this.buyers = this.buyers.filter((b) => !(b.ownerId === ownerId && b.isSample));
    return before - this.buyers.length;
  }

  async createOpportunity(
    ownerId: string,
    data: Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredOpportunity> {
    const today = isoDate(new Date());
    const rec: StoredOpportunity = {
      id: makeId('opp'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.opportunities.unshift(rec);
    return rec;
  }

  async updateOpportunity(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredOpportunity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredOpportunity | null> {
    const idx = this.opportunities.findIndex((o) => o.id === id && o.ownerId === ownerId);
    if (idx === -1) return null;
    this.opportunities[idx] = {
      ...this.opportunities[idx],
      ...data,
      updatedAt: isoDate(new Date()),
    };
    return this.opportunities[idx];
  }

  async deleteOpportunity(ownerId: string, id: string): Promise<boolean> {
    const before = this.opportunities.length;
    this.opportunities = this.opportunities.filter((o) => !(o.id === id && o.ownerId === ownerId));
    return this.opportunities.length < before;
  }

  async createRelationship(
    ownerId: string,
    data: Omit<
      StoredRelationship,
      'id' | 'ownerId' | 'lastInteractionDate' | 'interactionCount' | 'createdAt' | 'updatedAt'
    >,
  ): Promise<StoredRelationship> {
    const today = isoDate(new Date());
    const rec: StoredRelationship = {
      id: makeId('rel'),
      ownerId,
      ...data,
      lastInteractionDate: '',
      interactionCount: 0,
      createdAt: today,
      updatedAt: today,
    };
    this.relationships.unshift(rec);
    return rec;
  }

  async updateRelationship(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredRelationship, 'relationshipType' | 'strength' | 'status' | 'notes'>>,
  ): Promise<StoredRelationship | null> {
    const idx = this.relationships.findIndex((r) => r.id === id && r.ownerId === ownerId);
    if (idx === -1) return null;
    this.relationships[idx] = {
      ...this.relationships[idx],
      ...patch,
      updatedAt: isoDate(new Date()),
    };
    return this.relationships[idx];
  }

  async deleteRelationship(ownerId: string, id: string): Promise<boolean> {
    const before = this.relationships.length;
    this.relationships = this.relationships.filter((r) => !(r.id === id && r.ownerId === ownerId));
    if (this.relationships.length === before) return false;
    this.interactions = this.interactions.filter(
      (i) => !(i.relationshipId === id && i.ownerId === ownerId),
    );
    return true;
  }

  async logRelationshipInteraction(
    ownerId: string,
    params: {
      relationshipId: string;
      channel: string;
      summary: string;
      interactionDate: string;
    },
  ): Promise<StoredRelationshipInteraction | null> {
    const rel = this.relationships.find(
      (r) => r.id === params.relationshipId && r.ownerId === ownerId,
    );
    if (!rel) return null;
    rel.lastInteractionDate = params.interactionDate;
    rel.interactionCount += 1;
    rel.updatedAt = isoDate(new Date());
    const inter: StoredRelationshipInteraction = {
      id: makeId('inter'),
      ownerId,
      ...params,
      createdAt: new Date().toISOString(),
    };
    this.interactions.unshift(inter);
    return inter;
  }

  async createTask(
    ownerId: string,
    data: Omit<StoredTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredTask> {
    const today = isoDate(new Date());
    const rec: StoredTask = {
      id: makeId('task'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.tasks.unshift(rec);
    return rec;
  }

  async findTaskById(ownerId: string, id: string): Promise<StoredTask | null> {
    return this.tasks.find((t) => t.id === id && t.ownerId === ownerId) || null;
  }

  async updateTaskStatus(ownerId: string, id: string, status: string): Promise<StoredTask | null> {
    const idx = this.tasks.findIndex((t) => t.id === id && t.ownerId === ownerId);
    if (idx === -1) return null;
    this.tasks[idx] = { ...this.tasks[idx], status, updatedAt: isoDate(new Date()) };
    return this.tasks[idx];
  }

  async deleteTask(ownerId: string, id: string): Promise<boolean> {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((t) => !(t.id === id && t.ownerId === ownerId));
    return this.tasks.length < before;
  }

  async createWorkflowRule(
    ownerId: string,
    data: Omit<StoredWorkflowRule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredWorkflowRule> {
    const today = isoDate(new Date());
    const rec: StoredWorkflowRule = {
      id: makeId('rule'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.workflowRules.unshift(rec);
    return rec;
  }

  async updateWorkflowRule(
    ownerId: string,
    id: string,
    patch: Partial<Pick<StoredWorkflowRule, 'enabled' | 'executionCount' | 'lastTriggeredAt'>>,
  ): Promise<StoredWorkflowRule | null> {
    const idx = this.workflowRules.findIndex((r) => r.id === id && r.ownerId === ownerId);
    if (idx === -1) return null;
    this.workflowRules[idx] = {
      ...this.workflowRules[idx],
      ...patch,
      updatedAt: isoDate(new Date()),
    };
    return this.workflowRules[idx];
  }

  async listWorkflowRules(ownerId: string): Promise<StoredWorkflowRule[]> {
    return this.workflowRules.filter((r) => r.ownerId === ownerId);
  }

  async deleteWorkflowRule(ownerId: string, id: string): Promise<boolean> {
    const before = this.workflowRules.length;
    this.workflowRules = this.workflowRules.filter((r) => !(r.id === id && r.ownerId === ownerId));
    return this.workflowRules.length < before;
  }

  async createNotification(
    ownerId: string,
    data: Omit<StoredNotification, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredNotification> {
    const rec: StoredNotification = {
      id: makeId('notif'),
      ownerId,
      ...data,
      createdAt: new Date().toISOString(),
    };
    this.notifications.unshift(rec);
    return rec;
  }

  async markNotificationRead(ownerId: string, id: string): Promise<boolean> {
    const n = this.notifications.find((item) => item.id === id && item.ownerId === ownerId);
    if (!n) return false;
    n.read = true;
    return true;
  }

  async markAllNotificationsRead(ownerId: string): Promise<number> {
    let count = 0;
    for (const n of this.notifications) {
      if (n.ownerId === ownerId && !n.read) {
        n.read = true;
        count += 1;
      }
    }
    return count;
  }

  async createCommunicationDraft(
    ownerId: string,
    data: Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCommunicationDraft> {
    const today = isoDate(new Date());
    const rec: StoredCommunicationDraft = {
      id: makeId('draft'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.drafts.unshift(rec);
    return rec;
  }

  async updateCommunicationDraft(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredCommunicationDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredCommunicationDraft | null> {
    const idx = this.drafts.findIndex((d) => d.id === id && d.ownerId === ownerId);
    if (idx === -1) return null;
    this.drafts[idx] = { ...this.drafts[idx], ...data, updatedAt: isoDate(new Date()) };
    return this.drafts[idx];
  }

  async deleteCommunicationDraft(ownerId: string, id: string): Promise<boolean> {
    const before = this.drafts.length;
    this.drafts = this.drafts.filter((d) => !(d.id === id && d.ownerId === ownerId));
    return this.drafts.length < before;
  }

  async createResearchCollection(
    ownerId: string,
    data: Omit<StoredResearchCollection, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchCollection> {
    const today = isoDate(new Date());
    const rec: StoredResearchCollection = {
      id: makeId('col'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.collections.unshift(rec);
    return rec;
  }

  async deleteResearchCollection(ownerId: string, id: string): Promise<boolean> {
    const before = this.collections.length;
    this.collections = this.collections.filter((c) => !(c.id === id && c.ownerId === ownerId));
    if (this.collections.length === before) return false;
    for (const n of this.notes) {
      if (n.ownerId === ownerId && n.collectionId === id) n.collectionId = '';
    }
    return true;
  }

  async createResearchNote(
    ownerId: string,
    data: Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredResearchNote> {
    const today = isoDate(new Date());
    const rec: StoredResearchNote = {
      id: makeId('note'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.notes.unshift(rec);
    return rec;
  }

  async updateResearchNote(
    ownerId: string,
    id: string,
    data: Partial<Omit<StoredResearchNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<StoredResearchNote | null> {
    const idx = this.notes.findIndex((n) => n.id === id && n.ownerId === ownerId);
    if (idx === -1) return null;
    this.notes[idx] = { ...this.notes[idx], ...data, updatedAt: isoDate(new Date()) };
    return this.notes[idx];
  }

  async deleteResearchNote(ownerId: string, id: string): Promise<boolean> {
    const before = this.notes.length;
    this.notes = this.notes.filter((n) => !(n.id === id && n.ownerId === ownerId));
    return this.notes.length < before;
  }

  async createCustomKpi(
    ownerId: string,
    data: Omit<StoredCustomKpi, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ): Promise<StoredCustomKpi> {
    const today = isoDate(new Date());
    const rec: StoredCustomKpi = {
      id: makeId('kpi'),
      ownerId,
      ...data,
      createdAt: today,
      updatedAt: today,
    };
    this.kpis.unshift(rec);
    return rec;
  }

  async deleteCustomKpi(ownerId: string, id: string): Promise<boolean> {
    const before = this.kpis.length;
    this.kpis = this.kpis.filter((k) => !(k.id === id && k.ownerId === ownerId));
    return this.kpis.length < before;
  }

  async createExportHistory(
    ownerId: string,
    data: Omit<StoredExportHistory, 'id' | 'ownerId'>,
  ): Promise<StoredExportHistory> {
    const rec: StoredExportHistory = { id: makeId('exp'), ownerId, ...data };
    this.exports.unshift(rec);
    return rec;
  }

  async createActivityLog(
    ownerId: string,
    data: Omit<StoredActivityLog, 'id' | 'ownerId' | 'createdAt'>,
  ): Promise<StoredActivityLog> {
    const rec: StoredActivityLog = {
      id: makeId('log'),
      ownerId,
      ...data,
      createdAt: new Date().toISOString(),
    };
    this.logs.unshift(rec);
    return rec;
  }
}
