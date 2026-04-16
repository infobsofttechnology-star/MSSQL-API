'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  BookOpen,
  Search,
  Plus,
  Star,
  Trash2,
  ChevronDown,
  ChevronRight,
  Code2,
  LayoutGrid,
  Zap,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';

export interface QueryTemplate {
  id: string;
  name: string;
  description: string;
  query: string;
  category: string;
  isCustom?: boolean;
}

interface QueryTemplatesProps {
  onSelectTemplate: (query: string) => void;
  currentQuery: string;
}

const STORAGE_KEY = 'mssql-api-custom-templates';

const builtinTemplates: QueryTemplate[] = [
  // Basic Queries
  {
    id: 'bt-1',
    name: 'Select Top N',
    description: 'Retrieve top N rows from a table',
    query: 'SELECT TOP {N} *\nFROM [table_name]\nORDER BY [column_name] DESC',
    category: 'Basic Queries',
  },
  {
    id: 'bt-2',
    name: 'Table Info',
    description: 'Get table structure with column details',
    query: `SELECT
    c.COLUMN_NAME,
    c.DATA_TYPE,
    c.CHARACTER_MAXIMUM_LENGTH,
    c.NUMERIC_PRECISION,
    c.IS_NULLABLE,
    COLUMNPROPERTY(OBJECT_ID(c.TABLE_NAME), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
    pk.COLUMN_NAME AS PrimaryKey
FROM INFORMATION_SCHEMA.COLUMNS c
LEFT JOIN (
    SELECT ku.TABLE_CATALOG, ku.TABLE_SCHEMA, ku.TABLE_NAME, ku.COLUMN_NAME
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
    INNER JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku
        ON tc.CONSTRAINT_TYPE = 'PRIMARY KEY'
        AND tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
) pk
    ON c.TABLE_CATALOG = pk.TABLE_CATALOG
    AND c.TABLE_SCHEMA = pk.TABLE_SCHEMA
    AND c.TABLE_NAME = pk.TABLE_NAME
    AND c.COLUMN_NAME = pk.COLUMN_NAME
WHERE c.TABLE_NAME = '[table_name]'
ORDER BY c.ORDINAL_POSITION`,
    category: 'Basic Queries',
  },
  {
    id: 'bt-3',
    name: 'Row Count',
    description: 'COUNT(*) with GROUP BY summary',
    query: `SELECT
    [group_column] AS Category,
    COUNT(*) AS RowCount
FROM [table_name]
GROUP BY [group_column]
ORDER BY RowCount DESC`,
    category: 'Basic Queries',
  },
  {
    id: 'bt-4',
    name: 'Recent Inserts',
    description: 'TOP 100 rows ordered by creation date',
    query: `SELECT TOP 100 *\nFROM [table_name]\nWHERE [created_at_column] IS NOT NULL\nORDER BY [created_at_column] DESC`,
    category: 'Basic Queries',
  },
  {
    id: 'bt-5',
    name: 'Search Pattern',
    description: 'LIKE search template with multiple columns',
    query: `SELECT *\nFROM [table_name]\nWHERE [column_name] LIKE '%[search_term]%'\nORDER BY [column_name]`,
    category: 'Basic Queries',
  },
  // Performance
  {
    id: 'bt-6',
    name: 'Index Analysis',
    description: 'Query indexes for a specific table',
    query: `SELECT
    i.name AS IndexName,
    i.type_desc AS IndexType,
    i.is_unique AS IsUnique,
    i.is_primary_key AS IsPrimaryKey,
    STRING_AGG(c.name, ', ') WITHIN GROUP (ORDER BY ic.key_ordinal) AS Columns
FROM sys.indexes i
INNER JOIN sys.index_columns ic ON i.object_id = ic.object_id AND i.index_id = ic.index_id
INNER JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
WHERE i.object_id = OBJECT_ID('[table_name]')
GROUP BY i.name, i.type_desc, i.is_unique, i.is_primary_key
ORDER BY i.name`,
    category: 'Performance',
  },
  {
    id: 'bt-7',
    name: 'Missing Indexes',
    description: 'Find missing indexes suggested by SQL Server',
    query: `SELECT TOP 20
    ROUND(avg_total_user_cost * avg_user_impact * (user_seeks + user_scans), 0) AS ImprovementMeasure,
    DB_NAME(d.database_id) AS DatabaseName,
    d.equality_columns,
    d.inequality_columns,
    d.included_columns,
    user_seeks,
    user_scans,
    ROUND(avg_total_user_cost, 2) AS AvgTotalUserCost,
    ROUND(avg_user_impact, 2) AS AvgUserImpact
FROM sys.dm_db_missing_index_groups g
INNER JOIN sys.dm_db_missing_index_group_stats gs ON g.index_group_handle = gs.group_handle
INNER JOIN sys.dm_db_missing_index_details d ON g.index_handle = d.index_handle
WHERE DB_NAME(d.database_id) = DB_NAME()
ORDER BY ImprovementMeasure DESC`,
    category: 'Performance',
  },
  {
    id: 'bt-8',
    name: 'Top Slow Queries',
    description: 'Find the slowest queries in the cache',
    query: `SELECT TOP 10
    SUBSTRING(qt.text, (qs.statement_start_offset/2)+1,
        ((CASE qs.statement_end_offset
            WHEN -1 THEN DATALENGTH(qt.text)
            ELSE qs.statement_end_offset
        END - qs.statement_start_offset)/2) + 1) AS QueryText,
    qs.execution_count AS ExecutionCount,
    qs.total_worker_time / 1000 AS TotalWorkerTimeMS,
    qs.total_elapsed_time / 1000 AS TotalElapsedTimeMS,
    qs.total_logical_reads AS TotalLogicalReads,
    qs.total_physical_reads AS TotalPhysicalReads,
    (qs.total_elapsed_time / 1000) / qs.execution_count AS AvgElapsedTimeMS,
    q.dbid AS DatabaseID,
    qs.plan_handle AS PlanHandle
FROM sys.dm_exec_query_stats qs
CROSS APPLY sys.dm_exec_sql_text(qs.sql_handle) qt
ORDER BY qs.total_elapsed_time DESC`,
    category: 'Performance',
  },
  // System
  {
    id: 'bt-9',
    name: 'Deadlock Query',
    description: 'System deadlock information',
    query: `SELECT
    xdr.value('@timestamp', 'datetime2') AS DeadlockTime,
    xdr.value('(./victim-list/victimProcess/@id)[1]', 'varchar(50)') AS VictimProcessID,
    xdr.query('.') AS DeadlockGraph
FROM
(
    SELECT CAST(event_data AS XML) AS TargetData
    FROM sys.fn_xe_file_target_read_file(
        'system_health*.xel',
        NULL, NULL, NULL
    )
) AS ed
CROSS APPLY TargetData.nodes('//event[@name="xml_deadlock_report"]') AS xdr(xdr)
WHERE xdr.value('(./@timestamp)[1]', 'datetime2') > DATEADD(HOUR, -24, GETUTCDATE())
ORDER BY DeadlockTime DESC`,
    category: 'System',
  },
  {
    id: 'bt-10',
    name: 'Blocking Sessions',
    description: 'Find current blocking sessions',
    query: `SELECT
    blocked.session_id AS BlockedSessionID,
    blocked.wait_type AS WaitType,
    blocked.wait_time AS WaitTimeMS,
    blocked.wait_resource AS WaitResource,
    blocked.blocking_session_id AS BlockingSessionID,
    blocking_program.name AS BlockingProgram,
    DB_NAME(blocked.database_id) AS DatabaseName,
    blocked_sql.text AS BlockedQuery,
    blocking_sql.text AS BlockingQuery
FROM sys.dm_exec_requests blocked
INNER JOIN sys.dm_exec_sessions blocked_session ON blocked.session_id = blocked_session.session_id
LEFT JOIN sys.dm_exec_sessions blocking_session ON blocked.blocking_session_id = blocking_session.session_id
LEFT JOIN sys.dm_exec_requests blocking ON blocked.blocking_session_id = blocking.session_id
LEFT JOIN sys.dm_exec_connections blocking_conn ON blocked.blocking_session_id = blocking_conn.session_id
CROSS APPLY sys.dm_exec_sql_text(blocked.sql_handle) blocked_sql
OUTER APPLY sys.dm_exec_sql_text(blocking.sql_handle) blocking_sql
LEFT JOIN sys.dm_programs blocking_program ON blocking_conn.most_recent_session_id = blocking_program.session_id
WHERE blocked.blocking_session_id <> 0
ORDER BY blocked.wait_time DESC`,
    category: 'System',
  },
  {
    id: 'bt-11',
    name: 'Active Connections',
    description: 'View all active database connections',
    query: `SELECT
    session_id AS SessionID,
    login_name AS LoginName,
    host_name AS HostName,
    DB_NAME(database_id) AS DatabaseName,
    status AS Status,
    command AS Command,
    wait_type AS WaitType,
    wait_time AS WaitTimeMS,
    cpu_time AS CPUTimeMS,
    total_elapsed_time AS ElapsedTimeMS,
    reads AS Reads,
    writes AS Writes,
    logical_reads AS LogicalReads
FROM sys.dm_exec_sessions s
INNER JOIN sys.dm_exec_requests r ON s.session_id = r.session_id
WHERE s.is_user_process = 1
ORDER BY total_elapsed_time DESC`,
    category: 'System',
  },
  {
    id: 'bt-12',
    name: 'Database Size',
    description: 'Check database file sizes and usage',
    query: `SELECT
    DB_NAME(d.database_id) AS DatabaseName,
    m.name AS LogicalName,
    m.type_desc AS FileType,
    m.physical_name AS PhysicalPath,
    CAST(m.size * 8.0 / 1024 AS DECIMAL(10, 2)) AS SizeMB,
    CAST(CASE WHEN m.size > 0 THEN m.size * 100.0 / (SELECT CAST(SUM(size) AS FLOAT) FROM sys.database_files) ELSE 0 END AS DECIMAL(5, 2)) AS PercentOfTotal
FROM sys.master_files m
INNER JOIN sys.databases d ON m.database_id = d.database_id
WHERE d.name = DB_NAME()
ORDER BY m.type_desc, m.name`,
    category: 'System',
  },
];

