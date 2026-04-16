'use client';

import { useState, useEffect, useMemo } from 'react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Copy,
  GitCompareArrows,
  Clock,
  ArrowRight,
  ArrowDownUp,
  Zap,
  RefreshCw,
  History,
  Type,
  Hash,
} from 'lucide-react';
import { toast } from 'sonner';

const HISTORY_KEY = 'mssql-api-tester-history';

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

interface DiffLine {
  type: 'same' | 'added' | 'removed' | 'changed';
  key: string;
  left: string;
  right: string;
}

function compareJsonObjects(left: unknown, right: unknown): DiffLine[] {
  const diffs: DiffLine[] = [];
  const leftObj = left && typeof left === 'object' ? left as Record<string, unknown> : null;
  const rightObj = right && typeof right === 'object' ? right as Record<string, unknown> : null;
  const leftKeys = new Set(leftObj ? Object.keys(leftObj) : []);
  const rightKeys = new Set(rightObj ? Object.keys(rightObj) : []);

  // Keys only in left (removed)
  for (const key of leftKeys) {
    if (!rightKeys.has(key)) {
      diffs.push({ type: 'removed', key, left: JSON.stringify(leftObj![key], null, 2), right: '—' });
    }
  }

  // Keys only in right (added)
  for (const key of rightKeys) {
    if (!leftKeys.has(key)) {
      diffs.push({ type: 'added', key, left: '—', right: JSON.stringify(rightObj![key], null, 2) });
    }
  }

  // Keys in both — compare values
  for (const key of leftKeys) {
    if (rightKeys.has(key)) {
      const leftVal = JSON.stringify(leftObj![key], null, 2);
      const rightVal = JSON.stringify(rightObj![key], null, 2);
      if (leftVal !== rightVal) {
        diffs.push({ type: 'changed', key, left: leftVal, right: rightVal });
      } else {
        diffs.push({ type: 'same', key, left: leftVal, right: rightVal });
      }
    }
  }

  return diffs;
}

function getJsonKeys(obj: unknown): number {
  if (!obj || typeof obj !== 'object') return 0;
  if (Array.isArray(obj)) {
    if (obj.length > 0 && typeof obj[0] === 'object') {
      return obj[0] ? Object.keys(obj[0] as Record<string, unknown>).length : 0;
    }
    return 0;
  }
  return Object.keys(obj as Record<string, unknown>).length;
}

function getJsonSize(str: string): number {
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length;
  }
}

