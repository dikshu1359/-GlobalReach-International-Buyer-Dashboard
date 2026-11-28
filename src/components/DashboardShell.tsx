import React, { useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  CheckCheck,
  Compass,
  Database,
  Download,
  Globe2,
  History,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageSquareText,
  Network,
  PenLine,
  Plus,
  Radar,
  Search,
  Settings,
  Sparkles,
  UserCircle,
  Webhook,
  Workflow,
  X,
} from 'lucide-react';
import { DashboardView } from '../types/buyer';
import { useGlobalReach } from '../context/GlobalReachContext';

interface DashboardShellProps {
  onNavigateLanding: () => void;
  onOpenNewBuyer: () => void;
  onQuickExportAll: () => void;
  children: React.ReactNode;
}

interface NavItemConfig {
  id: DashboardView;
  label: string;
  shortLabel: string;
  group: 'Core' | 'Intelligence' | 'Operations' | 'Account';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: number;
}

export const VIEW_META: Record<
  DashboardView,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Dashboard Overview',
    subtitle:
      'Live workspace metrics, pipeline velocity, and recent operational activity across your stored records.',
  },
  discovery: {
    title: 'Buyer Discovery',
    subtitle:
      'Discover international employer prospects, compare target corridors, and import verified leads into your database.',
  },
  'api-export': {
    title: 'API Export',
    subtitle:
      'Discover and import structured buyer feeds from the Registry catalog or verified HTTPS JSON endpoints.',
  },
  'manual-entry': {
    title: 'Manual Entry & Import',
    subtitle:
      'Add individual international buyers or bulk-import .xlsx, .csv, and pasted spreadsheets with duplicate protection.',
  },
  database: {
    title: 'Buyer Database & CRM',
    subtitle:
      'Search, filter, update pipeline stages, schedule follow-ups, and manage all saved buyer accounts.',
  },
  'market-intelligence': {
    title: 'Global Market Intelligence',
    subtitle:
      'Compare international hiring markets, review explainable opportunity scores, and save research reports.',
  },
  'ai-advisor': {
    title: 'AI Business Strategy Advisor',
    subtitle:
      'Ask strategic questions grounded directly in your saved buyers, opportunities, and follow-up queue.',
  },
  'opportunity-radar': {
    title: 'Opportunity Radar',
    subtitle:
      'Track high-priority business opportunities, priority scores, status pipelines, and automated follow-up triggers.',
  },
  relationships: {
    title: 'Business Relationship Intelligence',
    subtitle:
      'Map real partner, subsidiary, and referral connections between saved buyers and log relationship interactions.',
  },
  'communication-studio': {
    title: 'Business Communication Studio',
    subtitle:
      'Draft tailored outreach emails, partnership proposals, and meeting requests grounded in buyer records.',
  },
  'workflow-automation': {
    title: 'Workflow Automation',
    subtitle:
      'Configure event-driven workflow rules, manage dependent follow-up tasks, and inspect triggered reminders.',
  },
  'performance-intelligence': {
    title: 'Business Performance Intelligence',
    subtitle:
      'Analyze conversion funnels, country & sector yield, build custom KPIs, and export executive PDF/Excel reports.',
  },
  'knowledge-workspace': {
    title: 'Knowledge & Research Workspace',
    subtitle:
      'Organize market briefs, company dossiers, tagged notes, and uploaded research text extracts in collections.',
  },
  'export-history': {
    title: 'Export History & Center',
    subtitle:
      'Configure custom .xlsx, .csv, and .json buyer exports and audit your persisted export log.',
  },
  profile: {
    title: 'My Profile',
    subtitle:
      'Manage your identity, organization details, and workspace defaults.',
  },
  settings: {
    title: 'Workspace Settings',
    subtitle:
      'Configure automation rules, notifications, sample data controls, and review your full activity audit trail.',
  },
};

