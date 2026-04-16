'use client';

import { useState, useMemo } from 'react';
import { useAppStore, type TableSchema } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Code2,
  Copy,
  Check,
  Database,
  Terminal,
  Link2,
} from 'lucide-react';
import { toast } from 'sonner';

type Operation = 'GET_LIST' | 'GET_BY_ID' | 'POST_CREATE' | 'PUT_UPDATE' | 'DELETE';
type Language = 'curl' | 'javascript' | 'python' | 'csharp';

const OPERATIONS: { value: Operation; label: string; method: string; color: string }[] = [
  { value: 'GET_LIST', label: 'GET List', method: 'GET', color: 'text-emerald-600 dark:text-emerald-400' },
  { value: 'GET_BY_ID', label: 'GET by ID', method: 'GET', color: 'text-emerald-600 dark:text-emerald-400' },
  { value: 'POST_CREATE', label: 'POST Create', method: 'POST', color: 'text-amber-600 dark:text-amber-400' },
  { value: 'PUT_UPDATE', label: 'PUT Update', method: 'PUT', color: 'text-teal-600 dark:text-teal-400' },
  { value: 'DELETE', label: 'DELETE', method: 'DELETE', color: 'text-red-500 dark:text-red-400' },
];

const LANGUAGES: { value: Language; label: string; icon: string }[] = [
  { value: 'curl', label: 'cURL', icon: '>' },
  { value: 'javascript', label: 'JavaScript', icon: 'JS' },
  { value: 'python', label: 'Python', icon: 'Py' },
  { value: 'csharp', label: 'C#', icon: 'C#' },
];

