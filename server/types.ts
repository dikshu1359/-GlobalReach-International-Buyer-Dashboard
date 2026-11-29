export type AccountStatus = 'active' | 'suspended' | 'pending';
export type ExportFormat = 'xlsx' | 'csv' | 'json';

export interface StoredUser {
  userId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  accountStatus: AccountStatus;
  organization: string;
  roleTitle: string;
  defaultRegion: string;
  defaultExportFormat: ExportFormat;
  notificationsEnabled: boolean;
  autoRuleHighPriorityTask: boolean;
  autoRuleFollowUpReminder: boolean;
  resetPasswordTokenHash?: string;
  resetPasswordExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SanitizedUser {
  userId: string;
  fullName: string;
  email: string;
  accountStatus: AccountStatus;
  organization: string;
  roleTitle: string;
  defaultRegion: string;
  defaultExportFormat: ExportFormat;
  notificationsEnabled: boolean;
  autoRuleHighPriorityTask: boolean;
  autoRuleFollowUpReminder: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredBuyer {
  id: string;
  ownerId: string;
  companyName: string;
  country: string;
  city: string;
  region: string;
  sector: string;
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  website: string;
  licenseNumber: string;
  annualDemand: number;
  stage: string;
  technique: string;
  followUpDate: string;
  notes: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredOpportunity {
  id: string;
  ownerId: string;
  title: string;
  country: string;
  industry: string;
  description: string;
  source: string;
  priority: string;
  score: number;
  status: string;
  dueDate: string;
  relatedBuyerId: string;
  relatedCompanyName: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRelationship {
  id: string;
  ownerId: string;
  sourceBuyerId: string;
  sourceCompanyName: string;
  targetBuyerId: string;
  targetCompanyName: string;
  relationshipType: string;
  strength: number;
  status: string;
  notes: string;
  lastInteractionDate: string;
  interactionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRelationshipInteraction {
  id: string;
  ownerId: string;
  relationshipId: string;
  channel: string;
  summary: string;
  interactionDate: string;
  createdAt: string;
}

export interface StoredTask {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  dueDate: string;
  relatedBuyerId: string;
  relatedOpportunityId: string;
  dependsOnTaskId: string;
  triggeredByRuleId: string;
  isAutomated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredWorkflowRule {
  id: string;
  ownerId: string;
  name: string;
  triggerType: string;
  actionType: string;
  enabled: boolean;
  executionCount: number;
  lastTriggeredAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredNotification {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  category: string;
  read: boolean;
  linkView: string;
  createdAt: string;
}

export interface StoredCommunicationDraft {
  id: string;
  ownerId: string;
  buyerId: string;
  companyName: string;
  recipientEmail: string;
  communicationType: string;
  subject: string;
  body: string;
  tone: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredResearchCollection {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredResearchNote {
  id: string;
  ownerId: string;
  collectionId: string;
  title: string;
  category: string;
  country: string;
  industry: string;
  content: string;
  tags: string[];
  attachmentName: string;
  attachmentSummary: string;
  opportunityScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCustomKpi {
  id: string;
  ownerId: string;
  name: string;
  metricType: string;
  filterRegion: string;
  filterSector: string;
  targetValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredExportHistory {
  id: string;
  ownerId: string;
  filename: string;
  format: 'xlsx' | 'csv' | 'json' | 'pdf';
  recordCount: number;
  columnCount: number;
  scopeLabel: string;
  exportedAt: string;
}

export interface StoredActivityLog {
  id: string;
  ownerId: string;
  actionType: string;
  module: string;
  summary: string;
  entityId: string;
  createdAt: string;
}

export interface WorkspaceBootstrapPayload {
  profile: SanitizedUser;
  buyers: StoredBuyer[];
  opportunities: StoredOpportunity[];
  relationships: StoredRelationship[];
  interactions: StoredRelationshipInteraction[];
  tasks: StoredTask[];
  workflowRules: StoredWorkflowRule[];
  notifications: StoredNotification[];
  communicationDrafts: StoredCommunicationDraft[];
  researchCollections: StoredResearchCollection[];
  researchNotes: StoredResearchNote[];
  customKpis: StoredCustomKpi[];
  exportHistory: StoredExportHistory[];
  activityLogs: StoredActivityLog[];
}
