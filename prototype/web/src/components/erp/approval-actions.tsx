'use client';

import * as React from 'react';
import { Check, MessageSquare, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from './dialogs';

export function ApprovalActions({
  entityCode,
  entityLabel,
  currentStatus,
  compact = false,
  onDecision,
}: {
  entityCode: string;
  entityLabel: string;
  currentStatus: 'submitted' | 'approved' | 'rejected' | 'posted';
  compact?: boolean;
  onDecision: (decision: 'approved' | 'rejected', remarks: string) => void;
}) {
  const [remarks, setRemarks] = React.useState('');
  const [pendingAction, setPendingAction] = React.useState<'approved' | 'rejected' | null>(null);
  const [remarkError, setRemarkError] = React.useState('');

  if (currentStatus === 'approved' || currentStatus === 'posted') {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
        <ShieldCheck className="h-3.5 w-3.5" />
        Approved & Immutable
      </div>
    );
  }

  const triggerDecision = (action: 'approved' | 'rejected') => {
    if (action === 'rejected' && !remarks.trim() && !compact) {
      setRemarkError('Remarks are mandatory when sending back / rejecting a transaction.');
      return;
    }
    setRemarkError('');
    setPendingAction(action);
  };

  return (
    <div className="space-y-2.5">
      {!compact && (
        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" />
            Approver Audit Remarks (recorded in immutable approval_history)
          </label>
          <Textarea
            value={remarks}
            onChange={(e) => {
              setRemarks(e.target.value);
              if (remarkError) setRemarkError('');
            }}
            placeholder="Enter verification note or rejection reason..."
            rows={2}
            className="text-xs"
          />
          {remarkError && <p className="text-xs text-destructive">{remarkError}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => triggerDecision('approved')}
          className="h-8"
        >
          <Check className="h-3.5 w-3.5" />
          Approve
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => triggerDecision('rejected')}
          className="h-8 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
        >
          {compact ? <X className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
          Send Back
        </Button>
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={
          pendingAction === 'approved'
            ? `Approve ${entityCode}?`
            : `Send Back ${entityCode}?`
        }
        description={
          pendingAction === 'approved'
            ? `Simulated Governance Action: Approving ${entityLabel} (${entityCode}) will lock the record and post downstream ledger effects.`
            : `Simulated Governance Action: Sending back ${entityLabel} (${entityCode}) returns it to the submitter with your audit note.`
        }
        confirmLabel={pendingAction === 'approved' ? 'Confirm Approval' : 'Confirm Send Back'}
        variant={pendingAction === 'rejected' ? 'destructive' : 'default'}
        onConfirm={() => {
          if (pendingAction) {
            onDecision(
              pendingAction,
              remarks.trim() ||
                (pendingAction === 'approved'
                  ? 'Verified in prototype approval simulation'
                  : 'Returned for correction')
            );
            setRemarks('');
          }
        }}
      />
    </div>
  );
}
