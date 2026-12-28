'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiInvoice } from '@/services/commerce-api';
import { apiClient } from '@/services/api-client';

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

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = React.useState<ApiInvoice>();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    apiClient.request<ApiInvoice>(`/invoices/${encodeURIComponent(params.id)}`)
      .then((result) => { if (active) setInvoice(result); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Invoice could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id]);

  if (loading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading invoice…</CardContent></Card>;
  if (error || !invoice) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error || 'Invoice not found.'}</p>
          <Button asChild variant="outline"><Link href="/sales-invoices">Back to invoices</Link></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/sales-invoices"><ArrowLeft className="h-4 w-4" />Sales Invoices</Link></Button>
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{invoice.invoiceNumber}</h1>
          <p className="text-sm text-muted-foreground">{new Date(invoice.createdAt).toLocaleString('en-IN')}</p>
        </div>
        <div className="flex gap-2">
          <Badge variant={invoice.status === 'APPROVED' ? 'success' : invoice.status === 'REJECTED' ? 'secondary' : 'warning'}>{statusLabel(invoice.status)}</Badge>
          <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button>
        </div>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Dealer and tax details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm md:grid-cols-3">
          <p><span className="text-muted-foreground">Dealer</span><br /><strong>{invoice.dealer.businessName}</strong></p>
          <p><span className="text-muted-foreground">Dealer code</span><br /><strong>{invoice.dealer.dealerCode}</strong></p>
          <p><span className="text-muted-foreground">Tax</span><br /><strong>Server-configured GST</strong></p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[800px] text-xs">
            <thead className="bg-muted/40"><tr>{['SKU', 'Description', 'Quantity', 'Unit price', 'Discount', 'GST', 'Line total'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>{invoice.items.map((item) => (
              <tr key={item.id} className="border-t">
                <td className="px-3 py-3 font-mono">{item.skuId}</td>
                <td className="px-3 py-3">{item.descriptionSnapshot}</td>
                <td className="px-3 py-3">{item.quantity}</td>
                <td className="px-3 py-3">{formatPaiseStringINR(item.unitPricePaise)}</td>
                <td className="px-3 py-3">{formatPaiseStringINR(item.discountPaise)}</td>
                <td className="px-3 py-3">{formatPaiseStringINR(item.gstPaise)}</td>
                <td className="px-3 py-3 font-medium">{formatPaiseStringINR(item.totalPaise)}</td>
              </tr>
            ))}</tbody>
          </table>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="ml-auto max-w-sm space-y-2 p-4 text-sm">
          <p className="flex justify-between"><span>Taxable</span><strong>{formatPaiseStringINR(invoice.taxablePaise)}</strong></p>
          <p className="flex justify-between"><span>Discount</span><strong>{formatPaiseStringINR(invoice.discountPaise)}</strong></p>
          <p className="flex justify-between"><span>GST</span><strong>{formatPaiseStringINR(invoice.gstPaise)}</strong></p>
          <p className="flex justify-between border-t pt-2 text-lg"><span>Payable</span><strong>{formatPaiseStringINR(invoice.totalPaise)}</strong></p>
        </CardContent>
      </Card>
    </div>
  );
}
