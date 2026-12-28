'use client';

import * as React from 'react';
import { ApiError, ApiRole, apiClient } from '@/services/api-client';
import { ALL_ROLE_DEFINITIONS } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Permission {
  id: string;
  resource: string;
  action: string;
}

export default function RolesPage() {
  const currentUser = useErpStore((state) => state.currentUser);
  const [roles, setRoles] = React.useState<ApiRole[]>([]);
  const [permissions, setPermissions] = React.useState<Permission[]>([]);
  const [selectedRole, setSelectedRole] = React.useState<ApiRole['key']>('SUPER_ADMIN');
  const [assignedIds, setAssignedIds] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const canManage = currentUser?.role === 'SUPER_ADMIN' && currentUser.permissions?.includes('roles:MANAGE');
  const canViewAllPermissions = currentUser?.permissions?.includes('permissions:VIEW') ?? false;

  React.useEffect(() => {
    let active = true;
    apiClient.listRoles()
      .then((roleList) => {
        if (!active) return;
        setRoles(roleList);
        if (!roleList.some((role) => role.key === selectedRole) && roleList[0]) setSelectedRole(roleList[0].key);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Could not load role definitions.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedRole]);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      apiClient.rolePermissions(selectedRole),
      canViewAllPermissions ? apiClient.listPermissions() : Promise.resolve(null),
    ])
      .then(([items, allPermissions]) => {
        if (!active) return;
        setAssignedIds(items.map((permission) => permission.id));
        setPermissions(allPermissions ?? items);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Could not load role permissions.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [canViewAllPermissions, selectedRole]);

  const groupedPermissions = React.useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const group = groups.get(permission.resource) ?? [];
      group.push(permission);
      groups.set(permission.resource, group);
    }
    return [...groups.entries()];
  }, [permissions]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const result = await apiClient.updateRolePermissions(selectedRole, assignedIds);
      setAssignedIds(result.map((permission) => permission.id));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not save role permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="outline">SYSTEM · LIVE API</Badge>
          <h1 className="mt-2 text-2xl font-bold">Roles &amp; Permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Review and manage the canonical role permission matrix.</p>
        </div>
        {canManage && <Button onClick={() => void save()} disabled={saving || loading}>{saving ? 'Saving...' : 'Save role permissions'}</Button>}
      </div>
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="text-base">Canonical roles</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {roles.map((role) => (
            <Button key={role.key} size="sm" variant={selectedRole === role.key ? 'default' : 'outline'} onClick={() => setSelectedRole(role.key)}>
              {ALL_ROLE_DEFINITIONS.find((item) => item.role === role.key)?.label ?? role.name}
            </Button>
          ))}
          {!loading && roles.length === 0 && <p className="text-sm text-muted-foreground">No roles were returned by the API.</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">{ALL_ROLE_DEFINITIONS.find((item) => item.role === selectedRole)?.label ?? selectedRole} permission matrix</CardTitle></CardHeader>
        <CardContent>
          {loading ? <p className="text-sm text-muted-foreground">Loading permissions…</p> : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {groupedPermissions.map(([resource, resourcePermissions]) => (
                <section key={resource} className="rounded-md border p-3">
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide">{resource.replaceAll('_', ' ')}</h2>
                  <div className="space-y-2">
                    {resourcePermissions.map((permission) => (
                      <label key={permission.id} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={assignedIds.includes(permission.id)}
                          disabled={!canManage || saving}
                          onChange={(event) => setAssignedIds((ids) => event.target.checked ? [...ids, permission.id] : ids.filter((id) => id !== permission.id))}
                        />
                        <span>{permission.action}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {!canViewAllPermissions && <p className="text-xs text-muted-foreground">Only permissions visible to your account are shown. Permission changes are restricted to Super Admin.</p>}
      {canViewAllPermissions && !canManage && <p className="text-xs text-muted-foreground">Permission changes are restricted to Super Admin. API authorization remains authoritative.</p>}
    </div>
  );
}
