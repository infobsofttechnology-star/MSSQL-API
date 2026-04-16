'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore, type ActiveView, type HealthStatus } from '@/components/mssql-api/store';
import Dashboard from '@/components/mssql-api/dashboard';
import ConnectionsView from '@/components/mssql-api/connections';
import SchemaBrowser from '@/components/mssql-api/schema-browser';
import ApiEndpoints from '@/components/mssql-api/api-endpoints';
import ApiTester from '@/components/mssql-api/api-tester';
import ApiKeys from '@/components/mssql-api/api-keys';
import SqlQueryEditor from '@/components/mssql-api/sql-query';
import QueryHistory from '@/components/mssql-api/query-history';
import RequestLog from '@/components/mssql-api/request-log';
import DataExplorer from '@/components/mssql-api/data-explorer';
import CodeSnippets from '@/components/mssql-api/code-snippets';
import SettingsView from '@/components/mssql-api/settings';
import WebhooksView from '@/components/mssql-api/webhooks';
import RateLimitsView from '@/components/mssql-api/rate-limits';
import BackupView from '@/components/mssql-api/backup';
import PerformanceMonitor from '@/components/mssql-api/performance';
import ApiDiff from '@/components/mssql-api/api-diff';
import CommandPalette from '@/components/mssql-api/command-palette';
import NotificationCenter from '@/components/mssql-api/notifications';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  LayoutDashboard,
  Plug,
  Table2,
  Zap,
  Activity,
  Key,
  Terminal,
  Database,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  FileText,
  TableProperties,
  Code2,
  Settings,
  Webhook,
  ShieldCheck,
  HardDrive,
  History,
  Gauge,
  GitCompareArrows,
} from 'lucide-react';
import { useTheme } from 'next-themes';

const navItems: { view: ActiveView; label: string; icon: typeof LayoutDashboard; badge?: string }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { view: 'connections', label: 'Connections', icon: Plug },
  { view: 'schema', label: 'Schema Browser', icon: Table2 },
  { view: 'endpoints', label: 'API Endpoints', icon: Zap },
  { view: 'tester', label: 'API Tester', icon: Activity },
  { view: 'keys', label: 'API Keys', icon: Key },
  { view: 'query', label: 'SQL Query', icon: Terminal },
  { view: 'queryhistory', label: 'Query History', icon: History },
  { view: 'logs', label: 'Request Log', icon: FileText },
  { view: 'explorer', label: 'Data Explorer', icon: TableProperties },
  { view: 'snippets', label: 'Code Snippets', icon: Code2 },
  { view: 'webhooks', label: 'Webhooks', icon: Webhook },
  { view: 'ratelimits', label: 'Rate Limits', icon: ShieldCheck },
  { view: 'backup', label: 'Backup', icon: HardDrive },
  { view: 'performance', label: 'Performance', icon: Gauge },
  { view: 'diff', label: 'API Diff', icon: GitCompareArrows },
  { view: 'settings', label: 'Settings', icon: Settings },
];

