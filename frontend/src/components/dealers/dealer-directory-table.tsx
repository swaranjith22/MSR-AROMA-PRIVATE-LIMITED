'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ColumnDef,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  HandCoins,
  MoreHorizontal,
  Power,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyStatePanel } from '@/components/shared/states';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { ComputedDealerFinancials, DealerRecord } from '@/types/dealers';
import { cn } from '@/lib/utils';

export function DealerDirectoryTable({
  data,
  canEdit,
  canToggleStatus,
  canCreateTransactions,
  onEditDealer,
  onDownloadStatement,
  onQuickTxn,
  onToggleStatus,
  onResetFilters,
}: {
  data: ComputedDealerFinancials[];
  canEdit: boolean;
  canToggleStatus: boolean;
  canCreateTransactions: boolean;
  onEditDealer: (dealer: DealerRecord) => void;
  onDownloadStatement: (fin: ComputedDealerFinancials) => void;
  onQuickTxn: (fin: ComputedDealerFinancials, kind: 'invoice' | 'payment') => void;
  onToggleStatus: (dealer: DealerRecord) => void;
  onResetFilters: () => void;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    contactPerson: false,
    mobile: true,
    state: false,
  });

  const columns = React.useMemo<ColumnDef<ComputedDealerFinancials>[]>(
    () => [
      {
        id: 'dealerCode',
        accessorFn: (row) => row.dealer.dealerCode,
        header: 'Dealer ID',
        cell: ({ row }) => (
          <Link
            href={`/dealers/${row.original.dealer.id}`}
            className="font-mono text-xs font-bold text-primary hover:underline"
          >
            {row.original.dealer.dealerCode}
          </Link>
        ),
      },
      {
        id: 'businessName',
        accessorFn: (row) => row.dealer.businessName,
        header: 'Business Name',
        cell: ({ row }) => (
          <div>
            <Link
              href={`/dealers/${row.original.dealer.id}`}
              className="text-xs font-semibold text-foreground hover:text-primary hover:underline"
            >
              {row.original.dealer.businessName}
            </Link>
            <p className="text-[10px] text-muted-foreground">
              {row.original.dealer.contactPerson} · {row.original.dealer.territory}
            </p>
          </div>
        ),
      },
      {
        id: 'contactPerson',
        accessorFn: (row) => row.dealer.contactPerson,
        header: 'Contact Person',
        cell: ({ row }) => <span className="text-xs">{row.original.dealer.contactPerson}</span>,
      },
      {
        id: 'dealerType',
        accessorFn: (row) => row.dealer.dealerType,
        header: 'Dealer Type',
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[10px]">
            {row.original.dealer.dealerType}
          </Badge>
        ),
      },
      {
        id: 'mobile',
        accessorFn: (row) => row.dealer.mobile,
        header: 'Mobile Number',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.dealer.mobile}
          </span>
        ),
      },
      {
        id: 'city',
        accessorFn: (row) => row.dealer.city,
        header: 'City',
        cell: ({ row }) => (
          <span className="text-xs text-foreground">
            {row.original.dealer.city}, {row.original.dealer.state}
          </span>
        ),
      },
      {
        id: 'state',
        accessorFn: (row) => row.dealer.state,
        header: 'State',
        cell: ({ row }) => <span className="text-xs">{row.original.dealer.state}</span>,
      },
      {
        id: 'assignedEmployeeName',
        accessorFn: (row) => row.dealer.assignedEmployeeName,
        header: 'Assigned Employee',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.dealer.assignedEmployeeName}
          </span>
        ),
      },
      {
        id: 'totalBilledPaise',
        accessorKey: 'totalBilledPaise',
        header: () => <div className="text-right">Total Billed</div>,
        cell: ({ row }) => (
          <div className="text-right text-xs font-medium tabular-nums">
            <CurrencyDisplay amount={row.original.totalBilledPaise / 100} compact />
          </div>
        ),
      },
      {
        id: 'totalPaidPaise',
        accessorKey: 'totalPaidPaise',
        header: () => <div className="text-right">Total Paid</div>,
        cell: ({ row }) => (
          <div className="text-right text-xs font-medium text-status-success tabular-nums">
            <CurrencyDisplay amount={row.original.totalPaidPaise / 100} compact />
          </div>
        ),
      },
      {
        id: 'outstandingPaise',
        accessorKey: 'outstandingPaise',
        header: () => <div className="text-right">Outstanding</div>,
        cell: ({ row }) => {
          const out = row.original.outstandingPaise;
          const overdue = row.original.overdueAmountPaise > 0;
          const isCreditAdvance = out < 0;
          return (
            <div className="text-right tabular-nums">
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-xs font-bold',
                  overdue
                    ? 'text-red-600 dark:text-red-400'
                    : isCreditAdvance
                    ? 'text-status-success'
                    : 'text-foreground'
                )}
              >
                {overdue && <AlertTriangle className="h-3 w-3 shrink-0" />}
                {isCreditAdvance ? (
                  `Cr ${formatPaiseINR(Math.abs(out))}`
                ) : (
                  <CurrencyDisplay amount={out / 100} compact />
                )}
              </span>
              {row.original.pendingPaymentsPaise > 0 && (
                <p className="text-[10px] text-amber-600 dark:text-amber-400">
                  {formatPaiseINR(row.original.pendingPaymentsPaise)} pending
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: 'effectiveCreditLimitPaise',
        accessorKey: 'effectiveCreditLimitPaise',
        header: () => <div className="text-right">Credit Limit</div>,
        cell: ({ row }) => {
          const exceeded = row.original.exceededByPaise > 0;
          return (
            <div className="text-right tabular-nums">
              <span className="text-xs font-medium">
                <CurrencyDisplay amount={row.original.effectiveCreditLimitPaise / 100} compact />
              </span>
              {exceeded && (
                <p className="text-[10px] font-semibold text-red-600 dark:text-red-400">
                  Exceeded
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: 'lastTransactionDate',
        accessorKey: 'lastTransactionDate',
        header: 'Last Txn',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.lastTransactionDate
              ? formatDateIN(row.original.lastTransactionDate)
              : '—'}
          </span>
        ),
      },
      {
        id: 'status',
        accessorFn: (row) => row.dealer.status,
        header: 'Status',
        cell: ({ row }) => (
          <Badge variant={row.original.dealer.status === 'Active' ? 'success' : 'secondary'}>
            {row.original.dealer.status}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const fin = row.original;
          const d = fin.dealer;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                <Link href={`/dealers/${d.id}`} title="View Profile" aria-label={`View ${d.businessName}`}>
                  <Eye className="h-3.5 w-3.5" />
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Dealer actions">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>{d.dealerCode}</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link href={`/dealers/${d.id}`}>
                      <Eye className="h-3.5 w-3.5" />
                      View Profile
                    </Link>
                  </DropdownMenuItem>
                  {canEdit && (
                    <DropdownMenuItem onClick={() => onEditDealer(d)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Dealer
                    </DropdownMenuItem>
                  )}
                  {canCreateTransactions && (
                    <>
                      <DropdownMenuItem onClick={() => onQuickTxn(fin, 'invoice')}>
                        <ReceiptText className="h-3.5 w-3.5" />
                        Create Invoice
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onQuickTxn(fin, 'payment')}>
                        <HandCoins className="h-3.5 w-3.5" />
                        Receive Payment
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href={`/dealers/${d.id}?tab=ledger`}>
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      View Ledger
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDownloadStatement(fin)}>
                    <Download className="h-3.5 w-3.5" />
                    Download Statement
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/dealers/${d.id}?tab=sku`}>
                      <TrendingUp className="h-3.5 w-3.5" />
                      View Performance
                    </Link>
                  </DropdownMenuItem>
                  {canToggleStatus && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onToggleStatus(d)}
                        className={d.status === 'Active' ? 'text-red-600 focus:text-red-600' : 'text-primary'}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {d.status === 'Active' ? 'Deactivate Dealer' : 'Activate Dealer'}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [canCreateTransactions, canEdit, canToggleStatus, onDownloadStatement, onEditDealer, onQuickTxn, onToggleStatus]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="space-y-2">
      {/* Column Visibility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-2">
        <span className="text-[11px] text-muted-foreground tabular-nums">
          Showing {table.getRowModel().rows.length} of {data.length} dealers
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 text-[11px]">
              <Columns3 className="h-3.5 w-3.5" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
            {table
              .getAllColumns()
              .filter((c) => c.getCanHide() && c.id !== 'actions')
              .map((col) => (
                <DropdownMenuItem
                  key={col.id}
                  onSelect={(e) => {
                    e.preventDefault();
                    col.toggleVisibility(!col.getIsVisible());
                  }}
                >
                  <input
                    type="checkbox"
                    checked={col.getIsVisible()}
                    readOnly
                    className="h-3.5 w-3.5 rounded accent-primary"
                  />
                  <span className="capitalize">{col.id.replace(/Paise$/, '')}</span>
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {data.length === 0 ? (
        <div className="p-5">
          <EmptyStatePanel
            title="No dealers match active filters"
            description="Reset filters or clear search to view your distribution network."
            actionLabel="Reset Filters"
            onAction={onResetFilters}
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
                        <th key={header.id} className="px-3.5 py-2.5 whitespace-nowrap">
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
                      <td key={cell.id} className="px-3.5 py-3 align-middle whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination + Page Size */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <Select
                value={String(table.getState().pagination.pageSize)}
                onValueChange={(v) => table.setPageSize(Number(v))}
              >
                <SelectTrigger className="h-7 w-[72px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['10', '20', '50'].map((sz) => (
                    <SelectItem key={sz} value={sz}>
                      {sz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3">
              <span className="tabular-nums">
                Page {table.getState().pagination.pageIndex + 1} of{' '}
                {Math.max(1, table.getPageCount())}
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
          </div>
        </>
      )}
    </div>
  );
}