const categories = [
  { name: 'Basic Queries', icon: Code2, color: 'text-emerald-600 dark:text-emerald-400' },
  { name: 'Performance', icon: Zap, color: 'text-amber-600 dark:text-amber-400' },
  { name: 'System', icon: Shield, color: 'text-rose-600 dark:text-rose-400' },
];

function loadCustomTemplates(): QueryTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export default function QueryTemplates({ onSelectTemplate, currentQuery }: QueryTemplatesProps) {
  const [customTemplates, setCustomTemplates] = useState<QueryTemplate[]>(loadCustomTemplates);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    'Basic Queries': true,
    'Performance': true,
    'System': true,
    'My Templates': true,
  });
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateCategory, setNewTemplateCategory] = useState('Basic Queries');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');

  const saveCustomTemplates = (templates: QueryTemplate[]) => {
    setCustomTemplates(templates);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
    } catch {
      toast.error('Failed to save template to local storage');
    }
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleSaveAsTemplate = () => {
    if (!currentQuery.trim()) {
      toast.error('No query to save');
      return;
    }
    if (!newTemplateName.trim()) {
      toast.error('Please enter a template name');
      return;
    }
    const template: QueryTemplate = {
      id: `custom-${Date.now()}`,
      name: newTemplateName.trim(),
      description: newTemplateDescription.trim() || 'Custom template',
      query: currentQuery.trim(),
      category: newTemplateCategory,
      isCustom: true,
    };
    saveCustomTemplates([...customTemplates, template]);
    setShowSaveDialog(false);
    setNewTemplateName('');
    setNewTemplateDescription('');
    toast.success(`Template "${template.name}" saved`);
  };

  const handleDeleteTemplate = (id: string) => {
    const updated = customTemplates.filter((t) => t.id !== id);
    saveCustomTemplates(updated);
    toast.success('Template deleted');
  };

  const filterTemplates = (templates: QueryTemplate[]) => {
    if (!searchTerm.trim()) return templates;
    const term = searchTerm.toLowerCase();
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(term) ||
        t.description.toLowerCase().includes(term) ||
        t.query.toLowerCase().includes(term)
    );
  };

  const allCategories = customTemplates.length > 0
    ? [...categories, { name: 'My Templates', icon: Star, color: 'text-teal-600 dark:text-teal-400' }]
    : categories;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-semibold text-sm">Query Templates</h3>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => setShowSaveDialog(true)}
            disabled={!currentQuery.trim()}
          >
            <Plus className="h-3 w-3" />
            Save Current
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-8 text-xs pl-8"
          />
        </div>
      </div>

      {/* Templates List */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {allCategories.map((cat) => {
            const catTemplates = cat.name === 'My Templates'
              ? filterTemplates(customTemplates)
              : filterTemplates(builtinTemplates.filter((t) => t.category === cat.name));

            if (catTemplates.length === 0) return null;

            const isExpanded = expandedCategories[cat.name] !== false;
            const CatIcon = cat.icon;

            return (
              <div key={cat.name}>
                <button
                  onClick={() => toggleCategory(cat.name)}
                  className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md hover:bg-muted/50 transition-colors"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <CatIcon className={`h-3.5 w-3.5 ${cat.color}`} />
                  <span className="text-xs font-semibold">{cat.name}</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 h-4 ml-auto">
                    {catTemplates.length}
                  </Badge>
                </button>

                {isExpanded && (
                  <div className="ml-5 mt-1 space-y-1">
                    {catTemplates.map((template) => (
                      <div
                        key={template.id}
                        className="group relative rounded-lg border p-2.5 cursor-pointer transition-all hover:border-emerald-500/40 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
                        onClick={() => {
                          onSelectTemplate(template.query);
                          toast.success(`Template "${template.name}" loaded`);
                        }}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <BookOpen className="h-3 w-3 text-muted-foreground shrink-0" />
                              <span className="text-xs font-medium truncate">{template.name}</span>
                              {template.isCustom && (
                                <Star className="h-3 w-3 text-teal-500 fill-teal-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                              {template.description}
                            </p>
                          </div>
                          {template.isCustom && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTemplate(template.id);
                              }}
                            >
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-rose-500" />
                            </Button>
                          )}
                        </div>
                        <pre className="text-[10px] font-mono text-muted-foreground mt-1.5 max-h-10 overflow-hidden line-clamp-2 bg-muted/50 rounded px-1.5 py-1">
                          {template.query}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {searchTerm && allCategories.every((cat) => {
            const catTemplates = cat.name === 'My Templates'
              ? filterTemplates(customTemplates)
              : filterTemplates(builtinTemplates.filter((t) => t.category === cat.name));
            return catTemplates.length === 0;
          }) && (
            <div className="text-center py-6 text-muted-foreground">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">No templates match your search</p>
            </div>
          )}

          {!searchTerm && customTemplates.length === 0 && (
            <div className="text-center py-4 px-2">
              <p className="text-[10px] text-muted-foreground">
                Click &quot;Save Current&quot; to create your own templates
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Save as Template Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save as Template</DialogTitle>
            <DialogDescription>
              Save the current query as a reusable template
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Template Name</label>
              <Input
                placeholder="My Query Template"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Input
                placeholder="Brief description of what this template does"
                value={newTemplateDescription}
                onChange={(e) => setNewTemplateDescription(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={newTemplateCategory} onValueChange={setNewTemplateCategory}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.name} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Query Preview</label>
              <pre className="text-xs font-mono bg-muted rounded-md p-3 max-h-32 overflow-auto">
                {currentQuery.length > 300 ? currentQuery.slice(0, 300) + '...' : currentQuery}
              </pre>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAsTemplate} className="gap-1.5">
              <Star className="h-3.5 w-3.5" />
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
