'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Edit3, Eye, Lock, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyStatePanel } from '@/components/shared/states';
import { DEMO_ACCOUNTS } from '@/constants/roles';
import { ASSIGNED_DEALERS } from '@/data/mock-employee-data';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { getSyncedEmployeeEntries } from '@/services/employee.service';
import { useErpStore } from '@/store/use-erp-store';
import { EmployeeTransactionEntry } from '@/types/erp';
import {
  EmployeeCreateSubmissionDialog,
  EmployeeEditSubmissionDialog,
  EmployeeStatusBadge,
  TransactionDetailsDrawer,
} from '@/components/employee/submission-modals';

type SubmissionTab = 'all' | 'pending' | 'approved' | 'rejected' | 'drafts';

function isPendingStatus(status: EmployeeTransactionEntry['status']) {
  return (
    status === 'Pending Bill Approval' ||
    status === 'Pending Payment Approval' ||
    status === 'Pending Discount Approval'
  );
}

export default function EmployeeSubmissionsPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const employeeDraftsByAccount = useErpStore((s) => s.employeeDraftsByAccount);

  const activeEmployee =
    currentUser?.role === 'SALES_EMPLOYEE' ? currentUser : DEMO_ACCOUNTS[2];

  const allEntries = React.useMemo(
    () =>
      getSyncedEmployeeEntries(
        activeEmployee.id,
        approvalRequests,
        employeeDraftsByAccount[activeEmployee.id] ?? []
      ),
    [activeEmployee.id, approvalRequests, employeeDraftsByAccount]
  );

  const assignedDealers = React.useMemo(
    () => ASSIGNED_DEALERS.filter((d) => d.employeeAccountId === activeEmployee.id),
    [activeEmployee.id]
  );

  const [tab, setTab] = React.useState<SubmissionTab>('all');
  const [search, setSearch] = React.useState('');
  const [viewingEntry, setViewingEntry] = React.useState<EmployeeTransactionEntry | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<EmployeeTransactionEntry | null>(null);
  const [createKind, setCreateKind] = React.useState<'new_invoice' | 'receive_payment' | null>(
    null
  );

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const reqId = new URLSearchParams(window.location.search).get('requestId');
    if (reqId) {
      const match = allEntries.find((e) => e.txnId === reqId);
      if (match) setViewingEntry(match);
    }
  }, [allEntries]);

  const counts = React.useMemo(
    () => ({
      all: allEntries.length,
      pending: allEntries.filter((e) => isPendingStatus(e.status)).length,
      approved: allEntries.filter((e) => e.status === 'Approved').length,
      rejected: allEntries.filter((e) => e.status === 'Rejected').length,
      drafts: allEntries.filter((e) => e.status === 'Draft').length,
    }),
    [allEntries]
  );

  const filteredEntries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter((e) => {
      if (tab === 'pending' && !isPendingStatus(e.status)) return false;
      if (tab === 'approved' && e.status !== 'Approved') return false;
      if (tab === 'rejected' && e.status !== 'Rejected') return false;
      if (tab === 'drafts' && e.status !== 'Draft') return false;
      if (
        q &&
        !e.txnId.toLowerCase().includes(q) &&
        !e.dealerName.toLowerCase().includes(q) &&
        !e.type.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allEntries, search, tab]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-[11px]">
              {activeEmployee.employeeId}
            </Badge>
            <Badge variant="gold">{activeEmployee.name}</Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            My Submissions
          </h1>
          <p className="text-sm text-muted-foreground">
            Track pending approvals, revise rejected requests, edit drafts, and inspect timelines. Approved records are read-only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setCreateKind('new_invoice')}>
            <Plus className="h-3.5 w-3.5" />
            New Invoice
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/employee/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </div>

      {/* Tabs + Search */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <CardTitle>Submission Queue</CardTitle>
            <CardDescription>
              Created → Submitted → Reviewed → Approved / Rejected & Resubmitted lifecycle
            </CardDescription>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Request ID or Dealer..."
              className="h-8 pl-8 text-xs"
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as SubmissionTab)}>
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
              <TabsTrigger value="approved">Approved ({counts.approved})</TabsTrigger>
              <TabsTrigger value="rejected">Rejected ({counts.rejected})</TabsTrigger>
              <TabsTrigger value="drafts">Drafts ({counts.drafts})</TabsTrigger>
            </TabsList>
          </Tabs>

          {filteredEntries.length === 0 ? (
            <EmptyStatePanel
              title="No submissions in this tab"
              description="Adjust search terms or switch status tabs."
              actionLabel="Show All Submissions"
              onAction={() => {
                setTab('all');
                setSearch('');
              }}
            />
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5">Request ID</th>
                    <th className="px-4 py-2.5">Submission Date</th>
                    <th className="px-4 py-2.5">Dealer</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Approval Stage</th>
                    <th className="px-4 py-2.5">Current Status</th>
                    <th className="px-4 py-2.5">Rejection Reason</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredEntries.map((item) => {
                    const isEditable = item.status === 'Draft' || item.status === 'Rejected';
                    const isApproved = item.status === 'Approved';

                    return (
                      <tr key={item.id} className="hover:bg-secondary/40 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono font-semibold text-foreground">
                            {item.txnId}
                          </span>
                          <p className="text-[10px] text-muted-foreground">{item.type}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                          {formatDateIN(item.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-foreground">
                          {item.dealerName}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right font-semibold tabular-nums">
                          {formatINR(item.amount)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.approvalStage}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <EmployeeStatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3 max-w-[240px]">
                          {item.rejectionReason ? (
                            <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                              {item.rejectionReason}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => setViewingEntry(item)}
                            >
                              <Eye className="h-3 w-3" />
                              Details
                            </Button>

                            {isEditable ? (
                              <Button
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => setEditingEntry(item)}
                              >
                                <Edit3 className="h-3 w-3" />
                                {item.status === 'Rejected' ? 'Revise' : 'Edit'}
                              </Button>
                            ) : isApproved ? (
                              <span
                                title="Approved records are read-only"
                                className="inline-flex items-center gap-1 rounded border bg-secondary/50 px-2 py-1 text-[10px] text-muted-foreground"
                              >
                                <Lock className="h-3 w-3" />
                                Read-only
                              </span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <TransactionDetailsDrawer
        entry={viewingEntry}
        onClose={() => setViewingEntry(null)}
        onEdit={(entry) => setEditingEntry(entry)}
      />

      <EmployeeEditSubmissionDialog
        entry={editingEntry}
        accountId={activeEmployee.id}
        dealers={assignedDealers}
        onClose={() => setEditingEntry(null)}
      />

      <EmployeeCreateSubmissionDialog
        kind={createKind}
        accountId={activeEmployee.id}
        dealers={assignedDealers}
        onOpenChange={(open) => !open && setCreateKind(null)}
      />
    </div>
  );
}
