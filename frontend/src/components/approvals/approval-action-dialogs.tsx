'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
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
import { formatPaiseINR, subPaise } from '@/lib/money';
import {
  ApprovalRequestRecord,
  RejectionReasonCategory,
  SupportingDocumentMock,
} from '@/types/approvals';

const REJECTION_REASON_OPTIONS: RejectionReasonCategory[] = [
  'Incorrect amount',
  'Missing proof',
  'Incorrect product details',
  'Unauthorized discount',
  'Duplicate transaction',
  'Incorrect dealer',
  'Invalid supporting document',
  'Other',
];

export function ApproveConfirmationDialog({
  request,
  mode,
  onClose,
  onConfirm,
}: {
  request: ApprovalRequestRecord | null;
  mode: 'approve' | 'clear_cheque';
  onClose: () => void;
  onConfirm: (remarks: string) => void;
}) {
  const [remarks, setRemarks] = React.useState('');

  React.useEffect(() => {
    if (request) setRemarks('');
  }, [request]);

  if (!request) return null;

  const isDiscountStage = request.workflowStage === 'PENDING_DISCOUNT_APPROVAL';
  const isChequeReceiptApproval =
    request.details.kind === 'payment' &&
    request.details.paymentMode === 'Cheque' &&
    request.workflowStage === 'PENDING_PAYMENT_APPROVAL';

  const heading =
    mode === 'clear_cheque'
      ? `Confirm Cheque Clearance · ${request.requestId}`
      : isDiscountStage
      ? `Confirm Discount Approval · ${request.requestId}`
      : isChequeReceiptApproval
      ? `Confirm Cheque Receipt · ${request.requestId}`
      : `Confirm Approval · ${request.requestId}`;

  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            {heading}
          </DialogTitle>
          <DialogDescription>
            Explicit confirmation is required before modifying transaction status.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="rounded-md border bg-secondary/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Request ID</span>
              <span className="font-mono font-bold text-foreground">{request.requestId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Party / Subject</span>
              <span className="font-semibold text-foreground">{request.dealerOrSupplierName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Exact Amount</span>
              <span className="font-heading text-base font-bold text-primary tabular-nums">
                {formatPaiseINR(request.amountPaise)}
              </span>
            </div>
          </div>

          {isDiscountStage && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-200">
              <strong>Two-Stage Rule:</strong> Approving this discount advances{' '}
              <strong>{request.requestId}</strong> to <strong>Pending Bill Approval</strong>. It does not finalize sales or update dealer outstanding yet.
            </div>
          )}

          {isChequeReceiptApproval && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-200">
              <strong>Cheque Clearance Policy:</strong> Approving this cheque moves it to{' '}
              <strong>Awaiting Clearance</strong>. Official dealer outstanding will only reduce once the cheque is marked <strong>Cleared</strong>.
            </div>
          )}

          {request.details.kind === 'payment' &&
            (mode === 'clear_cheque' || request.details.paymentMode !== 'Cheque') && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30 p-3 text-emerald-900 dark:text-emerald-200 space-y-1">
                <p className="font-semibold">Outstanding Impact (Integer Paise Calculation):</p>
                <p className="tabular-nums">
                  Previous: {formatPaiseINR(request.details.previousOutstandingPaise)} → New:{' '}
                  <strong>
                    {formatPaiseINR(
                      Math.max(
                        0,
                        subPaise(
                          request.details.previousOutstandingPaise,
                          request.details.paymentAmountPaise
                        )
                      )
                    )}
                  </strong>
                </p>
              </div>
            )}

          <div className="space-y-1">
            <Label htmlFor="approve-remarks">Reviewer Remarks (Optional)</Label>
            <Input
              id="approve-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional verification note for audit trail..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => onConfirm(remarks)}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm & Proceed
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function RejectConfirmationDialog({
  request,
  isChequeBounce = false,
  onClose,
  onConfirm,
}: {
  request: ApprovalRequestRecord | null;
  isChequeBounce?: boolean;
  onClose: () => void;
  onConfirm: (category: RejectionReasonCategory, explanation: string) => void;
}) {
  const [reasonCategory, setReasonCategory] =
    React.useState<RejectionReasonCategory>('Incorrect amount');
  const [explanation, setExplanation] = React.useState('');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (request) {
      setReasonCategory(
        isChequeBounce ? 'Invalid supporting document' : 'Incorrect amount'
      );
      setExplanation(isChequeBounce ? 'Cheque returned unpaid by clearing bank.' : '');
      setError('');
    }
  }, [isChequeBounce, request]);

  if (!request) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reasonCategory === 'Other' && explanation.trim().length < 5) {
      setError('Detailed explanation is required when selecting "Other".');
      return;
    }
    if (isChequeBounce && explanation.trim().length < 4) {
      setError('Enter the bank return / bounce reason.');
      return;
    }
    onConfirm(reasonCategory, explanation);
  };

  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <XCircle className="h-4 w-4" />
            {isChequeBounce
              ? `Mark Cheque Bounced · ${request.requestId}`
              : `Reject Request · ${request.requestId}`}
          </DialogTitle>
          <DialogDescription>
            A mandatory rejection reason will be logged in audit history and shown to the submitter.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="rounded-md border border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/30 p-3 flex items-center justify-between">
            <span>
              {request.dealerOrSupplierName} ({request.submittedByName})
            </span>
            <strong className="tabular-nums text-red-700 dark:text-red-300">
              {formatPaiseINR(request.amountPaise)}
            </strong>
          </div>

          {error && (
            <div className="flex items-center gap-1.5 rounded border border-red-300 bg-red-50 px-2.5 py-2 text-red-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isChequeBounce && (
            <div className="space-y-1">
              <Label>Rejection Reason *</Label>
              <Select
                value={reasonCategory}
                onValueChange={(v) => setReasonCategory(v as RejectionReasonCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REJECTION_REASON_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="reject-explanation">
              Additional Explanation {reasonCategory === 'Other' || isChequeBounce ? '*' : '(Recommended)'}
            </Label>
            <textarea
              id="reject-explanation"
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain what needs correction before the employee resubmits..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" size="sm">
              <ShieldAlert className="h-3.5 w-3.5" />
              {isChequeBounce ? 'Confirm Cheque Bounce' : 'Confirm Rejection'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DocumentPreviewModal({
  doc,
  onClose,
}: {
  doc: SupportingDocumentMock | null;
  onClose: () => void;
}) {
  if (!doc) return null;

  return (
    <Dialog open={!!doc} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Supporting Document Preview
          </DialogTitle>
          <DialogDescription>
            Fictional prototype proof preview — {doc.fileName} ({doc.fileSize})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="rounded-lg border-2 border-dashed bg-secondary/35 p-6 text-center space-y-2">
            <Badge variant="gold">Demo Proof Attachment</Badge>
            <p className="font-mono text-sm font-bold text-foreground">{doc.referenceCode}</p>
            <p className="font-semibold text-foreground">{doc.docType}</p>
            <p className="text-muted-foreground max-w-sm mx-auto leading-relaxed">
              {doc.previewSummary}
            </p>
            <p className="text-[11px] text-muted-foreground pt-2">
              Uploaded: {doc.uploadedAt} · File: {doc.fileName}
            </p>
          </div>

          <div className="flex justify-end">
            <Button size="sm" onClick={onClose}>
              Close Preview
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
