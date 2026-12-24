'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Eye, Printer, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyStatePanel } from '@/components/shared/states';
import { RecentTransactionRow } from '@/types/erp';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { useErpStore } from '@/store/use-erp-store';

export function RecentTransactionsTable({ data }: { data: RecentTransactionRow[] }) {
  const pushToast = useErpStore((s) => s.pushToast);
  const resetFilters = useErpStore((s) => s.resetFilters);

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [selectedTxn, setSelectedTxn] = React.useState<RecentTransactionRow | null>(null);

  const columns = React.useMemo<ColumnDef<RecentTransactionRow>[]>(
    () => [
      {
        accessorKey: 'txnId',
        header: 'Transaction ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.original.txnId}
          </span>
        ),
      },
      {
        accessorKey: 'date',
        header: 'Date',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatDateIN(row.original.date)}
          </span>
        ),
      },
      {
        accessorKey: 'dealer',
        header: 'Dealer',
        cell: ({ row }) => (
          <div>
            <p className="text-xs font-medium text-foreground">{row.original.dealer}</p>
            <p className="text-[11px] text-muted-foreground">
              {row.original.district}, {row.original.state}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => <span className="text-xs text-foreground">{row.original.type}</span>,
      },
      {
        accessorKey: 'employee',
        header: 'Employee',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.employee}</span>
        ),
      },
      {
        accessorKey: 'amount',
        header: () => <div className="text-right">Amount</div>,
        cell: ({ row }) => (
          <div className="text-right text-xs font-semibold text-foreground tabular-nums">
            {formatINR(row.original.amount)}
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={`Inspect ${row.original.txnId}`}
              onClick={() => setSelectedTxn(row.original)}
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={`Print ${row.original.txnId}`}
              onClick={() =>
                pushToast(
                  `Print Preview · ${row.original.txnId}`,
                  `${row.original.type} for ${row.original.dealer} (${formatINR(row.original.amount)})`,
                  'info'
                )
              }
            >
              <Printer className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [pushToast]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>
            Live filtered ledger activity powered by TanStack Table
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter table..."
              aria-label="Filter recent transactions"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Button variant="outline" size="sm" asChild className="h-8 text-xs">
            <Link href="/sales-invoices">View All</Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {table.getRowModel().rows.length === 0 ? (
          <div className="p-5">
            <EmptyStatePanel
              title="No transactions match active filters"
              description="Reset dashboard filters or clear table search to view activity."
              actionLabel="Reset Dashboard Filters"
              onAction={() => {
                setGlobalFilter('');
                resetFilters();
              }}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr
                      key={hg.id}
                      className="border-y bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {hg.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        return (
                          <th key={header.id} className="px-4 py-2.5 whitespace-nowrap">
                            {canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex items-center gap-1 hover:text-foreground"
                              >
                                {flexRender(header.column.columnDef.header, header.getContext())}
                                <ArrowUpDown className="h-3 w-3 opacity-50" />
                              </button>
                            ) : (
                              flexRender(header.column.columnDef.header, header.getContext())
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-secondary/40">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3 align-middle whitespace-nowrap">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Page {table.getState().pagination.pageIndex + 1} of{' '}
                {Math.max(1, table.getPageCount())} ({table.getFilteredRowModel().rows.length} rows)
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={!table.getCanPreviousPage()}
                  onClick={() => table.previousPage()}
                  aria-label="Previous table page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={!table.getCanNextPage()}
                  onClick={() => table.nextPage()}
                  aria-label="Next table page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>

      {/* Transaction Detail Preview Modal */}
      <Dialog open={selectedTxn !== null} onOpenChange={(o) => !o && setSelectedTxn(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedTxn?.txnId} · {selectedTxn?.type}
            </DialogTitle>
            <DialogDescription>
              Prototype transaction snapshot ({selectedTxn ? formatDateIN(selectedTxn.date) : ''})
            </DialogDescription>
          </DialogHeader>
          {selectedTxn && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-md border bg-secondary/40 p-3.5">
                <div>
                  <span className="text-muted-foreground">Dealer / Party</span>
                  <p className="font-semibold text-foreground">{selectedTxn.dealer}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Amount</span>
                  <p className="font-semibold text-primary tabular-nums">
                    {formatINR(selectedTxn.amount)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Territory</span>
                  <p className="font-medium">
                    {selectedTxn.district}, {selectedTxn.state}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Employee / Warehouse</span>
                  <p className="font-medium">
                    {selectedTxn.employee} · {selectedTxn.warehouse}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <StatusBadge status={selectedTxn.status} />
                <Button size="sm" variant="outline" onClick={() => setSelectedTxn(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
