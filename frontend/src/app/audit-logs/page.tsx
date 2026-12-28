'use client';

import * as React from 'react';
import { ApiAuditEntry, ApiError, apiClient } from '@/services/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function formatValues(value: unknown) {
  if (value === null || value === undefined) return '—';
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  return serialized.length > 160 ? `${serialized.slice(0, 157)}…` : serialized;
}

export default function AuditLogsPage() {
  const [entries, setEntries] = React.useState<ApiAuditEntry[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiClient.listAuditLogs(page)
      .then((result) => {
        if (!active) return;
        setEntries(result.data);
        setTotalPages(Math.max(1, result.totalPages));
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Could not load audit entries.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="outline">SYSTEM · READ ONLY · LIVE API</Badge>
        <h1 className="mt-2 text-2xl font-bold">Audit Logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">Immutable company activity history. Credentials and token secrets are not displayed.</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="text-base">Activity history</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-xs">
            <thead className="bg-muted/40"><tr>{['Timestamp','Actor ID','Module','Action','Entity','Record ID','Previous values','New values'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td className="px-3 py-6 text-center text-muted-foreground" colSpan={8}>Loading audit history…</td></tr> :
                entries.length === 0 ? <tr><td className="px-3 py-6 text-center text-muted-foreground" colSpan={8}>No audit entries found.</td></tr> :
                  entries.map((entry) => (
                    <tr key={entry.id} className="border-t align-top">
                      <td className="whitespace-nowrap px-3 py-3">{new Date(entry.createdAt).toLocaleString()}</td>
                      <td className="px-3 py-3 font-mono">{entry.actorId ?? '—'}</td>
                      <td className="px-3 py-3">{entry.module}</td>
                      <td className="px-3 py-3 font-medium">{entry.action}</td>
                      <td className="px-3 py-3">{entry.entityType}</td>
                      <td className="px-3 py-3 font-mono">{entry.entityId ?? '—'}</td>
                      <td className="max-w-52 break-words px-3 py-3 text-muted-foreground">{formatValues(entry.oldValues)}</td>
                      <td className="max-w-52 break-words px-3 py-3 text-muted-foreground">{formatValues(entry.newValues)}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
