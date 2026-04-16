'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from './store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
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
  Key,
  Plus,
  Copy,
  Check,
  Trash2,
  Loader2,
  Shield,
  Eye,
  EyeOff,
} from 'lucide-react';

import { toast } from 'sonner';

export default function ApiKeys() {
  const { connections, apiKeys, setApiKeys, isLoading, setIsLoading, setActiveView } = useAppStore();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ name: '', connectionId: '' });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  const loadKeys = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/keys');
      const data = await res.json();
      setApiKeys(data);
    } catch {
      toast.error('Failed to load API keys');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadKeys();
  }, []);

  const createKey = async () => {
    if (!form.name || !form.connectionId) {
      toast.error('Name and connection are required');
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to create API key');
        return;
      }
      toast.success('API key created successfully');
      setShowDialog(false);
      setForm({ name: '', connectionId: '' });
      await loadKeys();
    } catch {
      toast.error('Failed to create API key');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteKey = async (id: string) => {
    if (!confirm('Delete this API key? This cannot be undone.')) return;
    setIsLoading(true);
    try {
      await fetch(`/api/keys?id=${id}`, { method: 'DELETE' });
      toast.success('API key deleted');
      await loadKeys();
    } catch {
      toast.error('Failed to delete API key');
    } finally {
      setIsLoading(false);
    }
  };

  const copyKey = (key: string, id: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    toast.success('API key copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const maskKey = (key: string) => {
    if (key.length <= 12) return key;
    return key.slice(0, 8) + '••••••••' + key.slice(-4);
  };

  if (connections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="rounded-2xl bg-muted p-5 mb-5">
          <Shield className="h-12 w-12 text-muted-foreground/40" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Connections Available</h3>
        <p className="text-muted-foreground text-sm mb-4">Create a database connection first to manage API keys</p>
        <Button onClick={() => setActiveView('connections')}>Go to Connections</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">API Keys</h2>
          <p className="text-muted-foreground">Manage API keys for securing your CRUD endpoints</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New API Key
        </Button>
      </div>

      <Card className="card-polish rounded-xl">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security Notice
          </CardTitle>
          <CardDescription>
            API keys are used to authenticate requests to your generated CRUD endpoints.
            Store them securely and never expose them in client-side code.
          </CardDescription>
        </CardHeader>
      </Card>

      {apiKeys.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/20 p-16 text-center bg-muted/20 card-blur">
          <div className="rounded-2xl bg-muted p-4 mb-4">
            <Key className="h-10 w-10 text-muted-foreground/40" />
          </div>
          <h3 className="font-medium mb-1">No API Keys</h3>
          <p className="text-sm text-muted-foreground mb-4">Create an API key to secure your database API</p>
          <Button onClick={() => setShowDialog(true)} className="gap-2" variant="outline">
            <Plus className="h-4 w-4" />
            Create API Key
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {apiKeys.map((key) => (
            <Card key={key.id} className="card-polish hover-lift rounded-xl">
              <CardContent className="flex items-center gap-4 py-4">
                <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2">
                  <Key className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{key.name}</h4>
                    <Badge variant={key.isActive ? 'default' : 'secondary'} className="text-[10px]">
                      {key.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {key.connection?.name}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-xs font-mono bg-muted rounded px-2 py-0.5">
                      {visibleKeys.has(key.id) ? key.key : maskKey(key.key)}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => toggleKeyVisibility(key.id)}
                    >
                      {visibleKeys.has(key.id) ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyKey(key.key, key.id)}
                    >
                      {copiedId === key.id ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-muted-foreground">
                    Created {new Date(key.createdAt).toLocaleDateString()}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive h-7 text-xs gap-1 mt-1"
                    onClick={() => deleteKey(key.id)}
                    disabled={isLoading}
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New API Key</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Key Name</Label>
              <Input
                placeholder="e.g., Production API Key"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Connection</Label>
              <Select value={form.connectionId} onValueChange={(v) => setForm((f) => ({ ...f, connectionId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a connection..." />
                </SelectTrigger>
                <SelectContent>
                  {connections.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={createKey} disabled={isLoading} className="gap-2">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
              Create Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
