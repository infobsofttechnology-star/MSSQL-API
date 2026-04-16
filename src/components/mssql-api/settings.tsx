'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Settings as SettingsIcon,
  Database,
  Key,
  FileText,
  Trash2,
  Loader2,
  Shield,
  Zap,
  Globe,
  Heart,
  Code2,
} from 'lucide-react';
import { toast } from 'sonner';

interface PlatformSettings {
  defaultPageSize: number;
  defaultSortDir: 'ASC' | 'DESC';
  requestLogging: boolean;
  healthPolling: boolean;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  defaultPageSize: 25,
  defaultSortDir: 'ASC',
  requestLogging: true,
  healthPolling: true,
};

export default function Settings() {
  const { connections, apiKeys, setConnections, setApiKeys, setActiveView } = useAppStore();
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [logCount, setLogCount] = useState(0);
  const [showClearDialog, setShowClearDialog] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mssql-api-settings');
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      }
    } catch {
      // Use defaults
    }

    // Load log count
    fetch('/api/logs?limit=1').then(res => res.json()).then(data => {
      setLogCount(data.total || 0);
    }).catch(() => {});
  }, []);

  const saveSettings = (newSettings: PlatformSettings) => {
    setSettings(newSettings);
    localStorage.setItem('mssql-api-settings', JSON.stringify(newSettings));
    toast.success('Settings saved');
  };

  const clearData = async (type: string) => {
    setIsClearing(true);
    try {
      if (type === 'logs') {
        await fetch('/api/logs', { method: 'DELETE' });
        setLogCount(0);
        toast.success('All request logs cleared');
      } else if (type === 'keys') {
        await Promise.all(apiKeys.map(k => fetch(`/api/keys?id=${k.id}`, { method: 'DELETE' })));
        setApiKeys([]);
        toast.success('All API keys deleted');
      } else if (type === 'connections') {
        await Promise.all(connections.map(c => fetch(`/api/connections/${c.id}`, { method: 'DELETE' })));
        setConnections([]);
        toast.success('All connections removed');
      }
    } catch {
      toast.error(`Failed to clear ${type}`);
    } finally {
      setIsClearing(false);
      setShowClearDialog(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Platform configuration and data management</p>
      </div>

      {/* General Settings */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-base">General</CardTitle>
          </div>
          <CardDescription>Default behavior settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Default Page Size</Label>
              <p className="text-xs text-muted-foreground">Number of rows per page in Data Explorer</p>
            </div>
            <Select
              value={String(settings.defaultPageSize)}
              onValueChange={(v) => saveSettings({ ...settings, defaultPageSize: Number(v) })}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 25, 50, 100].map((size) => (
                  <SelectItem key={size} value={String(size)}>{size} rows</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Default Sort Direction</Label>
              <p className="text-xs text-muted-foreground">Default ordering for table columns</p>
            </div>
            <Select
              value={settings.defaultSortDir}
              onValueChange={(v) => saveSettings({ ...settings, defaultSortDir: v as 'ASC' | 'DESC' })}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ASC">Ascending</SelectItem>
                <SelectItem value="DESC">Descending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* API Configuration */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-base">API Configuration</CardTitle>
          </div>
          <CardDescription>API behavior and feature toggles</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Request Logging</Label>
              <p className="text-xs text-muted-foreground">Log all CRUD API requests for audit trail</p>
            </div>
            <Switch
              checked={settings.requestLogging}
              onCheckedChange={(checked) => saveSettings({ ...settings, requestLogging: checked })}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Health Check Polling</Label>
              <p className="text-xs text-muted-foreground">Check connection health every 30 seconds</p>
            </div>
            <Switch
              checked={settings.healthPolling}
              onCheckedChange={(checked) => saveSettings({ ...settings, healthPolling: checked })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Globe className="h-3.5 w-3.5" />
                CORS Origin
              </div>
              <p className="text-sm font-mono">* (All Origins)</p>
            </div>
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Zap className="h-3.5 w-3.5" />
                Max Body Size
              </div>
              <p className="text-sm font-mono">4 MB</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-base">Data Management</CardTitle>
          </div>
          <CardDescription>Clear platform data. This action cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-sm font-medium">Request Logs</p>
                  <p className="text-xs text-muted-foreground">{logCount} entries</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 h-7"
                disabled={logCount === 0 || isClearing}
                onClick={() => setShowClearDialog('logs')}
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4 text-rose-500" />
                <div>
                  <p className="text-sm font-medium">API Keys</p>
                  <p className="text-xs text-muted-foreground">{apiKeys.length} keys</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 h-7"
                disabled={apiKeys.length === 0 || isClearing}
                onClick={() => setShowClearDialog('keys')}
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-500" />
                <div>
                  <p className="text-sm font-medium">Connections</p>
                  <p className="text-xs text-muted-foreground">{connections.length} total</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 h-7"
                disabled={connections.length === 0 || isClearing}
                onClick={() => setShowClearDialog('connections')}
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-500" />
            <CardTitle className="text-base">About</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 p-2.5 text-white">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">MSSQL API Platform</h3>
              <p className="text-sm text-muted-foreground">Auto-generate full CRUD APIs for MSSQL Server databases</p>
            </div>
            <Badge variant="secondary" className="ml-auto text-xs">v1.0.0</Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Framework', value: 'Next.js 16' },
              { label: 'Language', value: 'TypeScript' },
              { label: 'Database', value: 'Prisma' },
              { label: 'UI Library', value: 'shadcn/ui' },
              { label: 'Styling', value: 'Tailwind CSS' },
              { label: 'State', value: 'Zustand' },
              { label: 'MSSQL', value: 'tedious' },
              { label: 'Features', value: '20+' },
            ].map((item) => (
              <div key={item.label} className="rounded-md border p-2.5">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.label}</p>
                <p className="text-sm font-medium mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Code2 className="h-3.5 w-3.5" />
            <span>Open Source · MIT License · Built as a DreamFactory Alternative for MSSQL Server</span>
          </div>
        </CardContent>
      </Card>

      {/* Clear Dialog */}
      <Dialog open={showClearDialog !== null} onOpenChange={(open) => !open && setShowClearDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Clear</DialogTitle>
            <DialogDescription>
              {showClearDialog === 'logs' && 'This will permanently delete all request log entries. This action cannot be undone.'}
              {showClearDialog === 'keys' && 'This will permanently delete all API keys. Any services using these keys will lose access.'}
              {showClearDialog === 'connections' && 'This will permanently delete all database connections and their associated API keys.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowClearDialog(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => showClearDialog && clearData(showClearDialog)}
              disabled={isClearing}
              className="gap-2"
            >
              {isClearing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Clear All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
