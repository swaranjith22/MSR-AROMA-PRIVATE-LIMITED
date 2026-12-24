'use client';

import * as React from 'react';
import { Download, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROLE_PERSONAS } from '@/constants/navigation';
import { getDashboardDataSync } from '@/services/dashboard.service';
import { useErpStore } from '@/store/use-erp-store';
import { DashboardFiltersBar } from '@/components/dashboard/dashboard-filters-bar';
import { PrimaryKpiGrid, SecondaryMetricsStrip } from '@/components/dashboard/kpi-section';
import {
  CollectionOverviewCard,
  EmployeePerformanceCard,
  InventoryOverviewCard,
  RegionalPerformanceCard,
  RevenueOverviewCard,
  SalesByProductCard,
} from '@/components/charts/analytics-charts';
import { OperationalDashboardGrid } from '@/components/dashboard/operational-panels';
import { RecentTransactionsTable } from '@/components/tables/recent-transactions-table';
import { DashboardLoadingSkeleton, ErrorStatePanel } from '@/components/shared/states';
import { QuickCreateDialog, QuickCreateKind } from '@/components/forms/quick-create-dialog';

export default function BusinessDashboardPage() {
  const filters = useErpStore((s) => s.filters);
  const role = useErpStore((s) => s.role);
  const currentUser = useErpStore((s) => s.currentUser);
  const financialYear = useErpStore((s) => s.financialYear);
  const pushToast = useErpStore((s) => s.pushToast);

  // Preserve loading/error states internally for automated or URL-driven testing (?state=loading|error)
  // without displaying developer testing controls in the client UI.
  const [uiState, setUiState] = React.useState<'ready' | 'loading' | 'error'>('ready');
  const [quickCreateKind, setQuickCreateKind] = React.useState<QuickCreateKind>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('state');
    if (param === 'loading' || param === 'error' || param === 'ready') {
      setUiState(param);
    }
  }, []);

  const persona = ROLE_PERSONAS.find((r) => r.key === role) ?? ROLE_PERSONAS[0];
  const displayName = currentUser?.name ?? persona.userName;
  const displayRole = currentUser?.roleLabel ?? persona.label;
  const displayScope = currentUser?.scopeSummary ?? persona.scopeSummary;
  const isFuturePreview = currentUser && !currentUser.dashboardImplemented;
  const roleDashboardTitle: Record<string, string> =
    {
      SUPER_ADMIN: 'Founder Command Centre',
      ADMIN: 'Operations Command Centre',
      GENERAL_MANAGER: 'General Management Overview',
      SALES_MANAGER: 'Sales Team Performance',
      SALES_EMPLOYEE: 'Sales Employee Workspace',
      ACCOUNTANT: 'Accounting & Collection Centre',
      PURCHASE_MANAGER: 'Procurement Operations',
      STOCK_MANAGER: 'Warehouse & Inventory Control',
      PRODUCTION_MANAGER: 'Manufacturing Operations',
      CA: 'CA Restricted Workspace',
      SUPER_STOCKIST: 'Super Stockist Network',
      DISTRIBUTOR: 'Distributor Partner Workspace',
      RETAILER: 'Retailer Purchase Workspace',
    };
  const dashboardTitle = currentUser ? roleDashboardTitle[currentUser.role] ?? 'Business Overview' : 'Business Overview';

  const payload = React.useMemo(
    () => getDashboardDataSync(filters, role, financialYear),
    [filters, role, financialYear]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="tabular-nums">
              24/12/2026 · {financialYear}
            </Badge>
            <Badge variant="gold">{displayRole}</Badge>
            {currentUser?.employeeId && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                {currentUser.employeeId}
              </Badge>
            )}
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            {dashboardTitle}
          </h1>
          <p className="text-sm text-muted-foreground">
            Good afternoon, {displayName.split(' ')[0]}. {displayScope}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              pushToast(
                'Executive Summary Exported (Demo)',
                `Prepared ${financialYear} dashboard report for ${displayRole}.`,
                'success'
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export Summary
          </Button>
        </div>
      </div>

      {isFuturePreview && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">
              {currentUser.roleLabel} Role Preview (Prepared for Next Development Phase)
            </p>
            <p className="mt-0.5 text-amber-800/90 dark:text-amber-300/90">
              Complete custom role dashboards are currently active for Founder / Super Admin, Operations Admin, and Sales Employees. Use the Profile Switcher in the top right to explore active dashboards.
            </p>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <DashboardFiltersBar />

      {uiState === 'loading' && <DashboardLoadingSkeleton />}
      {uiState === 'error' && (
        <ErrorStatePanel
          title="Unable to Load Dashboard Metrics"
          message="A temporary issue interrupted data retrieval. Your active filters remain preserved."
          onRetry={() => setUiState('ready')}
        />
      )}

      {uiState === 'ready' && (
        <>
          {/* Primary KPIs & Secondary Metrics Strip */}
          <PrimaryKpiGrid metrics={payload.primaryKpis} />
          <SecondaryMetricsStrip metrics={payload.secondaryMetrics} />

          {/* Analytics Row 1: Revenue Overview + Collection Overview */}
          <section className="grid gap-5 lg:grid-cols-12">
            <RevenueOverviewCard series={payload.revenueSeries} />
            <CollectionOverviewCard data={payload.collectionOverview} />
          </section>

          {/* Analytics Row 2: Sales by Product + Regional Performance */}
          <section className="grid gap-5 lg:grid-cols-12">
            <SalesByProductCard data={payload.productSales} />
            <RegionalPerformanceCard data={payload.regionalPerformance} />
          </section>

          {/* Analytics Row 3: Employee Performance + Inventory Overview */}
          <section className="grid gap-5 lg:grid-cols-12">
            <EmployeePerformanceCard data={payload.employeePerformance} />
            <InventoryOverviewCard data={payload.inventoryOverview} />
          </section>

          {/* Operational Panels: Pending Approvals, Business Alerts, Quick Actions */}
          <OperationalDashboardGrid onOpenQuickCreate={setQuickCreateKind} />

          {/* Recent Transactions Table (TanStack Table) */}
          <RecentTransactionsTable data={payload.recentTransactions} />
        </>
      )}

      <QuickCreateDialog
        kind={quickCreateKind}
        onOpenChange={(open) => {
          if (!open) setQuickCreateKind(null);
        }}
      />
    </div>
  );
}
