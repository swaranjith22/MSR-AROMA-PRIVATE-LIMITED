'use client';

import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatPaiseINR, fromPaise, toPaise } from '@/lib/money';
import { useErpStore } from '@/store/use-erp-store';
import { ComputedDealerFinancials } from '@/types/dealers';

export function CreditLimitRequestDialog({
  open,
  financials,
  onOpenChange,
}: {
  open: boolean;
  financials: ComputedDealerFinancials;
  onOpenChange: (open: boolean) => void;
}) {
  const submitCreditLimitChangeRequest = useErpStore(
    (s) => s.submitCreditLimitChangeRequest
  );
  const pushToast = useErpStore((s) => s.pushToast);

  const [proposedRupees, setProposedRupees] = React.useState(
    String(fromPaise(financials.effectiveCreditLimitPaise) + 25000)
  );
  const [reason, setReason] = React.useState('');
  const [docName, setDocName] = React.useState('dealer-turnover-assurance-demo.pdf');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setProposedRupees(String(fromPaise(financials.effectiveCreditLimitPaise) + 25000));
      setReason('');
      setError('');
    }
  }, [financials.effectiveCreditLimitPaise, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(proposedRupees);
    if (!Number.isFinite(val) || val <= 0) {
      setError('Enter a valid proposed credit limit greater than ₹0.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Provide a justification reason (min 5 characters).');
      return;
    }

    const res = submitCreditLimitChangeRequest({
      dealerId: financials.dealer.id,
      proposedLimitPaise: toPaise(val),
      currentOutstandingPaise: Math.max(0, financials.outstandingPaise),
      reason: reason.trim(),
      docName: docName.trim() || undefined,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }

    pushToast(
      `Submitted ${res.requestId}`,
      `Routed to Approval Centre. Existing limit (${formatPaiseINR(financials.effectiveCreditLimitPaise)}) remains unchanged until approved.`,
      'success'
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-primary" />
            Request Credit Limit Change
          </DialogTitle>
          <DialogDescription>
            Routed to Approval Centre. Active limit stays unchanged until Admin/Founder approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-md border bg-secondary/35 p-3 tabular-nums">
            <div>
              <span className="text-muted-foreground">Existing Credit Limit</span>
              <p className="mt-0.5 font-bold text-foreground">
                {formatPaiseINR(financials.effectiveCreditLimitPaise)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Current Outstanding</span>
              <p className="mt-0.5 font-bold text-primary">
                {formatPaiseINR(Math.max(0, financials.outstandingPaise))}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="cl-proposed">Proposed New Credit Limit (₹) *</Label>
            <Input
              id="cl-proposed"
              type="number"
              step="1000"
              value={proposedRupees}
              onChange={(e) => setProposedRupees(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cl-reason">Business Justification *</Label>
            <textarea
              id="cl-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain seasonal expansion, payment track record, or new beats..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cl-doc">Supporting Document Reference (Demo)</Label>
            <Input
              id="cl-doc"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Submit for Approval
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
