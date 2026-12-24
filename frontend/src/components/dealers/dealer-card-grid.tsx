'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, Eye, MapPin, Phone, User } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { formatPaiseINR } from '@/lib/money';
import { ComputedDealerFinancials } from '@/types/dealers';
import { cn } from '@/lib/utils';

export function DealerCardGrid({ items }: { items: ComputedDealerFinancials[] }) {
  if (items.length === 0) {
    return (
      <p className="py-12 text-center text-xs text-muted-foreground">
        No dealers match your current search or filters.
      </p>
    );
  }

  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((fin) => {
        const { dealer } = fin;
        const barPct = Math.min(100, Math.max(0, fin.creditUtilizationPct));
        const isExceeded = fin.exceededByPaise > 0;
        const isOverdue = fin.overdueAmountPaise > 0;

        return (
          <Card key={dealer.id} className="p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-primary">
                      {dealer.dealerCode}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {dealer.dealerType}
                    </Badge>
                  </div>
                  <Link
                    href={`/dealers/${dealer.id}`}
                    className="mt-1 block truncate font-heading text-sm font-bold text-foreground hover:text-primary"
                  >
                    {dealer.businessName}
                  </Link>
                </div>
                <Badge variant={dealer.status === 'Active' ? 'success' : 'secondary'}>
                  {dealer.status}
                </Badge>
              </div>

              <div className="space-y-1 text-[11px] text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                  <span>
                    {dealer.city}, {dealer.state} ({dealer.territory})
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                  <span className="tabular-nums">{dealer.mobile}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                  <span>Executive: {dealer.assignedEmployeeName}</span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-md border bg-secondary/35 p-2.5 text-[11px] tabular-nums">
                <div>
                  <span className="text-muted-foreground">Billed</span>
                  <p className="font-semibold text-foreground">
                    <CurrencyDisplay amount={fin.totalBilledPaise / 100} compact />
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Paid</span>
                  <p className="font-semibold text-status-success">
                    <CurrencyDisplay amount={fin.totalPaidPaise / 100} compact />
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Outstanding</span>
                  <p
                    className={cn(
                      'font-bold',
                      isOverdue ? 'text-red-600 dark:text-red-400' : 'text-foreground'
                    )}
                  >
                    {fin.outstandingPaise < 0 ? (
                      `Cr ${formatPaiseINR(Math.abs(fin.outstandingPaise))}`
                    ) : (
                      <CurrencyDisplay amount={fin.outstandingPaise / 100} compact />
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">
                    Credit Utilization ({fin.creditUtilizationPct}%)
                  </span>
                  {isExceeded ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-3 w-3" />
                      Exceeded by {formatPaiseINR(fin.exceededByPaise)}
                    </span>
                  ) : (
                    <span className="tabular-nums text-muted-foreground">
                      Limit {formatPaiseINR(fin.effectiveCreditLimitPaise)}
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      isExceeded
                        ? 'bg-red-600'
                        : fin.creditHealthStatus === 'Approaching Limit'
                        ? 'bg-amber-500'
                        : 'bg-primary'
                    )}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </div>
            </div>

            <Button variant="outline" size="sm" className="w-full h-8 text-xs" asChild>
              <Link href={`/dealers/${dealer.id}`}>
                <Eye className="h-3.5 w-3.5" />
                Open Dealer Profile
              </Link>
            </Button>
          </Card>
        );
      })}
    </div>
  );
}
