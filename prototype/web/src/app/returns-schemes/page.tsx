'use client';

import * as React from 'react';
import { Percent, Plus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { KpiCard } from '@/components/erp/kpi-card';
import { ColumnDef, DataTable } from '@/components/erp/data-table';
import { FilterBar } from '@/components/erp/search-filter';
import { StatusBadge } from '@/components/erp/status-badge';
import { ModalDialog } from '@/components/erp/dialogs';
import { FormField } from '@/components/erp/form-field';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { RETURNS_SCHEMES_DATA, ReturnSchemeRow } from '@/data/mock-erp-data';
import { formatDateIN } from '@/lib/formatters';

export default function ReturnsSchemesPage() {
  const { notify } = usePrototypeToast();
  const [rows, setRows] = React.useState<ReturnSchemeRow[]>(RETURNS_SCHEMES_DATA);
  const [search, setSearch] = React.useState('');
  const [kindFilter, setKindFilter] = React.useState('all');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [detail, setDetail] = React.useState('');

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q || r.code.toLowerCase().includes(q) || r.titleOrParty.toLowerCase().includes(q);
    const matchesKind = kindFilter === 'all' || r.kind === kindFilter;
    return matchesSearch && matchesKind;
  });

  const columns: ColumnDef<ReturnSchemeRow>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: 'kind',
      header: 'Type',
      render: (r) => (
        <Badge variant={r.kind === 'Trade Scheme' ? 'spice' : 'outline'}>{r.kind}</Badge>
      ),
    },
    {
      key: 'party',
      header: 'Scheme / Party',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-foreground">{r.titleOrParty}</p>
          <p className="text-[11px] text-muted-foreground">{r.detail}</p>
        </div>
      ),
    },
    {
      key: 'rule',
      header: 'Value / Rule',
      render: (r) => <span className="font-mono text-xs font-semibold">{r.valueOrRule}</span>,
    },
    {
      key: 'date',
      header: 'Date / Valid Till',
      render: (r) => <span className="text-xs tabular-nums">{formatDateIN(r.validTillOrDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Module 14 · Commercial & QC Returns</Badge>
            <Badge variant="spice">Scheme & Free-Goods GST Rules Pending Client Q7–Q8</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Returns, Schemes & Discounts</h1>
          <p className="text-sm text-muted-foreground">
            Governed sales/purchase returns (saleable vs. scrap QC) and channel trade schemes.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Scheme / Return
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Active Schemes" value="2" subtitle="Distributor & SS slabs" accent="green" icon={<Percent className="h-5 w-5" />} />
        <KpiCard title="Pending Sales Returns" value="1" subtitle="QC inspection required" accent="spice" icon={<RotateCcw className="h-5 w-5" />} />
        <KpiCard title="Standard Discount Cap" value="6%" subtitle=">6% triggers approval" />
        <KpiCard title="Damage Write-Offs" value="₹ 1,644" subtitle="Routed to scrap ledger" />
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search scheme code or party..."
        filters={[
          {
            id: 'kind',
            label: 'All Types',
            value: kindFilter,
            onChange: setKindFilter,
            options: [
              { label: 'All Types', value: 'all' },
              { label: 'Sales Return', value: 'Sales Return' },
              { label: 'Trade Scheme', value: 'Trade Scheme' },
              { label: 'Purchase Return', value: 'Purchase Return' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setKindFilter('all');
        }}
      />

      <DataTable
        data={filtered}
        columns={columns}
        onRowClick={(r) => notify(r.code, `${r.titleOrParty} — ${r.detail}`, 'info')}
        onResetFilters={() => {
          setSearch('');
          setKindFilter('all');
        }}
      />

      <ModalDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add Trade Scheme Proposal (Demo)"
        description="Simulates scheme creation for client sign-off."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            setRows((prev) => [
              {
                id: `rs-${Date.now()}`,
                code: `SCH-NEW-${prev.length + 1}`,
                kind: 'Trade Scheme',
                titleOrParty: title.trim(),
                detail: detail.trim() || 'Draft channel scheme pending commercial sign-off',
                valueOrRule: 'Draft Slab',
                validTillOrDate: '2026-12-31',
                status: 'draft',
              },
              ...prev,
            ]);
            setTitle('');
            setDetail('');
            setCreateOpen(false);
            notify('Scheme Draft Added (Demo)', 'Saved as draft for commercial review.', 'success');
          }}
          className="space-y-3.5"
        >
          <FormField id="sch-title" label="Scheme Title" required>
            <Input
              id="sch-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pongal Turmeric Bulk Offer"
            />
          </FormField>
          <FormField id="sch-detail" label="Rule / Slab Description">
            <Input
              id="sch-detail"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="e.g. 10 cases + 10 pouches free"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Draft (Demo)</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
