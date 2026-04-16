'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from './store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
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
  History,
  Trash2,
  RefreshCw,
  Play,
  Clock,
  Database,
  CheckCircle2,
  XCircle,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';

interface HistoryEntry {
  id: string;
  connectionId: string | null;
  query: string;
  resultCount: number | null;
  duration: number | null;
  status: string;
  createdAt: string;
  connection: { id: string; name: string } | null;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'success':
      return 'badge-emerald';
    case 'error':
      return 'badge-rose';
    default:
      return 'badge-amber';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'success':
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />;
    case 'error':
      return <XCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />;
    default:
      return <XCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />;
  }
};

const getDurationColor = (duration: number | null) => {
  if (!duration) return 'text-muted-foreground';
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

export default function QueryHistory() {
  const { connections, setActiveView, setReRunQuery } = useAppStore();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connectionFilter, setConnectionFilter] = useState<string>('all');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '50');
      if (connectionFilter !== 'all') params.set('connectionId', connectionFilter);

      const res = await fetch(`/api/query-history?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history);
        setTotal(data.total);
      }
    } catch {
      toast.error('Failed to load query history');
    } finally {
      setLoading(false);
    }
  }, [connectionFilter]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const clearHistory = async () => {
    try {
      const res = await fetch('/api/query-history', { method: 'DELETE' });
      if (res.ok) {
        setHistory([]);
        setTotal(0);
        toast.success('Query history cleared');
      }
    } catch {
      toast.error('Failed to clear history');
    }
  };

  const handleReRun = (query: string) => {
    setReRunQuery(query);
    setActiveView('query');
    toast.info('Query loaded in editor — press Run to execute');
  };

  // Get unique connections from history
  const uniqueConnections = connections.length > 0 ? connections : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Query History</h2>
          <p className="text-muted-foreground">
            Past SQL queries with results and timing
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm px-3 py-1 gap-1">
            <History className="h-3.5 w-3.5" />
            {total} queries
          </Badge>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={fetchHistory}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-red-600 hover:text-red-700"
            onClick={clearHistory}
            disabled={history.length === 0}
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
            <Terminal className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Filters</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Select value={connectionFilter} onValueChange={setConnectionFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All Connections" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Connections</SelectItem>
                {uniqueConnections.map((conn) => (
                  <SelectItem key={conn.id} value={conn.id}>
                    {conn.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {connectionFilter !== 'all' && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 text-xs"
                onClick={() => setConnectionFilter('all')}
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
            <Terminal className="h-3.5 w-3.5" />
            Total Queries
          </div>
          <div className="text-xl font-bold">{total}</div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Clock className="h-3.5 w-3.5" />
            Avg Duration
          </div>
          <div className="text-xl font-bold">
            {history.length > 0
              ? `${Math.round(history.reduce((a, h) => a + (h.duration || 0), 0) / history.length)}ms`
              : '—'}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Success Rate
          </div>
          <div className="text-xl font-bold">
            {history.length > 0
              ? `${Math.round(history.filter(h => h.status === 'success').length / history.length * 100)}%`
              : '—'}
          </div>
        </Card>
        <Card className="p-4 rounded-xl card-polish hover-lift">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
            <Database className="h-3.5 w-3.5" />
            Total Results
          </div>
          <div className="text-xl font-bold">
            {history.length > 0
              ? history.reduce((a, h) => a + (h.resultCount || 0), 0).toLocaleString()
              : '—'}
          </div>
        </Card>
      </div>

      {/* History Table */}
      <Card className="rounded-xl">
        <CardContent className="p-0">
          <div className="max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                Loading history...
              </div>
            ) : history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                <div className="rounded-full bg-muted p-4 mb-3 float-icon">
                  <History className="h-12 w-12 opacity-30" />
                </div>
                <h3 className="font-medium mb-1">No Query History</h3>
                <p className="text-sm">
                  Queries will appear here after you execute SQL in the Query Editor.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 gap-1.5"
                  onClick={() => setActiveView('query')}
                >
                  <Play className="h-3.5 w-3.5" />
                  Open SQL Query Editor
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[70px]">Status</TableHead>
                    <TableHead>Query</TableHead>
                    <TableHead className="hidden sm:table-cell">Connection</TableHead>
                    <TableHead className="hidden md:table-cell">Results</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="hidden lg:table-cell">Time</TableHead>
                    <TableHead className="w-[60px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((entry) => (
                    <TableRow key={entry.id} className="group">
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {getStatusIcon(entry.status)}
                          <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold ${getStatusBadge(entry.status)}`}>
                            {entry.status}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded max-w-[320px] inline-block align-bottom truncate" title={entry.query}>
                          {entry.query.length > 80 ? entry.query.slice(0, 80) + '...' : entry.query}
                        </code>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {entry.connection?.name || '—'}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-xs font-mono">
                          {entry.resultCount !== null ? entry.resultCount.toLocaleString() : '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-mono font-medium ${getDurationColor(entry.duration)}`}>
                          {entry.duration !== null
                            ? entry.duration >= 1000
                              ? `${(entry.duration / 1000).toFixed(1)}s`
                              : `${entry.duration}ms`
                            : '—'}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatTime(entry.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleReRun(entry.query)}
                          title="Re-run this query"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </Button>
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
