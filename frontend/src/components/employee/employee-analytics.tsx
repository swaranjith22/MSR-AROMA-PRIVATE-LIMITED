'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FILTER_OPTIONS } from '@/data/mock-dashboard-data';
import { formatINR, formatNumberIN } from '@/lib/formatters';
import {
  EmployeeMonthlyHistoryPoint,
  EmployeeSkuSaleRecord,
  SpicePackSize,
} from '@/types/erp';

const PACK_SIZES: (SpicePackSize | 'All')[] = ['All', '50g', '100g', '200g', '500g', '1kg'];

export function EmployeeAnalyticsSection({
  salesTrend,
  productWiseSales,
  monthlyHistory,
  skuSales,
  productFilter,
  packFilter,
  onProductFilterChange,
  onPackFilterChange,
}: {
  salesTrend: { period: string; sales: number; collections: number }[];
  productWiseSales: { product: string; netSales: number; packets: number; weightKg: number }[];
  monthlyHistory: EmployeeMonthlyHistoryPoint[];
  skuSales: EmployeeSkuSaleRecord[];
  productFilter: string;
  packFilter: SpicePackSize | 'All';
  onProductFilterChange: (v: string) => void;
  onPackFilterChange: (v: SpicePackSize | 'All') => void;
}) {
  const totalPackets = skuSales.reduce((acc, r) => acc + r.packetsSold, 0);
  const totalKg = skuSales.reduce((acc, r) => acc + r.weightKg, 0);
  const totalGross = skuSales.reduce((acc, r) => acc + r.salesAmount, 0);
  const totalReturns = skuSales.reduce((acc, r) => acc + r.returnsAmount, 0);
  const totalNet = skuSales.reduce((acc, r) => acc + r.netSales, 0);

  return (
    <div className="space-y-5">
      {/* Row 1: Personal Sales Trend + Sales vs Collections */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Personal Sales Trend</CardTitle>
            <CardDescription>Approved billing cadence in the selected period</CardDescription>
          </CardHeader>
          <CardContent>
            {salesTrend.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted-foreground">
                No approved sales or collections in this date range.
              </p>
            ) : (
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="empSalesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#065F46" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#065F46" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                      tick={{ fontSize: 11, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                    />
                    <Tooltip
                      formatter={(v: number, name: string) => [formatINR(v), name]}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Approved Sales"
                      stroke="#065F46"
                      strokeWidth={2.2}
                      fill="url(#empSalesGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Sales vs Collections</CardTitle>
            <CardDescription>Approved billing compared with reconciled collections</CardDescription>
          </CardHeader>
          <CardContent>
            {salesTrend.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted-foreground">
                No transactions in selected range.
              </p>
            ) : (
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                      tick={{ fontSize: 11, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                    />
                    <Tooltip
                      formatter={(v: number, name: string) => [formatINR(v), name]}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="sales" name="Approved Sales" fill="#065F46" radius={[4, 4, 0, 0]} barSize={16} />
                    <Bar dataKey="collections" name="Approved Collections" fill="#10B981" radius={[4, 4, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Row 2: Product-wise Sales + Monthly Target Comparison */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Product-wise Sales</CardTitle>
            <CardDescription>Personal net revenue by spice category</CardDescription>
          </CardHeader>
          <CardContent>
            {productWiseSales.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted-foreground">
                No SKU dispatch records in this date window.
              </p>
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={productWiseSales}
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} strokeOpacity={0.6} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                      tick={{ fontSize: 11, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="product"
                      width={118}
                      tick={{ fontSize: 11, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: number, _n: string, p: { payload?: { packets?: number; weightKg?: number } }) => [
                        `${formatINR(v)} · ${formatNumberIN(p?.payload?.packets ?? 0)} pkts (${formatNumberIN(p?.payload?.weightKg ?? 0, 1)} kg)`,
                        'Net Sales',
                      ]}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                    />
                    <Bar dataKey="netSales" fill="#065F46" radius={[0, 4, 4, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Monthly Target Comparison</CardTitle>
            <CardDescription>Assigned quota vs. achieved approved sales (Jul–Dec 2026)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyHistory} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 11, fill: '#667085' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    formatter={(v: number, name: string) => [formatINR(v), name]}
                    contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="target" name="Monthly Target" fill="#D4A853" radius={[4, 4, 0, 0]} barSize={16} />
                  <Bar dataKey="approvedSales" name="Approved Sales" fill="#065F46" radius={[4, 4, 0, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* SKU-wise Sales Analysis Table */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <CardTitle>SKU-wise Sales Analysis</CardTitle>
            <CardDescription>
              Packet & kg breakdown across your territory sales (filter by spice & pack size)
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={productFilter} onValueChange={onProductFilterChange}>
              <SelectTrigger className="w-[165px]" aria-label="Filter SKU by product">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.products.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={packFilter}
              onValueChange={(v) => onPackFilterChange(v as SpicePackSize | 'All')}
            >
              <SelectTrigger className="w-[130px]" aria-label="Filter SKU by pack size">
                <SelectValue placeholder="Pack Size" />
              </SelectTrigger>
              <SelectContent>
                {PACK_SIZES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === 'All' ? 'All Pack Sizes' : s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {skuSales.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              No SKU sales records match this Product / Pack Size filter for the selected period.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5">Product Name</th>
                    <th className="px-4 py-2.5">Pack Size</th>
                    <th className="px-4 py-2.5 text-right">Quantity Sold</th>
                    <th className="px-4 py-2.5 text-right">Sales Amount</th>
                    <th className="px-4 py-2.5 text-right">Returns</th>
                    <th className="px-4 py-2.5 text-right">Net Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {skuSales.map((row) => (
                    <tr key={row.id} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-foreground">{row.product}</td>
                      <td className="px-4 py-2.5">
                        <span className="rounded border bg-secondary px-2 py-0.5 text-[11px] font-medium">
                          {row.packSize}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {formatNumberIN(row.packetsSold)} pkts
                        </span>{' '}
                        <span className="text-[11px]">({formatNumberIN(row.weightKg, 1)} kg)</span>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                        {formatINR(row.salesAmount)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-red-600 dark:text-red-400">
                        {row.returnsAmount > 0 ? `- ${formatINR(row.returnsAmount)}` : '₹0'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-primary">
                        {formatINR(row.netSales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-secondary/50 font-semibold text-xs">
                    <td className="px-4 py-2.5" colSpan={2}>
                      Total ({skuSales.length} SKU lines)
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatNumberIN(totalPackets)} pkts ({formatNumberIN(totalKg, 1)} kg)
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(totalGross)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-red-600 dark:text-red-400">
                      {totalReturns > 0 ? `- ${formatINR(totalReturns)}` : '₹0'}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-primary">
                      {formatINR(totalNet)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
