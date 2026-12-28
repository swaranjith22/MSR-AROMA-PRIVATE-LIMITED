'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { downloadPaymentReceiptPdf } from '@/lib/erp-documents';
import { ApiPayment, commerceApi } from '@/services/commerce-api';
import { settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

function statusLabel(status: ApiPayment['status']) {
  return {
    PENDING_APPROVAL: 'Pending Approval',
    APPROVED: 'Cleared',
    AWAITING_CLEARANCE: 'Awaiting Clearance',
    REJECTED: 'Rejected',
    BOUNCED: 'Bounced',
    REVERSED: 'Reversed',
  }[status];
}

function sumPaise(payments: ApiPayment[]) {
  return payments.reduce((sum, payment) => sum + BigInt(payment.amountPaise), 0n).toString();
}

export default function PaymentsPage() {
  const pushToast = useErpStore((state) => state.pushToast);
  const permissions = useErpStore((state) => state.currentUser?.permissions ?? []);
  const canApprove = permissions.includes('payments:APPROVE');
  const canReject = permissions.includes('payments:REJECT');
  const canReverse = permissions.includes('payments:CANCEL');

  const [page, setPage] = React.useState(1);
  const [result, setResult] = React.useState<{ data: ApiPayment[]; totalPages: number }>();
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string>();
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setResult(await commerceApi.payments(page));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payments could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  React.useEffect(() => { void load(); }, [load]);

  async function decide(payment: ApiPayment, action: 'approve' | 'reject' | 'clear' | 'bounce' | 'reverse') {
    const needsReason = action === 'reject' || action === 'bounce' || action === 'reverse';
    const reason = needsReason ? window.prompt(`Reason for ${action} (${payment.receiptNumber})`)?.trim() : undefined;
    if (needsReason && !reason) return;
    setBusyId(payment.id);
    setError('');
    try {
      if (action === 'approve') await commerceApi.approvePayment(payment.id);
      else if (action === 'clear') await commerceApi.clearCheque(payment.id);
      else if (action === 'bounce') await commerceApi.bounceCheque(payment.id, reason!);
      else if (action === 'reverse') await commerceApi.reversePayment(payment.id, reason!);
      else await commerceApi.rejectPayment(payment.id, reason!);
      pushToast('Payment updated', `${payment.receiptNumber} was updated in PostgreSQL.`, 'success');
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Payment action failed.';
      setError(message);
      pushToast('Payment action failed', message, 'warning');
    } finally {
      setBusyId(undefined);
    }
  }

  const payments = result?.data ?? [];
  const approved = payments.filter((payment) => payment.status === 'APPROVED');
  const pending = payments.filter((payment) => payment.status === 'PENDING_APPROVAL');
  const clearance = payments.filter((payment) => payment.status === 'AWAITING_CLEARANCE');

  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <div>
          <Badge variant="outline">FINANCE</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Payment Collections</h1>
          <p className="text-sm text-muted-foreground">Approved receipts reduce balances; pending/bounced/reversed receipts do not.</p>
        </div>
        <Button asChild><Link href="/payments/new">New Payment</Link></Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Approved on page', formatPaiseStringINR(sumPaise(approved))],
          ['Pending on page', formatPaiseStringINR(sumPaise(pending))],
          ['Cleared receipts', approved.length],
          ['Awaiting clearance', clearance.length],
        ].map(([label, value]) => (
          <Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold tabular-nums">{value}</p></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Payment register</CardTitle></CardHeader>
        <CardContent className="space-y-3 overflow-x-auto">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <table className="w-full min-w-[960px] text-xs">
            <thead className="bg-muted/40"><tr>{['Receipt', 'Dealer', 'Date', 'Method', 'Reference', 'Amount', 'Status', 'Actions'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Loading payments…</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Payment data is unavailable.' : 'No payments found.'}</td></tr>
              ) : payments.map((payment) => (
                <tr key={payment.id} className="border-t">
                  <td className="px-3 py-3 font-mono">{payment.receiptNumber}</td>
                  <td className="px-3 py-3">{payment.dealer.businessName}</td>
                  <td className="px-3 py-3">{new Date(payment.collectedAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-3 py-3">{payment.method.replace('_', ' ')}</td>
                  <td className="px-3 py-3">
                    {payment.reference || '—'}
                    {(payment.rejectionReason || payment.bouncedReason || payment.reversalReason) && (
                      <p className="text-[11px] text-destructive">
                        {payment.rejectionReason || payment.bouncedReason || payment.reversalReason}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 font-medium tabular-nums">{formatPaiseStringINR(payment.amountPaise)}</td>
                  <td className="px-3 py-3"><Badge variant={payment.status === 'APPROVED' ? 'success' : payment.status === 'BOUNCED' || payment.status === 'REVERSED' || payment.status === 'REJECTED' ? 'danger' : 'warning'}>{statusLabel(payment.status)}</Badge></td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {payment.status === 'PENDING_APPROVAL' && (
                        <>
                          {canApprove && <Button size="sm" disabled={busyId === payment.id} onClick={() => void decide(payment, 'approve')}>Approve</Button>}
                          {canReject && <Button size="sm" variant="outline" disabled={busyId === payment.id} onClick={() => void decide(payment, 'reject')}>Reject</Button>}
                        </>
                      )}
                      {payment.status === 'AWAITING_CLEARANCE' && (
                        <>
                          {canApprove && <Button size="sm" disabled={busyId === payment.id} onClick={() => void decide(payment, 'clear')}>Clear cheque</Button>}
                          {canReject && <Button size="sm" variant="outline" disabled={busyId === payment.id} onClick={() => void decide(payment, 'bounce')}>Mark bounced</Button>}
                        </>
                      )}
                      {payment.status === 'APPROVED' && (
                        <>
                          {payment.method === 'CHEQUE' && canReject && (
                            <Button size="sm" variant="outline" disabled={busyId === payment.id} onClick={() => void decide(payment, 'bounce')}>Bounce</Button>
                          )}
                          {canReverse && (
                            <Button size="sm" variant="ghost" disabled={busyId === payment.id} onClick={() => void decide(payment, 'reverse')}>Reverse</Button>
                          )}
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const profile = await settingsApi.profile().catch(() => undefined);
                          await downloadPaymentReceiptPdf(payment, profile);
                        }}
                      >
                        Receipt PDF
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {page} of {Math.max(1, result?.totalPages ?? 1)}</span>
            <Button variant="outline" size="sm" disabled={loading || page >= (result?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
