'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, Search, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { formatPaiseStringINR } from '@/lib/money';
import { ApiEmployee, employeesApi } from '@/services/employees-api';
import { ApiParty, partiesApi } from '@/services/parties-api';
import { useErpStore } from '@/store/use-erp-store';
import { CanonicalRole } from '@/types/auth';

const ASSIGNABLE_ROLES: CanonicalRole[] = [
  'ADMIN',
  'GENERAL_MANAGER',
  'SALES_MANAGER',
  'SALES_EMPLOYEE',
  'ACCOUNTANT',
  'PURCHASE_MANAGER',
  'STOCK_MANAGER',
  'PRODUCTION_MANAGER',
];

function rupeesToPaiseStr(value: string): string {
  const cleaned = value.trim() || '0';
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) throw new Error('Enter a valid non-negative rupee amount.');
  const [w, f = ''] = cleaned.split('.');
  return (BigInt(w) * 100n + BigInt(f.padEnd(2, '0'))).toString();
}

export default function EmployeesPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const pushToast = useErpStore((s) => s.pushToast);

  const permissions = currentUser?.permissions ?? [];
  const canCreate = permissions.includes('employees:CREATE');
  const canManage = permissions.includes('employees:MANAGE');

  const [employees, setEmployees] = React.useState<ApiEmployee[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'inactive'>('all');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const [createOpen, setCreateOpen] = React.useState(false);
  const [dealers, setDealers] = React.useState<ApiParty[]>([]);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [employeeId, setEmployeeId] = React.useState('');
  const [mobile, setMobile] = React.useState('');
  const [role, setRole] = React.useState<CanonicalRole>('SALES_EMPLOYEE');
  const [designation, setDesignation] = React.useState('');
  const [department, setDepartment] = React.useState('Sales');
  const [territory, setTerritory] = React.useState('');
  const [reportingManagerId, setReportingManagerId] = React.useState('NONE');
  const [monthlyTargetRupees, setMonthlyTargetRupees] = React.useState('50000');
  const [selectedDealers, setSelectedDealers] = React.useState<string[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [issuedSecret, setIssuedSecret] = React.useState<{ email: string; password: string } | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, partyList] = await Promise.all([
        employeesApi.list({
          page,
          limit: 25,
          search: search.trim() || undefined,
          status: statusFilter === 'all' ? undefined : statusFilter,
        }),
        canCreate ? partiesApi.list().catch(() => [] as ApiParty[]) : Promise.resolve([] as ApiParty[]),
      ]);
      setEmployees(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
      setDealers(partyList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load employees.');
    } finally {
      setLoading(false);
    }
  }, [canCreate, page, search, statusFilter]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, search.trim() ? 220 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    let monthlyTargetPaise: string;
    try {
      monthlyTargetPaise = rupeesToPaiseStr(monthlyTargetRupees);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid target amount.');
      return;
    }

    setSaving(true);
    try {
      const res = await employeesApi.create({
        name: name.trim(),
        email: email.trim(),
        role,
        ...(employeeId.trim() ? { employeeId: employeeId.trim() } : {}),
        ...(mobile.trim() ? { mobile: mobile.trim() } : {}),
        ...(designation.trim() ? { designation: designation.trim() } : {}),
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(territory.trim() ? { territory: territory.trim() } : {}),
        ...(reportingManagerId !== 'NONE' ? { reportingManagerId } : {}),
        monthlyTargetPaise,
        dealerIds: selectedDealers,
      });
      setIssuedSecret({ email: res.employee.email, password: res.initialPassword });
      pushToast('Employee created', `${res.employee.name} registered with linked login account.`, 'success');
      setCreateOpen(false);
      setName('');
      setEmail('');
      setEmployeeId('');
      setMobile('');
      setDesignation('');
      setTerritory('');
      setSelectedDealers([]);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Employee creation failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (emp: ApiEmployee) => {
    setBusyId(emp.id);
    try {
      if (emp.active) await employeesApi.deactivate(emp.id);
      else await employeesApi.activate(emp.id);
      pushToast('Employee updated', `${emp.name} is now ${emp.active ? 'Inactive' : 'Active'}.`, 'success');
      await load();
    } catch (err) {
      pushToast('Action failed', err instanceof Error ? err.message : 'Unable to update employee status.', 'warning');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">PEOPLE · LIVE EMPLOYEE API</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Employee Management</h1>
          <p className="text-sm text-muted-foreground">
            Server-scoped staff accounts, territories, dealer assignments, monthly targets and live sales performance.
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => { setFormError(''); setCreateOpen(true); }}>
            <Plus className="h-4 w-4" />
            Register Employee
          </Button>
        )}
      </div>

      {issuedSecret && (
        <Card className="border-amber-500/50 bg-amber-50/40 dark:bg-amber-950/20">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div>
              <p className="font-semibold">Initial One-Time Login Issued for {issuedSecret.email}</p>
              <p className="mt-1 text-muted-foreground">
                Temporary password (shown once): <code className="rounded bg-muted px-1.5 py-0.5 font-mono">{issuedSecret.password}</code>
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setIssuedSecret(null)}>Dismiss</Button>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Search name, email, code or territory"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setPage(1); setStatusFilter(v as 'all' | 'active' | 'inactive'); }}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading authorized employee records…</CardContent></Card>
      ) : employees.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <UserCheck className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">No employee records found</p>
            <p className="text-xs text-muted-foreground">Adjust filters or register an employee if permitted.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {employees.map((employee) => (
            <Card key={employee.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{employee.name}</CardTitle>
                    <p className="font-mono text-xs text-muted-foreground">{employee.employeeId || '—'} · {employee.role.replaceAll('_', ' ')}</p>
                  </div>
                  <Badge variant={employee.active ? 'success' : 'secondary'}>{employee.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p>{employee.designation || 'No designation'}{employee.department ? ` · ${employee.department}` : ''}</p>
                <p className="text-muted-foreground">Territory: {employee.territory || 'Unassigned'}</p>
                <p className="text-muted-foreground">Assigned Dealers: <strong>{employee.metrics.assignedDealerCount}</strong> · Pending Submissions: <strong>{employee.metrics.pendingSubmissionsCount}</strong></p>
                <div className="rounded-md border bg-muted/30 p-2.5 space-y-1">
                  <div className="flex justify-between">
                    <span>Month Sales / Target</span>
                    <span className="font-semibold tabular-nums">{employee.metrics.achievementPercent}%</span>
                  </div>
                  <p className="font-mono tabular-nums">
                    {formatPaiseStringINR(employee.metrics.approvedSalesPaise)} / {formatPaiseStringINR(employee.metrics.monthlyTargetPaise)}
                  </p>
                  <p className="text-muted-foreground">Collections: <strong className="tabular-nums">{formatPaiseStringINR(employee.metrics.approvedCollectionsPaise)}</strong></p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/employees/${employee.id}`}>View Profile</Link>
                  </Button>
                  {canManage && employee.id !== currentUser?.id && (
                    <Button size="sm" variant="ghost" disabled={busyId === employee.id} onClick={() => void toggleStatus(employee)}>
                      {employee.active ? 'Deactivate' : 'Activate'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {employees.length} of {total} authorized employees</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="self-center">Page {page} of {totalPages}</span>
          <Button size="sm" variant="outline" disabled={loading || page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Register New Employee & Login</DialogTitle>
            <DialogDescription>Creates a PostgreSQL User, EmployeeProfile, monthly target, and initial dealer assignments.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitCreate} className="space-y-4 text-sm">
            {formError && <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</p>}
            <div className="grid gap-3 md:grid-cols-2">
              <div><Label htmlFor="emp-name">Full Name *</Label><Input id="emp-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div><Label htmlFor="emp-email">Work Email *</Label><Input id="emp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div>
                <Label>Role *</Label>
                <Select value={role} onValueChange={(v) => setRole(v as CanonicalRole)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((r) => <SelectItem key={r} value={r}>{r.replaceAll('_', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="emp-code">Employee ID (optional)</Label><Input id="emp-code" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="Auto-generated if blank" /></div>
              <div><Label htmlFor="emp-mobile">Mobile</Label><Input id="emp-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
              <div><Label htmlFor="emp-desig">Designation</Label><Input id="emp-desig" value={designation} onChange={(e) => setDesignation(e.target.value)} /></div>
              <div><Label htmlFor="emp-dept">Department</Label><Input id="emp-dept" value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
              <div><Label htmlFor="emp-terr">Territory</Label><Input id="emp-terr" value={territory} onChange={(e) => setTerritory(e.target.value)} /></div>
              <div>
                <Label>Reporting Manager</Label>
                <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {employees.filter((e) => e.active).map((e) => (
                      <SelectItem key={e.id} value={e.id}>{e.name} ({e.role.replaceAll('_', ' ')})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="emp-target">Monthly Target (₹)</Label><Input id="emp-target" value={monthlyTargetRupees} onChange={(e) => setMonthlyTargetRupees(e.target.value)} /></div>
            </div>

            {dealers.length > 0 && (
              <div>
                <Label>Initial Dealer Assignments ({selectedDealers.length} selected)</Label>
                <div className="mt-1 max-h-36 overflow-y-auto rounded-md border p-2 space-y-1 text-xs">
                  {dealers.map((d) => (
                    <label key={d.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedDealers.includes(d.id)}
                        onChange={(e) =>
                          setSelectedDealers((prev) =>
                            e.target.checked ? [...prev, d.id] : prev.filter((id) => id !== d.id)
                          )
                        }
                      />
                      <span>{d.dealerCode} · {d.businessName}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t pt-3">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create Employee'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
