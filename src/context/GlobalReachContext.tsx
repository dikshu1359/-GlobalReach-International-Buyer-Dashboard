import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError, apiFetch, apiUrl } from '../lib/api';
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
import {
  ALL_EXCEL_COLUMNS,
  exportBuyersToWorkbook,
} from '../utils/excelExport';

export interface AuthUser {
  userId: string;
  uid: string;
  fullName: string;
  displayName: string;
  email: string;
  accountStatus: string;
}

interface ServerUserDto {
  userId: string;
  fullName: string;
  email: string;
  accountStatus: string;
  organization: string;
  roleTitle: string;
  defaultRegion: string;
  defaultExportFormat: 'xlsx' | 'csv' | 'json';
  notificationsEnabled: boolean;
  autoRuleHighPriorityTask: boolean;
  autoRuleFollowUpReminder: boolean;
}

interface BootstrapResponse {
  profile: ServerUserDto;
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
}

function toAuthUser(u: ServerUserDto): AuthUser {
  return {
    userId: u.userId,
    uid: u.userId,
    fullName: u.fullName,
    displayName: u.fullName,
    email: u.email,
    accountStatus: u.accountStatus,
  };
}

function toUserProfile(u: ServerUserDto): UserProfile {
  return {
    uid: u.userId,
    email: u.email,
    displayName: u.fullName,
    organization: u.organization || '',
    roleTitle: u.roleTitle || '',
    defaultRegion: (u.defaultRegion as UserProfile['defaultRegion']) || 'All',
    defaultExportFormat: u.defaultExportFormat || 'xlsx',
    notificationsEnabled: Boolean(u.notificationsEnabled ?? true),
    autoRuleHighPriorityTask: Boolean(u.autoRuleHighPriorityTask ?? true),
    autoRuleFollowUpReminder: Boolean(u.autoRuleFollowUpReminder ?? true),
  };
}

