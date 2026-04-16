'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  TableProperties,
  Search,
  RefreshCw,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Database,
  Inbox,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

interface DataRow {
  [key: string]: unknown;
}

export default function DataExplorer() {
  const { activeConnection, tables } = useAppStore();
  const [selectedTable, setSelectedTable] = useState('');
  const [data, setData] = useState<DataRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [orderBy, setOrderBy] = useState('');
  const [orderDir, setOrderDir] = useState<'ASC' | 'DESC'>('ASC');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [dataLoaded, setDataLoaded] = useState(false);

  const visibleColumns = columns.filter((c) => !hiddenColumns.has(c));

  const tableOptions = tables.filter((t) => t.type === 'BASE TABLE');

  const fetchData = useCallback(async () => {
    if (!activeConnection || !selectedTable) return;

    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });

      if (orderBy) {
        params.set('orderBy', orderBy);
        params.set('orderDir', orderDir);
      }

      if (search.trim()) {
        params.set('search', search.trim());
      }

      const res = await fetch(
        `/api/crud/${activeConnection.id}/${selectedTable}?${params.toString()}`
      );

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || `HTTP ${res.status}`);
      }

      const result = await res.json();

      if (result.success) {
        const rows = Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
        setData(rows);
        setTotalCount(result.count || rows.length);
        if (rows.length > 0) {
          setColumns(Object.keys(rows[0]));
        } else {
          // Use table schema for columns when no data
          const tableSchema = tables.find((t) => t.name === selectedTable);
          if (tableSchema) {
            setColumns(tableSchema.columns.map((c) => c.name));
          } else {
            setColumns([]);
          }
        }
        setDataLoaded(false);
        setTimeout(() => setDataLoaded(true), 50);
      } else {
        setError(result.error || 'Failed to fetch data');
        setData([]);
        setTotalCount(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setData([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [activeConnection, selectedTable, page, pageSize, orderBy, orderDir, search, tables]);

  useEffect(() => {
    if (selectedTable) {
      fetchData();
    }
  }, [fetchData, selectedTable]);

  // Reset pagination when table or page size changes
  useEffect(() => {
    setPage(1);
    setHiddenColumns(new Set());
  }, [selectedTable, pageSize]);

  const handleSort = (col: string) => {
    if (orderBy === col) {
      if (orderDir === 'ASC') {
        setOrderDir('DESC');
      } else {
        // Third click removes sort
        setOrderBy('');
        setOrderDir('ASC');
      }
    } else {
      setOrderBy(col);
      setOrderDir('ASC');
    }
  };

  const exportCSV = () => {
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }

    const csvHeaders = columns.join(',');
    const csvRows = data.map((row) =>
      columns
        .map((col) => {
          const val = row[col];
          const str = val === null || val === undefined ? '' : String(val);
          // Escape quotes and wrap in quotes if contains comma/newline
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(',')
    );

    const csvContent = [csvHeaders, ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedTable}_export.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.length} rows as CSV`);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalCount);

  if (!activeConnection) {
    return (
      <div className="space-y-6">
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/30 p-4 mb-4 empty-state-ring">
              <Database className="h-8 w-8 text-emerald-500" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No Connection</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Connect to a MSSQL database first to explore table data.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (tableOptions.length === 0) {
    return (
      <div className="space-y-6">
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-teal-50 dark:bg-teal-950/30 p-4 mb-4 empty-state-icon">
              <TableProperties className="h-8 w-8 text-teal-500" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No Tables Found</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              No base tables were found in the connected database schema.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="card-polish hover-lift rounded-xl">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Table selector */}
            <div className="flex-1 min-w-0">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Select Table
              </label>
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a table to explore..." />
                </SelectTrigger>
                <SelectContent>
                  {tableOptions.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      <span className="flex items-center gap-2">
                        <Database className="h-3.5 w-3.5 text-emerald-500" />
                        {t.name}
                        <Badge variant="secondary" className="text-[10px] ml-1">
                          {t.columns.length} cols
                        </Badge>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="sm:w-64">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search records..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchData()}
                  className="pl-9 input-focus-animate"
                />
              </div>
            </div>

            {/* Page size */}
            <div className="sm:w-32">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Page Size
              </label>
              <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 25, 50, 100].map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} rows
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actions */}
            <div className="flex items-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchData}
                disabled={!selectedTable || isLoading}
                className="gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportCSV}
                disabled={data.length === 0}
                className="gap-1.5 export-glow"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Column chips row */}
      {selectedTable && visibleColumns.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mr-1">Columns:</span>
          {columns.map((col) => (
            <button
              key={col}
              onClick={() => {
                setHiddenColumns((prev) => {
                  const next = new Set(prev);
                  if (next.has(col)) {
                    next.delete(col);
                  } else {
                    next.add(col);
                  }
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-all duration-150 border ${
                hiddenColumns.has(col)
                  ? 'bg-muted/50 text-muted-foreground/50 border-muted line-through'
                  : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
              }`}
            >
              {col}
              {!hiddenColumns.has(col) && (
                <X className="h-2.5 w-2.5 opacity-60 hover:opacity-100 transition-opacity" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Data Table */}
      {!selectedTable ? (
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/30 p-4 mb-4 empty-state-ring">
              <TableProperties className="h-8 w-8 text-emerald-500" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Select a Table</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Choose a table from the dropdown above to browse its data.
            </p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <Card className="card-polish rounded-xl">
          <CardContent className="p-4 space-y-3">
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
            <div className="flex justify-between pt-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-8 w-32" />
            </div>
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="card-polish rounded-xl border-red-200 dark:border-red-900/50">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-red-50 dark:bg-red-950/30 p-2">
                <Inbox className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-red-600 dark:text-red-400">Error</h3>
                <p className="text-sm text-muted-foreground mt-1">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : data.length === 0 && columns.length === 0 ? (
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-muted p-4 mb-4 empty-state-icon">
              <Inbox className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No Data</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              No data or columns found for this table. It may be empty or the query returned no results.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="card-polish rounded-xl">
          <div className="max-h-[70vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent sticky top-0 bg-card z-10 gradient-header-panel">
                  <TableHead className="w-12 text-center text-xs font-medium text-muted-foreground">
                    #
                  </TableHead>
                  {visibleColumns.map((col) => (
                    <TableHead
                      key={col}
                      className="cursor-pointer select-none text-xs font-medium whitespace-nowrap"
                      onClick={() => handleSort(col)}
                    >
                      <span className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                        {col}
                        {orderBy === col ? (
                          orderDir === 'ASC' ? (
                            <ArrowUp className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-emerald-500" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 text-muted-foreground/40" />
                        )}
                      </span>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={visibleColumns.length + 1}
                      className="h-32 text-center"
                    >
                      <div className="flex flex-col items-center">
                        <Inbox className="h-6 w-6 text-muted-foreground/50 mb-2" />
                        <p className="text-sm text-muted-foreground">
                          No records found
                          {search ? ` matching "${search}"` : ''}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row, rowIdx) => (
                    <TableRow key={rowIdx} className={`text-xs ${rowIdx % 2 === 0 ? 'alt-row-even' : 'alt-row-odd'}`}>
                      <TableCell className="text-center text-muted-foreground font-mono">
                        {startIndex + rowIdx}
                      </TableCell>
                      {visibleColumns.map((col) => (
                        <TableCell key={col} className="max-w-xs truncate font-mono text-xs">
                          {renderCellValue(row[col])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t px-4 py-3">
            <div className={`text-xs text-muted-foreground ${dataLoaded ? 'row-count-animate' : ''}`}>
              {totalCount > 0 ? (
                <>
                  Showing <span className="font-medium text-foreground">{startIndex}</span> to{' '}
                  <span className="font-medium text-foreground">{endIndex}</span> of{' '}
                  <span className="font-medium text-foreground">{totalCount.toLocaleString()}</span>{' '}
                  records
                </>
              ) : (
                'No records'
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="h-8 gap-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="text-xs font-medium px-2">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="h-8 gap-1"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function renderCellValue(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  if (typeof value === 'string' && value.length > 100) {
    return value.substring(0, 100) + '...';
  }
  return String(value);
}
