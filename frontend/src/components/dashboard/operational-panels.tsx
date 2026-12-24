'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckSquare,
  Clock,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { QUICK_ACTION_LINKS } from '@/constants/navigation';
import { BUSINESS_ALERTS } from '@/data/mock-dashboard-data';
import { useErpStore } from '@/store/use-erp-store';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { cn } from '@/lib/utils';
import { QuickCreateKind } from '@/components/forms/quick-create-dialog';
import { ApproveConfirmationDialog } from '@/components/approvals/approval-action-dialogs';
import { ApprovalRequestRecord } from '@/types/approvals';

export function OperationalDashboardGrid({
  onOpenQuickCreate,
}: {
  onOpenQuickCreate: (kind: QuickCreateKind) => void;
}) {
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const approveApprovalRequest = useErpStore((s) => s.approveApprovalRequest);
  const currentUser = useErpStore((s) => s.currentUser);
  const pushToast = useErpStore((s) => s.pushToast);

  const [catFilter, setCatFilter] = React.useState<string>('All');
  const [confirmReq, setConfirmReq] = React.useState<ApprovalRequestRecord | null>(null);

  const canApprove =
    currentUser?.role === 'SUPER_ADMIN' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'GENERAL_MANAGER' ||
    currentUser?.role === 'SALES_MANAGER' ||
    currentUser?.role === 'ACCOUNTANT' ||
    currentUser?.role === 'STOCK_MANAGER';

  const openRequests = approvalRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Resubmitted'
  );

  const visibleApprovals = openRequests
    .filter((r) => {
      if (catFilter === 'All') return true;
      if (catFilter === 'Bills') return r.category === 'Bill Approvals';
      if (catFilter === 'Payments') return r.category === 'Payment Approvals';
      if (catFilter === 'Discounts') return r.category === 'Discount Approvals';
      if (catFilter === 'Returns') return r.category === 'Sales Returns';
      if (catFilter === 'Credit Notes') return r.category === 'Credit Notes';
      if (catFilter === 'Expenses') return r.category === 'Expense Approvals';
      return true;
    })
    .slice(0, 4);

  const handleQuickAction = (label: string, href: string) => {
    if (label === 'Create invoice') onOpenQuickCreate('new_invoice');
    else if (label === 'Receive payment') onOpenQuickCreate('receive_payment');
    else if (label === 'Add dealer') onOpenQuickCreate('add_dealer');
    else if (label === 'Create purchase') onOpenQuickCreate('purchase_order');
    else {
      pushToast(`Navigating to ${label}`, `Opening ${href} workspace.`, 'info');
    }
  };

  return (
    <section className="grid gap-5 lg:grid-cols-12">
      {/* Pending Approvals synchronized with centralized /approvals queue */}
      <Card className="lg:col-span-5 flex flex-col justify-between">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-primary" />
                Pending Approvals
              </CardTitle>
              <CardDescription>Bills, payments, discounts, returns & expenses</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="gold">{openRequests.length} Open</Badge>
              <Link href="/approvals" className="text-xs font-medium text-primary hover:underline">
                View All
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 pt-2">
            {['All', 'Bills', 'Payments', 'Discounts', 'Returns', 'Credit Notes', 'Expenses'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                    catFilter === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-muted-foreground hover:text-foreground'
                  )}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 flex-1">
          {visibleApprovals.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No pending items in {catFilter} category.
            </p>
          ) : (
            visibleApprovals.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-md border bg-secondary/35 p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/approvals?requestId=${item.requestId}`}
                      className="font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {item.requestId}
                    </Link>
                    <Badge variant="outline">{item.category}</Badge>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatDateIN(item.submissionDate)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-foreground">
                    {item.dealerOrSupplierName} ·{' '}
                    <span className="font-semibold tabular-nums">
                      {formatPaiseINR(item.amountPaise)}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {item.submittedByName} · {item.approvalStageLabel}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                    <Link
                      href={`/approvals?requestId=${item.requestId}`}
                      title="Inspect in Approval Centre"
                      aria-label={`Inspect ${item.requestId}`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {canApprove && item.workflowStage !== 'AWAITING_CHEQUE_CLEARANCE' && (
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7 text-status-success hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      title="Review & Confirm Approval"
                      aria-label={`Confirm approve ${item.requestId}`}
                      onClick={() => setConfirmReq(item)}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Business Alerts */}
      <Card className="lg:col-span-4 flex flex-col justify-between">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-status-warning" />
                Business Alerts
              </CardTitle>
              <CardDescription>Exceptions requiring operational attention</CardDescription>
            </div>
            <Link href="/notifications" className="text-xs font-medium text-primary hover:underline">
              View All
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5 flex-1">
          {BUSINESS_ALERTS.map((alert) => (
            <Link
              key={alert.id}
              href={alert.href}
              className="flex items-start justify-between gap-2.5 rounded-md border p-2.5 transition-colors hover:bg-secondary/50"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {alert.severity === 'danger' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
                ) : alert.severity === 'warning' ? (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                )}
                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-xs font-semibold leading-snug',
                      alert.severity === 'danger'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-foreground'
                    )}
                  >
                    {alert.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
                    {alert.detail}
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="lg:col-span-3 flex flex-col justify-between">
        <CardHeader className="pb-3">
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Frequent daily ERP tasks</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 lg:grid-cols-1 gap-2 flex-1">
          {QUICK_ACTION_LINKS.map((qa) => {
            const Icon = qa.icon;
            const opensModal =
              qa.label === 'Create invoice' ||
              qa.label === 'Receive payment' ||
              qa.label === 'Add dealer' ||
              qa.label === 'Create purchase';

            if (opensModal) {
              return (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() => handleQuickAction(qa.label, qa.href)}
                  className="flex items-center justify-between rounded-md border bg-secondary/35 px-3 py-2.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-primary shrink-0" />
                    {qa.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              );
            }

            return (
              <Link
                key={qa.label}
                href={qa.href}
                className="flex items-center justify-between rounded-md border bg-secondary/35 px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-primary shrink-0" />
                  {qa.label}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            );
          })}
        </CardContent>
      </Card>

      <ApproveConfirmationDialog
        request={confirmReq}
        mode="approve"
        onClose={() => setConfirmReq(null)}
        onConfirm={(remarks) => {
          if (!confirmReq) return;
          const res = approveApprovalRequest(confirmReq.id, remarks);
          pushToast(
            res.ok ? 'Approval Confirmed' : 'Blocked',
            res.message,
            res.ok ? 'success' : 'warning'
          );
          setConfirmReq(null);
        }}
      />
    </section>
  );
}
