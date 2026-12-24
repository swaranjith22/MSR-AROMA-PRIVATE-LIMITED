'use client';

import * as React from 'react';
import { CheckCircle2, Clock, Lock, RotateCcw, Send, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ApprovalTimelineEvent,
  AssignedDealerRecord,
  EmployeeSubmissionStatus,
  EmployeeTransactionEntry,
} from '@/types/erp';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';

export function EmployeeStatusBadge({ status }: { status: EmployeeSubmissionStatus }) {
  const variant =
    status === 'Approved'
      ? 'success'
      : status === 'Rejected'
      ? 'danger'
      : status === 'Draft'
      ? 'outline'
      : 'warning';

  return <Badge variant={variant}>{status}</Badge>;
}

export function ApprovalTimelineStepper({ events }: { events: ApprovalTimelineEvent[] }) {
  return (
    <div className="space-y-3">
      {events.map((ev, idx) => {
        const isLast = idx === events.length - 1;
        return (
          <div key={`${ev.step}-${idx}`} className="relative flex items-start gap-3">
            {!isLast && (
              <span
                className={cn(
                  'absolute left-[11px] top-6 bottom-[-12px] w-px',
                  ev.state === 'done' ? 'bg-primary' : 'bg-border'
                )}
                aria-hidden="true"
              />
            )}

            <span
              className={cn(
                'relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px]',
                ev.state === 'done' && 'border-primary bg-primary text-white',
                ev.state === 'current' && 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
                ev.state === 'rejected' && 'border-red-600 bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400',
                ev.state === 'upcoming' && 'border-border bg-secondary text-muted-foreground'
              )}
            >
              {ev.state === 'done' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : ev.state === 'rejected' ? (
                <XCircle className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
            </span>

            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-xs font-semibold text-foreground">{ev.step}</p>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {ev.timestamp}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">{ev.actor}</p>
              {ev.note && (
                <p className="mt-0.5 text-[11px] text-foreground/85 bg-secondary/40 rounded px-2 py-1">
                  {ev.note}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TransactionDetailsDrawer({
  entry,
  onClose,
  onEdit,
}: {
  entry: EmployeeTransactionEntry | null;
  onClose: () => void;
  onEdit?: (entry: EmployeeTransactionEntry) => void;
}) {
  if (!entry) return null;

  const isEditable = entry.status === 'Draft' || entry.status === 'Rejected';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${entry.txnId}`}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-foreground">{entry.txnId}</span>
              <EmployeeStatusBadge status={entry.status} />
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {entry.type} · {formatDateIN(entry.date)}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {entry.status === 'Approved' && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30 px-3 py-2 text-emerald-800 dark:text-emerald-200">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>Approved record is locked read-only and posted to dealer balances.</span>
            </div>
          )}

          {entry.rejectionReason && (
            <div className="rounded-md border border-red-200 bg-red-50/80 dark:border-red-900/50 dark:bg-red-950/35 p-3 space-y-1">
              <p className="font-semibold text-red-700 dark:text-red-300">Rejection Reason</p>
              <p className="text-red-700/90 dark:text-red-200 leading-relaxed">
                {entry.rejectionReason}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-md border bg-secondary/35 p-3.5">
            <div>
              <span className="text-[11px] text-muted-foreground">Dealer</span>
              <p className="mt-0.5 font-semibold text-foreground">{entry.dealerName}</p>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground">Amount</span>
              <p className="mt-0.5 font-heading text-base font-bold text-primary tabular-nums">
                {formatINR(entry.amount)}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground">Approval Stage</span>
              <p className="mt-0.5 font-medium text-foreground">{entry.approvalStage}</p>
            </div>
            {entry.paymentMode && (
              <div>
                <span className="text-[11px] text-muted-foreground">Payment Mode / Ref</span>
                <p className="mt-0.5 font-medium text-foreground">
                  {entry.paymentMode} {entry.referenceNo ? `· ${entry.referenceNo}` : ''}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Executive Remarks
            </p>
            <p className="rounded-md border bg-background p-3 text-foreground leading-relaxed">
              {entry.remarks}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Approval Timeline
            </p>
            <ApprovalTimelineStepper events={entry.timeline} />
          </div>
        </div>

        <div className="flex items-center justify-between border-t bg-secondary/30 px-5 py-3">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {isEditable && onEdit && (
            <Button
              size="sm"
              onClick={() => {
                onClose();
                onEdit(entry);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {entry.status === 'Rejected' ? 'Revise & Resubmit' : 'Edit Draft'}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}

export function EmployeeCreateSubmissionDialog({
  kind,
  accountId,
  dealers,
  onOpenChange,
}: {
  kind: 'new_invoice' | 'receive_payment' | null;
  accountId: string;
  dealers: AssignedDealerRecord[];
  onOpenChange: (open: boolean) => void;
}) {
  const createEmployeeSubmission = useErpStore((s) => s.createEmployeeSubmission);
  const pushToast = useErpStore((s) => s.pushToast);

  const [dealerId, setDealerId] = React.useState(dealers[0]?.id ?? '');
  const [amount, setAmount] = React.useState(kind === 'receive_payment' ? '1500' : '2450');
  const [discountPct, setDiscountPct] = React.useState('0');
  const [discountReason, setDiscountReason] = React.useState('');
  const [remarks, setRemarks] = React.useState('');
  const [paymentMode, setPaymentMode] = React.useState<'Cash' | 'UPI' | 'NEFT' | 'Cheque'>('UPI');
  const [referenceNo, setReferenceNo] = React.useState('UPI-55291044');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (kind) {
      setDealerId(dealers[0]?.id ?? '');
      setAmount(kind === 'receive_payment' ? '1500' : '2450');
      setDiscountPct('0');
      setDiscountReason('');
      setRemarks('');
      setError('');
    }
  }, [dealers, kind]);

  const isPayment = kind === 'receive_payment';
  const parsedDiscount = Number(discountPct) || 0;

  const handleAction = (saveAsDraft: boolean) => {
    const parsed = Number(amount);
    if (!dealerId) {
      setError('Select an assigned dealer.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!isPayment && parsedDiscount > 0 && !discountReason.trim()) {
      setError('Discount reason is mandatory when applying a discount.');
      return;
    }
    const dealer = dealers.find((d) => d.id === dealerId) ?? dealers[0];
    createEmployeeSubmission(accountId, {
      type: isPayment ? 'Payment Collection' : 'Sales Invoice',
      dealerId: dealer.id,
      dealerName: dealer.name,
      amount: parsed,
      discountPct: !isPayment ? parsedDiscount : undefined,
      discountReason: !isPayment && parsedDiscount > 0 ? discountReason.trim() : undefined,
      remarks:
        remarks.trim() ||
        (isPayment ? `Collected via ${paymentMode}` : 'Field sales invoice submission'),
      paymentMode: isPayment ? paymentMode : undefined,
      referenceNo: isPayment ? referenceNo : undefined,
      saveAsDraft,
    });

    pushToast(
      saveAsDraft
        ? 'Draft Saved (Demo)'
        : isPayment
        ? 'Payment Submitted for Approval'
        : parsedDiscount > 0
        ? 'Discounted Invoice Submitted (Stage 1: Discount Approval)'
        : 'Invoice Submitted for Approval',
      isPayment
        ? `${formatINR(parsed)} routed to Approval Centre (Outstanding unchanged until approved).`
        : `${formatINR(parsed)} routed to Approval Centre (Official sales unchanged until approved).`,
      'success'
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={kind !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isPayment ? 'Submit Payment Collection' : 'New Sales Invoice (Quick Entry)'}</DialogTitle>
          <DialogDescription>
            Submitted entries stay pending until verified and never modify official outstanding prematurely.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">{error}</p>
          )}

          <div className="space-y-1">
            <Label>Assigned Dealer</Label>
            <Select value={dealerId} onValueChange={setDealerId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dealers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name} ({d.city})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Amount (₹)</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          {!isPayment && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Discount % (Optional)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="25"
                  value={discountPct}
                  onChange={(e) => setDiscountPct(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Discount Reason {parsedDiscount > 0 ? '*' : ''}</Label>
                <Input
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  placeholder="Required if discount > 0"
                />
              </div>
            </div>
          )}

          {isPayment && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Mode</Label>
                <Select
                  value={paymentMode}
                  onValueChange={(v) => setPaymentMode(v as typeof paymentMode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['UPI', 'NEFT', 'Cash', 'Cheque'].map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Reference / UTR</Label>
                <Input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label>Remarks / Spice Items Summary</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Chilli Powder 500g x 20 pkts"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {!isPayment && (
              <Button type="button" variant="outline" size="sm" onClick={() => handleAction(true)}>
                Save Draft
              </Button>
            )}
            <Button type="button" size="sm" onClick={() => handleAction(false)}>
              <Send className="h-3.5 w-3.5" />
              Submit for Approval
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EmployeeEditSubmissionDialog({
  entry,
  accountId,
  dealers,
  onClose,
}: {
  entry: EmployeeTransactionEntry | null;
  accountId: string;
  dealers: AssignedDealerRecord[];
  onClose: () => void;
}) {
  const updateEmployeeSubmission = useErpStore((s) => s.updateEmployeeSubmission);
  const pushToast = useErpStore((s) => s.pushToast);

  const [dealerId, setDealerId] = React.useState(entry?.dealerId ?? dealers[0]?.id ?? '');
  const [amount, setAmount] = React.useState(entry ? String(entry.amount) : '');
  const [remarks, setRemarks] = React.useState(entry?.remarks ?? '');

  React.useEffect(() => {
    if (entry) {
      setDealerId(entry.dealerId);
      setAmount(String(entry.amount));
      setRemarks(entry.remarks);
    }
  }, [entry]);

  if (!entry || entry.status === 'Approved') return null;

  const handleSave = (action: 'save_draft' | 'submit') => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const dealer = dealers.find((d) => d.id === dealerId) ?? dealers[0];

    updateEmployeeSubmission(accountId, entry.id, {
      dealerId: dealer.id,
      dealerName: dealer.name,
      amount: parsed,
      remarks: remarks.trim() || entry.remarks,
      paymentMode: entry.paymentMode,
      referenceNo: entry.referenceNo,
      action,
    });

    pushToast(
      action === 'submit'
        ? `${entry.txnId} Resubmitted`
        : `${entry.txnId} Draft Updated`,
      `Updated for ${dealer.name} (${formatINR(parsed)}).`,
      'success'
    );
    onClose();
  };

  return (
    <Dialog open={!!entry} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Edit {entry.txnId} ({entry.status})
          </DialogTitle>
          <DialogDescription>
            {entry.status === 'Rejected'
              ? 'Update details to resolve the rejection note and resubmit for approval.'
              : 'Modify draft values before submitting to Accounts/Sales Manager.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          {entry.rejectionReason && (
            <div className="rounded border border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/30 p-2.5 text-red-700 dark:text-red-300">
              <strong>Rejection Note:</strong> {entry.rejectionReason}
            </div>
          )}

          <div className="space-y-1">
            <Label>Assigned Dealer</Label>
            <Select value={dealerId} onValueChange={setDealerId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dealers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Amount (₹)</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label>Updated Remarks</Label>
            <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => handleSave('save_draft')}>
              Save as Draft
            </Button>
            <Button type="button" size="sm" onClick={() => handleSave('submit')}>
              <Send className="h-3.5 w-3.5" />
              {entry.status === 'Rejected' ? 'Resubmit for Approval' : 'Submit for Approval'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
