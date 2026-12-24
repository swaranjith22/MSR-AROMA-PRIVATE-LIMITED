'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Calculator, Plus, Save, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormField } from '@/components/erp/form-field';
import { FileUploadPreview, UploadedFilePreviewItem } from '@/components/erp/file-upload-preview';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { DISTRIBUTION_NODES, INVENTORY_BATCHES_DATA, PRODUCTS_SKUS_DATA } from '@/data/mock-erp-data';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  computeLineTotals,
  computeOrderTotals,
  DetailedSalesRecord,
  getSalesCapabilities,
  SalesLineItem,
  useSalesModule,
} from '../sales-store';

const FINISHED_SKUS = PRODUCTS_SKUS_DATA.filter((p) => p.stockType === 'Finished Goods');
const ELIGIBLE_PARTIES = DISTRIBUTION_NODES.filter(
  (p) => p.tier === 'Super Stockist' || p.tier === 'Distributor' || p.tier === 'Retailer'
);

export function SalesOrderForm({
  mode,
  existingRecord,
}: {
  mode: 'create' | 'edit';
  existingRecord?: DetailedSalesRecord;
}) {
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const { createOrder, updateDraftOrder } = useSalesModule();
  const caps = getSalesCapabilities(persona.role);

  const defaultCustomerId =
    existingRecord?.customerId ??
    (persona.role === 'distributor' ? 'p-dist-1' : 'p-dist-2');

  const [customerId, setCustomerId] = React.useState(defaultCustomerId);
  const [orderDate, setOrderDate] = React.useState(existingRecord?.orderDate ?? '2026-12-24');
  const [dispatchDate, setDispatchDate] = React.useState(
    existingRecord?.expectedDispatchDate ?? '2026-12-25'
  );
  const [warehouse, setWarehouse] = React.useState(
    existingRecord?.warehouse ?? 'Hyderabad Central FG'
  );
  const [placeOfSupplyCode, setPlaceOfSupplyCode] = React.useState(
    existingRecord?.placeOfSupplyCode ?? '36'
  );
  const [notes, setNotes] = React.useState(existingRecord?.notes ?? '');
  const [lines, setLines] = React.useState<SalesLineItem[]>(
    existingRecord?.lines ?? [
      {
        id: 'line-init-1',
        skuCode: 'MSR-GM-100G',
        productName: 'MSR Royal Garam Masala 100g',
        hsnCode: '09109100',
        batchNo: 'GM-2612A',
        qty: 100,
        unitPrice: 68.5,
        discountPct: 2,
        sampleGstPct: 5,
      },
    ]
  );
  const [attachments] = React.useState<UploadedFilePreviewItem[]>(
    existingRecord?.attachments ?? []
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const selectedParty =
    ELIGIBLE_PARTIES.find((p) => p.id === customerId) ?? ELIGIBLE_PARTIES[0];

  // Auto-sync place of supply on create when party changes
  const handlePartyChange = (nextId: string) => {
    setCustomerId(nextId);
    const party = ELIGIBLE_PARTIES.find((p) => p.id === nextId);
    if (party) {
      const code = party.gstin.startsWith('37') ? '37' : '36';
      setPlaceOfSupplyCode(code);
      // Re-resolve server price list tier for existing lines
      setLines((prev) =>
        prev.map((l) => {
          const sku = FINISHED_SKUS.find((s) => s.skuCode === l.skuCode);
          if (!sku) return l;
          return {
            ...l,
            unitPrice:
              party.tier === 'Super Stockist'
                ? sku.superStockistPrice
                : sku.distributorPrice,
          };
        })
      );
    }
  };

  const addLine = () => {
    const sku = FINISHED_SKUS[lines.length % FINISHED_SKUS.length];
    const batch = INVENTORY_BATCHES_DATA.find((b) => b.skuCode === sku.skuCode);
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${prev.length}`,
        skuCode: sku.skuCode,
        productName: `${sku.productName} (${sku.packSize.split(' ')[0]})`,
        hsnCode: sku.hsnCode,
        batchNo: batch?.batchNo ?? 'GM-2612A',
        qty: 50,
        unitPrice:
          selectedParty.tier === 'Super Stockist'
            ? sku.superStockistPrice
            : sku.distributorPrice,
        discountPct: 0,
        sampleGstPct: sku.sampleGstPct,
      },
    ]);
  };

  const updateLine = (id: string, patch: Partial<SalesLineItem>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        if (patch.skuCode) {
          const sku = FINISHED_SKUS.find((s) => s.skuCode === patch.skuCode);
          const batch = INVENTORY_BATCHES_DATA.find((b) => b.skuCode === patch.skuCode);
          if (sku) {
            return {
              ...l,
              skuCode: sku.skuCode,
              productName: sku.productName,
              hsnCode: sku.hsnCode,
              batchNo: batch?.batchNo ?? 'BATCH-TBD',
              unitPrice:
                selectedParty.tier === 'Super Stockist'
                  ? sku.superStockistPrice
                  : sku.distributorPrice,
              sampleGstPct: sku.sampleGstPct,
            };
          }
        }
        return { ...l, ...patch };
      })
    );
  };

  const removeLine = (id: string) => {
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const totals = computeOrderTotals(lines, placeOfSupplyCode);
  const maxDiscount = lines.reduce((m, l) => Math.max(m, l.discountPct), 0);
  const projectedExposure = selectedParty.outstanding + totals.grandTotal;
  const creditBreach =
    selectedParty.creditLimit > 0 && projectedExposure > selectedParty.creditLimit;
  const requiresApproval = maxDiscount > 6 || creditBreach;

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!customerId) nextErrors.customer = 'Customer / channel partner is required.';
    if (!orderDate) nextErrors.orderDate = 'Order date is required.';
    if (!dispatchDate) nextErrors.dispatchDate = 'Expected dispatch date is required.';
    if (orderDate && dispatchDate && dispatchDate < orderDate) {
      nextErrors.dispatchDate = 'Dispatch date cannot be earlier than Order date.';
    }
    if (lines.length === 0) {
      nextErrors.lines = 'Add at least one spice SKU line item.';
    }
    for (const l of lines) {
      if (!l.qty || l.qty <= 0) {
        nextErrors.lines = `Quantity for ${l.skuCode} must be greater than 0.`;
        break;
      }
      if (l.discountPct < 0 || l.discountPct > 25) {
        nextErrors.lines = `Discount for ${l.skuCode} must be between 0% and 25%.`;
        break;
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (targetStatus: 'draft' | 'submitted' | 'posted') => {
    if (!validate()) {
      notify('Validation Error', 'Please resolve the highlighted form fields before continuing.', 'warning');
      return;
    }

    const posName =
      placeOfSupplyCode === '37' ? 'Andhra Pradesh (37 · IGST)' : 'Telangana (36)';

    if (mode === 'edit' && existingRecord) {
      const nextStatus =
        targetStatus === 'submitted' && !requiresApproval && caps.canPostInvoice
          ? 'submitted'
          : targetStatus;
      updateDraftOrder(
        existingRecord.id,
        {
          customerId: selectedParty.id,
          customerName: selectedParty.name,
          customerGstin: selectedParty.gstin,
          channel: (selectedParty.tier === 'Company' ? 'Distributor' : selectedParty.tier) as DetailedSalesRecord['channel'],
          territory: selectedParty.territory,
          orderDate,
          expectedDispatchDate: dispatchDate,
          warehouse,
          placeOfSupplyCode,
          placeOfSupplyName: posName,
          creditLimit: selectedParty.creditLimit,
          currentOutstanding: selectedParty.outstanding,
          notes,
          lines,
          status: nextStatus,
        },
        persona.name,
        persona.title,
        nextStatus === 'draft' ? 'UPDATED_DRAFT' : 'SUBMITTED_FOR_APPROVAL',
        nextStatus === 'draft'
          ? `Updated draft (${lines.length} SKU lines, ${formatINR(totals.grandTotal)}).`
          : 'Submitted edited draft into approval workflow.'
      );
      notify(
        nextStatus === 'draft' ? 'Draft Updated (Demo)' : 'Order Submitted (Demo)',
        `${existingRecord.orderNo} updated successfully.`,
        'success'
      );
      router.push(`/sales/${existingRecord.id}`);
      return;
    }

    const finalStatus =
      targetStatus === 'posted' && requiresApproval ? 'submitted' : targetStatus;

    const created = createOrder(
      {
        orderDate,
        expectedDispatchDate: dispatchDate,
        customerId: selectedParty.id,
        customerName: selectedParty.name,
        customerGstin: selectedParty.gstin,
        channel: (selectedParty.tier === 'Company' ? 'Distributor' : selectedParty.tier) as DetailedSalesRecord['channel'],
        territory: selectedParty.territory,
        placeOfSupplyCode,
        placeOfSupplyName: posName,
        warehouse,
        salesperson: persona.role === 'distributor' ? 'Partner Self-Service' : persona.name,
        creditLimit: selectedParty.creditLimit,
        currentOutstanding: selectedParty.outstanding,
        status: finalStatus,
        paymentStatus: 'partial',
        notes,
        lines,
        attachments,
      },
      persona.name,
      persona.title
    );

    notify(
      finalStatus === 'draft'
        ? `Draft ${created.orderNo} Saved (Demo)`
        : finalStatus === 'submitted'
        ? `${created.orderNo} Submitted for Approval`
        : `${created.invoiceNo} Posted (Demo)`,
      finalStatus === 'submitted' && targetStatus === 'posted'
        ? 'Routed to Approval Workflow due to discount > 6% or credit limit policy.'
        : `Grand Total ${formatINR(totals.grandTotal)}`,
      finalStatus === 'submitted' ? 'warning' : 'success'
    );
    router.push(`/sales/${created.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Info & Party Selection */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Party, Territory & GST Jurisdiction</CardTitle>
              <CardDescription>
                Unit prices and GST tax split (CGST+SGST vs. IGST) are computed by backend rules in production.
              </CardDescription>
            </div>
            <Badge variant="outline">
              Channel Tier: {selectedParty.tier}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField
            id="sales-customer"
            label="Customer / Channel Partner"
            required
            error={errors.customer}
          >
            <Select
              value={customerId}
              onValueChange={handlePartyChange}
              disabled={persona.role === 'distributor'}
            >
              <SelectTrigger id="sales-customer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ELIGIBLE_PARTIES.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.tier})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="sales-pos" label="Place of Supply (GST)" required>
            <Select value={placeOfSupplyCode} onValueChange={setPlaceOfSupplyCode}>
              <SelectTrigger id="sales-pos">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="36">36 · Telangana (Intra-State: CGST + SGST)</SelectItem>
                <SelectItem value="37">37 · Andhra Pradesh (Inter-State: IGST)</SelectItem>
                <SelectItem value="29">29 · Karnataka (Inter-State: IGST)</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="sales-wh" label="Dispatch Warehouse" required>
            <Select value={warehouse} onValueChange={setWarehouse}>
              <SelectTrigger id="sales-wh">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Hyderabad Central FG">Hyderabad Central FG</SelectItem>
                <SelectItem value="Warangal Depot">Warangal Depot</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <FormField
            id="sales-date"
            label={`Order Date (${formatDateIN(orderDate)})`}
            required
            error={errors.orderDate}
          >
            <Input
              id="sales-date"
              type="date"
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
            />
          </FormField>

          <FormField
            id="sales-dispatch"
            label={`Expected Dispatch (${formatDateIN(dispatchDate)})`}
            required
            error={errors.dispatchDate}
          >
            <Input
              id="sales-dispatch"
              type="date"
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
            />
          </FormField>

          <div className="rounded-xl border bg-slate-50 p-3 text-xs space-y-1">
            <p className="text-muted-foreground">Credit Limit Exposure Check</p>
            <p className="font-mono font-semibold">
              {formatINR(projectedExposure)} / {formatINR(selectedParty.creditLimit)}
            </p>
            {creditBreach ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-spice-700">
                <AlertTriangle className="h-3 w-3" /> Exceeds credit limit — Approval required
              </span>
            ) : (
              <span className="text-[11px] text-emerald-700">Within sanctioned credit limit</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Line Items Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Spice SKU Line Items</CardTitle>
            <CardDescription>
              Price resolved from effective {selectedParty.tier} price list (sample GST rates pending CA confirmation)
            </CardDescription>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={addLine}>
            <Plus className="h-4 w-4" />
            Add SKU Line
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {errors.lines && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
              {errors.lines}
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b bg-slate-50 text-[11px] uppercase text-muted-foreground">
                  <th className="p-3 min-w-[210px]">Spice SKU</th>
                  <th className="p-3">HSN / Batch</th>
                  <th className="p-3 w-[100px]">Qty</th>
                  <th className="p-3 text-right">Rate (₹)</th>
                  <th className="p-3 w-[95px]">Disc %</th>
                  <th className="p-3 text-right">Taxable</th>
                  <th className="p-3 text-right">GST (Sample)</th>
                  <th className="p-3 text-right">Line Total</th>
                  <th className="p-3 w-[48px]" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {lines.map((line) => {
                  const calc = computeLineTotals(line);
                  return (
                    <tr key={line.id} className="align-middle">
                      <td className="p-2.5">
                        <Select
                          value={line.skuCode}
                          onValueChange={(val) => updateLine(line.id, { skuCode: val })}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FINISHED_SKUS.map((s) => (
                              <SelectItem key={s.id} value={s.skuCode}>
                                {s.skuCode} · {s.productName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2.5 font-mono text-[11px]">
                        <p>{line.hsnCode}</p>
                        <p className="text-muted-foreground">{line.batchNo}</p>
                      </td>
                      <td className="p-2.5">
                        <Input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) =>
                            updateLine(line.id, { qty: Math.max(0, Number(e.target.value)) })
                          }
                          className="h-8 font-mono text-xs"
                          aria-label={`Quantity for ${line.skuCode}`}
                        />
                      </td>
                      <td className="p-2.5 text-right font-mono">{formatINR(line.unitPrice)}</td>
                      <td className="p-2.5">
                        <Input
                          type="number"
                          min={0}
                          max={25}
                          value={line.discountPct}
                          onChange={(e) =>
                            updateLine(line.id, {
                              discountPct: Math.min(25, Math.max(0, Number(e.target.value))),
                            })
                          }
                          className="h-8 font-mono text-xs"
                          aria-label={`Discount percent for ${line.skuCode}`}
                        />
                      </td>
                      <td className="p-2.5 text-right font-mono">{formatINR(calc.taxable)}</td>
                      <td className="p-2.5 text-right font-mono text-muted-foreground">
                        {formatINR(calc.gstAmt)} ({line.sampleGstPct}%)
                      </td>
                      <td className="p-2.5 text-right font-mono font-semibold">
                        {formatINR(calc.total)}
                      </td>
                      <td className="p-2.5 text-right">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          disabled={lines.length <= 1}
                          onClick={() => removeLine(line.id)}
                          aria-label={`Remove ${line.skuCode}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Split: Notes + Attachments + Tax Summary */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Remarks & Supporting Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField id="sales-notes" label="Order / Dispatch Instructions">
              <Textarea
                id="sales-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions, scheme reference, or credit override justification..."
                rows={3}
              />
            </FormField>

            <FileUploadPreview label="Attach Customer PO / Indent / Approval Mail" initialFiles={attachments} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 flex flex-col justify-between border-forest-100 bg-forest-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-primary" />
              Server-Computed Tax & Order Summary
            </CardTitle>
            <CardDescription>
              {totals.isIntraState
                ? 'Intra-State Supply (Telangana → Telangana): CGST + SGST'
                : 'Inter-State Supply: IGST'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5 rounded-xl border bg-white p-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross Subtotal:</span>
                <span className="font-mono">{formatINR(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Line Discounts:</span>
                <span className="font-mono text-spice-700">- {formatINR(totals.totalDiscount)}</span>
              </div>
              <div className="flex justify-between font-medium border-t pt-1.5">
                <span>Taxable Value:</span>
                <span className="font-mono">{formatINR(totals.taxableAmount)}</span>
              </div>
              {totals.isIntraState ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">CGST (Sample):</span>
                    <span className="font-mono">{formatINR(totals.cgst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">SGST (Sample):</span>
                    <span className="font-mono">{formatINR(totals.sgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">IGST (Sample):</span>
                  <span className="font-mono">{formatINR(totals.igst)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Round Off:</span>
                <span className="font-mono">{formatINR(totals.roundOff)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-sm font-bold text-primary">
                <span>Grand Total:</span>
                <span className="font-mono">{formatINR(totals.grandTotal)}</span>
              </div>
            </div>

            {requiresApproval && (
              <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-spice-50 p-3 text-spice-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Approval Triggered:</strong>{' '}
                  {maxDiscount > 6 ? `Discount (${maxDiscount}%) exceeds 6% cap. ` : ''}
                  {creditBreach ? 'Projected balance exceeds customer credit limit.' : ''}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/sales')}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleSave('draft')}
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </Button>
              {caps.canSubmit && (
                <Button type="button" onClick={() => handleSave('submitted')}>
                  <Send className="h-4 w-4" />
                  Submit for Approval
                </Button>
              )}
              {mode === 'create' && caps.canPostInvoice && !requiresApproval && (
                <Button
                  type="button"
                  variant="spice"
                  onClick={() => handleSave('posted')}
                >
                  Post GST Invoice (Demo)
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