interface GlobalReachContextValue {
  user: AuthUser | null;
  authReady: boolean;
  dataReady: boolean;
  profile: UserProfile | null;
  capabilities: {
    mongoConfigured: boolean;
    mongoDiagnostic?: string | null;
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
  login: (params: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<void>;
  register: (params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (params: {
    token: string;
    password: string;
    confirmPassword: string;
  }) => Promise<string>;
  signOut: () => Promise<void>;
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
  createTask: (task: {
    title: string;
    description?: string;
    priority: TaskPriority;
    dueDate?: string;
    relatedBuyerId?: string;
    relatedOpportunityId?: string;
    dependsOnTaskId?: string;
    isAutomated?: boolean;
    triggeredByRuleId?: string;
  }) => Promise<void>;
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [capabilities, setCapabilities] = useState<{
    mongoConfigured: boolean;
    mongoDiagnostic?: string | null;
    geminiConfigured: boolean;
    emailSendingConfigured: boolean;
  }>({
    mongoConfigured: true,
    mongoDiagnostic: null,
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

  const clearWorkspaceState = useCallback(() => {
    setUser(null);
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
  }, []);

  const initAuthPromiseRef = useRef<Promise<void> | null>(null);
  const bootstrapInFlightRef = useRef<Promise<void> | null>(null);

  const refreshWorkspace = useCallback(
    async (opts?: { skipAuthExpiredEvent?: boolean }) => {
      if (bootstrapInFlightRef.current) {
        return bootstrapInFlightRef.current;
      }

      const promise = (async () => {
        const data = await apiFetch<BootstrapResponse>(
          '/api/workspace/bootstrap',
          opts?.skipAuthExpiredEvent
            ? { skipAuthExpiredEvent: true }
            : undefined,
        );
        setUser(toAuthUser(data.profile));
        setProfile(toUserProfile(data.profile));
        setBuyers(data.buyers || []);
        setOpportunities(data.opportunities || []);
        setRelationships(data.relationships || []);
        setInteractions(data.interactions || []);
        setTasks(data.tasks || []);
        setWorkflowRules(data.workflowRules || []);
        setNotifications(data.notifications || []);
        setCommunicationDrafts(data.communicationDrafts || []);
        setResearchCollections(data.researchCollections || []);
        setResearchNotes(data.researchNotes || []);
        setCustomKpis(data.customKpis || []);
        setExportHistory(data.exportHistory || []);
        setActivityLogs(data.activityLogs || []);
        setDataReady(true);
      })().finally(() => {
        bootstrapInFlightRef.current = null;
      });

      bootstrapInFlightRef.current = promise;
      return promise;
    },
    [],
  );

  useEffect(() => {
    if (!activeNotice) return;
    const t = setTimeout(() => setActiveNotice(''), 4500);
    return () => clearTimeout(t);
  }, [activeNotice]);

  useEffect(() => {
    fetch(apiUrl('/api/capabilities'), { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data === 'object') {
          setCapabilities({
            mongoConfigured: Boolean(data.mongoConfigured),
            mongoDiagnostic:
              typeof data.mongoDiagnostic === 'string' ? data.mongoDiagnostic : null,
            geminiConfigured: Boolean(data.geminiConfigured),
            emailSendingConfigured: Boolean(data.emailSendingConfigured),
          });
        }
      })
      .catch(() => {
        // non-blocking
      });
  }, []);

  useEffect(() => {
    let mounted = true;

    const runInitCheck = () => {
      if (initAuthPromiseRef.current) {
        return initAuthPromiseRef.current;
      }

      const promise = (async () => {
        try {
          const me = await apiFetch<{ ok: boolean; user: ServerUserDto }>(
            '/api/auth/me',
            { skipAuthExpiredEvent: true },
          );
          setUser(toAuthUser(me.user));
          setProfile(toUserProfile(me.user));
          try {
            await refreshWorkspace({ skipAuthExpiredEvent: true });
          } catch (bootErr) {
            if (bootErr instanceof ApiError && bootErr.status === 401) {
              clearWorkspaceState();
            } else {
              // Preserve authenticated user on transient 5xx/network errors
              setDataReady(true);
              setActiveNotice(
                'Connected, but workspace sync encountered a temporary issue. Retrying actions will sync automatically.',
              );
            }
          }
        } catch (authErr) {
          if (authErr instanceof ApiError && authErr.status === 401) {
            clearWorkspaceState();
          } else {
            // Temporary 5xx or network error: do not falsely claim session expired
            setActiveNotice(
              'Unable to verify session due to a temporary server or network error.',
            );
          }
        } finally {
          setAuthReady(true);
          initAuthPromiseRef.current = null;
        }
      })();

      initAuthPromiseRef.current = promise;
      return promise;
    };

    void runInitCheck().then(() => {
      if (!mounted) return;
    });

    return () => {
      mounted = false;
    };
  }, [clearWorkspaceState, refreshWorkspace]);

  useEffect(() => {
    const onAuthExpired = () => {
      clearWorkspaceState();
      setAuthReady(true);
    };
    window.addEventListener('globalreach:auth-expired', onAuthExpired);
    return () => window.removeEventListener('globalreach:auth-expired', onAuthExpired);
  }, [clearWorkspaceState]);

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

  const login = async (params: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => {
    const res = await apiFetch<{ ok: boolean; user: ServerUserDto }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(params),
        skipAuthExpiredEvent: true,
      },
    );
    setUser(toAuthUser(res.user));
    setProfile(toUserProfile(res.user));
    setAuthReady(true);
    try {
      await refreshWorkspace({ skipAuthExpiredEvent: true });
    } catch (bootErr) {
      if (bootErr instanceof ApiError && bootErr.status === 401) {
        clearWorkspaceState();
        setAuthReady(true);
        throw new Error(
          'Your browser did not accept or send the HttpOnly session cookie. Ensure cookies are enabled for this origin.',
        );
      }
      setDataReady(true);
    }
  };

  const register = async (params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<string> => {
    const res = await apiFetch<{ ok: boolean; message: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(params),
        skipAuthExpiredEvent: true,
      },
    );
    return res.message;
  };

  const forgotPassword = async (email: string): Promise<string> => {
    const res = await apiFetch<{ ok: boolean; message: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
        skipAuthExpiredEvent: true,
      },
    );
    return res.message;
  };

  const resetPassword = async (params: {
    token: string;
    password: string;
    confirmPassword: string;
  }): Promise<string> => {
    const res = await apiFetch<{ ok: boolean; message: string }>(
      '/api/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify(params),
        skipAuthExpiredEvent: true,
      },
    );
    return res.message;
  };

  const signOut = async () => {
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        skipAuthExpiredEvent: true,
      });
    } finally {
      clearWorkspaceState();
    }
  };

  const logActivity = useCallback(
    async (
      actionType: string,
      module: string,
      summary: string,
      entityId = '',
    ) => {
      if (!user) return;
      await apiFetch('/api/workspace/activity-logs', {
        method: 'POST',
        body: JSON.stringify({ actionType, module, summary, entityId }),
      });
      await refreshWorkspace();
    },
    [user, refreshWorkspace],
  );

  const updateUserProfile = async (patch: Partial<UserProfile>) => {
    if (!user) return;
    await apiFetch('/api/workspace/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refreshWorkspace();
    setActiveNotice('Profile and preferences saved.');
  };

  const loadSampleStarterPack = async () => {
    if (!user) return;
    const res = await apiFetch<{ addedCount: number }>(
      '/api/workspace/sample-pack',
      { method: 'POST' },
    );
    await refreshWorkspace();
    setActiveNotice(`Loaded ${res.addedCount} sample buyer records into your workspace.`);
  };

  const clearSampleBuyers = async () => {
    if (!user) return;
    const res = await apiFetch<{ removedCount: number }>(
      '/api/workspace/sample-pack',
      { method: 'DELETE' },
    );
    await refreshWorkspace();
    setActiveNotice(`Removed ${res.removedCount} sample buyer records.`);
  };

  const saveBuyer = async (record: BuyerRecord, isNew: boolean) => {
    if (!user) return;
    if (isNew) {
      await apiFetch('/api/workspace/buyers', {
        method: 'POST',
        body: JSON.stringify(record),
      });
      setActiveNotice(`Added ${record.companyName} to the buyer database.`);
    } else {
      await apiFetch(`/api/workspace/buyers/${encodeURIComponent(record.id)}`, {
        method: 'PUT',
        body: JSON.stringify(record),
      });
      setActiveNotice(`Saved changes to ${record.companyName}.`);
    }
    await refreshWorkspace();
  };

  const updateBuyerStage = async (id: string, stage: PipelineStage) => {
    if (!user) return;
    const existing = buyers.find((b) => b.id === id);
    if (!existing || existing.stage === stage) return;
    await apiFetch(`/api/workspace/buyers/${encodeURIComponent(id)}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    });
    await refreshWorkspace();
    setActiveNotice(`Updated ${existing.companyName} to ${stage}.`);
  };

  const bulkUpdateBuyerStage = async (ids: string[], stage: PipelineStage) => {
    if (!user || ids.length === 0) return;
    await apiFetch('/api/workspace/buyers/bulk-stage', {
      method: 'POST',
      body: JSON.stringify({ ids, stage }),
    });
    await refreshWorkspace();
    setActiveNotice(`Updated ${ids.length} buyer records to ${stage}.`);
  };

  const deleteBuyer = async (id: string) => {
    if (!user) return;
    const target = buyers.find((b) => b.id === id);
    await apiFetch(`/api/workspace/buyers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice(`Deleted ${target?.companyName || 'buyer record'}.`);
  };

  const bulkDeleteBuyers = async (ids: string[]) => {
    if (!user || ids.length === 0) return;
    await apiFetch('/api/workspace/buyers/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
    await refreshWorkspace();
    setActiveNotice(`Removed ${ids.length} buyer record${ids.length === 1 ? '' : 's'}.`);
  };

  const importBuyers = async (incoming: BuyerRecord[]): Promise<number> => {
    if (!user) return 0;
    const res = await apiFetch<{ addedCount: number }>(
      '/api/workspace/buyers/import',
      {
        method: 'POST',
        body: JSON.stringify({ buyers: incoming }),
      },
    );
    await refreshWorkspace();
    if (res.addedCount > 0) {
      setActiveNotice(
        `Synced ${res.addedCount} new buyer${res.addedCount === 1 ? '' : 's'} into the database.`,
      );
    }
    return res.addedCount;
  };

  const recordExternalExport = async (params: {
    filename: string;
    format: 'xlsx' | 'csv' | 'json' | 'pdf';
    recordCount: number;
    columnCount: number;
    scopeLabel: string;
  }) => {
    if (!user) return;
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    await apiFetch('/api/workspace/exports', {
      method: 'POST',
      body: JSON.stringify({ ...params, exportedAt: timeLabel }),
    });
    await refreshWorkspace();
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
    let savedId = opp.id || '';
    if (isNew) {
      const res = await apiFetch<{ opportunity: OpportunityRecord }>(
        '/api/workspace/opportunities',
        {
          method: 'POST',
          body: JSON.stringify(opp),
        },
      );
      savedId = res.opportunity.id;
      setActiveNotice(`Saved opportunity "${opp.title}".`);
    } else {
      await apiFetch(
        `/api/workspace/opportunities/${encodeURIComponent(opp.id!)}`,
        {
          method: 'PUT',
          body: JSON.stringify(opp),
        },
      );
      setActiveNotice(`Updated opportunity "${opp.title}".`);
    }
    await refreshWorkspace();
    return savedId;
  };

  const updateOpportunityStatus = async (
    id: string,
    status: OpportunityRecord['status'],
  ) => {
    if (!user) return;
    await apiFetch(
      `/api/workspace/opportunities/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
    await refreshWorkspace();
    setActiveNotice(`Opportunity marked as ${status}.`);
  };

  const deleteOpportunity = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/opportunities/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Opportunity deleted.');
  };

  const createRelationship: GlobalReachContextValue['createRelationship'] = async (
    rel,
  ) => {
    if (!user) return;
    if (rel.sourceBuyerId === rel.targetBuyerId) {
      throw new Error('Select two distinct companies to create a relationship.');
    }
    await apiFetch('/api/workspace/relationships', {
      method: 'POST',
      body: JSON.stringify(rel),
    });
    await refreshWorkspace();
    setActiveNotice(`Connected ${rel.sourceCompanyName} & ${rel.targetCompanyName}.`);
  };

  const updateRelationship: GlobalReachContextValue['updateRelationship'] = async (
    id,
    patch,
  ) => {
    if (!user) return;
    await apiFetch(`/api/workspace/relationships/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    await refreshWorkspace();
    setActiveNotice('Relationship updated.');
  };

  const deleteRelationship = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/relationships/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Relationship removed.');
  };

  const logRelationshipInteraction: GlobalReachContextValue['logRelationshipInteraction'] =
    async (params) => {
      if (!user) return;
      await apiFetch(
        `/api/workspace/relationships/${encodeURIComponent(params.relationshipId)}/interactions`,
        {
          method: 'POST',
          body: JSON.stringify(params),
        },
      );
      await refreshWorkspace();
      setActiveNotice('Interaction recorded.');
    };

  const createTask: GlobalReachContextValue['createTask'] = async (task) => {
    if (!user) return;
    await apiFetch('/api/workspace/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    });
    await refreshWorkspace();
    setActiveNotice(`Created task "${task.title}".`);
  };

  const updateTaskStatus = async (
    id: string,
    status: TaskStatus,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!user) return { ok: false, error: 'Sign in required.' };
    try {
      await apiFetch(`/api/workspace/tasks/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshWorkspace();
      const task = tasks.find((t) => t.id === id);
      setActiveNotice(`Task "${task?.title || 'Task'}" marked ${status}.`);
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { ok: false, error: err.message };
      }
      return { ok: false, error: 'Unable to update task status.' };
    }
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Task deleted.');
  };

  const createWorkflowRule: GlobalReachContextValue['createWorkflowRule'] = async (
    rule,
  ) => {
    if (!user) return;
    await apiFetch('/api/workspace/workflow-rules', {
      method: 'POST',
      body: JSON.stringify(rule),
    });
    await refreshWorkspace();
    setActiveNotice(`Created workflow rule "${rule.name}".`);
  };

  const toggleWorkflowRule = async (id: string, enabled: boolean) => {
    if (!user) return;
    await apiFetch(`/api/workspace/workflow-rules/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
    await refreshWorkspace();
  };

  const deleteWorkflowRule = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/workflow-rules/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Workflow rule removed.');
  };

  const markNotificationRead = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
    await refreshWorkspace();
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    await apiFetch('/api/workspace/notifications/read-all', {
      method: 'POST',
    });
    await refreshWorkspace();
  };

  const saveCommunicationDraft: GlobalReachContextValue['saveCommunicationDraft'] =
    async (draft) => {
      if (!user) return;
      if (!draft.id) {
        await apiFetch('/api/workspace/communication-drafts', {
          method: 'POST',
          body: JSON.stringify(draft),
        });
        setActiveNotice('Communication draft saved.');
      } else {
        await apiFetch(
          `/api/workspace/communication-drafts/${encodeURIComponent(draft.id)}`,
          {
            method: 'PUT',
            body: JSON.stringify(draft),
          },
        );
        setActiveNotice('Communication draft updated.');
      }
      await refreshWorkspace();
    };

  const deleteCommunicationDraft = async (id: string) => {
    if (!user) return;
    await apiFetch(
      `/api/workspace/communication-drafts/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    await refreshWorkspace();
    setActiveNotice('Draft deleted.');
  };

  const createResearchCollection = async (params: {
    name: string;
    description: string;
    color: string;
  }): Promise<string> => {
    if (!user) return '';
    const res = await apiFetch<{ collection: ResearchCollectionRecord }>(
      '/api/workspace/research-collections',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
    );
    await refreshWorkspace();
    setActiveNotice(`Created collection "${params.name}".`);
    return res.collection.id;
  };

  const deleteResearchCollection = async (id: string) => {
    if (!user) return;
    await apiFetch(
      `/api/workspace/research-collections/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    await refreshWorkspace();
    setActiveNotice('Collection removed (notes kept uncategorized).');
  };

  const saveResearchNote: GlobalReachContextValue['saveResearchNote'] = async (
    note,
  ) => {
    if (!user) return '';
    let savedId = note.id || '';
    if (!note.id) {
      const res = await apiFetch<{ note: ResearchNoteRecord }>(
        '/api/workspace/research-notes',
        {
          method: 'POST',
          body: JSON.stringify(note),
        },
      );
      savedId = res.note.id;
      setActiveNotice(`Saved "${note.title}" to Knowledge Workspace.`);
    } else {
      await apiFetch(
        `/api/workspace/research-notes/${encodeURIComponent(note.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify(note),
        },
      );
      setActiveNotice(`Updated "${note.title}".`);
    }
    await refreshWorkspace();
    return savedId;
  };

  const deleteResearchNote = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/research-notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Research document removed.');
  };

  const createCustomKpi: GlobalReachContextValue['createCustomKpi'] = async (
    kpi,
  ) => {
    if (!user) return;
    await apiFetch('/api/workspace/custom-kpis', {
      method: 'POST',
      body: JSON.stringify(kpi),
    });
    await refreshWorkspace();
    setActiveNotice(`Added custom KPI "${kpi.name}".`);
  };

  const deleteCustomKpi = async (id: string) => {
    if (!user) return;
    await apiFetch(`/api/workspace/custom-kpis/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshWorkspace();
    setActiveNotice('Custom KPI removed.');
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
    login,
    register,
    forgotPassword,
    resetPassword,
    signOut,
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