export const DashboardShell: React.FC<DashboardShellProps> = ({
  onNavigateLanding,
  onOpenNewBuyer,
  onQuickExportAll,
  children,
}) => {
  const {
    profile,
    user,
    buyers,
    opportunities,
    tasks,
    notifications,
    metrics,
    activeNotice,
    setActiveNotice,
    activeView,
    setActiveView,
    loadSampleStarterPack,
    markNotificationRead,
    markAllNotificationsRead,
    signOut,
  } = useGlobalReach();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const navItems: NavItemConfig[] = [
    {
      id: 'overview',
      label: 'Dashboard',
      shortLabel: 'Dashboard',
      group: 'Core',
      icon: LayoutDashboard,
    },
    {
      id: 'discovery',
      label: 'Buyer Discovery',
      shortLabel: 'Discovery',
      group: 'Core',
      icon: Search,
    },
    {
      id: 'api-export',
      label: 'API Export',
      shortLabel: 'API Export',
      group: 'Core',
      icon: Webhook,
    },
    {
      id: 'manual-entry',
      label: 'Manual Entry',
      shortLabel: 'Manual',
      group: 'Core',
      icon: PenLine,
    },
    {
      id: 'database',
      label: 'Buyer Database',
      shortLabel: 'Database',
      group: 'Core',
      icon: Database,
      badge: buyers.length,
    },
    {
      id: 'market-intelligence',
      label: 'Global Market Intelligence',
      shortLabel: 'Market Intel',
      group: 'Intelligence',
      icon: Compass,
    },
    {
      id: 'ai-advisor',
      label: 'AI Strategy Advisor',
      shortLabel: 'AI Advisor',
      group: 'Intelligence',
      icon: Bot,
    },
    {
      id: 'opportunity-radar',
      label: 'Opportunity Radar',
      shortLabel: 'Radar',
      group: 'Intelligence',
      icon: Radar,
      badge: opportunities.filter((o) => o.status !== 'Archived').length,
    },
    {
      id: 'relationships',
      label: 'Relationship Intelligence',
      shortLabel: 'Network',
      group: 'Intelligence',
      icon: Network,
    },
    {
      id: 'communication-studio',
      label: 'Communication Studio',
      shortLabel: 'Outreach',
      group: 'Intelligence',
      icon: MessageSquareText,
    },
    {
      id: 'workflow-automation',
      label: 'Workflow Automation',
      shortLabel: 'Workflows',
      group: 'Operations',
      icon: Workflow,
      badge: tasks.filter((t) => t.status !== 'Completed').length,
    },
    {
      id: 'performance-intelligence',
      label: 'Performance Intelligence',
      shortLabel: 'Performance',
      group: 'Operations',
      icon: Activity,
    },
    {
      id: 'knowledge-workspace',
      label: 'Knowledge Workspace',
      shortLabel: 'Knowledge',
      group: 'Operations',
      icon: Library,
    },
    {
      id: 'export-history',
      label: 'Export History',
      shortLabel: 'Exports',
      group: 'Operations',
      icon: History,
      badge: metrics.recentExportsCount,
    },
    {
      id: 'profile',
      label: 'My Profile',
      shortLabel: 'Profile',
      group: 'Account',
      icon: UserCircle,
    },
    {
      id: 'settings',
      label: 'Settings',
      shortLabel: 'Settings',
      group: 'Account',
      icon: Settings,
    },
  ];

  const groups: NavItemConfig['group'][] = [
    'Core',
    'Intelligence',
    'Operations',
    'Account',
  ];

  const handleLoadStarter = async () => {
    setSeeding(true);
    try {
      await loadSampleStarterPack();
    } finally {
      setSeeding(false);
    }
  };

  const handleSelectView = (view: DashboardView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const renderSidebarLinks = (collapsed: boolean) => (
    <div className="space-y-4">
      {groups.map((group) => {
        const items = navItems.filter((i) => i.group === group);
        return (
          <div key={group}>
            {!collapsed && (
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5A5785]">
                {group}
              </div>
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => handleSelectView(item.id)}
                    className={`w-full flex items-center ${
                      collapsed ? 'justify-center px-2' : 'justify-between px-3'
                    } py-2 text-[13px] font-medium rounded-xl transition-all ${
                      active
                        ? 'bg-[#635BFF] text-white shadow-sm shadow-[#635BFF]/30'
                        : 'text-[#252447] hover:bg-white/75 hover:text-[#635BFF]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon size={16} className="shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!collapsed &&
                      item.badge !== undefined &&
                      item.badge > 0 && (
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded-md font-mono text-[11px] tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white text-[#635BFF]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F1FF] text-[#252447] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-[#E9E4FF] border-r border-indigo-200/70 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 border-b border-indigo-200/70 flex items-center justify-between gap-2">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={onNavigateLanding}
              className="flex items-center gap-2 text-left hover:opacity-85 min-w-0"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] flex items-center justify-center text-white shrink-0 shadow-sm">
                <Globe2 size={17} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-[#252447] truncate">
                  GLOBALREACH
                </div>
                <div className="text-[10px] font-medium text-[#5A5785] truncate">
                  Intelligence Suite
                </div>
              </div>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`p-2 rounded-xl text-[#252447] hover:bg-white/75 transition-colors ${
              sidebarCollapsed ? 'mx-auto' : ''
            }`}
          >
            <Menu size={18} />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-2.5 py-4"
          aria-label="GlobalReach Modules"
        >
          {renderSidebarLinks(sidebarCollapsed)}
        </nav>

        <div className="p-3 border-t border-indigo-200/70 space-y-2">
          {!sidebarCollapsed && (
            <div className="px-2.5 py-2 rounded-xl bg-white/80 border border-indigo-100">
              <div className="text-xs font-semibold text-[#252447] truncate">
                {profile?.displayName || user?.displayName || 'Workspace User'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {profile?.email || user?.email}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onNavigateLanding}
              title="Public Landing Page"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#252447] bg-white/75 border border-indigo-200/80 rounded-xl hover:bg-white"
            >
              <Home size={14} />
              {!sidebarCollapsed && <span>Home</span>}
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              title="Sign Out"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-rose-700 bg-white/75 border border-rose-200 rounded-xl hover:bg-rose-50"
            >
              <LogOut size={14} />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1B1752]/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#E9E4FF] h-full flex flex-col border-r border-indigo-200 shadow-2xl">
            <div className="h-16 px-4 border-b border-indigo-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#635BFF] to-[#53B9F5] flex items-center justify-center text-white">
                  <Globe2 size={17} />
                </div>
                <span className="font-bold text-sm text-[#252447]">
                  GLOBALREACH
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-xl text-[#252447] hover:bg-white/70"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {renderSidebarLinks(false)}
            </nav>
            <div className="p-3 border-t border-indigo-200 flex items-center gap-2">
              <button
                type="button"
                onClick={onNavigateLanding}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-white rounded-xl text-[#252447]"
              >
                <Home size={14} />
                Home
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-rose-50 text-rose-700 rounded-xl"
              >
                <LogOut size={14} />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-indigo-100 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-[#252447] bg-[#E9E4FF] hover:bg-[#DDD5FF]"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-[#252447] truncate">
                  {VIEW_META[activeView].title}
                </span>
              </div>
              <p className="hidden md:block text-xs text-slate-500 truncate">
                {VIEW_META[activeView].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {buyers.length === 0 && (
              <button
                type="button"
                onClick={handleLoadStarter}
                disabled={seeding}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#635BFF] bg-[#E9E4FF] rounded-xl hover:bg-[#DDD5FF] disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles size={14} />
                {seeding ? 'Loading Sample Pack...' : 'Load Sample Pack'}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNewBuyer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#635BFF] rounded-xl hover:bg-[#5249F5] shadow-sm shadow-[#635BFF]/20 whitespace-nowrap"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Add Buyer</span>
              <span className="sm:hidden">Add</span>
            </button>

            <button
              type="button"
              onClick={onQuickExportAll}
              disabled={buyers.length === 0}
              title="Download formatted Excel workbook of saved buyers"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#252447] bg-white border border-indigo-200 rounded-xl hover:bg-[#F3F1FF] disabled:opacity-40 whitespace-nowrap"
            >
              <Download size={14} className="text-[#635BFF]" />
              Export Excel
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl border border-indigo-100 bg-white hover:bg-[#F3F1FF] text-[#252447]"
              >
                <Bell size={17} />
                {metrics.unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#635BFF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {metrics.unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-indigo-200 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-indigo-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#252447]">
                      Workspace Notifications
                    </span>
                    {metrics.unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF] hover:underline"
                      >
                        <CheckCheck size={13} />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-indigo-50">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No notifications yet. Automated workflows and reminders appear here.
                      </div>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.read) await markNotificationRead(n.id);
                            if (n.linkView && n.linkView in VIEW_META) {
                              setActiveView(n.linkView as DashboardView);
                            }
                            setNotificationsOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F3F1FF]/60 transition-colors ${
                            n.read ? 'opacity-70' : 'bg-[#F5F4FF]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[#252447]">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-[#635BFF] mt-1 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {n.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveView('profile')}
              title="My Profile"
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#635BFF] to-[#B9A5FF] text-white text-xs font-bold flex items-center justify-center shadow-sm"
            >
              {(profile?.displayName || user?.displayName || 'GR')
                .slice(0, 2)
                .toUpperCase()}
            </button>
          </div>
        </header>

        {/* Global Toast Notice */}
        {activeNotice && (
          <div className="px-4 sm:px-6 pt-4 max-w-[1500px] w-full mx-auto">
            <div
              role="status"
              className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 shadow-xs"
            >
              <span>{activeNotice}</span>
              <button
                type="button"
                onClick={() => setActiveNotice('')}
                className="text-emerald-700 hover:text-emerald-950"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1500px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
