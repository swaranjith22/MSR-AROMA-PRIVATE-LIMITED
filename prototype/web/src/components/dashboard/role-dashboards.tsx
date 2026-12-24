'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Boxes,
  CheckSquare,
  Factory,
  History,
  IndianRupee,
  Landmark,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KpiCard } from '@/components/erp/kpi-card';
import { StatusBadge } from '@/components/erp/status-badge';
import {
  DistributorPerformanceChart,
  EmployeePerformanceChart,
  MonthlyRevenueChart,
  ProfitAndLossChart,
  SalesVsPurchasesChart,
  StockMixDonutChart,
  TopProductsChart,
} from '@/components/erp/charts';
import {
  ApprovalQueueItem,
  AUDIT_LOGS_DATA,
  DemoRoleKey,
  DISPATCH_DATA,
  DISTRIBUTOR_PERFORMANCE_DATA,
  EMPLOYEE_PERFORMANCE_DATA,
  GST_FILING_STATUS_DATA,
  GST_RECON_DATA,
  INVENTORY_BATCHES_DATA,
  LOW_STOCK_ALERTS_DATA,
  MonthlyFinancialPoint,
  NEAR_EXPIRY_ALERTS_DATA,
  PAYMENTS_DATA,
  PRODUCTION_BATCHES_DATA,
  RETURNS_SCHEMES_DATA,
  SALES_ORDERS_DATA,
  STOCK_MIX_DATA,
  TOP_SELLING_PRODUCTS_DATA,
} from '@/data/mock-erp-data';
import { formatDateIN, formatINR, formatINRCompact, formatNumberIN } from '@/lib/formatters';
import { PeriodSummary } from './founder-dashboard';

