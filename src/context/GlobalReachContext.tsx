import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BuyerRecord,
  DashboardView,
  ExcelColumnKey,
  ExportHistoryEntry,
  PipelineStage,
} from '../types/buyer';
import {
  ActivityLogRecord,
  CommunicationDraftRecord,
  CustomKpiMetricType,
  CustomKpiRecord,
  FollowUpTaskRecord,
  OpportunityRecord,
  RelationshipInteractionRecord,
  RelationshipRecord,
  ResearchCollectionRecord,
  ResearchNoteRecord,
  TaskPriority,
  TaskStatus,
  UserProfile,
  WorkflowActionType,
  WorkflowRuleRecord,
  WorkflowTriggerType,
  WorkspaceMetrics,
  WorkspaceNotificationRecord,
} from '../types/platform';
import { SEED_BUYERS } from '../data/seedBuyers';
import {
  ALL_EXCEL_COLUMNS,
  exportBuyersToWorkbook,
} from '../utils/excelExport';

function clipStr(val: unknown, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : String(val ?? '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function formatTs(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string' && ts) return ts.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function formatTsDateTime(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

interface GlobalReachContextValue {
  user: User | null;
  authReady: boolean;
  dataReady: boolean;
  profile: UserProfile | null;
  capabilities: {
    geminiConfigured: boolean;
    emailSendingConfigured: boolean;
  };
  buyers: BuyerRecord[];
  opportunities: OpportunityRecord[];
  relationships: RelationshipRecord[];
  interactions: RelationshipInteractionRecord[];
  tasks: FollowUpTaskRecord[];
  workflowRules: WorkflowRuleRecord[];
  notifications: WorkspaceNotificationRecord[];
  communicationDrafts: CommunicationDraftRecord[];
  researchCollections: ResearchCollectionRecord[];
  researchNotes: ResearchNoteRecord[];
  customKpis: CustomKpiRecord[];
  exportHistory: ExportHistoryEntry[];
  activityLogs: ActivityLogRecord[];
  metrics: WorkspaceMetrics;
  activeNotice: string;
  setActiveNotice: (msg: string) => void;
  activeView: DashboardView;
  setActiveView: (view: DashboardView) => void;
  preselectedBuyerId: string | null;
  setPreselectedBuyerId: (id: string | null) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getAuthToken: () => Promise<string | null>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
  loadSampleStarterPack: () => Promise<void>;
  clearSampleBuyers: () => Promise<void>;
  saveBuyer: (record: BuyerRecord, isNew: boolean) => Promise<void>;
  updateBuyerStage: (id: string, stage: PipelineStage) => Promise<void>;
  bulkUpdateBuyerStage: (ids: string[], stage: PipelineStage) => Promise<void>;
  deleteBuyer: (id: string) => Promise<void>;
  bulkDeleteBuyers: (ids: string[]) => Promise<void>;
  importBuyers: (incoming: BuyerRecord[]) => Promise<number>;
  runExport: (
    records: BuyerRecord[],
    columns: ExcelColumnKey[],
    format: 'xlsx' | 'csv' | 'json',
    includeSummarySheet: boolean,
    scopeLabel: string,
  ) => Promise<void>;
  recordExternalExport: (params: {
    filename: string;
    format: 'xlsx' | 'csv' | 'json' | 'pdf';
    recordCount: number;
    columnCount: number;
    scopeLabel: string;
  }) => Promise<void>;
  saveOpportunity: (
    opp: Omit<OpportunityRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ) => Promise<string>;
  updateOpportunityStatus: (
    id: string,
    status: OpportunityRecord['status'],
  ) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;
  createRelationship: (
    rel: Omit<
      RelationshipRecord,
      'id' | 'ownerId' | 'interactionCount' | 'lastInteractionDate' | 'createdAt' | 'updatedAt'
    >,
  ) => Promise<void>;
  updateRelationship: (
    id: string,
    patch: Partial<Pick<RelationshipRecord, 'relationshipType' | 'strength' | 'status' | 'notes'>>,
  ) => Promise<void>;
  deleteRelationship: (id: string) => Promise<void>;
  logRelationshipInteraction: (params: {
    relationshipId: string;
    channel: RelationshipInteractionRecord['channel'];
    summary: string;
    interactionDate: string;
  }) => Promise<void>;
  createTask: (
    task: {
      title: string;
      description?: string;
      priority: TaskPriority;
      dueDate?: string;
      relatedBuyerId?: string;
      relatedOpportunityId?: string;
      dependsOnTaskId?: string;
      isAutomated?: boolean;
      triggeredByRuleId?: string;
    },
  ) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<{ ok: boolean; error?: string }>;
  deleteTask: (id: string) => Promise<void>;
  createWorkflowRule: (rule: {
    name: string;
    triggerType: WorkflowTriggerType;
    actionType: WorkflowActionType;
    enabled: boolean;
  }) => Promise<void>;
  toggleWorkflowRule: (id: string, enabled: boolean) => Promise<void>;
  deleteWorkflowRule: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  saveCommunicationDraft: (
    draft: Omit<CommunicationDraftRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ) => Promise<void>;
  deleteCommunicationDraft: (id: string) => Promise<void>;
  createResearchCollection: (params: {
    name: string;
    description: string;
    color: string;
  }) => Promise<string>;
  deleteResearchCollection: (id: string) => Promise<void>;
  saveResearchNote: (
    note: Omit<ResearchNoteRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    },
  ) => Promise<string>;
  deleteResearchNote: (id: string) => Promise<void>;
  createCustomKpi: (kpi: {
    name: string;
    metricType: CustomKpiMetricType;
    filterRegion: string;
    filterSector: string;
    targetValue: number;
  }) => Promise<void>;
  deleteCustomKpi: (id: string) => Promise<void>;
  logActivity: (
    actionType: string,
    module: string,
    summary: string,
    entityId?: string,
  ) => Promise<void>;
}

const GlobalReachContext = createContext<GlobalReachContextValue | null>(null);

export const GlobalReachProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [capabilities, setCapabilities] = useState({
    geminiConfigured: false,
    emailSendingConfigured: false,
  });

  const [buyers, setBuyers] = useState<BuyerRecord[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [relationships, setRelationships] = useState<RelationshipRecord[]>([]);
  const [interactions, setInteractions] = useState<RelationshipInteractionRecord[]>([]);
  const [tasks, setTasks] = useState<FollowUpTaskRecord[]>([]);
  const [workflowRules, setWorkflowRules] = useState<WorkflowRuleRecord[]>([]);
  const [notifications, setNotifications] = useState<WorkspaceNotificationRecord[]>([]);
  const [communicationDrafts, setCommunicationDrafts] = useState<
    CommunicationDraftRecord[]
  >([]);
  const [researchCollections, setResearchCollections] = useState<
    ResearchCollectionRecord[]
  >([]);
  const [researchNotes, setResearchNotes] = useState<ResearchNoteRecord[]>([]);
  const [customKpis, setCustomKpis] = useState<CustomKpiRecord[]>([]);
  const [exportHistory, setExportHistory] = useState<ExportHistoryEntry[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);

  const [activeNotice, setActiveNotice] = useState('');
  const [activeView, setActiveView] = useState<DashboardView>('overview');
  const [preselectedBuyerId, setPreselectedBuyerId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeNotice) return;
    const t = setTimeout(() => setActiveNotice(''), 4500);
    return () => clearTimeout(t);
  }, [activeNotice]);

  useEffect(() => {
    fetch('/api/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.geminiConfigured === 'boolean') {
          setCapabilities({
            geminiConfigured: Boolean(data.geminiConfigured),
            emailSendingConfigured: Boolean(data.emailSendingConfigured),
          });
        }
      })
      .catch(() => {
        // non-blocking
      });
  }, []);

  const bootstrapUserWorkspace = useCallback(async (u: User) => {
    const userRef = doc(db, 'users', u.uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const displayName = clipStr(
          u.displayName || u.email?.split('@')[0] || 'GlobalReach User',
          120,
        );
        const batch = writeBatch(db);
        batch.set(userRef, {
          uid: u.uid,
          email: clipStr(u.email || 'user@globalreach.app', 200),
          displayName,
          organization: 'International Talent Desk',
          roleTitle: 'Business Development Lead',
          defaultRegion: 'All',
          defaultExportFormat: 'xlsx',
          notificationsEnabled: true,
          autoRuleHighPriorityTask: true,
          autoRuleFollowUpReminder: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const defaultRules: {
          id: string;
          name: string;
          triggerType: WorkflowTriggerType;
          actionType: WorkflowActionType;
        }[] = [
          {
            id: makeId('rule'),
            name: 'High-Priority Opportunity → Auto Follow-Up Task',
            triggerType: 'HIGH_PRIORITY_OPPORTUNITY',
            actionType: 'CREATE_FOLLOWUP_TASK',
          },
          {
            id: makeId('rule'),
            name: 'Buyer Follow-Up Date → Scheduled Reminder Task',
            triggerType: 'BUYER_FOLLOWUP_DUE',
            actionType: 'CREATE_FOLLOWUP_TASK',
          },
          {
            id: makeId('rule'),
            name: 'Interested / Negotiation Stage → Lead Notification',
            triggerType: 'LEAD_STAGE_INTERESTED',
            actionType: 'CREATE_NOTIFICATION',
          },
          {
            id: makeId('rule'),
            name: 'Converted Lead → Milestone Notification',
            triggerType: 'LEAD_STAGE_CONVERTED',
            actionType: 'CREATE_NOTIFICATION',
          },
        ];

        for (const r of defaultRules) {
          batch.set(doc(db, 'workflowRules', r.id), {
            ownerId: u.uid,
            name: r.name,
            triggerType: r.triggerType,
            actionType: r.actionType,
            enabled: true,
            executionCount: 0,
            lastTriggeredAt: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const welcomeLogId = makeId('log');
        batch.set(doc(db, 'activityLogs', welcomeLogId), {
          ownerId: u.uid,
          actionType: 'WORKSPACE_INIT',
          module: 'Workspace',
          summary: 'Initialized authenticated GLOBALREACH workspace and default workflow rules.',
          entityId: u.uid,
          createdAt: serverTimestamp(),
        });

        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${u.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        await bootstrapUserWorkspace(nextUser);
      } else {
        setProfile(null);
        setBuyers([]);
        setOpportunities([]);
        setRelationships([]);
        setInteractions([]);
        setTasks([]);
        setWorkflowRules([]);
        setNotifications([]);
        setCommunicationDrafts([]);
        setResearchCollections([]);
        setResearchNotes([]);
        setCustomKpis([]);
        setExportHistory([]);
        setActivityLogs([]);
        setDataReady(false);
      }
    });
    return () => unsub();
  }, [bootstrapUserWorkspace]);

  // Real-time Firestore listeners scoped strictly to authenticated user
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setProfile({
              uid: String(d.uid || uid),
              email: String(d.email || user.email || ''),
              displayName: String(d.displayName || user.displayName || 'User'),
              organization: String(d.organization || ''),
              roleTitle: String(d.roleTitle || ''),
              defaultRegion: (d.defaultRegion as UserProfile['defaultRegion']) || 'All',
              defaultExportFormat:
                (d.defaultExportFormat as UserProfile['defaultExportFormat']) || 'xlsx',
              notificationsEnabled: Boolean(d.notificationsEnabled ?? true),
              autoRuleHighPriorityTask: Boolean(d.autoRuleHighPriorityTask ?? true),
              autoRuleFollowUpReminder: Boolean(d.autoRuleFollowUpReminder ?? true),
            });
          }
          setDataReady(true);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
      ),
    );

    const watchCollection = <T,>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      mapper: (id: string, d: Record<string, unknown>) => T,
    ) => {
      const q = query(collection(db, colName), where('ownerId', '==', uid));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const sortedDocs = [...snap.docs].sort((a, b) => {
              const ta = a.data().createdAt;
              const tb = b.data().createdAt;
              const msA = ta instanceof Timestamp ? ta.toMillis() : 0;
              const msB = tb instanceof Timestamp ? tb.toMillis() : 0;
              return msB - msA;
            });
            setter(
              sortedDocs.map((docSnap) =>
                mapper(docSnap.id, docSnap.data() as Record<string, unknown>),
              ),
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, colName),
        ),
      );
    };

    watchCollection<BuyerRecord>('buyers', setBuyers, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      companyName: String(d.companyName || ''),
      country: String(d.country || ''),
      city: String(d.city || ''),
      region: (d.region as BuyerRecord['region']) || 'Europe',
      sector: (d.sector as BuyerRecord['sector']) || 'Healthcare & Nursing',
      contactName: String(d.contactName || ''),
      contactRole: String(d.contactRole || ''),
      email: String(d.email || ''),
      phone: String(d.phone || ''),
      website: String(d.website || ''),
      licenseNumber: String(d.licenseNumber || ''),
      annualDemand: Number(d.annualDemand) || 0,
      stage: (d.stage as PipelineStage) || 'New',
      technique: (d.technique as BuyerRecord['technique']) || 'Manual Export',
      followUpDate: String(d.followUpDate || ''),
      notes: String(d.notes || ''),
      isSample: Boolean(d.isSample),
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<OpportunityRecord>('opportunities', setOpportunities, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      title: String(d.title || ''),
      country: String(d.country || ''),
      industry: String(d.industry || ''),
      description: String(d.description || ''),
      source: (d.source as OpportunityRecord['source']) || 'Manual Research',
      priority: (d.priority as OpportunityRecord['priority']) || 'Medium',
      score: Number(d.score) || 0,
      status: (d.status as OpportunityRecord['status']) || 'Open',
      dueDate: String(d.dueDate || ''),
      relatedBuyerId: String(d.relatedBuyerId || ''),
      relatedCompanyName: String(d.relatedCompanyName || ''),
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<RelationshipRecord>('relationships', setRelationships, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      sourceBuyerId: String(d.sourceBuyerId || ''),
      sourceCompanyName: String(d.sourceCompanyName || ''),
      targetBuyerId: String(d.targetBuyerId || ''),
      targetCompanyName: String(d.targetCompanyName || ''),
      relationshipType:
        (d.relationshipType as RelationshipRecord['relationshipType']) || 'Partner',
      strength: Number(d.strength) || 3,
      status: (d.status as RelationshipRecord['status']) || 'Active',
      notes: String(d.notes || ''),
      lastInteractionDate: String(d.lastInteractionDate || ''),
      interactionCount: Number(d.interactionCount) || 0,
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<RelationshipInteractionRecord>(
      'relationshipInteractions',
      setInteractions,
      (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        relationshipId: String(d.relationshipId || ''),
        channel: (d.channel as RelationshipInteractionRecord['channel']) || 'Call',
        summary: String(d.summary || ''),
        interactionDate: String(d.interactionDate || ''),
        createdAt: formatTsDateTime(d.createdAt),
      }),
    );

    watchCollection<FollowUpTaskRecord>('tasks', setTasks, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      title: String(d.title || ''),
      description: String(d.description || ''),
      priority: (d.priority as TaskPriority) || 'Medium',
      status: (d.status as TaskStatus) || 'Pending',
      dueDate: String(d.dueDate || ''),
      relatedBuyerId: String(d.relatedBuyerId || ''),
      relatedOpportunityId: String(d.relatedOpportunityId || ''),
      dependsOnTaskId: String(d.dependsOnTaskId || ''),
      triggeredByRuleId: String(d.triggeredByRuleId || ''),
      isAutomated: Boolean(d.isAutomated),
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<WorkflowRuleRecord>('workflowRules', setWorkflowRules, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      name: String(d.name || ''),
      triggerType: (d.triggerType as WorkflowTriggerType) || 'HIGH_PRIORITY_OPPORTUNITY',
      actionType: (d.actionType as WorkflowActionType) || 'CREATE_FOLLOWUP_TASK',
      enabled: Boolean(d.enabled),
      executionCount: Number(d.executionCount) || 0,
      lastTriggeredAt: String(d.lastTriggeredAt || ''),
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<WorkspaceNotificationRecord>(
      'notifications',
      setNotifications,
      (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        message: String(d.message || ''),
        category:
          (d.category as WorkspaceNotificationRecord['category']) || 'system',
        read: Boolean(d.read),
        linkView: String(d.linkView || ''),
        createdAt: formatTsDateTime(d.createdAt),
      }),
    );

    watchCollection<CommunicationDraftRecord>(
      'communicationDrafts',
      setCommunicationDrafts,
      (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        buyerId: String(d.buyerId || ''),
        companyName: String(d.companyName || ''),
        recipientEmail: String(d.recipientEmail || ''),
        communicationType:
          (d.communicationType as CommunicationDraftRecord['communicationType']) ||
          'Business Email',
        subject: String(d.subject || ''),
        body: String(d.body || ''),
        tone: (d.tone as CommunicationDraftRecord['tone']) || 'Consultative',
        status: (d.status as CommunicationDraftRecord['status']) || 'Draft',
        createdAt: formatTs(d.createdAt),
        updatedAt: formatTs(d.updatedAt),
      }),
    );

    watchCollection<ResearchCollectionRecord>(
      'researchCollections',
      setResearchCollections,
      (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        name: String(d.name || ''),
        description: String(d.description || ''),
        color: String(d.color || '#635BFF'),
        createdAt: formatTs(d.createdAt),
        updatedAt: formatTs(d.updatedAt),
      }),
    );

    watchCollection<ResearchNoteRecord>('researchNotes', setResearchNotes, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      collectionId: String(d.collectionId || ''),
      title: String(d.title || ''),
      category: (d.category as ResearchNoteRecord['category']) || 'Market Research',
      country: String(d.country || ''),
      industry: String(d.industry || ''),
      content: String(d.content || ''),
      tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
      attachmentName: String(d.attachmentName || ''),
      attachmentSummary: String(d.attachmentSummary || ''),
      opportunityScore:
        typeof d.opportunityScore === 'number' ? d.opportunityScore : undefined,
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<CustomKpiRecord>('customKpis', setCustomKpis, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      name: String(d.name || ''),
      metricType: (d.metricType as CustomKpiMetricType) || 'BUYER_COUNT',
      filterRegion: String(d.filterRegion || 'All'),
      filterSector: String(d.filterSector || 'All'),
      targetValue: Number(d.targetValue) || 0,
      createdAt: formatTs(d.createdAt),
      updatedAt: formatTs(d.updatedAt),
    }));

    watchCollection<ExportHistoryEntry>('exportHistory', setExportHistory, (id, d) => ({
      id,
      filename: String(d.filename || ''),
      format: (d.format as ExportHistoryEntry['format']) || 'xlsx',
      recordCount: Number(d.recordCount) || 0,
      columnCount: Number(d.columnCount) || 0,
      scopeLabel: String(d.scopeLabel || ''),
      exportedAt: String(d.exportedAtLabel || formatTs(d.createdAt)),
    }));

    watchCollection<ActivityLogRecord>('activityLogs', setActivityLogs, (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      actionType: String(d.actionType || ''),
      module: String(d.module || ''),
      summary: String(d.summary || ''),
      entityId: String(d.entityId || ''),
      createdAt: formatTsDateTime(d.createdAt),
    }));

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user]);

  const metrics: WorkspaceMetrics = useMemo(() => {
    const countries = new Set(
      buyers.map((b) => b.country.trim().toLowerCase()).filter(Boolean),
    );
    const industries = new Set(
      buyers.map((b) => b.sector.trim().toLowerCase()).filter(Boolean),
    );
    const totalBuyers = buyers.length;
    const convertedLeads = buyers.filter((b) => b.stage === 'Converted').length;
    const activeLeads = buyers.filter(
      (b) => b.stage !== 'Converted' && b.stage !== 'On Hold',
    ).length;
    const conversionRate =
      totalBuyers > 0 ? Math.round((convertedLeads / totalBuyers) * 100) : 0;

    const highPriorityOpportunities = opportunities.filter(
      (o) =>
        (o.priority === 'High' || o.priority === 'Critical') &&
        o.status !== 'Archived',
    ).length;

    const pendingFollowUps = tasks.filter((t) => t.status !== 'Completed').length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;

    return {
      totalBuyers,
      totalCountries: countries.size,
      totalIndustries: industries.size,
      totalOpportunities: opportunities.filter((o) => o.status !== 'Archived').length,
      highPriorityOpportunities,
      activeLeads,
      convertedLeads,
      conversionRate,
      pendingFollowUps,
      completedTasks,
      researchCollectionsCount: researchCollections.length,
      researchNotesCount: researchNotes.length,
      recentExportsCount: exportHistory.length,
      totalAnnualDemand: buyers.reduce((acc, b) => acc + (b.annualDemand || 0), 0),
      apiCount: buyers.filter((b) => b.technique === 'API Export').length,
      manualCount: buyers.filter((b) => b.technique === 'Manual Export').length,
      relationshipCount: relationships.length,
      draftsCount: communicationDrafts.length,
      unreadNotificationsCount: notifications.filter((n) => !n.read).length,
    };
  }, [
    buyers,
    opportunities,
    tasks,
    researchCollections,
    researchNotes,
    exportHistory,
    relationships,
    communicationDrafts,
    notifications,
  ]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const getAuthToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  const logActivity = useCallback(
    async (
      actionType: string,
      module: string,
      summary: string,
      entityId = '',
    ) => {
      if (!user) return;
      const id = makeId('log');
      try {
        await setDoc(doc(db, 'activityLogs', id), {
          ownerId: user.uid,
          actionType: clipStr(actionType, 80),
          module: clipStr(module, 80),
          summary: clipStr(summary, 400),
          entityId: clipStr(entityId, 128),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `activityLogs/${id}`);
      }
    },
    [user],
  );

  const pushNotification = useCallback(
    async (params: {
      title: string;
      message: string;
      category: WorkspaceNotificationRecord['category'];
      linkView?: string;
    }) => {
      if (!user || profile?.notificationsEnabled === false) return;
      const id = makeId('notif');
      try {
        await setDoc(doc(db, 'notifications', id), {
          ownerId: user.uid,
          title: clipStr(params.title, 180),
          message: clipStr(params.message, 600),
          category: params.category,
          read: false,
          linkView: clipStr(params.linkView || '', 64),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
      }
    },
    [user, profile?.notificationsEnabled],
  );

  const executeWorkflowTrigger = useCallback(
    async (
      triggerType: WorkflowTriggerType,
      context: {
        title: string;
        description: string;
        priority: TaskPriority;
        dueDate?: string;
        relatedBuyerId?: string;
        relatedOpportunityId?: string;
        linkView?: string;
      },
    ) => {
      if (!user) return;
      const matchingRules = workflowRules.filter(
        (r) => r.enabled && r.triggerType === triggerType,
      );
      if (matchingRules.length === 0) return;

      for (const rule of matchingRules) {
        if (rule.actionType === 'CREATE_FOLLOWUP_TASK') {
          const taskId = makeId('task');
          await setDoc(doc(db, 'tasks', taskId), {
            ownerId: user.uid,
            title: clipStr(context.title, 200),
            description: clipStr(context.description, 1000),
            priority: context.priority,
            status: 'Pending',
            dueDate: clipStr(
              context.dueDate ||
                new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
              32,
            ),
            relatedBuyerId: clipStr(context.relatedBuyerId || '', 128),
            relatedOpportunityId: clipStr(context.relatedOpportunityId || '', 128),
            dependsOnTaskId: '',
            triggeredByRuleId: rule.id,
            isAutomated: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await pushNotification({
          title: `Workflow: ${rule.name}`,
          message: context.title,
          category: 'workflow',
          linkView: context.linkView || 'workflow-automation',
        });

        await updateDoc(doc(db, 'workflowRules', rule.id), {
          executionCount: rule.executionCount + 1,
          lastTriggeredAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
          updatedAt: serverTimestamp(),
        });

        await logActivity(
          'WORKFLOW_TRIGGERED',
          'Workflow Automation',
          `Executed rule "${rule.name}": ${context.title}`,
          rule.id,
        );
      }
    },
    [user, workflowRules, pushNotification, logActivity],
  );

  const updateUserProfile = async (patch: Partial<UserProfile>) => {
    if (!user || !profile) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: clipStr(patch.displayName ?? profile.displayName, 120) || 'User',
        organization: clipStr(patch.organization ?? profile.organization, 160),
        roleTitle: clipStr(patch.roleTitle ?? profile.roleTitle, 120),
        defaultRegion: clipStr(patch.defaultRegion ?? profile.defaultRegion, 60),
        defaultExportFormat: patch.defaultExportFormat ?? profile.defaultExportFormat,
        notificationsEnabled:
          patch.notificationsEnabled ?? profile.notificationsEnabled,
        autoRuleHighPriorityTask:
          patch.autoRuleHighPriorityTask ?? profile.autoRuleHighPriorityTask,
        autoRuleFollowUpReminder:
          patch.autoRuleFollowUpReminder ?? profile.autoRuleFollowUpReminder,
        updatedAt: serverTimestamp(),
      });
      await logActivity('PROFILE_UPDATED', 'Settings', 'Updated profile & workspace preferences.', user.uid);
      setActiveNotice('Profile and preferences saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const loadSampleStarterPack = async () => {
    if (!user) return;
    const uid = user.uid;
    let errorPath = 'buyers';
    try {
      const existingByName = new Map(
        buyers.map((b) => [b.companyName.toLowerCase(), b.id]),
      );
      const parentBatch = writeBatch(db);
      let parentOps = 0;
      let addedCount = 0;
      const seededBuyerIds: Record<string, string> = {};

      for (const b of SEED_BUYERS) {
        const existingId = existingByName.get(b.companyName.toLowerCase());
        if (existingId) {
          seededBuyerIds[b.companyName] = existingId;
          continue;
        }
        const id = makeId('buy');
        seededBuyerIds[b.companyName] = id;
        parentBatch.set(doc(db, 'buyers', id), {
          ownerId: uid,
          companyName: clipStr(b.companyName, 180) || 'International Buyer',
          country: clipStr(b.country, 100) || 'International',
          city: clipStr(b.city, 100),
          region: clipStr(b.region, 60) || 'Europe',
          sector: clipStr(b.sector, 80) || 'Healthcare & Nursing',
          contactName: clipStr(b.contactName, 120),
          contactRole: clipStr(b.contactRole, 120),
          email: clipStr(b.email, 200) || 'desk@globalreach.app',
          phone: clipStr(b.phone, 60),
          website: clipStr(b.website, 300),
          licenseNumber: clipStr(b.licenseNumber, 80),
          annualDemand: clampNum(b.annualDemand, 0, 1000000, 10),
          stage: b.stage,
          technique: b.technique,
          followUpDate: clipStr(b.followUpDate || '', 32),
          notes: clipStr(b.notes, 2000),
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        addedCount += 1;
        parentOps += 1;
      }

      let createdColId = '';
      if (researchCollections.length === 0) {
        createdColId = makeId('col');
        errorPath = addedCount > 0 ? 'buyers' : `researchCollections/${createdColId}`;
        parentBatch.set(doc(db, 'researchCollections', createdColId), {
          ownerId: uid,
          name: 'Priority Expansion Corridors',
          description: 'Starter market research notes for GCC, EU Blue Card, and APAC hiring hubs.',
          color: '#635BFF',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        parentOps += 1;
      }

      if (parentOps > 0) {
        await parentBatch.commit();
      }

      const childBatch = writeBatch(db);
      let childOps = 0;

      if (opportunities.length === 0) {
        errorPath = 'opportunities';
        const opp1 = makeId('opp');
        childBatch.set(doc(db, 'opportunities', opp1), {
          ownerId: uid,
          title: 'GCC Healthcare ICU Nurse Expansion Cohort',
          country: 'United Arab Emirates',
          industry: 'Healthcare & Nursing',
          description: 'Sample starter opportunity: quarterly nursing demand across Dubai hospital groups.',
          source: 'Market Intelligence',
          priority: 'High',
          score: 88,
          status: 'Pursuing',
          dueDate: '2026-12-12',
          relatedBuyerId: seededBuyerIds['Al Noor Medical Staffing LLC'] || '',
          relatedCompanyName: 'Al Noor Medical Staffing LLC',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const opp2 = makeId('opp');
        childBatch.set(doc(db, 'opportunities', opp2), {
          ownerId: uid,
          title: 'Vision 2030 MEP Technicians Block Mobilization',
          country: 'Saudi Arabia',
          industry: 'Construction & MEP',
          description: 'Sample starter opportunity: HVAC and electrical MEP workforce surge.',
          source: 'API Export',
          priority: 'Critical',
          score: 92,
          status: 'Open',
          dueDate: '2026-12-18',
          relatedBuyerId: seededBuyerIds['Gulf Horizon MEP Contracting'] || '',
          relatedCompanyName: 'Gulf Horizon MEP Contracting',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        childOps += 2;
      }

      if (createdColId) {
        errorPath = childOps > 0 ? 'opportunities' : 'researchNotes';
        const noteId = makeId('note');
        childBatch.set(doc(db, 'researchNotes', noteId), {
          ownerId: uid,
          collectionId: createdColId,
          title: 'UAE & Germany Healthcare Licensing Readiness Brief',
          category: 'Market Research',
          country: 'Germany',
          industry: 'Healthcare & Nursing',
          content: 'Sample research brief comparing MOHRE fast-track licensing against German B2 recognition timelines.',
          tags: ['healthcare', 'licensing', 'sample'],
          attachmentName: '',
          attachmentSummary: '',
          opportunityScore: 84,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        childOps += 1;
      }

      const logId = makeId('log');
      if (childOps === 0) errorPath = `activityLogs/${logId}`;
      childBatch.set(doc(db, 'activityLogs', logId), {
        ownerId: uid,
        actionType: 'SAMPLE_DATA_LOADED',
        module: 'Workspace',
        summary: `Loaded ${addedCount} sample international buyers and starter workspace records.`,
        entityId: '',
        createdAt: serverTimestamp(),
      });

      await childBatch.commit();
      setActiveNotice(`Loaded ${addedCount} sample buyer records into your workspace.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, errorPath);
    }
  };

  const clearSampleBuyers = async () => {
    if (!user) return;
    const sampleItems = buyers.filter((b) => b.isSample);
    if (sampleItems.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const b of sampleItems) {
        batch.delete(doc(db, 'buyers', b.id));
      }
      await batch.commit();
      await logActivity(
        'SAMPLE_BUYERS_CLEARED',
        'Buyer Database',
        `Removed ${sampleItems.length} sample buyer records.`,
      );
      setActiveNotice(`Removed ${sampleItems.length} sample buyer records.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'buyers');
    }
  };

  const saveBuyer = async (record: BuyerRecord, isNew: boolean) => {
    if (!user) return;
    const id = isNew ? makeId('buy') : record.id;
    const rawEmail = clipStr(record.email, 200);
    const payloadBase = {
      companyName: clipStr(record.companyName, 180) || 'International Buyer',
      country: clipStr(record.country, 100) || 'International',
      city: clipStr(record.city || '—', 100),
      region: clipStr(record.region, 60) || 'Europe',
      sector: clipStr(record.sector, 80) || 'Healthcare & Nursing',
      contactName: clipStr(record.contactName || 'Recruitment Desk', 120),
      contactRole: clipStr(record.contactRole || 'Talent Acquisition', 120),
      email: rawEmail.length >= 3 ? rawEmail : 'desk@globalreach.app',
      phone: clipStr(record.phone || '—', 60),
      website: clipStr(record.website || '', 300),
      licenseNumber: clipStr(record.licenseNumber || 'PENDING', 80),
      annualDemand: clampNum(record.annualDemand, 0, 1000000, 1),
      stage: record.stage,
      technique: record.technique,
      followUpDate: clipStr(record.followUpDate || '', 32),
      notes: clipStr(record.notes || '', 2000),
    };

    try {
      if (isNew) {
        await setDoc(doc(db, 'buyers', id), {
          ownerId: user.uid,
          ...payloadBase,
          isSample: Boolean(record.isSample),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logActivity(
          'BUYER_CREATED',
          'Buyer Database',
          `Added buyer "${payloadBase.companyName}" (${payloadBase.country}, ${payloadBase.annualDemand} roles).`,
          id,
        );
        if (payloadBase.followUpDate) {
          await executeWorkflowTrigger('BUYER_FOLLOWUP_DUE', {
            title: `Follow up with ${payloadBase.companyName}`,
            description: `Scheduled follow-up for ${payloadBase.contactName} (${payloadBase.email}).`,
            priority: 'Medium',
            dueDate: payloadBase.followUpDate,
            relatedBuyerId: id,
            linkView: 'database',
          });
        }
        setActiveNotice(`Added ${payloadBase.companyName} to the buyer database.`);
      } else {
        await updateDoc(doc(db, 'buyers', id), {
          ...payloadBase,
          updatedAt: serverTimestamp(),
        });
        await logActivity(
          'BUYER_UPDATED',
          'Buyer Database',
          `Updated buyer record "${payloadBase.companyName}".`,
          id,
        );
        setActiveNotice(`Saved changes to ${payloadBase.companyName}.`);
      }
    } catch (err) {
      handleFirestoreError(
        err,
        isNew ? OperationType.CREATE : OperationType.UPDATE,
        `buyers/${id}`,
      );
    }
  };

  const updateBuyerStage = async (id: string, stage: PipelineStage) => {
    if (!user) return;
    const existing = buyers.find((b) => b.id === id);
    if (!existing || existing.stage === stage) return;
    try {
      await updateDoc(doc(db, 'buyers', id), {
        stage,
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'BUYER_STAGE_UPDATED',
        'CRM Pipeline',
        `Moved "${existing.companyName}" from ${existing.stage} → ${stage}.`,
        id,
      );
      if (stage === 'Interested' || stage === 'Negotiation') {
        await executeWorkflowTrigger('LEAD_STAGE_INTERESTED', {
          title: `Prepare proposal for ${existing.companyName}`,
          description: `Buyer moved to ${stage} stage (${existing.annualDemand} positions).`,
          priority: 'High',
          relatedBuyerId: id,
          linkView: 'communication-studio',
        });
      } else if (stage === 'Converted') {
        await executeWorkflowTrigger('LEAD_STAGE_CONVERTED', {
          title: `Lead converted: ${existing.companyName}`,
          description: `${existing.companyName} (${existing.country}) converted with ${existing.annualDemand} annual positions.`,
          priority: 'Medium',
          relatedBuyerId: id,
          linkView: 'performance-intelligence',
        });
      }
      setActiveNotice(`Updated ${existing.companyName} to ${stage}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `buyers/${id}`);
    }
  };

  const bulkUpdateBuyerStage = async (ids: string[], stage: PipelineStage) => {
    if (!user || ids.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const id of ids) {
        batch.update(doc(db, 'buyers', id), {
          stage,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await logActivity(
        'BULK_STAGE_UPDATE',
        'CRM Pipeline',
        `Updated ${ids.length} buyers to stage ${stage}.`,
      );
      setActiveNotice(`Updated ${ids.length} buyer records to ${stage}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'buyers');
    }
  };

  const deleteBuyer = async (id: string) => {
    if (!user) return;
    const target = buyers.find((b) => b.id === id);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'buyers', id));

      // Clean up relationships referencing this buyer
      const linkedRels = relationships.filter(
        (r) => r.sourceBuyerId === id || r.targetBuyerId === id,
      );
      const linkedRelIds = new Set(linkedRels.map((r) => r.id));
      for (const rel of linkedRels) {
        batch.delete(doc(db, 'relationships', rel.id));
      }
      for (const inter of interactions) {
        if (linkedRelIds.has(inter.relationshipId)) {
          batch.delete(doc(db, 'relationshipInteractions', inter.id));
        }
      }
      // Unlink related opportunities safely
      for (const opp of opportunities) {
        if (opp.relatedBuyerId === id) {
          batch.update(doc(db, 'opportunities', opp.id), {
            relatedBuyerId: '',
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      await logActivity(
        'BUYER_DELETED',
        'Buyer Database',
        `Deleted buyer "${target?.companyName || id}" and cleaned up ${linkedRels.length} linked relationships.`,
        id,
      );
      setActiveNotice(`Deleted ${target?.companyName || 'buyer record'}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `buyers/${id}`);
    }
  };

  const bulkDeleteBuyers = async (ids: string[]) => {
    if (!user || ids.length === 0) return;
    const idSet = new Set(ids);
    try {
      const batch = writeBatch(db);
      for (const id of ids) {
        batch.delete(doc(db, 'buyers', id));
      }
      const linkedRels = relationships.filter(
        (r) => idSet.has(r.sourceBuyerId) || idSet.has(r.targetBuyerId),
      );
      const relIdSet = new Set(linkedRels.map((r) => r.id));
      for (const rel of linkedRels) {
        batch.delete(doc(db, 'relationships', rel.id));
      }
      for (const inter of interactions) {
        if (relIdSet.has(inter.relationshipId)) {
          batch.delete(doc(db, 'relationshipInteractions', inter.id));
        }
      }
      await batch.commit();
      await logActivity(
        'BULK_BUYER_DELETE',
        'Buyer Database',
        `Deleted ${ids.length} buyer records.`,
      );
      setActiveNotice(`Removed ${ids.length} buyer record${ids.length === 1 ? '' : 's'}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'buyers');
    }
  };

  const importBuyers = async (incoming: BuyerRecord[]): Promise<number> => {
    if (!user) return 0;
    const existingKeys = new Set(
      buyers.map((b) => `${b.companyName.toLowerCase()}::${b.email.toLowerCase()}`),
    );
    const uniqueNew = incoming.filter((item) => {
      const key = `${item.companyName.toLowerCase()}::${item.email.toLowerCase()}`;
      if (existingKeys.has(key)) return false;
      existingKeys.add(key);
      return true;
    });

    if (uniqueNew.length === 0) return 0;

    try {
      const batch = writeBatch(db);
      for (const b of uniqueNew) {
        const id = makeId('imp');
        const rawEmail = clipStr(b.email, 200);
        batch.set(doc(db, 'buyers', id), {
          ownerId: user.uid,
          companyName: clipStr(b.companyName, 180) || 'International Buyer',
          country: clipStr(b.country, 100) || 'International',
          city: clipStr(b.city || '—', 100),
          region: clipStr(b.region, 60) || 'Europe',
          sector: clipStr(b.sector, 80) || 'Healthcare & Nursing',
          contactName: clipStr(b.contactName || 'Recruitment Desk', 120),
          contactRole: clipStr(b.contactRole || 'Talent Acquisition', 120),
          email: rawEmail.length >= 3 ? rawEmail : 'desk@globalreach.app',
          phone: clipStr(b.phone || '—', 60),
          website: clipStr(b.website || '', 300),
          licenseNumber: clipStr(b.licenseNumber || 'PENDING', 80),
          annualDemand: clampNum(b.annualDemand, 0, 1000000, 25),
          stage: b.stage,
          technique: b.technique,
          followUpDate: clipStr(b.followUpDate || '', 32),
          notes: clipStr(b.notes || '', 2000),
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await logActivity(
        'BUYERS_IMPORTED',
        uniqueNew[0].technique,
        `Synced ${uniqueNew.length} buyers via ${uniqueNew[0].technique}.`,
      );
      setActiveNotice(
        `Synced ${uniqueNew.length} new buyer${uniqueNew.length === 1 ? '' : 's'} into the database.`,
      );
      return uniqueNew.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'buyers');
    }
  };

  const recordExternalExport = async (params: {
    filename: string;
    format: 'xlsx' | 'csv' | 'json' | 'pdf';
    recordCount: number;
    columnCount: number;
    scopeLabel: string;
  }) => {
    if (!user) return;
    const id = makeId('exp');
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    try {
      await setDoc(doc(db, 'exportHistory', id), {
        ownerId: user.uid,
        filename: clipStr(params.filename, 240),
        format: params.format,
        recordCount: clampNum(params.recordCount, 0, 100000, 0),
        columnCount: clampNum(params.columnCount, 0, 100, 0),
        scopeLabel: clipStr(params.scopeLabel, 160),
        exportedAtLabel: timeLabel,
        createdAt: serverTimestamp(),
      });
      await logActivity(
        'EXPORT_GENERATED',
        'Export History',
        `Exported ${params.recordCount} records to ${params.filename} (${params.format.toUpperCase()}).`,
        id,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `exportHistory/${id}`);
    }
  };

  const runExport = async (
    records: BuyerRecord[],
    columns: ExcelColumnKey[],
    format: 'xlsx' | 'csv' | 'json',
    includeSummarySheet: boolean,
    scopeLabel: string,
  ) => {
    if (records.length === 0) return;
    const safeCols = columns.length > 0 ? columns : ALL_EXCEL_COLUMNS;
    const filename = exportBuyersToWorkbook(
      records,
      safeCols,
      format,
      includeSummarySheet,
    );
    await recordExternalExport({
      filename,
      format,
      recordCount: records.length,
      columnCount: safeCols.length,
      scopeLabel,
    });
    setActiveNotice(`Exported ${records.length} buyers to ${filename}.`);
  };

  const saveOpportunity: GlobalReachContextValue['saveOpportunity'] = async (opp) => {
    if (!user) return '';
    const isNew = !opp.id;
    const id = opp.id || makeId('opp');
    const payload = {
      title: clipStr(opp.title, 200),
      country: clipStr(opp.country, 100),
      industry: clipStr(opp.industry, 80),
      description: clipStr(opp.description, 2000),
      source: opp.source,
      priority: opp.priority,
      score: clampNum(opp.score, 0, 100, 50),
      status: opp.status,
      dueDate: clipStr(opp.dueDate, 32),
      relatedBuyerId: clipStr(opp.relatedBuyerId, 128),
      relatedCompanyName: clipStr(opp.relatedCompanyName, 180),
    };
    try {
      if (isNew) {
        await setDoc(doc(db, 'opportunities', id), {
          ownerId: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logActivity(
          'OPPORTUNITY_CREATED',
          'Opportunity Radar',
          `Created ${payload.priority}-priority opportunity "${payload.title}" (${payload.country}).`,
          id,
        );
        if (payload.priority === 'High' || payload.priority === 'Critical') {
          await executeWorkflowTrigger('HIGH_PRIORITY_OPPORTUNITY', {
            title: `Follow-up: ${payload.title}`,
            description: `Automated follow-up created for ${payload.priority}-priority opportunity in ${payload.country} (${payload.industry}).`,
            priority: 'High',
            dueDate: payload.dueDate || undefined,
            relatedBuyerId: payload.relatedBuyerId,
            relatedOpportunityId: id,
            linkView: 'opportunity-radar',
          });
        }
        setActiveNotice(`Saved opportunity "${payload.title}".`);
      } else {
        await updateDoc(doc(db, 'opportunities', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        await logActivity(
          'OPPORTUNITY_UPDATED',
          'Opportunity Radar',
          `Updated opportunity "${payload.title}".`,
          id,
        );
        setActiveNotice(`Updated opportunity "${payload.title}".`);
      }
      return id;
    } catch (err) {
      handleFirestoreError(
        err,
        isNew ? OperationType.CREATE : OperationType.UPDATE,
        `opportunities/${id}`,
      );
    }
  };

  const updateOpportunityStatus = async (
    id: string,
    status: OpportunityRecord['status'],
  ) => {
    if (!user) return;
    const opp = opportunities.find((o) => o.id === id);
    try {
      await updateDoc(doc(db, 'opportunities', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'OPPORTUNITY_STATUS',
        'Opportunity Radar',
        `Changed "${opp?.title || id}" status to ${status}.`,
        id,
      );
      setActiveNotice(`Opportunity marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `opportunities/${id}`);
    }
  };

  const deleteOpportunity = async (id: string) => {
    if (!user) return;
    const opp = opportunities.find((o) => o.id === id);
    try {
      await deleteDoc(doc(db, 'opportunities', id));
      await logActivity(
        'OPPORTUNITY_DELETED',
        'Opportunity Radar',
        `Deleted opportunity "${opp?.title || id}".`,
        id,
      );
      setActiveNotice('Opportunity deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `opportunities/${id}`);
    }
  };

  const createRelationship: GlobalReachContextValue['createRelationship'] = async (
    rel,
  ) => {
    if (!user) return;
    if (rel.sourceBuyerId === rel.targetBuyerId) {
      throw new Error('Select two distinct companies to create a relationship.');
    }
    const id = makeId('rel');
    try {
      await setDoc(doc(db, 'relationships', id), {
        ownerId: user.uid,
        sourceBuyerId: clipStr(rel.sourceBuyerId, 128),
        sourceCompanyName: clipStr(rel.sourceCompanyName, 180),
        targetBuyerId: clipStr(rel.targetBuyerId, 128),
        targetCompanyName: clipStr(rel.targetCompanyName, 180),
        relationshipType: rel.relationshipType,
        strength: clampNum(rel.strength, 1, 5, 3),
        status: rel.status,
        notes: clipStr(rel.notes, 1000),
        lastInteractionDate: '',
        interactionCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'RELATIONSHIP_CREATED',
        'Relationship Intelligence',
        `Connected ${rel.sourceCompanyName} ↔ ${rel.targetCompanyName} (${rel.relationshipType}).`,
        id,
      );
      setActiveNotice(`Connected ${rel.sourceCompanyName} & ${rel.targetCompanyName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `relationships/${id}`);
    }
  };

  const updateRelationship: GlobalReachContextValue['updateRelationship'] = async (
    id,
    patch,
  ) => {
    if (!user) return;
    const current = relationships.find((r) => r.id === id);
    if (!current) return;
    try {
      await updateDoc(doc(db, 'relationships', id), {
        relationshipType: patch.relationshipType ?? current.relationshipType,
        strength: clampNum(patch.strength ?? current.strength, 1, 5, 3),
        status: patch.status ?? current.status,
        notes: clipStr(patch.notes ?? current.notes, 1000),
        lastInteractionDate: current.lastInteractionDate,
        interactionCount: current.interactionCount,
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'RELATIONSHIP_UPDATED',
        'Relationship Intelligence',
        `Updated relationship ${current.sourceCompanyName} ↔ ${current.targetCompanyName}.`,
        id,
      );
      setActiveNotice('Relationship updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `relationships/${id}`);
    }
  };

  const deleteRelationship = async (id: string) => {
    if (!user) return;
    const current = relationships.find((r) => r.id === id);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'relationships', id));
      for (const inter of interactions) {
        if (inter.relationshipId === id) {
          batch.delete(doc(db, 'relationshipInteractions', inter.id));
        }
      }
      await batch.commit();
      await logActivity(
        'RELATIONSHIP_DELETED',
        'Relationship Intelligence',
        `Removed connection ${current?.sourceCompanyName || ''} ↔ ${current?.targetCompanyName || ''}.`,
        id,
      );
      setActiveNotice('Relationship removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `relationships/${id}`);
    }
  };

  const logRelationshipInteraction: GlobalReachContextValue['logRelationshipInteraction'] =
    async (params) => {
      if (!user) return;
      const rel = relationships.find((r) => r.id === params.relationshipId);
      if (!rel) return;
      const id = makeId('inter');
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'relationshipInteractions', id), {
          ownerId: user.uid,
          relationshipId: params.relationshipId,
          channel: params.channel,
          summary: clipStr(params.summary, 600),
          interactionDate: clipStr(params.interactionDate, 32),
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'relationships', rel.id), {
          lastInteractionDate: clipStr(params.interactionDate, 32),
          interactionCount: rel.interactionCount + 1,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await logActivity(
          'INTERACTION_LOGGED',
          'Relationship Intelligence',
          `Logged ${params.channel} interaction for ${rel.sourceCompanyName} ↔ ${rel.targetCompanyName}.`,
          id,
        );
        setActiveNotice('Interaction recorded.');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `relationshipInteractions/${id}`,
        );
      }
    };

  const createTask: GlobalReachContextValue['createTask'] = async (task) => {
    if (!user) return;
    const id = makeId('task');
    try {
      await setDoc(doc(db, 'tasks', id), {
        ownerId: user.uid,
        title: clipStr(task.title, 200),
        description: clipStr(task.description || '', 1000),
        priority: task.priority,
        status: 'Pending',
        dueDate: clipStr(task.dueDate || '', 32),
        relatedBuyerId: clipStr(task.relatedBuyerId || '', 128),
        relatedOpportunityId: clipStr(task.relatedOpportunityId || '', 128),
        dependsOnTaskId: clipStr(task.dependsOnTaskId || '', 128),
        triggeredByRuleId: clipStr(task.triggeredByRuleId || '', 128),
        isAutomated: Boolean(task.isAutomated),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'TASK_CREATED',
        'Workflow Automation',
        `Created task "${task.title}".`,
        id,
      );
      setActiveNotice(`Created task "${task.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tasks/${id}`);
    }
  };

  const updateTaskStatus = async (
    id: string,
    status: TaskStatus,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!user) return { ok: false, error: 'Sign in required.' };
    const task = tasks.find((t) => t.id === id);
    if (!task) return { ok: false, error: 'Task not found.' };

    if (status === 'Completed' && task.dependsOnTaskId) {
      const dep = tasks.find((t) => t.id === task.dependsOnTaskId);
      if (dep && dep.status !== 'Completed') {
        return {
          ok: false,
          error: `Complete prerequisite task "${dep.title}" before completing this task.`,
        };
      }
    }

    try {
      await updateDoc(doc(db, 'tasks', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'TASK_STATUS_UPDATED',
        'Workflow Automation',
        `Marked task "${task.title}" as ${status}.`,
        id,
      );
      setActiveNotice(`Task "${task.title}" marked ${status}.`);
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${id}`);
    }
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    const task = tasks.find((t) => t.id === id);
    try {
      await deleteDoc(doc(db, 'tasks', id));
      await logActivity(
        'TASK_DELETED',
        'Workflow Automation',
        `Deleted task "${task?.title || id}".`,
        id,
      );
      setActiveNotice('Task deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const createWorkflowRule: GlobalReachContextValue['createWorkflowRule'] = async (
    rule,
  ) => {
    if (!user) return;
    const id = makeId('rule');
    try {
      await setDoc(doc(db, 'workflowRules', id), {
        ownerId: user.uid,
        name: clipStr(rule.name, 160),
        triggerType: rule.triggerType,
        actionType: rule.actionType,
        enabled: rule.enabled,
        executionCount: 0,
        lastTriggeredAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'WORKFLOW_RULE_CREATED',
        'Workflow Automation',
        `Created automation rule "${rule.name}".`,
        id,
      );
      setActiveNotice(`Created workflow rule "${rule.name}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workflowRules/${id}`);
    }
  };

  const toggleWorkflowRule = async (id: string, enabled: boolean) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'workflowRules', id), {
        enabled,
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'WORKFLOW_RULE_TOGGLED',
        'Workflow Automation',
        `${enabled ? 'Enabled' : 'Paused'} workflow rule.`,
        id,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workflowRules/${id}`);
    }
  };

  const deleteWorkflowRule = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'workflowRules', id));
      setActiveNotice('Workflow rule removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workflowRules/${id}`);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'notifications', id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const saveCommunicationDraft: GlobalReachContextValue['saveCommunicationDraft'] =
    async (draft) => {
      if (!user) return;
      const isNew = !draft.id;
      const id = draft.id || makeId('draft');
      const payload = {
        buyerId: clipStr(draft.buyerId, 128),
        companyName: clipStr(draft.companyName, 180),
        recipientEmail: clipStr(draft.recipientEmail, 200),
        communicationType: draft.communicationType,
        subject: clipStr(draft.subject, 240),
        body: clipStr(draft.body, 6000),
        tone: draft.tone,
        status: draft.status,
      };
      try {
        if (isNew) {
          await setDoc(doc(db, 'communicationDrafts', id), {
            ownerId: user.uid,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await logActivity(
            'DRAFT_SAVED',
            'Communication Studio',
            `Saved ${payload.communicationType} draft "${payload.subject}".`,
            id,
          );
          setActiveNotice('Communication draft saved.');
        } else {
          await updateDoc(doc(db, 'communicationDrafts', id), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
          setActiveNotice('Communication draft updated.');
        }
      } catch (err) {
        handleFirestoreError(
          err,
          isNew ? OperationType.CREATE : OperationType.UPDATE,
          `communicationDrafts/${id}`,
        );
      }
    };

  const deleteCommunicationDraft = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'communicationDrafts', id));
      setActiveNotice('Draft deleted.');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `communicationDrafts/${id}`,
      );
    }
  };

  const createResearchCollection = async (params: {
    name: string;
    description: string;
    color: string;
  }): Promise<string> => {
    if (!user) return '';
    const id = makeId('col');
    try {
      await setDoc(doc(db, 'researchCollections', id), {
        ownerId: user.uid,
        name: clipStr(params.name, 160),
        description: clipStr(params.description, 800),
        color: clipStr(params.color || '#635BFF', 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'COLLECTION_CREATED',
        'Knowledge Workspace',
        `Created research collection "${params.name}".`,
        id,
      );
      setActiveNotice(`Created collection "${params.name}".`);
      return id;
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `researchCollections/${id}`,
      );
    }
  };

  const deleteResearchCollection = async (id: string) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'researchCollections', id));
      for (const note of researchNotes) {
        if (note.collectionId === id) {
          batch.update(doc(db, 'researchNotes', note.id), {
            collectionId: '',
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      setActiveNotice('Collection removed (notes kept uncategorized).');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `researchCollections/${id}`,
      );
    }
  };

  const saveResearchNote: GlobalReachContextValue['saveResearchNote'] = async (
    note,
  ) => {
    if (!user) return '';
    const isNew = !note.id;
    const id = note.id || makeId('note');
    const cleanTags = (note.tags || [])
      .map((t) => clipStr(t, 40))
      .filter(Boolean)
      .slice(0, 10);

    const payload: Record<string, unknown> = {
      collectionId: clipStr(note.collectionId || '', 128),
      title: clipStr(note.title, 200),
      category: note.category,
      country: clipStr(note.country || '', 100),
      industry: clipStr(note.industry || '', 80),
      content: clipStr(note.content, 12000),
      tags: cleanTags,
      attachmentName: clipStr(note.attachmentName || '', 200),
      attachmentSummary: clipStr(note.attachmentSummary || '', 2000),
    };
    if (typeof note.opportunityScore === 'number') {
      payload.opportunityScore = clampNum(note.opportunityScore, 0, 100, 50);
    }

    try {
      if (isNew) {
        await setDoc(doc(db, 'researchNotes', id), {
          ownerId: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logActivity(
          'RESEARCH_SAVED',
          note.category === 'Market Research' || note.category === 'Country Comparison'
            ? 'Global Market Intelligence'
            : 'Knowledge Workspace',
          `Saved ${note.category}: "${note.title}".`,
          id,
        );
        setActiveNotice(`Saved "${note.title}" to Knowledge Workspace.`);
      } else {
        await updateDoc(doc(db, 'researchNotes', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        setActiveNotice(`Updated "${note.title}".`);
      }
      return id;
    } catch (err) {
      handleFirestoreError(
        err,
        isNew ? OperationType.CREATE : OperationType.UPDATE,
        `researchNotes/${id}`,
      );
    }
  };

  const deleteResearchNote = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'researchNotes', id));
      setActiveNotice('Research document removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `researchNotes/${id}`);
    }
  };

  const createCustomKpi: GlobalReachContextValue['createCustomKpi'] = async (
    kpi,
  ) => {
    if (!user) return;
    const id = makeId('kpi');
    try {
      await setDoc(doc(db, 'customKpis', id), {
        ownerId: user.uid,
        name: clipStr(kpi.name, 140),
        metricType: kpi.metricType,
        filterRegion: clipStr(kpi.filterRegion || 'All', 60),
        filterSector: clipStr(kpi.filterSector || 'All', 80),
        targetValue: clampNum(kpi.targetValue, 0, 10000000, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'CUSTOM_KPI_CREATED',
        'Performance Intelligence',
        `Created custom KPI "${kpi.name}".`,
        id,
      );
      setActiveNotice(`Added custom KPI "${kpi.name}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `customKpis/${id}`);
    }
  };

  const deleteCustomKpi = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'customKpis', id));
      setActiveNotice('Custom KPI removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `customKpis/${id}`);
    }
  };

  const value: GlobalReachContextValue = {
    user,
    authReady,
    dataReady,
    profile,
    capabilities,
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
    metrics,
    activeNotice,
    setActiveNotice,
    activeView,
    setActiveView,
    preselectedBuyerId,
    setPreselectedBuyerId,
    signInWithGoogle,
    signOut,
    getAuthToken,
    updateUserProfile,
    loadSampleStarterPack,
    clearSampleBuyers,
    saveBuyer,
    updateBuyerStage,
    bulkUpdateBuyerStage,
    deleteBuyer,
    bulkDeleteBuyers,
    importBuyers,
    runExport,
    recordExternalExport,
    saveOpportunity,
    updateOpportunityStatus,
    deleteOpportunity,
    createRelationship,
    updateRelationship,
    deleteRelationship,
    logRelationshipInteraction,
    createTask,
    updateTaskStatus,
    deleteTask,
    createWorkflowRule,
    toggleWorkflowRule,
    deleteWorkflowRule,
    markNotificationRead,
    markAllNotificationsRead,
    saveCommunicationDraft,
    deleteCommunicationDraft,
    createResearchCollection,
    deleteResearchCollection,
    saveResearchNote,
    deleteResearchNote,
    createCustomKpi,
    deleteCustomKpi,
    logActivity,
  };

  return (
    <GlobalReachContext.Provider value={value}>
      {children}
    </GlobalReachContext.Provider>
  );
};

export function useGlobalReach(): GlobalReachContextValue {
  const ctx = useContext(GlobalReachContext);
  if (!ctx) {
    throw new Error('useGlobalReach must be used inside GlobalReachProvider');
  }
  return ctx;
}
