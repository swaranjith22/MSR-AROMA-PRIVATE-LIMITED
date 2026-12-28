'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { commerceApi, ApiStockBalance, ApiWarehouse } from '@/services/commerce-api';

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [balances, setBalances] = React.useState<ApiStockBalance[]>([]);
  const [code, setCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [warehouseRows, stockRows] = await Promise.all([commerceApi.warehouses(), commerceApi.stock()]);
      setWarehouses(warehouseRows);
      setBalances(stockRows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Warehouse data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  const createWarehouse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await commerceApi.createWarehouse({ code: code.trim(), name: name.trim() });
      setCode('');
      setName('');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Warehouse could not be created.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="outline">OPERATIONS</Badge>
        <h1 className="mt-2 text-2xl font-bold">Warehouses</h1>
        <p className="text-sm text-muted-foreground">Manage warehouse records and inspect their recorded stock balances.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="text-base">Add warehouse</CardTitle></CardHeader>
        <CardContent>
          <form className="flex flex-wrap gap-2" onSubmit={createWarehouse}>
            <Input className="max-w-48" placeholder="Warehouse code" aria-label="Warehouse code" required value={code} onChange={(event) => setCode(event.target.value)} />
            <Input className="max-w-72" placeholder="Warehouse name" aria-label="Warehouse name" required value={name} onChange={(event) => setName(event.target.value)} />
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create warehouse'}</Button>
          </form>
        </CardContent>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? <Card><CardContent className="p-5 text-sm text-muted-foreground">Loading warehouses…</CardContent></Card>
          : warehouses.length === 0 ? <Card><CardContent className="p-5 text-sm text-muted-foreground">No warehouses found.</CardContent></Card>
            : warehouses.map((warehouse) => (
              <Card key={warehouse.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{warehouse.name}</p>
                    <Badge variant={warehouse.active ? 'default' : 'secondary'}>{warehouse.active ? 'Active' : 'Inactive'}</Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{warehouse.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {balances.filter((balance) => balance.warehouseId === warehouse.id).length} SKU batch balance rows
                  </p>
                </CardContent>
              </Card>
            ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Stock by warehouse</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-muted/40"><tr>{['Warehouse', 'SKU', 'Product', 'Batch', 'Expiry', 'Quantity'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">Loading stock…</td></tr>
                : balances.length === 0 ? <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">{error ? 'Stock data is unavailable.' : 'No stock balances recorded.'}</td></tr>
                  : balances.map((balance) => (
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
    </div>
  );
}