export function RoleSpecificDashboard({
  role,
  summary,
  series,
  approvals,
  onQuickApprove,
}: {
  role: Exclude<DemoRoleKey, 'founder'>;
  summary: PeriodSummary;
  series: MonthlyFinancialPoint[];
  approvals: ApprovalQueueItem[];
  onQuickApprove: (id: string) => void;
}) {
  const pending = approvals.filter((a) => a.status === 'submitted');

  switch (role) {
    case 'admin':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Today's Sales" value={formatINRCompact(summary.todaysSales)} subtitle="3 invoices posted" accent="green" href="/sales" />
            <KpiCard title="Pending Approvals" value={`${pending.length} Open`} subtitle="Fin, Comm & Ops" accent="spice" href="/approvals" />
            <KpiCard title="Low-Stock & Expiry Alerts" value={`${LOW_STOCK_ALERTS_DATA.length + NEAR_EXPIRY_ALERTS_DATA.length}`} subtitle="Requires stock review" href="/inventory" />
            <KpiCard title="GST Filing Status" value="82% 2B Match" subtitle={GST_FILING_STATUS_DATA.gstr3bStatus} href="/accounting" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Sales vs. Purchases Control View</CardTitle>
                <CardDescription>System-wide operational throughput ({summary.label})</CardDescription>
              </CardHeader>
              <CardContent>
                <SalesVsPurchasesChart data={series} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-4 w-4 text-primary" />
                  Recent Security & Audit Events
                </CardTitle>
                <CardDescription>Append-only audit trail + backup health</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {AUDIT_LOGS_DATA.map((log) => (
                  <div key={log.id} className="rounded-lg border bg-slate-50/70 p-2.5">
                    <div className="flex justify-between">
                      <span className="font-mono font-semibold text-primary">{log.action}</span>
                      <span className="text-[10px] text-muted-foreground">{log.timestamp}</span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground">
                      {log.actor} ({log.role}) · {log.entity}
                    </p>
                  </div>
                ))}
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href="/audit-backups">Open Audit Logs & Backups</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Governance Approval Queue</CardTitle>
                <CardDescription>Approve or route exceptions across departments</CardDescription>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href="/approvals">Full Queue</Link>
              </Button>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {approvals.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border p-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{item.refCode}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 truncate text-muted-foreground">{item.summary}</p>
                  </div>
                  {item.status === 'submitted' && (
                    <Button size="sm" variant="outline" className="h-7 shrink-0" onClick={() => onQuickApprove(item.id)}>
                      Approve
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      );

    case 'general_manager':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Monthly Sales" value={formatINRCompact(summary.periodSales)} delta="+18.4%" accent="green" href="/sales" />
            <KpiCard title="Gross Profit" value={formatINRCompact(summary.grossProfit)} delta="42.9% GM" accent="green" href="/accounting" />
            <KpiCard title="Net Profit" value={formatINRCompact(summary.netProfit)} delta="28.2% Net" href="/accounting" />
            <KpiCard title="Customer vs. Supplier Bal." value={`${formatINRCompact(summary.customerOutstanding)} / ${formatINRCompact(summary.supplierOutstanding)}`} subtitle="AR vs AP" accent="spice" href="/payments" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Profit & Loss Trajectory</CardTitle>
                <CardDescription>Gross Profit, Expenses & Net Profit across FY 2026–27</CardDescription>
              </CardHeader>
              <CardContent>
                <ProfitAndLossChart data={series} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Distributor Network Performance</CardTitle>
                <CardDescription>Monthly lift vs. outstanding exposure</CardDescription>
              </CardHeader>
              <CardContent>
                <DistributorPerformanceChart data={DISTRIBUTOR_PERFORMANCE_DATA} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Top-Selling Spice SKUs</CardTitle>
              </CardHeader>
              <CardContent>
                <TopProductsChart data={TOP_SELLING_PRODUCTS_DATA} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Sales Team Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <EmployeePerformanceChart data={EMPLOYEE_PERFORMANCE_DATA} />
              </CardContent>
            </Card>
          </div>
        </div>
      );

    case 'sales_manager':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Territory Monthly Sales" value={formatINRCompact(2687120)} delta="104% of target" accent="green" href="/sales" />
            <KpiCard title="Territory Today's Sales" value={formatINRCompact(196660)} subtitle="2 posted invoices" href="/sales" />
            <KpiCard title="Territory Receivables" value={formatINRCompact(1184200)} delta="₹2.45 L overdue" deltaTone="negative" accent="spice" href="/distribution" />
            <KpiCard title="Commercial Approvals" value="2 Open" subtitle="Discount & credit overrides" href="/approvals" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Sales Team Target vs. Achieved</CardTitle>
                <CardDescription>Telangana & AP North sales executives</CardDescription>
              </CardHeader>
              <CardContent>
                <EmployeePerformanceChart data={EMPLOYEE_PERFORMANCE_DATA} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Distributor Lift vs. Outstanding</CardTitle>
                <CardDescription>Channel health in assigned territories</CardDescription>
              </CardHeader>
              <CardContent>
                <DistributorPerformanceChart data={DISTRIBUTOR_PERFORMANCE_DATA} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Top-Selling Spice SKUs in Territory</CardTitle>
            </CardHeader>
            <CardContent>
              <TopProductsChart data={TOP_SELLING_PRODUCTS_DATA} />
            </CardContent>
          </Card>
        </div>
      );

    case 'sales_employee':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="My Monthly Sales" value={formatINRCompact(842600)} delta="112% of ₹7.50L" accent="green" href="/sales" />
            <KpiCard title="Today's Orders" value={formatINR(84260)} subtitle="Prakash Enterprises" href="/sales" />
            <KpiCard title="My Collections (Dec)" value={formatINRCompact(745000)} subtitle="₹14.5K offline queued" accent="spice" href="/payments" />
            <KpiCard title="Accrued Incentive" value={formatINR(14800)} subtitle="96.2% attendance" href="/hr" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Personal Monthly Revenue & Collection Pace</CardTitle>
                <CardDescription>Scoped strictly to Hyderabad West (42 assigned outlets)</CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyRevenueChart
                  data={series.map((s) => ({
                    ...s,
                    revenue: Math.round(s.revenue * 0.22),
                    collections: Math.round(s.collections * 0.21),
                  }))}
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary" />
                  Field Beat & Mobile Companion
                </CardTitle>
                <CardDescription>Capture offline orders & UPI/cash proofs on Android</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="rounded-xl border bg-forest-50/70 p-3">
                  <p className="font-semibold text-primary">Priority Push SKUs (Near-Expiry FEFO)</p>
                  <p className="mt-1 text-muted-foreground">
                    Chicken Masala 50g (Batch CM-2604A · 53d left) & Salem Turmeric 200g
                  </p>
                </div>
                <div className="rounded-xl border bg-slate-50 p-3">
                  <p className="font-semibold">Active Trade Scheme</p>
                  <p className="mt-1 text-muted-foreground">
                    Winter Masala Booster: Buy 20 cases Garam Masala 100g → +1 Case Bonus
                  </p>
                </div>
                <Button asChild className="w-full">
                  <Link href="/mobile-preview">
                    Open Android Field App Preview <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      );

    case 'accountant':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Payments Received (Approved)" value={formatINRCompact(summary.paymentsReceived)} subtitle="₹1.19 L awaiting verification" accent="green" href="/payments" />
            <KpiCard title="Customer / Supplier Bal." value={`${formatINRCompact(summary.customerOutstanding)} / ${formatINRCompact(summary.supplierOutstanding)}`} subtitle="Receivable vs Payable" href="/accounting" />
            <KpiCard title="Total Expenses (Dec)" value={formatINRCompact(summary.totalExpenses)} subtitle="1 claim awaiting review" accent="spice" href="/expenses" />
            <KpiCard title="GST Net Est. Payable" value={formatINRCompact(GST_FILING_STATUS_DATA.netPayableEstimate)} delta="82% 2B matched" accent="green" href="/accounting" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Profit & Loss Summary</CardTitle>
                <CardDescription>Double-entry General Ledger totals (FY 2026–27)</CardDescription>
              </CardHeader>
              <CardContent>
                <ProfitAndLossChart data={series} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-primary" />
                  GSTR-2B Reconciliation Exceptions
                </CardTitle>
                <CardDescription>Resolve before handing off to CA Portal</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {GST_RECON_DATA.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{item.supplierName}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {item.invoiceNo} · {formatDateIN(item.invoiceDate)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href="/accounting">Open Accounting & GST Workspace</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      );

    case 'stock_manager':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Raw Material Stock" value={formatINRCompact(summary.rawMaterialStock)} subtitle="Hyderabad Raw Store" accent="green" href="/inventory" />
            <KpiCard title="Finished Goods Stock" value={formatINRCompact(summary.finishedGoodsStock)} subtitle="+ ₹3.66 L packaging" accent="green" href="/inventory" />
            <KpiCard title="Low-Stock Alerts" value={`${LOW_STOCK_ALERTS_DATA.length} SKUs`} delta="Reorder trigger" deltaTone="negative" accent="spice" href="/inventory" />
            <KpiCard title="Near-Expiry Batches" value={`${NEAR_EXPIRY_ALERTS_DATA.length} Batches`} subtitle="FEFO priority dispatch" accent="spice" href="/dispatch" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Stock Valuation Distribution</CardTitle>
                <CardDescription>Derived from immutable stock_ledger</CardDescription>
              </CardHeader>
              <CardContent>
                <StockMixDonutChart data={STOCK_MIX_DATA} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-primary" />
                    Active Warehouse Dispatches & Transfers
                  </CardTitle>
                  <CardDescription>Delivery Challans (DC) & Inter-Depot Transfers (ST)</CardDescription>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/dispatch">Manage Dispatch</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {DISPATCH_DATA.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="font-mono font-semibold">{d.challanNo} · {d.type}</p>
                      <p className="text-muted-foreground">{d.route} · {formatDateIN(d.date)}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      );

    case 'production_manager':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Dec Plant Output" value="2,447 kg" delta="+9.2%" accent="green" href="/production" />
            <KpiCard title="Raw Material Readiness" value={formatINRCompact(summary.rawMaterialStock)} subtitle="1,850 kg Guntur Chilli" href="/inventory" />
            <KpiCard title="Packaging Alert" value="BOPP 100g Low" delta="4,200 / 5,000" deltaTone="negative" accent="spice" href="/inventory" />
            <KpiCard title="Batches Pending QC" value={`${PRODUCTION_BATCHES_DATA.filter((b) => b.qcStatus === 'qc_pending').length}`} subtitle="PB-225 & PB-226" accent="spice" href="/production" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Factory className="h-4 w-4 text-primary" />
                  Active Production Batches & BOM Yield
                </CardTitle>
                <CardDescription>In-house grinding/blending & third-party job-work</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {PRODUCTION_BATCHES_DATA.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="font-mono font-semibold">{b.batchCode} · {b.outputSku}</p>
                      <p className="text-muted-foreground">
                        {formatNumberIN(b.actualKg)} / {formatNumberIN(b.plannedKg)} kg · Wastage {b.wastagePct}% · {b.mode}
                      </p>
                    </div>
                    <StatusBadge status={b.qcStatus} />
                  </div>
                ))}
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href="/production">Open Production & QC Workspace</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Finished Goods Demand (Top SKUs)</CardTitle>
                <CardDescription>Prioritize blending batches for top-moving spice SKUs</CardDescription>
              </CardHeader>
              <CardContent>
                <TopProductsChart data={TOP_SELLING_PRODUCTS_DATA} />
              </CardContent>
            </Card>
          </div>
        </div>
      );

    case 'chartered_accountant':
      return (
        <div className="space-y-6">
          <Card className="border-forest-100 bg-forest-50/70">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
              <div className="flex items-center gap-2.5 text-forest-900">
                <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <p className="font-semibold">Restricted CA Portal View · MFA Verified</p>
                  <p className="text-forest-800">
                    Access strictly limited to approved/posted invoices, approved purchases, GST registers & financial statements. Drafts & operational edits are blocked.
                  </p>
                </div>
              </div>
              <Button size="sm" asChild>
                <Link href="/ca-portal">Open Full CA Filing Workspace</Link>
              </Button>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Approved Monthly Sales" value={formatINRCompact(summary.periodSales)} subtitle="Posted GST invoices only" accent="green" href="/ca-portal" />
            <KpiCard title="Approved Purchases" value={formatINRCompact(1480000)} subtitle="ITC eligible register" href="/ca-portal" />
            <KpiCard title="GSTR-2B Match Rate" value="82%" delta="2 exceptions" deltaTone="negative" accent="spice" href="/ca-portal" />
            <KpiCard title="GST Filing Status" value="GSTR-3B Due" subtitle="20/01/2027" href="/ca-portal" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Audited P&L Trajectory (Approved Journals Only)</CardTitle>
              <CardDescription>Balanced double-entry postings across FY 2026–27</CardDescription>
            </CardHeader>
            <CardContent>
              <ProfitAndLossChart data={series} />
            </CardContent>
          </Card>
        </div>
      );

    case 'distributor':
      return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="My Monthly Purchases" value={formatINR(524580)} delta="+14% vs Nov" accent="green" href="/sales" />
            <KpiCard title="My Outstanding Balance" value={formatINR(182560)} subtitle="Credit Limit: ₹4,00,000" accent="spice" href="/payments" />
            <KpiCard title="Available Credit" value={formatINR(217440)} subtitle="21-day credit cycle" href="/distribution" />
            <KpiCard title="Active Schemes" value="2 Offers" subtitle="Winter Masala Booster" href="/returns-schemes" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>My Recent Invoices & Payment Status</CardTitle>
                <CardDescription>Agarwal Distributors · Hyderabad West</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {SALES_ORDERS_DATA.filter((s) => s.customer === 'Agarwal Distributors').map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="font-mono font-semibold">{s.invoiceNo} ({s.orderNo})</p>
                      <p className="text-muted-foreground">Date: {formatDateIN(s.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold">{formatINR(s.grandTotal)}</p>
                      <StatusBadge status={s.paymentStatus} />
                    </div>
                  </div>
                ))}
                {PAYMENTS_DATA.filter((p) => p.party === 'Agarwal Distributors').map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border bg-slate-50 p-3">
                    <div>
                      <p className="font-mono font-semibold">{p.paymentNo} · {p.mode}</p>
                      <p className="text-muted-foreground">{p.referenceNo} · {formatDateIN(p.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold">{formatINR(p.amount)}</p>
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Available Trade Schemes & Top SKUs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {RETURNS_SCHEMES_DATA.filter((r) => r.kind === 'Trade Scheme').map((sch) => (
                  <div key={sch.id} className="rounded-xl border border-orange-200 bg-spice-50/50 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground">{sch.titleOrParty}</p>
                      <Badge variant="spice">{sch.valueOrRule}</Badge>
                    </div>
                    <p className="mt-1 text-muted-foreground">{sch.detail}</p>
                  </div>
                ))}
                <div className="pt-2 flex gap-2">
                  <Button size="sm" asChild className="flex-1">
                    <Link href="/sales">Place New Order</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild className="flex-1">
                    <Link href="/payments">Upload Payment Proof</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      );
  }
}
