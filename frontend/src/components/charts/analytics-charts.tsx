'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import {
  CollectionBreakdownPoint,
  EmployeePerformanceRow,
  InventoryOverviewData,
  ProductSalesPoint,
  RegionalPerformanceRow,
  RevenueSeriesPoint,
} from '@/types/erp';
import { formatDateIN, formatINR, formatINRCompact, formatNumberIN } from '@/lib/formatters';
import { cn } from '@/lib/utils';

function formatChartCurrencyTooltip(value: number): string {
  return Math.abs(value) >= 100_000
    ? `${formatINRCompact(value)} (${formatINR(value)})`
    : formatINR(value);
}

export function RevenueOverviewCard({
  series,
}: {
  series: {
    daily: RevenueSeriesPoint[];
    weekly: RevenueSeriesPoint[];
    monthly: RevenueSeriesPoint[];
  };
}) {
  const [granularity, setGranularity] = React.useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const data = series[granularity];

  return (
    <Card className="lg:col-span-8">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle>Revenue Overview</CardTitle>
          <CardDescription>
            Revenue, Collections & Operating Expenses ({granularity} breakdown)
          </CardDescription>
        </div>
        <Tabs value={granularity} onValueChange={(v) => setGranularity(v as typeof granularity)}>
          <TabsList>
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#065F46" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#065F46" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.16} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                tick={{ fontSize: 11, fill: '#667085' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatChartCurrencyTooltip(value), name]}
                contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#065F46" strokeWidth={2.2} fill="url(#revFill)" />
              <Area type="monotone" dataKey="collections" name="Collections" stroke="#10B981" strokeWidth={2} fill="url(#colFill)" />
              <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#D4A853" strokeWidth={1.8} fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function CollectionOverviewCard({ data }: { data: CollectionBreakdownPoint[] }) {
  const total = data.reduce((acc, d) => acc + d.amount, 0);

  return (
    <Card className="lg:col-span-4 flex flex-col justify-between">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Collection Overview</CardTitle>
            <CardDescription>Received vs. Pending & Overdue</CardDescription>
          </div>
          <Link href="/receive-payments" className="text-xs font-medium text-primary hover:underline">
            Details
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="amount"
                nameKey="bucket"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.bucket} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number, name: string) => [formatChartCurrencyTooltip(v), name]}
                contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-2 border-t pt-3 text-xs">
          {data.map((item) => {
            const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
            const isOverdue = item.bucket === 'Overdue';
            return (
              <div key={item.bucket} className="flex items-center justify-between">
                <span
                  className={cn(
                    'flex items-center gap-2',
                    isOverdue ? 'font-semibold text-red-600 dark:text-red-400' : 'text-muted-foreground'
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                  {item.bucket} ({item.count})
                  {isOverdue && <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />}
                </span>
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    isOverdue ? 'text-red-600 dark:text-red-400' : 'text-foreground'
                  )}
                >
                  <CurrencyDisplay amount={item.amount} compact /> · {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function SalesByProductCard({ data }: { data: ProductSalesPoint[] }) {
  return (
    <Card className="lg:col-span-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Sales by Product</CardTitle>
            <CardDescription>Spice portfolio revenue in kg & packet volume</CardDescription>
          </div>
          <Link href="/products" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            Products <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} strokeOpacity={0.6} />
              <XAxis
                type="number"
                tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                tick={{ fontSize: 11, fill: '#667085' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="product"
                width={122}
                tick={{ fontSize: 11, fill: '#667085' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number, _name: string, p: { payload?: ProductSalesPoint }) => [
                  `${formatChartCurrencyTooltip(value)} · ${formatNumberIN(p?.payload?.unitsKg ?? 0)} kg / ${formatNumberIN(p?.payload?.packets ?? 0)} pkts`,
                  'Revenue',
                ]}
                contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
              />
              <Bar dataKey="revenue" fill="#065F46" radius={[0, 4, 4, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function RegionalPerformanceCard({ data }: { data: RegionalPerformanceRow[] }) {
  return (
    <Card className="lg:col-span-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Regional Performance</CardTitle>
            <CardDescription>Sales, payments, outstanding & overdue balances by state</CardDescription>
          </div>
          <Link href="/dealers" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            Dealers <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-[155px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
              <XAxis dataKey="state" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                tick={{ fontSize: 11, fill: '#667085' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatChartCurrencyTooltip(value), name]}
                contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
              />
              <Bar dataKey="sales" name="Sales" fill="#065F46" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="payments" name="Payments" fill="#10B981" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="outstanding" name="Outstanding" fill="#D4A853" radius={[4, 4, 0, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto border-t pt-2">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-1.5">State</th>
                <th className="py-1.5 text-right">Dealers</th>
                <th className="py-1.5 text-right">Sales</th>
                <th className="py-1.5 text-right">Payments</th>
                <th className="py-1.5 text-right">Outstanding (Overdue)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.map((row) => (
                <tr key={row.state}>
                  <td className="py-1.5 font-medium text-foreground">{row.state}</td>
                  <td className="py-1.5 text-right tabular-nums text-muted-foreground">{row.dealerCount}</td>
                  <td className="py-1.5 text-right font-semibold tabular-nums">
                    <CurrencyDisplay amount={row.sales} compact />
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-status-success">
                    <CurrencyDisplay amount={row.payments} compact />
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    <span className="font-medium text-foreground">
                      <CurrencyDisplay amount={row.outstanding} compact />
                    </span>{' '}
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                      (<AlertTriangle className="h-3 w-3 inline" />
                      <CurrencyDisplay amount={row.overdueAmount} compact />)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function EmployeePerformanceCard({ data }: { data: EmployeePerformanceRow[] }) {
  return (
    <Card className="lg:col-span-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Employee Performance</CardTitle>
            <CardDescription>Sales executive targets & achievement progress</CardDescription>
          </div>
          <Link href="/performance" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            All Staff <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No employees match the active state/employee filter.
          </p>
        ) : (
          <div className="space-y-3">
            {data.map((emp) => {
              const barWidth = Math.min(100, emp.achievementPct);
              const metTarget = emp.achievementPct >= 100;
              return (
                <div key={emp.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-foreground">{emp.name}</span>
                      <span className="ml-2 text-[11px] text-muted-foreground">
                        {emp.district}, {emp.state}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-muted-foreground">
                        <CurrencyDisplay amount={emp.achieved} compact /> /{' '}
                        <CurrencyDisplay amount={emp.target} compact />
                      </span>
                      <span
                        className={cn(
                          'font-semibold',
                          metTarget ? 'text-status-success' : 'text-status-warning'
                        )}
                      >
                        {emp.achievementPct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        metTarget ? 'bg-primary' : 'bg-gold'
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function InventoryOverviewCard({ data }: { data: InventoryOverviewData }) {
  return (
    <Card className="lg:col-span-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Inventory Overview</CardTitle>
            <CardDescription>
              Raw materials, finished goods, packaging, low-stock (kg & packets) & near-expiry batches
            </CardDescription>
          </div>
          <Link href="/inventory" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            Inventory <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="mix">
          <TabsList>
            <TabsTrigger value="mix">Stock Mix</TabsTrigger>
            <TabsTrigger value="low">Low Stock ({data.lowStockItems.length})</TabsTrigger>
            <TabsTrigger value="expiry">Near Expiry ({data.expiringBatches.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="mix">
            <div className="grid items-center gap-4 sm:grid-cols-2 pt-1">
              <div className="h-[180px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.breakdown}
                      dataKey="value"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                    >
                      {data.breakdown.map((b) => (
                        <Cell key={b.category} fill={b.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number, name: string) => [formatChartCurrencyTooltip(v), name]}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 text-xs">
                {data.breakdown.map((b) => (
                  <div key={b.category} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: b.color }} />
                      {b.category}
                    </span>
                    <span className="font-semibold tabular-nums">
                      <CurrencyDisplay amount={b.value} compact />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="low">
            <div className="divide-y text-xs">
              {data.lowStockItems.map((item) => (
                <div key={item.sku} className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-semibold text-foreground">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.warehouse} · {item.secondaryQtyLabel}
                    </p>
                  </div>
                  <span className="font-semibold text-status-warning tabular-nums whitespace-nowrap">
                    {formatNumberIN(item.onHand)} / {formatNumberIN(item.reorder)} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="expiry">
            <div className="divide-y text-xs">
              {data.expiringBatches.map((b) => (
                <div key={b.batchNo} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-semibold text-foreground">
                      {b.product} · {b.batchNo}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {b.warehouse} · Exp {formatDateIN(b.expiryDate)}
                    </p>
                  </div>
                  <span className="font-semibold text-red-600 dark:text-red-400 tabular-nums">
                    {b.daysLeft}d left
                  </span>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
