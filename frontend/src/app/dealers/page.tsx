'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Building2,
  GitBranch,
  LayoutGrid,
  Plus,
  RotateCcw,
  Search,
  Table as TableIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { exportDealersDirectoryApiXlsx } from '@/lib/erp-documents';
import { ApiDealerType, ApiParty, partiesApi } from '@/services/parties-api';
import { ApiOutstanding, commerceApi } from '@/services/commerce-api';
import { employeesApi } from '@/services/employees-api';
import { useErpStore } from '@/store/use-erp-store';
import { PartyAssigneeOption, PartyFormDialog } from '@/components/dealers/party-wizard-dialog';

type ViewMode = 'table' | 'cards' | 'hierarchy';

export default function DealersDirectoryPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const pushToast = useErpStore((s) => s.pushToast);

  const permissions = currentUser?.permissions ?? [];
  const canCreate = permissions.includes('parties:CREATE');
  const canEdit = permissions.includes('parties:UPDATE');

  const [viewMode, setViewMode] = React.useState<ViewMode>('table');
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(25);
  const [search, setSearch] = React.useState('');
  const [dealerType, setDealerType] = React.useState<string>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');
  const [stateFilter, setStateFilter] = React.useState<string>('ALL');

  const [parties, setParties] = React.useState<ApiParty[]>([]);
  const [allPartiesForHierarchy, setAllPartiesForHierarchy] = React.useState<ApiParty[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [outstandingMap, setOutstandingMap] = React.useState<Map<string, ApiOutstanding>>(new Map());
  const [assignees, setAssignees] = React.useState<PartyAssigneeOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingParty, setEditingParty] = React.useState<ApiParty | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [searchRes, fullList, outstandingRows, employeesRes] = await Promise.all([
        partiesApi.search({
          page,
          limit,
          search: search.trim() || undefined,
          dealerType: dealerType !== 'ALL' ? (dealerType as ApiDealerType) : undefined,
          active: statusFilter === 'ACTIVE' ? true : statusFilter === 'INACTIVE' ? false : undefined,
          state: stateFilter !== 'ALL' ? stateFilter : undefined,
        }),
        partiesApi.list(),
        commerceApi.outstanding().catch(() => [] as ApiOutstanding[]),
        employeesApi.list({ page: 1, limit: 100 }).catch(() => null),
      ]);
      setParties(searchRes.data);
      setTotal(searchRes.total);
      setTotalPages(Math.max(1, searchRes.totalPages));
      setAllPartiesForHierarchy(fullList);
      setOutstandingMap(new Map(outstandingRows.map((o) => [o.id, o])));

      const empOpts: PartyAssigneeOption[] = employeesRes
        ? employeesRes.data.map((e) => ({ id: e.id, name: e.name, employeeId: e.employeeId }))
        : currentUser
          ? [{ id: currentUser.id, name: currentUser.name, employeeId: currentUser.employeeId }]
          : [];
      setAssignees(empOpts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dealers.');
    } finally {
      setLoading(false);
    }
  }, [currentUser, dealerType, limit, page, search, stateFilter, statusFilter]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, search.trim() ? 220 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const toggleStatus = async (party: ApiParty) => {
    setBusyId(party.id);
    try {
      await partiesApi.update(party.id, { version: party.version, active: !party.active });
      pushToast('Status updated', `${party.businessName} is now ${!party.active ? 'Active' : 'Inactive'}.`, 'success');
      await load();
    } catch (err) {
      pushToast('Update failed', err instanceof Error ? err.message : 'Unable to change status.', 'warning');
    } finally {
      setBusyId(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDealerType('ALL');
    setStatusFilter('ALL');
    setStateFilter('ALL');
    setPage(1);
  };

  const activeCount = allPartiesForHierarchy.filter((p) => p.active).length;
  const totalOutstanding = [...outstandingMap.values()]
    .reduce((acc, row) => acc + (BigInt(row.outstandingPaise) > 0n ? BigInt(row.outstandingPaise) : 0n), 0n)
    .toString();
  const totalOverdue = [...outstandingMap.values()]
    .reduce((acc, row) => acc + BigInt(row.overduePaise ?? '0'), 0n)
    .toString();
  const exceededCount = allPartiesForHierarchy.filter((p) => {
    const bal = BigInt(outstandingMap.get(p.id)?.outstandingPaise ?? '0');
    return p.creditLimitPaise !== '0' && bal > BigInt(p.creditLimitPaise);
  }).length;
  const stateOptions = [...new Set(allPartiesForHierarchy.map((p) => p.state).filter((s): s is string => Boolean(s)))].sort();

  const rootParties = allPartiesForHierarchy.filter((p) => !p.parentPartyId);
  const childrenByParent = new Map<string, ApiParty[]>();
  for (const p of allPartiesForHierarchy) {
    if (p.parentPartyId) {
      const list = childrenByParent.get(p.parentPartyId) ?? [];
      list.push(p);
      childrenByParent.set(p.parentPartyId, list);
    }
  }

  const renderHierarchyNode = (node: ApiParty, depth = 0): React.ReactNode => {
    const children = childrenByParent.get(node.id) ?? [];
    const bal = outstandingMap.get(node.id)?.outstandingPaise ?? '0';
    return (
      <div key={node.id} className={depth > 0 ? 'ml-6 border-l pl-4 mt-2' : 'mt-2'}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card p-3 text-xs">
          <div>
            <Link href={`/dealers/${node.id}`} className="font-semibold text-primary hover:underline">
              {node.businessName}
            </Link>
            <p className="text-muted-foreground">
              {node.dealerCode} · {node.dealerType.replaceAll('_', ' ')} · {node.city ?? node.territory ?? '—'} · Assignee: {node.employee?.name ?? '—'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono font-semibold">{formatPaiseStringINR(bal)}</span>
            <Badge variant={node.active ? 'success' : 'secondary'}>{node.active ? 'Active' : 'Inactive'}</Badge>
          </div>
        </div>
        {children.map((c) => renderHierarchyNode(c, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES · LIVE PARTY API</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Dealers & Customers</h1>
          <p className="text-sm text-muted-foreground">
            Manage your distribution network, assignments, credit limits and ledger balances in PostgreSQL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={loading || allPartiesForHierarchy.length === 0}
            onClick={() => {
              const balMap = new Map<string, string>();
              outstandingMap.forEach((v, k) => balMap.set(k, v.outstandingPaise));
              exportDealersDirectoryApiXlsx(allPartiesForHierarchy, balMap);
            }}
          >
            Export Excel
          </Button>
          {canCreate && (
            <Button onClick={() => { setEditingParty(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4" />
              Add Dealer
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['Authorized Dealers', String(allPartiesForHierarchy.length)],
          ['Active Dealers', String(activeCount)],
          ['Total Outstanding', formatPaiseStringINR(totalOutstanding)],
          ['Overdue Balance', formatPaiseStringINR(totalOverdue)],
          ['Over Credit Limit', String(exceededCount)],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base">Dealer Directory</CardTitle>
            <div className="flex items-center gap-1 rounded-md border p-0.5">
              <Button size="sm" variant={viewMode === 'table' ? 'default' : 'ghost'} onClick={() => setViewMode('table')}>
                <TableIcon className="h-3.5 w-3.5" /> Table
              </Button>
              <Button size="sm" variant={viewMode === 'cards' ? 'default' : 'ghost'} onClick={() => setViewMode('cards')}>
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </Button>
              <Button size="sm" variant={viewMode === 'hierarchy' ? 'default' : 'ghost'} onClick={() => setViewMode('hierarchy')}>
                <GitBranch className="h-3.5 w-3.5" /> Hierarchy
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search code, name, contact, mobile or email"
                value={search}
                onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              />
            </div>
            <Select value={dealerType} onValueChange={(v) => { setPage(1); setDealerType(v); }}>
              <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="SUPER_STOCKIST">Super Stockist</SelectItem>
                <SelectItem value="DISTRIBUTOR">Distributor</SelectItem>
                <SelectItem value="RETAILER">Retailer</SelectItem>
                <SelectItem value="DIRECT_CUSTOMER">Direct Customer</SelectItem>
              </SelectContent>
            </Select>
            <Select value={stateFilter} onValueChange={(v) => { setPage(1); setStateFilter(v); }}>
              <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All States</SelectItem>
                {stateOptions.map((st) => <SelectItem key={st} value={st}>{st}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={(v) => { setPage(1); setStatusFilter(v); }}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <Button size="icon" variant="outline" onClick={resetFilters} title="Reset filters">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading dealers from PostgreSQL…</div>
          ) : viewMode === 'hierarchy' ? (
            <div className="space-y-3">
              {rootParties.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No distribution hierarchy nodes available.</p>
              ) : (
                rootParties.map((node) => renderHierarchyNode(node))
              )}
            </div>
          ) : parties.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <Building2 className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No dealers match the selected filters</p>
              <p className="text-xs text-muted-foreground">Add a dealer or reset search criteria.</p>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {parties.map((party) => {
                const out = outstandingMap.get(party.id)?.outstandingPaise ?? '0';
                return (
                  <Card key={party.id}>
                    <CardContent className="space-y-3 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link href={`/dealers/${party.id}`} className="text-sm font-bold text-primary hover:underline">
                            {party.businessName}
                          </Link>
                          <p className="font-mono text-muted-foreground">{party.dealerCode}</p>
                        </div>
                        <Badge variant={party.active ? 'success' : 'secondary'}>{party.active ? 'Active' : 'Inactive'}</Badge>
                      </div>
                      <p>{party.dealerType.replaceAll('_', ' ')} · {party.city || party.state || '—'}</p>
                      <p className="text-muted-foreground">Assignee: {party.employee?.name ?? 'Unassigned'}</p>
                      <div className="flex justify-between border-t pt-2">
                        <span>Outstanding: <strong className="tabular-nums">{formatPaiseStringINR(out)}</strong></span>
                        <span>Limit: <strong className="tabular-nums">{formatPaiseStringINR(party.creditLimitPaise)}</strong></span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" asChild><Link href={`/dealers/${party.id}`}>Profile</Link></Button>
                        {canEdit && <Button size="sm" variant="ghost" onClick={() => { setEditingParty(party); setDialogOpen(true); }}>Edit</Button>}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[1050px] text-xs">
                <thead className="bg-muted/40">
                  <tr>
                    {['Code', 'Business Name', 'Type', 'Location', 'Assigned Employee', 'Credit Limit', 'Outstanding', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parties.map((party) => {
                    const out = outstandingMap.get(party.id);
                    const bal = BigInt(out?.outstandingPaise ?? '0');
                    const limitVal = BigInt(party.creditLimitPaise);
                    const exceeded = limitVal > 0n && bal > limitVal;
                    return (
                      <tr key={party.id} className="border-t">
                        <td className="px-3 py-3 font-mono">{party.dealerCode}</td>
                        <td className="px-3 py-3">
                          <Link href={`/dealers/${party.id}`} className="font-semibold text-primary hover:underline">
                            {party.businessName}
                          </Link>
                          <p className="text-[11px] text-muted-foreground">{party.contactPerson || '—'} · {party.mobile || '—'}</p>
                        </td>
                        <td className="px-3 py-3">{party.dealerType.replaceAll('_', ' ')}</td>
                        <td className="px-3 py-3">{[party.city, party.state].filter(Boolean).join(', ') || '—'}</td>
                        <td className="px-3 py-3">{party.employee?.name ?? '—'}</td>
                        <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(party.creditLimitPaise)}</td>
                        <td className="px-3 py-3 tabular-nums">
                          <span className={exceeded ? 'font-semibold text-destructive' : 'font-semibold'}>
                            {formatPaiseStringINR(out?.outstandingPaise ?? '0')}
                          </span>
                          {exceeded && <Badge variant="danger" className="ml-1.5 text-[10px]">Over limit</Badge>}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant={party.active ? 'success' : 'secondary'}>{party.active ? 'Active' : 'Inactive'}</Badge>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Button size="sm" variant="outline" asChild><Link href={`/dealers/${party.id}`}>View</Link></Button>
                            <Button size="sm" variant="ghost" asChild><Link href={`/ledger?dealer=${encodeURIComponent(party.id)}`}>Ledger</Link></Button>
                            {canEdit && (
                              <>
                                <Button size="sm" variant="ghost" onClick={() => { setEditingParty(party); setDialogOpen(true); }}>Edit</Button>
                                <Button size="sm" variant="ghost" disabled={busyId === party.id} onClick={() => void toggleStatus(party)}>
                                  {party.active ? 'Deactivate' : 'Activate'}
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Showing {parties.length} of {total} dealers</span>
              <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
                <SelectTrigger className="h-8 w-20"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[10, 25, 50].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span>Page {page} of {totalPages}</span>
              <Button size="sm" variant="outline" disabled={loading || page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <PartyFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingParty={editingParty}
        allParties={allPartiesForHierarchy}
        assignees={assignees}
        currentUserId={currentUser?.id ?? ''}
        onSaved={() => { void load(); }}
      />
    </div>
  );
}
