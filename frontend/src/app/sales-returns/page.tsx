'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiInvoice, ApiSalesReturn, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

export default function SalesReturnsPage() {
  const permissions = useErpStore((state) => state.currentUser?.permissions ?? []);
  const canCreate = permissions.includes('returns:CREATE');
  const canApprove = permissions.includes('returns:APPROVE');
  const [returns, setReturns] = React.useState<ApiSalesReturn[]>([]);
  const [invoices, setInvoices] = React.useState<ApiInvoice[]>([]);
  const [page, setPage] = React.useState({ page: 1, totalPages: 1, total: 0 });
  const [pageNumber, setPageNumber] = React.useState(1);
  const [newOpen, setNewOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [invoiceId, setInvoiceId] = React.useState('');
  const [skuId, setSkuId] = React.useState('');
  const [quantity, setQuantity] = React.useState('1');
  const [reason, setReason] = React.useState('');
  const [batchNo, setBatchNo] = React.useState('');
  const [restock, setRestock] = React.useState(true);
  const idempotencyKey = React.useRef<{ signature: string; key: string } | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await commerceApi.returns(pageNumber);
      setReturns(result.data);
      setPage({ page: result.page, totalPages: result.totalPages, total: result.total });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sales returns could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [pageNumber]);

  React.useEffect(() => { void load(); }, [load]);

  React.useEffect(() => {
    if (!newOpen || !canCreate || invoices.length) return;
    commerceApi.invoices(1)
      .then((result) => setInvoices(result.data.filter((invoice) => invoice.status === 'APPROVED')))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Approved invoices could not be loaded.'));
  }, [canCreate, invoices.length, newOpen]);

  const selectedInvoice = invoices.find((invoice) => invoice.id === invoiceId);
  const selectedItem = selectedInvoice?.items.find((item) => item.skuId === skuId);

  const submitReturn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedInvoice || !selectedItem || !reason.trim()) return;
    setSaving(true);
    setError('');
    const payload = {
      invoiceId: selectedInvoice.id,
      reason: reason.trim(),
      items: [{ skuId: selectedItem.skuId, quantity, restock, ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}) }],
    };
    const signature = JSON.stringify(payload);
    if (!idempotencyKey.current || idempotencyKey.current.signature !== signature) {
      idempotencyKey.current = { signature, key: crypto.randomUUID() };
    }
    try {
      await commerceApi.createSalesReturn({
        ...payload,
        idempotencyKey: idempotencyKey.current.key,
      });
      idempotencyKey.current = null;
      setInvoiceId('');
      setSkuId('');
      setQuantity('1');
      setReason('');
      setBatchNo('');
      setRestock(true);
      setNewOpen(false);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sales return could not be submitted.');
    } finally {
      setSaving(false);
    }
  };

  const approve = async (entry: ApiSalesReturn) => {
    setSaving(true);
    setError('');
    try {
      await commerceApi.approveSalesReturn(entry.id);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Return approval failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES</Badge>
          <h1 className="mt-2 text-2xl font-bold">Sales Returns &amp; Credit Notes</h1>
          <p className="text-sm text-muted-foreground">Approved-invoice returns with transactional credit and optional stock restocking.</p>
        </div>
        {canCreate && <Button onClick={() => setNewOpen((value) => !value)}>{newOpen ? 'Close' : 'New Return'}</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {newOpen && canCreate && (
        <Card>
          <CardHeader><CardTitle className="text-base">Submit a return</CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" onSubmit={submitReturn}>
              <div>
                <Label htmlFor="return-invoice">Approved invoice</Label>
                <select id="return-invoice" className="h-10 w-full rounded-md border bg-background px-3 text-sm" required value={invoiceId} onChange={(event) => { setInvoiceId(event.target.value); setSkuId(''); }}>
                  <option value="">Select invoice</option>
                  {invoices.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · {invoice.dealer.businessName}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="return-sku">Invoice item</Label>
                <select id="return-sku" className="h-10 w-full rounded-md border bg-background px-3 text-sm" required value={skuId} onChange={(event) => setSkuId(event.target.value)} disabled={!selectedInvoice}>
                  <option value="">Select item</option>
                  {selectedInvoice?.items.map((item) => <option key={item.id} value={item.skuId}>{item.descriptionSnapshot} · sold {item.quantity}</option>)}
                </select>
              </div>
              <div><Label htmlFor="return-quantity">Return quantity</Label><Input id="return-quantity" required min="0.001" step="0.001" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></div>
              <div className="md:col-span-2"><Label htmlFor="return-reason">Reason</Label><Input id="return-reason" required minLength={2} value={reason} onChange={(event) => setReason(event.target.value)} /></div>
              <div><Label htmlFor="return-batch">Batch number (optional)</Label><Input id="return-batch" value={batchNo} onChange={(event) => setBatchNo(event.target.value)} /></div>
              <label className="flex items-center gap-2 text-sm md:col-span-2">
                <input type="checkbox" checked={restock} onChange={(event) => setRestock(event.target.checked)} />
                Restock returned items after approval
              </label>
              {selectedItem && <p className="text-xs text-muted-foreground md:col-span-2 lg:col-span-3">Maximum sold quantity on this invoice: {selectedItem.quantity}. Credit amount is calculated by the server from the original invoice.</p>}
              <Button type="submit" disabled={saving || !selectedInvoice || !selectedItem}>{saving ? 'Submitting…' : 'Submit for approval'}</Button>
              {!invoices.length && <p className="self-center text-xs text-muted-foreground">No approved invoices available in the latest invoice page.</p>}
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle className="text-base">Return register ({page.total})</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-xs">
            <thead className="bg-muted/40"><tr>{['Credit note', 'Invoice', 'Dealer', 'SKU', 'Batch', 'Qty', 'Reason', 'Disposition', 'Credit', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">Loading sales returns…</td></tr>
                : returns.length === 0 ? <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Return data is unavailable.' : 'No sales returns recorded.'}</td></tr>
                  : returns.flatMap((entry) => entry.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{entry.creditNoteNumber}</td>
                      <td className="px-3 py-3">{entry.invoice.invoiceNumber}</td>
                      <td className="px-3 py-3">{entry.dealer.businessName}</td>
                      <td className="px-3 py-3">{item.sku.code} · {item.sku.product.name}</td>
                      <td className="px-3 py-3">{item.batchNo || '—'}</td>
                      <td className="px-3 py-3">{item.quantity}</td>
                      <td className="px-3 py-3">{entry.reason}</td>
                      <td className="px-3 py-3">{item.restock ? 'Restock' : 'No restock'}</td>
                      <td className="px-3 py-3">{formatPaiseStringINR(item.creditPaise)}</td>
                      <td className="px-3 py-3"><Badge variant={entry.status === 'APPROVED' ? 'default' : 'outline'}>{entry.status.replaceAll('_', ' ')}</Badge></td>
                      <td className="px-3 py-3">{entry.status === 'PENDING_APPROVAL' && canApprove && <Button size="sm" disabled={saving} onClick={() => void approve(entry)}>Approve Credit</Button>}</td>
                    </tr>
                  )))}
            </tbody>
          </table>
          <div className="mt-3 flex items-center justify-between">
            <Button size="sm" variant="outline" disabled={loading || pageNumber <= 1} onClick={() => setPageNumber((value) => value - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {page.page} of {Math.max(page.totalPages, 1)}</span>
            <Button size="sm" variant="outline" disabled={loading || pageNumber >= page.totalPages} onClick={() => setPageNumber((value) => value + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
