'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from './store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Play,
  Loader2,
  Copy,
  Check,
  Database,
  Terminal,
  AlertTriangle,
  Clock,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import QueryTemplates from './query-templates';

export default function SqlQueryEditor() {
  const { activeConnection, setActiveView, reRunQuery, setReRunQuery } = useAppStore();
  const [query, setQuery] = useState('SELECT TOP 100 * FROM');
  const [result, setResult] = useState<{
    success: boolean;
    data?: Record<string, unknown>[];
    columns?: string[];
    error?: string;
    rowCount?: number;
    duration: number;
  } | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  // Handle re-run query from history
  useEffect(() => {
    if (reRunQuery) {
      setQuery(reRunQuery);
      setReRunQuery(null);
    }
  }, [reRunQuery, setReRunQuery]);

  const runQuery = async () => {
    if (!activeConnection) {
      toast.error('No active connection');
      return;
    }
    if (!query.trim()) {
      toast.error('Please enter a query');
      return;
    }

    setIsRunning(true);
    const startTime = Date.now();
    try {
      const res = await fetch(`/api/query/${activeConnection.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      const duration = Date.now() - startTime;

      if (!res.ok) {
        setResult({ success: false, error: data.error, duration });
        toast.error(data.error || 'Query failed');
        // Save failed query to history (fire-and-forget)
        fetch('/api/query-history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            connectionId: activeConnection.id,
            query,
            resultCount: null,
            duration,
            status: 'error',
          }),
        }).catch(() => {});
      } else {
        setResult({
          success: true,
          data: data.data,
          columns: data.columns,
          rowCount: data.rowCount,
          duration,
        });
        toast.success(`Query returned ${data.rowCount} rows in ${duration}ms`);
        // Save successful query to history (fire-and-forget)
        fetch('/api/query-history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            connectionId: activeConnection.id,
            query,
            resultCount: data.rowCount ?? null,
            duration,
            status: 'success',
          }),
        }).catch(() => {});
      }
    } catch {
      const duration = Date.now() - startTime;
      setResult({ success: false, error: 'Failed to execute query', duration });
      toast.error('Failed to execute query');
      // Save failed query to history (fire-and-forget)
      if (activeConnection) {
        fetch('/api/query-history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            connectionId: activeConnection.id,
            query,
            resultCount: null,
            duration,
            status: 'error',
          }),
        }).catch(() => {});
      }
    } finally {
      setIsRunning(false);
    }
  };

  const copyResult = () => {
    if (result?.data) {
      navigator.clipboard.writeText(JSON.stringify(result.data, null, 2));
      setCopied(true);
      toast.success('Result copied');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!activeConnection) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="rounded-2xl bg-muted p-5 mb-5">
          <Terminal className="h-12 w-12 text-muted-foreground/40" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Active Connection</h3>
        <p className="text-muted-foreground text-sm mb-4">Connect to a database to run SQL queries</p>
        <Button onClick={() => setActiveView('connections')}>Go to Connections</Button>
      </div>
    );
  }

  const sampleQueries = [
    'SELECT TOP 100 * FROM YourTable',
    'SELECT name, type_desc FROM sys.tables ORDER BY name',
    'SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = \'YourTable\'',
    'SELECT COUNT(*) as TotalCount FROM YourTable',
    'EXEC sp_spaceused',
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">SQL Query Editor</h2>
          <p className="text-muted-foreground">
            Execute read-only SQL queries on {activeConnection.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs gap-1">
            <Database className="h-3 w-3" />
            {activeConnection.database}
          </Badge>
        </div>
      </div>

      <div className="flex gap-4">
        {/* Templates Panel */}
        {showTemplates && (
          <div className="hidden lg:block w-72 shrink-0 rounded-xl border bg-card overflow-hidden card-polish">
            <QueryTemplates
              onSelectTemplate={(templateQuery) => setQuery(templateQuery)}
              currentQuery={query}
            />
          </div>
        )}

        {/* Main Editor Area */}
        <div className="flex-1 min-w-0 space-y-4">
          <Card className="card-polish rounded-xl">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Terminal className="h-4 w-4" />
                    Query
                  </CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3 text-amber-500" />
                    Only SELECT, EXEC, and CTE (WITH) queries are allowed
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs gap-1.5 lg:hidden"
                    onClick={() => setShowTemplates(!showTemplates)}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Templates
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs gap-1.5 hidden lg:flex"
                    onClick={() => setShowTemplates(!showTemplates)}
                  >
                    {showTemplates ? (
                      <PanelLeftClose className="h-3.5 w-3.5" />
                    ) : (
                      <PanelLeftOpen className="h-3.5 w-3.5" />
                    )}
                    Templates
                  </Button>
                  <Button onClick={runQuery} disabled={isRunning} className="gap-2">
                    {isRunning ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    Run Query
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="font-mono text-sm min-h-[120px] resize-y"
                placeholder="Enter your SQL query here..."
                onKeyDown={(e) => {
                  if (e.ctrlKey && e.key === 'Enter') {
                    e.preventDefault();
                    runQuery();
                  }
                }}
              />
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5 flex-wrap">
                  {sampleQueries.map((sq, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      size="sm"
                      className="h-6 text-[10px] font-mono px-2"
                      onClick={() => setQuery(sq)}
                    >
                      {sq.length > 40 ? sq.slice(0, 40) + '...' : sq}
                    </Button>
                  ))}
                </div>
                <span className="text-[10px] text-muted-foreground">Ctrl+Enter to run</span>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          {result && (
            <Card className="card-polish rounded-xl">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-base">
                      {result.success ? 'Results' : 'Error'}
                    </CardTitle>
                    {result.success && result.rowCount !== undefined && (
                      <Badge variant="secondary">{result.rowCount} rows</Badge>
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {result.duration}ms
                    </span>
                  </div>
                  {result.success && (
                    <Button variant="ghost" size="sm" onClick={copyResult} className="h-7 text-xs gap-1">
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      Copy JSON
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {result.success && result.data && result.columns ? (
                  <div className="overflow-auto max-h-[400px] rounded-md border">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-muted">
                        <tr>
                          {result.columns.map((col) => (
                            <th key={col} className="px-3 py-2 text-left font-semibold border-b whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.data.map((row, idx) => (
                          <tr key={idx} className="border-b last:border-0 hover:bg-muted/30">
                            {result.columns!.map((col) => (
                              <td key={col} className="px-3 py-1.5 font-mono whitespace-nowrap max-w-[300px] truncate">
                                {row[col] === null ? (
                                  <span className="text-muted-foreground italic">NULL</span>
                                ) : (
                                  String(row[col])
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {result.data.length === 0 && (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        No rows returned
                      </div>
                    )}
                  </div>
                ) : result.error ? (
                  <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4">
                    <p className="text-sm text-destructive font-mono">{result.error}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Mobile Templates Dialog */}
      {showTemplates && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowTemplates(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[70vh] bg-background rounded-t-2xl border overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-semibold text-sm">Query Templates</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setShowTemplates(false)}
              >
                Close
              </Button>
            </div>
            <div className="max-h-[calc(70vh-56px)] overflow-auto">
              <QueryTemplates
                onSelectTemplate={(templateQuery) => {
                  setQuery(templateQuery);
                  setShowTemplates(false);
                }}
                currentQuery={query}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
