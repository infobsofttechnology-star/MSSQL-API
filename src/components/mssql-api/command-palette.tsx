'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore, type ActiveView } from './store';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  Plug,
  Table2,
  Zap,
  Activity,
  Key,
  Terminal,
  FileText,
  TableProperties,
  Code2,
  Database,
} from 'lucide-react';

const navItems: { view: ActiveView; label: string; icon: typeof LayoutDashboard; shortcut?: string }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { view: 'connections', label: 'Connections', icon: Plug },
  { view: 'schema', label: 'Schema Browser', icon: Table2 },
  { view: 'endpoints', label: 'API Endpoints', icon: Zap },
  { view: 'tester', label: 'API Tester', icon: Activity },
  { view: 'keys', label: 'API Keys', icon: Key },
  { view: 'query', label: 'SQL Query', icon: Terminal },
  { view: 'logs', label: 'Request Log', icon: FileText },
  { view: 'explorer', label: 'Data Explorer', icon: TableProperties },
  { view: 'snippets', label: 'Code Snippets', icon: Code2 },
];

export default function CommandPalette() {
  const { setActiveView, activeConnection, connections, tables } = useAppStore();
  const [open, setOpen] = useState(false);

  // Toggle on Ctrl+K (or Cmd+K on macOS)
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const navigateTo = (view: ActiveView) => {
    setActiveView(view);
    setOpen(false);
  };

  const selectConnection = (connId: string) => {
    const conn = connections.find((c) => c.id === connId);
    if (conn) {
      useAppStore.getState().setActiveConnection(conn);
      setActiveView('schema');
      setOpen(false);
    }
  };

  const selectTable = (tableName: string) => {
    const table = tables.find((t) => t.name === tableName);
    if (table) {
      useAppStore.getState().setSelectedTable(table);
      setActiveView('explorer');
      setOpen(false);
    }
  };

  const hasConnections = connections.length > 0;
  const hasTables = tables.length > 0;
  const baseTables = tables.filter((t) => t.type === 'BASE TABLE');

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search views, tables, connections..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {/* Navigation Group */}
        <CommandGroup heading="Navigation">
          {navItems.map((item) => (
            <CommandItem
              key={item.view}
              onSelect={() => navigateTo(item.view)}
            >
              <item.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mr-2" />
              <span>{item.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Tables Group */}
        {hasTables && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tables">
              {baseTables.slice(0, 10).map((t) => (
                <CommandItem
                  key={t.name}
                  onSelect={() => selectTable(t.name)}
                >
                  <Table2 className="h-4 w-4 text-teal-600 dark:text-teal-400 mr-2" />
                  <span>{t.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {t.columns.length} columns
                  </span>
                </CommandItem>
              ))}
              {baseTables.length > 10 && (
                <CommandItem onSelect={() => navigateTo('schema')}>
                  <span className="text-muted-foreground">
                    Show all {baseTables.length} tables...
                  </span>
                </CommandItem>
              )}
            </CommandGroup>
          </>
        )}

        {/* Connections Group */}
        {hasConnections && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Connections">
              {connections.slice(0, 5).map((conn) => (
                <CommandItem
                  key={conn.id}
                  onSelect={() => selectConnection(conn.id)}
                >
                  <Database className="h-4 w-4 text-amber-600 dark:text-amber-400 mr-2" />
                  <span>{conn.name}</span>
                  {conn.id === activeConnection?.id && (
                    <span className="ml-auto text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Active
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Footer hint */}
        <CommandSeparator />
        <CommandGroup>
          <CommandItem disabled>
            <span className="text-muted-foreground">Use arrow keys to navigate</span>
            <CommandShortcut>Enter to select</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
