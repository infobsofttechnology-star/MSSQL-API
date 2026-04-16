'use client';

import { useState, useMemo, useEffect } from 'react';
import { useAppStore, type MssqlConnection } from './store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Loader2,
  Database,
  Plus,
  Plug,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Edit,
  Copy,
  Star,
  StarOff,
  Filter,
  Tag,
  X,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { toast } from 'sonner';

type FavoritesFilter = 'all' | 'favorites' | 'non-favorites';

const TAG_COLORS = ['production', 'staging', 'development', 'testing', 'custom'] as const;
type TagColor = typeof TAG_COLORS[number];

const TAG_COLOR_MAP: Record<TagColor, string> = {
  production: 'conn-tag-production',
  staging: 'conn-tag-staging',
  development: 'conn-tag-development',
  testing: 'conn-tag-testing',
  custom: 'conn-tag-custom',
};

const TAG_LABELS: Record<TagColor, string> = {
  production: 'Production',
  staging: 'Staging',
  development: 'Development',
  testing: 'Testing',
  custom: 'Custom',
};

const TAGS_STORAGE_KEY = 'mssql-api-connection-tags';

function loadConnectionTags(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem(TAGS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function saveConnectionTags(tags: Record<string, string[]>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(tags));
  } catch { /* ignore */ }
}