export default function Home() {
  const {
    activeView,
    setActiveView,
    activeConnection,
    connections,
    setConnections,
    tables,
    setTables,
    apiKeys,
    setApiKeys,
    isLoading,
    setIsLoading,
    setActiveConnection,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [healthStatuses, setHealthStatuses] = useState<HealthStatus[]>([]);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [connRes, keysRes] = await Promise.all([
          fetch('/api/connections'),
          fetch('/api/keys'),
        ]);
        const connData = await connRes.json();
        const keysData = await keysRes.json();
        setConnections(connData);
        setApiKeys(keysData);
        if (connData.length > 0) {
          const active = connData.find((c: typeof connData[0]) => c.isActive) || connData[0];
          setActiveConnection(active);
          // Load schema for active connection
          try {
            const schemaRes = await fetch(`/api/schema/${active.id}`);
            const schemaData = await schemaRes.json();
            if (schemaRes.ok) setTables(schemaData.tables);
          } catch {
            // Schema load is optional
          }
        }
      } catch {
        // Silent fail on initial load
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Health check polling
  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/connections/health');
      if (res.ok) {
        const data: HealthStatus[] = await res.json();
        setHealthStatuses(data);
      }
    } catch {
      // Silent fail
    }
  }, []);

  useEffect(() => {
    if (connections.length === 0) return;

    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, [connections.length, fetchHealth]);

  // Get health status for active connection
  const getActiveHealth = (): HealthStatus | undefined => {
    if (!activeConnection) return undefined;
    return healthStatuses.find(h => h.id === activeConnection.id);
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard': return <Dashboard />;
      case 'connections': return <ConnectionsView />;
      case 'schema': return <SchemaBrowser />;
      case 'endpoints': return <ApiEndpoints />;
      case 'tester': return <ApiTester />;
      case 'keys': return <ApiKeys />;
      case 'query': return <SqlQueryEditor />;
      case 'queryhistory': return <QueryHistory />;
      case 'logs': return <RequestLog />;
      case 'explorer': return <DataExplorer />;
      case 'snippets': return <CodeSnippets />;
      case 'webhooks': return <WebhooksView />;
      case 'ratelimits': return <RateLimitsView />;
      case 'backup': return <BackupView />;
      case 'performance': return <PerformanceMonitor />;
      case 'diff': return <ApiDiff />;
      case 'settings': return <SettingsView />;
      default: return <Dashboard />;
    }
  };

  const activeHealth = getActiveHealth();

  return (
    <div className="flex h-screen overflow-hidden bg-background grain-overlay theme-smooth">
      {/* Floating background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <div className="bg-orb bg-orb-3" />

      {/* Loading bar */}
      <div className={`page-loading-bar ${isLoading ? '' : 'loading-complete'}`} />
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static z-50 h-full flex flex-col border-r sidebar-gradient sidebar-gradient-animated transition-all duration-300 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-14 border-b shrink-0">
          <div className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 p-1.5 text-white shrink-0">
            <Database className="h-5 w-5" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <h1 className="font-bold text-sm tracking-tight">MSSQL API</h1>
              <p className="text-[10px] text-muted-foreground">Platform</p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 hidden md:flex btn-press"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Active connection indicator with health */}
        {!sidebarCollapsed && activeConnection && (
          <div className="px-3 py-2">
            <div className="flex items-center gap-2 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-2.5 py-1.5">
              <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                activeHealth?.status === 'healthy'
                  ? 'health-dot-healthy'
                  : activeHealth?.status === 'unhealthy'
                    ? 'health-dot-unhealthy'
                    : 'health-dot-unknown'
              }`} />
              <span className="text-xs font-medium truncate text-emerald-700 dark:text-emerald-400">
                {activeConnection.name}
              </span>
              {activeHealth && activeHealth.status === 'healthy' && (
                <span className="text-[9px] text-emerald-600 dark:text-emerald-500 shrink-0 ml-auto">
                  {activeHealth.latency}ms
                </span>
              )}
            </div>
          </div>
        )}
        {sidebarCollapsed && activeConnection && (
          <div className="flex justify-center py-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={`h-2.5 w-2.5 rounded-full cursor-default ${
                  activeHealth?.status === 'healthy'
                    ? 'health-dot-healthy'
                    : activeHealth?.status === 'unhealthy'
                      ? 'health-dot-unhealthy'
                      : 'health-dot-unknown'
                }`} />
              </TooltipTrigger>
              <TooltipContent side="right">
                {activeConnection.name}
                {activeHealth && (' - ' + activeHealth.status + (activeHealth.latency ? ' (' + activeHealth.latency + 'ms)' : ''))}
              </TooltipContent>
            </Tooltip>
          </div>
        )}
        {!sidebarCollapsed && !activeConnection && connections.length === 0 && (
          <div className="px-3 py-2">
            <div className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5">
              <div className="h-2 w-2 rounded-full bg-muted-foreground/40" />
              <span className="text-xs text-muted-foreground">No connection</span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <ScrollArea className="flex-1 py-2">
          <nav className="space-y-0.5 px-2">
            {navItems.map((item) => {
              const isActive = activeView === item.view;
              return (
                <Tooltip key={item.view} delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => {
                        setActiveView(item.view);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors btn-press sidebar-nav-glow ${
                        isActive
                          ? 'active-glow text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-muted-foreground hover:text-accent-foreground'
                      }`}
                    >
                      <item.icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                      {!sidebarCollapsed && (
                        <span className="flex-1 text-left">{item.label}</span>
                      )}
                      {!sidebarCollapsed && (item.view === 'endpoints' && tables.length > 0 || item.view === 'logs') && (
                        <span className={`h-2 w-2 rounded-full shrink-0 ${item.view === 'endpoints' ? 'bg-emerald-400' : 'bg-teal-400'} pulse-dot-active`} />
                      )}
                      {!sidebarCollapsed && item.badge && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 h-5">
                          {item.badge}
                        </Badge>
                      )}
                    </button>
                  </TooltipTrigger>
                  {sidebarCollapsed && (
                    <TooltipContent side="right" className="flex items-center gap-4">
                      {item.label}
                      {item.badge && <Badge variant="secondary" className="text-[10px] px-1.5">{item.badge}</Badge>}
                    </TooltipContent>
                  )}
                </Tooltip>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Bottom actions */}
        <div className="sidebar-gradient-divider mx-2" />
        <div className="p-2 space-y-1 shrink-0">
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 h-8"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {!sidebarCollapsed && <span className="text-xs">
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </span>}
              </Button>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">Toggle Theme</TooltipContent>}
          </Tooltip>
          {!sidebarCollapsed && (
            <div className="flex justify-center pt-1">
              <span className="version-badge">v1.0.0</span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 h-14 px-4 border-b shrink-0 bg-background/80 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 md:hidden"
            onClick={() => setMobileMenuOpen(true)}
          >
            <LayoutDashboard className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-sm">
              {navItems.find((n) => n.view === activeView)?.label || 'Dashboard'}
            </h2>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="flex items-center gap-0.5 ml-1 opacity-60 hover:opacity-100 transition-opacity cursor-default"
                  onClick={() => {
                    // Trigger Cmd+K via synthetic event
                    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
                  }}
                >
                  <span className="kbd-badge">⌘</span>
                  <span className="kbd-badge">K</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                Search command palette
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <NotificationCenter />
            {activeConnection && (
              <Badge variant="outline" className="text-[10px] gap-1 hidden sm:flex">
                <div className={`h-1.5 w-1.5 rounded-full ${
                  activeHealth?.status === 'healthy'
                    ? 'health-dot-healthy'
                    : activeHealth?.status === 'unhealthy'
                      ? 'health-dot-unhealthy'
                      : 'health-dot-unknown'
                }`} />
                {activeConnection.database}
              </Badge>
            )}
            {tables.length > 0 && (
              <Badge variant="secondary" className="text-[10px] gap-1 hidden sm:flex">
                <Table2 className="h-3 w-3" />
                {tables.length} tables
              </Badge>
            )}
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-auto">
          <div key={activeView} className="view-transition p-4 md:p-6 max-w-7xl mx-auto">
            {renderView()}
          </div>
        </div>

        {/* Footer gradient separator */}
        <div className="footer-gradient-separator" />
        <footer className="px-4 py-2 shrink-0 bg-background/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>MSSQL API Platform — DreamFactory Alternative for MSSQL Server</span>
            <span className="hidden sm:inline">Auto-generated CRUD APIs</span>
          </div>
        </footer>
      </main>

      {/* Command Palette (Ctrl+K / ⌘K) */}
      <CommandPalette />
    </div>
  );
}
