'use client';

import * as React from 'react';
import Link from 'next/link';
import { Edit3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { commerceApi, ApiStockBalance, ApiWarehouse } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

export default function WarehousesPage() {
  const pushToast = useErpStore((s) => s.pushToast);
  const permissions = useErpStore((s) => s.currentUser?.permissions ?? []);
  const canCreate = permissions.includes('inventory:CREATE');
  const canUpdate = permissions.includes('inventory:UPDATE');

  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [balances, setBalances] = React.useState<ApiStockBalance[]>([]);
  const [code, setCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [city, setCity] = React.useState('');
  const [state, setState] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const [editing, setEditing] = React.useState<ApiWarehouse | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editAddress, setEditAddress] = React.useState('');
  const [editCity, setEditCity] = React.useState('');
  const [editState, setEditState] = React.useState('');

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
      await commerceApi.createWarehouse({
        code: code.trim(),
        name: name.trim(),
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(state.trim() ? { state: state.trim() } : {}),
      });
      setCode('');
      setName('');
      setCity('');
      setState('');
      pushToast('Warehouse created', 'Depot added to PostgreSQL.', 'success');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Warehouse could not be created.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (w: ApiWarehouse) => {
    setEditing(w);
    setEditName(w.name);
    setEditAddress(w.address ?? '');
    setEditCity(w.city ?? '');
    setEditState(w.state ?? '');
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      await commerceApi.updateWarehouse(editing.id, {
        version: editing.version,
        name: editName.trim(),
        address: editAddress.trim(),
        city: editCity.trim(),
        state: editState.trim(),
      });
      pushToast('Warehouse updated', `${editName.trim()} updated.`, 'success');
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Warehouse update failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (w: ApiWarehouse) => {
    setSaving(true);
    setError('');
    try {
      await commerceApi.updateWarehouse(w.id, { version: w.version, active: !w.active });
      pushToast('Warehouse status updated', `${w.name} is now ${!w.active ? 'Active' : 'Inactive'}.`, 'success');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to toggle warehouse status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">OPERATIONS</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Warehouses</h1>
          <p className="text-sm text-muted-foreground">Create, edit, activate/deactivate depots and inspect batch balances.</p>
        </div>
        <Button size="sm" variant="outline" asChild><Link href="/inventory">Stock & Transfers</Link></Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {canCreate && (
        <Card>
          <CardHeader><CardTitle className="text-base">Add warehouse</CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-2 md:grid-cols-5" onSubmit={createWarehouse}>
              <Input placeholder="Code (e.g. HYD-01)" aria-label="Warehouse code" required value={code} onChange={(event) => setCode(event.target.value)} />
              <Input placeholder="Warehouse name" aria-label="Warehouse name" required value={name} onChange={(event) => setName(event.target.value)} />
              <Input placeholder="City" aria-label="City" value={city} onChange={(event) => setCity(event.target.value)} />
              <Input placeholder="State" aria-label="State" value={state} onChange={(event) => setState(event.target.value)} />
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create warehouse'}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? <Card><CardContent className="p-5 text-sm text-muted-foreground">Loading warehouses…</CardContent></Card>
          : warehouses.length === 0 ? <Card><CardContent className="p-5 text-sm text-muted-foreground">No warehouses found.</CardContent></Card>
            : warehouses.map((warehouse) => (
              <Card key={warehouse.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{warehouse.name}</p>
                    <Badge variant={warehouse.active ? 'success' : 'secondary'}>{warehouse.active ? 'Active' : 'Inactive'}</Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{warehouse.code} · {[warehouse.city, warehouse.state].filter(Boolean).join(', ') || 'Location unset'}</p>
                  <p className="text-xs text-muted-foreground">
                    {balances.filter((balance) => balance.warehouseId === warehouse.id).length} SKU batch balance rows
                  </p>
                  {canUpdate && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(warehouse)}><Edit3 className="h-3.5 w-3.5" />Edit</Button>
                      <Button size="sm" variant="ghost" disabled={saving} onClick={() => void toggleActive(warehouse)}>
                        {warehouse.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Stock by warehouse</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-muted/40"><tr>{['Warehouse', 'SKU', 'Product', 'Batch', 'Expiry', 'Available'].map((heading) => <th key={heading} className="px-3 py-2 text-left">{heading}</th>)}</tr></thead>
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
                      <td className="px-3 py-3 font-semibold tabular-nums">{balance.quantity}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Warehouse · {editing?.code}</DialogTitle></DialogHeader>
          <form onSubmit={saveEdit} className="space-y-3 text-sm">
            <div><Label>Name *</Label><Input required value={editName} onChange={(e) => setEditName(e.target.value)} /></div>
            <div><Label>Address</Label><Input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} /></div>
            <div><Label>City</Label><Input value={editCity} onChange={(e) => setEditCity(e.target.value)} /></div>
            <div><Label>State</Label><Input value={editState} onChange={(e) => setEditState(e.target.value)} /></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={saving}>Save Changes</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
