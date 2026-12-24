'use client';

import * as React from 'react';
import { Download, FileText, Loader2, Printer } from 'lucide-react';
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
  createDealerStatementBlobUrl,
  downloadDealerStatementPdf,
} from '@/lib/pdf-statement';
import { formatDateIN } from '@/lib/formatters';
import { AccountLedgerRow, ComputedDealerFinancials } from '@/types/dealers';

export function StatementPreviewModal({
  open,
  financials,
  ledger,
  fromDate,
  toDate,
  onOpenChange,
}: {
  open: boolean;
  financials: ComputedDealerFinancials | null;
  ledger: {
    openingBroughtForwardPaise: number;
    rows: AccountLedgerRow[];
    totalDebitPaise: number;
    totalCreditPaise: number;
    closingBalancePaise: number;
  } | null;
  fromDate: string;
  toDate: string;
  onOpenChange: (open: boolean) => void;
}) {
  const [blobUrl, setBlobUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    if (!open || !financials || !ledger) {
      setBlobUrl(null);
      return;
    }
    setLoading(true);
    createDealerStatementBlobUrl(financials, ledger, fromDate, toDate)
      .then((url) => {
        if (active) setBlobUrl(url);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [financials, fromDate, ledger, open, toDate]);

  if (!financials || !ledger) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[88vh] flex flex-col">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Account Statement · {financials.dealer.businessName}
              </DialogTitle>
              <DialogDescription>
                Period {formatDateIN(fromDate)} – {formatDateIN(toDate)} · Branded A4 PDF with embedded Rupee (₹) font
              </DialogDescription>
            </div>
            <Badge variant="gold">Demo Statement</Badge>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 rounded-md border bg-secondary/30 overflow-hidden flex items-center justify-center">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating A4 PDF statement...
            </div>
          ) : blobUrl ? (
            <iframe
              src={blobUrl}
              title="Dealer Account Statement PDF Preview"
              className="h-full w-full"
            />
          ) : (
            <p className="text-xs text-muted-foreground">PDF preview unavailable.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!blobUrl}
              onClick={() => {
                if (blobUrl) window.open(blobUrl, '_blank')?.print();
              }}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Statement
            </Button>
            <Button
              size="sm"
              onClick={() =>
                downloadDealerStatementPdf(financials, ledger, fromDate, toDate)
              }
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
