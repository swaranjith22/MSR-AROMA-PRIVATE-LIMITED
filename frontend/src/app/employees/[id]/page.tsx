'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Edit3, Target, Users } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiEmployeeDetail, employeesApi } from '@/services/employees-api';
import { ApiParty, partiesApi } from '@/services/parties-api';
import { useErpStore } from '@/store/use-erp-store';

function paiseToRupeesStr(paise: string): string {
  const v = BigInt(paise || '0');
  const w = v / 100n;
  const r = v % 100n;
  return r === 0n ? w.toString() : `${w}.${r.toString().padStart(2, '0')}`;
}

function rupeesToPaiseStr(value: string): string {
  const cleaned = value.trim() || '0';
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) throw new Error('Enter a valid non-negative rupee amount.');
  const [w, f = ''] = cleaned.split('.');
  return (BigInt(w) * 100n + BigInt(f.padEnd(2, '0'))).toString();
}

export default function EmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const employeeId = params?.id ?? '';
  const currentUser = useErpStore((s) => s.currentUser);
  const pushToast = useErpStore((s) => s.pushToast);

  const permissions = currentUser?.permissions ?? [];
  const canUpdate = permissions.includes('employees:UPDATE');
  const canManage = permissions.includes('employees:MANAGE');

  const [employee, setEmployee] = React.useState<ApiEmployeeDetail | null>(null);
  const [allDealers, setAllDealers] = React.useState<ApiParty[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const [targetOpen, setTargetOpen] = React.useState(false);
  const [targetRupees, setTargetRupees] = React.useState('50000');
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [selectedDealers, setSelectedDealers] = React.useState<string[]>([]);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editName, setEditName] = React.useState('');
  const [editDesignation, setEditDesignation] = React.useState('');
  const [editDepartment, setEditDepartment] = React.useState('');
  const [editTerritory, setEditTerritory] = React.useState('');
  const [editMobile, setEditMobile] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError('');
    try {
      const [detail, partyList] = await Promise.all([
        employeesApi.get(employeeId),
        canUpdate ? partiesApi.list().catch(() => [] as ApiParty[]) : Promise.resolve([] as ApiParty[]),
      ]);
      setEmployee(detail);
      setAllDealers(partyList);
      setTargetRupees(paiseToRupeesStr(detail.metrics.monthlyTargetPaise));
      setSelectedDealers(detail.assignedDealerIds);
      setEditName(detail.name);
      setEditDesignation(detail.designation ?? '');
      setEditDepartment(detail.department ?? '');
      setEditTerritory(detail.territory ?? '');
      setEditMobile(detail.mobile ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load employee profile.');
    } finally {
      setLoading(false);
    }
  }, [canUpdate, employeeId]);

  React.useEffect(() => { void load(); }, [load]);

  const saveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setSaving(true);
    try {
      const paise = rupeesToPaiseStr(targetRupees);
      await employeesApi.setTarget(employee.id, { monthlyTargetPaise: paise, yearMonth: employee.metrics.yearMonth });
      pushToast('Target updated', 'Monthly sales target saved to PostgreSQL.', 'success');
      setTargetOpen(false);
      await load();
    } catch (err) {
      pushToast('Update failed', err instanceof Error ? err.message : 'Unable to update target.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const saveDealers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setSaving(true);
    try {
      await employeesApi.assignDealers(employee.id, { dealerIds: selectedDealers, makePrimaryOwner: true });
      pushToast('Dealers assigned', `${selectedDealers.length} dealer(s) assigned.`, 'success');
      setAssignOpen(false);
      await load();
    } catch (err) {
      pushToast('Assignment failed', err instanceof Error ? err.message : 'Unable to update assignments.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setSaving(true);
    try {
      await employeesApi.update(employee.id, {
        name: editName.trim(),
        designation: editDesignation.trim(),
        department: editDepartment.trim(),
        territory: editTerritory.trim(),
        mobile: editMobile.trim(),
      });
      pushToast('Profile saved', `${editName.trim()} updated.`, 'success');
      setEditOpen(false);
      await load();
    } catch (err) {
      pushToast('Update failed', err instanceof Error ? err.message : 'Unable to update employee.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading employee profile…</CardContent></Card>;
  if (error || !employee) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error || 'Employee not found.'}</p>
          <Button variant="outline" asChild><Link href="/employees"><ArrowLeft className="h-4 w-4" />Back to Employees</Link></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button size="sm" variant="ghost" asChild><Link href="/employees"><ArrowLeft className="h-4 w-4" />Employees</Link></Button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold">{employee.name}</h1>
            <Badge variant="outline" className="font-mono">{employee.employeeId}</Badge>
            <Badge variant={employee.active ? 'success' : 'secondary'}>{employee.status}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {employee.designation || employee.role.replaceAll('_', ' ')} · {employee.territory || 'No territory'} · {employee.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canUpdate && (
            <>
              <Button size="sm" variant="outline" onClick={() => setTargetOpen(true)}><Target className="h-4 w-4" />Set Target</Button>
              <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)}><Users className="h-4 w-4" />Assign Dealers</Button>
            </>
          )}
          {canManage && (
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}><Edit3 className="h-4 w-4" />Edit Profile</Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['Monthly Target', formatPaiseStringINR(employee.metrics.monthlyTargetPaise)],
          ['Approved Sales (Month)', formatPaiseStringINR(employee.metrics.approvedSalesPaise)],
          ['Approved Collections', formatPaiseStringINR(employee.metrics.approvedCollectionsPaise)],
          ['Dealer Outstanding', formatPaiseStringINR(employee.metrics.dealerOutstandingPaise)],
          ['Target Achievement', `${employee.metrics.achievementPercent}%`],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex h-auto flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="dealers">Assigned Dealers ({employee.assignedDealers.length})</TabsTrigger>
          <TabsTrigger value="sales">Invoices ({employee.recentInvoices.length})</TabsTrigger>
          <TabsTrigger value="collections">Payments ({employee.recentPayments.length})</TabsTrigger>
          <TabsTrigger value="returns">Returns ({employee.recentReturns.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Employee Information</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm md:grid-cols-3">
              <div><p className="text-xs text-muted-foreground">Department</p><p>{employee.department || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Territory</p><p>{employee.territory || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Reporting Manager</p><p>{employee.reportingManager?.name || 'None'}</p></div>
              <div><p className="text-xs text-muted-foreground">Joining Date</p><p>{employee.joiningDate || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Mobile</p><p>{employee.mobile || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Pending Submissions</p><p>{employee.metrics.pendingSubmissionsCount}</p></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dealers" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[700px] text-xs">
                <thead className="bg-muted/40"><tr>{['Code', 'Business Name', 'Type', 'Location', 'Outstanding', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {employee.assignedDealers.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No assigned dealers.</td></tr>
                  ) : employee.assignedDealers.map((d) => (
                    <tr key={d.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{d.dealerCode}</td>
                      <td className="px-3 py-3"><Link href={`/dealers/${d.id}`} className="font-semibold text-primary hover:underline">{d.businessName}</Link></td>
                      <td className="px-3 py-3">{d.dealerType.replaceAll('_', ' ')}</td>
                      <td className="px-3 py-3">{[d.city, d.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="px-3 py-3 tabular-nums font-semibold">{formatPaiseStringINR(d.outstandingPaise)}</td>
                      <td className="px-3 py-3"><Badge variant={d.active ? 'success' : 'secondary'}>{d.active ? 'Active' : 'Inactive'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[650px] text-xs">
                <thead className="bg-muted/40"><tr>{['Invoice #', 'Dealer', 'Date', 'Total', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {employee.recentInvoices.map((inv) => (
                    <tr key={inv.id} className="border-t">
                      <td className="px-3 py-3 font-mono"><Link href={`/sales-invoices/${inv.id}`} className="text-primary hover:underline">{inv.invoiceNumber}</Link></td>
                      <td className="px-3 py-3">{inv.dealer.businessName}</td>
                      <td className="px-3 py-3">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3 tabular-nums font-semibold">{formatPaiseStringINR(inv.totalPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{inv.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collections" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[650px] text-xs">
                <thead className="bg-muted/40"><tr>{['Receipt #', 'Dealer', 'Date', 'Method', 'Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {employee.recentPayments.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{p.receiptNumber}</td>
                      <td className="px-3 py-3">{p.dealer.businessName}</td>
                      <td className="px-3 py-3">{new Date(p.collectedAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{p.method}</td>
                      <td className="px-3 py-3 tabular-nums font-semibold">{formatPaiseStringINR(p.amountPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{p.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="returns" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[650px] text-xs">
                <thead className="bg-muted/40"><tr>{['Credit Note #', 'Invoice #', 'Dealer', 'Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {employee.recentReturns.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{r.creditNoteNumber}</td>
                      <td className="px-3 py-3 font-mono">{r.invoice.invoiceNumber}</td>
                      <td className="px-3 py-3">{r.dealer.businessName}</td>
                      <td className="px-3 py-3 tabular-nums font-semibold">{formatPaiseStringINR(r.totalPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{r.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={targetOpen} onOpenChange={setTargetOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Update Monthly Target ({employee.metrics.yearMonth})</DialogTitle></DialogHeader>
          <form onSubmit={saveTarget} className="space-y-3 text-sm">
            <div><Label htmlFor="tgt-rupees">Monthly Target (₹)</Label><Input id="tgt-rupees" value={targetRupees} onChange={(e) => setTargetRupees(e.target.value)} /></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setTargetOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>Save Target</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Dealers to {employee.name}</DialogTitle><DialogDescription>Removed primary dealers are automatically reassigned to prevent dangling access.</DialogDescription></DialogHeader>
          <form onSubmit={saveDealers} className="space-y-3 text-sm">
            <div className="max-h-60 overflow-y-auto rounded border p-2 space-y-1 text-xs">
              {allDealers.map((d) => (
                <label key={d.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedDealers.includes(d.id)}
                    onChange={(e) => setSelectedDealers((prev) => e.target.checked ? [...prev, d.id] : prev.filter((id) => id !== d.id))}
                  />
                  <span>{d.dealerCode} · {d.businessName}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>Save Assignments</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Employee Profile</DialogTitle></DialogHeader>
          <form onSubmit={saveProfile} className="space-y-3 text-sm">
            <div><Label>Name</Label><Input value={editName} onChange={(e) => setEditName(e.target.value)} required /></div>
            <div><Label>Designation</Label><Input value={editDesignation} onChange={(e) => setEditDesignation(e.target.value)} /></div>
            <div><Label>Department</Label><Input value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} /></div>
            <div><Label>Territory</Label><Input value={editTerritory} onChange={(e) => setEditTerritory(e.target.value)} /></div>
            <div><Label>Mobile</Label><Input value={editMobile} onChange={(e) => setEditMobile(e.target.value)} /></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>Save Profile</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
