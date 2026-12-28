'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  CreditCard,
  HandCoins,
  IndianRupee,
  RotateCcw,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiDashboardSummary, dashboardApi } from '@/services/dashboard-api';
import { useErpStore } from '@/store/use-erp-store';

const DATE_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'financial_year', label: 'Financial Year' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
] as const;

export default function BusinessDashboardPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const financialYear = useErpStore((s) => s.financialYear);

  const [datePreset, setDatePreset] = React.useState('this_month');
  const [fromDate, setFromDate] = React.useState(() => new Date().toISOString().slice(0, 8) + '01');
  const [toDate, setToDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [stateFilter, setStateFilter] = React.useState('All States');
  const [districtFilter, setDistrictFilter] = React.useState('All Districts');
  const [employeeId, setEmployeeId] = React.useState('ALL');
  const [dealerId, setDealerId] = React.useState('ALL');
  const [productId, setProductId] = React.useState('ALL');
  const [warehouseId, setWarehouseId] = React.useState('ALL');

  const [data, setData] = React.useState<ApiDashboardSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.summary({
        datePreset,
        ...(datePreset === 'custom' ? { fromDate, toDate } : {}),
        financialYear,
        state: stateFilter,
        district: districtFilter,
        employeeId,
        dealerId,
        productId,
        warehouseId,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dashboard metrics could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [datePreset, dealerId, districtFilter, employeeId, financialYear, fromDate, productId, stateFilter, toDate, warehouseId]);

  React.useEffect(() => { void load(); }, [load]);

  const resetFilters = () => {
    setDatePreset('this_month');
    setStateFilter('All States');
    setDistrictFilter('All Districts');
    setEmployeeId('ALL');
    setDealerId('ALL');
    setProductId('ALL');
    setWarehouseId('ALL');
  };

  const trendChartData = (data?.revenueTrend ?? []).map((row) => ({
    date: row.date,
    Sales: Number(BigInt(row.salesPaise)) / 100,
    Collections: Number(BigInt(row.collectionsPaise)) / 100,
    Returns: Number(BigInt(row.returnsPaise)) / 100,
  }));

  const productChartData = (data?.productPerformance ?? []).slice(0, 8).map((row) => ({
    name: row.productName,
    Revenue: Number(BigInt(row.revenuePaise)) / 100,
    Quantity: Number(row.quantity),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">LIVE POSTGRESQL DASHBOARD · {financialYear}</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Business Overview</h1>
          <p className="text-xs text-muted-foreground">
            Welcome back, <strong>{currentUser?.name ?? 'User'}</strong> ({currentUser?.roleLabel ?? currentUser?.role}) — all metrics reconciled from posted PostgreSQL records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild><Link href="/sales-invoices/new">New Invoice</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/payments/new">Receive Payment</Link></Button>
          <Button size="sm" variant="outline" onClick={resetFilters}><RotateCcw className="h-3.5 w-3.5" />Reset Filters</Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <Select value={datePreset} onValueChange={setDatePreset}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {DATE_PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All States">All States</SelectItem>
              {(data?.filterOptions.states ?? []).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={districtFilter} onValueChange={setDistrictFilter}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All Districts">All Districts</SelectItem>
              {(data?.filterOptions.districts ?? []).map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={employeeId} onValueChange={setEmployeeId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Employees</SelectItem>
              {(data?.filterOptions.employees ?? []).map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={dealerId} onValueChange={setDealerId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Dealers</SelectItem>
              {(data?.filterOptions.dealers ?? []).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Products</SelectItem>
              {(data?.filterOptions.products ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={warehouseId} onValueChange={setWarehouseId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Warehouses</SelectItem>
              {(data?.filterOptions.warehouses ?? []).map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
            </SelectContent>
          </Select>

          {datePreset === 'custom' && (
            <div className="sm:col-span-2 flex gap-2">
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="From date" />
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="To date" />
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">Aggregating PostgreSQL records…</CardContent></Card>
      ) : data && (
        <>
          {/* Primary Sales & Finance KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Total Billed (Period)</span><IndianRupee className="h-4 w-4 text-primary" /></div>
              <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(data.kpis.totalBilledPaise)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Today: {formatPaiseStringINR(data.kpis.dailySalesPaise)} · Month: {formatPaiseStringINR(data.kpis.monthlySalesPaise)}</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Approved Collections</span><HandCoins className="h-4 w-4 text-emerald-600" /></div>
              <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(data.kpis.approvedCollectionsPaise)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">FY Total Sales: {formatPaiseStringINR(data.kpis.yearlySalesPaise)}</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Outstanding Balance</span><CreditCard className="h-4 w-4 text-amber-600" /></div>
              <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(data.kpis.outstandingBalancePaise)}</p>
              <p className={`mt-1 text-[11px] ${BigInt(data.kpis.overdueBalancePaise) > 0n ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                Overdue: {formatPaiseStringINR(data.kpis.overdueBalancePaise)}
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Pending Approvals</span><Clock className="h-4 w-4 text-amber-600" /></div>
              <p className="mt-2 text-2xl font-bold tabular-nums">{data.kpis.pendingApprovalsCount}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Bills: {data.kpis.pendingInvoicesCount} · Payments: {data.kpis.pendingPaymentsCount} · Returns: {data.kpis.pendingReturnsCount}
              </p>
            </Card>
          </div>

          {/* Secondary Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <Card className="p-3"><p className="text-xs text-muted-foreground">Sales Returns</p><p className="mt-1 text-base font-bold tabular-nums">{formatPaiseStringINR(data.kpis.salesReturnsPaise)}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground">Discounts Given</p><p className="mt-1 text-base font-bold tabular-nums">{formatPaiseStringINR(data.kpis.discountsGivenPaise)}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground flex items-center gap-1"><Users className="h-3.5 w-3.5" />Active Dealers / Staff</p><p className="mt-1 text-base font-bold tabular-nums">{data.kpis.totalDealers} / {data.kpis.totalEmployees}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground flex items-center gap-1"><Boxes className="h-3.5 w-3.5" />Available Stock</p><p className="mt-1 text-base font-bold tabular-nums">{data.kpis.inventoryQuantity}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground">Inventory Value</p><p className="mt-1 text-base font-bold tabular-nums">{formatPaiseStringINR(data.kpis.inventoryValuePaise)}</p></Card>
            <Card className="p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-amber-600" />Stock Alerts</p>
              <p className="mt-1 text-base font-bold tabular-nums">{data.kpis.lowStockCount} Low · {data.kpis.nearExpiryCount} Exp</p>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Sales & Collections Trend (₹)</CardTitle></CardHeader>
              <CardContent className="h-72">
                {trendChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No posted transactions in the selected period.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Sales" stroke="#065F46" strokeWidth={2} />
                      <Line type="monotone" dataKey="Collections" stroke="#10B981" strokeWidth={2} />
                      <Line type="monotone" dataKey="Returns" stroke="#D97706" strokeWidth={1.5} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Product-wise Approved Sales (₹)</CardTitle></CardHeader>
              <CardContent className="h-72">
                {productChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No approved product sales recorded yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="Revenue" fill="#065F46" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Regional & Employee Performance */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">State-wise Performance</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40"><tr>{['State', 'Dealers', 'Sales', 'Collections', 'Outstanding'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                  <tbody>
                    {data.statePerformance.length === 0 ? (
                      <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">No regional records found.</td></tr>
                    ) : data.statePerformance.map((st) => (
                      <tr key={st.state} className="border-t">
                        <td className="px-3 py-2 font-medium">{st.state}</td>
                        <td className="px-3 py-2 tabular-nums">{st.dealerCount}</td>
                        <td className="px-3 py-2 tabular-nums">{formatPaiseStringINR(st.salesPaise)}</td>
                        <td className="px-3 py-2 tabular-nums">{formatPaiseStringINR(st.collectionsPaise)}</td>
                        <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(st.outstandingPaise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Monthly Target Achievement ({data.targetAchievement.yearMonth})</CardTitle>
                  <Badge variant="outline">{data.targetAchievement.achievementPercent}%</Badge>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40"><tr>{['Employee', 'Target', 'Achieved', 'Collections', '%'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                  <tbody>
                    {data.employeePerformance.length === 0 ? (
                      <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">No employee performance records in scope.</td></tr>
                    ) : data.employeePerformance.map((emp) => (
                      <tr key={emp.employeeId} className="border-t">
                        <td className="px-3 py-2 font-medium">{emp.name}</td>
                        <td className="px-3 py-2 tabular-nums">{formatPaiseStringINR(emp.targetPaise)}</td>
                        <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(emp.achievedPaise)}</td>
                        <td className="px-3 py-2 tabular-nums">{formatPaiseStringINR(emp.collectionsPaise)}</td>
                        <td className="px-3 py-2 font-semibold tabular-nums">{emp.achievementPercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Recent Posted Transactions</CardTitle>
                <Button size="sm" variant="outline" asChild><Link href="/sales-invoices">View Invoices</Link></Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[720px] text-xs">
                <thead className="bg-muted/40"><tr>{['Date', 'Number', 'Type', 'Dealer', 'Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {data.recentTransactions.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No posted transactions found.</td></tr>
                  ) : data.recentTransactions.map((t) => (
                    <tr key={`${t.type}-${t.id}`} className="border-t">
                      <td className="px-3 py-2">{new Date(t.date).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-2 font-mono">{t.number}</td>
                      <td className="px-3 py-2">{t.type}</td>
                      <td className="px-3 py-2">{t.dealerName}</td>
                      <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(t.amountPaise)}</td>
                      <td className="px-3 py-2"><Badge variant="outline">{t.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
