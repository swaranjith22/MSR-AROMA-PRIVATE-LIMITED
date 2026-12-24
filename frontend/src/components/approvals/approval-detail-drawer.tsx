'use client';

import * as React from 'react';
import {
  AlertTriangle,
  BadgePercent,
  CheckCircle2,
  Eye,
  FileText,
  Info,
  Lock,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR, subPaise } from '@/lib/money';
import {
  ApprovalRequestRecord,
  SupportingDocumentMock,
} from '@/types/approvals';
import { ApprovalTimeline } from './approval-timeline';

export function ApprovalStatusBadge({ status }: { status: ApprovalRequestRecord['status'] }) {
  const variant =
    status === 'Approved'
      ? 'success'
      : status === 'Rejected'
      ? 'danger'
      : status === 'Resubmitted'
      ? 'info'
      : 'warning';

  return (
    <Badge variant={variant} className="whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </Badge>
  );
}

export function ApprovalDetailDrawer({
  request,
  canApprove,
  onClose,
  onApproveClick,
  onRejectClick,
  onClearChequeClick,
  onBounceChequeClick,
  onPreviewDoc,
}: {
  request: ApprovalRequestRecord | null;
  canApprove: boolean;
  onClose: () => void;
  onApproveClick: (req: ApprovalRequestRecord) => void;
  onRejectClick: (req: ApprovalRequestRecord) => void;
  onClearChequeClick: (req: ApprovalRequestRecord) => void;
  onBounceChequeClick: (req: ApprovalRequestRecord) => void;
  onPreviewDoc: (doc: SupportingDocumentMock) => void;
}) {
  if (!request) return null;

  const isLocked = request.status === 'Approved' || request.status === 'Rejected';
  const isChequeAwaitingClearance =
    request.details.kind === 'payment' &&
    request.details.paymentMode === 'Cheque' &&
    request.workflowStage === 'AWAITING_CHEQUE_CLEARANCE';
  const isDiscountStage = request.workflowStage === 'PENDING_DISCOUNT_APPROVAL';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Approval details for ${request.requestId}`}
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l bg-card shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4 bg-card">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-foreground">
                {request.requestId}
              </span>
              <ApprovalStatusBadge status={request.status} />
              <Badge variant="outline">{request.category}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Submitted by <strong className="text-foreground">{request.submittedByName}</strong> (
              <span className="font-mono">{request.submittedByEmployeeId}</span> ·{' '}
              {request.submittedByRole}) on {formatDateIN(request.submissionDate)} at{' '}
              {request.submissionTime}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Read-only or CA Notice */}
          {!canApprove && (
            <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 px-3 py-2 text-amber-900 dark:text-amber-200">
              <Lock className="h-4 w-4 shrink-0" />
              <span>View-only audit mode: Active role has no operational approval authority.</span>
            </div>
          )}

          {request.status === 'Approved' && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30 px-3 py-2 text-emerald-800 dark:text-emerald-200">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                Approved record is immutable ({request.reviewedBy} · {request.reviewedAt}). Duplicate approval is prevented.
              </span>
            </div>
          )}

          {request.rejectionReason && (
            <div className="rounded-md border border-red-200 bg-red-50/80 dark:border-red-900/50 dark:bg-red-950/35 p-3 space-y-1">
              <p className="font-semibold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Rejection Reason ({request.reviewedBy})
              </p>
              <p className="text-red-700/95 dark:text-red-200">{request.rejectionReason}</p>
            </div>
          )}

          {/* Top Financial Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border bg-secondary/35 p-3.5">
            <div>
              <span className="text-[11px] text-muted-foreground">Dealer / Party</span>
              <p className="mt-0.5 font-semibold text-foreground">{request.dealerOrSupplierName}</p>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground">Approval Stage</span>
              <p className="mt-0.5 font-medium text-foreground">{request.approvalStageLabel}</p>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground">Transaction Amount</span>
              <p className="mt-0.5 font-heading text-lg font-bold text-primary tabular-nums">
                {formatPaiseINR(request.amountPaise)}
              </p>
            </div>
          </div>

          {/* CATEGORY-SPECIFIC DETAILS */}
          {request.details.kind === 'bill' && (
            <div className="space-y-3">
              {request.details.hasDiscountOverride && (
                <div className="rounded-md border border-amber-300/60 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/25 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <BadgePercent className="h-4 w-4" />
                      Discount Breakdown ({request.details.discountType ?? 'Discount'})
                    </span>
                    <Badge variant="warning">{request.details.discountPct ?? 0}% Discount</Badge>
                  </div>
                  <p className="text-amber-900/90 dark:text-amber-200/90">
                    <strong>Mandatory Reason:</strong> {request.details.discountReason || 'Commercial request'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-amber-200/70 dark:border-amber-800/50 tabular-nums">
                    <div>
                      <span className="text-[10px] text-muted-foreground">Original Amt</span>
                      <p className="font-semibold">{formatPaiseINR(request.details.originalAmountPaise)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">Discount (-)</span>
                      <p className="font-semibold text-red-600 dark:text-red-400">
                        -{formatPaiseINR(request.details.discountPaise)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">Revised Taxable</span>
                      <p className="font-semibold">{formatPaiseINR(request.details.taxablePaise)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">GST (+)</span>
                      <p className="font-semibold">{formatPaiseINR(request.details.gstPaise)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">Final Total</span>
                      <p className="font-bold text-primary">{formatPaiseINR(request.details.finalAmountPaise)}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-md border overflow-x-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b bg-secondary/60 text-muted-foreground uppercase">
                      <th className="px-3 py-2">SKU / Product</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Orig. Rate</th>
                      <th className="px-3 py-2 text-right">Req. Rate</th>
                      <th className="px-3 py-2 text-right">Disc</th>
                      <th className="px-3 py-2 text-right">GST</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {request.details.lines.map((line) => (
                      <tr key={line.sku}>
                        <td className="px-3 py-2">
                          <p className="font-semibold text-foreground">{line.productName}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{line.sku}</p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {line.quantity} {line.unit}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatPaiseINR(line.originalRatePaise)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {formatPaiseINR(line.requestedRatePaise)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {line.discountPct > 0 ? `${line.discountPct}% (${formatPaiseINR(line.discountPaise)})` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {line.gstPct}% ({formatPaiseINR(line.gstPaise)})
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">
                          {formatPaiseINR(line.finalTotalPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {request.details.kind === 'payment' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-md border p-3.5">
                <div>
                  <span className="text-muted-foreground">Payment Mode</span>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {request.details.paymentMode}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Reference No.</span>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {request.details.transactionReference}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Collection Date</span>
                  <p className="mt-0.5 font-semibold tabular-nums">
                    {formatDateIN(request.details.collectionDate)}
                  </p>
                </div>
                {request.details.chequeStatus && (
                  <>
                    <div>
                      <span className="text-muted-foreground">Cheque Status</span>
                      <p className="mt-0.5">
                        <Badge
                          variant={
                            request.details.chequeStatus === 'Cleared'
                              ? 'success'
                              : request.details.chequeStatus === 'Bounced'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {request.details.chequeStatus}
                        </Badge>
                      </p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Drawee Bank</span>
                      <p className="mt-0.5 font-medium">{request.details.chequeBankName ?? 'Indian Bank'}</p>
                    </div>
                  </>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3 rounded-md border bg-secondary/25 p-3.5 tabular-nums">
                <div>
                  <span className="text-muted-foreground">Previous Outstanding</span>
                  <p className="mt-0.5 text-sm font-bold text-foreground">
                    {formatPaiseINR(request.details.previousOutstandingPaise)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted Payment</span>
                  <p className="mt-0.5 text-sm font-bold text-primary">
                    {formatPaiseINR(request.details.paymentAmountPaise)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {request.status === 'Approved'
                      ? 'Official Balance After Approval'
                      : 'Expected After Eligible Approval'}
                  </span>
                  <p className="mt-0.5 text-sm font-bold text-status-success">
                    {formatPaiseINR(
                      Math.max(
                        0,
                        subPaise(
                          request.details.previousOutstandingPaise,
                          request.details.paymentAmountPaise
                        )
                      )
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-md border bg-secondary/30 p-3 text-[11px] text-muted-foreground">
                <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                <span>
                  <strong>Prototype Assumption:</strong> Pending and rejected payments never reduce official dealer outstanding. Cheque payments reduce official outstanding only after <strong>Cleared</strong> confirmation.
                </span>
              </div>
            </div>
          )}

          {request.details.kind === 'purchase_order' && (
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b bg-secondary/60 text-muted-foreground uppercase">
                    <th className="px-3 py-2">Raw Material / Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">Taxes</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {request.details.items.map((it) => (
                    <tr key={it.product}>
                      <td className="px-3 py-2 font-semibold">{it.product}</td>
                      <td className="px-3 py-2 text-right">{it.quantityLabel}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatPaiseINR(it.ratePaise)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatPaiseINR(it.taxPaise)}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatPaiseINR(it.totalPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {request.details.kind === 'supplier_payment' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border p-3.5 tabular-nums">
              <div>
                <span className="text-muted-foreground">Supplier</span>
                <p className="font-semibold">{request.details.supplierName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Prev. Payable</span>
                <p className="font-semibold">{formatPaiseINR(request.details.previousPayablePaise)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Mode & Ref</span>
                <p className="font-semibold">
                  {request.details.paymentMode} · {request.details.paymentReference}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Payout Amount</span>
                <p className="font-bold text-primary">{formatPaiseINR(request.details.paymentAmountPaise)}</p>
              </div>
            </div>
          )}

          {request.details.kind === 'expense' && (
            <div className="rounded-md border p-3.5 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-muted-foreground">Category</span>
                  <p className="font-semibold">{request.details.expenseCategory}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Bill Ref</span>
                  <p className="font-mono font-semibold">{request.details.billRefNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Claim Amount</span>
                  <p className="font-bold text-primary tabular-nums">{formatPaiseINR(request.details.amountPaise)}</p>
                </div>
              </div>
              <p className="text-muted-foreground">{request.details.description}</p>
            </div>
          )}

          {request.details.kind === 'sales_return' && (
            <div className="rounded-md border p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Original Invoice: <strong className="font-mono">{request.details.originalInvoiceNo}</strong>
                </span>
                <span>Return Reason: {request.details.returnReason}</span>
              </div>
              <div className="divide-y rounded border">
                {request.details.returnedProducts.map((rp) => (
                  <div key={rp.product} className="flex items-center justify-between px-3 py-2">
                    <div>
                      <p className="font-semibold">{rp.product}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {rp.quantityLabel} · Condition: <strong>{rp.condition}</strong>
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatPaiseINR(rp.amountPaise)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {request.details.kind === 'credit_note' && (
            <div className="rounded-md border p-3.5 space-y-1.5">
              <p>
                Related Invoice: <strong className="font-mono">{request.details.relatedInvoiceNo}</strong>
              </p>
              <p>
                Credit Amount: <strong className="text-primary tabular-nums">{formatPaiseINR(request.details.creditAmountPaise)}</strong>
              </p>
              <p className="text-muted-foreground">Reason: {request.details.reason}</p>
            </div>
          )}

          {request.details.kind === 'stock_adjustment' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-md border p-3.5">
              <div>
                <span className="text-muted-foreground">Product / SKU</span>
                <p className="font-semibold">{request.details.productName}</p>
                <p className="font-mono text-[10px] text-muted-foreground">{request.details.skuCode}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Warehouse & Batch</span>
                <p className="font-semibold">{request.details.warehouse}</p>
                <p className="font-mono text-[10px] text-muted-foreground">{request.details.batchNo}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Stock Change</span>
                <p className="font-semibold">{request.details.currentStockLabel}</p>
                <p className="font-bold text-primary">{request.details.requestedAdjustmentLabel}</p>
              </div>
              <div className="col-span-full border-t pt-2">
                <span className="text-muted-foreground">Adjustment Reason: </span>
                <span className="text-foreground">{request.details.adjustmentReason}</span>
              </div>
            </div>
          )}

          {request.details.kind === 'credit_limit' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border p-3.5 tabular-nums">
              <div>
                <span className="text-muted-foreground">Existing Limit</span>
                <p className="font-semibold">{formatPaiseINR(request.details.existingCreditLimitPaise)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Requested Limit</span>
                <p className="font-bold text-primary">{formatPaiseINR(request.details.requestedCreditLimitPaise)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Current Outstanding</span>
                <p className="font-semibold">{formatPaiseINR(request.details.currentOutstandingPaise)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Justification</span>
                <p className="font-normal">{request.details.reason}</p>
              </div>
            </div>
          )}

          {/* Remarks & Supporting Documents */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Employee Remarks
            </p>
            <p className="rounded-md border bg-background p-3 leading-relaxed">
              {request.remarks}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Supporting Documents ({request.supportingDocs.length})
            </p>
            {request.supportingDocs.length === 0 ? (
              <p className="rounded-md border border-dashed p-3 text-muted-foreground">
                No document attachments included.
              </p>
            ) : (
              <div className="space-y-2">
                {request.supportingDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-md border bg-secondary/25 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{doc.fileName}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {doc.docType} · {doc.fileSize} · {doc.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-[11px] shrink-0"
                      onClick={() => onPreviewDoc(doc)}
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Read-Only Approval History & Timeline */}
          <div className="space-y-3 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Audit History & Approval Timeline (Read-Only)
            </p>
            <ApprovalTimeline
              events={request.timeline}
              versionHistory={request.versionHistory}
            />
          </div>
        </div>

        {/* Bottom Decision Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-secondary/35 px-5 py-3.5">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>

          {canApprove && !isLocked && (
            <div className="flex flex-wrap items-center gap-2">
              {isChequeAwaitingClearance ? (
                <>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onBounceChequeClick(request)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Mark Bounced
                  </Button>
                  <Button size="sm" onClick={() => onClearChequeClick(request)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Cheque Cleared
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onRejectClick(request)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                  <Button size="sm" onClick={() => onApproveClick(request)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isDiscountStage
                      ? 'Approve Discount'
                      : request.category === 'Bill Approvals'
                      ? 'Approve Final Bill'
                      : 'Approve'}
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
