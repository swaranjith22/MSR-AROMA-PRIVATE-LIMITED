'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiInvoice, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

function statusLabel(status: ApiInvoice['status']) {
  return {
    DRAFT: 'Draft',
    PENDING_DISCOUNT_APPROVAL: 'Pending Discount Approval',
    PENDING_APPROVAL: 'Pending Bill Approval',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    VOIDED: 'Voided',
  }[status];
}

export default function SalesInvoicesPage() {
  const pushToast = useErpStore((state) => state.pushToast);
  const [page, setPage] = React.useState(1);
  const [result, setResult] = React.useState<{ data: ApiInvoice[]; total: number; totalPages: number }>();
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string>();
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await commerceApi.invoices(page);
      setResult(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invoices could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filtered = (result?.data ?? []).filter((invoice) =>
    `${invoice.invoiceNumber} ${invoice.dealer.businessName}`.toLowerCase().includes(search.toLowerCase()),
  );

  async function approve(invoice: ApiInvoice) {
    setBusyId(invoice.id);
    try {
      if (invoice.status === 'PENDING_DISCOUNT_APPROVAL') {
        await commerceApi.approveDiscount(invoice.id);
      } else {
        await commerceApi.approveInvoice(invoice.id);
      }
      pushToast('Approval saved', `${invoice.invoiceNumber} was updated by the server.`, 'success');
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Invoice approval failed.';
      setError(message);
      pushToast('Approval failed', message, 'warning');
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES</Badge>
          <h1 className="mt-2 text-2xl font-bold">Sales Invoices</h1>
          <p className="text-sm text-muted-foreground">Database-backed invoices and approval-gated posting.</p>
        </div>
        <Button size="sm" asChild>
          <Link href="/sales-invoices/new"><Plus className="h-4 w-4" />New Invoice</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total', result?.total ?? 0],
          ['Approved', (result?.data ?? []).filter((invoice) => invoice.status === 'APPROVED').length],
          ['Pending', (result?.data ?? []).filter((invoice) => invoice.status.includes('PENDING')).length],
          ['Rejected', (result?.data ?? []).filter((invoice) => invoice.status === 'REJECTED').length],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-lg font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Invoice register</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoice or dealer" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[950px] text-xs">
              <thead className="bg-muted/40">
                <tr>{['Invoice', 'Dealer', 'Date', 'Due', 'Total', 'Status', 'Posting', 'Actions'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Loading invoices…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Invoice data is unavailable.' : 'No invoices found.'}</td></tr>
                ) : filtered.map((invoice) => (
                  <tr key={invoice.id} className="border-t">
                    <td className="px-3 py-3 font-mono">{invoice.invoiceNumber}</td>
                    <td className="px-3 py-3">{invoice.dealer.businessName}</td>
                    <td className="px-3 py-3">{new Date(invoice.createdAt).toLocaleDateString('en-IN')}</td>
                    <td className="px-3 py-3">—</td>
                    <td className="px-3 py-3 font-medium">{formatPaiseStringINR(invoice.totalPaise)}</td>
                    <td className="px-3 py-3"><Badge variant={invoice.status === 'APPROVED' ? 'success' : invoice.status === 'REJECTED' ? 'secondary' : 'warning'}>{statusLabel(invoice.status)}</Badge></td>
                    <td className="px-3 py-3">{invoice.status === 'APPROVED' ? 'Posted' : 'Not posted'}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" asChild><Link href={`/sales-invoices/${invoice.id}`}>View</Link></Button>
                        {(invoice.status === 'PENDING_DISCOUNT_APPROVAL' || invoice.status === 'PENDING_APPROVAL') && (
                          <Button size="sm" disabled={busyId === invoice.id} onClick={() => void approve(invoice)}>
                            {busyId === invoice.id ? 'Saving…' : invoice.status === 'PENDING_DISCOUNT_APPROVAL' ? 'Approve Discount' : 'Approve'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {page} of {Math.max(1, result?.totalPages ?? 1)}</span>
            <Button variant="outline" size="sm" disabled={loading || page >= (result?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
