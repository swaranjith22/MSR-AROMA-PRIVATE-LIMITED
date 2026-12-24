'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { FileUploadPreview } from '@/components/erp/file-upload-preview';
import { EmptyState } from '@/components/erp/states';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatDateIN, formatINR } from '@/lib/formatters';
import { ModuleDefinition } from './types';
import { useErpModuleStore } from './store';
import { ModulePrintPreviewModal } from './module-print-preview';

export function ModuleDetailView({
  definition,
  recordId,
}: {
  definition: ModuleDefinition;
  recordId: string;
}) {
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { notify } = usePrototypeToast();
  const { getRecords, decideRecord, postRecord, reopenToDraft, updateDraftRecord } =
    useErpModuleStore();

  const [printOpen, setPrintOpen] = React.useState(false);

  const perms = definition.getRolePermissions(persona.role);
  const records = getRecords(definition.slug, definition.initialRecords);
  const record = records.find((r) => r.id === recordId);

  if (!perms.canView) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">403 Restricted — {definition.name}</h1>
        <p className="text-xs text-muted-foreground">{perms.scopeDescription}</p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </Card>
    );
  }

  if (!record) {
    return (
      <EmptyState
        title={`${definition.singularName} Not Found`}
        description="This record was not found in local prototype state."
        actionLabel={`Back to ${definition.name}`}
        onAction={() => router.push(definition.route)}
      />
    );
  }

  if (perms.approvedOnly && record.status !== 'approved' && record.status !== 'posted') {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">403 Restricted — Approved Records Only</h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Role <strong>{persona.title}</strong> cannot view unapproved records ({record.code} is{' '}
          <strong>{record.status}</strong>).
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href={definition.route}>Back to {definition.name}</Link>
        </Button>
      </Card>
    );
  }

  const isLocked = record.status === 'approved' || record.status === 'posted';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="-ml-2 h-7 text-xs">
              <Link href={definition.route}>
                <ArrowLeft className="h-3.5 w-3.5" />
                {definition.name}
              </Link>
            </Button>
            <StatusBadge status={record.status} />
            {isLocked && (
              <Badge variant="success">
                <Lock className="h-3 w-3" /> Read-Only Locked
              </Badge>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
            {record.code} — {record.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Date: {formatDateIN(record.date)} · {record.category} · {record.ownerOrParty}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
            <Printer className="h-4 w-4" />
            Print Preview
          </Button>
          {perms.canExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                notify(
                  'Export Simulated',
                  `Exported ${record.code} (${definition.exportFormats[0]}).`,
                  'success'
                )
              }
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export
            </Button>
          )}
          {record.status === 'draft' && perms.canEditDraft && (
            <Button variant="secondary" size="sm" asChild>
              <Link href={`${definition.route}/${record.id}/edit`}>
                <Edit3 className="h-4 w-4" />
                Edit Draft
              </Link>
            </Button>
          )}
          {record.status === 'draft' && perms.canSubmit && (
            <Button
              size="sm"
              onClick={() => {
                updateDraftRecord(
                  definition.slug,
                  definition.initialRecords,
                  record.id,
                  { status: 'submitted' },
                  persona.name,
                  persona.title,
                  'SUBMITTED_FOR_APPROVAL',
                  'Submitted draft for approval.'
                );
                notify('Submitted for Approval (Demo)', `${record.code} queued for review.`, 'success');
              }}
            >
              <Send className="h-4 w-4" />
              Submit Draft
            </Button>
          )}
          {record.status === 'approved' && perms.canPost && (
            <Button
              variant="spice"
              size="sm"
              onClick={() => {
                postRecord(
                  definition.slug,
                  definition.initialRecords,
                  record.id,
                  persona.name,
                  persona.title
                );
                notify('Posted & Locked (Demo)', `${record.code} is now immutable.`, 'success');
              }}
            >
              <ShieldCheck className="h-4 w-4" />
              Post & Lock Record
            </Button>
          )}
        </div>
      </div>

      {/* Immutability Banner */}
      {isLocked && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <Lock className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Approved / Posted Record Is Read-Only</p>
            <p className="mt-0.5">
              This record is protected against direct edits or deletion. Any post-approval
              correction requires a governed reversal, credit/debit note, or new revision.
            </p>
          </div>
        </div>
      )}

      {/* Rejection Reason Banner */}
      {record.status === 'rejected' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
            <div>
              <p className="font-semibold">Sent Back / Rejection Reason</p>
              <p className="mt-0.5">
                {record.rejectionReason ?? 'Returned for correction by approver.'}
              </p>
            </div>
          </div>
          {perms.canEditDraft && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-300 bg-white text-red-800 hover:bg-red-100"
              onClick={() => {
                reopenToDraft(
                  definition.slug,
                  definition.initialRecords,
                  record.id,
                  persona.name,
                  persona.title
                );
                notify('Reopened as Draft', 'You can now edit this record.', 'info');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen as Draft
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-5">
          {/* Structured Metadata */}
          <Card>
            <CardHeader>
              <CardTitle>{definition.singularName} Attributes & Details</CardTitle>
              <CardDescription>{record.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border bg-slate-50 p-3">
                <span className="text-muted-foreground">{definition.amountLabel}</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-primary">
                  {record.amountDisplay ??
                    (definition.amountIsCurrency !== false
                      ? formatINR(record.amount)
                      : record.amount.toLocaleString('en-IN'))}
                </p>
              </div>
              <div className="rounded-lg border bg-slate-50 p-3">
                <span className="text-muted-foreground">Owner / Counterparty</span>
                <p className="mt-0.5 font-semibold">{record.ownerOrParty}</p>
              </div>
              {definition.formFields.map((f) => (
                <div key={f.key} className="rounded-lg border bg-slate-50 p-3">
                  <span className="text-muted-foreground">{f.label}</span>
                  <p className="mt-0.5 font-medium">
                    {f.type === 'date'
                      ? formatDateIN(String(record.fields[f.key] ?? ''))
                      : String(record.fields[f.key] ?? '—')}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Line Items */}
          {record.lines && record.lines.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{definition.lineSectionTitle ?? 'Line Items'}</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-y bg-slate-50 text-[11px] uppercase text-muted-foreground">
                        <th className="px-4 py-2.5">Item / Account</th>
                        <th className="px-4 py-2.5">Code / HSN</th>
                        <th className="px-4 py-2.5 text-right">Qty</th>
                        <th className="px-4 py-2.5 text-right">
                          {definition.lineRateLabel ?? 'Rate (₹)'}
                        </th>
                        <th className="px-4 py-2.5 text-right">
                          {definition.lineTaxLabel ?? 'Tax %'}
                        </th>
                        <th className="px-4 py-2.5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {record.lines.map((line) => (
                        <tr key={line.id}>
                          <td className="px-4 py-3 font-semibold">{line.itemLabel}</td>
                          <td className="px-4 py-3 font-mono">{line.codeOrHsn}</td>
                          <td className="px-4 py-3 text-right font-mono">{line.qty}</td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(line.rate)}</td>
                          <td className="px-4 py-3 text-right font-mono">{line.taxOrPct}%</td>
                          <td className="px-4 py-3 text-right font-mono font-semibold">
                            {formatINR(line.qty * line.rate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Supporting Documents */}
          <Card>
            <CardHeader>
              <CardTitle>Supporting Documents</CardTitle>
              <CardDescription>
                {isLocked
                  ? 'Locked attachments (read-only preview).'
                  : 'Attach proofs, certificates, bills, or signed challans.'}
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
                            notify('Signed URL Preview (Demo)', `Viewing ${att.name}.`, 'info')
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No documents attached.</p>
                )
              ) : (
                <FileUploadPreview
                  label="Attach / Preview Documents"
                  initialFiles={record.attachments}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Approval Workflow & History */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Approval Workflow</CardTitle>
              <CardDescription>Maker-checker sign-off & rejection reason</CardDescription>
            </CardHeader>
            <CardContent className="text-xs">
              {record.status === 'submitted' ? (
                perms.canApprove ? (
                  <ApprovalActions
                    entityCode={record.code}
                    entityLabel={definition.singularName}
                    currentStatus="submitted"
                    onDecision={(decision, remarks) => {
                      decideRecord(
                        definition.slug,
                        definition.initialRecords,
                        record.id,
                        decision,
                        remarks,
                        persona.name,
                        persona.title
                      );
                      notify(
                        `${record.code} ${decision === 'approved' ? 'Approved' : 'Sent Back'} (Demo)`,
                        remarks,
                        decision === 'approved' ? 'success' : 'warning'
                      );
                    }}
                  />
                ) : (
                  <div className="rounded-xl border border-orange-200 bg-spice-50 p-3 text-spice-800">
                    Awaiting approval. Role <strong>{persona.title}</strong> cannot approve in{' '}
                    {definition.name}.
                  </div>
                )
              ) : record.status === 'draft' ? (
                <div className="rounded-xl border bg-slate-50 p-3 text-muted-foreground">
                  Record is in <strong>Draft</strong>. Edit or submit for approval.
                </div>
              ) : record.status === 'rejected' ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                  <strong>Sent Back:</strong> {record.rejectionReason}
                </div>
              ) : (
                <ApprovalActions
                  entityCode={record.code}
                  entityLabel={definition.singularName}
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
              <CardDescription>Append-only audit & workflow trail</CardDescription>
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

      <ModulePrintPreviewModal
        definition={definition}
        record={record}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </div>
  );
}
