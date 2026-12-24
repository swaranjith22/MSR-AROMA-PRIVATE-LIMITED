'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ban,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { KpiCard } from '@/components/erp/kpi-card';
import { ColumnDef, DataTable } from '@/components/erp/data-table';
import { DateRangeValue, FilterBar } from '@/components/erp/search-filter';
import { StatusBadge } from '@/components/erp/status-badge';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR, formatINRCompact } from '@/lib/formatters';
import {
  computeOrderTotals,
  DetailedSalesRecord,
  getSalesCapabilities,
  useSalesModule,
} from './sales-store';
import { SalesPrintPreviewModal } from './_components/sales-print-preview';

export default function SalesPage() {
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const { orders } = useSalesModule();

  const caps = getSalesCapabilities(persona.role);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [channelFilter, setChannelFilter] = React.useState('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({
    label: 'Dec 2026 (Current Month)',
    from: '2026-12-01',
    to: '2026-12-31',
  });
  const [uiState, setUiState] = React.useState<'normal' | 'loading' | 'empty'>('normal');
  const [printRecord, setPrintRecord] = React.useState<DetailedSalesRecord | null>(null);

  // Role-scoped dataset
  const scopedOrders = React.useMemo(() => {
    return orders.filter((rec) => {
      if (caps.approvedOnly && rec.status !== 'approved' && rec.status !== 'posted') {
        return false;
      }
      if (persona.role === 'sales_employee' && rec.salesperson !== 'Ramesh Kumar') {
        return false;
      }
      if (persona.role === 'distributor' && rec.customerName !== 'Agarwal Distributors') {
        return false;
      }
      return true;
    });
  }, [orders, caps.approvedOnly, persona.role]);

  const filtered = React.useMemo(() => {
    if (uiState === 'empty') return [];
    const q = search.trim().toLowerCase();
    return scopedOrders.filter((r) => {
      const matchesSearch =
        !q ||
        r.orderNo.toLowerCase().includes(q) ||
        r.invoiceNo.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.territory.toLowerCase().includes(q) ||
        r.lines.some((l) => l.skuCode.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesChannel = channelFilter === 'all' || r.channel === channelFilter;
      const matchesDate = r.orderDate >= dateRange.from && r.orderDate <= dateRange.to;
      return matchesSearch && matchesStatus && matchesChannel && matchesDate;
    });
  }, [scopedOrders, search, statusFilter, channelFilter, dateRange, uiState]);

  if (!caps.canAccessModule) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
          <Ban className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">
          403 Restricted — Sales Orders & GST Billing
        </h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Active role <strong>{persona.title}</strong> does not have permission to view Sales Orders
          or GST Billing ({caps.scopeNote}). Switch role in the topbar or return to your workspace.
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">Back to Role Dashboard</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/production">Open Production Workspace</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const postedTotal = scopedOrders
    .filter((r) => r.status === 'posted')
    .reduce((acc, r) => acc + computeOrderTotals(r.lines, r.placeOfSupplyCode).grandTotal, 0);
  const pendingCount = scopedOrders.filter((r) => r.status === 'submitted').length;
  const draftCount = scopedOrders.filter((r) => r.status === 'draft').length;
  const rejectedCount = scopedOrders.filter((r) => r.status === 'rejected').length;

  const columns: ColumnDef<DetailedSalesRecord>[] = [
    {
      key: 'doc',
      header: 'Order / Invoice',
      sortValue: (r) => r.orderNo,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-foreground">
            {r.invoiceNo !== '—' ? r.invoiceNo : r.orderNo}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">{r.orderNo}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      sortValue: (r) => r.orderDate,
      render: (r) => <span className="text-xs tabular-nums">{formatDateIN(r.orderDate)}</span>,
    },
    {
      key: 'party',
      header: 'Customer & Channel',
      sortValue: (r) => r.customerName,
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-foreground">{r.customerName}</p>
          <p className="text-[11px] text-muted-foreground">
            {r.channel} · {r.territory}
          </p>
        </div>
      ),
    },
    {
      key: 'lines',
      header: 'SKUs',
      render: (r) => (
        <span className="text-xs text-muted-foreground">
          {r.lines.length} {r.lines.length === 1 ? 'SKU' : 'SKUs'}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Grand Total',
      align: 'right',
      sortValue: (r) => computeOrderTotals(r.lines, r.placeOfSupplyCode).grandTotal,
      render: (r) => {
        const t = computeOrderTotals(r.lines, r.placeOfSupplyCode);
        return <span className="font-mono text-xs font-semibold">{formatINR(t.grandTotal)}</span>;
      },
    },
    {
      key: 'status',
      header: 'Workflow',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (r) => <StatusBadge status={r.paymentStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="View Details"
            aria-label={`View ${r.orderNo}`}
            onClick={() => router.push(`/sales/${r.id}`)}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {r.status === 'draft' && caps.canEditDraft && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-primary"
              title="Edit Draft"
              aria-label={`Edit draft ${r.orderNo}`}
              onClick={() => router.push(`/sales/${r.id}/edit`)}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Print Preview"
            aria-label={`Print preview ${r.orderNo}`}
            onClick={() => setPrintRecord(r)}
          >
            <Printer className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Module 3 · Order to Cash</Badge>
            <Badge variant="success">
              <ShieldCheck className="h-3 w-3" /> Role: {persona.title}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Sales Orders & GST Billing</h1>
          <p className="text-sm text-muted-foreground">{caps.scopeNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-white p-0.5 text-xs">
            {(['normal', 'loading', 'empty'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setUiState(st)}
                className={`rounded-md px-2.5 py-1 capitalize ${
                  uiState === st ? 'bg-primary text-white font-medium' : 'text-muted-foreground'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {caps.canExport && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() =>
                    notify('Sales Register (.xlsx) Exported (Demo)', `Exported ${filtered.length} scoped records.`, 'success')
                  }
                >
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  Sales Register (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    notify('GSTR-1 Working (.xlsx) Exported (Demo)', 'Included posted tax invoices only.', 'success')
                  }
                >
                  <FileSpreadsheet className="h-4 w-4 text-spice-600" />
                  GSTR-1 Working (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    notify('Sales Summary PDF Generated (Demo)', `Period ${formatDateIN(dateRange.from)} – ${formatDateIN(dateRange.to)}`, 'info')
                  }
                >
                  <FileText className="h-4 w-4" />
                  Sales Summary (.pdf)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {caps.canCreate && (
            <Button size="sm" asChild>
              <Link href="/sales/new">
                <Plus className="h-4 w-4" />
                Create Sales Order
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Scoped Posted Value"
          value={formatINRCompact(postedTotal)}
          subtitle={`${scopedOrders.filter((r) => r.status === 'posted').length} immutable invoices`}
          accent="green"
        />
        <KpiCard
          title="Visible Records"
          value={String(scopedOrders.length)}
          subtitle={caps.approvedOnly ? 'Approved/Posted only' : 'All statuses in scope'}
        />
        <KpiCard
          title="Pending Approval"
          value={String(pendingCount)}
          subtitle="Click to filter queue"
          accent="spice"
          onClick={() => setStatusFilter(statusFilter === 'submitted' ? 'all' : 'submitted')}
        />
        <KpiCard
          title="Editable Drafts / Returned"
          value={`${draftCount} Draft / ${rejectedCount} Back`}
          subtitle={caps.canEditDraft ? 'Click row to edit' : 'Read-only role'}
          onClick={() => setStatusFilter(statusFilter === 'draft' ? 'all' : 'draft')}
        />
      </div>

      {/* Pipeline Quick Filter Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Order-to-Invoice Lifecycle Overview</CardTitle>
          <CardDescription>Click any stage to filter the register below</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `All (${scopedOrders.length})` },
            ...(caps.approvedOnly
              ? []
              : [
                  { key: 'draft', label: `Draft (${draftCount})` },
                  { key: 'submitted', label: `Awaiting Approval (${pendingCount})` },
                  { key: 'rejected', label: `Sent Back (${rejectedCount})` },
                ]),
            {
              key: 'approved',
              label: `Approved (${scopedOrders.filter((r) => r.status === 'approved').length})`,
            },
            {
              key: 'posted',
              label: `Posted / Locked (${scopedOrders.filter((r) => r.status === 'posted').length})`,
            },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setStatusFilter(pill.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === pill.key
                  ? 'border-primary bg-primary text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-forest-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Search & Filters */}
      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search order, invoice, party, territory, or SKU..."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        filters={[
          {
            id: 'status',
            label: 'All Statuses',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Posted (Locked)', value: 'posted' },
              { label: 'Approved', value: 'approved' },
              ...(!caps.approvedOnly
                ? [
                    { label: 'Awaiting Approval', value: 'submitted' },
                    { label: 'Draft', value: 'draft' },
                    { label: 'Sent Back', value: 'rejected' },
                  ]
                : []),
            ],
          },
          {
            id: 'channel',
            label: 'All Channels',
            value: channelFilter,
            onChange: setChannelFilter,
            options: [
              { label: 'All Channels', value: 'all' },
              { label: 'Super Stockist', value: 'Super Stockist' },
              { label: 'Distributor', value: 'Distributor' },
              { label: 'Retailer', value: 'Retailer' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('all');
          setChannelFilter('all');
          setUiState('normal');
        }}
      />

      {/* List Table */}
      <DataTable
        data={filtered}
        columns={columns}
        loading={uiState === 'loading'}
        initialPageSize={5}
        emptyTitle="No sales orders match your current filters"
        emptyDescription="Reset search, date range, or status filters—or create a new Sales Order."
        onRowClick={(r) => router.push(`/sales/${r.id}`)}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('all');
          setChannelFilter('all');
          setUiState('normal');
        }}
      />

      <SalesPrintPreviewModal
        record={printRecord}
        open={printRecord !== null}
        onOpenChange={(open) => !open && setPrintRecord(null)}
      />
    </div>
  );
}
