import React, { useEffect, useMemo, useState } from 'react';
import {
  BuyerRecord,
  DashboardView,
  ExportTechnique,
  IndustrySector,
  PipelineStage,
  Region,
} from './types/buyer';
import { ALL_EXCEL_COLUMNS } from './utils/excelExport';
import { GlobalReachProvider, useGlobalReach } from './context/GlobalReachContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthMode, AuthViews } from './components/AuthViews';
import { DashboardShell } from './components/DashboardShell';
import { DashboardOverviewView } from './components/DashboardOverviewView';
import { BuyerDiscoveryView } from './components/BuyerDiscoveryView';
import { ApiDiscoveryView } from './components/ApiDiscoveryView';
import { ManualEntryView } from './components/ManualEntryView';
import { BuyerDirectoryView } from './components/BuyerDirectoryView';
import { BuyerDetailDrawer } from './components/BuyerDetailDrawer';
import { MarketIntelligenceView } from './components/MarketIntelligenceView';
import { AiStrategyAdvisorView } from './components/AiStrategyAdvisorView';
import { OpportunityRadarView } from './components/OpportunityRadarView';
import { RelationshipIntelligenceView } from './components/RelationshipIntelligenceView';
import { CommunicationStudioView } from './components/CommunicationStudioView';
import { WorkflowAutomationView } from './components/WorkflowAutomationView';
import { PerformanceIntelligenceView } from './components/PerformanceIntelligenceView';
import { KnowledgeWorkspaceView } from './components/KnowledgeWorkspaceView';
import { ExportHistoryView } from './components/ExportHistoryView';
import { ProfileView, SettingsView } from './components/ProfileSettingsViews';

type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'dashboard';

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  if (path === '/login') return 'login';
  if (path === '/register') return 'register';
  if (path === '/forgot-password') return 'forgot-password';
  if (path === '/reset-password') return 'reset-password';
  if (path === '/dashboard') return 'dashboard';
  return 'landing';
}

function readResetTokenFromLocation(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('token') || '';
}

function routeToPath(route: AppRoute): string {
  switch (route) {
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'forgot-password':
      return '/forgot-password';
    case 'reset-password':
      return '/reset-password';
    case 'dashboard':
      return '/dashboard';
    default:
      return '/';
  }
}

