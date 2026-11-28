export type ExportTechnique = 'API Export' | 'Manual Export';

export type PipelineStage =
  | 'New'
  | 'Researching'
  | 'Contacted'
  | 'Interested'
  | 'Negotiation'
  | 'Converted'
  | 'On Hold';

export type Region =
  | 'Middle East'
  | 'Europe'
  | 'Asia-Pacific'
  | 'North America';

export type IndustrySector =
  | 'Healthcare & Nursing'
  | 'Construction & MEP'
  | 'Hospitality & Tourism'
  | 'IT & Engineering'
  | 'Logistics & Supply Chain'
  | 'Manufacturing';

export interface BuyerRecord {
  id: string;
  ownerId?: string;
  companyName: string;
  country: string;
  city: string;
  region: Region;
  sector: IndustrySector;
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  website: string;
  licenseNumber: string;
  annualDemand: number;
  stage: PipelineStage;
  technique: ExportTechnique;
  followUpDate?: string;
  notes: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DashboardView =
  | 'overview'
  | 'discovery'
  | 'api-export'
  | 'manual-entry'
  | 'database'
  | 'market-intelligence'
  | 'ai-advisor'
  | 'opportunity-radar'
  | 'relationships'
  | 'communication-studio'
  | 'workflow-automation'
  | 'performance-intelligence'
  | 'knowledge-workspace'
  | 'export-history'
  | 'profile'
  | 'settings';

export type ExcelColumnKey =
  | 'companyName'
  | 'country'
  | 'city'
  | 'region'
  | 'sector'
  | 'contactName'
  | 'contactRole'
  | 'email'
  | 'phone'
  | 'website'
  | 'licenseNumber'
  | 'annualDemand'
  | 'stage'
  | 'technique'
  | 'followUpDate'
  | 'notes'
  | 'createdAt';

export interface ExportHistoryEntry {
  id: string;
  filename: string;
  format: 'xlsx' | 'csv' | 'json' | 'pdf';
  recordCount: number;
  columnCount: number;
  scopeLabel: string;
  exportedAt: string;
}
