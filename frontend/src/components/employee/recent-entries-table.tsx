'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Edit3, Eye, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyStatePanel } from '@/components/shared/states';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  AssignedDealerRecord,
  EmployeeSubmissionStatus,
  EmployeeTransactionEntry,
  EmployeeTxnType,
} from '@/types/erp';
import {
  EmployeeEditSubmissionDialog,
  EmployeeStatusBadge,
  TransactionDetailsDrawer,
} from './submission-modals';

const TXN_TYPES: (EmployeeTxnType | 'All')[] = [
  'All',
  'Sales Invoice',
  'Payment Collection',
  'Sales Return',
  'Discount Request',
];

const STATUS_OPTIONS: (EmployeeSubmissionStatus | 'All')[] = [
  'All',
  'Draft',
  'Pending Discount Approval',
  'Pending Bill Approval',
  'Pending Payment Approval',
  'Approved',
  'Rejected',
];

export function MyRecentEntriesTable({
  entries,
  accountId,
  dealers,
}: {
  entries: EmployeeTransactionEntry[];
  accountId: string;
  dealers: AssignedDealerRecord[];
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<EmployeeTxnType | 'All'>('All');
  const [statusFilter, setStatusFilter] = React.useState<EmployeeSubmissionStatus | 'All'>('All');

  const [selectedEntry, setSelectedEntry] = React.useState<EmployeeTransactionEntry | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<EmployeeTransactionEntry | null>(null);

  const filteredData = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== 'All' && e.type !== typeFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (
        q &&
        !e.txnId.toLowerCase().includes(q) &&
        !e.dealerName.toLowerCase().includes(q) &&
        !e.remarks.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, searchQuery, statusFilter, typeFilter]);

  const columns = React.useMemo<ColumnDef<EmployeeTransactionEntry>[]>(
    () => [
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
        accessorKey: 'txnId',
        header: 'Transaction ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.original.txnId}
          </span>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Transaction Type',
        cell: ({ row }) => <span className="text-xs text-foreground">{row.original.type}</span>,
      },
      {
        accessorKey: 'dealerName',
        header: 'Dealer',
        cell: ({ row }) => (
          <div>
            <p className="text-xs font-medium text-foreground">{row.original.dealerName}</p>
            <p className="text-[11px] text-muted-foreground">{row.original.approvalStage}</p>
          </div>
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
        cell: ({ row }) => <EmployeeStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const canEdit =
            row.original.status === 'Draft' || row.original.status === 'Rejected';
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                title="View Details & Approval Timeline"
                aria-label={`View details for ${row.original.txnId}`}
                onClick={() => setSelectedEntry(row.original)}
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-primary"
                  title="Edit Submission"
                  aria-label={`Edit ${row.original.txnId}`}
                  onClick={() => setEditingEntry(row.original)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle>My Recent Entries</CardTitle>
          <CardDescription>
            Click any eye icon to inspect rejection reasons and full approval timeline
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-48 sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID or dealer..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(v) => setTypeFilter(v as EmployeeTxnType | 'All')}
          >
            <SelectTrigger className="w-[155px]" aria-label="Filter by transaction type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TXN_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t === 'All' ? 'All Types' : t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as EmployeeSubmissionStatus | 'All')}
          >
            <SelectTrigger className="w-[180px]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === 'All' ? 'All Statuses' : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {table.getRowModel().rows.length === 0 ? (
          <div className="p-5">
            <EmptyStatePanel
              title="No matching entries"
              description="Clear search or change transaction type/status filters."
              actionLabel="Reset Table Filters"
              onAction={() => {
                setSearchQuery('');
                setTypeFilter('All');
                setStatusFilter('All');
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
                    <tr key={row.id} className="hover:bg-secondary/40 transition-colors">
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
                {Math.max(1, table.getPageCount())} ({filteredData.length} entries)
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={!table.getCanPreviousPage()}
                  onClick={() => table.previousPage()}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={!table.getCanNextPage()}
                  onClick={() => table.nextPage()}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>

      <TransactionDetailsDrawer
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onEdit={(entry) => setEditingEntry(entry)}
      />

      <EmployeeEditSubmissionDialog
        entry={editingEntry}
        accountId={accountId}
        dealers={dealers}
        onClose={() => setEditingEntry(null)}
      />
    </Card>
  );
}
