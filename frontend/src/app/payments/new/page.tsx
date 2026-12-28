'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiDealer, ApiPayment, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

function rupeesToPaise(value: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw new Error('Enter a valid amount with at most two decimal places.');
  const [rupees, fractional = ''] = value.split('.');
  const paise = BigInt(rupees) * 100n + BigInt(fractional.padEnd(2, '0'));
  if (paise <= 0n) throw new Error('Payment amount must be greater than zero.');
  return paise.toString();
}

export default function NewPaymentPage() {
  const router = useRouter();
  const pushToast = useErpStore((state) => state.pushToast);
  const [dealers, setDealers] = React.useState<ApiDealer[]>([]);
  const [balances, setBalances] = React.useState<Map<string, string>>(new Map());
  const [dealerId, setDealerId] = React.useState('');
  const [method, setMethod] = React.useState<ApiPayment['method']>('UPI');
  const [amount, setAmount] = React.useState('');
  const [reference, setReference] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    Promise.all([commerceApi.dealers(), commerceApi.outstanding()])
      .then(([dealerRows, outstandingRows]) => {
        if (!active) return;
        setDealers(dealerRows);
        setBalances(new Map(outstandingRows.map((row) => [row.id, row.outstandingPaise])));
        setDealerId(dealerRows[0]?.id ?? '');
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Dealer balances could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit() {
    let amountPaise: string;
    try {
      amountPaise = rupeesToPaise(amount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payment amount is invalid.');
      return;
    }
    if (!dealerId) {
      setError('Choose an authorized dealer.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payment = await commerceApi.createPayment({
        dealerId,
        method,
        amountPaise,
        collectedAt: new Date().toISOString(),
        reference: reference.trim(),
        idempotencyKey: globalThis.crypto.randomUUID(),
      });
      pushToast('Payment submitted', `${payment.receiptNumber} is pending approval.`, 'success');
      router.push('/receive-payments');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Payment submission failed.';
      setError(message);
      pushToast('Payment submission failed', message, 'warning');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedDealer = dealers.find((dealer) => dealer.id === dealerId);
  const outstandingPaise = balances.get(dealerId) ?? '0';

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/receive-payments"><ArrowLeft className="h-4 w-4" />Payments</Link></Button>
      <div>
        <h1 className="text-2xl font-bold">New Payment Collection</h1>
        <p className="text-sm text-muted-foreground">Payments remain pending until approved. Cheques affect balances only after clearance.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading authorized dealers and balances…</CardContent></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Collection details</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div>
                <Label>Dealer</Label>
                <Select value={dealerId} onValueChange={setDealerId}>
                  <SelectTrigger><SelectValue placeholder="Select dealer" /></SelectTrigger>
                  <SelectContent>{dealers.map((dealer) => <SelectItem key={dealer.id} value={dealer.id}>{dealer.businessName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Payment method</Label>
                <Select value={method} onValueChange={(value) => setMethod(value as ApiPayment['method'])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Amount (₹)</Label><Input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
              <div><Label>Transaction reference</Label><Input value={reference} onChange={(event) => setReference(event.target.value)} /></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Dealer balance</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>Dealer: <strong>{selectedDealer?.businessName ?? '—'}</strong></p>
              <p>Current outstanding: <strong>{formatPaiseStringINR(outstandingPaise)}</strong></p>
              <p className="text-xs text-muted-foreground">The backend allocates approved collections to open invoices. Pending and uncleared cheque payments do not reduce this balance.</p>
              <Button className="w-full" disabled={submitting || loading || !dealers.length} onClick={() => void submit()}>
                {submitting ? 'Submitting…' : 'Submit for Approval'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