export default function CodeSnippets() {
  const { activeConnection, tables } = useAppStore();
  const [selectedTable, setSelectedTable] = useState('');
  const [operation, setOperation] = useState<Operation>('GET_LIST');
  const [language, setLanguage] = useState<Language>('curl');
  const [copied, setCopied] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [contentKey, setContentKey] = useState(0);

  const tableOptions = tables.filter((t) => t.type === 'BASE TABLE');
  const currentTable = tables.find((t) => t.name === selectedTable);

  const snippet = useMemo(() => {
    if (!selectedTable || !activeConnection) return '';

    const baseUrl = `http://localhost:3000/api/crud`;
    const connId = activeConnection.id;
    const pkColumn = currentTable?.columns.find((c) => c.isPrimaryKey)?.name || 'id';

    return generateSnippet(language, operation, baseUrl, connId, selectedTable, pkColumn, currentTable);
  }, [language, operation, selectedTable, activeConnection, currentTable]);

  const apiUrl = activeConnection && selectedTable
    ? `http://localhost:3000/api/crud/${activeConnection.id}/${selectedTable}`
    : '';

  const handleCopy = async () => {
    if (!snippet) return;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleCopyUrl = async () => {
    if (!apiUrl) return;
    try {
      await navigator.clipboard.writeText(apiUrl);
      setUrlCopied(true);
      toast.success('API URL copied');
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      toast.error('Failed to copy URL');
    }
  };

  // Trigger content fade when operation changes
  const handleOperationChange = (v: string) => {
    setOperation(v as Operation);
    setContentKey((prev) => prev + 1);
  };

  const handleLanguageChange = (v: string) => {
    setLanguage(v as Language);
    setContentKey((prev) => prev + 1);
  };

  const snippetLines = snippet ? snippet.split('\n') : [];

  const activeOp = OPERATIONS.find((o) => o.value === operation);

  if (!activeConnection) {
    return (
      <div className="space-y-6">
        <Card className="card-polish rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-teal-50 dark:bg-teal-950/30 p-4 mb-4 empty-state-icon">
              <Database className="h-8 w-8 text-teal-500" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No Connection</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Connect to a MSSQL database first to generate code snippets.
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
            <div className="rounded-full bg-rose-50 dark:bg-rose-950/30 p-4 mb-4 empty-state-icon">
              <Code2 className="h-8 w-8 text-rose-500" />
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
      {/* Configuration */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Code2 className="h-4 w-4 text-emerald-500" />
            Code Snippet Generator
          </CardTitle>
          <CardDescription>
            Generate ready-to-use API integration code for your tables
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Table selector */}
            <div className="flex-1 min-w-0">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Table
              </label>
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a table..." />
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

            {/* Operation selector */}
            <div className="sm:w-48">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Operation
              </label>
              <Select value={operation} onValueChange={handleOperationChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPERATIONS.map((op) => (
                    <SelectItem key={op.value} value={op.value}>
                      <span className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] font-mono font-bold ${op.color}`}
                        >
                          {op.method}
                        </Badge>
                        {op.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Code Display */}
      <Card className="card-polish rounded-xl">
        <CardContent className="p-4">
          {!selectedTable ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/30 p-4 mb-4 empty-state-ring">
                <Code2 className="h-8 w-8 text-emerald-500" />
              </div>
              <h3 className="font-semibold text-lg mb-1">Select a Table</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                Choose a table and operation to generate code snippets.
              </p>
            </div>
          ) : (
            <>
              {/* Language tabs + copy button */}
              <div className="flex items-center justify-between mb-3">
                <Tabs value={language} onValueChange={handleLanguageChange}>
                  <TabsList className="h-8">
                    {LANGUAGES.map((lang) => (
                      <TabsTrigger key={lang.value} value={lang.value} className="text-xs px-3 h-7">
                        <span className="font-mono font-bold text-[10px] mr-1.5 bg-muted rounded px-1 py-0.5">
                          {lang.icon}
                        </span>
                        {lang.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyUrl}
                    className="gap-1.5 h-8"
                  >
                    {urlCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" />
                        Copy URL
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="gap-1.5 h-8"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Method badge */}
              {activeOp && (
                <div className="mb-2">
                  <Badge
                    variant="secondary"
                    className={`font-mono font-bold text-xs ${activeOp.color}`}
                  >
                    {activeOp.method}
                  </Badge>
                  <span className="text-xs text-muted-foreground ml-2">{activeOp.label}</span>
                </div>
              )}

              {/* Code block with animated gradient border */}
              <div className="content-fade" key={contentKey}>
              <div className="relative rounded-lg bg-zinc-950 dark:bg-zinc-900 border border-zinc-800 overflow-hidden code-gradient-border">
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-zinc-800">
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                    <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                    <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono ml-2">
                    {selectedTable}.{operation.toLowerCase()}
                  </span>
                </div>
                <div className="flex overflow-x-auto max-h-[500px]">
                  {snippetLines.length > 0 && (
                    <div className="flex-shrink-0 select-none border-r border-zinc-800">
                      <pre className="p-4 text-right text-[10px] text-zinc-600 font-mono leading-relaxed">
                        {snippetLines.map((_, i) => (
                          <div key={i}>{i + 1}</div>
                        ))}
                      </pre>
                    </div>
                  )}
                  <pre className="p-4 overflow-x-auto">
                    <code className="text-sm text-emerald-400 font-mono leading-relaxed whitespace-pre">
                      {snippet || '// Select a table to generate code'}
                    </code>
                  </pre>
                </div>
              </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Table schema hint */}
      {currentTable && (
        <Card className="card-polish rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Terminal className="h-4 w-4 text-muted-foreground" />
              Table Schema Reference
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {currentTable.columns.map((col) => (
                <div
                  key={col.name}
                  className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono font-medium truncate">{col.name}</span>
                  <span className="text-muted-foreground shrink-0">{col.dataType}</span>
                  {col.isPrimaryKey && (
                    <Badge variant="secondary" className="text-[9px] px-1 h-4 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400">
                      PK
                    </Badge>
                  )}
                  {col.isIdentity && (
                    <Badge variant="secondary" className="text-[9px] px-1 h-4 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400">
                      ID
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function generateSnippet(
  lang: Language,
  op: Operation,
  baseUrl: string,
  connId: string,
  tableName: string,
  pkColumn: string,
  tableSchema?: TableSchema
): string {
  const url = `${baseUrl}/${connId}/${tableName}`;
  const nonPkColumns = tableSchema?.columns.filter((c) => !c.isIdentity) || [];
  const sampleBody = nonPkColumns.slice(0, 5).reduce(
    (acc, col) => {
      acc[col.name] = getSampleValue(col.dataType);
      return acc;
    },
    {} as Record<string, string>
  );

  switch (lang) {
    case 'curl':
      return generateCurl(op, url, pkColumn, sampleBody);
    case 'javascript':
      return generateJavaScript(op, url, pkColumn, sampleBody);
    case 'python':
      return generatePython(op, url, pkColumn, sampleBody);
    case 'csharp':
      return generateCSharp(op, url, pkColumn, sampleBody);
    default:
      return '';
  }
}

function generateCurl(
  op: Operation,
  url: string,
  pkColumn: string,
  sampleBody: Record<string, string>
): string {
  const body = JSON.stringify(sampleBody, null, 2);

  switch (op) {
    case 'GET_LIST':
      return `# List all records with pagination
curl -X GET "${url}?page=1&pageSize=100" \\
  -H "Accept: application/json"

# With sorting
curl -X GET "${url}?page=1&pageSize=100&orderBy=${pkColumn}&orderDir=DESC" \\
  -H "Accept: application/json"

# With search filter
curl -X GET "${url}?search=john&page=1&pageSize=25" \\
  -H "Accept: application/json"`;

    case 'GET_BY_ID':
      return `# Get a single record by ID
curl -X GET "${url}?id=1" \\
  -H "Accept: application/json"`;

    case 'POST_CREATE':
      return `# Create a new record
curl -X POST "${url}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '${body}'`;

    case 'PUT_UPDATE':
      return `# Update an existing record
curl -X PUT "${url}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
  "id": 1,
${Object.entries(sampleBody).map(([k, v]) => `  "${k}": "${v}"`).join(',\n')}
}'`;

    case 'DELETE':
      return `# Delete a record by ID
curl -X DELETE "${url}?id=1" \\
  -H "Accept: application/json"`;
  }
}

function generateJavaScript(
  op: Operation,
  url: string,
  pkColumn: string,
  sampleBody: Record<string, string>
): string {
  const body = JSON.stringify(sampleBody, null, 2);

  switch (op) {
    case 'GET_LIST':
      return `// Fetch paginated list
async function getRecords(page = 1, pageSize = 100) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  const response = await fetch(\`${url}?\${params}\`);
  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

  const result = await response.json();
  console.log(\`Total: \${result.count}, Showing: \${result.data.length}\`);
  return result;
}

// With sorting
const sorted = await getRecords(1, 100);
const sortedUrl = \`${url}?orderBy=${pkColumn}&orderDir=DESC\`;

// Search
const searchUrl = \`${url}?search=query&page=1&pageSize=25\`;
`;

    case 'GET_BY_ID':
      return `// Fetch a single record by ID
async function getById(id) {
  const response = await fetch(\`${url}?id=\${id}\`);
  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

  const result = await response.json();
  return result.data;
}

const record = await getById(1);
console.log(record);`;

    case 'POST_CREATE':
      return `// Create a new record
async function createRecord(data) {
  const response = await fetch('${url}', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
  return await response.json();
}

const newRecord = await createRecord(${body});
console.log('Created:', newRecord);`;

    case 'PUT_UPDATE':
      return `// Update an existing record
async function updateRecord(id, data) {
  const response = await fetch('${url}', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...data }),
  });

  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
  return await response.json();
}

const updated = await updateRecord(1, ${body});
console.log('Updated:', updated);`;

    case 'DELETE':
      return `// Delete a record by ID
async function deleteRecord(id) {
  const response = await fetch(\`${url}?id=\${id}\`, {
    method: 'DELETE',
  });

  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
  return await response.json();
}

const deleted = await deleteRecord(1);
console.log('Deleted:', deleted);`;
  }
}

function generatePython(
  op: Operation,
  url: string,
  pkColumn: string,
  sampleBody: Record<string, string>
): string {
  const body = JSON.stringify(sampleBody, null, 2);

  switch (op) {
    case 'GET_LIST':
      return `import requests

BASE_URL = "${url}"

# Fetch paginated list
response = requests.get(BASE_URL, params={
    "page": 1,
    "pageSize": 100,
})
result = response.json()
print(f"Total: {result['count']}, Showing: {len(result['data'])}")

# With sorting
response = requests.get(BASE_URL, params={
    "page": 1,
    "pageSize": 100,
    "orderBy": "${pkColumn}",
    "orderDir": "DESC",
})

# Search
response = requests.get(BASE_URL, params={
    "search": "query",
    "page": 1,
    "pageSize": 25,
})`;

    case 'GET_BY_ID':
      return `import requests

BASE_URL = "${url}"

# Fetch a single record by ID
response = requests.get(BASE_URL, params={"id": 1})
result = response.json()
print(result["data"])`;

    case 'POST_CREATE':
      return `import requests

BASE_URL = "${url}"

# Create a new record
payload = ${body}

response = requests.post(BASE_URL, json=payload)
result = response.json()
print("Created:", result)`;

    case 'PUT_UPDATE':
      return `import requests

BASE_URL = "${url}"

# Update an existing record
payload = {
    "id": 1,
${Object.entries(sampleBody).map(([k, v]) => `    "${k}": "${v}"`).join(',\n')}
}

response = requests.put(BASE_URL, json=payload)
result = response.json()
print("Updated:", result)`;

    case 'DELETE':
      return `import requests

BASE_URL = "${url}"

# Delete a record by ID
response = requests.delete(BASE_URL, params={"id": 1})
result = response.json()
print("Deleted:", result)`;
  }
}

function generateCSharp(
  op: Operation,
  url: string,
  pkColumn: string,
  sampleBody: Record<string, string>
): string {
  const bodyEntries = Object.entries(sampleBody)
    .map(([k, v]) => `    { "${k}", "${v}" }`)
    .join(',\n');

  switch (op) {
    case 'GET_LIST':
      return `using System.Net.Http;
using System.Text.Json;

var client = new HttpClient();
var baseUrl = "${url}";

// Fetch paginated list
var response = await client.GetAsync(
    $"{baseUrl}?page=1&pageSize=100");
var json = await response.Content.ReadAsStringAsync();
var result = JsonDocument.Parse(json);

Console.WriteLine($"Total: {result.RootElement.GetProperty("count")}");

// With sorting
response = await client.GetAsync(
    $"{baseUrl}?orderBy=${pkColumn}&orderDir=DESC&page=1&pageSize=100");`;

    case 'GET_BY_ID':
      return `using System.Net.Http;
using System.Text.Json;

var client = new HttpClient();
var baseUrl = "${url}";

// Fetch a single record by ID
var response = await client.GetAsync($"{baseUrl}?id=1");
var json = await response.Content.ReadAsStringAsync();
var result = JsonDocument.Parse(json);

Console.WriteLine(result.RootElement.GetProperty("data"));`;

    case 'POST_CREATE':
      return `using System.Net.Http;
using System.Text;
using System.Text.Json;

var client = new HttpClient();
var url = "${url}";

var payload = new Dictionary<string, string>
{
${bodyEntries}
};

var json = JsonSerializer.Serialize(payload);
var content = new StringContent(json, Encoding.UTF8, "application/json");

var response = await client.PostAsync(url, content);
var result = await response.Content.ReadAsStringAsync();

Console.WriteLine($"Created: {result}");`;

    case 'PUT_UPDATE':
      return `using System.Net.Http;
using System.Text;
using System.Text.Json;

var client = new HttpClient();
var url = "${url}";

var payload = new Dictionary<string, object>
{
    { "id", 1 },
${bodyEntries}
};

var json = JsonSerializer.Serialize(payload);
var content = new StringContent(json, Encoding.UTF8, "application/json");

var response = await client.PutAsync(url, content);
var result = await response.Content.ReadAsStringAsync();

Console.WriteLine($"Updated: {result}");`;

    case 'DELETE':
      return `using System.Net.Http;

var client = new HttpClient();
var baseUrl = "${url}";

// Delete a record by ID
var response = await client.DeleteAsync($"{baseUrl}?id=1");
var result = await response.Content.ReadAsStringAsync();

Console.WriteLine($"Deleted: {result}");`;
  }
}

function getSampleValue(dataType: string): string {
  const lower = dataType.toLowerCase();
  if (lower.includes('int') || lower.includes('numeric') || lower.includes('decimal') || lower.includes('money')) {
    return '0';
  }
  if (lower.includes('bit') || lower.includes('bool')) {
    return 'true';
  }
  if (lower.includes('date') || lower.includes('time')) {
    return '2024-01-01';
  }
  if (lower.includes('uniqueidentifier') || lower.includes('guid')) {
    return '00000000-0000-0000-0000-000000000000';
  }
  return 'sample_value';
}
