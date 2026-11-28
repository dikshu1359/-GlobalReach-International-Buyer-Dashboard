import { IndustrySector, Region } from './buyer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  organization: string;
  roleTitle: string;
  defaultRegion: Region | 'All';
  defaultExportFormat: 'xlsx' | 'csv' | 'json';
  notificationsEnabled: boolean;
  autoRuleHighPriorityTask: boolean;
  autoRuleFollowUpReminder: boolean;
}

export type OpportunitySource =
  | 'Market Intelligence'
  | 'API Export'
  | 'Manual Research'
  | 'Partner Referral';

export type OpportunityPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type OpportunityStatus =
  | 'Open'
  | 'Evaluating'
  | 'Pursuing'
  | 'Won'
  | 'Archived';

export interface OpportunityRecord {
  id: string;
  ownerId: string;
  title: string;
  country: string;
  industry: IndustrySector | string;
  description: string;
  source: OpportunitySource;
  priority: OpportunityPriority;
  score: number;
  status: OpportunityStatus;
  dueDate: string;
  relatedBuyerId: string;
  relatedCompanyName: string;
  createdAt: string;
  updatedAt: string;
}

export type RelationshipType =
  | 'Partner'
  | 'Subsidiary'
  | 'Supplier'
  | 'Joint Venture'
  | 'Client Group'
  | 'Referral Network';

export type RelationshipStatus = 'Active' | 'Developing' | 'Dormant';

export interface RelationshipRecord {
  id: string;
  ownerId: string;
  sourceBuyerId: string;
  sourceCompanyName: string;
  targetBuyerId: string;
  targetCompanyName: string;
  relationshipType: RelationshipType;
  strength: number;
  status: RelationshipStatus;
  notes: string;
  lastInteractionDate: string;
  interactionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RelationshipInteractionRecord {
  id: string;
  ownerId: string;
  relationshipId: string;
  channel: 'Call' | 'Meeting' | 'Email Note' | 'Briefing';
  summary: string;
  interactionDate: string;
  createdAt: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface FollowUpTaskRecord {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  relatedBuyerId: string;
  relatedOpportunityId: string;
  dependsOnTaskId: string;
  triggeredByRuleId: string;
  isAutomated: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WorkflowTriggerType =
  | 'HIGH_PRIORITY_OPPORTUNITY'
  | 'BUYER_FOLLOWUP_DUE'
  | 'LEAD_STAGE_INTERESTED'
  | 'LEAD_STAGE_CONVERTED';

export type WorkflowActionType =
  | 'CREATE_FOLLOWUP_TASK'
  | 'CREATE_NOTIFICATION'
  | 'GENERATE_DRAFT_REMINDER';

export interface WorkflowRuleRecord {
  id: string;
  ownerId: string;
  name: string;
  triggerType: WorkflowTriggerType;
  actionType: WorkflowActionType;
  enabled: boolean;
  executionCount: number;
  lastTriggeredAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceNotificationRecord {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  category: 'workflow' | 'opportunity' | 'buyer' | 'export' | 'system';
  read: boolean;
  linkView: string;
  createdAt: string;
}

export type CommunicationType =
  | 'Business Email'
  | 'Partnership Proposal'
  | 'Meeting Request'
  | 'Follow-up'
  | 'Business Introduction';

export type CommunicationTone = 'Executive' | 'Consultative' | 'Direct';

export interface CommunicationDraftRecord {
  id: string;
  ownerId: string;
  buyerId: string;
  companyName: string;
  recipientEmail: string;
  communicationType: CommunicationType;
  subject: string;
  body: string;
  tone: CommunicationTone;
  status: 'Draft' | 'Ready' | 'Archived';
  createdAt: string;
  updatedAt: string;
}

export interface ResearchCollectionRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export type ResearchCategory =
  | 'Market Research'
  | 'Country Comparison'
  | 'Strategy Note'
  | 'Company Dossier'
  | 'Saved Report';

export interface ResearchNoteRecord {
  id: string;
  ownerId: string;
  collectionId: string;
  title: string;
  category: ResearchCategory;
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

export type CustomKpiMetricType =
  | 'BUYER_COUNT'
  | 'ANNUAL_DEMAND'
  | 'OPPORTUNITY_COUNT'
  | 'CONVERSION_RATE'
  | 'TASK_COMPLETION';

export interface CustomKpiRecord {
  id: string;
  ownerId: string;
  name: string;
  metricType: CustomKpiMetricType;
  filterRegion: string;
  filterSector: string;
  targetValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogRecord {
  id: string;
  ownerId: string;
  actionType: string;
  module: string;
  summary: string;
  entityId: string;
  createdAt: string;
}

export interface WorkspaceMetrics {
  totalBuyers: number;
  totalCountries: number;
  totalIndustries: number;
  totalOpportunities: number;
  highPriorityOpportunities: number;
  activeLeads: number;
  convertedLeads: number;
  conversionRate: number;
  pendingFollowUps: number;
  completedTasks: number;
  researchCollectionsCount: number;
  researchNotesCount: number;
  recentExportsCount: number;
  totalAnnualDemand: number;
  apiCount: number;
  manualCount: number;
  relationshipCount: number;
  draftsCount: number;
  unreadNotificationsCount: number;
}
