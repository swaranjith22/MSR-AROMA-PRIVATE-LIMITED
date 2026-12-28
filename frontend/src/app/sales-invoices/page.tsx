'use client';

import * as React from 'react';
import Link from 'next/link';
import { Download, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { downloadSalesInvoicePdf } from '@/lib/erp-documents';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiInvoice, commerceApi } from '@/services/commerce-api';
import { settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

function statusLabel(status: ApiInvoice['status']) {
  return {
    DRAFT: 'Draft',
    PENDING_DISCOUNT_APPROVAL: 'Pending Discount Approval',
    PENDING_APPROVAL: 'Pending Bill Approval',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    VOIDED: 'Reversed / Voided',
  }[status];
}

export default function SalesInvoicesPage() {
  const pushToast = useErpStore((state) => state.pushToast);
  const permissions = useErpStore((state) => state.currentUser?.permissions ?? []);
  const canApprove = permissions.includes('invoices:APPROVE');
  const canReject = permissions.includes('invoices:REJECT');
  const canReverse = permissions.includes('invoices:CANCEL');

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
      const response = await commerceApi.invoices(page, { search: search.trim() || undefined });
      setResult(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invoices could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, search.trim() ? 220 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const invoices = result?.data ?? [];

  async function downloadPdf(invoice: ApiInvoice) {
    setBusyId(invoice.id);
    try {
      const [full, profile] = await Promise.all([
        commerceApi.invoice(invoice.id),
        settingsApi.profile().catch(() => undefined),
      ]);
      await downloadSalesInvoicePdf(full, profile);
    } catch (cause) {
      pushToast('PDF download failed', cause instanceof Error ? cause.message : 'Could not build invoice PDF.', 'warning');
    } finally {
      setBusyId(undefined);
    }
  }

  async function act(invoice: ApiInvoice, action: 'approveDiscount' | 'approve' | 'reject' | 'reverse') {
    let reason: string | undefined;
    if (action === 'reject' || action === 'reverse') {
      reason = window.prompt(`Reason to ${action} ${invoice.invoiceNumber}`)?.trim();
      if (!reason) return;
    }
    setBusyId(invoice.id);
    setError('');
    try {
      if (action === 'approveDiscount') await commerceApi.approveDiscount(invoice.id);
      else if (action === 'approve') await commerceApi.approveInvoice(invoice.id);
      else if (action === 'reject') await commerceApi.rejectInvoice(invoice.id, reason!);
      else await commerceApi.reverseInvoice(invoice.id, reason!);
      pushToast('Invoice updated', `${invoice.invoiceNumber} updated in PostgreSQL.`, 'success');
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Invoice action failed.';
      setError(message);
      pushToast('Invoice action failed', message, 'warning');
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Sales Invoices</h1>
          <p className="text-sm text-muted-foreground">Database-backed invoices with approval gating, due dates, rejection & compensating reversal.</p>
        </div>
        <Button size="sm" asChild>
          <Link href="/sales-invoices/new"><Plus className="h-4 w-4" />New Invoice</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total', result?.total ?? 0],
          ['Approved', invoices.filter((invoice) => invoice.status === 'APPROVED').length],
          ['Pending', invoices.filter((invoice) => invoice.status.includes('PENDING')).length],
          ['Rejected / Voided', invoices.filter((invoice) => invoice.status === 'REJECTED' || invoice.status === 'VOIDED').length],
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
            <Input className="pl-8" value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search invoice # or dealer" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[980px] text-xs">
              <thead className="bg-muted/40">
                <tr>{['Invoice', 'Dealer', 'Date', 'Due Date', 'Total', 'Status', 'Posting', 'Actions'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Loading invoices…</td></tr>
                ) : invoices.length === 0 ? (
                  <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Invoice data is unavailable.' : 'No invoices found.'}</td></tr>
                ) : invoices.map((invoice) => {
                  const isPending = invoice.status === 'PENDING_DISCOUNT_APPROVAL' || invoice.status === 'PENDING_APPROVAL';
                  return (
                    <tr key={invoice.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{invoice.invoiceNumber}</td>
                      <td className="px-3 py-3">{invoice.dealer.businessName}</td>
                      <td className="px-3 py-3">{new Date(invoice.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="px-3 py-3 font-medium tabular-nums">{formatPaiseStringINR(invoice.totalPaise)}</td>
                      <td className="px-3 py-3">
                        <Badge variant={invoice.status === 'APPROVED' ? 'success' : invoice.status === 'REJECTED' || invoice.status === 'VOIDED' ? 'danger' : 'warning'}>
                          {statusLabel(invoice.status)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">{invoice.status === 'APPROVED' ? 'Posted' : invoice.status === 'VOIDED' ? 'Reversed' : 'Not posted'}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="outline" asChild><Link href={`/sales-invoices/${invoice.id}`}>View</Link></Button>
                          <Button size="sm" variant="outline" disabled={busyId === invoice.id} onClick={() => void downloadPdf(invoice)}><Download className="h-3.5 w-3.5" />PDF</Button>
                          {canApprove && isPending && (
                            <Button
                              size="sm"
                              disabled={busyId === invoice.id}
                              onClick={() => void act(invoice, invoice.status === 'PENDING_DISCOUNT_APPROVAL' ? 'approveDiscount' : 'approve')}
                            >
                              {busyId === invoice.id ? 'Saving…' : invoice.status === 'PENDING_DISCOUNT_APPROVAL' ? 'Approve Discount' : 'Approve'}
                            </Button>
                          )}
                          {canReject && isPending && (
                            <Button size="sm" variant="outline" disabled={busyId === invoice.id} onClick={() => void act(invoice, 'reject')}>
                              Reject
                            </Button>
                          )}
                          {canReverse && invoice.status === 'APPROVED' && (
                            <Button size="sm" variant="ghost" disabled={busyId === invoice.id} onClick={() => void act(invoice, 'reverse')}>
                              Reverse
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