export default function ApiDiff() {
  const [leftJson, setLeftJson] = useState('');
  const [rightJson, setRightJson] = useState('');
  const [leftUrl, setLeftUrl] = useState('');
  const [rightUrl, setRightUrl] = useState('');
  const [leftDuration, setLeftDuration] = useState<number | null>(null);
  const [rightDuration, setRightDuration] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeTab, setActiveTab] = useState('side');

  // Load history from localStorage (same key as API Tester) via lazy initializer
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (stored) {
        // Use setTimeout to avoid synchronous setState in effect
        const parsed = JSON.parse(stored);
        requestAnimationFrame(() => setHistory(parsed));
      }
    } catch {
      // ignore
    }
  }, []);

  const diffs = useMemo(() => {
    if (!leftJson || !rightJson) return [];
    try {
      const leftParsed = JSON.parse(leftJson);
      const rightParsed = JSON.parse(rightJson);

      if (Array.isArray(leftParsed) && Array.isArray(rightParsed)) {
        // Compare first items of arrays
        const leftItem = leftParsed.length > 0 ? leftParsed[0] : {};
        const rightItem = rightParsed.length > 0 ? rightParsed[0] : {};
        return compareJsonObjects(leftItem, rightItem);
      }

      return compareJsonObjects(leftParsed, rightParsed);
    } catch {
      return [];
    }
  }, [leftJson, rightJson]);

  const stats = useMemo(() => {
    try {
      const leftParsed = leftJson ? JSON.parse(leftJson) : null;
      const rightParsed = rightJson ? JSON.parse(rightJson) : null;
      const leftSize = leftJson ? getJsonSize(leftJson) : 0;
      const rightSize = rightJson ? getJsonSize(rightJson) : 0;
      const leftKeys = getJsonKeys(leftParsed);
      const rightKeys = getJsonKeys(rightParsed);
      const added = diffs.filter((d) => d.type === 'added').length;
      const removed = diffs.filter((d) => d.type === 'removed').length;
      const changed = diffs.filter((d) => d.type === 'changed').length;
      const same = diffs.filter((d) => d.type === 'same').length;

      return {
        sizeDiff: rightSize - leftSize,
        keyCountDiff: rightKeys - leftKeys,
        leftKeys,
        rightKeys,
        added,
        removed,
        changed,
        same,
        totalDiffs: added + removed + changed,
      };
    } catch {
      return {
        sizeDiff: 0,
        keyCountDiff: 0,
        leftKeys: 0,
        rightKeys: 0,
        added: 0,
        removed: 0,
        changed: 0,
        same: 0,
        totalDiffs: 0,
      };
    }
  }, [leftJson, rightJson, diffs]);

  const selectHistoryItem = (entry: HistoryEntry, side: 'left' | 'right') => {
    try {
      // Try to fetch the actual response from the URL
      fetch(entry.url, {
        method: entry.method,
        headers: { 'Content-Type': 'application/json' },
        ...(entry.body && entry.method !== 'GET' ? { body: entry.body } : {}),
      })
        .then((res) => res.json())
        .then((data) => {
          const jsonStr = JSON.stringify(data, null, 2);
          if (side === 'left') {
            setLeftJson(jsonStr);
            setLeftUrl(entry.url);
            setLeftDuration(entry.duration);
          } else {
            setRightJson(jsonStr);
            setRightUrl(entry.url);
            setRightDuration(entry.duration);
          }
        })
        .catch(() => {
          // Fallback to the stored snippet
          if (side === 'left') {
            setLeftJson(entry.responseSnippet || '');
            setLeftUrl(entry.url);
            setLeftDuration(entry.duration);
          } else {
            setRightJson(entry.responseSnippet || '');
            setRightUrl(entry.url);
            setRightDuration(entry.duration);
          }
        });
    } catch {
      toast.error('Failed to load response');
    }
  };

  const copySide = (side: 'left' | 'right') => {
    const content = side === 'left' ? leftJson : rightJson;
    if (content) {
      navigator.clipboard.writeText(content);
      toast.success(`${side === 'left' ? 'Left' : 'Right'} side copied`);
    }
  };

  const swapSides = () => {
    const tmpJson = leftJson;
    const tmpUrl = leftUrl;
    const tmpDur = leftDuration;
    setLeftJson(rightJson);
    setLeftUrl(rightUrl);
    setLeftDuration(rightDuration);
    setRightJson(tmpJson);
    setRightUrl(tmpUrl);
    setRightDuration(tmpDur);
  };

  const getDiffLineClass = (type: string) => {
    switch (type) {
      case 'added': return 'diff-line-added';
      case 'removed': return 'diff-line-removed';
      case 'changed': return 'diff-line-changed';
      default: return '';
    }
  };

  const renderJsonHighlight = (json: string, side: 'left' | 'right') => {
    if (!json) return null;
    try {
      const parsed = JSON.parse(json);
      const isArr = Array.isArray(parsed);
      const objToFormat = isArr ? parsed : parsed;
      const jsonStr = JSON.stringify(objToFormat, null, 2);
      const lines = jsonStr.split('\n');

      const diffMap = new Map<string, string>();
      diffs.forEach((d) => {
        if (d.type !== 'same') {
          diffMap.set(d.key, d.type);
        }
      });

      return lines.map((line, idx) => {
        // Check if this line contains a key that differs
        let lineClass = '';
        for (const [key, type] of diffMap.entries()) {
          if (line.includes(`"${key}"`)) {
            const isLeft = side === 'left';
            if (type === 'added' && !isLeft) lineClass = 'diff-line-added';
            else if (type === 'removed' && isLeft) lineClass = 'diff-line-removed';
            else if (type === 'changed') lineClass = 'diff-line-changed';
            break;
          }
        }

        return (
          <div key={idx} className={`px-3 py-0.5 font-mono text-xs ${lineClass}`}>
            {line || ' '}
          </div>
        );
      });
    } catch {
      return <div className="px-3 py-2 text-xs text-red-500 font-mono">Invalid JSON</div>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GitCompareArrows className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            API Diff
          </h2>
          <p className="text-muted-foreground">Compare two API response bodies side by side</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={swapSides}
          disabled={!leftJson && !rightJson}
        >
          <ArrowDownUp className="h-3.5 w-3.5" />
          Swap
        </Button>
      </div>

      {/* Source Selectors */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="card-polish rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Left Response
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {history.length > 0 ? (
              <Select onValueChange={(val) => selectHistoryItem(history[parseInt(val)], 'left')}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select from history..." />
                </SelectTrigger>
                <SelectContent>
                  {history.slice(0, 20).map((entry, idx) => (
                    <SelectItem key={entry.id} value={String(idx)}>
                      <span className="flex items-center gap-2">
                        <Badge className={`${entry.method === 'GET' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : entry.method === 'POST' ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'} text-[10px] px-1 py-0`}>
                          {entry.method}
                        </Badge>
                        <span className="truncate text-xs">{formatRelativeTime(entry.timestamp)}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Textarea
              placeholder='Paste left JSON response here...'
              value={leftJson}
              onChange={(e) => setLeftJson(e.target.value)}
              className="font-mono text-xs min-h-[150px] input-focus-animate"
            />
            {leftUrl && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Zap className="h-3 w-3" />
                <code className="truncate">{leftUrl}</code>
                {leftDuration && <span className="shrink-0">{leftDuration}ms</span>}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="card-polish rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-teal-500" />
              Right Response
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {history.length > 0 ? (
              <Select onValueChange={(val) => selectHistoryItem(history[parseInt(val)], 'right')}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select from history..." />
                </SelectTrigger>
                <SelectContent>
                  {history.slice(0, 20).map((entry, idx) => (
                    <SelectItem key={entry.id} value={String(idx)}>
                      <span className="flex items-center gap-2">
                        <Badge className={`${entry.method === 'GET' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : entry.method === 'POST' ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'} text-[10px] px-1 py-0`}>
                          {entry.method}
                        </Badge>
                        <span className="truncate text-xs">{formatRelativeTime(entry.timestamp)}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Textarea
              placeholder='Paste right JSON response here...'
              value={rightJson}
              onChange={(e) => setRightJson(e.target.value)}
              className="font-mono text-xs min-h-[150px] input-focus-animate"
            />
            {rightUrl && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Zap className="h-3 w-3" />
                <code className="truncate">{rightUrl}</code>
                {rightDuration && <span className="shrink-0">{rightDuration}ms</span>}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stats Cards */}
      {leftJson && rightJson && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="diff-stat-card">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <Clock className="h-3.5 w-3.5" />
              Time Diff
            </div>
            <p className="text-sm font-semibold">
              {leftDuration && rightDuration
                ? (
                    <span className={Math.abs(rightDuration - leftDuration) > 0 ? (rightDuration > leftDuration ? 'text-rose-600' : 'text-emerald-600') : 'text-foreground'}>
                      {rightDuration > leftDuration ? '+' : ''}{rightDuration - leftDuration}ms
                    </span>
                  )
                : 'N/A'}
            </p>
          </div>
          <div className="diff-stat-card">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <Type className="h-3.5 w-3.5" />
              Size Diff
            </div>
            <p className="text-sm font-semibold">
              {stats.sizeDiff === 0 ? (
                <span className="text-emerald-600">Identical</span>
              ) : stats.sizeDiff > 0 ? (
                <span className="text-rose-600">+{stats.sizeDiff.toLocaleString()}B</span>
              ) : (
                <span className="text-emerald-600">{stats.sizeDiff.toLocaleString()}B</span>
              )}
            </p>
          </div>
          <div className="diff-stat-card">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <Hash className="h-3.5 w-3.5" />
              Key Count Diff
            </div>
            <p className="text-sm font-semibold">
              {stats.keyCountDiff === 0 ? (
                <span className="text-emerald-600">Same ({stats.leftKeys})</span>
              ) : stats.keyCountDiff > 0 ? (
                <span className="text-teal-600">+{stats.keyCountDiff} ({stats.rightKeys})</span>
              ) : (
                <span className="text-amber-600">{stats.keyCountDiff} ({stats.rightKeys})</span>
              )}
            </p>
          </div>
          <div className="diff-stat-card">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <GitCompareArrows className="h-3.5 w-3.5" />
              Differences
            </div>
            <p className="text-sm font-semibold">
              {stats.totalDiffs === 0 ? (
                <span className="text-emerald-600">Identical</span>
              ) : (
                <span>
                  <span className="text-emerald-600">+{stats.added}</span>
                  <span className="mx-1 text-muted-foreground">/</span>
                  <span className="text-rose-600">-{stats.removed}</span>
                  <span className="mx-1 text-muted-foreground">/</span>
                  <span className="text-amber-600">~{stats.changed}</span>
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Comparison Views */}
      {leftJson && rightJson && (
        <Card className="card-polish rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <GitCompareArrows className="h-4 w-4" />
                  Comparison
                </CardTitle>
                <CardDescription>
                  {stats.totalDiffs === 0
                    ? 'Responses are identical'
                    : `${stats.totalDiffs} difference${stats.totalDiffs === 1 ? '' : 's'} found`}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {stats.totalDiffs === 0 && (
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    ✓ No changes
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="h-8">
                <TabsTrigger value="side" className="text-xs px-3 h-6">Side by Side</TabsTrigger>
                <TabsTrigger value="diffs" className="text-xs px-3 h-6">
                  Diffs
                  {stats.totalDiffs > 0 && (
                    <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 h-4">
                      {stats.totalDiffs}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="side" className="mt-3">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Left side */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b">
                      <span className="text-xs font-medium flex items-center gap-1.5">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                        Left
                      </span>
                      <Button variant="ghost" size="sm" className="h-6 w-6" onClick={() => copySide('left')}>
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="max-h-[500px] overflow-auto bg-card">
                      {renderJsonHighlight(leftJson, 'left')}
                    </div>
                  </div>

                  {/* Right side */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b">
                      <span className="text-xs font-medium flex items-center gap-1.5">
                        <div className="h-2 w-2 rounded-full bg-teal-500" />
                        Right
                      </span>
                      <Button variant="ghost" size="sm" className="h-6 w-6" onClick={() => copySide('right')}>
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="max-h-[500px] overflow-auto bg-card">
                      {renderJsonHighlight(rightJson, 'right')}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="diffs" className="mt-3">
                {stats.totalDiffs === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-4">
                      <GitCompareArrows className="h-10 w-10 text-emerald-500" />
                    </div>
                    <p className="text-sm font-medium">Responses are identical</p>
                    <p className="text-xs mt-1">No differences found between the two responses</p>
                  </div>
                ) : (
                  <div className="max-h-[500px] overflow-auto rounded-lg border">
                    <div className="sticky top-0 grid grid-cols-3 gap-0 bg-muted/50 border-b text-xs font-medium text-muted-foreground px-3 py-2 z-10">
                      <span>Type</span>
                      <span>Key</span>
                      <span>Values</span>
                    </div>
                    {diffs.filter((d) => d.type !== 'same').map((diff, idx) => (
                      <div
                        key={idx}
                        className={`grid grid-cols-3 gap-0 text-xs font-mono border-b last:border-b-0 ${getDiffLineClass(diff.type)}`}
                      >
                        <div className="px-3 py-2 font-sans">
                          {diff.type === 'added' && (
                            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px]">+ADDED</Badge>
                          )}
                          {diff.type === 'removed' && (
                            <Badge className="bg-rose-100 text-rose-700 dark:bg-red-900/30 dark:text-red-400 text-[10px]">-REMOVED</Badge>
                          )}
                          {diff.type === 'changed' && (
                            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px]">~CHANGED</Badge>
                          )}
                        </div>
                        <div className="px-3 py-2 font-sans font-medium text-foreground/80">{diff.key}</div>
                        <div className="px-3 py-2 min-w-0">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="truncate text-muted-foreground" title={diff.left}>{diff.left}</div>
                            <div className="truncate text-muted-foreground" title={diff.right}>{diff.right}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!leftJson && !rightJson && (
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-5 empty-state-ring">
              <History className="h-12 w-12 text-emerald-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Compare API Responses</h3>
            <p className="text-muted-foreground text-sm max-w-md leading-relaxed">
              Select two responses from your API Tester history or paste JSON directly to compare them side by side with syntax highlighting and diff detection.
            </p>
            {history.length === 0 && (
              <p className="text-xs text-muted-foreground mt-3">
                Send some requests in the API Tester first to populate the history dropdowns.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
