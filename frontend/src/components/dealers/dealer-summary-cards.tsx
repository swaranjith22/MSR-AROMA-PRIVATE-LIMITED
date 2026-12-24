'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { sumPaise } from '@/lib/money';
import { ComputedDealerFinancials } from '@/types/dealers';
import { cn } from '@/lib/utils';

export function DealerSummaryCards({
  items,
  onQuickFilter,
}: {
  items: ComputedDealerFinancials[];
  onQuickFilter: (kind: 'all' | 'active' | 'overdue' | 'exceeded' | 'new') => void;
}) {
  const activeCount = items.filter((f) => f.dealer.status === 'Active').length;
  const inactiveCount = items.length - activeCount;

  const totalOutstandingPaise = sumPaise(
    items.map((f) => Math.max(0, f.outstandingPaise))
  );
  const overdueItems = items.filter((f) => f.overdueAmountPaise > 0);
  const totalOverduePaise = sumPaise(overdueItems.map((f) => f.overdueAmountPaise));
  const exceededItems = items.filter((f) => f.exceededByPaise > 0);
  const newThisMonthCount = items.filter((f) =>
    f.dealer.registrationDate.startsWith('2026-12')
  ).length;

  const cards = [
    {
      id: 'all' as const,
      label: 'Total Dealers',
      value: String(items.length),
      sub: 'Authorized network footprint',
      icon: Building2,
      toneClass: 'text-primary bg-secondary/70',
    },
    {
      id: 'active' as const,
      label: 'Active Dealers',
      value: String(activeCount),
      sub: `${inactiveCount} inactive preserved`,
      icon: CheckCircle2,
      toneClass: 'text-status-success bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      id: 'all' as const,
      label: 'Total Outstanding',
      valueNode: <CurrencyDisplay amount={totalOutstandingPaise / 100} compact />,
      sub: 'Approved net receivables',
      icon: CreditCard,
      toneClass: 'text-primary bg-secondary/70',
    },
    {
      id: 'overdue' as const,
      label: 'Overdue Amount',
      valueNode: (
        <span className="text-red-600 dark:text-red-400">
          <CurrencyDisplay amount={totalOverduePaise / 100} compact />
        </span>
      ),
      sub: `${overdueItems.length} overdue accounts`,
      icon: AlertTriangle,
      toneClass: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/40',
      highlightDanger: totalOverduePaise > 0,
    },
    {
      id: 'exceeded' as const,
      label: 'Exceeding Credit Limit',
      value: String(exceededItems.length),
      sub:
        exceededItems.length > 0
          ? `${exceededItems[0].dealer.businessName}`
          : 'All within credit limits',
      icon: ShieldAlert,
      toneClass: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40',
      highlightDanger: exceededItems.length > 0,
    },
    {
      id: 'new' as const,
      label: 'New Dealers This Month',
      value: String(newThisMonthCount),
      sub: 'Onboarded Dec 2026',
      icon: UserPlus,
      toneClass: 'text-primary bg-secondary/70',
    },
  ];

  return (
    <section
      aria-label="Dealer Management Summary"
      className="grid gap-3 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6"
    >
      {cards.map((c, idx) => {
        const Icon = c.icon;
        return (
          <button
            key={`${c.label}-${idx}`}
            type="button"
            onClick={() => onQuickFilter(c.id)}
            className="text-left focus:outline-none focus:ring-2 focus:ring-ring rounded-lg"
          >
            <Card
              className={cn(
                'p-3.5 h-full transition-all hover:border-primary/45 hover:shadow-elevated',
                c.highlightDanger && 'border-red-200/80 dark:border-red-900/50'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground leading-snug">
                  {c.label}
                </span>
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                    c.toneClass
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-1.5 font-heading text-xl font-bold text-foreground tabular-nums">
                {c.valueNode ?? c.value}
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground leading-snug">{c.sub}</p>
            </Card>
          </button>
        );
      })}
    </section>
  );
}
