'use client';

import * as React from 'react';
import { Download, Printer } from 'lucide-react';
import { ModalDialog } from '@/components/erp/dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  computeLineTotals,
  computeOrderTotals,
  DetailedSalesRecord,
} from '../sales-store';

export function SalesPrintPreviewModal({
  record,
  open,
  onOpenChange,
}: {
  record: DetailedSalesRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = usePrototypeToast();
  if (!record) return null;

  const totals = computeOrderTotals(record.lines, record.placeOfSupplyCode);
  const isTaxInvoice = record.status === 'posted' && record.invoiceNo !== '—';

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isTaxInvoice ? `GST Tax Invoice Print Preview · ${record.invoiceNo}` : `Sales Order Print Preview · ${record.orderNo}`}
      description="Demonstration A4 document layout — sample GST rates pending CA confirmation."
      maxWidthClass="max-w-3xl"
    >
      <div className="rounded-xl border bg-white p-6 text-xs space-y-5 shadow-inner print:shadow-none">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div>
            <p className="text-base font-bold text-primary">MSR AROMA PRIVATE LIMITED</p>
            <p className="text-muted-foreground">
              Plot 42, Industrial Spice Park, Hyderabad, Telangana · State Code: 36
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              GSTIN: 36AABCM9999K1Z5 (Demo) · FSSAI: 13624000001234 (Demo)
            </p>
          </div>
          <div className="text-right">
            <Badge variant={isTaxInvoice ? 'success' : 'spice'}>
              {isTaxInvoice ? 'TAX INVOICE (DEMO)' : 'PROFORMA / SALES ORDER (DEMO)'}
            </Badge>
            <p className="mt-1.5 font-mono font-bold text-foreground">
              {isTaxInvoice ? record.invoiceNo : record.orderNo}
            </p>
            <p className="text-muted-foreground">
              Date: {formatDateIN(record.orderDate)} · Dispatch: {formatDateIN(record.expectedDispatchDate)}
            </p>
          </div>
        </div>

        {/* Party & Dispatch Grid */}
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-slate-50 p-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Billed & Shipped To
            </p>
            <p className="mt-0.5 font-semibold text-foreground">{record.customerName}</p>
            <p className="text-muted-foreground">
              {record.channel} · Territory: {record.territory}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              GSTIN: {record.customerGstin}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Supply & Warehouse Details
            </p>
            <p className="mt-0.5 font-semibold">Place of Supply: {record.placeOfSupplyName}</p>
            <p className="text-muted-foreground">Warehouse: {record.warehouse}</p>
            <p className="text-muted-foreground">Sales Rep: {record.salesperson}</p>
          </div>
        </div>

        {/* Lines Table */}
        <div className="overflow-x-auto">
          <table className="w-full border text-left">
            <thead className="bg-slate-50 text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="p-2 border-b">#</th>
                <th className="p-2 border-b">SKU / Description & Batch</th>
                <th className="p-2 border-b">HSN</th>
                <th className="p-2 border-b text-right">Qty</th>
                <th className="p-2 border-b text-right">Rate</th>
                <th className="p-2 border-b text-right">Disc</th>
                <th className="p-2 border-b text-right">Taxable</th>
                <th className="p-2 border-b text-right">GST</th>
                <th className="p-2 border-b text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {record.lines.map((line, i) => {
                const calc = computeLineTotals(line);
                return (
                  <tr key={line.id} className="border-b last:border-0">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2">
                      <p className="font-semibold">{line.productName}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {line.skuCode} · Batch {line.batchNo}
                      </p>
                    </td>
                    <td className="p-2 font-mono">{line.hsnCode}</td>
                    <td className="p-2 text-right font-mono">{line.qty}</td>
                    <td className="p-2 text-right font-mono">{formatINR(line.unitPrice)}</td>
                    <td className="p-2 text-right font-mono">{line.discountPct}%</td>
                    <td className="p-2 text-right font-mono">{formatINR(calc.taxable)}</td>
                    <td className="p-2 text-right font-mono">
                      {formatINR(calc.gstAmt)} ({line.sampleGstPct}%)
                    </td>
                    <td className="p-2 text-right font-mono font-semibold">{formatINR(calc.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tax Totals */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-3">
          <div className="max-w-xs text-[11px] text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Declaration (Demo Template)</p>
            <p>
              All financial figures and GST rates shown are illustrative demonstration data. Final
              statutory invoice formatting pending CA review.
            </p>
          </div>
          <div className="w-64 space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxable Value:</span>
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
            <div className="flex justify-between border-t pt-1.5 text-sm font-bold text-primary">
              <span>Grand Total:</span>
              <span className="font-mono">{formatINR(totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            if (typeof window !== 'undefined') window.print();
          }}
        >
          <Printer className="h-4 w-4" />
          Browser Print
        </Button>
        <Button
          onClick={() => {
            notify(
              'PDF Export Simulated',
              `${isTaxInvoice ? record.invoiceNo : record.orderNo}.pdf downloaded from template.`,
              'success'
            );
            onOpenChange(false);
          }}
        >
          <Download className="h-4 w-4" />
          Download PDF (Demo)
        </Button>
      </div>
    </ModalDialog>
  );
}
