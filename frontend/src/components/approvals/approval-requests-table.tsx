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
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyStatePanel } from '@/components/shared/states';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { ApprovalRequestRecord } from '@/types/approvals';
import { ApprovalStatusBadge } from './approval-detail-drawer';

function formatPendingDuration(req: ApprovalRequestRecord): string {
  if (req.status === 'Approved' || req.status === 'Rejected') return 'Completed';
  if (req.pendingHours < 1) return '< 1 hr';
  if (req.pendingHours < 24) return `${req.pendingHours} hrs`;
  const days = Math.floor(req.pendingHours / 24);
  return `${days}d ${req.pendingHours % 24}h`;
}

export function ApprovalRequestsTable({
  data,
  canApprove,
  onInspect,
  onApproveRequest,
  onRejectRequest,
  onClearChequeRequest,
  onResetFilters,
}: {
  data: ApprovalRequestRecord[];
  canApprove: boolean;
  onInspect: (req: ApprovalRequestRecord) => void;
  onApproveRequest: (req: ApprovalRequestRecord) => void;
  onRejectRequest: (req: ApprovalRequestRecord) => void;
  onClearChequeRequest: (req: ApprovalRequestRecord) => void;
  onResetFilters: () => void;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const columns = React.useMemo<ColumnDef<ApprovalRequestRecord>[]>(
    () => [
      {
        accessorKey: 'requestId',
        header: 'Request ID',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onInspect(row.original)}
            className="font-mono text-xs font-bold text-primary hover:underline text-left"
          >
            {row.original.requestId}
          </button>
        ),
      },
      {
        accessorKey: 'submissionDate',
        header: 'Submission Date',
        cell: ({ row }) => (
          <div className="tabular-nums">
            <p className="text-xs text-foreground">{formatDateIN(row.original.submissionDate)}</p>
            <p className="text-[10px] text-muted-foreground">{row.original.submissionTime}</p>
          </div>
        ),
      },
      {
        accessorKey: 'submittedByName',
        header: 'Employee',
        cell: ({ row }) => (
          <div>
            <p className="text-xs font-medium text-foreground">{row.original.submittedByName}</p>
            <p className="text-[10px] text-muted-foreground">{row.original.submittedByEmployeeId}</p>
          </div>
        ),
      },
      {
        accessorKey: 'requestTypeLabel',
        header: 'Request Type',
        cell: ({ row }) => (
          <div>
            <p className="text-xs text-foreground">{row.original.requestTypeLabel}</p>
            <p className="text-[10px] text-muted-foreground">{row.original.category}</p>
          </div>
        ),
      },
      {
        accessorKey: 'dealerOrSupplierName',
        header: 'Dealer or Supplier',
        cell: ({ row }) => (
          <span className="text-xs font-medium text-foreground">
            {row.original.dealerOrSupplierName}
          </span>
        ),
      },
      {
        accessorKey: 'amountPaise',
        header: () => <div className="text-right">Amount</div>,
        cell: ({ row }) => (
          <div className="text-right font-semibold text-xs text-foreground tabular-nums">
            {formatPaiseINR(row.original.amountPaise)}
          </div>
        ),
      },
      {
        accessorKey: 'approvalStageLabel',
        header: 'Approval Stage',
        cell: ({ row }) => (
          <span className="text-[11px] text-muted-foreground">
            {row.original.approvalStageLabel}
          </span>
        ),
      },
      {
        accessorKey: 'pendingHours',
        header: 'Pending Duration',
        cell: ({ row }) => (
          <span className="text-xs tabular-nums text-muted-foreground">
            {formatPendingDuration(row.original)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <ApprovalStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original;
          const isOpen = r.status === 'Pending' || r.status === 'Resubmitted';
          const isChequeClearing = r.workflowStage === 'AWAITING_CHEQUE_CLEARANCE';

          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                title="View Details"
                aria-label={`View details for ${r.requestId}`}
                onClick={() => onInspect(r)}
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>

              {canApprove && isOpen && (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 text-status-success hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    title={isChequeClearing ? 'Mark Cheque Cleared' : 'Review & Confirm Approval'}
                    aria-label={`Approve ${r.requestId}`}
                    onClick={() =>
                      isChequeClearing ? onClearChequeRequest(r) : onApproveRequest(r)
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  {!isChequeClearing && (
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 text-status-danger hover:bg-red-50 dark:hover:bg-red-950/40"
                      title="Reject Request"
                      aria-label={`Reject ${r.requestId}`}
                      onClick={() => onRejectRequest(r)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </>
              )}
            </div>
          );
        },
      },
    ],
    [canApprove, onApproveRequest, onClearChequeRequest, onInspect, onRejectRequest]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  if (data.length === 0) {
    return (
      <div className="p-5">
        <EmptyStatePanel
          title="No approval requests match active filters"
          description="Adjust status, category, amount, or date filters to view matching requests."
          actionLabel="Reset All Filters"
          onAction={onResetFilters}
        />
      </div>
    );
  }

  return (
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Page {table.getState().pagination.pageIndex + 1} of{' '}
          {Math.max(1, table.getPageCount())} ({data.length} requests)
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
  );
}
