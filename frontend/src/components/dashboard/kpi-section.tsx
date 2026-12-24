'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CreditCard,
  HandCoins,
  IndianRupee,
  TrendingUp,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { PrimaryKpiMetric, SecondaryMetricItem } from '@/types/erp';
import { formatINR } from '@/lib/formatters';
import { cn } from '@/lib/utils';

const KPI_ICONS = {
  revenue: IndianRupee,
  payments: HandCoins,
  outstanding: CreditCard,
  net_profit: TrendingUp,
};

export function PrimaryKpiGrid({ metrics }: { metrics: PrimaryKpiMetric[] }) {
  return (
    <section aria-label="Primary Financial KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((kpi) => {
        const Icon = KPI_ICONS[kpi.id];
        const isPositive = kpi.deltaPct >= 0;
        const isOutstanding = kpi.id === 'outstanding';
        const deltaGood = isOutstanding ? !isPositive : isPositive;
        const sparkData = kpi.trendPoints.map((v, idx) => ({ idx, v }));
        const strokeColor = isOutstanding ? '#DC2626' : '#065F46';

        return (
          <Card
            key={kpi.id}
            className={cn(
              'p-4 transition-all hover:border-primary/40 hover:shadow-elevated',
              isOutstanding && 'border-red-200/80 dark:border-red-900/40'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <Link
                  href={kpi.href}
                  className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                >
                  {kpi.label}
                </Link>
                <div className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  <CurrencyDisplay amount={kpi.value} compact />
                </div>
              </div>
              <Link
                href={kpi.href}
                aria-label={`View ${kpi.label}`}
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
                  isOutstanding
                    ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400'
                    : 'bg-secondary/60 text-primary'
                )}
              >
                <Icon className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums',
                    deltaGood ? 'text-status-success' : 'text-red-600 dark:text-red-400'
                  )}
                >
                  {isPositive ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {Math.abs(kpi.deltaPct).toFixed(1)}%
                </span>

                {isOutstanding && kpi.overdueAmount ? (
                  <Tooltip delayDuration={150}>
                    <TooltipTrigger asChild>
                      <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 cursor-help tabular-nums">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        <span>{kpi.comparisonLabel}</span>
                      </p>
                    </TooltipTrigger>
                    <TooltipContent>
                      Overdue receivables: {formatINR(kpi.overdueAmount)}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <p className="text-[11px] text-muted-foreground">{kpi.comparisonLabel}</p>
                )}
              </div>

              <div className="h-9 w-24 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={strokeColor}
                      strokeWidth={1.75}
                      fill={strokeColor}
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        );
      })}
    </section>
  );
}

export function SecondaryMetricsStrip({ metrics }: { metrics: SecondaryMetricItem[] }) {
  return (
    <section aria-label="Secondary Business Metrics">
      <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8 gap-px rounded-lg border bg-border shadow-subtle overflow-hidden">
        {metrics.map((item) => {
          const content = (
            <Link
              href={item.href}
              className="flex h-full flex-col justify-between bg-card p-3.5 transition-colors hover:bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-ring"
            >
              <span className="text-[11px] font-medium text-muted-foreground leading-snug">
                {item.label}
              </span>
              <span className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
                {item.valueDisplay}
              </span>
              <span className="mt-1 text-[11px] text-muted-foreground leading-snug">
                {item.subtext}
              </span>
            </Link>
          );

          if (!item.fullValueTooltip) {
            return <React.Fragment key={item.id}>{content}</React.Fragment>;
          }

          return (
            <Tooltip key={item.id} delayDuration={150}>
              <TooltipTrigger asChild>{content}</TooltipTrigger>
              <TooltipContent className="tabular-nums font-medium">
                {item.label}: {item.fullValueTooltip}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </section>
  );
}
