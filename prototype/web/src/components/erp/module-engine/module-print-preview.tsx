'use client';

import * as React from 'react';
import { Download, Printer } from 'lucide-react';
import { ModalDialog } from '@/components/erp/dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { ModuleDefinition, ModuleRecord } from './types';

export function ModulePrintPreviewModal({
  definition,
  record,
  open,
  onOpenChange,
}: {
  definition: ModuleDefinition;
  record: ModuleRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = usePrototypeToast();
  if (!record) return null;

  const isLocked = record.status === 'approved' || record.status === 'posted';

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${definition.printTitle} · ${record.code}`}
      description="Demonstration A4 print template — no live server/statutory submission."
      maxWidthClass="max-w-3xl"
    >
      <div className="rounded-xl border bg-white p-6 text-xs space-y-4 shadow-inner">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-3">
          <div>
            <p className="text-base font-bold text-primary">MSR AROMA PRIVATE LIMITED</p>
            <p className="text-muted-foreground">
              Industrial Spice Park, Hyderabad · GSTIN: 36AABCM9999K1Z5 (Demo)
            </p>
          </div>
          <div className="text-right">
            <Badge variant={isLocked ? 'success' : 'spice'}>
              {definition.printTitle.toUpperCase()} · {record.status.toUpperCase()}
            </Badge>
            <p className="mt-1 font-mono font-bold text-foreground">{record.code}</p>
            <p className="text-muted-foreground">Date: {formatDateIN(record.date)}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-slate-50 p-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">
              Primary Subject / Party
            </p>
            <p className="mt-0.5 font-semibold">{record.title}</p>
            <p className="text-muted-foreground">{record.ownerOrParty}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">
              Category & Metric
            </p>
            <p className="mt-0.5 font-semibold">{record.category}</p>
            <p className="font-mono font-bold text-primary">
              {record.amountDisplay ??
                (definition.amountIsCurrency !== false
                  ? formatINR(record.amount)
                  : String(record.amount))}
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 border rounded-xl p-3">
          {definition.formFields.map((f) => (
            <div key={f.key} className="flex justify-between gap-2 border-b pb-1 last:border-0">
              <span className="text-muted-foreground">{f.label}:</span>
              <span className="font-medium text-right">
                {f.type === 'date'
                  ? formatDateIN(String(record.fields[f.key] ?? ''))
                  : String(record.fields[f.key] ?? '—')}
              </span>
            </div>
          ))}
        </div>

        {record.lines && record.lines.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border text-left">
              <thead className="bg-slate-50 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="p-2 border-b">Item / Account</th>
                  <th className="p-2 border-b">Code / HSN</th>
                  <th className="p-2 border-b text-right">Qty</th>
                  <th className="p-2 border-b text-right">
                    {definition.lineRateLabel ?? 'Rate (₹)'}
                  </th>
                  <th className="p-2 border-b text-right">
                    {definition.lineTaxLabel ?? 'Tax/Var %'}
                  </th>
                  <th className="p-2 border-b text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {record.lines.map((line) => (
                  <tr key={line.id} className="border-b last:border-0">
                    <td className="p-2 font-medium">{line.itemLabel}</td>
                    <td className="p-2 font-mono">{line.codeOrHsn}</td>
                    <td className="p-2 text-right font-mono">{line.qty}</td>
                    <td className="p-2 text-right font-mono">{formatINR(line.rate)}</td>
                    <td className="p-2 text-right font-mono">{line.taxOrPct}%</td>
                    <td className="p-2 text-right font-mono font-semibold">
                      {formatINR(line.qty * line.rate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
            notify('PDF Export Simulated', `${record.code}.pdf generated from template.`, 'success');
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
