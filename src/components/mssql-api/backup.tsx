'use client';

import { useState } from 'react';
import { useAppStore } from './store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { HardDrive, Download, Upload, AlertTriangle, CheckCircle2, FileJson, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface BackupData {
  version: string;
  exportedAt: string;
  connections: {
    name: string;
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    encrypt: boolean;
    isActive: boolean;
  }[];
}

export default function BackupRestore() {
  const { connections, loadConnections } = useAppStore();
  const [restoring, setRestoring] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<BackupData | null>(null);
  const [imported, setImported] = useState(0);
  const [skipped, setSkipped] = useState(0);

  const createBackup = async () => {
    try {
      const res = await fetch('/api/connections/backup');
      const data = await res.json();

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mssql-api-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Backup created with ${data.connections?.length || 0} connections`);
    } catch {
      toast.error('Failed to create backup');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string) as BackupData;
        if (!data.connections || !Array.isArray(data.connections)) {
          toast.error('Invalid backup file: missing connections data');
          return;
        }
        setPreviewData(data);
        setShowPreview(true);
      } catch {
        toast.error('Failed to parse backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const restoreBackup = async () => {
    if (!previewData) return;
    setRestoring(true);

    try {
      const res = await fetch('/api/connections/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(previewData),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || 'Failed to restore backup');
        return;
      }

      setImported(data.imported);
      setSkipped(data.skipped);
      toast.success(`Restored: ${data.imported} imported, ${data.skipped} skipped`);
      setShowPreview(false);
      setPreviewData(null);
      await loadConnections();
    } catch {
      toast.error('Failed to restore backup');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Backup & Restore</h2>
        <p className="text-muted-foreground">Export and import your database connection configurations</p>
      </div>

      {/* Backup Section */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-base">Create Backup</CardTitle>
          </div>
          <CardDescription>
            Export all connection configurations as a JSON file. Passwords are masked for security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/30 p-3">
                <FileJson className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-medium text-sm">JSON Backup File</p>
                <p className="text-xs text-muted-foreground">
                  {connections.length} connection{connections.length !== 1 ? 's' : ''} will be exported
                </p>
              </div>
            </div>
            <Button onClick={createBackup} className="gap-2 ml-auto export-glow" disabled={connections.length === 0}>
              <Download className="h-4 w-4" />
              Download Backup
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Restore Section */}
      <Card className="card-polish rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-amber-500" />
            <CardTitle className="text-base">Restore Backup</CardTitle>
          </div>
          <CardDescription>
            Import connections from a previously exported backup file. Existing connections with the same name will be skipped.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-50 dark:bg-amber-900/30 p-3">
                <HardDrive className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="font-medium text-sm">Upload Backup File</p>
                <p className="text-xs text-muted-foreground">
                  Accepts .json files from MSSQL API Platform backups
                </p>
              </div>
            </div>
            <label className="ml-auto cursor-pointer">
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
              <span className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground">
                <Upload className="h-4 w-4" />
                Choose File
              </span>
            </label>
          </div>

          {/* Restore Results */}
          {(imported > 0 || skipped > 0) && (
            <div className="mt-4 flex items-center gap-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/50 p-3">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <p className="text-sm">
                Last restore: <strong>{imported}</strong> imported, <strong>{skipped}</strong> skipped
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Important Notes */}
      <Card className="rounded-xl border-amber-200 dark:border-amber-900/50">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div className="text-sm space-y-1">
              <p className="font-medium text-amber-700 dark:text-amber-400">Important Notes</p>
              <ul className="text-muted-foreground space-y-0.5 text-xs list-disc list-inside">
                <li>Backup files contain masked passwords (shown as ****). You will need to re-enter passwords after restore.</li>
                <li>Connections with the same name as existing ones will be skipped during restore.</li>
                <li>API keys are not included in the backup. You will need to recreate them after restore.</li>
                <li>Keep your backup files secure as they contain database connection details.</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Preview Backup Restore</DialogTitle>
            <DialogDescription>
              Review the connections that will be imported from this backup file
            </DialogDescription>
          </DialogHeader>
          {previewData && (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                <FileJson className="h-3.5 w-3.5" />
                <span>Exported: {new Date(previewData.exportedAt).toLocaleString()}</span>
                <Badge variant="secondary" className="text-[10px]">
                  v{previewData.version}
                </Badge>
              </div>
              <div className="divider-gradient" />
              <div className="space-y-2">
                {previewData.connections.map((conn, idx) => (
                  <div key={idx} className="flex items-center gap-3 rounded-lg border p-2.5">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{conn.name}</p>
                      <p className="text-[11px] text-muted-foreground font-mono truncate">
                        {conn.host}:{conn.port}/{conn.database}
                      </p>
                    </div>
                    {connections.some(c => c.name === conn.name) && (
                      <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200">
                        Will skip
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowPreview(false); setPreviewData(null); }}>
              Cancel
            </Button>
            <Button
              onClick={restoreBackup}
              disabled={restoring}
              className="gap-2"
            >
              {restoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Restore {previewData?.connections.length || 0} Connection{(previewData?.connections.length || 0) !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
