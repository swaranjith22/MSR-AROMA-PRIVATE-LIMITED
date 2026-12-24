'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { QUICK_CREATE_ACTIONS } from '@/constants/navigation';
import { FILTER_OPTIONS } from '@/data/mock-dashboard-data';
import { useErpStore } from '@/store/use-erp-store';
import { formatDateIN, formatINR } from '@/lib/formatters';

const quickFormSchema = z.object({
  partyOrSubject: z.string().min(2, 'Please select or enter a party / subject name'),
  productOrCategory: z.string().min(1, 'Please select a product or category'),
  amount: z.coerce.number().positive('Amount must be greater than ₹ 0'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
});

type QuickFormValues = z.infer<typeof quickFormSchema>;

export type QuickCreateKind = (typeof QUICK_CREATE_ACTIONS)[number]['id'] | null;

export function QuickCreateDialog({
  kind,
  onOpenChange,
}: {
  kind: QuickCreateKind;
  onOpenChange: (open: boolean) => void;
}) {
  const pushToast = useErpStore((s) => s.pushToast);
  const meta = QUICK_CREATE_ACTIONS.find((a) => a.id === kind);

  const form = useForm<QuickFormValues>({
    resolver: zodResolver(quickFormSchema),
    defaultValues: {
      partyOrSubject: 'Kohinoor Super Stockist',
      productOrCategory: 'Chilli Powder',
      amount: 48500,
      date: '2026-12-24',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (kind) {
      form.reset({
        partyOrSubject:
          kind === 'purchase_order'
            ? 'Guntur Mandi Co-op'
            : kind === 'add_product'
            ? 'MSR Royal Biryani Masala 100g'
            : 'Kohinoor Super Stockist',
        productOrCategory: kind === 'add_expense' ? 'Transport & Freight' : 'Chilli Powder',
        amount: kind === 'add_product' ? 95 : 48500,
        date: '2026-12-24',
        notes: '',
      });
    }
  }, [kind, form]);

  const onSubmit = (values: QuickFormValues) => {
    pushToast(
      `${meta?.label ?? 'Record'} Simulated`,
      `${values.partyOrSubject} · ${formatINR(values.amount)} (${formatDateIN(values.date)}) — prototype preview only.`,
      'success'
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={kind !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>{meta?.label ?? 'Quick Create'}</DialogTitle>
            <Badge variant="gold">Prototype Preview</Badge>
          </div>
          <DialogDescription>
            {meta?.description} (Validated via React Hook Form + Zod; no database write).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="qc-party">
              {kind === 'add_product' ? 'Product / SKU Name' : kind === 'purchase_order' ? 'Supplier' : 'Dealer / Party'}
            </Label>
            <Input id="qc-party" {...form.register('partyOrSubject')} />
            {form.formState.errors.partyOrSubject && (
              <p className="text-[11px] text-status-danger">
                {form.formState.errors.partyOrSubject.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Spice Product / Category</Label>
              <Select
                value={form.watch('productOrCategory')}
                onValueChange={(v) => form.setValue('productOrCategory', v)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FILTER_OPTIONS.products
                    .filter((p) => p !== 'All Products')
                    .map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  <SelectItem value="Transport & Freight">Transport & Freight</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qc-date">Date ({formatDateIN(form.watch('date'))})</Label>
              <Input id="qc-date" type="date" {...form.register('date')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qc-amount">
              {kind === 'add_product' ? 'Distributor Rate (₹)' : 'Estimated Amount (₹)'}
            </Label>
            <Input id="qc-amount" type="number" {...form.register('amount')} />
            {form.formState.errors.amount && (
              <p className="text-[11px] text-status-danger">
                {form.formState.errors.amount.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Simulate {meta?.label}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
