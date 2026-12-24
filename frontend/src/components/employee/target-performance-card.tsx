'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { CalendarDays, CheckCircle2, Flame, Target, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { EmployeeTargetSummary } from '@/types/erp';
import { cn } from '@/lib/utils';

export function TargetPerformanceCard({
  summary,
  employeeName,
}: {
  summary: EmployeeTargetSummary;
  employeeName: string;
}) {
  const cappedPct = Math.min(100, Math.max(0, summary.achievementPct));
  const isExceeded = summary.achievementPct >= 100;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (cappedPct / 100) * circumference;

  const deltaVsPrev = summary.achievementPct - summary.previousMonthPct;

  return (
    <Card id="target-performance" className="overflow-hidden">
      <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            Monthly Target & Performance
          </CardTitle>
          <CardDescription>
            December 2026 quota tracking for {employeeName} (approved invoices only)
          </CardDescription>
        </div>

        <Badge variant={isExceeded ? 'success' : 'gold'} className="gap-1">
          {isExceeded ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              Target Exceeded ({summary.achievementPct.toFixed(1)}%)
            </>
          ) : (
            <>
              <Flame className="h-3 w-3" />
              {summary.achievementPct.toFixed(1)}% Achieved
            </>
          )}
        </Badge>
      </CardHeader>

      <CardContent>
        <div className="grid gap-6 lg:grid-cols-12 items-center">
          {/* Animated Circular Progress Ring */}
          <div className="lg:col-span-4 flex items-center gap-5 rounded-lg border bg-secondary/35 p-4">
            <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-secondary"
                />
                <motion.circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={isExceeded ? '#16A34A' : '#065F46'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-2xl font-bold text-foreground tabular-nums">
                  {summary.achievementPct.toFixed(1)}%
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Achieved
                </span>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-foreground">December 2026 Quota</p>
              <p className="text-xs text-muted-foreground">
                Target:{' '}
                <strong className="text-foreground">
                  <CurrencyDisplay amount={summary.monthlyTarget} compact={false} />
                </strong>
              </p>
              <p className="text-xs text-muted-foreground">
                Approved:{' '}
                <strong className="text-primary">
                  <CurrencyDisplay amount={summary.approvedSales} compact={false} />
                </strong>
              </p>
              {isExceeded ? (
                <p className="text-xs font-semibold text-status-success tabular-nums">
                  Exceeded by <CurrencyDisplay amount={summary.exceededAmount} compact={false} />
                </p>
              ) : (
                <p className="text-xs text-status-warning font-semibold tabular-nums">
                  Remaining: <CurrencyDisplay amount={summary.remainingTarget} compact={false} />
                </p>
              )}
            </div>
          </div>

          {/* 4 Metric Tiles + Horizontal Progress Strip */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-md border bg-card p-3">
                <p className="text-[11px] font-medium text-muted-foreground">Monthly Target</p>
                <p className="mt-1 font-heading text-lg font-bold text-foreground tabular-nums">
                  <CurrencyDisplay amount={summary.monthlyTarget} compact={false} />
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">Sanctioned Dec 2026 slab</p>
              </div>

              <div className="rounded-md border bg-card p-3">
                <p className="text-[11px] font-medium text-muted-foreground">Approved Sales</p>
                <p className="mt-1 font-heading text-lg font-bold text-primary tabular-nums">
                  <CurrencyDisplay amount={summary.approvedSales} compact={false} />
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">Excludes pending bills</p>
              </div>

              <div className="rounded-md border bg-card p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {isExceeded ? 'Surplus Above Target' : 'Remaining Target'}
                </p>
                <p
                  className={cn(
                    'mt-1 font-heading text-lg font-bold tabular-nums',
                    isExceeded ? 'text-status-success' : 'text-status-warning'
                  )}
                >
                  <CurrencyDisplay
                    amount={isExceeded ? summary.exceededAmount : summary.remainingTarget}
                    compact={false}
                  />
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {isExceeded ? 'Eligible for over-achievement slab' : 'Needed to hit 100%'}
                </p>
              </div>

              <div className="rounded-md border bg-card p-3">
                <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <CalendarDays className="h-3 w-3 text-primary" />
                  Required Daily Run-Rate
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-foreground tabular-nums">
                  {isExceeded ? (
                    'Target Met'
                  ) : (
                    <CurrencyDisplay amount={summary.requiredDailySales} compact={false} />
                  )}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
                  {summary.remainingWorkingDays} of {summary.totalWorkingDays} working days left
                </p>
              </div>
            </div>

            {/* Linear Comparison Bar + Previous Month Summary */}
            <div className="rounded-md border bg-secondary/25 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-foreground">
                  Progress toward Monthly Target ({summary.elapsedWorkingDays}/{summary.totalWorkingDays} working days elapsed)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" />
                  Previous ({summary.previousMonthLabel}):{' '}
                  <strong className="text-foreground">
                    <CurrencyDisplay amount={summary.previousMonthAchieved} compact={false} />
                  </strong>{' '}
                  ({summary.previousMonthPct}% of{' '}
                  <CurrencyDisplay amount={summary.previousMonthTarget} compact={false} />) ·{' '}
                  <span
                    className={cn(
                      'font-semibold',
                      deltaVsPrev >= 0 ? 'text-status-success' : 'text-status-warning'
                    )}
                  >
                    {deltaVsPrev >= 0 ? '+' : ''}
                    {deltaVsPrev.toFixed(1)} pts
                  </span>
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cappedPct}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className={cn(
                    'h-full rounded-full',
                    isExceeded ? 'bg-status-success' : 'bg-primary'
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
