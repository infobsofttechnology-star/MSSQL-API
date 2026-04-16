'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Database,
  Table2,
  Key,
  Plug,
  Zap,
  ArrowRight,
  Activity,
  Server,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  BarChart3,
  TrendingUp,
} from 'lucide-react';

export default function Dashboard() {
  const { connections, activeConnection, tables, apiKeys, setActiveView, loadConnections } = useAppStore();

  useEffect(() => {
    loadConnections();
  }, []);

  const totalTables = tables.length;
  const totalViews = tables.filter((t) => t.type === 'VIEW').length;
  const baseTables = totalTables - totalViews;
  const totalEndpoints = totalTables * 5; // 5 endpoints per table
  const totalKeys = apiKeys.length;

  const stats = [
    {
      label: 'Connections',
      value: connections.length,
      icon: Plug,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    {
      label: 'Tables',
      value: baseTables,
      icon: Table2,
      color: 'text-teal-600 dark:text-teal-400',
      bg: 'bg-teal-50 dark:bg-teal-900/30',
    },
    {
      label: 'Views',
      value: totalViews,
      icon: Database,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    {
      label: 'API Endpoints',
      value: totalEndpoints,
      icon: Zap,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-900/30',
    },
    {
      label: 'API Keys',
      value: totalKeys,
      icon: Key,
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-900/30',
    },
  ];

  const quickActions = [
    {
      label: 'New Connection',
      description: 'Connect to a MSSQL Server database',
      icon: Plug,
      view: 'connections' as const,
      variant: 'default' as const,
    },
    {
      label: 'Browse Schema',
      description: 'Explore tables, columns, and data types',
      icon: Table2,
      view: 'schema' as const,
      variant: 'outline' as const,
      disabled: !activeConnection,
    },
    {
      label: 'API Endpoints',
      description: 'View generated CRUD endpoints',
      icon: Zap,
      view: 'endpoints' as const,
      variant: 'outline' as const,
      disabled: !activeConnection,
    },
    {
      label: 'Test API',
      description: 'Interactive API endpoint testing',
      icon: Activity,
      view: 'tester' as const,
      variant: 'outline' as const,
      disabled: !activeConnection,
    },
    {
      label: 'SQL Query',
      description: 'Execute custom SQL queries',
      icon: Server,
      view: 'query' as const,
      variant: 'outline' as const,
      disabled: !activeConnection,
    },
    {
      label: 'API Keys',
      description: 'Manage API authentication keys',
      icon: Key,
      view: 'keys' as const,
      variant: 'outline' as const,
    },
  ];

  const gettingStartedSteps = [
    {
      label: 'Create a database connection',
      completed: connections.length > 0,
      view: 'connections' as const,
    },
    {
      label: 'Test your connection',
      completed: activeConnection !== null,
      view: 'connections' as const,
    },
    {
      label: 'Browse your database schema',
      completed: tables.length > 0,
      view: 'schema' as const,
    },
    {
      label: 'Explore generated API endpoints',
      completed: tables.length > 0 && activeConnection !== null,
      view: 'endpoints' as const,
    },
    {
      label: 'Create an API key for security',
      completed: apiKeys.length > 0,
      view: 'keys' as const,
    },
  ];

  const completedSteps = gettingStartedSteps.filter(s => s.completed).length;
  const allDone = completedSteps === gettingStartedSteps.length;

  // Analytics data
  const [analyticsData, setAnalyticsData] = useState<{
    totalRequests: number;
    requestsPerMethod: { method: string; count: number; avgDuration: number }[];
    topTables: { table: string; count: number }[];
    requestsOverTime: { date: string; total: number; GET: number; POST: number; PUT: number; DELETE: number }[];
    avgResponseTime: number;
    errorRate: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/logs/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.totalRequests > 0) setAnalyticsData(data);
      })
      .catch(() => {/* silent */});
  }, []);

  // Recent activity data
  const [recentActivity, setRecentActivity] = useState<{
    id: string;
    method: string;
    table: string;
    statusCode: number | null;
    duration: number;
    timestamp: string;
  }[]>([]);

  useEffect(() => {
    fetch('/api/activity/recent')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setRecentActivity(data);
      })
      .catch(() => {/* silent */});
  }, []);

  const formatRelativeTime = (dateStr: string): string => {
    const now = Date.now();
    const date = new Date(dateStr).getTime();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}min ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay}d ago`;
  };

  const methodColors: Record<string, string> = {
    GET: 'bg-emerald-500',
    POST: 'bg-amber-500',
    PUT: 'bg-teal-500',
    DELETE: 'bg-red-400',
  };

  const methodIconColors: Record<string, string> = {
    GET: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400',
    POST: 'bg-teal-50 dark:bg-teal-900/30',
    PUT: 'bg-amber-50 dark:bg-amber-900/30',
    DELETE: 'bg-rose-50 dark:bg-rose-900/30',
  };

  const maxMethodCount = analyticsData
    ? Math.max(...analyticsData.requestsPerMethod.map((m) => m.count), 1)
    : 1;

  const maxTableCount = analyticsData
    ? Math.max(...analyticsData.topTables.map((t) => t.count), 1)
    : 1;

  const maxDailyCount = analyticsData
    ? Math.max(...analyticsData.requestsOverTime.map((d) => d.total), 1)
    : 1;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-6 text-white overflow-hidden hero-pattern">
        {/* Animated mesh grid overlay */}
        <div className="absolute inset-0 hero-mesh-grid pointer-events-none" />
        {/* Decorative corner accent */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-white/10 to-transparent rounded-bl-full" />
        <div className="absolute bottom-0 left-1/2 w-64 h-32 bg-gradient-to-t from-black/10 to-transparent rounded-t-full translate-x-1/2" />

        <div className="relative">
          <div className="flex items-center gap-3 mb-3">
            <div className="rounded-lg bg-white/20 p-2 backdrop-blur-sm">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">MSSQL API Platform</h1>
              <p className="text-white/80 text-sm">Auto-generate full CRUD APIs for your MSSQL Server databases</p>
            </div>
          </div>
          {activeConnection ? (
            <div className="mt-4 flex items-center gap-2 bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm border border-white/10">
              <Activity className="h-4 w-4" />
              <span className="text-sm">
                Connected to <strong>{activeConnection.name}</strong> ({activeConnection.host}:{activeConnection.port})
              </span>
              <Badge className="bg-emerald-400/90 text-emerald-900 ml-2 backdrop-blur-sm">Active</Badge>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-3">
              <Button
                variant="secondary"
                className="gap-2 bg-white/90 text-emerald-800 hover:bg-white backdrop-blur-sm border border-white/20"
                onClick={() => setActiveView('connections')}
              >
                <Plug className="h-4 w-4" />
                Connect Your First Database
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Overview</h2>
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 card-enter-stagger">
          {stats.map((stat, idx) => (
            <Card key={stat.label} className="card-polish hover-lift stat-shimmer glass-card group rounded-xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 transition-transform duration-200 group-hover:scale-110 ${stat.bg}`}>
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold stat-value-animate" style={{ animationDelay: `${idx * 80}ms` }}>{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 card-enter-stagger">
          {quickActions.map((action) => (
            <Card
              key={action.label}
              className={`card-polish hover-lift cursor-pointer transition-all duration-200 ${
                action.disabled ? 'opacity-50 pointer-events-none' : 'hover:border-emerald-500/30'
              } rounded-xl`}
              onClick={() => !action.disabled && setActiveView(action.view)}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-lg bg-muted p-2.5 transition-transform duration-200 group-hover:scale-105">
                  <action.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-sm">{action.label}</h3>
                  <p className="text-xs text-muted-foreground">{action.description}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* API Analytics Charts */}
      {analyticsData && analyticsData.totalRequests > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-500" />
              API Analytics
            </h2>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-[10px] gap-1">
                <Clock className="h-3 w-3" />
                Avg {analyticsData.avgResponseTime}ms
              </Badge>
              {analyticsData.errorRate > 0 && (
                <Badge variant="outline" className="text-[10px] gap-1 text-red-500 border-red-200 dark:border-red-900/50">
                  {analyticsData.errorRate}% error rate
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px]">
                {analyticsData.totalRequests.toLocaleString()} total requests
              </Badge>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Request Methods Chart */}
            <Card className="card-polish">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  Request Methods
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="space-y-2.5">
                  {analyticsData.requestsPerMethod.map((m) => (
                    <div key={m.method} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-muted-foreground">{m.method}</span>
                        <span className="font-medium">{m.count.toLocaleString()}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full ${methodColors[m.method] || 'bg-emerald-500'} transition-all duration-700`}
                          style={{ width: `${(m.count / maxMethodCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Top Tables Chart */}
            <Card className="card-polish">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Table2 className="h-4 w-4 text-muted-foreground" />
                  Top Tables
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {analyticsData.topTables.map((t, idx) => (
                    <div key={t.table} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          <span className="text-[10px] text-muted-foreground w-4 text-right font-mono">{idx + 1}</span>
                          <span className="font-medium truncate max-w-[120px]" title={t.table}>{t.table}</span>
                        </span>
                        <span className="font-medium shrink-0">{t.count.toLocaleString()}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-teal-500 transition-all duration-700"
                          style={{ width: `${(t.count / maxTableCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {analyticsData.topTables.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No table data yet</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Requests Over Time Chart */}
            <Card className="card-polish">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  Last 7 Days
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="flex items-end gap-1.5 h-44">
                  {analyticsData.requestsOverTime.map((day) => {
                    const heightPercent = maxDailyCount > 0 ? (day.total / maxDailyCount) * 100 : 0;
                    const dateLabel = new Date(day.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' });
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {day.total > 0 ? day.total : ''}
                        </span>
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-emerald-600 to-teal-400 transition-all duration-700 min-h-[4px]"
                          style={{ height: `${Math.max(heightPercent, 3)}%` }}
                          title={`${day.date}: ${day.total} requests`}
                        />
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {dateLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Getting Started */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Getting Started</CardTitle>
              <CardDescription className="mt-1">
                {allDone
                  ? 'All set! You\'re ready to use the platform.'
                  : `${completedSteps} of ${gettingStartedSteps.length} steps completed`}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-32 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500 ease-out"
                  style={{ width: `${(completedSteps / gettingStartedSteps.length) * 100}%` }}
                />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                {Math.round((completedSteps / gettingStartedSteps.length) * 100)}%
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 stagger-children">
            {gettingStartedSteps.map((step, idx) => (
              <button
                key={idx}
                onClick={() => !step.completed && setActiveView(step.view)}
                disabled={step.completed}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-left transition-all duration-200 ${
                  step.completed
                    ? 'text-muted-foreground cursor-default'
                    : 'hover:bg-muted cursor-pointer group'
                }`}
              >
                {step.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/50 shrink-0 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors" />
                )}
                <span className={step.completed ? 'line-through' : ''}>{step.label}</span>
                {!step.completed && (
                  <ArrowRight className="h-3.5 w-3.5 ml-auto text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Recent Activity</CardTitle>
            {recentActivity.length > 0 && (
              <Badge variant="secondary" className="text-[10px] ml-auto">Live</Badge>
            )}
          </div>
          <CardDescription>Latest API requests on your platform</CardDescription>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/20 p-4 mb-3 empty-state-ring">
                <Activity className="h-8 w-8 text-emerald-500" />
              </div>
              <p className="text-sm text-muted-foreground">No activity yet</p>
              <p className="text-xs text-muted-foreground">API requests will appear here once you start using the platform</p>
            </div>
          ) : (
            <div className="space-y-2 stagger-children">
              {recentActivity.slice(0, 8).map((item) => {
                const isSuccess = item.statusCode !== null && item.statusCode >= 200 && item.statusCode < 400;
                return (
                  <div key={item.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-b-0">
                    <div className={`rounded-md px-2 py-1 shrink-0 method-badge method-badge-${item.method.toLowerCase()}`}>
                      {item.method}
                    </div>
                    <div className={`rounded-lg p-2 shrink-0 ${methodIconColors[item.method] || 'bg-muted'}`}>
                      {isSuccess ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{item.table}</p>
                      <p className="text-[11px] text-muted-foreground font-mono truncate">{item.path}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[11px] font-mono ${isSuccess ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {item.statusCode || '—'}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{item.duration}ms</span>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap w-14 text-right">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* How it works */}
      <Card className="card-polish rounded-xl">
        <CardHeader>
          <CardTitle className="text-base">How It Works</CardTitle>
          <CardDescription>Three simple steps to auto-generate your API</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { step: '1', title: 'Connect', desc: 'Enter your MSSQL Server connection details and test the connection' },
              { step: '2', title: 'Introspect', desc: 'The platform reads your database schema - tables, columns, types, and relationships' },
              { step: '3', title: 'API Ready', desc: 'Full CRUD API endpoints are automatically generated for every table' },
            ].map((item) => (
              <div key={item.step} className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm dark:bg-emerald-900/30 dark:text-emerald-400">
                  {item.step}
                </div>
                <div>
                  <h4 className="font-semibold text-sm">{item.title}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
