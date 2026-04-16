'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ShieldCheck, Plus, Trash2, Loader2, Zap, Globe } from 'lucide-react';
import { toast } from 'sonner';

interface RateLimitItem {
  id: string;
  name: string;
  endpointPattern: string;
  requestsPerMinute: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function RateLimits() {
  const [limits, setLimits] = useState<RateLimitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    name: '',
    endpointPattern: '',
    requestsPerMinute: 60,
  });

  const loadLimits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rate-limits');
      const data = await res.json();
      setLimits(data);
    } catch {
      toast.error('Failed to load rate limits');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLimits();
  }, [loadLimits]);

  const createLimit = async () => {
    if (!form.name || !form.endpointPattern) {
      toast.error('Name and endpoint pattern are required');
      return;
    }
    try {
      const res = await fetch('/api/rate-limits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || 'Failed to create rate limit');
        return;
      }
      toast.success('Rate limit rule created');
      setShowDialog(false);
      setForm({ name: '', endpointPattern: '', requestsPerMinute: 60 });
      await loadLimits();
    } catch {
      toast.error('Failed to create rate limit');
    }
  };

  const deleteLimit = async (id: string) => {
    if (!confirm('Delete this rate limit rule?')) return;
    try {
      await fetch(`/api/rate-limits?id=${id}`, { method: 'DELETE' });
      toast.success('Rate limit deleted');
      await loadLimits();
    } catch {
      toast.error('Failed to delete rate limit');
    }
  };

  const toggleActive = async (item: RateLimitItem) => {
    try {
      await fetch('/api/rate-limits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      toast.success(`Rate limit ${!item.isActive ? 'enabled' : 'disabled'}`);
      await loadLimits();
    } catch {
      toast.error('Failed to update rate limit');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Rate Limits</h2>
          <p className="text-muted-foreground">Configure API rate limiting rules per endpoint</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Rule
        </Button>
      </div>

      {/* Info Card */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-sm">About Rate Limiting</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Rate limits protect your API from abuse by restricting the number of requests allowed per minute for matching endpoints.
            Use glob patterns like <code className="font-mono bg-muted px-1 rounded">/api/crud/*</code> to match multiple endpoints.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="card-polish rounded-xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/30 p-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xl font-bold">{limits.filter(l => l.isActive).length}</p>
              <p className="text-xs text-muted-foreground">Active Rules</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-polish rounded-xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 dark:bg-amber-900/30 p-2">
              <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xl font-bold">{limits.length}</p>
              <p className="text-xs text-muted-foreground">Total Rules</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-polish rounded-xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-teal-50 dark:bg-teal-900/30 p-2">
              <Globe className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="text-xl font-bold">{limits.filter(l => l.endpointPattern.includes('*')).length}</p>
              <p className="text-xs text-muted-foreground">Wildcard Rules</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rules List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer h-20 rounded-xl" />
          ))}
        </div>
      ) : limits.length === 0 ? (
        <div className="empty-state">
          <div className="rounded-2xl bg-muted p-5 mb-4 float-icon">
            <ShieldCheck className="h-12 w-12 text-muted-foreground/40" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Rate Limit Rules</h3>
          <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
            Protect your API endpoints from abuse by configuring rate limit rules. Rules are evaluated in order of creation.
          </p>
          <Button onClick={() => setShowDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Your First Rule
          </Button>
        </div>
      ) : (
        <div className="space-y-3 stagger-children">
          {limits.map((item) => (
            <Card key={item.id} className="card-polish rounded-xl">
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <div className={`rounded-lg p-2.5 shrink-0 ${
                    item.isActive
                      ? 'bg-emerald-50 dark:bg-emerald-900/30'
                      : 'bg-muted'
                  }`}>
                    <ShieldCheck className={`h-5 w-5 ${
                      item.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">{item.name}</h4>
                      <Badge variant={item.isActive ? 'default' : 'secondary'} className="text-[10px]">
                        {item.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="font-mono tag-teal">{item.endpointPattern}</span>
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        {item.requestsPerMinute}/min
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={item.isActive}
                      onCheckedChange={() => toggleActive(item)}
                      className="switch-emerald"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-destructive hover:text-destructive gap-1"
                      onClick={() => deleteLimit(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Rate Limit Rule</DialogTitle>
            <DialogDescription>
              Define a rate limit rule for matching API endpoints
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Rule Name</Label>
              <Input
                placeholder="e.g., Protect CRUD endpoints"
                value={form.name}
                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Endpoint Pattern</Label>
              <Input
                placeholder="e.g., /api/crud/* or /api/query/*"
                value={form.endpointPattern}
                onChange={(e) => setForm(f => ({ ...f, endpointPattern: e.target.value }))}
                className="font-mono"
              />
              <p className="text-[11px] text-muted-foreground">Use * as wildcard to match multiple endpoints</p>
            </div>
            <div className="space-y-2">
              <Label>Requests Per Minute</Label>
              <Input
                type="number"
                min={1}
                max={10000}
                value={form.requestsPerMinute}
                onChange={(e) => setForm(f => ({ ...f, requestsPerMinute: Number(e.target.value) || 60 }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={createLimit} className="gap-2">
              <ShieldCheck className="h-4 w-4" />
              Create Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
