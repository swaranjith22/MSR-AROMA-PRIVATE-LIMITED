'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Info,
  Layers,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { ComputedDealerFinancials } from '@/types/dealers';
import { cn } from '@/lib/utils';

export function DistributionHierarchyView({
  items,
}: {
  items: ComputedDealerFinancials[];
}) {
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { ROOT: true };
    for (const f of items) initial[f.dealer.id] = true;
    return initial;
  });

  const byId = React.useMemo(
    () => new Map(items.map((f) => [f.dealer.id, f])),
    [items]
  );

  const superStockists = items.filter((f) => f.dealer.dealerType === 'Super Stockist');
  const directCustomers = items.filter((f) => f.dealer.dealerType === 'Direct Customer');
  const orphanDistributors = items.filter(
    (f) =>
      f.dealer.dealerType === 'Distributor' &&
      (!f.dealer.parentSuperStockistId || !byId.has(f.dealer.parentSuperStockistId))
  );
  const orphanRetailers = items.filter(
    (f) =>
      f.dealer.dealerType === 'Retailer' &&
      (!f.dealer.parentDistributorId || !byId.has(f.dealer.parentDistributorId)) &&
      (!f.dealer.parentSuperStockistId || !byId.has(f.dealer.parentSuperStockistId))
  );

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));

  const expandAll = (val: boolean) => {
    const next: Record<string, boolean> = { ROOT: true };
    for (const f of items) next[f.dealer.id] = val;
    setExpanded(next);
  };

  const renderNode = (
    fin: ComputedDealerFinancials,
    children: ComputedDealerFinancials[],
    depth: number
  ) => {
    const { dealer } = fin;
    const isOpen = expanded[dealer.id] ?? true;
    const hasChildren = children.length > 0;

    return (
      <div key={dealer.id} className="space-y-1.5">
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-3.5 py-2.5 text-xs transition-colors hover:border-primary/40',
            depth === 1 && 'border-l-4 border-l-primary',
            depth === 2 && 'border-l-4 border-l-emerald-500',
            depth >= 3 && 'border-l-4 border-l-gold'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggle(dealer.id)}
                className="rounded p-1 hover:bg-secondary"
                aria-label={`Toggle ${dealer.businessName} children`}
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </button>
            ) : (
              <span className="w-6 shrink-0 text-center text-muted-foreground/40">•</span>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/dealers/${dealer.id}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {dealer.businessName}
                </Link>
                <Badge variant="outline" className="text-[10px]">
                  {dealer.dealerType}
                </Badge>
                <Badge
                  variant={dealer.status === 'Active' ? 'success' : 'secondary'}
                  className="text-[10px]"
                >
                  {dealer.status}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {dealer.dealerCode} · {dealer.territory} ({dealer.city}) · Exec:{' '}
                {dealer.assignedEmployeeName}
                {hasChildren && ` · ${children.length} linked partners`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 tabular-nums">
            <div className="text-right">
              <span className="text-[10px] text-muted-foreground block">Approved Sales</span>
              <span className="font-semibold text-primary">
                <CurrencyDisplay amount={fin.totalBilledPaise / 100} compact />
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-muted-foreground block">Outstanding</span>
              <span
                className={cn(
                  'font-semibold',
                  fin.overdueAmountPaise > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-foreground'
                )}
              >
                <CurrencyDisplay amount={Math.max(0, fin.outstandingPaise) / 100} compact />
              </span>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
              <Link href={`/dealers/${dealer.id}`} aria-label={`Open ${dealer.businessName}`}>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        {hasChildren && isOpen && (
          <div className="ml-5 sm:ml-8 pl-3 border-l border-dashed space-y-1.5">
            {children.map((child) => {
              const grandChildren = items.filter(
                (c) =>
                  c.dealer.dealerType === 'Retailer' &&
                  c.dealer.parentDistributorId === child.dealer.id
              );
              return renderNode(child, grandChildren, depth + 1);
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-secondary/35 px-3.5 py-2.5 text-xs">
        <div className="flex items-start gap-2 text-muted-foreground">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>
            Hierarchy follows <strong>Company → Super Stockist → Distributor → Retailer → Customer</strong>. Company-issued primary invoices remain separate from downstream partner orders with zero double-counting.
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => expandAll(true)}>
            Expand All
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => expandAll(false)}>
            Collapse All
          </Button>
        </div>
      </div>

      {/* Root Company Node */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between rounded-lg border-2 border-primary/40 bg-[#071F1B] text-white px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <p className="font-heading text-sm font-bold tracking-wide">
                MSR AROMA PRIVATE LIMITED
              </p>
              <p className="text-[11px] text-emerald-300/85">
                Company Headquarters · {items.length} authorized network entities visible
              </p>
            </div>
          </div>
          <Badge variant="gold">Root Principal</Badge>
        </div>

        <div className="ml-3 sm:ml-6 pl-3 border-l border-primary/30 space-y-2">
          {superStockists.map((ss) => {
            const linkedDistributors = items.filter(
              (d) =>
                d.dealer.dealerType === 'Distributor' &&
                d.dealer.parentSuperStockistId === ss.dealer.id
            );
            const directRetailersUnderSS = items.filter(
              (d) =>
                d.dealer.dealerType === 'Retailer' &&
                d.dealer.parentSuperStockistId === ss.dealer.id &&
                !d.dealer.parentDistributorId
            );
            return renderNode(ss, [...linkedDistributors, ...directRetailersUnderSS], 1);
          })}

          {orphanDistributors.map((d) => {
            const linkedRetailers = items.filter(
              (r) => r.dealer.dealerType === 'Retailer' && r.dealer.parentDistributorId === d.dealer.id
            );
            return renderNode(d, linkedRetailers, 2);
          })}

          {orphanRetailers.map((r) => renderNode(r, [], 3))}

          {directCustomers.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                <Layers className="h-3.5 w-3.5 text-primary" />
                Direct Institutional Customers ({directCustomers.length})
              </p>
              {directCustomers.map((dc) => renderNode(dc, [], 1))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
