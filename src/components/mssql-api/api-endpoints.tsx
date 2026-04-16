'use client';

import { useState } from 'react';
import { useAppStore, type TableSchema } from './store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Copy,
  Check,
  Search,
  Table2,
  Code,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';

interface EndpointInfo {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  bodyExample?: string;
  queryExample?: string;
}

const getMethodColor = (method: string) => {
  switch (method) {
    case 'GET': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'POST': return 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400';
    case 'PUT': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    case 'PATCH': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
    case 'DELETE': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getMethodBorderColor = (method: string) => {
  switch (method) {
    case 'GET': return 'method-border-get';
    case 'POST': return 'method-border-post';
    case 'PUT': return 'method-border-put';
    case 'PATCH': return 'method-border-patch';
    case 'DELETE': return 'method-border-delete';
    default: return '';
  }
};

export default function ApiEndpoints() {
  const { activeConnection, tables, setActiveView } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadOpenApiSpec = async () => {
    if (!activeConnection) return;
    setExporting(true);
    try {
      const res = await fetch(`/api/export/openapi?connectionId=${activeConnection.id}`);
      if (!res.ok) {
        toast.error('Failed to generate OpenAPI spec');
        return;
      }
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `openapi-${activeConnection.name.toLowerCase().replace(/\s+/g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('OpenAPI spec downloaded');
    } catch {
      toast.error('Failed to download OpenAPI spec');
    } finally {
      setExporting(false);
    }
  };

  if (!activeConnection) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-5 mb-5 empty-state-ring">
          <Code className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Active Connection</h3>
        <p className="text-muted-foreground text-sm mb-4">Connect to a database to see generated API endpoints</p>
        <Button onClick={() => setActiveView('connections')}>Go to Connections</Button>
      </div>
    );
  }

  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getEndpoints = (table: TableSchema): EndpointInfo[] => {
    const pkColumn = table.columns.find((c) => c.isPrimaryKey)?.name || 'id';
    const nonIdentityColumns = table.columns.filter((c) => !c.isIdentity);
    const bodyFields = nonIdentityColumns.map((c) => `    "${c.name}": ${c.isNullable ? 'null' : c.dataType === 'int' || c.dataType === 'bigint' || c.dataType === 'decimal' || c.dataType === 'float' || c.dataType === 'bit' ? '0' : c.dataType === 'datetime' || c.dataType === 'datetime2' ? '"2024-01-01"' : `"value"`}`).join(',\n');

    return [
      {
        method: 'GET',
        path: `/api/crud/${activeConnection.id}/${table.name}`,
        description: `List all records from ${table.name} with pagination and filtering`,
        queryExample: `?page=1&pageSize=100&orderBy=${pkColumn}&orderDir=DESC&filter_${pkColumn}=value${table.schema !== 'dbo' ? `&schema=${table.schema}` : ''}`,
      },
      {
        method: 'GET',
        path: `/api/crud/${activeConnection.id}/${table.name}?id=1${table.schema !== 'dbo' ? `&schema=${table.schema}` : ''}`,
        description: `Get a single record by ${pkColumn}`,
      },
      {
        method: 'POST',
        path: `/api/crud/${activeConnection.id}/${table.name}${table.schema !== 'dbo' ? `?schema=${table.schema}` : ''}`,
        description: `Create a new record in ${table.name}`,
        bodyExample: `{\n${bodyFields}\n}`,
      },
      {
        method: 'PUT',
        path: `/api/crud/${activeConnection.id}/${table.name}${table.schema !== 'dbo' ? `?schema=${table.schema}` : ''}`,
        description: `Update a record by ${pkColumn}`,
        bodyExample: `{\n  "id": 1,${bodyFields}\n}`,
      },
      {
        method: 'DELETE',
        path: `/api/crud/${activeConnection.id}/${table.name}?id=1${table.schema !== 'dbo' ? `&schema=${table.schema}` : ''}`,
        description: `Delete a record by ${pkColumn}`,
      },
    ];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">API Endpoints</h2>
          <p className="text-muted-foreground">
            Auto-generated CRUD API for {tables.length} tables in {activeConnection.database}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={downloadOpenApiSpec}
            disabled={exporting || tables.length === 0}
          >
            <Download className={`h-3.5 w-3.5 ${exporting ? 'animate-bounce' : ''}`} />
            Download OpenAPI Spec
          </Button>
          <Badge variant="secondary" className="text-sm px-3 py-1 gap-1">
            <Table2 className="h-3.5 w-3.5" />
            {tables.length} tables
          </Badge>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Filter tables..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 input-focus-animate"
        />
      </div>

      <div className="space-y-4">
        {filteredTables.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No tables found. {tables.length > 0 && 'Try adjusting your search.'}
          </div>
        ) : (
          filteredTables.map((table) => {
            const endpoints = getEndpoints(table);
            return (
              <Card key={`${table.schema}.${table.name}`} className="card-polish rounded-xl">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-muted p-2 transition-transform duration-200 group-hover:scale-105">
                      <Table2 className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-base">{table.name}</CardTitle>
                      <CardDescription>
                        {table.columns.length} columns · {table.schema} · {endpoints.length} endpoints
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {endpoints.map((ep, idx) => (
                      <AccordionItem key={idx} value={`${table.name}-${idx}`} className={`border-b last:border-0 rounded-lg ${getMethodBorderColor(ep.method)}`}>
                        <AccordionTrigger className="py-2.5 hover:no-underline">
                          <div className="flex items-center gap-3 flex-1 text-left">
                            <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-bold ${getMethodColor(ep.method)}`}>
                              {ep.method}
                            </span>
                            <code className="text-sm font-mono text-foreground/80 truncate">
                              {ep.path.length > 60 ? '...' + ep.path.slice(-57) : ep.path}
                            </code>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-3 pl-1 pt-1 accordion-expand-content">
                            <p className="text-sm text-muted-foreground">{ep.description}</p>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 rounded-md bg-muted px-3 py-2 text-xs font-mono overflow-x-auto">
                                {ep.path}
                              </code>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 shrink-0"
                                onClick={() => copyToClipboard(ep.path, `${table.name}-path-${idx}`)}
                              >
                                {copiedId === `${table.name}-path-${idx}` ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            </div>
                            {ep.queryExample && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Query Parameters:</p>
                                <code className="block rounded-md bg-muted px-3 py-2 text-xs font-mono overflow-x-auto">
                                  {ep.queryExample}
                                </code>
                              </div>
                            )}
                            {ep.bodyExample && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Request Body:</p>
                                <div className="relative">
                                  <pre className="rounded-md bg-muted px-3 py-2 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                                    {ep.bodyExample}
                                  </pre>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute top-1 right-1 h-6 w-6"
                                    onClick={() => copyToClipboard(ep.bodyExample!, `${table.name}-body-${idx}`)}
                                  >
                                    {copiedId === `${table.name}-body-${idx}` ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