function ConnectionCard({
  conn,
  activeConnection,
  testingId,
  toggleFavorite,
  isFavorite,
  onTest,
  onEdit,
  onDelete,
  onDuplicate,
  onBrowse,
  onSelect,
  tags,
  tagMenuOpen,
  onToggleTag,
  onRemoveTag,
  onSetTagMenuOpen,
}: {
  conn: MssqlConnection;
  activeConnection: MssqlConnection | null;
  testingId: string | null;
  toggleFavorite: (e: React.MouseEvent) => void;
  isFavorite: boolean;
  onTest: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onBrowse: () => void;
  onSelect: () => void;
  tags: string[];
  tagMenuOpen: boolean;
  onToggleTag: (tagColor: TagColor) => void;
  onRemoveTag: (tagColor: string, e: React.MouseEvent) => void;
  onSetTagMenuOpen: (open: boolean) => void;
}) {
  return (
    <div
      className={`group relative rounded-xl border p-5 card-polish hover-lift cursor-pointer transition-all duration-200 overflow-hidden connection-card-line ${
        activeConnection?.id === conn.id
          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 ring-1 ring-emerald-500 active-card health-strip-healthy glow-border'
          : 'hover:border-emerald-500/30'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`rounded-lg p-2 ${
            conn.isActive
              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'
              : 'bg-muted text-muted-foreground'
          }`}>
            <Database className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold hover-underline">{conn.name}</h3>
              {isFavorite && (
                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">{conn.database}</p>
            {tags.length > 0 && (
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {tags.map((tagColor) => (
                  <span
                    key={tagColor}
                    className={`${TAG_COLOR_MAP[tagColor as TagColor] || 'conn-tag-custom'} inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded-md cursor-default`}
                    onClick={(e) => onRemoveTag(tagColor, e)}
                    title={`Click to remove`}
                  >
                    {TAG_LABELS[tagColor as TagColor] || tagColor}
                    <X className="h-2.5 w-2.5 opacity-50" />
                  </span>
                ))}
                <Popover open={tagMenuOpen} onOpenChange={onSetTagMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      className="inline-flex items-center justify-center h-5 w-5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                      title="Add tag"
                    >
                      <Tag className="h-3 w-3" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-44 p-2" align="start" onClick={(e) => e.stopPropagation()}>
                    <p className="text-xs font-medium mb-1.5 text-muted-foreground">Add Tag</p>
                    <div className="space-y-0.5">
                      {TAG_COLORS.map((tagColor) => (
                        <button
                          key={tagColor}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded-md transition-colors flex items-center gap-2 ${
                            tags.includes(tagColor)
                              ? 'bg-muted/80 font-medium'
                              : 'hover:bg-muted/50'
                          }`}
                          onClick={() => onToggleTag(tagColor)}
                        >
                          <span className={`h-2 w-2 rounded-full shrink-0 ${
                            tagColor === 'production' ? 'bg-rose-500'
                            : tagColor === 'staging' ? 'bg-amber-500'
                            : tagColor === 'development' ? 'bg-emerald-500'
                            : tagColor === 'testing' ? 'bg-stone-400'
                            : 'bg-teal-500'
                          }`} />
                          {TAG_LABELS[tagColor]}
                          {tags.includes(tagColor) && (
                            <span className="ml-auto text-[10px] text-emerald-600">✓</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            )}
            {tags.length === 0 && (
              <Popover open={tagMenuOpen} onOpenChange={onSetTagMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/50 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                    title="Add tag"
                  >
                    <Tag className="h-2.5 w-2.5" />
                    <span>Add tag</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-44 p-2" align="start" onClick={(e) => e.stopPropagation()}>
                  <p className="text-xs font-medium mb-1.5 text-muted-foreground">Add Tag</p>
                  <div className="space-y-0.5">
                    {TAG_COLORS.map((tagColor) => (
                      <button
                        key={tagColor}
                        className="w-full text-left px-2 py-1.5 text-xs rounded-md hover:bg-muted/50 transition-colors flex items-center gap-2"
                        onClick={() => onToggleTag(tagColor)}
                      >
                        <span className={`h-2 w-2 rounded-full shrink-0 ${
                          tagColor === 'production' ? 'bg-rose-500'
                          : tagColor === 'staging' ? 'bg-amber-500'
                          : tagColor === 'development' ? 'bg-emerald-500'
                          : tagColor === 'testing' ? 'bg-stone-400'
                          : 'bg-teal-500'
                        }`} />
                        {TAG_LABELS[tagColor]}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {conn.isActive && (
            <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Active
            </span>
          )}
          {!conn.isActive && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <XCircle className="h-3 w-3" />
              Inactive
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); toggleFavorite(); }}>
                {isFavorite ? (
                  <>
                    <StarOff className="h-4 w-4 mr-2" />
                    Remove from Favorites
                  </>
                ) : (
                  <>
                    <Star className="h-4 w-4 mr-2" />
                    Add to Favorites
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(); }}>
                <Edit className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDuplicate(); }}>
                <Copy className="h-4 w-4 mr-2" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onBrowse(); }}>
                <Database className="h-4 w-4 mr-2" /> Browse Schema
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); onTest(); }}
                disabled={testingId === conn.id}
              >
                {testingId === conn.id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plug className="h-4 w-4 mr-2" />
                )}
                Test Connection
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground/60 w-14">Host:</span>
          <span className="font-mono text-xs">{conn.host}:{conn.port}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground/60 w-14">User:</span>
          <span className="font-mono text-xs">{conn.username}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground/60 w-14">Encrypt:</span>
          <span className="text-xs">{conn.encrypt ? 'Yes' : 'No'}</span>
        </div>
      </div>
      <div className="flex items-center justify-between mt-4 pt-3 border-t">
        <span className="text-xs text-muted-foreground">
          {new Date(conn.createdAt).toLocaleDateString()}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => { e.stopPropagation(); toggleFavorite(); }}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            {isFavorite ? (
              <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            ) : (
              <Star className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={(e) => { e.stopPropagation(); onTest(); }}
            disabled={testingId === conn.id}
          >
            {testingId === conn.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            Test
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={(e) => { e.stopPropagation(); onBrowse(); }}
          >
            Browse
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ConnectionsView() {
  const {
    connections,
    setConnections,
    activeConnection,
    setActiveConnection,
    isLoading,
    setIsLoading,
    setActiveView,
    favoriteConnectionIds,
    toggleFavoriteConnection,
  } = useAppStore();
  const [showDialog, setShowDialog] = useState(false);
  const [editingConnection, setEditingConnection] = useState<MssqlConnection | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [favoritesFilter, setFavoritesFilter] = useState<FavoritesFilter>('all');
  const [form, setForm] = useState({
    name: '',
    host: '',
    port: '1433',
    database: '',
    username: '',
    password: '',
    encrypt: true,
  });
  const [testOnly, setTestOnly] = useState(false);
  const [connectionTags, setConnectionTags] = useState<Record<string, string[]>>({});
  const [tagMenuOpen, setTagMenuOpen] = useState<string | null>(null);

  const loadConnections = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/connections');
      const data = await res.json();
      setConnections(data);
      if (data.length > 0) {
        const active = data.find((c: MssqlConnection) => c.isActive) || data[0];
        setActiveConnection(active);
      }
    } catch {
      toast.error('Failed to load connections');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, port: parseInt(form.port), testOnly }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || 'Failed to save connection');
        return;
      }

      toast.success(testOnly ? 'Connection test successful!' : 'Connection saved successfully!');
      setShowDialog(false);
      resetForm();
      await loadConnections();
    } catch {
      toast.error('Failed to save connection');
    } finally {
      setIsLoading(false);
    }
  };

  const testConnection = async (id: string) => {
    setTestingId(id);
    try {
      const res = await fetch(`/api/connections/${id}/test`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
      await loadConnections();
    } catch {
      toast.error('Failed to test connection');
    } finally {
      setTestingId(null);
    }
  };

  const deleteConnection = async (id: string) => {
    if (!confirm('Are you sure you want to delete this connection?')) return;
    setIsLoading(true);
    try {
      await fetch(`/api/connections/${id}`, { method: 'DELETE' });
      toast.success('Connection deleted');
      await loadConnections();
    } catch {
      toast.error('Failed to delete connection');
    } finally {
      setIsLoading(false);
    }
  };

  // Load connection tags from localStorage
  useEffect(() => {
    setConnectionTags(loadConnectionTags());
  }, []);

  const toggleTag = (connId: string, tagColor: TagColor) => {
    setConnectionTags((prev) => {
      const current = prev[connId] || [];
      const updated = current.includes(tagColor)
        ? current.filter((t) => t !== tagColor)
        : [...current, tagColor];
      const newTags = { ...prev, [connId]: updated };
      saveConnectionTags(newTags);
      return newTags;
    });
  };

  const removeTag = (connId: string, tagColor: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConnectionTags((prev) => {
      const current = prev[connId] || [];
      const updated = current.filter((t) => t !== tagColor);
      const newTags = { ...prev, [connId]: updated };
      saveConnectionTags(newTags);
      return newTags;
    });
  };

  const resetForm = () => {
    setForm({ name: '', host: '', port: '1433', database: '', username: '', password: '', encrypt: true });
    setEditingConnection(null);
    setTestOnly(false);
  };

  const openEditDialog = (conn: MssqlConnection) => {
    setForm({
      name: conn.name,
      host: conn.host,
      port: String(conn.port),
      database: conn.database,
      username: conn.username,
      password: '',
      encrypt: conn.encrypt,
    });
    setEditingConnection(conn);
    setShowDialog(true);
  };

  const openNewDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const selectConnection = (conn: MssqlConnection) => {
    setActiveConnection(conn);
    toast.success(`Switched to ${conn.name}`);
  };

  const duplicateConnection = async (conn: MssqlConnection) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${conn.name} (Copy)`,
          host: conn.host,
          port: conn.port,
          database: conn.database,
          username: conn.username,
          password: '',
          encrypt: conn.encrypt,
        }),
      });
      if (res.ok) {
        toast.success(`Duplicated connection as "${conn.name} (Copy)"`);
        await loadConnections();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to duplicate connection');
      }
    } catch {
      toast.error('Failed to duplicate connection');
    } finally {
      setIsLoading(false);
    }
  };

  const browseSchema = (conn: MssqlConnection) => {
    setActiveConnection(conn);
    setActiveView('schema');
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    toggleFavoriteConnection(id);
  };

  // Split connections into favorites and non-favorites
  const { favoriteConnections, nonFavoriteConnections } = useMemo(() => {
    const favs = connections.filter((c) => favoriteConnectionIds.includes(c.id));
    const nonFavs = connections.filter((c) => !favoriteConnectionIds.includes(c.id));
    return { favoriteConnections: favs, nonFavoriteConnections: nonFavs };
  }, [connections, favoriteConnectionIds]);

  const displayFavorites = favoritesFilter === 'all' || favoritesFilter === 'favorites';
  const displayNonFavorites = favoritesFilter === 'all' || favoritesFilter === 'non-favorites';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">MSSQL Connections</h2>
          <p className="text-muted-foreground">Manage your MSSQL Server database connections</p>
        </div>
        <Button onClick={openNewDialog} className="gap-2">
          <Plus className="h-4 w-4" />
          New Connection
        </Button>
      </div>

      {connections.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/20 p-16 text-center bg-muted/20 card-blur">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-5 empty-state-ring">
            <Database className="h-12 w-12 text-emerald-500" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Database Connections</h3>
          <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
            Connect to your MSSQL Server database to get started. The platform will automatically
            generate full CRUD APIs for all your tables.
          </p>
          <Button onClick={openNewDialog} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Your First Connection
          </Button>
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          {favoriteConnections.length > 0 && (
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Button
                variant={favoritesFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => setFavoritesFilter('all')}
              >
                All ({connections.length})
              </Button>
              <Button
                variant={favoritesFilter === 'favorites' ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => setFavoritesFilter('favorites')}
              >
                <Star className="h-3 w-3" />
                Favorites ({favoriteConnections.length})
              </Button>
              <Button
                variant={favoritesFilter === 'non-favorites' ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => setFavoritesFilter('non-favorites')}
              >
                Other ({nonFavoriteConnections.length})
              </Button>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 card-enter-stagger">
            {/* Favorites Section */}
            {displayFavorites && favoriteConnections.length > 0 && (
              <>
                {favoritesFilter === 'all' && (
                  <div className="md:col-span-2 lg:col-span-3 flex items-center gap-2 pt-2">
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">Favorites</span>
                    <div className="flex-1 h-px bg-amber-200 dark:bg-amber-900/30" />
                  </div>
                )}
                {favoriteConnections.map((conn) => (
                  <ConnectionCard
                    key={conn.id}
                    conn={conn}
                    activeConnection={activeConnection}
                    testingId={testingId}
                    toggleFavorite={(e) => toggleFavorite(e, conn.id)}
                    isFavorite={true}
                    onTest={() => testConnection(conn.id)}
                    onEdit={() => openEditDialog(conn)}
                    onDelete={() => deleteConnection(conn.id)}
                    onDuplicate={() => duplicateConnection(conn)}
                    onBrowse={() => browseSchema(conn)}
                    onSelect={() => selectConnection(conn)}
                    tags={connectionTags[conn.id] || []}
                    tagMenuOpen={tagMenuOpen === conn.id}
                    onToggleTag={(tagColor) => toggleTag(conn.id, tagColor)}
                    onRemoveTag={(tagColor, e) => removeTag(conn.id, tagColor, e)}
                    onSetTagMenuOpen={(open) => setTagMenuOpen(open ? conn.id : null)}
                  />
                ))}
              </>
            )}

            {/* Non-Favorites Section */}
            {displayNonFavorites && nonFavoriteConnections.length > 0 && (
              <>
                {favoritesFilter === 'all' && favoriteConnections.length > 0 && (
                  <div className="md:col-span-2 lg:col-span-3 flex items-center gap-2 pt-4">
                    <Database className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-semibold text-muted-foreground">Connections</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                )}
                {nonFavoriteConnections.map((conn) => (
                  <ConnectionCard
                    key={conn.id}
                    conn={conn}
                    activeConnection={activeConnection}
                    testingId={testingId}
                    toggleFavorite={(e) => toggleFavorite(e, conn.id)}
                    isFavorite={false}
                    onTest={() => testConnection(conn.id)}
                    onEdit={() => openEditDialog(conn)}
                    onDelete={() => deleteConnection(conn.id)}
                    onDuplicate={() => duplicateConnection(conn)}
                    onBrowse={() => browseSchema(conn)}
                    onSelect={() => selectConnection(conn)}
                    tags={connectionTags[conn.id] || []}
                    tagMenuOpen={tagMenuOpen === conn.id}
                    onToggleTag={(tagColor) => toggleTag(conn.id, tagColor)}
                    onRemoveTag={(tagColor, e) => removeTag(conn.id, tagColor, e)}
                    onSetTagMenuOpen={(open) => setTagMenuOpen(open ? conn.id : null)}
                  />
                ))}
              </>
            )}
          </div>
        </>
      )}

      {/* Connection Dialog */}
      <Dialog open={showDialog} onOpenChange={(open) => { if (!open) { resetForm(); } setShowDialog(open); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingConnection ? 'Edit Connection' : 'New MSSQL Connection'}
            </DialogTitle>
            <DialogDescription>
              {editingConnection
                ? 'Update your MSSQL Server connection details'
                : 'Enter your MSSQL Server database connection details to get started'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Connection Name</Label>
              <Input
                id="name"
                placeholder="My Production Database"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="h-9"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="host">Server Host</Label>
              <Input
                id="host"
                placeholder="server.example.com or IP address"
                value={form.host}
                onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))}
                className="h-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  placeholder="1433"
                  value={form.port}
                  onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="database">Database</Label>
                <Input
                  id="database"
                  placeholder="my_database"
                  value={form.database}
                  onChange={(e) => setForm((f) => ({ ...f, database: e.target.value }))}
                  className="h-9"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="sa or domain\\user"
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                className="h-9"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder={editingConnection ? 'Leave empty to keep current' : 'Enter password'}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="h-9"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label className="text-sm">Encrypt Connection</Label>
                <p className="text-xs text-muted-foreground">Use TLS encryption for the connection</p>
              </div>
              <Switch
                checked={form.encrypt}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, encrypt: checked }))}
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2 sm:gap-0">
            {!editingConnection && (
              <Button
                variant="outline"
                onClick={() => {
                  setTestOnly(true);
                  handleSubmit();
                  setTestOnly(false);
                }}
                disabled={isLoading}
                className="gap-2"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}
                Test Only
              </Button>
            )}
            <Button onClick={handleSubmit} disabled={isLoading} className="gap-2 btn-press">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
              {editingConnection ? 'Update' : 'Connect & Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
