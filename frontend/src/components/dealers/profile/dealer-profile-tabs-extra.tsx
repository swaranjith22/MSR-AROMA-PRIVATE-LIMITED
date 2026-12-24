'use client';

import * as React from 'react';
import {
  Download,
  Eye,
  FileText,
  History,
  Lock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FILTER_OPTIONS } from '@/data/mock-dashboard-data';
import { formatDateIN, formatNumberIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { buildDealerSkuAnalysis } from '@/services/dealer.service';
import {
  ComputedDealerFinancials,
  DealerActivityLog,
  DealerDocumentRecord,
  DealerLedgerSourceTxn,
} from '@/types/dealers';

export function DealerInvoicesTab({
  financials,
}: {
  financials: ComputedDealerFinancials;
}) {
  const [inspectInv, setInspectInv] = React.useState<DealerLedgerSourceTxn | null>(null);
  const invoices = financials.transactions.filter((t) => t.kind === 'INVOICE');

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Sales Invoices ({invoices.length})</CardTitle>
        <CardDescription>
          Approval Status and Payment Status remain strictly separated.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {invoices.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            No invoices recorded for this dealer yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-3.5 py-2.5">Invoice No.</th>
                  <th className="px-3.5 py-2.5">Date</th>
                  <th className="px-3.5 py-2.5">Employee</th>
                  <th className="px-3.5 py-2.5">Products</th>
                  <th className="px-3.5 py-2.5 text-right">Taxable</th>
                  <th className="px-3.5 py-2.5 text-right">Discount</th>
                  <th className="px-3.5 py-2.5 text-right">GST</th>
                  <th className="px-3.5 py-2.5 text-right">Total</th>
                  <th className="px-3.5 py-2.5 text-right">Paid</th>
                  <th className="px-3.5 py-2.5 text-right">Outstanding</th>
                  <th className="px-3.5 py-2.5">Payment Status</th>
                  <th className="px-3.5 py-2.5">Approval Status</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {invoices.map((inv) => {
                  const paid = inv.approvalStatus === 'Approved' ? inv.paidTowardsInvoicePaise ?? 0 : 0;
                  const out =
                    inv.approvalStatus === 'Approved' ? Math.max(0, inv.amountPaise - paid) : 0;
                  const productSummary =
                    inv.skuLines && inv.skuLines.length > 0
                      ? inv.skuLines.map((s) => `${s.productName} ${s.packSize}`).join(', ')
                      : inv.description;

                  return (
                    <tr key={inv.id} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-3.5 py-3 font-mono font-bold text-primary whitespace-nowrap">
                        {inv.txnNumber}
                      </td>
                      <td className="px-3.5 py-3 tabular-nums text-muted-foreground whitespace-nowrap">
                        {formatDateIN(inv.date)}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">{inv.employeeName}</td>
                      <td className="px-3.5 py-3 max-w-[200px] truncate text-muted-foreground">
                        {productSummary}
                      </td>
                      <td className="px-3.5 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatPaiseINR(inv.taxablePaise ?? inv.amountPaise)}
                      </td>
                      <td className="px-3.5 py-3 text-right tabular-nums whitespace-nowrap">
                        {inv.discountPaise ? formatPaiseINR(inv.discountPaise) : '—'}
                      </td>
                      <td className="px-3.5 py-3 text-right tabular-nums whitespace-nowrap">
                        {inv.gstPaise ? formatPaiseINR(inv.gstPaise) : '—'}
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatPaiseINR(inv.amountPaise)}
                      </td>
                      <td className="px-3.5 py-3 text-right tabular-nums text-status-success whitespace-nowrap">
                        {formatPaiseINR(paid)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {inv.approvalStatus === 'Approved' ? formatPaiseINR(out) : '—'}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {inv.approvalStatus === 'Pending' ? (
                          <Badge variant="warning">Pending Approval</Badge>
                        ) : inv.approvalStatus === 'Rejected' ? (
                          <Badge variant="danger">Rejected</Badge>
                        ) : (
                          <Badge
                            variant={
                              inv.paymentStatus === 'Paid'
                                ? 'success'
                                : inv.paymentStatus === 'Overdue'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {inv.paymentStatus ?? 'Unpaid'}
                          </Badge>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <Badge
                          variant={
                            inv.approvalStatus === 'Approved'
                              ? 'success'
                              : inv.approvalStatus === 'Rejected'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {inv.approvalStatus}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => setInspectInv(inv)}
                          aria-label={`View ${inv.txnNumber}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!inspectInv} onOpenChange={(o) => !o && setInspectInv(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Invoice Details · {inspectInv?.txnNumber}</DialogTitle>
            <DialogDescription>
              {inspectInv ? `${formatDateIN(inspectInv.date)} · ${inspectInv.employeeName}` : ''}
            </DialogDescription>
          </DialogHeader>
          {inspectInv && (
            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground">{inspectInv.description}</p>
              <div className="grid grid-cols-3 gap-2 rounded border bg-secondary/35 p-3 tabular-nums">
                <div>
                  <span className="text-muted-foreground">Taxable</span>
                  <p className="font-semibold">{formatPaiseINR(inspectInv.taxablePaise ?? inspectInv.amountPaise)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">GST</span>
                  <p className="font-semibold">{formatPaiseINR(inspectInv.gstPaise ?? 0)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Invoice Total</span>
                  <p className="font-bold text-primary">{formatPaiseINR(inspectInv.amountPaise)}</p>
                </div>
              </div>
              {inspectInv.skuLines && inspectInv.skuLines.length > 0 && (
                <div className="rounded border divide-y">
                  {inspectInv.skuLines.map((l) => (
                    <div key={l.skuCode} className="flex justify-between px-3 py-2">
                      <span>
                        {l.productName} ({l.packSize}) × {l.quantityPurchased}
                      </span>
                      <strong className="tabular-nums">{formatPaiseINR(l.lineTotalPaise)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function DealerPaymentsTab({
  financials,
  onExportPayments,
}: {
  financials: ComputedDealerFinancials;
  onExportPayments: (payments: DealerLedgerSourceTxn[]) => void;
}) {
  const [previewProof, setPreviewProof] = React.useState<DealerLedgerSourceTxn | null>(null);
  const payments = financials.transactions.filter((t) => t.kind === 'PAYMENT');

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle>Payment History ({payments.length})</CardTitle>
          <CardDescription>
            Cash, UPI, Bank Transfer & Cheque collections synchronized with Approval Centre.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={() => onExportPayments(payments)}
        >
          <Download className="h-3.5 w-3.5" />
          Export Payments XLSX
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {payments.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            No payment receipts recorded for this dealer yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Receipt No.</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5">Collected By</th>
                  <th className="px-4 py-2.5">Approval Status</th>
                  <th className="px-4 py-2.5">Clearance</th>
                  <th className="px-4 py-2.5 text-right">Proof / Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-primary whitespace-nowrap">
                      {p.txnNumber}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground whitespace-nowrap">
                      {formatDateIN(p.date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.paymentMode ?? 'Cash'}</td>
                    <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">
                      {p.referenceNo}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatPaiseINR(p.amountPaise)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.employeeName}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        variant={
                          p.approvalStatus === 'Approved'
                            ? 'success'
                            : p.approvalStatus === 'Rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {p.approvalStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {p.paymentMode === 'Cheque' ? (
                        <Badge
                          variant={
                            p.chequeStatus === 'Cleared'
                              ? 'success'
                              : p.chequeStatus === 'Bounced'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {p.chequeStatus ?? 'Pending'}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Instant / T+0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => setPreviewProof(p)}
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!previewProof} onOpenChange={(o) => !o && setPreviewProof(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Payment Proof & Receipt Preview</DialogTitle>
            <DialogDescription>
              {previewProof ? `${previewProof.txnNumber} · ${formatDateIN(previewProof.date)}` : ''}
            </DialogDescription>
          </DialogHeader>
          {previewProof && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border-2 border-dashed bg-secondary/35 p-5 text-center space-y-1.5">
                <Badge variant="gold">Fictional Demo Payment Proof</Badge>
                <p className="font-mono text-sm font-bold text-foreground">
                  {previewProof.referenceNo}
                </p>
                <p className="font-heading text-xl font-bold text-primary tabular-nums">
                  {formatPaiseINR(previewProof.amountPaise)}
                </p>
                <p className="text-muted-foreground">
                  Mode: {previewProof.paymentMode ?? 'Cash'} · Collected by {previewProof.employeeName}
                </p>
                <p className="text-[11px] text-muted-foreground">{previewProof.description}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function DealerReturnsTab({ financials }: { financials: ComputedDealerFinancials }) {
  const returns = financials.transactions.filter(
    (t) => t.kind === 'SALES_RETURN' || t.kind === 'CREDIT_NOTE'
  );
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Sales Returns & Credit Notes ({returns.length})</CardTitle>
        <CardDescription>
          Linked Credit Notes are automatically deduplicated so returns never double-credit ledgers.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {returns.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            No sales returns or credit notes recorded for this dealer.
          </p>
        ) : (
          <div className="divide-y text-xs">
            {returns.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground">{r.txnNumber}</span>
                    <Badge variant="outline">{r.kind === 'SALES_RETURN' ? 'Sales Return' : 'Credit Note'}</Badge>
                    <Badge variant={r.approvalStatus === 'Approved' ? 'success' : r.approvalStatus === 'Rejected' ? 'danger' : 'warning'}>
                      {r.approvalStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {formatDateIN(r.date)} · {r.description} · Exec: {r.employeeName}
                  </p>
                </div>
                <span className="font-bold text-red-600 dark:text-red-400 tabular-nums">
                  - {formatPaiseINR(r.amountPaise)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DealerSkuSalesTab({
  financials,
  onExportSku,
}: {
  financials: ComputedDealerFinancials;
  onExportSku: (rows: ReturnType<typeof buildDealerSkuAnalysis>) => void;
}) {
  const [productFilter, setProductFilter] = React.useState('All Products');
  const [packFilter, setPackFilter] = React.useState('All');

  const allSku = React.useMemo(() => buildDealerSkuAnalysis(financials), [financials]);
  const filteredSku = React.useMemo(
    () =>
      allSku.filter((s) => {
        if (productFilter !== 'All Products' && s.productName !== productFilter) return false;
        if (packFilter !== 'All' && s.packSize !== packFilter) return false;
        return true;
      }),
    [allSku, packFilter, productFilter]
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <CardTitle>SKU-wise Sales Analysis ({filteredSku.length})</CardTitle>
            <CardDescription>
              Calculated exclusively from approved invoice line items.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="w-[155px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.products.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={packFilter} onValueChange={setPackFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['All', '50g', '100g', '200g', '500g', '1kg'].map((pk) => (
                  <SelectItem key={pk} value={pk}>
                    {pk === 'All' ? 'All Packs' : pk}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => onExportSku(filteredSku)}
            >
              <Download className="h-3.5 w-3.5" />
              Export SKU XLSX
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {filteredSku.length > 0 && (
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredSku.map((r) => ({
                    sku: `${r.productName} ${r.packSize}`,
                    sales: r.totalSalesValuePaise / 100,
                  }))}
                  margin={{ top: 6, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
                  <XAxis dataKey="sku" tick={{ fontSize: 10, fill: '#667085' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                    tick={{ fontSize: 10, fill: '#667085' }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    formatter={(v: number) => [`₹${new Intl.NumberFormat('en-IN').format(v)}`, 'Sales Value']}
                    contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                  />
                  <Bar dataKey="sales" fill="#065F46" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="overflow-x-auto rounded-md border">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b bg-secondary/60 text-[11px] font-semibold uppercase text-muted-foreground">
                  <th className="px-3.5 py-2.5">Product</th>
                  <th className="px-3.5 py-2.5">SKU Code</th>
                  <th className="px-3.5 py-2.5">Pack Size</th>
                  <th className="px-3.5 py-2.5 text-right">Qty Purchased</th>
                  <th className="px-3.5 py-2.5 text-right">Qty Returned</th>
                  <th className="px-3.5 py-2.5 text-right">Net Qty</th>
                  <th className="px-3.5 py-2.5 text-right">Avg Price</th>
                  <th className="px-3.5 py-2.5 text-right">Total Value</th>
                  <th className="px-3.5 py-2.5 text-right">Last Purchase</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredSku.map((r) => (
                  <tr key={`${r.skuCode}-${r.packSize}`}>
                    <td className="px-3.5 py-2.5 font-semibold">{r.productName}</td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">{r.skuCode}</td>
                    <td className="px-3.5 py-2.5">
                      <Badge variant="outline">{r.packSize}</Badge>
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">{formatNumberIN(r.quantityPurchased)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-red-600">{r.quantityReturned}</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums">{formatNumberIN(r.netQuantity)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">{formatPaiseINR(r.avgSellingPricePaise)}</td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-primary tabular-nums">{formatPaiseINR(r.totalSalesValuePaise)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-muted-foreground">{formatDateIN(r.lastPurchaseDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function DealerTransactionsTab({ financials }: { financials: ComputedDealerFinancials }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>All Dealer Transactions ({financials.transactions.length})</CardTitle>
        <CardDescription>Complete chronological feed across invoices, payments & returns.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y p-0 text-xs">
        {financials.transactions.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-primary">{t.txnNumber}</span>
                <Badge variant="outline">{t.kind}</Badge>
                <Badge variant={t.approvalStatus === 'Approved' ? 'success' : t.approvalStatus === 'Rejected' ? 'danger' : 'warning'}>
                  {t.approvalStatus}
                </Badge>
              </div>
              <p className="mt-0.5 text-muted-foreground">
                {formatDateIN(t.date)} · {t.description} · {t.employeeName}
              </p>
            </div>
            <span className="font-bold tabular-nums">{formatPaiseINR(t.amountPaise)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function DealerDocumentsTab({ docs }: { docs: DealerDocumentRecord[] }) {
  const [selectedDoc, setSelectedDoc] = React.useState<DealerDocumentRecord | null>(null);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Dealer KYC & Supporting Documents ({docs.length})</CardTitle>
        <CardDescription>Fictional prototype documents for onboarding verification.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5 text-xs">
        {docs.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">No supporting documents attached.</p>
        ) : (
          docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-3 rounded-md border bg-secondary/35 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-primary" />
                <div>
                  <p className="font-semibold text-foreground">{d.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {d.docKind} · {d.fileName} · {d.uploadedAt}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setSelectedDoc(d)}>
                <Eye className="h-3 w-3" />
                Preview
              </Button>
            </div>
          ))
        )}
      </CardContent>

      <Dialog open={!!selectedDoc} onOpenChange={(o) => !o && setSelectedDoc(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedDoc?.title}</DialogTitle>
            <DialogDescription>{selectedDoc?.fileName}</DialogDescription>
          </DialogHeader>
          {selectedDoc && (
            <div className="rounded-lg border-2 border-dashed bg-secondary/30 p-5 text-center space-y-2 text-xs">
              <Badge variant="gold">Fictional Demo KYC Preview</Badge>
              <p className="font-mono font-bold">{selectedDoc.referenceNo}</p>
              <p className="text-muted-foreground">{selectedDoc.previewNote}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function DealerActivityTab({ logs }: { logs: DealerActivityLog[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          Immutable Activity & Audit History ({logs.length})
        </CardTitle>
        <CardDescription>Tracks onboarding, profile edits, status toggles & credit limit decisions.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {logs.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">No activity recorded yet.</p>
        ) : (
          logs.map((l) => (
            <div key={l.id} className="flex items-start gap-3 rounded-md border bg-secondary/25 px-3.5 py-2.5">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <div className="flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{l.action}</span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {l.date} · {l.time}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  {l.actor} ({l.role})
                </p>
                <p className="text-foreground/90">{l.detail}</p>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
