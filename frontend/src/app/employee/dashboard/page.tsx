'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  HandCoins,
  Plus,
  ReceiptText,
  RotateCcw,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  getEmployeeDashboardSnapshot,
  getSyncedEmployeeEntries,
} from '@/services/employee.service';
import { useErpStore } from '@/store/use-erp-store';
import { EmployeeDatePreset, SpicePackSize } from '@/types/erp';
import { TargetPerformanceCard } from '@/components/employee/target-performance-card';
import { EmployeeAnalyticsSection } from '@/components/employee/employee-analytics';
import { MyRecentEntriesTable } from '@/components/employee/recent-entries-table';
import { EmployeeCreateSubmissionDialog } from '@/components/employee/submission-modals';

const EMPLOYEE_DATE_PRESETS: { value: EmployeeDatePreset; label: string }[] = [
  { value: 'today', label: 'Today (24/12/2026)' },
  { value: 'yesterday', label: 'Yesterday (23/12/2026)' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month (Dec 2026)' },
  { value: 'last_month', label: 'Last Month (Nov 2026)' },
  { value: 'financial_year', label: 'Financial Year (FY 26–27)' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Date Range' },
];

export default function EmployeeDashboardPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const employeeDraftsByAccount = useErpStore((s) => s.employeeDraftsByAccount);

  const activeEmployee = currentUser?.role === 'SALES_EMPLOYEE' ? currentUser : null;
  const accountId = activeEmployee?.id ?? '';

  const [datePreset, setDatePreset] = React.useState<EmployeeDatePreset>('this_month');
  const [customFrom, setCustomFrom] = React.useState('2026-12-01');
  const [customTo, setCustomTo] = React.useState('2026-12-24');
  const [skuProductFilter, setSkuProductFilter] = React.useState('All Products');
  const [skuPackFilter, setSkuPackFilter] = React.useState<SpicePackSize | 'All'>('All');
  const [createKind, setCreateKind] = React.useState<'new_invoice' | 'receive_payment' | null>(
    null
  );

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const quick = new URLSearchParams(window.location.search).get('quick');
    if (quick === 'new_invoice' || quick === 'receive_payment') {
      setCreateKind(quick);
    }
  }, []);

  const entriesForEmployee = React.useMemo(
    () =>
      getSyncedEmployeeEntries(
        accountId,
        approvalRequests,
        employeeDraftsByAccount[accountId] ?? []
      ),
    [accountId, approvalRequests, employeeDraftsByAccount]
  );

  const snapshot = React.useMemo(
    () =>
      getEmployeeDashboardSnapshot(
        accountId,
        entriesForEmployee,
        datePreset,
        customFrom,
        customTo,
        skuProductFilter,
        skuPackFilter
      ),
    [
      accountId,
      customFrom,
      customTo,
      datePreset,
      entriesForEmployee,
      skuPackFilter,
      skuProductFilter,
    ]
  );

  const { kpis } = snapshot;

  if (!activeEmployee) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">PROTOTYPE DATA</Badge>
            <Badge variant="outline" className="font-mono text-[11px]">
              {activeEmployee.employeeId}
            </Badge>
            <Badge variant="gold">{activeEmployee.territory}</Badge>
            <Badge variant="secondary" className="tabular-nums">
              24/12/2026
            </Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Good afternoon, {activeEmployee.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {activeEmployee.designation} · Showing only your assigned dealers, sales & collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setCreateKind('new_invoice')}>
            <Plus className="h-3.5 w-3.5" />
            New Invoice
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCreateKind('receive_payment')}
          >
            <HandCoins className="h-3.5 w-3.5 text-primary" />
            Submit Payment
          </Button>
        </div>
      </div>

      {/* Date Filters */}
      <div className="rounded-lg border bg-card p-3 shadow-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-medium text-muted-foreground">Period:</span>
          <Select
            value={datePreset}
            onValueChange={(v) => setDatePreset(v as EmployeeDatePreset)}
          >
            <SelectTrigger className="w-[210px]" aria-label="Employee date range filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EMPLOYEE_DATE_PRESETS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 w-[136px] text-xs"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 w-[136px] text-xs"
              />
              <span className="text-[11px] text-muted-foreground tabular-nums">
                ({formatDateIN(customFrom)} – {formatDateIN(customTo)})
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {datePreset !== 'this_month' && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setDatePreset('this_month')}
            >
              <RotateCcw className="h-3 w-3" />
              This Month
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
            <Link href="/employee/submissions">View All Submissions</Link>
          </Button>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <section aria-label="Employee Primary KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">My Approved Sales</p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground tabular-nums">
                <CurrencyDisplay amount={kpis.approvedSales} compact />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-md border bg-secondary/60 text-primary">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Posted GST bills · {snapshot.targetSummary.achievementPct.toFixed(1)}% of Dec quota
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">My Pending Bills</p>
              <p className="mt-1 font-heading text-2xl font-bold text-status-warning tabular-nums">
                <CurrencyDisplay amount={kpis.pendingBills} compact={false} />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-md border bg-amber-50 dark:bg-amber-950/40 text-status-warning">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Awaiting approval (excluded from outstanding)
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">My Approved Collections</p>
              <p className="mt-1 font-heading text-2xl font-bold text-status-success tabular-nums">
                <CurrencyDisplay amount={kpis.approvedCollections} compact />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-md border bg-secondary/60 text-status-success">
              <HandCoins className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Reconciled & cleared receipts
          </p>
        </Card>

        <Card className="p-4 border-red-200/70 dark:border-red-900/40">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">My Dealer Outstanding</p>
              <p className="mt-1 font-heading text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
                <CurrencyDisplay amount={kpis.officialOutstanding} compact />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
              <CreditCard className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Official ledger balance (pending bills/collections excluded)
          </p>
        </Card>
      </section>

      {/* 6 Secondary Metrics */}
      <section aria-label="Employee Secondary Metrics">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px rounded-lg border bg-border shadow-subtle overflow-hidden">
          {[
            {
              label: 'My Payments Submitted',
              val: formatINR(kpis.paymentsSubmitted),
              sub: 'Approved + Pending receipts',
              icon: HandCoins,
            },
            {
              label: 'My Pending Collections',
              val: formatINR(kpis.pendingCollections),
              sub: 'Does not reduce outstanding',
              icon: Clock,
            },
            {
              label: 'My Total Dealers',
              val: String(kpis.totalDealers),
              sub: 'Assigned active accounts',
              icon: Users,
            },
            {
              label: 'My Sales Returns',
              val: formatINR(kpis.salesReturns),
              sub: 'Approved credit returns',
              icon: RotateCcw,
            },
            {
              label: "Today's Sales",
              val: formatINR(kpis.todaysSales),
              sub: '24/12/2026 approved bills',
              icon: ReceiptText,
            },
            {
              label: "This Month's Sales",
              val: formatINR(kpis.thisMonthSales),
              sub: 'Dec 2026 approved total',
              icon: CheckCircle2,
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <Tooltip key={m.label} delayDuration={150}>
                <TooltipTrigger asChild>
                  <div className="flex flex-col justify-between bg-card p-3.5 hover:bg-secondary/40 transition-colors">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground leading-snug">
                        {m.label}
                      </span>
                      <Icon className="h-3.5 w-3.5 text-primary/70 shrink-0" />
                    </div>
                    <span className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
                      {m.val}
                    </span>
                    <span className="mt-1 text-[10px] text-muted-foreground leading-snug">
                      {m.sub}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  {m.label}: {m.val}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </section>

      {/* Part 5: Monthly Target & Performance */}
      <TargetPerformanceCard
        summary={snapshot.targetSummary}
        employeeName={activeEmployee.name}
      />

      {/* Part 6: Employee Analytics + SKU-wise Analysis */}
      <EmployeeAnalyticsSection
        salesTrend={snapshot.salesTrend}
        productWiseSales={snapshot.productWiseSales}
        monthlyHistory={snapshot.monthlyHistory}
        skuSales={snapshot.skuSales}
        productFilter={skuProductFilter}
        packFilter={skuPackFilter}
        onProductFilterChange={setSkuProductFilter}
        onPackFilterChange={setSkuPackFilter}
      />

      {/* Part 7: My Recent Entries Table + Details Drawer */}
      <MyRecentEntriesTable
        entries={snapshot.filteredEntries}
        accountId={activeEmployee.id}
        dealers={snapshot.dealers}
      />

      <EmployeeCreateSubmissionDialog
        kind={createKind}
        accountId={activeEmployee.id}
        dealers={snapshot.dealers}
        onOpenChange={(open) => !open && setCreateKind(null)}
      />
    </div>
  );
}
