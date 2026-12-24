'use client';

import * as React from 'react';
import { Copy, Download, Eye, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { useErpStore } from '@/store/use-erp-store';
import { ComputedDealerFinancials } from '@/types/dealers';

export type WhatsAppMessageKind =
  | 'Send Payment Reminder'
  | 'Share Account Statement'
  | 'Share Invoice'
  | 'Share Payment Receipt'
  | 'Share Account Summary';

const MESSAGE_KINDS: WhatsAppMessageKind[] = [
  'Send Payment Reminder',
  'Share Account Statement',
  'Share Invoice',
  'Share Payment Receipt',
  'Share Account Summary',
];

function buildDefaultMessage(fin: ComputedDealerFinancials, kind: WhatsAppMessageKind): string {
  const { dealer } = fin;
  const outLabel =
    fin.outstandingPaise < 0
      ? `Credit Advance of ${formatPaiseINR(Math.abs(fin.outstandingPaise))}`
      : formatPaiseINR(fin.outstandingPaise);

  if (kind === 'Send Payment Reminder') {
    return `Dear ${dealer.businessName},\n\nYour outstanding balance with MSR AROMA PRIVATE LIMITED is ${outLabel}.\n\nKindly arrange payment at your convenience.\n\nThank you,\nMSR AROMA PRIVATE LIMITED`;
  }
  if (kind === 'Share Account Statement') {
    return `Dear ${dealer.businessName},\n\nPlease find attached your Account Statement from MSR AROMA PRIVATE LIMITED.\n\nTotal Billed: ${formatPaiseINR(fin.totalBilledPaise)}\nTotal Paid: ${formatPaiseINR(fin.totalPaidPaise)}\nClosing Balance: ${outLabel}\n\nThank you,\nMSR AROMA PRIVATE LIMITED`;
  }
  if (kind === 'Share Invoice') {
    const inv = fin.transactions.find((t) => t.kind === 'INVOICE' && t.approvalStatus === 'Approved');
    return `Dear ${dealer.businessName},\n\nInvoice ${inv?.txnNumber ?? 'INV-LATEST'} (${inv ? formatDateIN(inv.date) : '24/12/2026'}) for ${inv ? formatPaiseINR(inv.amountPaise) : outLabel} has been issued.\n\nThank you,\nMSR AROMA PRIVATE LIMITED`;
  }
  if (kind === 'Share Payment Receipt') {
    const pmt = fin.transactions.find((t) => t.kind === 'PAYMENT' && t.approvalStatus === 'Approved');
    return `Dear ${dealer.businessName},\n\nWe acknowledge receipt ${pmt?.txnNumber ?? 'PMT-LATEST'} (${pmt ? formatDateIN(pmt.date) : '24/12/2026'}) of ${pmt ? formatPaiseINR(pmt.amountPaise) : '₹0'}. Updated outstanding balance is ${outLabel}.\n\nThank you,\nMSR AROMA PRIVATE LIMITED`;
  }
  return `Dear ${dealer.businessName},\n\nAccount Summary (${dealer.dealerCode}):\nBilled: ${formatPaiseINR(fin.totalBilledPaise)} | Paid: ${formatPaiseINR(fin.totalPaidPaise)} | Outstanding: ${outLabel} | Credit Limit: ${formatPaiseINR(fin.effectiveCreditLimitPaise)}.\n\nMSR AROMA PRIVATE LIMITED`;
}

export function WhatsAppPreviewDialog({
  open,
  initialKind = 'Send Payment Reminder',
  financials,
  onOpenChange,
  onPreviewStatement,
  onDownloadStatement,
}: {
  open: boolean;
  initialKind?: WhatsAppMessageKind;
  financials: ComputedDealerFinancials;
  onOpenChange: (open: boolean) => void;
  onPreviewStatement: () => void;
  onDownloadStatement: () => void;
}) {
  const pushToast = useErpStore((s) => s.pushToast);
  const [kind, setKind] = React.useState<WhatsAppMessageKind>(initialKind);
  const [messageText, setMessageText] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setKind(initialKind);
      setMessageText(buildDefaultMessage(financials, initialKind));
    }
  }, [financials, initialKind, open]);

  const handleKindChange = (nextKind: WhatsAppMessageKind) => {
    setKind(nextKind);
    setMessageText(buildDefaultMessage(financials, nextKind));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      pushToast('Message Copied (Demo)', 'Formatted WhatsApp reminder copied to clipboard.', 'success');
    } catch {
      pushToast('Copy Ready (Demo)', 'Select text to copy manually.', 'info');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              WhatsApp Communication Preview
            </DialogTitle>
            <Badge variant="gold">Demo Functionality Only</Badge>
          </div>
          <DialogDescription>
            Preview and customize message for {financials.dealer.businessName} ({financials.dealer.mobile}). No external WhatsApp messages are sent.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              Message Template
            </span>
            <Select value={kind} onValueChange={(v) => handleKindChange(v as WhatsAppMessageKind)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MESSAGE_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {k}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              Editable Message Preview
            </span>
            <textarea
              rows={8}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-md border border-input bg-secondary/20 px-3 py-2 font-sans text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onPreviewStatement}>
                <Eye className="h-3.5 w-3.5" />
                Preview Statement
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onDownloadStatement}>
                <Download className="h-3.5 w-3.5" />
                Download Attachment
              </Button>
              <Button type="button" size="sm" onClick={handleCopy}>
                <Copy className="h-3.5 w-3.5" />
                Copy Message
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
