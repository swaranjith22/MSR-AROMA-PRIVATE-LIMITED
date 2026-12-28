'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseStringINR } from '@/lib/money';
import {
  catalogApi,
  CatalogPriceHistoryEntry,
  CatalogProduct,
  CatalogSku,
  CatalogTaxConfig,
} from '@/services/catalog-api';

export default function ProductDetailPage() {
  const params = useParams<{ productId: string }>();
  const productId = params.productId;

  const [product, setProduct] = React.useState<CatalogProduct | null>(null);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [taxes, setTaxes] = React.useState<CatalogTaxConfig[]>([]);
  const [priceHistory, setPriceHistory] = React.useState<CatalogPriceHistoryEntry[]>([]);
  const [auditHistory, setAuditHistory] = React.useState<Array<{ id: string; action: string; createdAt: string }>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    Promise.all([
      catalogApi.product(productId),
      catalogApi.skus(productId),
      catalogApi.taxes().catch(() => [] as CatalogTaxConfig[]),
      catalogApi.priceHistory({ productId }).catch(() => [] as CatalogPriceHistoryEntry[]),
      catalogApi.productHistory(productId).catch(() => []),
    ])
      .then(([prod, skuRows, taxRows, priceRows, auditRows]) => {
        if (!active) return;
        setProduct(prod);
        setSkus(skuRows);
        setTaxes(taxRows.filter((t) => t.productId === productId));
        setPriceHistory(priceRows);
        setAuditHistory(auditRows);
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load product.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

  if (loading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading product master…</CardContent></Card>;
  if (error || !product) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error || 'Product not found.'}</p>
          <Button variant="outline" asChild><Link href="/products">Back to Products</Link></Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/products"><ArrowLeft className="h-4 w-4" />Back to Products</Link></Button>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">{product.name}</h1>
          <p className="text-sm text-muted-foreground font-mono">{product.code} · {product.kind.replaceAll('_', ' ')}</p>
        </div>
        <Badge variant={product.active ? 'success' : 'secondary'}>{product.active ? 'Active' : 'Inactive'}</Badge>
      </div>

      <Tabs defaultValue="skus">
        <TabsList>
          <TabsTrigger value="skus">SKUs ({skus.length})</TabsTrigger>
          <TabsTrigger value="price-history">Price History ({priceHistory.length})</TabsTrigger>
          <TabsTrigger value="tax">Tax Configurations ({taxes.length})</TabsTrigger>
          <TabsTrigger value="activity">Audit History ({auditHistory.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="skus" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-xs">
                <thead className="bg-muted/40"><tr>{['SKU Code', 'Pack Size', 'Units/Carton', 'Barcode', 'MRP', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {skus.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{s.code}</td>
                      <td className="px-3 py-3">{s.packSize}</td>
                      <td className="px-3 py-3">{s.unitsPerCarton}</td>
                      <td className="px-3 py-3 font-mono">{s.barcode || '—'}</td>
                      <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(s.mrpPaise)}</td>
                      <td className="px-3 py-3"><Badge variant={s.active ? 'success' : 'secondary'}>{s.active ? 'Active' : 'Inactive'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="price-history" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-xs">
                <thead className="bg-muted/40"><tr>{['Updated', 'SKU', 'Channel', 'Previous', 'New', 'Reason', 'Actor'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {priceHistory.length === 0 ? (
                    <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">No price changes recorded.</td></tr>
                  ) : priceHistory.map((row) => (
                    <tr key={row.id} className="border-t">
                      <td className="px-3 py-2">{new Date(row.changedAt).toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 font-mono">{row.sku.code}</td>
                      <td className="px-3 py-2">{row.priceList.channel}</td>
                      <td className="px-3 py-2 tabular-nums">{row.previousPaise ? formatPaiseStringINR(row.previousPaise) : 'Initial'}</td>
                      <td className="px-3 py-2 font-semibold tabular-nums">{formatPaiseStringINR(row.newPaise)}</td>
                      <td className="px-3 py-2">{row.reason}</td>
                      <td className="px-3 py-2">{row.changedBy.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tax" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-xs">
                <thead className="bg-muted/40"><tr>{['HSN', 'Classification', 'GST %', 'Effective From', 'Verification'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>
                  {taxes.map((t) => (
                    <tr key={t.id} className="border-t">
                      <td className="px-3 py-2 font-mono">{t.hsnCode}</td>
                      <td className="px-3 py-2">{t.classification}</td>
                      <td className="px-3 py-2">{t.gstRate}%</td>
                      <td className="px-3 py-2">{new Date(t.effectiveFrom).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-2"><Badge variant={t.verifiedAt ? 'success' : 'warning'}>{t.verifiedAt ? 'Verified' : 'Pending'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Audit Log</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {auditHistory.map((a) => (
                <div key={a.id} className="flex justify-between rounded border p-2.5">
                  <span className="font-mono font-medium">{a.action}</span>
                  <span className="text-muted-foreground">{new Date(a.createdAt).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
