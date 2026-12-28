'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { downloadSalesInvoicePdf } from '@/lib/erp-documents';
import { settingsApi } from '@/services/settings-api';
import { ApiInvoice, commerceApi } from '@/services/commerce-api';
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

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const pushToast = useErpStore((s) => s.pushToast);
  const permissions = useErpStore((s) => s.currentUser?.permissions ?? []);
  const canApprove = permissions.includes('invoices:APPROVE');
  const canReject = permissions.includes('invoices:REJECT');
  const canReverse = permissions.includes('invoices:CANCEL');

  const [invoice, setInvoice] = React.useState<ApiInvoice>();
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setInvoice(await commerceApi.invoice(params.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invoice could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => { void load(); }, [load]);

  const act = async (action: 'approveDiscount' | 'approve' | 'reject' | 'reverse') => {
    if (!invoice) return;
    let reason: string | undefined;
    if (action === 'reject' || action === 'reverse') {
      reason = window.prompt(`Reason to ${action} ${invoice.invoiceNumber}`)?.trim();
      if (!reason) return;
    }
    setBusy(true);
    setError('');
    try {
      if (action === 'approveDiscount') await commerceApi.approveDiscount(invoice.id);
      else if (action === 'approve') await commerceApi.approveInvoice(invoice.id);
      else if (action === 'reject') await commerceApi.rejectInvoice(invoice.id, reason!);
      else await commerceApi.reverseInvoice(invoice.id, reason!);
      pushToast('Invoice updated', `${invoice.invoiceNumber} updated in PostgreSQL.`, 'success');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invoice action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading invoice…</CardContent></Card>;
  if (error && !invoice) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error || 'Invoice not found.'}</p>
          <Button asChild variant="outline"><Link href="/sales-invoices">Back to invoices</Link></Button>
        </CardContent>
      </Card>
    );
  }
  if (!invoice) return null;

  const isPending = invoice.status === 'PENDING_DISCOUNT_APPROVAL' || invoice.status === 'PENDING_APPROVAL';

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/sales-invoices"><ArrowLeft className="h-4 w-4" />Sales Invoices</Link></Button>
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">{invoice.invoiceNumber}</h1>
          <p className="text-sm text-muted-foreground">
            Created {new Date(invoice.createdAt).toLocaleString('en-IN')}
            {invoice.dueDate ? ` · Due ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={invoice.status === 'APPROVED' ? 'success' : invoice.status === 'REJECTED' || invoice.status === 'VOIDED' ? 'danger' : 'warning'}>
            {statusLabel(invoice.status)}
          </Badge>
          {canApprove && isPending && (
            <Button size="sm" disabled={busy} onClick={() => void act(invoice.status === 'PENDING_DISCOUNT_APPROVAL' ? 'approveDiscount' : 'approve')}>
              {invoice.status === 'PENDING_DISCOUNT_APPROVAL' ? 'Approve Discount' : 'Approve Invoice'}
            </Button>
          )}
          {canReject && isPending && <Button size="sm" variant="outline" disabled={busy} onClick={() => void act('reject')}>Reject</Button>}
          {canReverse && invoice.status === 'APPROVED' && <Button size="sm" variant="destructive" disabled={busy} onClick={() => void act('reverse')}>Reverse Invoice</Button>}
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const profile = await settingsApi.profile().catch(() => undefined);
              await downloadSalesInvoicePdf(invoice, profile);
            }}
          >
            <Printer className="h-4 w-4" />Download Invoice PDF
          </Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {(invoice.rejectionReason || invoice.reversalReason) && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 text-xs">
            {invoice.rejectionReason && <p><strong>Rejection Reason:</strong> {invoice.rejectionReason}</p>}
            {invoice.reversalReason && <p><strong>Reversal Reason:</strong> {invoice.reversalReason}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Dealer and tax details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm md:grid-cols-3">
          <p><span className="text-muted-foreground">Dealer</span><br /><strong>{invoice.dealer.businessName}</strong></p>
          <p><span className="text-muted-foreground">Dealer code</span><br /><strong>{invoice.dealer.dealerCode}</strong></p>
          <p><span className="text-muted-foreground">Source Order</span><br /><strong>{invoice.salesOrderId ? <Link href={`/sales-orders/${invoice.salesOrderId}`} className="text-primary hover:underline">View Order</Link> : 'Direct Invoice'}</strong></p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[800px] text-xs">
            <thead className="bg-muted/40"><tr>{['SKU ID', 'Description', 'Quantity', 'Unit price', 'Discount', 'GST', 'Line total'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>{invoice.items.map((item) => (
              <tr key={item.id} className="border-t">
                <td className="px-3 py-3 font-mono">{item.skuId.slice(0, 8)}</td>
                <td className="px-3 py-3">{item.descriptionSnapshot}</td>
                <td className="px-3 py-3 tabular-nums">{item.quantity}</td>
                <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(item.unitPricePaise)}</td>
                <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(item.discountPaise)}</td>
                <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(item.gstPaise)}</td>
                <td className="px-3 py-3 font-medium tabular-nums">{formatPaiseStringINR(item.totalPaise)}</td>
              </tr>
            ))}</tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="ml-auto max-w-sm space-y-2 p-4 text-sm">
          <p className="flex justify-between"><span>Taxable</span><strong className="tabular-nums">{formatPaiseStringINR(invoice.taxablePaise)}</strong></p>
          <p className="flex justify-between"><span>Discount</span><strong className="tabular-nums">{formatPaiseStringINR(invoice.discountPaise)}</strong></p>
          <p className="flex justify-between"><span>GST</span><strong className="tabular-nums">{formatPaiseStringINR(invoice.gstPaise)}</strong></p>
          <p className="flex justify-between border-t pt-2 text-lg"><span>Payable</span><strong className="tabular-nums">{formatPaiseStringINR(invoice.totalPaise)}</strong></p>
        </CardContent>
      </Card>
    </div>
  );
}
