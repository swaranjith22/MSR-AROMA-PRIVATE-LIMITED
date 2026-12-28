'use client';

import * as React from 'react';
import { ApiError, ApiSession, apiClient } from '@/services/api-client';
import { useErpStore } from '@/store/use-erp-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SessionsPage() {
  const logout = useErpStore((state) => state.logout);
  const [sessions, setSessions] = React.useState<ApiSession[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState('');
  const [error, setError] = React.useState('');

  const loadSessions = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSessions(await apiClient.listSessions());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not load active sessions.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { void loadSessions(); }, [loadSessions]);

  const revoke = async (session: ApiSession) => {
    setBusyId(session.id);
    setError('');
    try {
      await apiClient.revokeSession(session.id);
      if (session.current) {
        await logout();
        window.location.assign('/login');
        return;
      }
      await loadSessions();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not revoke this session.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="outline">ACCOUNT SECURITY · LIVE API</Badge>
        <h1 className="mt-2 text-2xl font-bold">Active sessions</h1>
        <p className="mt-1 text-sm text-muted-foreground">Review your authenticated devices and revoke sessions you no longer recognize.</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="text-base">Your sessions</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-xs">
            <thead className="bg-muted/40"><tr>{['Started','Expires','Device','IP address','MFA','Session'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">Loading sessions…</td></tr> :
                sessions.length === 0 ? <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">No active sessions found.</td></tr> :
                  sessions.map((session) => (
                    <tr key={session.id} className="border-t">
                      <td className="px-3 py-3">{new Date(session.createdAt).toLocaleString()}</td>
                      <td className="px-3 py-3">{new Date(session.expiresAt).toLocaleString()}</td>
                      <td className="max-w-64 break-words px-3 py-3">{session.userAgent ?? 'Unknown device'}</td>
                      <td className="px-3 py-3 font-mono">{session.ipAddress ?? '—'}</td>
                      <td className="px-3 py-3">{session.mfaVerified ? 'Verified' : 'Not required'}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          {session.current && <Badge variant="success">Current</Badge>}
                          <Button size="sm" variant="outline" disabled={busyId === session.id} onClick={() => void revoke(session)}>{busyId === session.id ? 'Revoking...' : session.current ? 'Sign out' : 'Revoke'}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
