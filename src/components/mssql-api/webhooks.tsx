'use client';

import { useState, useEffect } from 'react';
import { useAppStore, type MssqlConnection } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Webhook,
  Plus,
  Trash2,
  Loader2,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Link2,
} from 'lucide-react';
import { toast } from 'sonner';

interface WebhookItem {
  id: string;
  name: string;
  url: string;
  events: string;
  connectionId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastTestResult?: {
    success: boolean;
    statusCode: number;
    duration: number;
    response?: string;
    error?: string;
  };
}

const EVENT_TYPES = [
  { value: 'GET', label: 'GET (Read)', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  { value: 'POST', label: 'POST (Create)', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' },
  { value: 'PUT', label: 'PUT (Update)', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  { value: 'DELETE', label: 'DELETE (Remove)', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
];

export default function Webhooks() {
  const { connections } = useAppStore();
  const [webhooks, setWebhooks] = useState<WebhookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    name: '',
    url: '',
    events: ['POST', 'PUT', 'DELETE'],
    connectionId: '',
  });
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, WebhookItem['lastTestResult']>>({});

  const loadWebhooks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/webhooks');
      const data = await res.json();
      setWebhooks(data);
    } catch {
      toast.error('Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWebhooks();
  }, []);

  const createWebhook = async () => {
    if (!form.name || !form.url) {
      toast.error('Name and URL are required');
      return;
    }

    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          url: form.url,
          events: form.events,
          connectionId: form.connectionId || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || 'Failed to create webhook');
        return;
      }

      toast.success('Webhook created');
      setShowDialog(false);
      setForm({ name: '', url: '', events: ['POST', 'PUT', 'DELETE'], connectionId: '' });
      await loadWebhooks();
    } catch {
      toast.error('Failed to create webhook');
    }
  };

  const deleteWebhook = async (id: string) => {
    if (!confirm('Delete this webhook? This cannot be undone.')) return;
    try {
      await fetch(`/api/webhooks?id=${id}`, { method: 'DELETE' });
      toast.success('Webhook deleted');
      await loadWebhooks();
    } catch {
      toast.error('Failed to delete webhook');
    }
  };

  const toggleEvent = (event: string) => {
    setForm((prev) => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter((e) => e !== event)
        : [...prev.events, event],
    }));
  };

  const testWebhook = async (id: string, url: string) => {
    setTestingId(id);
    try {
      const res = await fetch('/api/webhooks/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const result = await res.json();

      if (result.success) {
        toast.success(`Webhook test successful (${result.statusCode}) in ${result.duration}ms`);
      } else {
        toast.error(`Webhook test failed: ${result.error || `HTTP ${result.statusCode}`}`);
      }

      setTestResults((prev) => ({ ...prev, [id]: result }));
    } catch {
      toast.error('Webhook test failed');
    } finally {
      setTestingId(null);
    }
  };

  const parseEvents = (eventsStr: string): string[] => {
    try {
      return JSON.parse(eventsStr);
    } catch {
      return [];
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Webhooks</h2>
          <p className="text-muted-foreground">Configure webhook notifications for CRUD events</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Webhook
        </Button>
      </div>

      {/* Info Card */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-sm">How Webhooks Work</CardTitle>
          </div>
          <CardDescription className="text-xs">
            When a CRUD operation matches the configured events, the platform sends a POST request to your webhook URL
            with details about the operation.
          </CardDescription>
        </CardHeader>
      </Card>

      {webhooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/20 p-16 text-center bg-muted/20">
          <div className="rounded-2xl bg-muted p-5 mb-5 float-icon">
            <Webhook className="h-12 w-12 text-muted-foreground/40" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Webhooks Configured</h3>
          <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
            Set up webhooks to receive real-time notifications when data is created, updated, or deleted in your MSSQL database.
          </p>
          <Button onClick={() => setShowDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Your First Webhook
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {webhooks.map((wh) => {
            const events = parseEvents(wh.events);
            const testResult = testResults[wh.id];
            return (
              <Card key={wh.id} className="card-polish rounded-xl">
                <CardContent className="py-4">
                  <div className="flex items-start gap-4">
                    <div className={`rounded-lg p-2.5 shrink-0 ${wh.isActive ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
                      <Webhook className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{wh.name}</h4>
                        <Badge variant={wh.isActive ? 'default' : 'secondary'} className="text-[10px]">
                          {wh.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                        <Link2 className="h-3 w-3 shrink-0" />
                        <span className="font-mono truncate">{wh.url}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {events.map((event) => {
                          const eventType = EVENT_TYPES.find((e) => e.value === event);
                          return (
                            <Badge key={event} variant="secondary" className={`text-[10px] px-1.5 ${eventType?.color || ''}`}>
                              {event}
                            </Badge>
                          );
                        })}
                        {wh.connectionId && (
                          <Badge variant="outline" className="text-[10px] gap-1">
                            <Globe className="h-2.5 w-2.5" />
                            {connections.find((c) => c.id === wh.connectionId)?.name || 'Unknown'}
                          </Badge>
                        )}
                      </div>
                      {testResult && (
                        <div className={`mt-2 flex items-center gap-2 text-xs ${testResult.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {testResult.success ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          <span>
                            {testResult.success
                              ? `Test OK (${testResult.statusCode})`
                              : `Failed: ${testResult.error || `HTTP ${testResult.statusCode}`}`}
                          </span>
                          <Clock className="h-3 w-3 ml-1" />
                          <span>{testResult.duration}ms</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => testWebhook(wh.id, wh.url)}
                        disabled={testingId === wh.id}
                      >
                        {testingId === wh.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                        Test
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-destructive hover:text-destructive gap-1"
                        onClick={() => deleteWebhook(wh.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Webhook Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Webhook</DialogTitle>
            <DialogDescription>
              Configure a URL to receive notifications on CRUD events
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Webhook Name</Label>
              <Input
                placeholder="e.g., Slack Notification"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Webhook URL</Label>
              <Input
                placeholder="https://hooks.slack.com/services/..."
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Events</Label>
              <div className="flex flex-wrap gap-2">
                {EVENT_TYPES.map((event) => (
                  <button
                    key={event.value}
                    onClick={() => toggleEvent(event.value)}
                    className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      form.events.includes(event.value)
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {form.events.includes(event.value) && <CheckCircle2 className="h-3 w-3" />}
                    {event.label}
                  </button>
                ))}
              </div>
            </div>
            {connections.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Connection (Optional)</Label>
                <Select value={form.connectionId} onValueChange={(v) => setForm((f) => ({ ...f, connectionId: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Connections" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Connections</SelectItem>
                    {connections.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={createWebhook} className="gap-2">
              <Webhook className="h-4 w-4" />
              Create Webhook
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
