'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseStringINR } from '@/lib/money';
import { downloadCreditNotePdf } from '@/lib/erp-documents';
import { ApiCreditNote, ApiInvoice, ApiSalesReturn, commerceApi } from '@/services/commerce-api';
import { settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

interface ReturnDraftLine {
  skuId: string;
  description: string;
  soldQuantity: string;
  quantity: string;
  restock: boolean;
  batchNo: string;
  selected: boolean;
}

export default function SalesReturnsPage() {
  const pushToast = useErpStore((state) => state.pushToast);
  const permissions = useErpStore((state) => state.currentUser?.permissions ?? []);
  const canCreate = permissions.includes('returns:CREATE');
  const canApprove = permissions.includes('returns:APPROVE');
  const canReject = permissions.includes('returns:REJECT');

  const [returns, setReturns] = React.useState<ApiSalesReturn[]>([]);
  const [creditNotes, setCreditNotes] = React.useState<ApiCreditNote[]>([]);
  const [invoices, setInvoices] = React.useState<ApiInvoice[]>([]);
  const [invoicePage, setInvoicePage] = React.useState(1);
  const [invoiceTotalPages, setInvoiceTotalPages] = React.useState(1);
  const [invoiceSearch, setInvoiceSearch] = React.useState('');

  const [page, setPage] = React.useState({ page: 1, totalPages: 1, total: 0 });
  const [pageNumber, setPageNumber] = React.useState(1);
  const [newOpen, setNewOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const [invoiceId, setInvoiceId] = React.useState('');
  const [lines, setLines] = React.useState<ReturnDraftLine[]>([]);
  const [reason, setReason] = React.useState('');
  const idempotencyKey = React.useRef<{ signature: string; key: string } | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [result, cnRes] = await Promise.all([
        commerceApi.returns(pageNumber),
        commerceApi.creditNotes(1).catch(() => ({ data: [] as ApiCreditNote[] })),
      ]);
      setReturns(result.data);
      setCreditNotes(cnRes.data);
      setPage({ page: result.page, totalPages: result.totalPages, total: result.total });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sales returns could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [pageNumber]);

  React.useEffect(() => { void load(); }, [load]);

  const loadInvoices = React.useCallback(async () => {
    if (!newOpen || !canCreate) return;
    try {
      const res = await commerceApi.invoices(invoicePage, {
        status: 'APPROVED',
        search: invoiceSearch.trim() || undefined,
        limit: 10,
      });
      setInvoices(res.data);
      setInvoiceTotalPages(Math.max(1, res.totalPages));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Approved invoices could not be loaded.');
    }
  }, [canCreate, invoicePage, invoiceSearch, newOpen]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void loadInvoices(); }, invoiceSearch.trim() ? 200 : 0);
    return () => window.clearTimeout(t);
  }, [loadInvoices, invoiceSearch]);

  const selectedInvoice = invoices.find((inv) => inv.id === invoiceId);

  const selectInvoice = (id: string) => {
    setInvoiceId(id);
    const inv = invoices.find((row) => row.id === id);
    setLines(
      inv
        ? inv.items.map((item, idx) => ({
            skuId: item.skuId,
            description: item.descriptionSnapshot,
            soldQuantity: item.quantity,
            quantity: '1',
            restock: true,
            batchNo: '',
            selected: idx === 0,
          }))
        : []
    );
  };

  const submitReturn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = lines.filter((l) => l.selected && Number(l.quantity) > 0);
    if (!selectedInvoice || chosen.length === 0 || !reason.trim()) {
      setError('Select an approved invoice, at least one item line with positive quantity, and enter a reason.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      invoiceId: selectedInvoice.id,
      reason: reason.trim(),
      items: chosen.map((l) => ({
        skuId: l.skuId,
        quantity: l.quantity,
        restock: l.restock,
        ...(l.batchNo.trim() ? { batchNo: l.batchNo.trim() } : {}),
      })),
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
      setLines([]);
      setReason('');
      setNewOpen(false);
      pushToast('Return submitted', 'Multi-line sales return submitted for approval.', 'success');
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
      pushToast('Return approved', `Credit Note ${entry.creditNoteNumber} issued and posted once to ledger.`, 'success');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Return approval failed.');
    } finally {
      setSaving(false);
    }
  };

  const reject = async (entry: ApiSalesReturn) => {
    const r = window.prompt(`Reason for rejecting ${entry.creditNoteNumber}`)?.trim();
    if (!r) return;
    setSaving(true);
    setError('');
    try {
      await commerceApi.rejectSalesReturn(entry.id, r);
      pushToast('Return rejected', `${entry.creditNoteNumber} was rejected without ledger credit.`, 'info');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Return rejection failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SALES · RETURNS & CREDIT NOTES</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Sales Returns &amp; Credit Notes</h1>
          <p className="text-sm text-muted-foreground">Multi-line approved-invoice returns with single-posting Credit Notes.</p>
        </div>
        {canCreate && <Button onClick={() => setNewOpen((value) => !value)}>{newOpen ? 'Close' : 'New Return'}</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {newOpen && canCreate && (
        <Card>
          <CardHeader><CardTitle className="text-base">Submit Multi-Line Return</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-4 text-sm" onSubmit={submitReturn}>
              <div className="space-y-2 rounded border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Select Approved Invoice (Page {invoicePage} of {invoiceTotalPages})</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      className="h-8 w-52 text-xs"
                      placeholder="Search invoice # or dealer"
                      value={invoiceSearch}
                      onChange={(e) => { setInvoicePage(1); setInvoiceSearch(e.target.value); }}
                    />
                    <Button type="button" size="sm" variant="outline" disabled={invoicePage <= 1} onClick={() => setInvoicePage((p) => p - 1)}>Prev</Button>
                    <Button type="button" size="sm" variant="outline" disabled={invoicePage >= invoiceTotalPages} onClick={() => setInvoicePage((p) => p + 1)}>Next</Button>
                  </div>
                </div>
                <select
                  id="return-invoice"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  required
                  value={invoiceId}
                  onChange={(e) => selectInvoice(e.target.value)}
                >
                  <option value="">Choose approved invoice</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} · {inv.dealer.businessName} · {formatPaiseStringINR(inv.totalPaise)}
                    </option>
                  ))}
                </select>
              </div>

              {lines.length > 0 && (
                <div className="space-y-2">
                  <Label>Return Items (Select one or more SKU rows)</Label>
                  <div className="overflow-x-auto rounded border">
                    <table className="w-full min-w-[680px] text-xs">
                      <thead className="bg-muted/40">
                        <tr>{['Include', 'Product', 'Sold Qty', 'Return Qty', 'Batch No', 'Restock'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {lines.map((line, idx) => (
                          <tr key={line.skuId} className="border-t">
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={line.selected}
                                onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, selected: e.target.checked } : r))}
                              />
                            </td>
                            <td className="px-3 py-2">{line.description}</td>
                            <td className="px-3 py-2 tabular-nums">{line.soldQuantity}</td>
                            <td className="px-3 py-2 w-28">
                              <Input
                                className="h-8 text-xs"
                                disabled={!line.selected}
                                type="number"
                                min="0.001"
                                step="0.001"
                                value={line.quantity}
                                onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, quantity: e.target.value } : r))}
                              />
                            </td>
                            <td className="px-3 py-2 w-32">
                              <Input
                                className="h-8 text-xs"
                                disabled={!line.selected}
                                value={line.batchNo}
                                placeholder="Optional"
                                onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, batchNo: e.target.value } : r))}
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                disabled={!line.selected}
                                checked={line.restock}
                                onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, restock: e.target.checked } : r))}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="return-reason">Return Reason *</Label>
                <Input id="return-reason" required minLength={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Damaged packaging / Near expiry return" />
              </div>

              <Button type="submit" disabled={saving || !selectedInvoice}>{saving ? 'Submitting…' : 'Submit Return'}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="returns">
        <TabsList>
          <TabsTrigger value="returns">Sales Returns ({page.total})</TabsTrigger>
          <TabsTrigger value="credit-notes">Issued Credit Notes ({creditNotes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="returns" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-4">
              <table className="w-full min-w-[1050px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Credit note', 'Invoice', 'Dealer', 'SKU', 'Qty', 'Reason', 'Restock', 'Credit', 'Status', 'Action'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {loading ? <tr><td colSpan={10} className="px-3 py-8 text-center text-muted-foreground">Loading sales returns…</td></tr>
                    : returns.length === 0 ? <tr><td colSpan={10} className="px-3 py-8 text-center text-muted-foreground">No sales returns recorded.</td></tr>
                      : returns.flatMap((entry) => entry.items.map((item, itemIdx) => (
                        <tr key={item.id} className="border-t">
                          <td className="px-3 py-3 font-mono">{entry.creditNoteNumber}</td>
                          <td className="px-3 py-3">{entry.invoice.invoiceNumber}</td>
                          <td className="px-3 py-3">{entry.dealer.businessName}</td>
                          <td className="px-3 py-3">{item.sku.code} · {item.sku.product.name}</td>
                          <td className="px-3 py-3 tabular-nums">{item.quantity}</td>
                          <td className="px-3 py-3">
                            {entry.reason}
                            {entry.rejectionReason && <p className="text-[11px] text-destructive">Rejected: {entry.rejectionReason}</p>}
                          </td>
                          <td className="px-3 py-3">{item.restock ? 'Yes' : 'No'}</td>
                          <td className="px-3 py-3 tabular-nums font-medium">{formatPaiseStringINR(item.creditPaise)}</td>
                          <td className="px-3 py-3"><Badge variant={entry.status === 'APPROVED' ? 'success' : entry.status === 'REJECTED' ? 'danger' : 'outline'}>{entry.status.replaceAll('_', ' ')}</Badge></td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {itemIdx === 0 && entry.status === 'PENDING_APPROVAL' && (
                                <>
                                  {canApprove && <Button size="sm" disabled={saving} onClick={() => void approve(entry)}>Approve</Button>}
                                  {canReject && <Button size="sm" variant="outline" disabled={saving} onClick={() => void reject(entry)}>Reject</Button>}
                                </>
                              )}
                              {itemIdx === 0 && entry.status === 'APPROVED' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    const profile = await settingsApi.profile().catch(() => undefined);
                                    await downloadCreditNotePdf(entry, profile);
                                  }}
                                >
                                  PDF
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )))}
                </tbody>
              </table>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <Button size="sm" variant="outline" disabled={loading || pageNumber <= 1} onClick={() => setPageNumber((v) => v - 1)}>Previous</Button>
                <span>Page {page.page} of {Math.max(page.totalPages, 1)}</span>
                <Button size="sm" variant="outline" disabled={loading || pageNumber >= page.totalPages} onClick={() => setPageNumber((v) => v + 1)}>Next</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="credit-notes" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-4">
              <table className="w-full min-w-[780px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Credit Note #', 'Date', 'Dealer', 'Invoice #', 'Reason', 'Credit Amount', 'Status', 'PDF'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {creditNotes.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No credit notes issued yet.</td></tr>
                  ) : creditNotes.map((cn) => (
                    <tr key={cn.id} className="border-t">
                      <td className="px-3 py-3 font-mono font-semibold">{cn.creditNoteNumber}</td>
                      <td className="px-3 py-3">{new Date(cn.issuedAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{cn.dealer.businessName}</td>
                      <td className="px-3 py-3 font-mono">{cn.invoice.invoiceNumber}</td>
                      <td className="px-3 py-3">{cn.reason}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(cn.amountPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="success">{cn.status}</Badge></td>
                      <td className="px-3 py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const profile = await settingsApi.profile().catch(() => undefined);
                            await downloadCreditNotePdf(cn, profile);
                          }}
                        >
                          Download PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
