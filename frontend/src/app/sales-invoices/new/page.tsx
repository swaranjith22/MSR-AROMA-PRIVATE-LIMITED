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
import { catalogApi, CatalogSku } from '@/services/catalog-api';
import { ApiDealer, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

function percentToBasisPoints(value: string) {
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(value)) throw new Error('Enter a discount percentage with up to two decimal places.')
  const [whole, fractional = ''] = value.split('.')
  const basisPoints = Number(whole) * 100 + Number(fractional.padEnd(2, '0'))
  if (basisPoints > 10000) throw new Error('Discount cannot exceed 100%.')
  return basisPoints
}

export default function NewInvoicePage() {
  const router = useRouter();
  const pushToast = useErpStore((state) => state.pushToast);
  const [dealers, setDealers] = React.useState<ApiDealer[]>([]);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [dealerId, setDealerId] = React.useState('');
  const [skuId, setSkuId] = React.useState('');
  const [quantity, setQuantity] = React.useState('20');
  const [discount, setDiscount] = React.useState('0');
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    Promise.all([commerceApi.dealers(), catalogApi.skus()])
      .then(([dealerRows, skuRows]) => {
        if (!active) return;
        setDealers(dealerRows);
        setSkus(skuRows.filter((sku) => sku.active));
        setDealerId(dealerRows[0]?.id ?? '');
        setSkuId(skuRows.find((sku) => sku.active)?.id ?? '');
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Dealer and SKU data could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function submit() {
    setError('');
    let discountBasisPoints: number;
    try {
      discountBasisPoints = percentToBasisPoints(discount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Discount is invalid.');
      return;
    }
    if (!dealerId || !skuId) {
      setError('Choose an authorized dealer and active SKU.');
      return;
    }
    if (!/^\d+(?:\.\d{1,3})?$/.test(quantity) || Number(quantity) <= 0) {
      setError('Quantity must be positive and have at most three decimal places.');
      return;
    }

    setSubmitting(true);
    try {
      const invoice = await commerceApi.createInvoice({
        dealerId,
        idempotencyKey: globalThis.crypto.randomUUID(),
        items: [{ skuId, quantity, discountBasisPoints }],
      });
      pushToast('Invoice submitted', `${invoice.invoiceNumber} · ${invoice.status.replaceAll('_', ' ')}`, 'success');
      router.push('/sales-invoices');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Invoice submission failed.';
      setError(message);
      pushToast('Invoice submission failed', message, 'warning');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedDealer = dealers.find((dealer) => dealer.id === dealerId);
  const selectedSku = skus.find((sku) => sku.id === skuId);

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/sales-invoices"><ArrowLeft className="h-4 w-4" />Sales Invoices</Link></Button>
      <div>
        <h1 className="text-2xl font-bold">New Sales Invoice</h1>
        <p className="text-sm text-muted-foreground">Pricing, tax, totals, and approval requirements are calculated and enforced by the server.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading authorized dealers and SKUs…</CardContent></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Invoice line</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div>
                <Label>Dealer</Label>
                <Select value={dealerId} onValueChange={setDealerId}>
                  <SelectTrigger><SelectValue placeholder="Select dealer" /></SelectTrigger>
                  <SelectContent>{dealers.map((dealer) => <SelectItem key={dealer.id} value={dealer.id}>{dealer.businessName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>SKU</Label>
                <Select value={skuId} onValueChange={setSkuId}>
                  <SelectTrigger><SelectValue placeholder="Select SKU" /></SelectTrigger>
                  <SelectContent>{skus.map((sku) => <SelectItem key={sku.id} value={sku.id}>{sku.code} · {sku.packSize}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Quantity</Label><Input inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></div>
              <div><Label>Discount %</Label><Input inputMode="decimal" value={discount} onChange={(event) => setDiscount(event.target.value)} /></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Submission</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>Dealer: <strong>{selectedDealer?.businessName ?? '—'}</strong></p>
              <p>SKU: <strong>{selectedSku?.code ?? '—'}</strong></p>
              <p>Quantity: <strong>{quantity}</strong></p>
              <p className="text-xs text-muted-foreground">Final dealer pricing and configured tax are returned by the backend. A discount above company policy requires approval.</p>
              <Button className="w-full" disabled={submitting || loading || !dealers.length || !skus.length} onClick={() => void submit()}>
                {submitting ? 'Submitting…' : 'Submit for Approval'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
