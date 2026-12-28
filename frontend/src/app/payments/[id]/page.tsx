'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { downloadPaymentReceiptPdf } from '@/lib/erp-documents';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiPayment, commerceApi } from '@/services/commerce-api';
import { settingsApi } from '@/services/settings-api';

export default function PaymentDetailPage() {
  const params = useParams<{ id: string }>();
  const [payment, setPayment] = React.useState<ApiPayment | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    commerceApi.payments(1, { limit: 100 })
      .then((res) => {
        if (!active) return;
        const found = res.data.find((p) => p.id === params.id || p.receiptNumber === params.id) ?? null;
        setPayment(found);
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load payment.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id]);

  if (loading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading receipt…</CardContent></Card>;
  if (error || !payment) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p className="text-sm text-destructive">{error || 'Payment receipt not found.'}</p>
          <Button variant="outline" asChild><Link href="/receive-payments"><ArrowLeft className="h-4 w-4" />Payments</Link></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild><Link href="/receive-payments"><ArrowLeft className="h-4 w-4" />Payments</Link></Button>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            const profile = await settingsApi.profile().catch(() => undefined);
            await downloadPaymentReceiptPdf(payment, profile);
          }}
        >
          <Download className="h-4 w-4" />Download Receipt PDF
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <h1 className="font-heading text-2xl font-bold">{payment.receiptNumber}</h1>
        <Badge variant="outline">{payment.status.replaceAll('_', ' ')}</Badge>
      </div>
      <Card>
        <CardContent className="grid gap-3 p-4 text-sm md:grid-cols-3">
          <p><span className="text-xs text-muted-foreground">Dealer</span><br /><strong>{payment.dealer.businessName}</strong></p>
          <p><span className="text-xs text-muted-foreground">Amount</span><br /><strong className="tabular-nums">{formatPaiseStringINR(payment.amountPaise)}</strong></p>
          <p><span className="text-xs text-muted-foreground">Method / Reference</span><br /><strong>{payment.method} · {payment.reference || '—'}</strong></p>
        </CardContent>
      </Card>
    </div>
  );
}
