import mongoose, { Schema } from 'mongoose';

const userSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    passwordHash: { type: String, required: true },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'pending'],
      default: 'active',
    },
    organization: {
      type: String,
      default: 'International Talent Desk',
      maxlength: 160,
    },
    roleTitle: {
      type: String,
      default: 'Business Development Lead',
      maxlength: 120,
    },
    defaultRegion: { type: String, default: 'All', maxlength: 60 },
    defaultExportFormat: {
      type: String,
      enum: ['xlsx', 'csv', 'json'],
      default: 'xlsx',
    },
    notificationsEnabled: { type: Boolean, default: true },
    autoRuleHighPriorityTask: { type: Boolean, default: true },
    autoRuleFollowUpReminder: { type: Boolean, default: true },
    resetPasswordTokenHash: { type: String, default: undefined },
    resetPasswordExpiresAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' },
);

const buyerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    companyName: { type: String, required: true, maxlength: 180 },
    country: { type: String, required: true, maxlength: 100 },
    city: { type: String, default: '—', maxlength: 100 },
    region: { type: String, required: true, maxlength: 60 },
    sector: { type: String, required: true, maxlength: 80 },
    contactName: { type: String, default: 'Recruitment Desk', maxlength: 120 },
    contactRole: { type: String, default: 'Talent Acquisition', maxlength: 120 },
    email: { type: String, required: true, maxlength: 200 },
    phone: { type: String, default: '—', maxlength: 60 },
    website: { type: String, default: '', maxlength: 300 },
    licenseNumber: { type: String, default: 'PENDING', maxlength: 80 },
    annualDemand: { type: Number, required: true, min: 0, max: 1000000 },
    stage: {
      type: String,
      required: true,
      enum: ['New', 'Researching', 'Contacted', 'Interested', 'Negotiation', 'Converted', 'On Hold'],
    },
    technique: {
      type: String,
      required: true,
      enum: ['API Export', 'Manual Export'],
    },
    followUpDate: { type: String, default: '', maxlength: 32 },
    notes: { type: String, default: '', maxlength: 2000 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'buyers' },
);

const opportunitySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 200 },
    country: { type: String, required: true, maxlength: 100 },
    industry: { type: String, required: true, maxlength: 80 },
    description: { type: String, default: '', maxlength: 2000 },
    source: {
      type: String,
      required: true,
      enum: ['Market Intelligence', 'API Export', 'Manual Research', 'Partner Referral'],
    },
    priority: {
      type: String,
      required: true,
      enum: ['Low', 'Medium', 'High', 'Critical'],
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      required: true,
      enum: ['Open', 'Evaluating', 'Pursuing', 'Won', 'Archived'],
    },
    dueDate: { type: String, default: '', maxlength: 32 },
    relatedBuyerId: { type: String, default: '', maxlength: 128 },
    relatedCompanyName: { type: String, default: '', maxlength: 180 },
  },
  { timestamps: true, collection: 'opportunities' },
);

const relationshipSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    sourceBuyerId: { type: String, required: true },
    sourceCompanyName: { type: String, required: true, maxlength: 180 },
    targetBuyerId: { type: String, required: true },
    targetCompanyName: { type: String, required: true, maxlength: 180 },
    relationshipType: {
      type: String,
      required: true,
      enum: ['Partner', 'Subsidiary', 'Supplier', 'Joint Venture', 'Client Group', 'Referral Network'],
    },
    strength: { type: Number, required: true, min: 1, max: 5 },
    status: { type: String, required: true, enum: ['Active', 'Developing', 'Dormant'] },
    notes: { type: String, default: '', maxlength: 1000 },
    lastInteractionDate: { type: String, default: '', maxlength: 32 },
    interactionCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'relationships' },
);

const relationshipInteractionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    relationshipId: { type: String, required: true, index: true },
    channel: {
      type: String,
      required: true,
      enum: ['Call', 'Meeting', 'Email Note', 'Briefing'],
    },
    summary: { type: String, required: true, maxlength: 600 },
    interactionDate: { type: String, required: true, maxlength: 32 },
  },
  { timestamps: true, collection: 'relationship_interactions' },
);

const taskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 1000 },
    priority: { type: String, required: true, enum: ['Low', 'Medium', 'High'] },
    status: {
      type: String,
      required: true,
      enum: ['Pending', 'In Progress', 'Completed'],
    },
    dueDate: { type: String, default: '', maxlength: 32 },
    relatedBuyerId: { type: String, default: '', maxlength: 128 },
    relatedOpportunityId: { type: String, default: '', maxlength: 128 },
    dependsOnTaskId: { type: String, default: '', maxlength: 128 },
    triggeredByRuleId: { type: String, default: '', maxlength: 128 },
    isAutomated: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'tasks' },
);

const workflowRuleSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 160 },
    triggerType: {
      type: String,
      required: true,
      enum: ['HIGH_PRIORITY_OPPORTUNITY', 'BUYER_FOLLOWUP_DUE', 'LEAD_STAGE_INTERESTED', 'LEAD_STAGE_CONVERTED'],
    },
    actionType: {
      type: String,
      required: true,
      enum: ['CREATE_FOLLOWUP_TASK', 'CREATE_NOTIFICATION', 'GENERATE_DRAFT_REMINDER'],
    },
    enabled: { type: Boolean, default: true },
    executionCount: { type: Number, default: 0, min: 0 },
    lastTriggeredAt: { type: String, default: '', maxlength: 40 },
  },
  { timestamps: true, collection: 'workflow_rules' },
);

const notificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 180 },
    message: { type: String, required: true, maxlength: 600 },
    category: {
      type: String,
      required: true,
      enum: ['workflow', 'opportunity', 'buyer', 'export', 'system'],
    },
    read: { type: Boolean, default: false },
    linkView: { type: String, default: '', maxlength: 64 },
  },
  { timestamps: true, collection: 'notifications' },
);

const communicationDraftSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    buyerId: { type: String, default: '', maxlength: 128 },
    companyName: { type: String, default: '', maxlength: 180 },
    recipientEmail: { type: String, default: '', maxlength: 200 },
    communicationType: {
      type: String,
      required: true,
      enum: ['Business Email', 'Partnership Proposal', 'Meeting Request', 'Follow-up', 'Business Introduction'],
    },
    subject: { type: String, required: true, maxlength: 240 },
    body: { type: String, required: true, maxlength: 6000 },
    tone: {
      type: String,
      required: true,
      enum: ['Executive', 'Consultative', 'Direct'],
    },
    status: {
      type: String,
      required: true,
      enum: ['Draft', 'Ready', 'Archived'],
    },
  },
  { timestamps: true, collection: 'communication_drafts' },
);

const researchCollectionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 800 },
    color: { type: String, default: '#635BFF', maxlength: 32 },
  },
  { timestamps: true, collection: 'research_collections' },
);

const researchNoteSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    collectionId: { type: String, default: '', maxlength: 128 },
    title: { type: String, required: true, maxlength: 200 },
    category: {
      type: String,
      required: true,
      enum: ['Market Research', 'Country Comparison', 'Strategy Note', 'Company Dossier', 'Saved Report'],
    },
    country: { type: String, default: '', maxlength: 100 },
    industry: { type: String, default: '', maxlength: 80 },
    content: { type: String, required: true, maxlength: 12000 },
    tags: { type: [String], default: [] },
    attachmentName: { type: String, default: '', maxlength: 200 },
    attachmentSummary: { type: String, default: '', maxlength: 2000 },
    opportunityScore: { type: Number, min: 0, max: 100, default: undefined },
  },
  { timestamps: true, collection: 'research_notes' },
);

const customKpiSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 140 },
    metricType: {
      type: String,
      required: true,
      enum: ['BUYER_COUNT', 'ANNUAL_DEMAND', 'OPPORTUNITY_COUNT', 'CONVERSION_RATE', 'TASK_COMPLETION'],
    },
    filterRegion: { type: String, default: 'All', maxlength: 60 },
    filterSector: { type: String, default: 'All', maxlength: 80 },
    targetValue: { type: Number, required: true, min: 0, max: 10000000 },
  },
  { timestamps: true, collection: 'custom_kpis' },
);

const exportHistorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    filename: { type: String, required: true, maxlength: 240 },
    format: {
      type: String,
      required: true,
      enum: ['xlsx', 'csv', 'json', 'pdf'],
    },
    recordCount: { type: Number, required: true, min: 0, max: 100000 },
    columnCount: { type: Number, required: true, min: 0, max: 100 },
    scopeLabel: { type: String, required: true, maxlength: 160 },
    exportedAt: { type: String, required: true, maxlength: 60 },
  },
  { timestamps: true, collection: 'export_histories' },
);

const activityLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    actionType: { type: String, required: true, maxlength: 80 },
    module: { type: String, required: true, maxlength: 80 },
    summary: { type: String, required: true, maxlength: 400 },
    entityId: { type: String, default: '', maxlength: 128 },
  },
  { timestamps: true, collection: 'activity_logs' },
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const BuyerModel = mongoose.models.Buyer || mongoose.model('Buyer', buyerSchema);
export const OpportunityModel =
  mongoose.models.Opportunity || mongoose.model('Opportunity', opportunitySchema);
export const RelationshipModel =
  mongoose.models.Relationship || mongoose.model('Relationship', relationshipSchema);
export const RelationshipInteractionModel =
  mongoose.models.RelationshipInteraction ||
  mongoose.model('RelationshipInteraction', relationshipInteractionSchema);
export const TaskModel = mongoose.models.Task || mongoose.model('Task', taskSchema);
export const WorkflowRuleModel =
  mongoose.models.WorkflowRule || mongoose.model('WorkflowRule', workflowRuleSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const CommunicationDraftModel =
  mongoose.models.CommunicationDraft ||
  mongoose.model('CommunicationDraft', communicationDraftSchema);
export const ResearchCollectionModel =
  mongoose.models.ResearchCollection ||
  mongoose.model('ResearchCollection', researchCollectionSchema);
export const ResearchNoteModel =
  mongoose.models.ResearchNote || mongoose.model('ResearchNote', researchNoteSchema);
export const CustomKpiModel =
  mongoose.models.CustomKpi || mongoose.model('CustomKpi', customKpiSchema);
export const ExportHistoryModel =
  mongoose.models.ExportHistory ||
  mongoose.model('ExportHistory', exportHistorySchema);
export const ActivityLogModel =
  mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
