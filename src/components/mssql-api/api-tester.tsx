'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppStore, type TableSchema } from './store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Send,
  Loader2,
  Play,
  Clock,
  Copy,
  Table2,
  Code,
  Zap,
  ChevronDown,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';

interface HistoryEntry {
  id: string;
  method: string;
  url: string;
  body: string;
  status: number;
  duration: number;
  responseSnippet: string;
  timestamp: number;
}

const HISTORY_KEY = 'mssql-api-tester-history';
const MAX_HISTORY = 50;

function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    // ignore
  }
}

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}min ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export default function ApiTester() {
  const { activeConnection, tables, setActiveView } = useAppStore();
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [selectedTable, setSelectedTable] = useState('');
  const [recordId, setRecordId] = useState('');
  const [requestBody, setRequestBody] = useState('');
  const [queryParams, setQueryParams] = useState('');
  const [response, setResponse] = useState<{ status: number; data: string; duration: number } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('body');

  // Load history from localStorage on mount
  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  // Periodically update relative time display
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const getMethodColor = (m: string) => {
    switch (m) {
      case 'GET': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'POST': return 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400';
      case 'PUT': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'DELETE': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const buildUrl = () => {
    if (!activeConnection || !selectedTable) return '';
    const table = tables.find((t) => t.name === selectedTable);
    const tableSchema = table?.schema || 'dbo';
    let url = `/api/crud/${activeConnection.id}/${selectedTable}`;
    const params = new URLSearchParams();
    if (tableSchema !== 'dbo') params.set('schema', tableSchema);
    if (method === 'GET' && recordId) params.set('id', recordId);
    if (method === 'DELETE' && recordId) params.set('id', recordId);
    if (queryParams) {
      queryParams.split('&').forEach((pair) => {
        const [key, value] = pair.split('=');
        if (key && value) params.set(key, value);
      });
    }
    const paramStr = params.toString();
    return paramStr ? `${url}?${paramStr}` : url;
  };

  const sendRequest = async () => {
    if (!activeConnection || !selectedTable) {
      toast.error('Please select a connection and table');
      return;
    }

    setIsSending(true);
    const startTime = Date.now();
    try {
      const url = buildUrl();
      const options: RequestInit = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };

      if (method === 'POST' || method === 'PUT') {
        options.body = requestBody || '{}';
      }

      const res = await fetch(url, options);
      const data = await res.json();
      const duration = Date.now() - startTime;
      const responseStr = JSON.stringify(data, null, 2);

      setResponse({
        status: res.status,
        data: responseStr,
        duration,
      });

      // Save to history (with localStorage persistence)
      const entry: HistoryEntry = {
        id: crypto.randomUUID(),
        method,
        url,
        body: requestBody || '',
        status: res.status,
        duration,
        responseSnippet: responseStr.substring(0, 300),
        timestamp: Date.now(),
      };

      setHistory((prev) => {
        const updated = [entry, ...prev].slice(0, MAX_HISTORY);
        saveHistory(updated);
        return updated;
      });

      if (res.ok) {
        toast.success(`Request succeeded (${res.status})`);
      } else {
        toast.error(`Request failed: ${data.error || res.status}`);
      }
    } catch {
      const duration = Date.now() - startTime;
      const errorData = JSON.stringify({ error: 'Network error or request failed' }, null, 2);

      setResponse({
        status: 0,
        data: errorData,
        duration,
      });

      const entry: HistoryEntry = {
        id: crypto.randomUUID(),
        method,
        url: buildUrl(),
        body: requestBody || '',
        status: 0,
        duration,
        responseSnippet: 'Network error',
        timestamp: Date.now(),
      };

      setHistory((prev) => {
        const updated = [entry, ...prev].slice(0, MAX_HISTORY);
        saveHistory(updated);
        return updated;
      });
      toast.error('Request failed');
    } finally {
      setIsSending(false);
    }
  };

  const copyResponse = () => {
    if (response?.data) {
      navigator.clipboard.writeText(response.data);
      toast.success('Response copied');
    }
  };

  const loadTable = (tableName: string) => {
    setSelectedTable(tableName);
    setRequestBody('');
    setRecordId('');
    const table = tables.find((t) => t.name === tableName);
    if (table) {
      if (method === 'POST' || method === 'PUT') {
        const body: Record<string, unknown> = {};
        table.columns
          .filter((c) => !c.isIdentity)
          .forEach((c) => {
            if (c.isPrimaryKey && method === 'POST') return;
            body[c.name] = getDefaultValue(c.dataType, c.isNullable);
          });
        if (method === 'PUT') {
          setRequestBody(JSON.stringify({ id: 1, data: body }, null, 2));
        } else {
          setRequestBody(JSON.stringify(body, null, 2));
        }
      }
    }
  };

  const getDefaultValue = (dataType: string, isNullable: boolean) => {
    if (isNullable) return null;
    const numericTypes = ['int', 'bigint', 'smallint', 'tinyint', 'decimal', 'numeric', 'float', 'real', 'money', 'smallmoney'];
    const booleanType = 'bit';
    if (numericTypes.includes(dataType)) return 0;
    if (booleanType === dataType) return 0;
    if (['datetime', 'datetime2', 'smalldatetime', 'date'].includes(dataType)) return '2024-01-01T00:00:00';
    if (['time'].includes(dataType)) return '00:00:00';
    return 'value';
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'text-emerald-600 dark:text-emerald-400';
    if (status >= 400) return 'text-red-600 dark:text-red-400';
    return 'text-amber-600 dark:text-amber-400';
  };

  const restoreFromHistory = useCallback((entry: HistoryEntry) => {
    if (entry.method === 'GET' || entry.method === 'DELETE' || entry.method === 'POST' || entry.method === 'PUT') {
      setMethod(entry.method as typeof method);
    }
    setRequestBody(entry.body);

    // Try to extract table name from URL
    const match = entry.url.match(/\/api\/crud\/[^/]+\/([^?]+)/);
    if (match) {
      setSelectedTable(match[1]);
    }

    toast.success('Restored from history');
  }, []);

  const clearHistory = () => {
    setHistory([]);
    saveHistory([]);
    toast.success('History cleared');
  };

  if (!activeConnection) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-5 empty-state-ring">
          <Zap className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Active Connection</h3>
        <p className="text-muted-foreground text-sm mb-4">Connect to a database to test API endpoints</p>
        <Button onClick={() => setActiveView('connections')}>Go to Connections</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">API Tester</h2>
          <p className="text-muted-foreground">Test your auto-generated CRUD API endpoints</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Request Builder */}
        <Card className={`card-polish rounded-xl ${isSending ? 'sending-pulse' : ''}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="h-4 w-4" />
              Request
            </CardTitle>
            <CardDescription>Build and send API requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Method + Table selection */}
            <div className="flex gap-2">
              <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">
                    <span className="flex items-center gap-2">
                      <Badge className={`${getMethodColor('GET')} text-[10px] px-1.5 py-0`}>GET</Badge>
                      Get
                    </span>
                  </SelectItem>
                  <SelectItem value="POST">
                    <span className="flex items-center gap-2">
                      <Badge className={`${getMethodColor('POST')} text-[10px] px-1.5 py-0`}>POST</Badge>
                      Create
                    </span>
                  </SelectItem>
                  <SelectItem value="PUT">
                    <span className="flex items-center gap-2">
                      <Badge className={`${getMethodColor('PUT')} text-[10px] px-1.5 py-0`}>PUT</Badge>
                      Update
                    </span>
                  </SelectItem>
                  <SelectItem value="DELETE">
                    <span className="flex items-center gap-2">
                      <Badge className={`${getMethodColor('DELETE')} text-[10px] px-1.5 py-0`}>DELETE</Badge>
                      Delete
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedTable} onValueChange={loadTable}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select a table..." />
                </SelectTrigger>
                <SelectContent>
                  {tables.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      <span className="flex items-center gap-2">
                        <Table2 className="h-3.5 w-3.5 text-muted-foreground" />
                        {t.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* URL display */}
            <div className="rounded-md border bg-muted/50 px-3 py-2">
              <div className="flex items-center gap-2">
                <Badge className={`${getMethodColor(method)} text-[10px] px-1.5`}>{method}</Badge>
                <code className="text-xs font-mono truncate text-muted-foreground">
                  {buildUrl() || '/api/crud/...'}
                </code>
              </div>
            </div>

            {/* Tabs for body/params */}
            {(method === 'POST' || method === 'PUT' || method === 'GET' || method === 'DELETE') && (
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="h-8">
                  <TabsTrigger value="body" className="text-xs px-3 h-6" disabled={method === 'GET' || method === 'DELETE'}>
                    Body
                  </TabsTrigger>
                  <TabsTrigger value="params" className="text-xs px-3 h-6">
                    Params
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="body" className="mt-2">
                  {(method === 'POST' || method === 'PUT') && (
                    <Textarea
                      placeholder='{"column_name": "value"}'
                      value={requestBody}
                      onChange={(e) => setRequestBody(e.target.value)}
                      className="font-mono text-xs min-h-[120px] input-focus-animate"
                    />
                  )}
                </TabsContent>
                <TabsContent value="params" className="mt-2">
                  <div className="space-y-2">
                    {(method === 'GET' || method === 'DELETE') && (
                      <div>
                        <Label className="text-xs">Record ID</Label>
                        <Input
                          placeholder={selectedTable ? `Enter ${tables.find((t) => t.name === selectedTable)?.columns.find((c) => c.isPrimaryKey)?.name || 'id'} value` : 'Enter ID'}
                          value={recordId}
                          onChange={(e) => setRecordId(e.target.value)}
                          className="font-mono text-xs mt-1 input-focus-animate"
                        />
                      </div>
                    )}
                    <div>
                      <Label className="text-xs">Query Parameters</Label>
                      <Input
                        placeholder="page=1&pageSize=10&orderBy=id"
                        value={queryParams}
                        onChange={(e) => setQueryParams(e.target.value)}
                        className="font-mono text-xs mt-1 input-focus-animate"
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            )}

            {/* Send button */}
            <Button
              onClick={sendRequest}
              disabled={isSending || !selectedTable}
              className="w-full gap-2 btn-press rounded-xl btn-glow-emerald"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Send Request
            </Button>
          </CardContent>
        </Card>

        {/* Response */}
        <Card className="card-polish glass-card rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  Response
                </CardTitle>
                <CardDescription>View the API response</CardDescription>
              </div>
              {response && (
                <div className="flex items-center gap-3">
                  <Badge className={`${getStatusColor(response.status)} variant="outline"`}>
                    <span className={`inline-block h-2 w-2 rounded-full mr-1.5 ${response.status >= 200 && response.status < 300 ? 'bg-emerald-500' : response.status >= 400 ? 'bg-red-500' : 'bg-amber-500'}`} />
                    {response.status || 'ERR'}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {response.duration}ms
                  </span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyResponse}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {response ? (
              <pre className="rounded-md bg-muted p-3 text-xs font-mono overflow-auto max-h-[400px] whitespace-pre-wrap">
                {response.data}
              </pre>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-center text-muted-foreground">
                <div className="rounded-xl bg-muted/50 p-3 mb-3">
                  <Play className="h-8 w-8 opacity-30" />
                </div>
                <p className="text-sm">Send a request to see the response</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* History Panel */}
      <Card className="card-polish rounded-xl">
        <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
          <CardHeader className="pb-3">
            <CollapsibleTrigger className="w-full text-left">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Request History
                  {history.length > 0 && (
                    <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 h-5">
                      {history.length}
                    </Badge>
                  )}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {history.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground hover:text-destructive"
                      onClick={(e) => { e.stopPropagation(); clearHistory(); }}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Clear
                    </Button>
                  )}
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
                </div>
              </div>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent className="pt-0">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                  <div className="rounded-xl bg-muted/50 p-3 mb-3">
                    <Clock className="h-6 w-6 opacity-30" />
                  </div>
                  <p className="text-sm">No requests yet</p>
                  <p className="text-xs mt-1">Send a request to start building history</p>
                </div>
              ) : (
                <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="history-entry flex items-center gap-3 text-sm"
                      onClick={() => restoreFromHistory(entry)}
                    >
                      <Badge className={`${getMethodColor(entry.method)} text-[10px] px-1.5 py-0 shrink-0`}>
                        {entry.method}
                      </Badge>
                      <code className="flex-1 text-xs font-mono truncate min-w-0">{entry.url}</code>
                      <span className={`text-xs font-medium shrink-0 ${getStatusColor(entry.status)}`}>
                        {entry.status}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">{entry.duration}ms</span>
                      <span className="text-[11px] text-muted-foreground/70 shrink-0 w-14 text-right">{formatRelativeTime(entry.timestamp)}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={(e) => { e.stopPropagation(); restoreFromHistory(entry); }} title="Restore this request">
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
}
