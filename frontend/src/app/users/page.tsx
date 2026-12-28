'use client';

import * as React from 'react';
import Link from 'next/link';
import { ApiError, ApiUser, apiClient } from '@/services/api-client';
import { ALL_ROLE_DEFINITIONS } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function UsersPage() {
  const currentUser = useErpStore((state) => state.currentUser);
  const [users, setUsers] = React.useState<ApiUser[]>([]);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState('');
  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [newUser, setNewUser] = React.useState({ name: '', email: '', mobile: '', role: 'SALES_EMPLOYEE' as ApiUser['role'] });
  const [initialPassword, setInitialPassword] = React.useState('');

  const canCreate = currentUser?.permissions?.includes('users:CREATE') ?? false;
  const canUpdate = currentUser?.permissions?.includes('users:UPDATE') ?? false;
  const canManage = currentUser?.permissions?.includes('users:MANAGE') ?? false;

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiClient.listUsers(page, search);
      setUsers(result.data);
      setTotalPages(Math.max(1, result.totalPages));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  React.useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const createUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusyId('create');
    setError('');
    setInitialPassword('');
    try {
      const result = await apiClient.createUser(newUser);
      setInitialPassword(result.initialPassword);
      setShowCreateForm(false);
      setNewUser({ name: '', email: '', mobile: '', role: 'SALES_EMPLOYEE' });
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not create the user.');
    } finally {
      setBusyId(null);
    }
  };

  const updateUser = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    setError('');
    try {
      await action();
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'The user update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (user: ApiUser) => {
    setBusyId(user.id);
    setError('');
    setInitialPassword('');
    try {
      const result = await apiClient.resetUserPassword(user.id);
      setInitialPassword(`${user.name}: ${result.temporaryPassword}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not reset this password.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="outline">SYSTEM · LIVE API</Badge>
          <h1 className="mt-2 text-2xl font-bold">User Management</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage company accounts, roles, and account access.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link href="/roles">Role permissions</Link></Button>
          {canCreate && <Button onClick={() => setShowCreateForm((open) => !open)}>{showCreateForm ? 'Cancel' : 'Create user'}</Button>}
        </div>
      </div>

      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">{error}</p>}
      {initialPassword && (
        <div role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          <strong>Temporary password — shown once; share securely:</strong>
          <code className="ml-2 select-all font-mono">{initialPassword}</code>
          <p className="mt-1 text-xs">The user must change it at first sign-in.</p>
        </div>
      )}

      {showCreateForm && (
        <Card>
          <CardHeader><CardTitle className="text-base">Create company user</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createUser} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label htmlFor="user-name">Full name</Label><Input id="user-name" value={newUser.name} onChange={(event) => setNewUser({ ...newUser, name: event.target.value })} minLength={2} required /></div>
              <div className="space-y-1"><Label htmlFor="user-email">Work email</Label><Input id="user-email" type="email" value={newUser.email} onChange={(event) => setNewUser({ ...newUser, email: event.target.value })} required /></div>
              <div className="space-y-1"><Label htmlFor="user-mobile">Mobile (optional)</Label><Input id="user-mobile" value={newUser.mobile} onChange={(event) => setNewUser({ ...newUser, mobile: event.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="user-role">Role</Label><select id="user-role" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={newUser.role} onChange={(event) => setNewUser({ ...newUser, role: event.target.value as ApiUser['role'] })}>{ALL_ROLE_DEFINITIONS.map((role) => <option key={role.role} value={role.role}>{role.label}</option>)}</select></div>
              <div className="sm:col-span-2"><Button type="submit" disabled={busyId === 'create'}>{busyId === 'create' ? 'Creating...' : 'Create user'}</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Company users</CardTitle>
          <form onSubmit={(event) => { event.preventDefault(); setPage(1); void loadUsers(); }} className="flex gap-2">
            <Input aria-label="Search users" placeholder="Search name, email, employee ID" value={search} onChange={(event) => setSearch(event.target.value)} className="w-64 max-w-[55vw]" />
            <Button type="submit" variant="outline">Search</Button>
          </form>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-xs">
            <thead className="bg-muted/40"><tr>{['Name / employee ID','Role','Email','Territory','Last sign-in','Status','Actions'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td className="px-3 py-6 text-center text-muted-foreground" colSpan={7}>Loading users…</td></tr> :
                users.length === 0 ? <tr><td className="px-3 py-6 text-center text-muted-foreground" colSpan={7}>No users found.</td></tr> :
                  users.map((user) => (
                    <tr key={user.id} className="border-t">
                      <td className="px-3 py-3"><p className="font-medium">{user.name}</p><p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{user.employeeId ?? '—'}</p></td>
                      <td className="px-3 py-3">
                        {canManage ? <select aria-label={`Role for ${user.name}`} className="rounded border bg-background px-2 py-1" value={user.role} disabled={busyId === user.id || user.id === currentUser?.id} onChange={(event) => void updateUser(user.id, () => apiClient.changeUserRole(user.id, event.target.value as ApiUser['role']))}>{ALL_ROLE_DEFINITIONS.map((role) => <option key={role.role} value={role.role}>{role.label}</option>)}</select> : ALL_ROLE_DEFINITIONS.find((role) => role.role === user.role)?.label ?? user.role}
                      </td>
                      <td className="px-3 py-3">{user.email}</td>
                      <td className="px-3 py-3">{user.territory ?? '—'}</td>
                      <td className="px-3 py-3">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}</td>
                      <td className="px-3 py-3"><Badge variant={user.active ? 'success' : 'outline'}>{user.active ? 'Active' : 'Inactive'}</Badge></td>
                      <td className="px-3 py-3">
                        <div className="flex gap-2">
                          {canUpdate && <Button size="sm" variant="outline" disabled={busyId === user.id || user.id === currentUser?.id} onClick={() => void updateUser(user.id, () => apiClient.setUserActive(user.id, !user.active))}>{user.active ? 'Deactivate' : 'Activate'}</Button>}
                          {canManage && <Button size="sm" variant="outline" disabled={busyId === user.id} onClick={() => void resetPassword(user)}>Reset password</Button>}
                          {canManage && <Button size="sm" variant="outline" disabled={busyId === user.id} onClick={() => void updateUser(user.id, () => apiClient.revokeUserSessions(user.id))}>Revoke sessions</Button>}
                        </div>
                      </td>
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
