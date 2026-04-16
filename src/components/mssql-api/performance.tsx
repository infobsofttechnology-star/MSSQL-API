'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Activity,
  RefreshCw,
  Clock,
  AlertTriangle,
  Zap,
  BarChart3,
  Gauge,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { toast } from 'sonner';

interface PerformanceData {
  totalRequests: number;
  avgResponseTime: number;
  errorRate: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  statusDistribution: { '2xx': number; '3xx': number; '4xx': number; '5xx': number };
  requestVolumeOverTime: { hour: string; label: string; count: number; errors: number }[];
  slowestEndpoints: { path: string; method: string; avgDuration: number; count: number }[];
  methodDistribution: { method: string; count: number }[];
}

function getDurationColor(duration: number): string {
  if (duration < 200) return 'bg-emerald-500 dark:bg-emerald-400';
  if (duration < 500) return 'bg-teal-500 dark:bg-teal-400';
  if (duration < 1000) return 'bg-amber-500 dark:bg-amber-400';
  return 'bg-rose-500 dark:bg-rose-400';
}

function getDurationTextColor(duration: number): string {
  if (duration < 200) return 'text-emerald-600 dark:text-emerald-400';
  if (duration < 500) return 'text-teal-600 dark:text-teal-400';
  if (duration < 1000) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function formatDuration(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${ms}ms`;
}

export default function PerformanceMonitor() {
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/logs/performance');
      if (res.ok) {
        const perfData = await res.json();
        setData(perfData);
      }
    } catch {
      toast.error('Failed to load performance data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">API Performance</h2>
            <p className="text-muted-foreground">Monitor API metrics and response times</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-24 rounded-xl" />
          ))}
        </div>
        <div className="skeleton-shimmer h-64 rounded-xl" />
        <div className="grid md:grid-cols-2 gap-4">
          <div className="skeleton-shimmer h-64 rounded-xl" />
          <div className="skeleton-shimmer h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data || data.totalRequests === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">API Performance</h2>
            <p className="text-muted-foreground">Monitor API metrics and response times</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/20 p-16 text-center bg-muted/20 card-blur">
          <div className="rounded-2xl bg-muted p-5 mb-5 float-icon">
            <Gauge className="h-12 w-12 text-muted-foreground/40" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Performance Data</h3>
          <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
            Performance metrics will appear here once API requests are made. Start using the API Tester
            or make some CRUD requests to generate data.
          </p>
          <Button variant="outline" onClick={fetchPerformance} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>
    );
  }

  const maxVolume = Math.max(...data.requestVolumeOverTime.map((h) => h.count), 1);
  const totalStatus = data.statusDistribution['2xx'] + data.statusDistribution['3xx'] +
    data.statusDistribution['4xx'] + data.statusDistribution['5xx'];
  const maxMethodCount = Math.max(...data.methodDistribution.map((m) => m.count), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">API Performance</h2>
          <p className="text-muted-foreground">Monitor API metrics and response times</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchPerformance} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <BarChart3 className="h-3.5 w-3.5" />
            Total Requests
          </div>
          <div className="text-xl font-bold stat-value-animate">{data.totalRequests.toLocaleString()}</div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Clock className="h-3.5 w-3.5" />
            Avg Response
          </div>
          <div className={`text-xl font-bold stat-value-animate ${getDurationTextColor(data.avgResponseTime)}`}>
            {formatDuration(data.avgResponseTime)}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Gauge className="h-3.5 w-3.5" />
            P95 Response
          </div>
          <div className={`text-xl font-bold stat-value-animate ${getDurationTextColor(data.p95ResponseTime)}`}>
            {formatDuration(data.p95ResponseTime)}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Gauge className="h-3.5 w-3.5" />
            P99 Response
          </div>
          <div className={`text-xl font-bold stat-value-animate ${getDurationTextColor(data.p99ResponseTime)}`}>
            {formatDuration(data.p99ResponseTime)}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            Error Rate
          </div>
          <div className={`text-xl font-bold stat-value-animate ${
            data.errorRate < 5 ? 'text-emerald-600 dark:text-emerald-400' :
            data.errorRate < 15 ? 'text-amber-600 dark:text-amber-400' :
            'text-rose-600 dark:text-rose-400'
          }`}>
            {data.errorRate}%
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <TrendingUp className="h-3.5 w-3.5" />
            Requests/hr
          </div>
          <div className="text-xl font-bold stat-value-animate">
            {data.requestVolumeOverTime.length > 0
              ? Math.round(data.totalRequests / 24)
              : 0}
          </div>
        </Card>
      </div>

      {/* Request Volume Over Time (24h) */}
      <Card className="rounded-xl card-polish">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-base">Request Volume (Last 24 Hours)</CardTitle>
          </div>
          <CardDescription>Requests grouped by hour with error overlay</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-[2px] h-40">
            {data.requestVolumeOverTime.map((hour, idx) => {
              const height = maxVolume > 0 ? (hour.count / maxVolume) * 100 : 0;
              const errorHeight = maxVolume > 0 ? (hour.errors / maxVolume) * 100 : 0;
              return (
                <div
                  key={hour.hour}
                  className="flex-1 flex flex-col justify-end items-center group relative min-w-[4px]"
                  title={`${hour.label}: ${hour.count} requests, ${hour.errors} errors`}
                >
                  {/* Error bar (on top of normal bar) */}
                  {hour.errors > 0 && (
                    <div
                      className="w-full rounded-t bg-rose-500/70 dark:bg-rose-400/70 absolute bottom-0 transition-all duration-500"
                      style={{ height: `${errorHeight}%` }}
                    />
                  )}
                  {/* Main bar */}
                  <div
                    className={`w-full rounded-t transition-all duration-500 ${
                      height > 0 ? getDurationColor(data.avgResponseTime) : 'bg-muted'
                    }`}
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                  {/* Hover tooltip */}
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground border rounded px-1.5 py-0.5 text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10 shadow-md">
                    {hour.count}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Time labels */}
          <div className="flex justify-between mt-2 px-0">
            <span className="text-[10px] text-muted-foreground">
              {data.requestVolumeOverTime[0]?.label || ''}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {data.requestVolumeOverTime[Math.floor(data.requestVolumeOverTime.length / 2)]?.label || ''}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {data.requestVolumeOverTime[data.requestVolumeOverTime.length - 1]?.label || ''}
            </span>
          </div>
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
              <span className="text-[10px] text-muted-foreground">Successful</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-rose-500 dark:bg-rose-400" />
              <span className="text-[10px] text-muted-foreground">Errors</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Status Code Distribution */}
        <Card className="rounded-xl card-polish">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <CardTitle className="text-base">Status Code Distribution</CardTitle>
            </div>
            <CardDescription>HTTP response status code breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: '2xx Success', count: data.statusDistribution['2xx'], color: 'bg-emerald-500 dark:bg-emerald-400', textColor: 'text-emerald-600 dark:text-emerald-400' },
                { label: '3xx Redirect', count: data.statusDistribution['3xx'], color: 'bg-teal-500 dark:bg-teal-400', textColor: 'text-teal-600 dark:text-teal-400' },
                { label: '4xx Client Error', count: data.statusDistribution['4xx'], color: 'bg-amber-500 dark:bg-amber-400', textColor: 'text-amber-600 dark:text-amber-400' },
                { label: '5xx Server Error', count: data.statusDistribution['5xx'], color: 'bg-rose-500 dark:bg-rose-400', textColor: 'text-rose-600 dark:text-rose-400' },
              ].map((status) => {
                const pct = totalStatus > 0 ? ((status.count / totalStatus) * 100).toFixed(1) : '0';
                const barWidth = totalStatus > 0 ? (status.count / totalStatus) * 100 : 0;
                return (
                  <div key={status.label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">{status.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">{status.count}</span>
                        <span className={`text-xs font-semibold ${status.textColor}`}>{pct}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${status.color}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Visual bar chart */}
            <div className="flex items-end gap-1 h-24 mt-4 pt-4 border-t">
              {[
                { count: data.statusDistribution['2xx'], color: 'bg-emerald-500 dark:bg-emerald-400', label: '2xx' },
                { count: data.statusDistribution['3xx'], color: 'bg-teal-500 dark:bg-teal-400', label: '3xx' },
                { count: data.statusDistribution['4xx'], color: 'bg-amber-500 dark:bg-amber-400', label: '4xx' },
                { count: data.statusDistribution['5xx'], color: 'bg-rose-500 dark:bg-rose-400', label: '5xx' },
              ].map((status) => {
                const max = Math.max(data.statusDistribution['2xx'], data.statusDistribution['3xx'], data.statusDistribution['4xx'], data.statusDistribution['5xx'], 1);
                const height = (status.count / max) * 100;
                return (
                  <div key={status.label} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-mono text-muted-foreground">{status.count}</span>
                    <div className="w-full flex justify-center" style={{ height: '60px' }}>
                      <div
                        className={`w-8 rounded-t-md transition-all duration-700 ${status.color}`}
                        style={{ height: `${Math.max(height, 4)}%`, marginTop: 'auto' }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold">{status.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Slowest Endpoints */}
        <Card className="rounded-xl card-polish">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <CardTitle className="text-base">Slowest Endpoints</CardTitle>
            </div>
            <CardDescription>Top 5 endpoints by average response time</CardDescription>
          </CardHeader>
          <CardContent>
            {data.slowestEndpoints.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Not enough data yet</p>
                <p className="text-xs mt-1">Endpoints need at least 2 requests to be ranked</p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.slowestEndpoints.map((ep, idx) => {
                  const maxDuration = data.slowestEndpoints[0]?.avgDuration || 1;
                  const barWidth = (ep.avgDuration / maxDuration) * 100;
                  return (
                    <div key={`${ep.method}-${ep.path}-${idx}`} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`inline-flex items-center justify-center min-w-[40px] px-1.5 py-0.5 text-[10px] font-bold rounded font-mono ${
                            ep.method === 'GET' ? 'method-badge-get' :
                            ep.method === 'POST' ? 'method-badge-post' :
                            ep.method === 'PUT' ? 'method-badge-put' :
                            ep.method === 'DELETE' ? 'method-badge-delete' :
                            'method-badge-patch'
                          }`}>
                            {ep.method}
                          </span>
                          <span className="text-xs font-mono truncate" title={ep.path}>
                            {ep.path}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-muted-foreground">×{ep.count}</span>
                          <span className={`text-xs font-bold font-mono ${getDurationTextColor(ep.avgDuration)}`}>
                            {formatDuration(ep.avgDuration)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${getDurationColor(ep.avgDuration)}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Method Distribution */}
            {data.methodDistribution.length > 0 && (
              <div className="mt-6 pt-4 border-t">
                <h4 className="text-xs font-semibold text-muted-foreground mb-3">Method Distribution</h4>
                <div className="flex gap-1 h-6 rounded-md overflow-hidden">
                  {data.methodDistribution.map((m) => {
                    const width = (m.count / totalStatus) * 100;
                    return (
                      <div
                        key={m.method}
                        className={`relative flex items-center justify-center transition-all duration-700 ${
                          m.method === 'GET' ? 'bg-emerald-500/80 dark:bg-emerald-400/80' :
                          m.method === 'POST' ? 'bg-teal-500/80 dark:bg-teal-400/80' :
                          m.method === 'PUT' ? 'bg-amber-500/80 dark:bg-amber-400/80' :
                          m.method === 'DELETE' ? 'bg-rose-500/80 dark:bg-rose-400/80' :
                          'bg-stone-500/80 dark:bg-stone-400/80'
                        }`}
                        style={{ width: `${width}%` }}
                        title={`${m.method}: ${m.count}`}
                      >
                        {width > 12 && (
                          <span className="text-[9px] font-bold text-white font-mono">{m.method}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-3 mt-2">
                  {data.methodDistribution.map((m) => (
                    <div key={m.method} className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-bold font-mono ${
                        m.method === 'GET' ? 'text-emerald-600 dark:text-emerald-400' :
                        m.method === 'POST' ? 'text-teal-600 dark:text-teal-400' :
                        m.method === 'PUT' ? 'text-amber-600 dark:text-amber-400' :
                        m.method === 'DELETE' ? 'text-rose-600 dark:text-rose-400' :
                        'text-stone-600 dark:text-stone-400'
                      }`}>
                        {m.method}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{m.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Performance Summary */}
      <Card className="rounded-xl card-polish">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-base">Performance Summary</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
                Response Time Targets
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs">Average</span>
                  <span className={`text-xs font-mono font-bold ${getDurationTextColor(data.avgResponseTime)}`}>
                    {formatDuration(data.avgResponseTime)}
                  </span>
                </div>
                <div className="h-1 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${getDurationColor(data.avgResponseTime)}`}
                    style={{ width: `${Math.min((data.avgResponseTime / 2000) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">P95</span>
                  <span className={`text-xs font-mono font-bold ${getDurationTextColor(data.p95ResponseTime)}`}>
                    {formatDuration(data.p95ResponseTime)}
                  </span>
                </div>
                <div className="h-1 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${getDurationColor(data.p95ResponseTime)}`}
                    style={{ width: `${Math.min((data.p95ResponseTime / 2000) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">P99</span>
                  <span className={`text-xs font-mono font-bold ${getDurationTextColor(data.p99ResponseTime)}`}>
                    {formatDuration(data.p99ResponseTime)}
                  </span>
                </div>
                <div className="h-1 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${getDurationColor(data.p99ResponseTime)}`}
                    style={{ width: `${Math.min((data.p99ResponseTime / 2000) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Activity className="h-3.5 w-3.5 text-teal-500" />
                Error Analysis
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs">Error Rate</span>
                  <span className={`text-xs font-bold ${
                    data.errorRate < 5 ? 'text-emerald-600 dark:text-emerald-400' :
                    data.errorRate < 15 ? 'text-amber-600 dark:text-amber-400' :
                    'text-rose-600 dark:text-rose-400'
                  }`}>
                    {data.errorRate}%
                  </span>
                </div>
                <div className="h-1 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      data.errorRate < 5 ? 'bg-emerald-500 dark:bg-emerald-400' :
                      data.errorRate < 15 ? 'bg-amber-500 dark:bg-amber-400' :
                      'bg-rose-500 dark:bg-rose-400'
                    }`}
                    style={{ width: `${Math.min(data.errorRate, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">4xx Errors</span>
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                    {data.statusDistribution['4xx']}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">5xx Errors</span>
                  <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                    {data.statusDistribution['5xx']}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">Success Rate</span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {(100 - data.errorRate).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BarChart3 className="h-3.5 w-3.5 text-emerald-500" />
                Traffic Stats
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs">Total Requests</span>
                  <span className="text-xs font-mono font-bold">{data.totalRequests.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">Avg per Hour</span>
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {Math.round(data.totalRequests / 24)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">Peak Hour</span>
                  <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
                    {(() => {
                      const peak = data.requestVolumeOverTime.reduce((max, h) => h.count > max.count ? h : max, data.requestVolumeOverTime[0]);
                      return peak ? peak.label : 'N/A';
                    })()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">Methods Used</span>
                  <span className="text-xs font-mono font-bold">
                    {data.methodDistribution.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs">Endpoints</span>
                  <span className="text-xs font-mono font-bold">
                    {data.slowestEndpoints.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
