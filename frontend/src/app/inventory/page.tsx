'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiStockBalance, ApiStockMovement, ApiWarehouse, commerceApi } from '@/services/commerce-api';
import { catalogApi, CatalogSku } from '@/services/catalog-api';
import { useErpStore } from '@/store/use-erp-store';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function InventoryPage() {
  const canCreate = useErpStore((state) => state.currentUser?.permissions?.includes('inventory:CREATE') ?? false);
  const [balances, setBalances] = React.useState<ApiStockBalance[]>([]);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [movementPage, setMovementPage] = React.useState<{ data: ApiStockMovement[]; total: number; totalPages: number }>();
  const [page, setPage] = React.useState(1);
  const [skuId, setSkuId] = React.useState('');
  const [warehouseId, setWarehouseId] = React.useState('');
  const [quantity, setQuantity] = React.useState('1');
  const [batchNo, setBatchNo] = React.useState('');
  const [expiryDate, setExpiryDate] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const openingRequest = React.useRef<{ signature: string; key: string } | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stockRows, warehouseRows, movements, skuRows] = await Promise.all([
        commerceApi.stock(),
        commerceApi.warehouses(),
        commerceApi.stockMovements(page),
        canCreate ? catalogApi.skus() : Promise.resolve([]),
      ]);
      setBalances(stockRows);
      setWarehouses(warehouseRows);
      setMovementPage(movements);
      setSkus(skuRows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Inventory data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [canCreate, page]);

  React.useEffect(() => { void load(); }, [load]);

  const addOpeningStock = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      skuId,
      warehouseId,
      quantity,
      ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
      ...(expiryDate ? { expiryDate } : {}),
    };
    const signature = JSON.stringify(payload);
    if (!openingRequest.current || openingRequest.current.signature !== signature) {
      openingRequest.current = { signature, key: crypto.randomUUID() };
    }
    try {
      await commerceApi.openingStock({
        ...payload,
        idempotencyKey: openingRequest.current.key,
      });
      openingRequest.current = null;
      setQuantity('1');
      setBatchNo('');
      setExpiryDate('');
      setNotice('Opening stock recorded.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Opening stock could not be recorded.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <Badge variant="outline">OPERATIONS</Badge>
          <h1 className="mt-2 text-2xl font-bold">Inventory Control</h1>
          <p className="text-sm text-muted-foreground">PostgreSQL-backed warehouse balances and append-only stock movements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" asChild><Link href="/inventory/stock">Stock balances</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/warehouses">Warehouses</Link></Button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[
          ['Warehouses', warehouses.length],
          ['SKU batch balances', balances.length],
          ['Recorded movements', movementPage?.total ?? 0],
        ].map(([label, value]) => (
          <Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></CardContent></Card>
        ))}
      </div>
      {canCreate && (
        <Card>
          <CardHeader><CardTitle className="text-base">Record opening stock</CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-3 md:grid-cols-2 lg:grid-cols-5" onSubmit={addOpeningStock}>
              <div><Label htmlFor="opening-sku">SKU</Label><select id="opening-sku" required value={skuId} onChange={(event) => setSkuId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Select SKU</option>{skus.filter((sku) => sku.active).map((sku) => <option key={sku.id} value={sku.id}>{sku.code} · {sku.product.name}</option>)}</select></div>
              <div><Label htmlFor="opening-warehouse">Warehouse</Label><select id="opening-warehouse" required value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Select warehouse</option>{warehouses.filter((warehouse) => warehouse.active).map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.code} · {warehouse.name}</option>)}</select></div>
              <div><Label htmlFor="opening-quantity">Quantity</Label><Input id="opening-quantity" type="number" min="0.001" step="0.001" required value={quantity} onChange={(event) => setQuantity(event.target.value)} /></div>
              <div><Label htmlFor="opening-batch">Batch number</Label><Input id="opening-batch" value={batchNo} onChange={(event) => setBatchNo(event.target.value)} /></div>
              <div><Label htmlFor="opening-expiry">Expiry date</Label><Input id="opening-expiry" type="date" value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} /></div>
              <Button type="submit" disabled={saving || !skuId || !warehouseId}>{saving ? 'Saving…' : 'Record stock'}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle className="text-base">Stock balances by warehouse, SKU, and batch</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-xs">
            <thead className="bg-muted/40"><tr>{['Warehouse', 'SKU', 'Product', 'Batch', 'Expiry', 'Quantity'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">Loading stock balances…</td></tr>
              ) : balances.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Stock data is unavailable.' : 'No stock balances recorded.'}</td></tr>
              ) : balances.map((balance) => (
                <tr key={balance.id} className="border-t">
                  <td className="px-3 py-3">{balance.warehouse.code} · {balance.warehouse.name}</td>
                  <td className="px-3 py-3 font-mono">{balance.sku.code}</td>
                  <td className="px-3 py-3">{balance.sku.product.name}</td>
                  <td className="px-3 py-3">{balance.batchNo || '—'}</td>
                  <td className="px-3 py-3">{balance.expiryDate ? new Date(balance.expiryDate).toLocaleDateString('en-IN') : '—'}</td>
                  <td className="px-3 py-3 font-medium">{balance.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Stock movement history</CardTitle></CardHeader>
        <CardContent className="space-y-3 overflow-x-auto">
          <table className="w-full min-w-[900px] text-xs">
            <thead className="bg-muted/40"><tr>{['Reference', 'SKU', 'Batch', 'Warehouse', 'Movement', 'Quantity', 'Date'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">Loading stock movements…</td></tr>
              ) : !movementPage?.data.length ? (
                <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Movement data is unavailable.' : 'No stock movements recorded.'}</td></tr>
              ) : movementPage.data.map((movement) => (
                <tr key={movement.id} className="border-t">
                  <td className="px-3 py-3 font-mono">{movement.referenceType} · {movement.referenceId.slice(0, 8)}</td>
                  <td className="px-3 py-3">{movement.sku.code}</td>
                  <td className="px-3 py-3">{movement.batchNo || '—'}</td>
                  <td className="px-3 py-3">{movement.warehouse.name}</td>
                  <td className="px-3 py-3"><Badge variant="outline">{movement.kind}</Badge></td>
                  <td className="px-3 py-3">{movement.quantity}</td>
                  <td className="px-3 py-3">{new Date(movement.createdAt).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between">
            <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {page} of {Math.max(1, movementPage?.totalPages ?? 1)}</span>
            <Button size="sm" variant="outline" disabled={loading || page >= (movementPage?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
