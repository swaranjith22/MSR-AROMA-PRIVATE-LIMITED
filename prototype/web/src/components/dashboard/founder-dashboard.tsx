'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckSquare,
  Clock,
  CreditCard,
  Factory,
  IndianRupee,
  Landmark,
  PackageCheck,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  DISTRIBUTOR_PERFORMANCE_DATA,
  EMPLOYEE_PERFORMANCE_DATA,
  GST_FILING_STATUS_DATA,
  LOW_STOCK_ALERTS_DATA,
  MonthlyFinancialPoint,
  NEAR_EXPIRY_ALERTS_DATA,
  SALES_ORDERS_DATA,
  STOCK_MIX_DATA,
  TOP_SELLING_PRODUCTS_DATA,
} from '@/data/mock-erp-data';
import { formatDateIN, formatINR, formatINRCompact, formatNumberIN } from '@/lib/formatters';
import { usePrototypeToast } from '@/components/erp/prototype-toast';

export interface PeriodSummary {
  label: string;
  todaysSales: number;
  periodSales: number;
  yearlySales: number;
  customerOutstanding: number;
  supplierOutstanding: number;
  paymentsReceived: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
  rawMaterialStock: number;
  finishedGoodsStock: number;
}

export function FounderDashboardView({
  summary,
  series,
  approvals,
  onQuickApprove,
}: {
  summary: PeriodSummary;
  series: MonthlyFinancialPoint[];
  approvals: ApprovalQueueItem[];
  onQuickApprove: (id: string) => void;
}) {
  const router = useRouter();
  const { notify } = usePrototypeToast();

  const pendingApprovals = approvals.filter((a) => a.status === 'submitted');
  const grossMarginPct = ((summary.grossProfit / Math.max(1, summary.periodSales)) * 100).toFixed(1);
  const netMarginPct = ((summary.netProfit / Math.max(1, summary.periodSales)) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Section 1: 15-Point Executive KPI Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Revenue, Liquidity & Profitability ({summary.label})
          </p>
          <span className="text-[11px] text-muted-foreground">
            Click any card to drill down into its module
          </span>
        </div>

        {/* Row 1: Sales & Cashflow (6 core metrics) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KpiCard
            title="1. Today's Sales"
            value={formatINRCompact(summary.todaysSales)}
            delta="3 invoices"
            deltaTone="positive"
            subtitle="24/12/2026"
            accent="green"
            icon={<IndianRupee className="h-4 w-4" />}
            href="/sales"
          />
          <KpiCard
            title="2. Monthly Sales"
            value={formatINRCompact(summary.periodSales)}
            delta="+18.4% vs Nov"
            deltaTone="positive"
            subtitle="Selected period"
            accent="green"
            icon={<TrendingUp className="h-4 w-4" />}
            href="/sales"
          />
          <KpiCard
            title="3. Yearly Sales"
            value={formatINRCompact(summary.yearlySales)}
            delta="FY 26–27 YTD"
            deltaTone="positive"
            subtitle="Apr–Dec 2026"
            icon={<TrendingUp className="h-4 w-4" />}
            href="/sales"
          />
          <KpiCard
            title="4. Customer Outstanding"
            value={formatINRCompact(summary.customerOutstanding)}
            delta="₹4.20 L overdue"
            deltaTone="negative"
            subtitle="82 accounts"
            accent="spice"
            icon={<CreditCard className="h-4 w-4" />}
            href="/distribution"
          />
          <KpiCard
            title="5. Supplier Outstanding"
            value={formatINRCompact(summary.supplierOutstanding)}
            delta="12 vendors"
            deltaTone="neutral"
            subtitle="Procure-to-pay"
            icon={<Receipt className="h-4 w-4" />}
            href="/purchases"
          />
          <KpiCard
            title="6. Payments Received"
            value={formatINRCompact(summary.paymentsReceived)}
            delta="Approved only"
            deltaTone="positive"
            subtitle="₹1.19 L pending"
            icon={<Wallet className="h-4 w-4" />}
            href="/payments"
          />
        </div>

        {/* Row 2: Profitability, Stock & Alerts (9 remaining metrics) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <KpiCard
            title="7. Total Expenses"
            value={formatINRCompact(summary.totalExpenses)}
            delta="+3.1% MoM"
            deltaTone="neutral"
            subtitle="Freight, BTL & ops"
            icon={<Receipt className="h-4 w-4" />}
            href="/expenses"
          />
          <KpiCard
            title="8. Gross Profit"
            value={formatINRCompact(summary.grossProfit)}
            delta={`${grossMarginPct}% GM`}
            deltaTone="positive"
            subtitle="Sales minus COGS"
            accent="green"
            icon={<IndianRupee className="h-4 w-4" />}
            href="/accounting"
          />
          <KpiCard
            title="9. Net Profit"
            value={formatINRCompact(summary.netProfit)}
            delta={`${netMarginPct}% Net`}
            deltaTone="positive"
            subtitle="Operating profit"
            accent="green"
            icon={<IndianRupee className="h-4 w-4" />}
            href="/accounting"
          />
          <KpiCard
            title="10. Raw Material Stock"
            value={formatINRCompact(summary.rawMaterialStock)}
            delta="Whole spices"
            deltaTone="neutral"
            subtitle="1,850 kg chilli + more"
            icon={<Factory className="h-4 w-4" />}
            href="/inventory"
          />
          <KpiCard
            title="11. Finished Goods Stock"
            value={formatINRCompact(summary.finishedGoodsStock)}
            delta="+ ₹3.66L pack"
            deltaTone="positive"
            subtitle="4 warehouses"
            icon={<PackageCheck className="h-4 w-4" />}
            href="/inventory"
          />
        </div>

        {/* Row 3: Governance & Risk Strip (Metrics 12, 13, 14, 15) */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="12. Low-Stock Alerts"
            value={`${LOW_STOCK_ALERTS_DATA.length} SKUs`}
            delta="Reorder now"
            deltaTone="negative"
            subtitle="Mirch 500g, BOPP 100g..."
            accent="spice"
            icon={<AlertTriangle className="h-4 w-4" />}
            href="/inventory"
          />
          <KpiCard
            title="13. Near-Expiry Alerts"
            value={`${NEAR_EXPIRY_ALERTS_DATA.length} Batches`}
            delta="< 90 days FEFO"
            deltaTone="negative"
            subtitle="Chicken & Turmeric"
            accent="spice"
            icon={<Clock className="h-4 w-4" />}
            href="/inventory"
          />
          <KpiCard
            title="14. Pending Approvals"
            value={`${pendingApprovals.length} Open`}
            delta="Action required"
            deltaTone="neutral"
            subtitle="Fin, Comm & Ops queues"
            accent="spice"
            icon={<CheckSquare className="h-4 w-4" />}
            href="/approvals"
          />
          <KpiCard
            title="15. GST Filing Status"
            value="GSTR-3B Review"
            delta={`${GST_FILING_STATUS_DATA.gstr2bMatchPct}% 2B Match`}
            deltaTone="positive"
            subtitle="Due 20/01/2027"
            accent="green"
            icon={<Landmark className="h-4 w-4" />}
            href="/accounting"
          />
        </div>
      </section>

      {/* Section 2: Interactive Financial & Revenue Charts */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Financial Performance Analytics</CardTitle>
                <CardDescription>
                  Click any data point or switch tabs to compare Sales vs. Purchases, Monthly Revenue, and P&L
                </CardDescription>
              </div>
              <Badge variant="outline">FY 2026–27 (Apr–Dec)</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="sales-purchases">
              <TabsList>
                <TabsTrigger value="sales-purchases">Sales vs. Purchases</TabsTrigger>
                <TabsTrigger value="monthly-revenue">Monthly Revenue</TabsTrigger>
                <TabsTrigger value="pnl">Profit & Loss</TabsTrigger>
              </TabsList>

              <TabsContent value="sales-purchases">
                <SalesVsPurchasesChart
                  data={series}
                  onSelectPoint={(month) =>
                    notify(`Drill-Down: ${month}`, 'Opening Sales & Purchase comparison context.', 'info')
                  }
                />
                <div className="mt-2 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
                    <Link href="/sales">Drill into Sales <ArrowRight className="h-3.5 w-3.5" /></Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild className="text-xs text-spice-700">
                    <Link href="/purchases">Drill into Purchases <ArrowRight className="h-3.5 w-3.5" /></Link>
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="monthly-revenue">
                <MonthlyRevenueChart
                  data={series}
                  onSelectPoint={(month) =>
                    notify(`Month Selected: ${month}`, 'Revenue vs. approved collections trend.', 'info')
                  }
                />
              </TabsContent>

              <TabsContent value="pnl">
                <ProfitAndLossChart
                  data={series}
                  onSelectPoint={(month) =>
                    notify(`P&L Breakdown: ${month}`, 'Opening double-entry accounting workspace.', 'info')
                  }
                />
                <div className="mt-2 flex justify-end">
                  <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
                    <Link href="/accounting">Open Trial Balance & P&L <ArrowRight className="h-3.5 w-3.5" /></Link>
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Stock Distribution + Breakdown */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Stock Distribution</CardTitle>
                <CardDescription>Total ₹ 27.86 L across Raw, Finished & Packaging</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                <Link href="/inventory">Inventory</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <StockMixDonutChart
              data={STOCK_MIX_DATA}
              onSelectCategory={(cat) => {
                notify(`Stock Filter: ${cat}`, 'Navigating to Inventory Control.', 'info');
                router.push('/inventory');
              }}
            />
            <div className="space-y-2 border-t pt-3 text-xs">
              {STOCK_MIX_DATA.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-mono font-semibold">{formatINR(item.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Products, Employee & Distributor Performance Charts */}
      <section className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Top-Selling Products</CardTitle>
                <CardDescription>Dec 2026 revenue by spice SKU</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary">
                <Link href="/products">Catalog</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <TopProductsChart
              data={TOP_SELLING_PRODUCTS_DATA}
              onSelectSku={(name) => {
                notify(`SKU Drill-Down: ${name}`, 'Opening Products & Price Lists.', 'info');
                router.push('/products');
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Employee Performance</CardTitle>
                <CardDescription>Achieved vs. Target & Collections</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary">
                <Link href="/hr">HR & Targets</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <EmployeePerformanceChart
              data={EMPLOYEE_PERFORMANCE_DATA}
              onSelectEmployee={(name) => {
                notify(`Employee Drill-Down: ${name}`, 'Opening People & Targets.', 'info');
                router.push('/hr');
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Distributor Performance</CardTitle>
                <CardDescription>Monthly lift vs. outstanding balance</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary">
                <Link href="/distribution">Network</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DistributorPerformanceChart
              data={DISTRIBUTOR_PERFORMANCE_DATA}
              onSelectDistributor={(name) => {
                notify(`Partner Drill-Down: ${name}`, 'Opening Distribution Hierarchy.', 'info');
                router.push('/distribution');
              }}
            />
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Operational Alerts, Approvals & GST Compliance */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Low-Stock & Near-Expiry Alerts */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Boxes className="h-4 w-4 text-spice-600" />
                Inventory Risk Alerts
              </CardTitle>
              <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                <Link href="/inventory">View All</Link>
              </Button>
            </div>
            <CardDescription>Low-stock SKUs & FEFO near-expiry batches</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-spice-700">
                Low Stock ({LOW_STOCK_ALERTS_DATA.length})
              </p>
              {LOW_STOCK_ALERTS_DATA.map((item) => (
                <Link
                  key={item.id}
                  href="/inventory"
                  className="flex items-center justify-between rounded-lg border border-orange-200/80 bg-spice-50/50 px-3 py-2 hover:bg-spice-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">{item.warehouse}</p>
                  </div>
                  <span className="font-mono font-semibold text-spice-700 shrink-0 ml-2">
                    {formatNumberIN(item.onHand)} / {formatNumberIN(item.reorderPoint)}
                  </span>
                </Link>
              ))}
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                Near Expiry ({NEAR_EXPIRY_ALERTS_DATA.length})
              </p>
              {NEAR_EXPIRY_ALERTS_DATA.map((b) => (
                <Link
                  key={b.id}
                  href="/inventory"
                  className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 hover:bg-amber-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {b.name} ({b.batchNo})
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Exp: {formatDateIN(b.expiryDate)} · {b.daysLeft}d left
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold shrink-0 ml-2">
                    {formatNumberIN(b.qty)} u
                  </span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-primary" />
                  Pending Approvals Queue
                </CardTitle>
                <CardDescription>Maker-checker governance across modules</CardDescription>
              </div>
              <Badge variant="spice">{pendingApprovals.length} Open</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 flex-1">
            {approvals.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border bg-slate-50/70 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold">{item.refCode}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.entityType} · {item.amountOrImpact}
                  </p>
                </div>
                {item.status === 'submitted' && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 text-xs"
                    onClick={() => onQuickApprove(item.id)}
                  >
                    Quick Approve
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" asChild className="w-full justify-between text-primary">
              <Link href="/approvals">
                <span>Open All {approvals.length} Approvals & Policy Matrix</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* GST Filing Status */}
        <Card className="lg:col-span-3 flex flex-col justify-between border-forest-100 bg-gradient-to-b from-forest-900 to-forest-950 text-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Landmark className="h-5 w-5 text-spice-500" />
              <Badge className="bg-white/15 text-white border-0 text-[10px]">INDIAN GST</Badge>
            </div>
            <CardTitle className="text-white pt-2">GST Filing Status</CardTitle>
            <CardDescription className="text-forest-100/80">
              {GST_FILING_STATUS_DATA.periodLabel} · {GST_FILING_STATUS_DATA.gstr3bStatus}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5 rounded-lg bg-white/10 p-3">
              <div className="flex justify-between">
                <span className="text-forest-100/80">GSTR-1:</span>
                <span className="font-semibold">{GST_FILING_STATUS_DATA.gstr1Status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-forest-100/80">Output Tax:</span>
                <span className="font-mono font-semibold">{formatINRCompact(GST_FILING_STATUS_DATA.outputGst)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-forest-100/80">Input ITC:</span>
                <span className="font-mono font-semibold">{formatINRCompact(GST_FILING_STATUS_DATA.inputItc)}</span>
              </div>
              <div className="flex justify-between border-t border-white/15 pt-1.5">
                <span className="text-forest-100/80">Net Est. Liability:</span>
                <span className="font-mono font-bold text-spice-500">
                  {formatINRCompact(GST_FILING_STATUS_DATA.netPayableEstimate)}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-forest-100/80">GSTR-2B Match ({GST_FILING_STATUS_DATA.gstr2bExceptions} exceptions)</span>
                <span className="font-semibold">{GST_FILING_STATUS_DATA.gstr2bMatchPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div className="h-full w-[82%] rounded-full bg-spice-500" />
              </div>
            </div>

            <div className="grid gap-2 pt-1">
              <Button variant="spice" size="sm" asChild className="w-full">
                <Link href="/accounting">Open GST Reconciliation</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="w-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/ca-portal">Open Restricted CA Portal</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 5: Recent Posted Invoices Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Sales Orders & GST Tax Invoices</CardTitle>
            <CardDescription>
              Indian currency (₹) & DD/MM/YYYY formatting · Click View All to drill into Order-to-Cash
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/sales">View All Orders</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-y bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Invoice / Order</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Party & Channel</th>
                  <th className="px-4 py-2.5 text-right">Grand Total</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {SALES_ORDERS_DATA.slice(0, 5).map((row) => (
                  <tr key={row.id} className="hover:bg-forest-50/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {row.invoiceNo !== '—' ? row.invoiceNo : row.orderNo}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">{formatDateIN(row.date)}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold">{row.customer}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {row.channel} · {row.territory}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatINR(row.grandTotal)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.paymentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
