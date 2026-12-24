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
import { ModuleDefinition, ModuleRecord } from './types';
import { useErpModuleStore } from './store';
import { ModulePrintPreviewModal } from './module-print-preview';

export function ModuleListView({
  definition,
  topSlot,
}: {
  definition: ModuleDefinition;
  topSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const { getRecords } = useErpModuleStore();

  const perms = definition.getRolePermissions(persona.role);
  const allRecords = getRecords(definition.slug, definition.initialRecords);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({
    label: 'FY 2026-27 YTD',
    from: '2026-04-01',
    to: '2026-12-31',
  });
  const [uiState, setUiState] = React.useState<'normal' | 'loading' | 'empty'>('normal');
  const [printRecord, setPrintRecord] = React.useState<ModuleRecord | null>(null);

  const scopedRecords = React.useMemo(() => {
    return allRecords.filter((rec) => {
      if (perms.approvedOnly && rec.status !== 'approved' && rec.status !== 'posted') {
        return false;
      }
      if (persona.role === 'distributor' && definition.slug === 'invoices') {
        return rec.ownerOrParty.includes('Agarwal');
      }
      if (persona.role === 'sales_employee' && definition.slug === 'expenses') {
        return rec.ownerOrParty.includes('Ramesh');
      }
      return true;
    });
  }, [allRecords, perms.approvedOnly, persona.role, definition.slug]);

  const filtered = React.useMemo(() => {
    if (uiState === 'empty') return [];
    const q = search.trim().toLowerCase();
    return scopedRecords.filter((r) => {
      const matchesSearch =
        !q ||
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.ownerOrParty.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || r.category === categoryFilter;
      const matchesDate = r.date >= dateRange.from && r.date <= dateRange.to;
      return matchesSearch && matchesStatus && matchesCategory && matchesDate;
    });
  }, [scopedRecords, search, statusFilter, categoryFilter, dateRange, uiState]);

  if (!perms.canView) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
          <Ban className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">
          403 Restricted — {definition.name}
        </h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Active role <strong>{persona.title}</strong> does not have permission to view{' '}
          {definition.name}. ({perms.scopeDescription})
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">Back to Role Dashboard</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const totalMetric = scopedRecords.reduce((acc, r) => acc + r.amount, 0);
  const postedOrApprovedCount = scopedRecords.filter(
    (r) => r.status === 'posted' || r.status === 'approved'
  ).length;
  const pendingCount = scopedRecords.filter((r) => r.status === 'submitted').length;
  const draftCount = scopedRecords.filter((r) => r.status === 'draft').length;
  const rejectedCount = scopedRecords.filter((r) => r.status === 'rejected').length;

  const columns: ColumnDef<ModuleRecord>[] = [
    {
      key: 'code',
      header: `${definition.singularName} Code`,
      sortValue: (r) => r.code,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-foreground">{r.code}</p>
          <p className="text-[11px] text-muted-foreground">{r.category}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      sortValue: (r) => r.date,
      render: (r) => <span className="text-xs tabular-nums">{formatDateIN(r.date)}</span>,
    },
    {
      key: 'title',
      header: 'Details & Scope',
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-foreground">{r.title}</p>
          <p className="text-[11px] text-muted-foreground">
            {r.ownerOrParty} · {r.subtitle}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: definition.amountLabel,
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => (
        <span className="font-mono text-xs font-semibold">
          {r.amountDisplay ??
            (definition.amountIsCurrency !== false
              ? formatINR(r.amount)
              : r.amount.toLocaleString('en-IN'))}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Workflow',
      render: (r) => <StatusBadge status={r.status} />,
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
            aria-label={`View ${r.code}`}
            onClick={() => router.push(`${definition.route}/${r.id}`)}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {r.status === 'draft' && perms.canEditDraft && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-primary"
              title="Edit Draft"
              aria-label={`Edit draft ${r.code}`}
              onClick={() => router.push(`${definition.route}/${r.id}/edit`)}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Print Preview"
            aria-label={`Print preview ${r.code}`}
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
            <Badge variant="outline">{definition.moduleBadge}</Badge>
            <Badge variant="success">
              <ShieldCheck className="h-3 w-3" /> Role: {persona.title}
            </Badge>
            {perms.approvedOnly && (
              <Badge variant="spice">Approved / Posted Records Only</Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{definition.name}</h1>
          <p className="text-sm text-muted-foreground">{definition.description}</p>
          <p className="mt-0.5 text-xs text-primary">{perms.scopeDescription}</p>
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

          {perms.canExport && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {definition.exportFormats.map((fmt) => (
                  <DropdownMenuItem
                    key={fmt}
                    onClick={() =>
                      notify(
                        `${fmt} Export Simulated`,
                        `Exported ${filtered.length} scoped ${definition.name} records.`,
                        'success'
                      )
                    }
                  >
                    {fmt.includes('PDF') ? (
                      <FileText className="h-4 w-4 text-spice-600" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4 text-primary" />
                    )}
                    {fmt}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {perms.canCreate && (
            <Button size="sm" asChild>
              <Link href={`${definition.route}/new`}>
                <Plus className="h-4 w-4" />
                New {definition.singularName}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {topSlot}

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={`Scoped ${definition.amountLabel}`}
          value={
            definition.amountIsCurrency !== false
              ? formatINRCompact(totalMetric)
              : totalMetric.toLocaleString('en-IN')
          }
          subtitle={`${scopedRecords.length} records in scope`}
          accent="green"
        />
        <KpiCard
          title="Approved / Posted"
          value={String(postedOrApprovedCount)}
          subtitle="Read-only locked records"
        />
        <KpiCard
          title="Pending Approval"
          value={String(pendingCount)}
          subtitle="Click to filter queue"
          accent="spice"
          onClick={() => setStatusFilter(statusFilter === 'submitted' ? 'all' : 'submitted')}
        />
        <KpiCard
          title="Drafts / Sent Back"
          value={`${draftCount} Draft / ${rejectedCount} Back`}
          subtitle={perms.canEditDraft ? 'Eligible for editing' : 'Read-only role'}
          onClick={() => setStatusFilter(statusFilter === 'draft' ? 'all' : 'draft')}
        />
      </div>

      {/* Lifecycle Pills */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{definition.singularName} Lifecycle Overview</CardTitle>
          <CardDescription>Click a stage to filter the list below</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `All (${scopedRecords.length})` },
            ...(perms.approvedOnly
              ? []
              : [
                  { key: 'draft', label: `Draft (${draftCount})` },
                  { key: 'submitted', label: `Awaiting Approval (${pendingCount})` },
                  { key: 'rejected', label: `Sent Back (${rejectedCount})` },
                ]),
            {
              key: 'approved',
              label: `Approved (${scopedRecords.filter((r) => r.status === 'approved').length})`,
            },
            {
              key: 'posted',
              label: `Posted / Locked (${scopedRecords.filter((r) => r.status === 'posted').length})`,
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
        searchPlaceholder={`Search ${definition.singularName.toLowerCase()} code, title, or party...`}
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
              ...(!perms.approvedOnly
                ? [
                    { label: 'Awaiting Approval', value: 'submitted' },
                    { label: 'Draft', value: 'draft' },
                    { label: 'Sent Back', value: 'rejected' },
                  ]
                : []),
            ],
          },
          {
            id: 'cat',
            label: 'All Categories',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { label: 'All Categories', value: 'all' },
              ...definition.categoryOptions.map((c) => ({ label: c, value: c })),
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('all');
          setCategoryFilter('all');
          setUiState('normal');
        }}
      />

      {/* Data Table with Pagination */}
      <DataTable
        data={filtered}
        columns={columns}
        loading={uiState === 'loading'}
        initialPageSize={5}
        emptyTitle={`No ${definition.name.toLowerCase()} records match`}
        emptyDescription="Reset filters or create a new draft record."
        onRowClick={(r) => router.push(`${definition.route}/${r.id}`)}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('all');
          setCategoryFilter('all');
          setUiState('normal');
        }}
      />

      <ModulePrintPreviewModal
        definition={definition}
        record={printRecord}
        open={printRecord !== null}
        onOpenChange={(open) => !open && setPrintRecord(null)}
      />
    </div>
  );
}
