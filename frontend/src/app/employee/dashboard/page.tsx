'use client';

import * as React from 'react';
import Link from 'next/link';
import {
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
import { ApiEmployeeMySummary, employeesApi } from '@/services/employees-api';

const DATE_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'financial_year', label: 'Financial Year' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
] as const;

export default function EmployeeDashboardPage() {
  const [datePreset, setDatePreset] = React.useState<string>('this_month');
  const [fromDate, setFromDate] = React.useState(() => new Date().toISOString().slice(0, 8) + '01');
  const [toDate, setToDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = React.useState('');
  const [summary, setSummary] = React.useState<ApiEmployeeMySummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await employeesApi.mySummary({
        datePreset,
        ...(datePreset === 'custom' ? { fromDate, toDate } : {}),
      });
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [datePreset, fromDate, toDate]);

  React.useEffect(() => { void load(); }, [load]);

  if (loading) {
    return <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading personal territory performance…</CardContent></Card>;
  }
  if (error || !summary) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-destructive">
          {error || 'Dashboard summary unavailable.'}
        </CardContent>
      </Card>
    );
  }

  const { employee, kpis, skuPerformance, submissions } = summary;
  const filteredSubmissions = submissions.filter((s) =>
    `${s.number} ${s.dealerName} ${s.type}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono">{employee.employeeId}</Badge>
            <Badge variant="secondary">{employee.territory || 'Assigned Territory'}</Badge>
          </div>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">
            Welcome back, {employee.name}
          </h1>
          <p className="text-xs text-muted-foreground">
            Server-scoped performance across {kpis.totalDealers} assigned dealer(s).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild><Link href="/sales-invoices/new"><Plus className="h-4 w-4" />New Invoice</Link></Button>
          <Button variant="outline" asChild><Link href="/payments/new"><HandCoins className="h-4 w-4" />Submit Payment</Link></Button>
          <Button variant="outline" asChild><Link href="/sales-returns"><RotateCcw className="h-4 w-4" />Sales Return</Link></Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={datePreset} onValueChange={setDatePreset}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            {DATE_PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
        {datePreset === 'custom' && (
          <>
            <Input className="w-40" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Input className="w-40" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Approved Sales</span><CheckCircle2 className="h-4 w-4 text-emerald-600" /></div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(kpis.approvedSalesPaise)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Pending Bills</span><Clock className="h-4 w-4 text-amber-600" /></div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(kpis.pendingBillsPaise)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Approved Collections</span><HandCoins className="h-4 w-4 text-emerald-600" /></div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(kpis.approvedCollectionsPaise)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Dealer Outstanding</span><CreditCard className="h-4 w-4 text-primary" /></div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{formatPaiseStringINR(kpis.dealerOutstandingPaise)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4"><p className="text-xs text-muted-foreground">Pending Collections</p><p className="mt-1 text-lg font-bold tabular-nums">{formatPaiseStringINR(kpis.pendingCollectionsPaise)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Approved Returns</p><p className="mt-1 text-lg font-bold tabular-nums">{formatPaiseStringINR(kpis.salesReturnsPaise)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><Users className="h-3.5 w-3.5" />Assigned Dealers</p><p className="mt-1 text-lg font-bold">{kpis.totalDealers}</p></Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Monthly Target ({employee.metrics.yearMonth})</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{kpis.achievementPercent}%</p>
          <p className="text-[11px] text-muted-foreground">{formatPaiseStringINR(kpis.monthlyAchievedPaise)} / {formatPaiseStringINR(kpis.monthlyTargetPaise)}</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">SKU-wise Approved Sales</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-xs">
              <thead className="bg-muted/40"><tr>{['SKU', 'Product', 'Pack', 'Qty', 'Net Sales'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {skuPerformance.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">No approved SKU sales in selected period.</td></tr>
                ) : skuPerformance.map((row) => (
                  <tr key={row.skuId} className="border-t">
                    <td className="px-3 py-2 font-mono">{row.skuCode}</td>
                    <td className="px-3 py-2">{row.productName}</td>
                    <td className="px-3 py-2">{row.packSize}</td>
                    <td className="px-3 py-2 tabular-nums">{row.quantity}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(row.netSalesPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2"><ReceiptText className="h-4 w-4" />Recent Submissions</CardTitle>
              <Input className="h-8 max-w-52 text-xs" placeholder="Filter entries" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-xs">
              <thead className="bg-muted/40"><tr>{['Date', 'Number', 'Type', 'Dealer', 'Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {filteredSubmissions.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">No transactions in selected period.</td></tr>
                ) : filteredSubmissions.slice(0, 20).map((s) => (
                  <tr key={`${s.type}-${s.id}`} className="border-t">
                    <td className="px-3 py-2">{new Date(s.date).toLocaleDateString('en-IN')}</td>
                    <td className="px-3 py-2 font-mono">{s.number}</td>
                    <td className="px-3 py-2">{s.type}</td>
                    <td className="px-3 py-2">{s.dealerName}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(s.amountPaise)}</td>
                    <td className="px-3 py-2"><Badge variant="outline">{s.status.replaceAll('_', ' ')}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
