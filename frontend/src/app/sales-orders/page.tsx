'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiSalesOrder, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

export default function SalesOrdersPage() {
  const pushToast = useErpStore((s) => s.pushToast);
  const permissions = useErpStore((s) => s.currentUser?.permissions ?? []);
  const canCreate = permissions.includes('orders:CREATE') || permissions.includes('invoices:CREATE');
  const canApprove = permissions.includes('orders:APPROVE');
  const canCancel = permissions.includes('orders:CANCEL');

  const [orders, setOrders] = React.useState<ApiSalesOrder[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await commerceApi.salesOrders(page, {
        search: search.trim() || undefined,
        status: statusFilter !== 'ALL' ? (statusFilter as ApiSalesOrder['status']) : undefined,
      });
      setOrders(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sales orders could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, search.trim() ? 220 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const act = async (fn: () => Promise<unknown>, id: string, msg: string) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
      pushToast('Order updated', msg, 'success');
      await load();
    } catch (err) {
      const m = err instanceof Error ? err.message : 'Order action failed.';
      setError(m);
      pushToast('Action failed', m, 'warning');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES · LIVE ORDERS</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Sales Orders</h1>
          <p className="text-sm text-muted-foreground">PostgreSQL-backed dealer orders with partial & complete invoice conversion.</p>
        </div>
        {canCreate && (
          <Button size="sm" asChild><Link href="/sales-orders/new"><Plus className="h-4 w-4" />New Sales Order</Link></Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total Orders', total],
          ['Confirmed (On Page)', orders.filter((o) => o.status === 'CONFIRMED').length],
          ['Partially Fulfilled', orders.filter((o) => o.status === 'PARTIALLY_FULFILLED').length],
          ['Fulfilled', orders.filter((o) => o.status === 'FULFILLED').length],
        ].map(([label, val]) => (
          <Card key={String(label)}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold">{val}</p></CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Order Register</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search order # or dealer" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setPage(1); setStatusFilter(v); }}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                {['DRAFT', 'PENDING_APPROVAL', 'CONFIRMED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED'].map((st) => (
                  <SelectItem key={st} value={st}>{st.replaceAll('_', ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <div className="overflow-x-auto rounded border">
            <table className="w-full min-w-[920px] text-xs">
              <thead className="bg-muted/40">
                <tr>{['Order #', 'Dealer', 'Warehouse', 'Date', 'Fulfillment', 'Total', 'Status', 'Actions'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Loading orders…</td></tr>
                  : orders.length === 0 ? <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No sales orders found.</td></tr>
                    : orders.map((order) => {
                      const req = order.items.reduce((s, l) => s + Number(l.quantity), 0);
                      const ful = order.items.reduce((s, l) => s + Number(l.fulfilledQuantity), 0);
                      const canConvert = order.status === 'CONFIRMED' || order.status === 'PARTIALLY_FULFILLED';
                      return (
                        <tr key={order.id} className="border-t">
                          <td className="px-3 py-3 font-mono">{order.orderNumber}</td>
                          <td className="px-3 py-3">{order.dealer.businessName}</td>
                          <td className="px-3 py-3">{order.warehouse.code}</td>
                          <td className="px-3 py-3">{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                          <td className="px-3 py-3 tabular-nums">{ful.toFixed(0)} / {req.toFixed(0)}</td>
                          <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(order.totalPaise)}</td>
                          <td className="px-3 py-3"><Badge variant={order.status === 'CANCELLED' ? 'secondary' : order.status === 'FULFILLED' ? 'success' : 'outline'}>{order.status.replaceAll('_', ' ')}</Badge></td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              <Button size="sm" variant="outline" asChild><Link href={`/sales-orders/${order.id}`}>{canConvert ? 'View / Convert' : 'View'}</Link></Button>
                              {canApprove && (order.status === 'DRAFT' || order.status === 'PENDING_APPROVAL') && (
                                <Button size="sm" disabled={busyId === order.id} onClick={() => void act(() => commerceApi.approveSalesOrder(order.id), order.id, `${order.orderNumber} confirmed.`)}>
                                  Confirm
                                </Button>
                              )}
                              {canCancel && (order.status === 'DRAFT' || order.status === 'PENDING_APPROVAL' || order.status === 'CONFIRMED') && (
                                <Button size="sm" variant="ghost" disabled={busyId === order.id} onClick={() => void act(() => commerceApi.cancelSalesOrder(order.id), order.id, `${order.orderNumber} cancelled.`)}>
                                  Cancel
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

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Showing {orders.length} of {total} orders</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span>Page {page} of {totalPages}</span>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
