'use client';

import * as React from 'react';
import {
  BadgePercent,
  Boxes,
  Clock,
  FileWarning,
  HandCoins,
  Receipt,
  ReceiptText,
  ShoppingBag,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { sumPaise } from '@/lib/money';
import { ApprovalCategory, ApprovalRequestRecord } from '@/types/approvals';
import { cn } from '@/lib/utils';

export type SummaryCardFilterTarget = ApprovalCategory | 'ALL' | 'RETURNS_CORRECTIONS' | 'PURCHASES_ALL';

function isOpenRequest(r: ApprovalRequestRecord) {
  return r.status === 'Pending' || r.status === 'Resubmitted';
}

export function ApprovalSummaryCards({
  requests,
  activeTarget,
  onSelectTarget,
}: {
  requests: ApprovalRequestRecord[];
  activeTarget: SummaryCardFilterTarget;
  onSelectTarget: (target: SummaryCardFilterTarget) => void;
}) {
  const open = requests.filter(isOpenRequest);

  const cards: {
    id: SummaryCardFilterTarget;
    label: string;
    icon: typeof Clock;
    items: ApprovalRequestRecord[];
    statusNote: string;
    accentClass: string;
  }[] = [
    {
      id: 'ALL',
      label: 'Total Pending Requests',
      icon: Clock,
      items: open,
      statusNote: 'Pending & resubmitted inbox',
      accentClass: 'text-primary bg-secondary/70',
    },
    {
      id: 'Bill Approvals',
      label: 'Bills Awaiting Approval',
      icon: ReceiptText,
      items: open.filter((r) => r.category === 'Bill Approvals'),
      statusNote: 'Excludes unapproved sales',
      accentClass: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/40',
    },
    {
      id: 'Payment Approvals',
      label: 'Payments Awaiting Approval',
      icon: HandCoins,
      items: open.filter((r) => r.category === 'Payment Approvals'),
      statusNote: 'Includes cheques clearing',
      accentClass: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40',
    },
    {
      id: 'Discount Approvals',
      label: 'Discount Requests',
      icon: BadgePercent,
      items: open.filter((r) => r.category === 'Discount Approvals'),
      statusNote: 'Stage 1 rate gate',
      accentClass: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40',
    },
    {
      id: 'RETURNS_CORRECTIONS',
      label: 'Returns and Corrections',
      icon: FileWarning,
      items: open.filter(
        (r) =>
          r.category === 'Sales Returns' ||
          r.category === 'Credit Notes' ||
          r.category === 'Credit Limit Changes'
      ),
      statusNote: 'Returns, CN & credit caps',
      accentClass: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-950/40',
    },
    {
      id: 'PURCHASES_ALL',
      label: 'Purchase Approvals',
      icon: ShoppingBag,
      items: open.filter(
        (r) => r.category === 'Purchase Orders' || r.category === 'Supplier Payments'
      ),
      statusNote: 'POs & vendor payouts',
      accentClass: 'text-primary bg-secondary/70',
    },
    {
      id: 'Expense Approvals',
      label: 'Expense Approvals',
      icon: Receipt,
      items: open.filter((r) => r.category === 'Expense Approvals'),
      statusNote: 'Freight & field claims',
      accentClass: 'text-primary bg-secondary/70',
    },
    {
      id: 'Stock Adjustments',
      label: 'Stock Adjustments',
      icon: Boxes,
      items: open.filter((r) => r.category === 'Stock Adjustments'),
      statusNote: 'Cycle counts & write-offs',
      accentClass: 'text-primary bg-secondary/70',
    },
  ];

  return (
    <section aria-label="Approval Summary KPIs" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const totalPaise = sumPaise(card.items.map((i) => i.amountPaise));
        const selected = activeTarget === card.id;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectTarget(card.id)}
            className="text-left focus:outline-none focus:ring-2 focus:ring-ring rounded-lg"
          >
            <Card
              className={cn(
                'p-3.5 h-full transition-all hover:border-primary/45 hover:shadow-elevated',
                selected && 'border-primary ring-1 ring-primary/30 bg-accent/20'
              )}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-muted-foreground leading-snug">
                    {card.label}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-heading text-xl font-bold text-foreground tabular-nums">
                      {card.items.length}
                    </span>
                    <span className="text-xs font-semibold text-primary tabular-nums">
                      <CurrencyDisplay amount={totalPaise / 100} compact />
                    </span>
                  </div>
                </div>
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border',
                    card.accentClass
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10px]">
                <span className="text-muted-foreground">{card.statusNote}</span>
                <span
                  className={cn(
                    'font-semibold',
                    card.items.length > 0 ? 'text-status-warning' : 'text-status-success'
                  )}
                >
                  {card.items.length > 0 ? 'Action Needed' : 'Clear'}
                </span>
              </div>
            </Card>
          </button>
        );
      })}
    </section>
  );
}
