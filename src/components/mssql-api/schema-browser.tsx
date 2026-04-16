'use client';

import { useEffect, useState } from 'react';
import { useAppStore, type TableSchema, type ColumnInfo } from './store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table2,
  Columns3,
  Key,
  Link,
  RefreshCw,
  ChevronRight,
  Hash,
  Type,
  ToggleLeft,
  Search,
  Loader2,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';

export default function SchemaBrowser() {
  const { activeConnection, tables, setTables, selectedTable, setSelectedTable, isLoading, setIsLoading, setActiveView } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [schemaFilter, setSchemaFilter] = useState('all');

  const loadSchema = async () => {
    if (!activeConnection) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/schema/${activeConnection.id}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to load schema');
        return;
      }
      setTables(data.tables);
      toast.success(`Loaded ${data.tables.length} tables/views`);
    } catch {
      toast.error('Failed to load schema');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeConnection) {
      loadSchema();
    }
  }, [activeConnection?.id]);

  const filteredTables = tables.filter((t) => {
    const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSchema = schemaFilter === 'all' || t.schema === schemaFilter;
    return matchesSearch && matchesSchema;
  });

  const schemas = [...new Set(tables.map((t) => t.schema))];

  const getTypeBadgeVariant = (dataType: string) => {
    const stringTypes = ['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext', 'xml', 'uniqueidentifier'];
    const numberTypes = ['int', 'bigint', 'smallint', 'tinyint', 'decimal', 'numeric', 'float', 'real', 'money', 'smallmoney'];
    const dateTypes = ['datetime', 'datetime2', 'date', 'time', 'datetimeoffset', 'smalldatetime'];
    const binaryTypes = ['binary', 'varbinary', 'image'];

    if (stringTypes.includes(dataType.toLowerCase())) return 'default';
    if (numberTypes.includes(dataType.toLowerCase())) return 'secondary';
    if (dateTypes.includes(dataType.toLowerCase())) return 'outline';
    if (binaryTypes.includes(dataType.toLowerCase())) return 'destructive';
    return 'outline';
  };

  if (!activeConnection) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-5 empty-state-ring">
          <Table2 className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Active Connection</h3>
        <p className="text-muted-foreground text-sm mb-4">Select or create a database connection to browse its schema</p>
        <Button onClick={() => setActiveView('connections')}>Go to Connections</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Schema Browser</h2>
          <p className="text-muted-foreground">
            {activeConnection.name} — {activeConnection.database}
          </p>
        </div>
        <Button onClick={loadSchema} disabled={isLoading} variant="outline" className="gap-2">
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Refresh
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tables..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 input-focus-animate"
          />
        </div>
        {schemas.length > 1 && (
          <div className="flex gap-1">
            <Button
              variant={schemaFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSchemaFilter('all')}
            >
              All
            </Button>
            {schemas.map((s) => (
              <Button
                key={s}
                variant={schemaFilter === s ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSchemaFilter(s)}
              >
                {s}
              </Button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <div className="flex gap-4">
          {/* Table list */}
          <div className="w-80 shrink-0 space-y-1 rounded-xl border p-2 max-h-[70vh] overflow-y-auto bg-card/80 backdrop-blur-sm">
            {filteredTables.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-muted-foreground">No tables found</p>
              </div>
            ) : (
              filteredTables.map((table) => (
                <button
                  key={`${table.schema}.${table.name}`}
                  className={`w-full flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent ${
                    selectedTable?.name === table.name && selectedTable?.schema === table.schema
                      ? 'bg-accent text-accent-foreground'
                      : ''
                  }`}
                  onClick={() => setSelectedTable(table)}
                >
                  <Table2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate hover-underline">{table.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>{table.schema}</span>
                      <span>·</span>
                      <span>{table.columns.length} columns</span>
                    </div>
                  </div>
                  {table.type === 'VIEW' && <Badge variant="outline" className="text-[10px] px-1.5">VIEW</Badge>}
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                </button>
              ))
            )}
          </div>

          {/* Column details */}
          <div className="flex-1 rounded-xl border overflow-hidden">
            {selectedTable ? (
              <div className="overflow-auto max-h-[70vh]">
                <div className="sticky top-0 gradient-header-panel border-b px-4 py-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <Columns3 className="h-5 w-5 text-muted-foreground" />
                    <h3 className="font-semibold">{selectedTable.name}</h3>
                    <Badge variant="secondary" className="text-xs">
                      {selectedTable.schema}
                    </Badge>
                    {selectedTable.type === 'VIEW' && (
                      <Badge variant="outline" className="text-xs">VIEW</Badge>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {selectedTable.columns.length} columns
                    </span>
                  </div>
                </div>
                <div className="divide-y">
                  {selectedTable.columns.map((col: ColumnInfo, colIdx: number) => (
                    <div key={col.name} className={`flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30 transition-colors ${colIdx % 2 === 0 ? 'alt-row-even' : 'alt-row-odd'}`}>
                      <div className="w-40 flex items-center gap-1.5 font-mono text-sm">
                        {col.isPrimaryKey && (
                          <Key className="h-3.5 w-3.5 text-amber-500" />
                        )}
                        {col.isForeignKey && (
                          <Link className="h-3.5 w-3.5 text-teal-500" />
                        )}
                        {col.isIdentity && (
                          <Hash className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        <span className={col.isPrimaryKey ? 'font-semibold text-amber-700 dark:text-amber-400' : ''}>
                          {col.name}
                        </span>
                      </div>
                      <Badge variant={getTypeBadgeVariant(col.dataType)} className="text-[11px] font-mono shrink-0">
                        <Type className="h-2.5 w-2.5 mr-1" />
                        {col.dataType.toUpperCase()}
                        {col.maxLength && col.maxLength > 0 && !['int', 'bigint', 'smallint', 'tinyint', 'datetime', 'datetime2', 'date', 'time', 'bit', 'float', 'real', 'money', 'smallmoney', 'decimal', 'numeric'].includes(col.dataType.toLowerCase()) && `(${col.maxLength})`}
                        {col.numericPrecision && col.numericScale && ['decimal', 'numeric'].includes(col.dataType.toLowerCase()) && `(${col.numericPrecision},${col.numericScale})`}
                      </Badge>
                      <div className="flex items-center gap-2 ml-auto">
                        {col.isNullable ? (
                          <Badge variant="outline" className="text-[10px] px-1.5 gap-1">
                            <ToggleLeft className="h-2.5 w-2.5" />
                            NULLABLE
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px] px-1.5 gap-1">
                            REQUIRED
                          </Badge>
                        )}
                        {col.defaultValue && (
                          <span className="text-xs text-muted-foreground font-mono max-w-32 truncate" title={col.defaultValue}>
                            = {col.defaultValue}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/30 p-4 mb-4 empty-state-ring">
                  <Eye className="h-10 w-10 text-emerald-500" />
                </div>
                <h3 className="font-medium mb-1">Select a Table</h3>
                <p className="text-sm text-muted-foreground">
                  Click on a table from the list to view its columns and schema details
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
