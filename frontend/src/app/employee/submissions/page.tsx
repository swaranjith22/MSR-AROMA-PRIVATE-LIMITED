'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyStatePanel } from '@/components/shared/states';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiEmployeeMySummary, employeesApi } from '@/services/employees-api';

type SubmissionTab = 'all' | 'pending' | 'approved' | 'rejected';

function statusBadgeVariant(status: string): 'success' | 'warning' | 'danger' | 'outline' {
  if (status === 'APPROVED' || status === 'CLEARED') return 'success';
  if (status === 'REJECTED' || status === 'BOUNCED' || status === 'VOIDED') return 'danger';
  if (status.includes('PENDING') || status === 'AWAITING_CLEARANCE') return 'warning';
  return 'outline';
}

export default function EmployeeSubmissionsPage() {
  const [summary, setSummary] = React.useState<ApiEmployeeMySummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [tab, setTab] = React.useState<SubmissionTab>('all');
  const [search, setSearch] = React.useState('');

  React.useEffect(() => {
    let active = true;
    employeesApi.mySummary({ datePreset: 'all_time' })
      .then((res) => { if (active) setSummary(res); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Submissions could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const submissions = React.useMemo(() => summary?.submissions ?? [], [summary?.submissions]);
  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((row) => {
      if (tab === 'pending' && !(row.status.includes('PENDING') || row.status === 'AWAITING_CLEARANCE')) return false;
      if (tab === 'approved' && row.status !== 'APPROVED' && row.status !== 'CLEARED') return false;
      if (tab === 'rejected' && row.status !== 'REJECTED' && row.status !== 'BOUNCED' && row.status !== 'VOIDED') return false;
      if (q && !row.number.toLowerCase().includes(q) && !row.dealerName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, submissions, tab]);

  function rowHref(row: ApiEmployeeMySummary['submissions'][number]) {
    if (row.type === 'INVOICE') return `/sales-invoices/${row.id}`;
    if (row.type === 'PAYMENT') return `/payments/${row.id}`;
    return '/sales-returns';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/employee/dashboard">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              My Submissions
            </h1>
            <p className="text-xs text-muted-foreground">
              Live database history of your sales invoices, payment collections, and sales returns.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild>
            <Link href="/sales-invoices/new"><Plus className="mr-1.5 h-3.5 w-3.5" />New Invoice</Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/payments/new"><Plus className="mr-1.5 h-3.5 w-3.5" />Submit Payment</Link>
          </Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Submission Tracker</CardTitle>
              <CardDescription>Approved transactions are immutable and posted in the ledger.</CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search number or dealer…" className="h-8 pl-8 text-xs" />
            </div>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as SubmissionTab)}>
            <TabsList className="grid w-full grid-cols-4 sm:w-auto sm:inline-grid">
              <TabsTrigger value="all">All ({submissions.length})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({submissions.filter((s) => s.status.includes('PENDING') || s.status === 'AWAITING_CLEARANCE').length})</TabsTrigger>
              <TabsTrigger value="approved">Approved ({submissions.filter((s) => s.status === 'APPROVED' || s.status === 'CLEARED').length})</TabsTrigger>
              <TabsTrigger value="rejected">Rejected ({submissions.filter((s) => s.status === 'REJECTED' || s.status === 'BOUNCED' || s.status === 'VOIDED').length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Loading submissions…</p>
          ) : filtered.length === 0 ? (
            <EmptyStatePanel
              title="No matching submissions"
              description="Create a new sales invoice or submit a dealer payment collection to track its approval status here."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">Document #</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Dealer</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Rejection Reason</th>
                    <th className="px-3 py-2.5 text-right">View</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={`${row.type}-${row.id}`} className="border-t">
                      <td className="px-3 py-2.5 font-mono font-semibold">{row.number}</td>
                      <td className="px-3 py-2.5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-2.5"><Badge variant="outline">{row.type}</Badge></td>
                      <td className="px-3 py-2.5">{row.dealerName}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatPaiseStringINR(row.amountPaise)}</td>
                      <td className="px-3 py-2.5"><Badge variant={statusBadgeVariant(row.status)}>{row.status.replaceAll('_', ' ')}</Badge></td>
                      <td className="px-3 py-2.5 text-muted-foreground">{row.rejectionReason || '—'}</td>
                      <td className="px-3 py-2.5 text-right">
                        <Button size="sm" variant="outline" asChild>
                          <Link href={rowHref(row)}><Eye className="mr-1 h-3.5 w-3.5" />Open</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
