'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  GitBranch,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateIN, formatNumberIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { buildDealerSkuAnalysis } from '@/services/dealer.service';
import {
  AccountLedgerRow,
  BaseDealerTxnKind,
  ComputedDealerFinancials,
  DealerLedgerSourceTxn,
  DealerRecord,
} from '@/types/dealers';
import { cn } from '@/lib/utils';

export function DealerOverviewTab({
  financials,
  allDealers,
  canRequestCreditLimit,
  onOpenCreditLimitModal,
}: {
  financials: ComputedDealerFinancials;
  allDealers: DealerRecord[];
  canRequestCreditLimit: boolean;
  onOpenCreditLimitModal: () => void;
}) {
  const { dealer } = financials;
  const parentSS = dealer.parentSuperStockistId
    ? allDealers.find((d) => d.id === dealer.parentSuperStockistId)
    : undefined;
  const parentDist = dealer.parentDistributorId
    ? allDealers.find((d) => d.id === dealer.parentDistributorId)
    : undefined;
  const childrenCount = allDealers.filter(
    (d) => d.parentDistributorId === dealer.id || d.parentSuperStockistId === dealer.id
  ).length;

  const skuSummary = React.useMemo(
    () => buildDealerSkuAnalysis(financials).slice(0, 5),
    [financials]
  );

  // Derive monthly sales & collection trend from dealer scale + live Dec 2026 actuals
  const decBilled = financials.totalBilledPaise / 100;
  const decPaid = financials.totalPaidPaise / 100;
  const baseScale = Math.max(decBilled, 18000);
  const trendData = [
    { month: 'Jul 26', sales: Math.round(baseScale * 0.74), collections: Math.round(baseScale * 0.71) },
    { month: 'Aug 26', sales: Math.round(baseScale * 0.81), collections: Math.round(baseScale * 0.78) },
    { month: 'Sep 26', sales: Math.round(baseScale * 0.88), collections: Math.round(baseScale * 0.84) },
    { month: 'Oct 26', sales: Math.round(baseScale * 0.94), collections: Math.round(baseScale * 0.91) },
    { month: 'Nov 26', sales: Math.round(baseScale * 0.89), collections: Math.round(baseScale * 0.86) },
    { month: 'Dec 26', sales: Math.round(decBilled), collections: Math.round(decPaid) },
  ];

  const barPct = Math.min(100, Math.max(0, financials.creditUtilizationPct));
  const isExceeded = financials.exceededByPaise > 0;

  return (
    <div className="space-y-5">
      {/* Credit Utilization Card */}
      <Card className={cn(isExceeded && 'border-red-300 dark:border-red-900')}>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">
                Credit Utilization ({financials.creditUtilizationPct.toFixed(1)}%)
              </span>
              <Badge
                variant={
                  financials.creditHealthStatus === 'Limit Exceeded'
                    ? 'danger'
                    : financials.creditHealthStatus === 'Approaching Limit'
                    ? 'warning'
                    : 'success'
                }
              >
                {financials.creditHealthStatus}
              </Badge>
              {financials.pendingCreditLimitRequest && (
                <Badge variant="info" className="text-[10px]">
                  Pending Request {financials.pendingCreditLimitRequest.requestId}:{' '}
                  {formatPaiseINR(financials.pendingCreditLimitRequest.requestedLimitPaise)}
                </Badge>
              )}
            </div>

            {canRequestCreditLimit && (
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onOpenCreditLimitModal}>
                <ShieldAlert className="h-3.5 w-3.5 text-primary" />
                Request Credit Limit Change
              </Button>
            )}
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                isExceeded
                  ? 'bg-red-600'
                  : financials.creditHealthStatus === 'Approaching Limit'
                  ? 'bg-amber-500'
                  : 'bg-primary'
              )}
              style={{ width: `${barPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
            <div>
              <span className="text-muted-foreground">Sanctioned Limit</span>
              <p className="font-semibold text-foreground">
                {formatPaiseINR(financials.effectiveCreditLimitPaise)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Official Outstanding</span>
              <p className="font-semibold text-foreground">
                {financials.outstandingPaise < 0
                  ? `Cr ${formatPaiseINR(Math.abs(financials.outstandingPaise))}`
                  : formatPaiseINR(financials.outstandingPaise)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Available Credit</span>
              <p
                className={cn(
                  'font-bold',
                  financials.availableCreditPaise < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-status-success'
                )}
              >
                {financials.availableCreditPaise < 0
                  ? `-${formatPaiseINR(Math.abs(financials.availableCreditPaise))} (Exceeded)`
                  : formatPaiseINR(financials.availableCreditPaise)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Payment Terms</span>
              <p className="font-semibold text-foreground">
                {dealer.paymentTerms} ({dealer.preferredPaymentMethod})
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Grid: Profile, Addresses, Distribution Hierarchy */}
      <div className="grid gap-4 lg:grid-cols-3 text-xs">
        <Card className="p-4 space-y-3">
          <h3 className="font-heading text-sm font-bold flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            Business & Assignment
          </h3>
          <div className="space-y-2 text-muted-foreground">
            <p>
              <strong className="text-foreground">Trade Name:</strong> {dealer.tradeName}
            </p>
            <p>
              <strong className="text-foreground">Contact Person:</strong> {dealer.contactPerson}
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary" />
              <span className="text-foreground tabular-nums">{dealer.mobile}</span>
              {dealer.alternateMobile ? ` / ${dealer.alternateMobile}` : ''}
            </p>
            <p>
              <strong className="text-foreground">Email:</strong> {dealer.email}
            </p>
            <p>
              <strong className="text-foreground">GST Status:</strong> {dealer.gstStatus}{' '}
              {dealer.gstin ? `(${dealer.gstin})` : ''}
            </p>
            <p>
              <strong className="text-foreground">Assigned Executive:</strong>{' '}
              {dealer.assignedEmployeeName} (Mgr: {dealer.assignedManagerName})
            </p>
            <p>
              <strong className="text-foreground">Price List:</strong> {dealer.defaultPriceList}
            </p>
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="font-heading text-sm font-bold flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Billing & Shipping Addresses
          </h3>
          <div className="space-y-3 text-muted-foreground">
            <div>
              <p className="text-[11px] font-semibold uppercase text-foreground">Billing Address</p>
              <p className="mt-0.5 leading-relaxed">
                {dealer.billingAddress}
                {dealer.landmark ? `, ${dealer.landmark}` : ''}, {dealer.city}, {dealer.district},{' '}
                {dealer.state} - {dealer.pincode}, {dealer.country}
              </p>
            </div>
            <div className="border-t pt-2.5">
              <p className="text-[11px] font-semibold uppercase text-foreground">Shipping Address</p>
              <p className="mt-0.5 leading-relaxed">
                {dealer.sameAsBilling
                  ? 'Same as billing address'
                  : `${dealer.shippingAddress}, ${dealer.city}, ${dealer.state} - ${dealer.pincode}`}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="font-heading text-sm font-bold flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-primary" />
            Distribution Hierarchy
          </h3>
          <div className="space-y-2 text-muted-foreground">
            <p>
              <strong className="text-foreground">Tier:</strong> {dealer.dealerType}
            </p>
            <p>
              <strong className="text-foreground">Territory:</strong> {dealer.territory}
            </p>
            <p>
              <strong className="text-foreground">Parent Super Stockist:</strong>{' '}
              {parentSS ? (
                <Link href={`/dealers/${parentSS.id}`} className="text-primary hover:underline">
                  {parentSS.businessName}
                </Link>
              ) : (
                'MSR AROMA PRIVATE LIMITED (Direct)'
              )}
            </p>
            {dealer.dealerType === 'Retailer' && (
              <p>
                <strong className="text-foreground">Parent Distributor:</strong>{' '}
                {parentDist ? (
                  <Link href={`/dealers/${parentDist.id}`} className="text-primary hover:underline">
                    {parentDist.businessName}
                  </Link>
                ) : (
                  'None'
                )}
              </p>
            )}
            <p>
              <strong className="text-foreground">Downstream Partners:</strong> {childrenCount}{' '}
              linked account(s)
            </p>
            <p>
              <strong className="text-foreground">Monthly Target:</strong>{' '}
              <span className="tabular-nums font-semibold text-foreground">
                {formatPaiseINR(dealer.monthlySalesTargetPaise)}
              </span>
            </p>
          </div>
        </Card>
      </div>

      {/* Charts Row: Sales & Collection Trends + Top Purchased Products */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle>Monthly Sales & Collection Trend</CardTitle>
            <CardDescription>6-month billing vs. collection cadence (₹)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} strokeOpacity={0.6} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                    tick={{ fontSize: 11, fill: '#667085' }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      `₹${new Intl.NumberFormat('en-IN').format(val)}`,
                      name === 'sales' ? 'Sales' : 'Collections',
                    ]}
                    contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="sales" name="sales" stroke="#065F46" fill="#065F46" fillOpacity={0.14} strokeWidth={2} />
                  <Area type="monotone" dataKey="collections" name="collections" stroke="#10B981" fill="#10B981" fillOpacity={0.1} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle>Top Purchased Products</CardTitle>
            <CardDescription>Derived from approved spice invoice lines</CardDescription>
          </CardHeader>
          <CardContent>
            {skuSummary.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted-foreground">
                No approved product purchases recorded yet.
              </p>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={skuSummary.map((s) => ({
                      label: `${s.productName} ${s.packSize}`,
                      value: s.totalSalesValuePaise / 100,
                    }))}
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} strokeOpacity={0.6} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                      tick={{ fontSize: 10, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={126}
                      tick={{ fontSize: 10, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: number) => [`₹${new Intl.NumberFormat('en-IN').format(v)}`, 'Sales']}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                    />
                    <Bar dataKey="value" fill="#065F46" radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function DealerAccountLedgerTab({
  financials,
  ledger,
  fyFilter,
  fromDate,
  toDate,
  txnType,
  employeeFilter,
  searchQuery,
  caApprovedOnly,
  onFyChange,
  onFromDateChange,
  onToDateChange,
  onTxnTypeChange,
  onEmployeeChange,
  onSearchChange,
  onPreviewPdf,
  onExportExcel,
}: {
  financials: ComputedDealerFinancials;
  ledger: {
    openingBroughtForwardPaise: number;
    rows: AccountLedgerRow[];
    totalDebitPaise: number;
    totalCreditPaise: number;
    closingBalancePaise: number;
  };
  fyFilter: string;
  fromDate: string;
  toDate: string;
  txnType: BaseDealerTxnKind | 'ALL';
  employeeFilter: string;
  searchQuery: string;
  caApprovedOnly: boolean;
  onFyChange: (v: string) => void;
  onFromDateChange: (v: string) => void;
  onToDateChange: (v: string) => void;
  onTxnTypeChange: (v: BaseDealerTxnKind | 'ALL') => void;
  onEmployeeChange: (v: string) => void;
  onSearchChange: (v: string) => void;
  onPreviewPdf: () => void;
  onExportExcel: () => void;
}) {
  const [inspectTxn, setInspectTxn] = React.useState<DealerLedgerSourceTxn | null>(null);
  const employeeOptions = Array.from(
    new Set(financials.transactions.map((t) => t.employeeName))
  );

  return (
    <div className="space-y-4">
      {/* Ledger Filter Bar */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={fyFilter} onValueChange={onFyChange}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="FY 2026–27">FY 2026–27</SelectItem>
                <SelectItem value="FY 2025–26">FY 2025–26</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              aria-label="Ledger from date"
              className="h-8 w-[135px] text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              aria-label="Ledger to date"
              className="h-8 w-[135px] text-xs"
            />

            <Select
              value={txnType}
              onValueChange={(v) => onTxnTypeChange(v as BaseDealerTxnKind | 'ALL')}
            >
              <SelectTrigger className="w-[155px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="INVOICE">Sales Invoices</SelectItem>
                <SelectItem value="PAYMENT">Approved Payments</SelectItem>
                <SelectItem value="SALES_RETURN">Sales Returns</SelectItem>
                <SelectItem value="CREDIT_NOTE">Credit Notes</SelectItem>
              </SelectContent>
            </Select>

            <Select value={employeeFilter} onValueChange={onEmployeeChange}>
              <SelectTrigger className="w-[145px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Employees</SelectItem>
                {employeeOptions.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative w-44">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Txn ID..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={onPreviewPdf}>
              <FileText className="h-3.5 w-3.5" />
              Statement PDF
            </Button>
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={onExportExcel}>
              <Download className="h-3.5 w-3.5" />
              Export XLSX
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Chronological Ledger Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Txn Number</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Reference No.</th>
                  <th className="px-4 py-2.5 text-right">Debit (₹)</th>
                  <th className="px-4 py-2.5 text-right">Credit (₹)</th>
                  <th className="px-4 py-2.5 text-right">Running Balance</th>
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ledger.rows.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(
                      'hover:bg-secondary/35 transition-colors',
                      r.kind === 'OPENING_BF' && 'bg-secondary/20 font-medium'
                    )}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">
                      {formatDateIN(r.date)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono font-semibold text-foreground">
                      {r.txnNumber}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{r.description}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {r.referenceNo}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right tabular-nums">
                      {r.debitPaise > 0 ? formatPaiseINR(r.debitPaise) : '—'}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right tabular-nums text-status-success">
                      {r.creditPaise > 0 ? formatPaiseINR(r.creditPaise) : '—'}
                    </td>
                    <td
                      className={cn(
                        'px-4 py-2.5 whitespace-nowrap text-right font-semibold tabular-nums',
                        r.runningBalancePaise < 0 ? 'text-status-success' : 'text-foreground'
                      )}
                    >
                      {r.runningBalancePaise < 0
                        ? `Cr ${formatPaiseINR(Math.abs(r.runningBalancePaise))}`
                        : formatPaiseINR(r.runningBalancePaise)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                      {r.employeeName}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {r.sourceTxn && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Inspect ${r.txnNumber}`}
                          onClick={() => setInspectTxn(r.sourceTxn!)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-secondary/50 font-semibold text-xs tabular-nums">
                  <td className="px-4 py-2.5" colSpan={4}>
                    Closing Balance ({formatDateIN(fromDate)} – {formatDateIN(toDate)})
                  </td>
                  <td className="px-4 py-2.5 text-right">{formatPaiseINR(ledger.totalDebitPaise)}</td>
                  <td className="px-4 py-2.5 text-right text-status-success">
                    {formatPaiseINR(ledger.totalCreditPaise)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-primary">
                    {ledger.closingBalancePaise < 0
                      ? `Cr ${formatPaiseINR(Math.abs(ledger.closingBalancePaise))}`
                      : formatPaiseINR(ledger.closingBalancePaise)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Separate Pending / Unapproved Transactions Panel (hidden for CA) */}
      {!caApprovedOnly && financials.pendingTransactions.length > 0 && (
        <Card className="border-amber-300/60 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
              <Clock className="h-4 w-4" />
              Pending / Unapproved Transactions ({financials.pendingTransactions.length})
            </CardTitle>
            <CardDescription className="text-amber-800/80 dark:text-amber-300/80">
              Displayed separately: pending invoices do NOT increase official outstanding and pending payments do NOT reduce official outstanding until approved.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {financials.pendingTransactions.map((pt) => (
              <div
                key={pt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-foreground">{pt.txnNumber}</span>
                  <Badge variant="warning">Pending Approval</Badge>
                  <span className="text-muted-foreground">
                    {formatDateIN(pt.date)} · {pt.description}
                  </span>
                </div>
                <span className="font-bold tabular-nums text-foreground">
                  {formatPaiseINR(pt.amountPaise)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Transaction Detail Modal */}
      <Dialog open={!!inspectTxn} onOpenChange={(o) => !o && setInspectTxn(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{inspectTxn?.txnNumber} Details</DialogTitle>
            <DialogDescription>
              {inspectTxn ? `${formatDateIN(inspectTxn.date)} · ${inspectTxn.kind}` : ''}
            </DialogDescription>
          </DialogHeader>
          {inspectTxn && (
            <div className="space-y-2.5 text-xs">
              <p>{inspectTxn.description}</p>
              <div className="grid grid-cols-2 gap-2 rounded border bg-secondary/35 p-3 tabular-nums">
                <div>
                  <span className="text-muted-foreground">Amount</span>
                  <p className="font-bold text-primary">{formatPaiseINR(inspectTxn.amountPaise)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Executive</span>
                  <p className="font-semibold">{inspectTxn.employeeName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Reference</span>
                  <p className="font-mono">{inspectTxn.referenceNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status</span>
                  <p className="font-semibold">{inspectTxn.approvalStatus}</p>
                </div>
              </div>
              {inspectTxn.approvalStatus === 'Pending' && (
                <p className="flex items-center gap-1.5 text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Pending transactions do not affect official balance.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