const AppContent: React.FC = () => {
  const {
    user,
    authReady,
    dataReady,
    profile,
    buyers,
    exportHistory,
    activeView,
    setActiveView,
    saveBuyer,
    updateBuyerStage,
    bulkUpdateBuyerStage,
    deleteBuyer,
    bulkDeleteBuyers,
    importBuyers,
    runExport,
  } = useGlobalReach();

  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [resetToken, setResetToken] = useState<string>(() =>
    readResetTokenFromLocation(),
  );
  const [pendingDashboardTab, setPendingDashboardTab] =
    useState<DashboardView>('overview');
  const [authRedirectNotice, setAuthRedirectNotice] = useState('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingBuyer, setEditingBuyer] = useState<BuyerRecord | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [sectorFilter, setSectorFilter] = useState<IndustrySector | 'All'>('All');
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'All'>('All');
  const [techniqueFilter, setTechniqueFilter] = useState<
    ExportTechnique | 'All'
  >('All');

  useEffect(() => {
    if (profile?.defaultRegion && profile.defaultRegion !== 'All') {
      setRegionFilter((prev) =>
        prev === 'All' ? profile.defaultRegion : prev,
      );
    }
  }, [profile?.defaultRegion]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
      setResetToken(readResetTokenFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onAuthExpired = () => {
      setRoute((prev) => {
        if (prev === 'dashboard') {
          setAuthRedirectNotice('Your session has expired. Please sign in again.');
          if (window.location.pathname !== '/login') {
            window.history.replaceState({}, '', '/login');
          }
          return 'login';
        }
        return prev;
      });
    };
    window.addEventListener('globalreach:auth-expired', onAuthExpired);
    return () =>
      window.removeEventListener('globalreach:auth-expired', onAuthExpired);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (route === 'dashboard' && !user) {
      setAuthRedirectNotice((prev) =>
        prev || 'Sign in to open your GLOBALREACH workspace.',
      );
      setRoute('login');
      if (window.location.pathname !== '/login') {
        window.history.replaceState({}, '', '/login');
      }
      return;
    }

    if (
      user &&
      (route === 'login' ||
        route === 'register' ||
        route === 'forgot-password' ||
        route === 'reset-password')
    ) {
      setAuthRedirectNotice('');
      setRoute('dashboard');
      if (window.location.pathname !== '/dashboard') {
        window.history.replaceState({}, '', '/dashboard');
      }
    }
  }, [authReady, user, route]);

  const navigate = (nextRoute: AppRoute, noticeMsg = '') => {
    if (nextRoute === 'dashboard' && !user) {
      setAuthRedirectNotice(
        noticeMsg || 'Sign in to access your GLOBALREACH dashboard.',
      );
      setRoute('login');
      window.history.pushState({}, '', '/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      user &&
      (nextRoute === 'login' ||
        nextRoute === 'register' ||
        nextRoute === 'forgot-password' ||
        nextRoute === 'reset-password')
    ) {
      setAuthRedirectNotice('');
      setRoute('dashboard');
      window.history.pushState({}, '', '/dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setAuthRedirectNotice(noticeMsg);
    setRoute(nextRoute);
    if (nextRoute === 'reset-password') {
      setResetToken(readResetTokenFromLocation());
    }
    const targetPath = routeToPath(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreDashboard = (targetTab: DashboardView = 'overview') => {
    setPendingDashboardTab(targetTab);
    if (user) {
      setActiveView(targetTab);
      navigate('dashboard');
    } else {
      navigate(
        'login',
        'Sign in to access your persistent GLOBALREACH dashboard.',
      );
    }
  };

  const handleAuthSuccess = () => {
    setActiveView(pendingDashboardTab);
    setAuthRedirectNotice('');
    setRoute('dashboard');
    window.history.pushState({}, '', '/dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredBuyers = useMemo(() => {
    return buyers.filter((b) => {
      if (regionFilter !== 'All' && b.region !== regionFilter) return false;
      if (sectorFilter !== 'All' && b.sector !== sectorFilter) return false;
      if (stageFilter !== 'All' && b.stage !== stageFilter) return false;
      if (techniqueFilter !== 'All' && b.technique !== techniqueFilter)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack =
          `${b.companyName} ${b.country} ${b.city} ${b.contactName} ${b.email} ${b.licenseNumber} ${b.sector}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    buyers,
    regionFilter,
    sectorFilter,
    stageFilter,
    techniqueFilter,
    searchQuery,
  ]);

  const selectedBuyers = useMemo(
    () => buyers.filter((b) => selectedIds.includes(b.id)),
    [buyers, selectedIds],
  );

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectAll = (visibleIds: string[]) => {
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSaveDrawerBuyer = async (record: BuyerRecord, isNew: boolean) => {
    await saveBuyer(record, isNew);
    setEditingBuyer(null);
    setIsCreatingNew(false);
  };

  const handleDeleteDrawerBuyer = async (id: string) => {
    await deleteBuyer(id);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    setEditingBuyer(null);
    setIsCreatingNew(false);
  };

  const handleQuickExport = async (
    records: BuyerRecord[],
    scopeLabel: string,
  ) => {
    if (records.length === 0) return;
    await runExport(records, ALL_EXCEL_COLUMNS, 'xlsx', true, scopeLabel);
  };

  if (route === 'landing') {
    return (
      <LandingPage
        buyers={buyers}
        exportHistory={exportHistory}
        isAuthenticated={Boolean(user)}
        onOpenLogin={() => navigate(user ? 'dashboard' : 'login')}
        onOpenRegister={() => navigate('register')}
        onExploreDashboard={handleExploreDashboard}
      />
    );
  }

  if (
    route === 'login' ||
    route === 'register' ||
    route === 'forgot-password' ||
    route === 'reset-password'
  ) {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F3F1FF] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-indigo-100 px-8 py-6 shadow-sm text-center space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-[#635BFF] border-t-transparent animate-spin mx-auto" />
            <div className="text-sm font-bold text-[#252447]">
              Checking GLOBALREACH Session...
            </div>
            <div className="text-xs text-slate-500">
              Verifying authentication state
            </div>
          </div>
        </div>
      );
    }

    if (user) {
      return (
        <DashboardShell
          onNavigateLanding={() => navigate('landing')}
          onOpenNewBuyer={() => {
            setEditingBuyer(null);
            setIsCreatingNew(true);
          }}
          onQuickExportAll={() =>
            handleQuickExport(buyers, 'Full Buyer Database')
          }
        >
          <DashboardOverviewView
            onOpenNewBuyer={() => {
              setEditingBuyer(null);
              setIsCreatingNew(true);
            }}
          />
        </DashboardShell>
      );
    }
    return (
      <AuthViews
        mode={route as AuthMode}
        redirectNotice={authRedirectNotice}
        initialResetToken={resetToken}
        onNavigateAuth={(mode) => navigate(mode)}
        onBackHome={() => navigate('landing')}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (!authReady || (user && !dataReady)) {
    return (
      <div className="min-h-screen bg-[#F3F1FF] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-indigo-100 px-8 py-6 shadow-sm text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#635BFF] border-t-transparent animate-spin mx-auto" />
          <div className="text-sm font-bold text-[#252447]">
            Loading GLOBALREACH Workspace...
          </div>
          <div className="text-xs text-slate-500">
            Syncing your authenticated cloud database
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <DashboardShell
        onNavigateLanding={() => navigate('landing')}
        onOpenNewBuyer={() => {
          setEditingBuyer(null);
          setIsCreatingNew(true);
        }}
        onQuickExportAll={() =>
          handleQuickExport(buyers, 'Full Buyer Database')
        }
      >
        {activeView === 'overview' && (
          <DashboardOverviewView
            onOpenNewBuyer={() => {
              setEditingBuyer(null);
              setIsCreatingNew(true);
            }}
          />
        )}

        {activeView === 'discovery' && <BuyerDiscoveryView />}

        {activeView === 'api-export' && (
          <ApiDiscoveryView
            existingBuyers={buyers}
            onImportBuyers={importBuyers}
            onDirectExport={handleQuickExport}
          />
        )}

        {activeView === 'manual-entry' && (
          <ManualEntryView
            existingBuyers={buyers}
            onAddBuyer={(buyer) => saveBuyer(buyer, true)}
            onImportBuyers={importBuyers}
          />
        )}

        {activeView === 'database' && (
          <BuyerDirectoryView
            buyers={filteredBuyers}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onSelectBuyer={(buyer) => {
              setIsCreatingNew(false);
              setEditingBuyer(buyer);
            }}
            onUpdateStage={updateBuyerStage}
            onBulkUpdateStage={bulkUpdateBuyerStage}
            onBulkDelete={async (ids) => {
              await bulkDeleteBuyers(ids);
              setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
            }}
            onQuickExport={handleQuickExport}
            onOpenNewBuyer={() => {
              setEditingBuyer(null);
              setIsCreatingNew(true);
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            regionFilter={regionFilter}
            onRegionFilterChange={setRegionFilter}
            sectorFilter={sectorFilter}
            onSectorFilterChange={setSectorFilter}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            techniqueFilter={techniqueFilter}
            onTechniqueFilterChange={setTechniqueFilter}
          />
        )}

        {activeView === 'market-intelligence' && <MarketIntelligenceView />}

        {activeView === 'ai-advisor' && <AiStrategyAdvisorView />}

        {activeView === 'opportunity-radar' && <OpportunityRadarView />}

        {activeView === 'relationships' && <RelationshipIntelligenceView />}

        {activeView === 'communication-studio' && <CommunicationStudioView />}

        {activeView === 'workflow-automation' && <WorkflowAutomationView />}

        {activeView === 'performance-intelligence' && (
          <PerformanceIntelligenceView />
        )}

        {activeView === 'knowledge-workspace' && <KnowledgeWorkspaceView />}

        {activeView === 'export-history' && (
          <ExportHistoryView
            allBuyers={buyers}
            filteredBuyers={filteredBuyers}
            selectedBuyers={selectedBuyers}
          />
        )}

        {activeView === 'profile' && <ProfileView />}

        {activeView === 'settings' && <SettingsView />}
      </DashboardShell>

      <BuyerDetailDrawer
        buyer={editingBuyer}
        isNew={isCreatingNew}
        onClose={() => {
          setEditingBuyer(null);
          setIsCreatingNew(false);
        }}
        onSave={handleSaveDrawerBuyer}
        onDelete={handleDeleteDrawerBuyer}
      />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <GlobalReachProvider>
        <AppContent />
      </GlobalReachProvider>
    </ErrorBoundary>
  );
}

export default App;
