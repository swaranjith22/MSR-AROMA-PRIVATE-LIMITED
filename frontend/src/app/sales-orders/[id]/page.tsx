'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiSalesOrder, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

export default function SalesOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pushToast = useErpStore((s) => s.pushToast);
  const permissions = useErpStore((s) => s.currentUser?.permissions ?? []);
  const canApprove = permissions.includes('orders:APPROVE');
  const canConvert = permissions.includes('invoices:CREATE');

  const [order, setOrder] = React.useState<ApiSalesOrder | null>(null);
  const [convertQtys, setConvertQtys] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    if (!params.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await commerceApi.salesOrder(params.id);
      setOrder(data);
      const initial: Record<string, string> = {};
      for (const item of data.items) {
        const rem = Math.max(0, Number(item.quantity) - Number(item.fulfilledQuantity));
        initial[item.id] = rem > 0 ? String(rem) : '0';
      }
      setConvertQtys(initial);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => { void load(); }, [load]);

  const confirmOrder = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      await commerceApi.approveSalesOrder(order.id);
      pushToast('Order confirmed', `${order.orderNumber} is ready for conversion.`, 'success');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm order.');
    } finally {
      setBusy(false);
    }
  };

  const convertToInvoice = async () => {
    if (!order) return;
    const selectedLines = order.items
      .map((item) => ({
        orderItemId: item.id,
        quantity: convertQtys[item.id] ?? '0',
      }))
      .filter((line) => Number(line.quantity) > 0);

    if (!selectedLines.length) {
      setError('Enter a positive conversion quantity for at least one unfulfilled line.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const inv = await commerceApi.convertSalesOrder(order.id, {
        idempotencyKey: crypto.randomUUID(),
        items: selectedLines,
      });
      pushToast('Invoice created from order', `Created ${inv.invoiceNumber} (${inv.status}).`, 'success');
      router.push(`/sales-invoices/${inv.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading sales order…</CardContent></Card>;
  if (error && !order) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error}</p>
          <Button asChild variant="outline"><Link href="/sales-orders">Back to Orders</Link></Button>
        </CardContent>
      </Card>
    );
  }
  if (!order) return null;

  const isConvertible = order.status === 'CONFIRMED' || order.status === 'PARTIALLY_FULFILLED';

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/sales-orders"><ArrowLeft className="h-4 w-4" />Sales Orders</Link></Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">{order.dealer.dealerCode} · {order.dealer.businessName} · Warehouse {order.warehouse.code}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={order.status === 'CANCELLED' ? 'secondary' : order.status === 'FULFILLED' ? 'success' : 'outline'}>
            {order.status.replaceAll('_', ' ')}
          </Badge>
          {canApprove && (order.status === 'DRAFT' || order.status === 'PENDING_APPROVAL') && (
            <Button size="sm" disabled={busy} onClick={() => void confirmOrder()}>Confirm Order</Button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardHeader><CardTitle className="text-base">Order Lines & Partial / Complete Conversion</CardTitle></CardHeader>
        <CardContent className="space-y-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-xs">
            <thead className="bg-muted/40">
              <tr>{['#', 'Description', 'Requested', 'Fulfilled', 'Remaining', 'Unit Price', 'Line Total', ...(isConvertible && canConvert ? ['Convert Qty'] : [])].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {order.items.map((l) => {
                const rem = Math.max(0, Number(l.quantity) - Number(l.fulfilledQuantity));
                return (
                  <tr key={l.id} className="border-t">
                    <td className="px-3 py-3">{l.lineNumber}</td>
                    <td className="px-3 py-3">{l.descriptionSnapshot}</td>
                    <td className="px-3 py-3 tabular-nums">{l.quantity}</td>
                    <td className="px-3 py-3 tabular-nums">{l.fulfilledQuantity}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums">{rem.toFixed(3)}</td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(l.unitPricePaise)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(l.totalPaise)}</td>
                    {isConvertible && canConvert && (
                      <td className="px-3 py-2 w-28">
                        <Input
                          className="h-8 text-xs"
                          disabled={rem <= 0}
                          value={convertQtys[l.id] ?? '0'}
                          onChange={(e) => setConvertQtys((prev) => ({ ...prev, [l.id]: e.target.value }))}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {isConvertible && canConvert && (
            <div className="flex justify-end">
              <Button disabled={busy} onClick={() => void convertToInvoice()}>
                {busy ? 'Converting…' : 'Convert Selected Quantities to Invoice'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {(order.invoices?.length ?? 0) > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Converted Invoices</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {order.invoices!.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded border p-3">
                <Link href={`/sales-invoices/${inv.id}`} className="font-mono font-semibold text-primary hover:underline">{inv.invoiceNumber}</Link>
                <span>{formatPaiseStringINR(inv.totalPaise)} · <Badge variant="outline">{inv.status}</Badge></span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
