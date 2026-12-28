'use client';

import * as React from 'react';
import { Download, FileText, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportPeriod, setReportPeriod] = React.useState('15');

  const reportDates = React.useMemo(() => {
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    if (reportPeriod === 'month') {
      start.setDate(1);
      end.setDate(0);
      start.setMonth(start.getMonth() - 1);
    } else {
      end.setDate(end.getDate() - 1);
      start.setDate(start.getDate() - Number(reportPeriod));
    }
    const format = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${format(start)} – ${format(end)}`;
  }, [reportPeriod, reportOpen]);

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

  const downloadSummary = async () => {
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);
      const doc = new jsPDF();
      const pdfText = (value: string) => value.replace(/₹/g, 'Rs. ').replace(/[–—]/g, '-');
      const dateLabels: Record<string, string> = {
        today: 'Today (24/12/2026)', yesterday: 'Yesterday (23/12/2026)',
        this_week: 'This week', this_month: 'This month (Dec 2026)',
        this_quarter: 'This quarter (Q3 FY26-27)', financial_year: 'Financial year',
        custom: `Custom: ${filters.customFrom || 'not set'} to ${filters.customTo || 'not set'}`,
      };
      doc.setFontSize(16);
      doc.text('MSR AROMA - Dashboard Summary', 14, 18);
      doc.setFontSize(9);
      doc.text('DEMONSTRATION DATA - not a financial statement', 14, 25);
      doc.text(pdfText(`Generated: ${new Date().toLocaleString('en-IN')} | ${financialYear}`), 14, 31);
      const filterLines = [
        `Period: ${dateLabels[filters.datePreset]}`,
        `State: ${filters.state} | District: ${filters.district}`,
        `Employee: ${filters.employee} | Dealer: ${filters.dealer}`,
        `Product: ${filters.product} | Warehouse: ${filters.warehouse}`,
      ];
      doc.text(filterLines.map(pdfText), 14, 38);
      autoTable(doc, {
        startY: 58,
        head: [['Dashboard metric', 'Value', 'Details']],
        body: [
          ...payload.primaryKpis.map((item) => [item.label, `Rs. ${new Intl.NumberFormat('en-IN').format(item.value)}`, item.comparisonLabel]),
          ...payload.secondaryMetrics.map((item) => [item.label, item.fullValueTooltip ?? item.valueDisplay, item.subtext]),
        ].map((row) => row.map(pdfText)),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [6, 95, 70] },
      });
      doc.save('msr-aroma-dashboard-summary.pdf');
      pushToast('Summary download started', 'Your dashboard summary PDF is being downloaded.', 'success');
    } catch {
      pushToast('Download failed', 'Please try exporting the summary again.', 'warning');
    }
  };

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
          {(currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN') && (
            <Button size="sm" onClick={() => setReportOpen(true)}>
              <FileText className="h-3.5 w-3.5" />
              Create report for CA
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={downloadSummary}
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
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create report for CA</DialogTitle>
            <DialogDescription>Choose the period to include in the report.</DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-medium">Report period</legend>
            {[
              { value: '15', label: 'Last 15 days' },
              { value: '7', label: 'Last week (previous 7 days)' },
              { value: 'month', label: 'Last month (previous calendar month)' },
            ].map((option) => (
              <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm">
                <input type="radio" name="report-period" value={option.value} checked={reportPeriod === option.value} onChange={() => setReportPeriod(option.value)} />
                {option.label}
              </label>
            ))}
          </fieldset>
          <p className="text-sm">Selected dates: <strong>{reportDates}</strong></p>
          <p className="text-sm">Delivery: <strong>WhatsApp and CA portal</strong></p>
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            Report generation and delivery to the CA are not connected yet. No report will be sent from this demo.
          </p>
          <Button disabled>Send to CA</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
