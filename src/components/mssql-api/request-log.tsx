'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  FileText,
  Trash2,
  RefreshCw,
  Clock,
  Zap,
  Filter,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

interface LogEntry {
  id: string;
  connectionId: string;
  table: string;
  method: string;
  path: string;
  statusCode: number | null;
  duration: number;
  requestIp: string | null;
  createdAt: string;
}

const getMethodColor = (method: string) => {
  switch (method) {
    case 'GET': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'POST': return 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400';
    case 'PUT': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    case 'PATCH': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
    case 'DELETE': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  }
};

const getStatusColor = (status: number | null) => {
  if (!status) return 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400';
  if (status >= 200 && status < 300) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
  if (status >= 400 && status < 500) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
  if (status >= 500) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  return 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400';
};

const getDurationColor = (duration: number) => {
  if (duration < 200) return 'text-emerald-600 dark:text-emerald-400';
  if (duration < 1000) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const formatTime = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export default function RequestLog() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [tableFilter, setTableFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '200');
      if (methodFilter !== 'all') params.set('method', methodFilter);
      if (tableFilter) params.set('table', tableFilter);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const res = await fetch(`/api/logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotal(data.total);
      }
    } catch {
      toast.error('Failed to load request logs');
    } finally {
      setLoading(false);
    }
  }, [methodFilter, tableFilter, fromDate, toDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const clearLogs = async () => {
    try {
      const res = await fetch('/api/logs', { method: 'DELETE' });
      if (res.ok) {
        setLogs([]);
        setTotal(0);
        toast.success('All logs cleared');
      }
    } catch {
      toast.error('Failed to clear logs');
    }
  };

  // Get unique tables from logs
  const uniqueTables = [...new Set(logs.map(l => l.table).filter(Boolean))].sort();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Request Log</h2>
          <p className="text-muted-foreground">
            Audit trail of all CRUD API requests
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm px-3 py-1 gap-1">
            <FileText className="h-3.5 w-3.5" />
            {total} entries
          </Badge>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={fetchLogs}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-red-600 hover:text-red-700"
            onClick={clearLogs}
            disabled={logs.length === 0}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Filters</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Filter request logs by method, table name, and date range
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Select value={methodFilter} onValueChange={setMethodFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="GET">GET</SelectItem>
                <SelectItem value="POST">POST</SelectItem>
                <SelectItem value="PUT">PUT</SelectItem>
                <SelectItem value="PATCH">PATCH</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
              </SelectContent>
            </Select>

            <div className="relative flex-1 min-w-[180px] max-w-[260px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Filter by table name..."
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                className="pl-8 h-9 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 w-[150px] text-sm"
                placeholder="From"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 w-[150px] text-sm"
                placeholder="To"
              />
            </div>

            {(methodFilter !== 'all' || tableFilter || fromDate || toDate) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 text-xs"
                onClick={() => {
                  setMethodFilter('all');
                  setTableFilter('');
                  setFromDate('');
                  setToDate('');
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Zap className="h-3.5 w-3.5" />
            Total Requests
          </div>
          <div className="text-xl font-bold">{total}</div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Clock className="h-3.5 w-3.5" />
            Avg Duration
          </div>
          <div className="text-xl font-bold">
            {logs.length > 0 ? `${Math.round(logs.reduce((a, l) => a + l.duration, 0) / logs.length)}ms` : '—'}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <FileText className="h-3.5 w-3.5" />
            Tables Accessed
          </div>
          <div className="text-xl font-bold">{uniqueTables.length}</div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Zap className="h-3.5 w-3.5" />
            Error Rate
          </div>
          <div className="text-xl font-bold">
            {logs.length > 0 ? `${Math.round(logs.filter(l => l.statusCode && l.statusCode >= 400).length / logs.length * 100)}%` : '—'}
          </div>
        </Card>
      </div>

      {/* Logs Table */}
      <Card className="rounded-xl">
        <CardContent className="p-0">
          <div className="max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                Loading logs...
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                <div className="rounded-full bg-muted p-4 mb-3 float-icon">
                  <FileText className="h-12 w-12 opacity-30" />
                </div>
                <h3 className="font-medium mb-1">No Request Logs</h3>
                <p className="text-sm">
                  Logs will appear here when CRUD API requests are made through the platform.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[70px]">Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Table</TableHead>
                    <TableHead className="hidden lg:table-cell">Path</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="hidden sm:table-cell">IP</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold ${getMethodColor(log.method)}`}>
                          {log.method}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusColor(log.statusCode)}`}>
                          {log.statusCode ?? '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
                          {log.table || '—'}
                        </code>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <code className="text-[11px] font-mono text-muted-foreground truncate max-w-[250px] inline-block align-bottom">
                          {log.path || '—'}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-mono font-medium ${getDurationColor(log.duration)}`}>
                          {log.duration >= 1000
                            ? `${(log.duration / 1000).toFixed(1)}s`
                            : `${log.duration}ms`}
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-xs text-muted-foreground font-mono">
                          {log.requestIp || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatTime(log.createdAt)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
