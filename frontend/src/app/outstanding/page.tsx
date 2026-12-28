'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiOutstanding, commerceApi } from '@/services/commerce-api';

export default function OutstandingPage() {
  const [dealers, setDealers] = React.useState<ApiOutstanding[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    commerceApi.outstanding()
      .then((rows) => { if (active) setDealers(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Balances could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const receivables = dealers.filter((dealer) => BigInt(dealer.outstandingPaise) > 0n);
  const advances = dealers.filter((dealer) => BigInt(dealer.outstandingPaise) < 0n);
  const totalReceivable = receivables.reduce((sum, dealer) => sum + BigInt(dealer.outstandingPaise), 0n).toString();
  const totalAdvance = advances.reduce((sum, dealer) => sum - BigInt(dealer.outstandingPaise), 0n).toString();

  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <div>
          <Badge variant="outline">FINANCE</Badge>
          <h1 className="mt-2 text-2xl font-bold">Outstanding Balances</h1>
          <p className="text-sm text-muted-foreground">Balances calculated from the authorized customer ledger.</p>
        </div>
        <Button variant="outline" asChild><Link href="/ledger">Account ledger</Link></Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total receivable', formatPaiseStringINR(totalReceivable)],
          ['Dealers owing', receivables.length],
          ['Advance balances', formatPaiseStringINR(totalAdvance)],
          ['Dealers with advance', advances.length],
        ].map(([label, value]) => (
          <Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Dealer balances</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs">
            <thead className="bg-muted/40"><tr>{['Dealer code', 'Dealer', 'Balance', 'Type', 'Ledger'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">Loading authorized balances…</td></tr>
              ) : dealers.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Balance data is unavailable.' : 'No dealer balances found.'}</td></tr>
              ) : dealers.map((dealer) => {
                const balance = BigInt(dealer.outstandingPaise);
                return (
                  <tr key={dealer.id} className="border-t">
                    <td className="px-3 py-3 font-mono">{dealer.dealerCode}</td>
                    <td className="px-3 py-3">{dealer.businessName}</td>
                    <td className="px-3 py-3 font-medium">{formatPaiseStringINR(dealer.outstandingPaise)}</td>
                    <td className="px-3 py-3"><Badge variant={balance > 0n ? 'warning' : balance < 0n ? 'secondary' : 'outline'}>{balance > 0n ? 'Receivable' : balance < 0n ? 'Advance' : 'Settled'}</Badge></td>
                    <td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/ledger?dealer=${encodeURIComponent(dealer.id)}`}>View ledger</Link></Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">Aging buckets are not shown until invoice due dates and payment terms are available in the persistent model.</p>
    </div>
  );
}
