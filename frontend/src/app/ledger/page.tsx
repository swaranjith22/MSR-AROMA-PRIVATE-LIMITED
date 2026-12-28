'use client';

import * as React from 'react';
import { Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiCustomerLedger, ApiOutstanding, commerceApi } from '@/services/commerce-api';

export default function LedgerPage() {
  const [dealers, setDealers] = React.useState<ApiOutstanding[]>([]);
  const [dealerId, setDealerId] = React.useState('');
  const [ledger, setLedger] = React.useState<ApiCustomerLedger>();
  const [loadingDealers, setLoadingDealers] = React.useState(true);
  const [loadingLedger, setLoadingLedger] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    commerceApi.outstanding()
      .then((rows) => {
        if (!active) return;
        setDealers(rows);
        const requestedDealer = new URLSearchParams(window.location.search).get('dealer');
        setDealerId(rows.some((row) => row.id === requestedDealer) ? requestedDealer! : rows[0]?.id ?? '');
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Dealer list could not be loaded.'); })
      .finally(() => { if (active) setLoadingDealers(false); });
    return () => { active = false; };
  }, []);

  React.useEffect(() => {
    if (!dealerId) {
      setLedger(undefined);
      return;
    }
    let active = true;
    setLoadingLedger(true);
    setError('');
    commerceApi.ledger(dealerId)
      .then((result) => { if (active) setLedger(result); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Ledger could not be loaded.'); })
      .finally(() => { if (active) setLoadingLedger(false); });
    return () => { active = false; };
  }, [dealerId]);

  const totalDebit = ledger?.entries.reduce((sum, entry) => sum + BigInt(entry.debitPaise), 0n).toString() ?? '0';
  const totalCredit = ledger?.entries.reduce((sum, entry) => sum + BigInt(entry.creditPaise), 0n).toString() ?? '0';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <Badge variant="outline">FINANCE</Badge>
          <h1 className="mt-2 text-2xl font-bold">Account Ledger</h1>
          <p className="text-sm text-muted-foreground">Immutable customer ledger entries and server-calculated running balance.</p>
        </div>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button>
      </div>
      <Card>
        <CardContent className="grid gap-4 p-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <p className="mb-1 text-xs text-muted-foreground">Authorized dealer</p>
            <Select value={dealerId} onValueChange={setDealerId} disabled={loadingDealers || dealers.length === 0}>
              <SelectTrigger><SelectValue placeholder="Select dealer" /></SelectTrigger>
              <SelectContent>{dealers.map((dealer) => <SelectItem key={dealer.id} value={dealer.id}>{dealer.dealerCode} · {dealer.businessName}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Closing balance</p>
            <p className="mt-1 text-lg font-bold">{formatPaiseStringINR(ledger?.closingBalancePaise ?? '0')}</p>
          </div>
        </CardContent>
      </Card>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Ledger debits</p><p className="mt-1 text-lg font-bold">{formatPaiseStringINR(totalDebit)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Ledger credits</p><p className="mt-1 text-lg font-bold">{formatPaiseStringINR(totalCredit)}</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Chronological account entries</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-xs">
            <thead className="bg-muted/40"><tr>{['Date', 'Type', 'Reference', 'Description', 'Debit', 'Credit', 'Running balance'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loadingLedger || loadingDealers ? (
                <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">Loading ledger…</td></tr>
              ) : !ledger || ledger.entries.length === 0 ? (
                <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Ledger data is unavailable.' : 'No ledger entries found.'}</td></tr>
              ) : ledger.entries.map((entry) => (
                <tr key={entry.id} className="border-t">
                  <td className="px-3 py-3">{new Date(entry.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-3 py-3"><Badge variant="outline">{entry.kind.replaceAll('_', ' ')}</Badge></td>
                  <td className="px-3 py-3 font-mono">{entry.sourceType} · {entry.sourceId.slice(0, 8)}</td>
                  <td className="px-3 py-3">{entry.description}</td>
                  <td className="px-3 py-3">{formatPaiseStringINR(entry.debitPaise)}</td>
                  <td className="px-3 py-3">{formatPaiseStringINR(entry.creditPaise)}</td>
                  <td className="px-3 py-3 font-medium">{formatPaiseStringINR(entry.runningBalancePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
