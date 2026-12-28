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
  const totalOverdue = dealers.reduce((sum, dealer) => sum + BigInt(dealer.overduePaise ?? '0'), 0n).toString();
  const totalAdvance = advances.reduce((sum, dealer) => sum - BigInt(dealer.outstandingPaise), 0n).toString();

  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <div>
          <Badge variant="outline">FINANCE · RECEIVABLE AGING</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Outstanding Balances & Aging</h1>
          <p className="text-sm text-muted-foreground">Balances calculated from the authorized customer ledger and approved invoice due dates.</p>
        </div>
        <Button variant="outline" asChild><Link href="/ledger">Account ledger</Link></Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total receivable', formatPaiseStringINR(totalReceivable)],
          ['Overdue (> due date)', formatPaiseStringINR(totalOverdue)],
          ['Advance balances', formatPaiseStringINR(totalAdvance)],
          ['Dealers owing', String(receivables.length)],
        ].map(([label, value]) => (
          <Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold tabular-nums">{value}</p></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Dealer balances & invoice aging buckets</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-xs">
            <thead className="bg-muted/40">
              <tr>
                {['Dealer code', 'Dealer', 'Current', '1–30d', '31–60d', '61–90d', '90+d', 'Overdue', 'Ledger Net', 'Type', 'Action'].map((heading) => (
                  <th key={heading} className="px-3 py-2 text-left">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">Loading authorized balances…</td></tr>
              ) : dealers.length === 0 ? (
                <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Balance data is unavailable.' : 'No dealer balances found.'}</td></tr>
              ) : dealers.map((dealer) => {
                const balance = BigInt(dealer.outstandingPaise);
                const overdue = BigInt(dealer.overduePaise ?? '0');
                return (
                  <tr key={dealer.id} className="border-t">
                    <td className="px-3 py-3 font-mono">{dealer.dealerCode}</td>
                    <td className="px-3 py-3"><Link href={`/dealers/${dealer.id}`} className="font-medium text-primary hover:underline">{dealer.businessName}</Link></td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(dealer.currentPaise ?? '0')}</td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(dealer.bucket1To30Paise ?? '0')}</td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(dealer.bucket31To60Paise ?? '0')}</td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(dealer.bucket61To90Paise ?? '0')}</td>
                    <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(dealer.bucket90PlusPaise ?? '0')}</td>
                    <td className={`px-3 py-3 tabular-nums font-semibold ${overdue > 0n ? 'text-destructive' : ''}`}>{formatPaiseStringINR(dealer.overduePaise ?? '0')}</td>
                    <td className="px-3 py-3 font-bold tabular-nums">{formatPaiseStringINR(dealer.outstandingPaise)}</td>
                    <td className="px-3 py-3"><Badge variant={balance > 0n ? 'warning' : balance < 0n ? 'secondary' : 'outline'}>{balance > 0n ? 'Receivable' : balance < 0n ? 'Advance' : 'Settled'}</Badge></td>
                    <td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/ledger?dealer=${encodeURIComponent(dealer.id)}`}>Ledger</Link></Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
