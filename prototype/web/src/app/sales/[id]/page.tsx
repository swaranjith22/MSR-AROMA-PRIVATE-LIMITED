'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  Lock,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/erp/status-badge';
import { ApprovalActions } from '@/components/erp/approval-actions';
import { ConfirmDialog } from '@/components/erp/dialogs';
import { FileUploadPreview } from '@/components/erp/file-upload-preview';
import { EmptyState } from '@/components/erp/states';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  computeLineTotals,
  computeOrderTotals,
  getSalesCapabilities,
  useSalesModule,
} from '../sales-store';
import { SalesPrintPreviewModal } from '../_components/sales-print-preview';

export default function SalesOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const {
    orders,
    decideOrder,
    postInvoice,
    reopenRejectedToDraft,
    updateDraftOrder,
  } = useSalesModule();

  const [printOpen, setPrintOpen] = React.useState(false);
  const [creditNoteOpen, setCreditNoteOpen] = React.useState(false);

  const caps = getSalesCapabilities(persona.role);
  const record = orders.find((o) => o.id === params.id);

  if (!caps.canAccessModule) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">403 Restricted — Sales Order Details</h1>
        <p className="text-xs text-muted-foreground">{caps.scopeNote}</p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </Card>
    );
  }

  if (!record) {
    return (
      <EmptyState
        title="Sales Order Not Found"
        description="The requested sales order or invoice does not exist in local prototype state."
        actionLabel="Back to Sales Orders"
        onAction={() => router.push('/sales')}
      />
    );
  }

  if (caps.approvedOnly && record.status !== 'approved' && record.status !== 'posted') {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">403 Restricted — Approved Records Only</h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Role <strong>{persona.title}</strong> cannot view unapproved/draft sales orders (
          {record.orderNo} is currently <strong>{record.status}</strong>).
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/sales">Return to Scoped Register</Link>
        </Button>
      </Card>
    );
  }

  const totals = computeOrderTotals(record.lines, record.placeOfSupplyCode);
  const isLocked = record.status === 'approved' || record.status === 'posted';

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="-ml-2 h-7 text-xs">
              <Link href="/sales">
                <ArrowLeft className="h-3.5 w-3.5" />
                Sales Orders
              </Link>
            </Button>
            <StatusBadge status={record.status} />
            <StatusBadge status={record.paymentStatus} />
            {isLocked && (
              <Badge variant="success">
                <Lock className="h-3 w-3" /> Read-Only Locked
              </Badge>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
            {record.invoiceNo !== '—' ? `${record.invoiceNo} · ` : ''}
            {record.orderNo} — {record.customerName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Order Date: {formatDateIN(record.orderDate)} · Expected Dispatch:{' '}
            {formatDateIN(record.expectedDispatchDate)} · {record.channel} ({record.territory})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
            <Printer className="h-4 w-4" />
            Print Preview
          </Button>
          {caps.canExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                notify(
                  'Line-Item Export Simulated',
                  `Exported ${record.orderNo} details (.xlsx).`,
                  'success'
                )
              }
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          )}
          {record.status === 'draft' && caps.canEditDraft && (
            <Button variant="secondary" size="sm" asChild>
              <Link href={`/sales/${record.id}/edit`}>
                <Edit3 className="h-4 w-4" />
                Edit Draft
              </Link>
            </Button>
          )}
          {record.status === 'draft' && caps.canSubmit && (
            <Button
              size="sm"
              onClick={() => {
                updateDraftOrder(
                  record.id,
                  { status: 'submitted' },
                  persona.name,
                  persona.title,
                  'SUBMITTED_FOR_APPROVAL',
                  'Submitted draft from detail view.'
                );
                notify('Submitted for Approval (Demo)', `${record.orderNo} moved to approval queue.`, 'success');
              }}
            >
              <Send className="h-4 w-4" />
              Submit Draft
            </Button>
          )}
          {record.status === 'approved' && caps.canPostInvoice && (
            <Button
              variant="spice"
              size="sm"
              onClick={() => {
                postInvoice(record.id, persona.name, persona.title);
                notify(
                  'GST Tax Invoice Posted (Demo)',
                  `${record.orderNo} locked and posted to Stock Ledger & GL.`,
                  'success'
                );
              }}
            >
              <ShieldCheck className="h-4 w-4" />
              Post GST Invoice
            </Button>
          )}
          {record.status === 'posted' && caps.canInitiateCreditNote && (
            <Button variant="spice" size="sm" onClick={() => setCreditNoteOpen(true)}>
              Initiate Credit Note
            </Button>
          )}
        </div>
      </div>

      {/* Immutability / Rejection Banners */}
      {isLocked && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <Lock className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Approved / Posted Transaction Is Read-Only</p>
            <p className="mt-0.5">
              Per MSR Aroma financial controls, approved and posted records cannot be edited or
              deleted. Corrections must be issued via a governed Credit Note or Sales Return.
            </p>
          </div>
        </div>
      )}

      {record.status === 'rejected' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
            <div>
              <p className="font-semibold">Sent Back / Rejection Reason</p>
              <p className="mt-0.5">
                {record.rejectionReason ?? 'Returned by approver for revision.'}
              </p>
            </div>
          </div>
          {caps.canEditDraft && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-300 bg-white text-red-800 hover:bg-red-100"
              onClick={() => {
                reopenRejectedToDraft(record.id, persona.name, persona.title);
                notify('Reopened as Draft', 'You can now edit line items and re-submit.', 'info');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen as Editable Draft
            </Button>
          )}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols: Party metadata + Line items + Documents */}
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Order & Party Metadata</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-lg border bg-slate-50 p-3">
                <span className="text-muted-foreground">Customer GSTIN</span>
                <p className="mt-0.5 font-mono font-semibold">{record.customerGstin}</p>
              </div>
              <div className="rounded-lg border bg-slate-50 p-3">
                <span className="text-muted-foreground">Place of Supply</span>
                <p className="mt-0.5 font-semibold">{record.placeOfSupplyName}</p>
              </div>
              <div className="rounded-lg border bg-slate-50 p-3">
                <span className="text-muted-foreground">Warehouse & Salesperson</span>
                <p className="mt-0.5 font-semibold">
                  {record.warehouse} · {record.salesperson}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Line Items & GST Breakdown</CardTitle>
              <CardDescription>
                Sample GST rates pending CA sign-off · Monetary values in INR
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-y bg-slate-50 text-[11px] uppercase text-muted-foreground">
                      <th className="px-4 py-2.5">SKU & Batch</th>
                      <th className="px-4 py-2.5">HSN</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Rate</th>
                      <th className="px-4 py-2.5 text-right">Disc</th>
                      <th className="px-4 py-2.5 text-right">Taxable</th>
                      <th className="px-4 py-2.5 text-right">GST</th>
                      <th className="px-4 py-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {record.lines.map((line) => {
                      const c = computeLineTotals(line);
                      return (
                        <tr key={line.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{line.productName}</p>
                            <p className="font-mono text-[10px] text-muted-foreground">
                              {line.skuCode} · Batch {line.batchNo}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono">{line.hsnCode}</td>
                          <td className="px-4 py-3 text-right font-mono">{line.qty}</td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(line.unitPrice)}</td>
                          <td className="px-4 py-3 text-right font-mono">{line.discountPct}%</td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(c.taxable)}</td>
                          <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                            {formatINR(c.gstAmt)} ({line.sampleGstPct}%)
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold">
                            {formatINR(c.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end border-t bg-slate-50/70 p-4">
                <div className="w-72 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxable Value:</span>
                    <span className="font-mono">{formatINR(totals.taxableAmount)}</span>
                  </div>
                  {totals.isIntraState ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">CGST (Sample):</span>
                        <span className="font-mono">{formatINR(totals.cgst)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">SGST (Sample):</span>
                        <span className="font-mono">{formatINR(totals.sgst)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">IGST (Sample):</span>
                      <span className="font-mono">{formatINR(totals.igst)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Round Off:</span>
                    <span className="font-mono">{formatINR(totals.roundOff)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1.5 text-sm font-bold text-primary">
                    <span>Grand Total:</span>
                    <span className="font-mono">{formatINR(totals.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Supporting Documents</CardTitle>
              <CardDescription>
                {isLocked
                  ? 'Attachments locked with posted record (read-only preview).'
                  : 'Upload customer PO, signed indent, or approval emails.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLocked ? (
                record.attachments.length > 0 ? (
                  <div className="space-y-2">
                    {record.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between rounded-lg border bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold">{att.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {att.sizeLabel} · Uploaded {att.uploadedAt}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            notify('Signed URL Preview (Demo)', `Viewing locked attachment ${att.name}.`, 'info')
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No documents attached to this record.</p>
                )
              ) : (
                <FileUploadPreview
                  label="Attach / Preview Supporting Documents"
                  initialFiles={record.attachments}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 4 cols: Approval Workflow + Transaction History */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Approval Workflow</CardTitle>
              <CardDescription>
                Maker-checker verification & rejection reason capture
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {record.status === 'submitted' ? (
                caps.canApprove ? (
                  <ApprovalActions
                    entityCode={record.orderNo}
                    entityLabel={record.customerName}
                    currentStatus="submitted"
                    onDecision={(decision, remarks) => {
                      decideOrder(record.id, decision, remarks, persona.name, persona.title);
                      notify(
                        `${record.orderNo} ${decision === 'approved' ? 'Approved' : 'Sent Back'} (Demo)`,
                        remarks,
                        decision === 'approved' ? 'success' : 'warning'
                      );
                    }}
                  />
                ) : (
                  <div className="rounded-xl border border-orange-200 bg-spice-50 p-3 text-spice-800">
                    Awaiting approval from Sales Manager / Admin / Accountant. Your current role (
                    <strong>{persona.title}</strong>) cannot approve orders.
                  </div>
                )
              ) : record.status === 'draft' ? (
                <div className="rounded-xl border bg-slate-50 p-3 text-muted-foreground">
                  Record is in <strong>Draft</strong>. Edit line items or submit for approval.
                </div>
              ) : record.status === 'rejected' ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                  <strong>Sent Back:</strong> {record.rejectionReason}
                </div>
              ) : (
                <ApprovalActions
                  entityCode={record.orderNo}
                  entityLabel={record.customerName}
                  currentStatus={record.status}
                  onDecision={() => {}}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                Transaction History
              </CardTitle>
              <CardDescription>Immutable audit & workflow timeline</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {record.history.map((evt) => (
                <div key={evt.id} className="relative border-l-2 border-forest-100 pl-3.5 pb-1">
                  <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-primary" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-primary">
                      {evt.action}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{evt.timestamp}</span>
                  </div>
                  <p className="mt-0.5 font-medium text-foreground">
                    {evt.actor} <span className="text-muted-foreground">({evt.role})</span>
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{evt.note}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <SalesPrintPreviewModal
        record={record}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />

      <ConfirmDialog
        open={creditNoteOpen}
        onOpenChange={setCreditNoteOpen}
        title={`Initiate Credit Note for ${record.invoiceNo}?`}
        description="Simulated Governance: Because posted invoices are immutable, this creates a Credit Note draft linked to the original invoice without altering historical books."
        confirmLabel="Create Credit Note Draft"
        onConfirm={() =>
          notify(
            'Credit Note Draft Created (Demo)',
            `Linked to ${record.invoiceNo} and routed to Accounts verification.`,
            'success'
          )
        }
      />
    </div>
  );
}
