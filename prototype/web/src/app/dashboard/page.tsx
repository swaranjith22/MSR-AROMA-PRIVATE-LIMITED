'use client';

import * as React from 'react';
import Link from 'next/link';
import { Download, Plus, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DateRangePicker, DateRangeValue } from '@/components/erp/search-filter';
import { ErrorState, LoadingState } from '@/components/erp/states';
import { ModalDialog } from '@/components/erp/dialogs';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import {
  DEMO_PERSONAS,
  INITIAL_APPROVALS_QUEUE,
  MONTHLY_FINANCIALS_FY26,
} from '@/data/mock-erp-data';
import { formatDateIN } from '@/lib/formatters';
import { FounderDashboardView, PeriodSummary } from '@/components/dashboard/founder-dashboard';
import { RoleSpecificDashboard } from '@/components/dashboard/role-dashboards';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { persona, setRole } = usePrototypeSession();
  const { notify } = usePrototypeToast();

  const [dateRange, setDateRange] = React.useState<DateRangeValue>({
    label: 'Dec 2026 (Current Month)',
    from: '2026-12-01',
    to: '2026-12-31',
  });
  const [viewMode, setViewMode] = React.useState<'normal' | 'loading' | 'error'>('normal');
  const [approvals, setApprovals] = React.useState(INITIAL_APPROVALS_QUEUE);
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);

  // Filter / aggregate consistent period metrics from MONTHLY_FINANCIALS_FY26
  const { summary, filteredSeries } = React.useMemo(() => {
    const dec = MONTHLY_FINANCIALS_FY26[MONTHLY_FINANCIALS_FY26.length - 1];
    const yearlyTotal = MONTHLY_FINANCIALS_FY26.reduce((acc, m) => acc + m.revenue, 0);

    let slice = [dec];
    if (dateRange.label.includes('Q3')) {
      slice = MONTHLY_FINANCIALS_FY26.slice(6, 9); // Oct-Dec
    } else if (dateRange.label.includes('YTD')) {
      slice = MONTHLY_FINANCIALS_FY26; // Apr-Dec
    } else if (dateRange.label.includes('7 Days')) {
      slice = [
        {
          ...dec,
          month: '18–24 Dec',
          revenue: 1042000,
          purchases: 412000,
          cogs: 595000,
          grossProfit: 447000,
          expenses: 138000,
          netProfit: 309000,
          collections: 486000,
        },
      ];
    } else if (dateRange.label.includes('Custom')) {
      const fromD = new Date(dateRange.from);
      const toD = new Date(dateRange.to);
      const days = Math.max(1, Math.min(270, Math.round((toD.getTime() - fromD.getTime()) / 86400000) + 1));
      const factor = days / 31;
      slice = [
        {
          ...dec,
          month: `${formatDateIN(dateRange.from)}`,
          revenue: Math.round(dec.revenue * factor),
          purchases: Math.round(dec.purchases * factor),
          cogs: Math.round(dec.cogs * factor),
          grossProfit: Math.round(dec.grossProfit * factor),
          expenses: Math.round(dec.expenses * factor),
          netProfit: Math.round(dec.netProfit * factor),
          collections: Math.round(1264000 * factor),
        },
      ];
    }

    const periodSales = slice.reduce((acc, m) => acc + m.revenue, 0);
    const totalExpenses = slice.reduce((acc, m) => acc + m.expenses, 0);
    const grossProfit = slice.reduce((acc, m) => acc + m.grossProfit, 0);
    const netProfit = slice.reduce((acc, m) => acc + m.netProfit, 0);
    const paymentsReceived =
      dateRange.label.includes('Dec 2026')
        ? 1264000
        : slice.reduce((acc, m) => acc + m.collections, 0);

    const computedSummary: PeriodSummary = {
      label: dateRange.label,
      todaysSales: 268500,
      periodSales,
      yearlySales: yearlyTotal,
      customerOutstanding: 1924000,
      supplierOutstanding: 984000,
      paymentsReceived,
      totalExpenses,
      grossProfit,
      netProfit,
      rawMaterialStock: 940000,
      finishedGoodsStock: 1480000,
    };

    return {
      summary: computedSummary,
      filteredSeries: dateRange.label.includes('Q3')
        ? MONTHLY_FINANCIALS_FY26.slice(6, 9)
        : MONTHLY_FINANCIALS_FY26,
    };
  }, [dateRange]);

  const handleQuickApprove = (id: string) => {
    const target = approvals.find((a) => a.id === id);
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a))
    );
    notify(
      `${target?.refCode ?? 'Item'} Approved (Simulation)`,
      'Recorded in simulated approval_history.',
      'success'
    );
  };

  return (
    <div className="space-y-5">
      {/* Prototype Review Only: 10-Role Dashboard Switcher */}
      <div className="rounded-xl border bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 text-xs">
            <UsersRound className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Demo Role Switcher (Prototype Review Only)
            </span>
            <Badge variant="spice" className="text-[10px]">
              10 Role Dashboards
            </Badge>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Active Scope: <strong className="text-foreground">{persona.scopeLabel}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Switch dashboard role view">
          {DEMO_PERSONAS.map((p) => {
            const active = p.role === persona.role;
            return (
              <button
                key={p.role}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setRole(p.role);
                  notify(`Viewing ${p.shortLabel} Dashboard`, p.scopeLabel, 'info');
                }}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'border-primary bg-primary text-white shadow-sm'
                    : 'bg-slate-50 text-slate-700 hover:bg-forest-50 hover:text-primary'
                )}
              >
                {p.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Header Row with Date Filter & State Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono">
              24/12/2026 · DEMONSTRATION DATA
            </Badge>
            <Badge variant="success" className="text-[10px]">
              {persona.title}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            {persona.shortLabel} Dashboard — {persona.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {persona.role === 'founder'
              ? 'Complete executive view across sales, profitability, outstandings, spice stock, alerts, approvals & GST.'
              : `Role-scoped workspace preview (${persona.scopeLabel}).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
          <div className="inline-flex rounded-lg border bg-white p-0.5 text-xs">
            {(['normal', 'loading', 'error'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-md px-2.5 py-1 capitalize transition-colors ${
                  viewMode === mode
                    ? 'bg-primary text-white font-medium'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              notify(
                `${persona.shortLabel} Pack Exported (Simulation)`,
                `Generated PDF/Excel pack for ${formatDateIN(dateRange.from)} – ${formatDateIN(dateRange.to)}`,
                'success'
              )
            }
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button size="sm" onClick={() => setQuickCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Quick Create
          </Button>
        </div>
      </div>

      {viewMode === 'loading' && <LoadingState label={`Loading ${persona.shortLabel} dashboard state...`} />}
      {viewMode === 'error' && (
        <ErrorState
          title="Simulated API / Scope Error State"
          message="Demonstrates error recovery UI when a request fails or lacks scope permission."
          onRetry={() => setViewMode('normal')}
        />
      )}

      {viewMode === 'normal' &&
        (persona.role === 'founder' ? (
          <FounderDashboardView
            summary={summary}
            series={filteredSeries}
            approvals={approvals}
            onQuickApprove={handleQuickApprove}
          />
        ) : (
          <RoleSpecificDashboard
            role={persona.role}
            summary={summary}
            series={filteredSeries}
            approvals={approvals}
            onQuickApprove={handleQuickApprove}
          />
        ))}

      {/* Quick Create Dialog */}
      <ModalDialog
        open={quickCreateOpen}
        onOpenChange={setQuickCreateOpen}
        title="Quick Create Governed Transaction"
        description="Navigate directly to any interactive module workflow (Prototype Simulation)."
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {[
            { label: 'New Sales Order / GST Invoice', href: '/sales', desc: 'Server-side pricing & GST preview' },
            { label: 'Record Payment Collection', href: '/payments', desc: 'Cash / UPI / Cheque with proof' },
            { label: 'Submit Expense Claim', href: '/expenses', desc: 'Bill upload & approval route' },
            { label: 'Schedule Production Batch', href: '/production', desc: 'BOM issue, output & QC check' },
          ].map((opt) => (
            <Link
              key={opt.href}
              href={opt.href}
              onClick={() => setQuickCreateOpen(false)}
              className="rounded-xl border p-3.5 transition-colors hover:border-primary/40 hover:bg-forest-50/50"
            >
              <p className="text-xs font-semibold text-foreground">{opt.label}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{opt.desc}</p>
            </Link>
          ))}
        </div>
      </ModalDialog>
    </div>
  );
}
