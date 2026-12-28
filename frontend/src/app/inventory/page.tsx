'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRightLeft, Boxes, PackagePlus, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { exportInventoryBalancesApiXlsx } from '@/lib/erp-documents';
import {
  ApiStockAlerts,
  ApiStockBalance,
  ApiStockMovement,
  ApiWarehouse,
  commerceApi,
} from '@/services/commerce-api';
import { catalogApi, CatalogSku } from '@/services/catalog-api';
import { useErpStore } from '@/store/use-erp-store';

export default function InventoryPage() {
  const permissions = useErpStore((state) => state.currentUser?.permissions ?? []);
  const canCreate = permissions.includes('inventory:CREATE');
  const canUpdate = permissions.includes('inventory:UPDATE');
  const pushToast = useErpStore((state) => state.pushToast);

  const [balances, setBalances] = React.useState<ApiStockBalance[]>([]);
  const [alerts, setAlerts] = React.useState<ApiStockAlerts>({ lowStock: [], nearExpiry: [] });
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [movementPage, setMovementPage] = React.useState<{ data: ApiStockMovement[]; total: number; totalPages: number }>();
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  // Opening / Inward form state
  const [skuId, setSkuId] = React.useState('');
  const [warehouseId, setWarehouseId] = React.useState('');
  const [toWarehouseId, setToWarehouseId] = React.useState('');
  const [quantity, setQuantity] = React.useState('10');
  const [batchNo, setBatchNo] = React.useState('');
  const [mfgDate, setMfgDate] = React.useState('');
  const [expiryDate, setExpiryDate] = React.useState('');
  const [reorderLevel, setReorderLevel] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [deltaType, setDeltaType] = React.useState<'INCREASE' | 'DECREASE'>('INCREASE');
  const [sourceBucket, setSourceBucket] = React.useState<'AVAILABLE' | 'QUARANTINED'>('AVAILABLE');
  const [targetBucket, setTargetBucket] = React.useState<'AVAILABLE' | 'QUARANTINED' | 'DAMAGED' | 'EXPIRED'>('QUARANTINED');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stockRows, alertRows, warehouseRows, movements, skuRows] = await Promise.all([
        commerceApi.stock(),
        commerceApi.stockAlerts().catch(() => ({ lowStock: [], nearExpiry: [] })),
        commerceApi.warehouses(),
        commerceApi.stockMovements(page),
        canCreate || canUpdate ? catalogApi.skus() : Promise.resolve([]),
      ]);
      setBalances(stockRows);
      setAlerts(alertRows);
      setWarehouses(warehouseRows);
      setMovementPage(movements);
      setSkus(skuRows);
      if (!skuId && skuRows.length) setSkuId(skuRows[0].id);
      if (!warehouseId && warehouseRows.length) setWarehouseId(warehouseRows[0].id);
      if (!toWarehouseId && warehouseRows.length > 1) setToWarehouseId(warehouseRows[1].id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Inventory data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [canCreate, canUpdate, page, skuId, toWarehouseId, warehouseId]);

  React.useEffect(() => { void load(); }, [load]);

  const runAction = async (fn: () => Promise<unknown>, successTitle: string) => {
    setSaving(true);
    setError('');
    try {
      await fn();
      pushToast(successTitle, 'PostgreSQL stock balance & movement updated.', 'success');
      setReason('');
      await load();
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : 'Inventory operation failed.';
      setError(msg);
      pushToast('Inventory error', msg, 'warning');
    } finally {
      setSaving(false);
    }
  };

  const selectCls = 'h-10 w-full rounded-md border bg-background px-3 text-sm';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <Badge variant="outline">OPERATIONS · LIVE INVENTORY ENGINE</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Inventory & Warehouse Control</h1>
          <p className="text-sm text-muted-foreground">
            Batch balances, inward receipts, adjustments, quarantine/damage/expiry tracking, and warehouse transfers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={balances.length === 0} onClick={() => exportInventoryBalancesApiXlsx(balances)}>Export Excel</Button>
          <Button size="sm" variant="outline" asChild><Link href="/warehouses">Warehouses</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/products">Products & SKU</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><Boxes className="h-3.5 w-3.5" />Batch Balance Rows</p><p className="mt-1 text-lg font-bold">{balances.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Active Warehouses</p><p className="mt-1 text-lg font-bold">{warehouses.filter((w) => w.active).length}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground text-amber-700 dark:text-amber-400">Low-Stock Alerts</p><p className="mt-1 text-lg font-bold">{alerts.lowStock.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground text-destructive">Near-Expiry / Expired</p><p className="mt-1 text-lg font-bold">{alerts.nearExpiry.length}</p></Card>
      </div>

      {error && <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

      {(canCreate || canUpdate) && (
        <Card>
          <CardHeader><CardTitle className="text-base">Stock Operations (Transactional & Idempotent)</CardTitle></CardHeader>
          <CardContent>
            <Tabs defaultValue="inward">
              <TabsList className="flex h-auto flex-wrap justify-start">
                {canCreate && <TabsTrigger value="inward"><PackagePlus className="h-3.5 w-3.5 mr-1" />Stock Inward / Opening</TabsTrigger>}
                {canUpdate && <TabsTrigger value="adjust"><SlidersHorizontal className="h-3.5 w-3.5 mr-1" />Adjustment</TabsTrigger>}
                {canUpdate && <TabsTrigger value="status"><AlertTriangle className="h-3.5 w-3.5 mr-1" />Quarantine / Damage / Expiry</TabsTrigger>}
                {canUpdate && <TabsTrigger value="transfer"><ArrowRightLeft className="h-3.5 w-3.5 mr-1" />Warehouse Transfer</TabsTrigger>}
              </TabsList>

              {canCreate && (
                <TabsContent value="inward" className="mt-4">
                  <form
                    className="grid gap-3 md:grid-cols-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAction(
                        () => commerceApi.stockInward({
                          skuId,
                          warehouseId,
                          quantity,
                          ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
                          ...(mfgDate ? { manufacturingDate: mfgDate } : {}),
                          ...(expiryDate ? { expiryDate } : {}),
                          ...(reorderLevel.trim() ? { reorderLevel: reorderLevel.trim() } : {}),
                          ...(reason.trim() ? { note: reason.trim() } : {}),
                          idempotencyKey: crypto.randomUUID(),
                        }),
                        'Stock inward recorded'
                      );
                    }}
                  >
                    <div>
                      <Label>SKU *</Label>
                      <select className={selectCls} value={skuId} onChange={(e) => setSkuId(e.target.value)} required>
                        <option value="">Select SKU</option>
                        {skus.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.product.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <Label>Warehouse *</Label>
                      <select className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>
                        <option value="">Select warehouse</option>
                        {warehouses.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}
                      </select>
                    </div>
                    <div><Label>Quantity *</Label><Input required value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
                    <div><Label>Batch No</Label><Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="BATCH-2612" /></div>
                    <div><Label>Manufacturing Date</Label><Input type="date" value={mfgDate} onChange={(e) => setMfgDate(e.target.value)} /></div>
                    <div><Label>Expiry Date</Label><Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
                    <div><Label>Reorder Threshold</Label><Input value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} placeholder="e.g. 25" /></div>
                    <div className="md:col-span-2"><Label>Note / GRN Reference</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Production batch output / supplier GRN" /></div>
                    <div className="md:col-span-3 flex gap-2">
                      <Button type="submit" disabled={saving}>{saving ? 'Recording…' : 'Record Stock Inward'}</Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={saving}
                        onClick={() => void runAction(
                          () => commerceApi.openingStock({
                            skuId, warehouseId, quantity,
                            ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
                            ...(mfgDate ? { manufacturingDate: mfgDate } : {}),
                            ...(expiryDate ? { expiryDate } : {}),
                            ...(reorderLevel.trim() ? { reorderLevel: reorderLevel.trim() } : {}),
                            idempotencyKey: crypto.randomUUID(),
                          }),
                          'Opening stock saved'
                        )}
                      >
                        Record as Opening Stock
                      </Button>
                    </div>
                  </form>
                </TabsContent>
              )}

              {canUpdate && (
                <TabsContent value="adjust" className="mt-4">
                  <form
                    className="grid gap-3 md:grid-cols-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAction(
                        () => commerceApi.adjustStock({
                          skuId, warehouseId, deltaType, quantity,
                          ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
                          reason: reason.trim(),
                          idempotencyKey: crypto.randomUUID(),
                        }),
                        'Stock adjusted'
                      );
                    }}
                  >
                    <div><Label>SKU *</Label><select className={selectCls} value={skuId} onChange={(e) => setSkuId(e.target.value)} required>{skus.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.product.name}</option>)}</select></div>
                    <div><Label>Warehouse *</Label><select className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>{warehouses.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select></div>
                    <div><Label>Adjustment Type</Label><select className={selectCls} value={deltaType} onChange={(e) => setDeltaType(e.target.value as 'INCREASE' | 'DECREASE')}><option value="INCREASE">Increase Available (+)</option><option value="DECREASE">Decrease Available (-)</option></select></div>
                    <div><Label>Quantity *</Label><Input required value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
                    <div><Label>Batch No</Label><Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="Blank for default batch" /></div>
                    <div><Label>Adjustment Reason *</Label><Input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Physical audit variance" /></div>
                    <div className="md:col-span-3"><Button type="submit" disabled={saving}>{saving ? 'Adjusting…' : 'Post Adjustment'}</Button></div>
                  </form>
                </TabsContent>
              )}

              {canUpdate && (
                <TabsContent value="status" className="mt-4">
                  <form
                    className="grid gap-3 md:grid-cols-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAction(
                        () => commerceApi.transferStockStatus({
                          skuId, warehouseId,
                          ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
                          sourceBucket, targetBucket, quantity,
                          reason: reason.trim(),
                          idempotencyKey: crypto.randomUUID(),
                        }),
                        'Stock bucket updated'
                      );
                    }}
                  >
                    <div><Label>SKU *</Label><select className={selectCls} value={skuId} onChange={(e) => setSkuId(e.target.value)} required>{skus.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.product.name}</option>)}</select></div>
                    <div><Label>Warehouse *</Label><select className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>{warehouses.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select></div>
                    <div><Label>Batch No</Label><Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="Exact batch no or blank" /></div>
                    <div><Label>From Bucket</Label><select className={selectCls} value={sourceBucket} onChange={(e) => setSourceBucket(e.target.value as 'AVAILABLE' | 'QUARANTINED')}><option value="AVAILABLE">Available</option><option value="QUARANTINED">Quarantined</option></select></div>
                    <div><Label>To Bucket</Label><select className={selectCls} value={targetBucket} onChange={(e) => setTargetBucket(e.target.value as 'AVAILABLE' | 'QUARANTINED' | 'DAMAGED' | 'EXPIRED')}><option value="QUARANTINED">Quarantined</option><option value="DAMAGED">Damaged</option><option value="EXPIRED">Expired</option><option value="AVAILABLE">Release to Available</option></select></div>
                    <div><Label>Quantity *</Label><Input required value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
                    <div className="md:col-span-3"><Label>Reason / QC Note *</Label><Input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Moisture damage / QC hold / Shelf-life expiry" /></div>
                    <div className="md:col-span-3"><Button type="submit" disabled={saving}>{saving ? 'Updating…' : 'Move Stock State'}</Button></div>
                  </form>
                </TabsContent>
              )}

              {canUpdate && (
                <TabsContent value="transfer" className="mt-4">
                  <form
                    className="grid gap-3 md:grid-cols-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAction(
                        () => commerceApi.transferWarehouse({
                          skuId,
                          fromWarehouseId: warehouseId,
                          toWarehouseId,
                          ...(batchNo.trim() ? { batchNo: batchNo.trim() } : {}),
                          quantity,
                          ...(reason.trim() ? { note: reason.trim() } : {}),
                          idempotencyKey: crypto.randomUUID(),
                        }),
                        'Warehouse transfer completed'
                      );
                    }}
                  >
                    <div><Label>SKU *</Label><select className={selectCls} value={skuId} onChange={(e) => setSkuId(e.target.value)} required>{skus.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.product.name}</option>)}</select></div>
                    <div><Label>Source Warehouse *</Label><select className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>{warehouses.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select></div>
                    <div><Label>Destination Warehouse *</Label><select className={selectCls} value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} required>{warehouses.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select></div>
                    <div><Label>Batch No</Label><Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="Blank for default batch" /></div>
                    <div><Label>Transfer Quantity *</Label><Input required value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
                    <div><Label>Transfer Note</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Regional depot replenishment" /></div>
                    <div className="md:col-span-3"><Button type="submit" disabled={saving}>{saving ? 'Transferring…' : 'Execute Warehouse Transfer'}</Button></div>
                  </form>
                </TabsContent>
              )}
            </Tabs>
          </CardContent>
        </Card>
      )}

      {(alerts.lowStock.length > 0 || alerts.nearExpiry.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base text-amber-700 dark:text-amber-400">Low-Stock Alerts ({alerts.lowStock.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {alerts.lowStock.slice(0, 10).map((a) => (
                <div key={a.balanceId} className="flex justify-between rounded border p-2">
                  <span><strong>{a.skuCode}</strong> · {a.productName} ({a.warehouseCode})</span>
                  <span>Avail: <strong>{a.availableQuantity}</strong> / Reorder: {a.reorderLevel}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base text-destructive">Near-Expiry & Expired Batches ({alerts.nearExpiry.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {alerts.nearExpiry.slice(0, 10).map((a) => (
                <div key={a.balanceId} className="flex justify-between rounded border p-2">
                  <span><strong>{a.skuCode}</strong> · Batch {a.batchNo || 'Default'} ({a.warehouseCode})</span>
                  <span>{new Date(a.expiryDate).toLocaleDateString('en-IN')} · Qty: <strong>{a.availableQuantity}</strong></span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Batch Stock Balances</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[980px] text-xs">
            <thead className="bg-muted/40">
              <tr>{['Warehouse', 'SKU', 'Product', 'Batch', 'Mfg Date', 'Expiry Date', 'Available', 'Quarantined', 'Damaged', 'Expired', 'Reorder'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">Loading stock balances…</td></tr>
                : balances.length === 0 ? <tr><td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">No stock balances recorded.</td></tr>
                  : balances.map((b) => (
                    <tr key={b.id} className="border-t">
                      <td className="px-3 py-2.5">{b.warehouse.code} · {b.warehouse.name}</td>
                      <td className="px-3 py-2.5 font-mono">{b.sku.code}</td>
                      <td className="px-3 py-2.5">{b.sku.product.name}</td>
                      <td className="px-3 py-2.5 font-mono">{b.batchNo || '—'}</td>
                      <td className="px-3 py-2.5">{b.manufacturingDate ? new Date(b.manufacturingDate).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="px-3 py-2.5">{b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="px-3 py-2.5 font-semibold tabular-nums">{b.quantity}</td>
                      <td className="px-3 py-2.5 tabular-nums">{b.quarantinedQuantity ?? '0'}</td>
                      <td className="px-3 py-2.5 tabular-nums">{b.damagedQuantity ?? '0'}</td>
                      <td className="px-3 py-2.5 tabular-nums">{b.expiredQuantity ?? '0'}</td>
                      <td className="px-3 py-2.5 tabular-nums">{b.reorderLevel ?? b.sku.reorderLevel ?? '0'}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Immutable Stock Movement History</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto rounded border">
            <table className="w-full min-w-[900px] text-xs">
              <thead className="bg-muted/40">
                <tr>{['Date', 'Kind', 'Direction', 'SKU', 'Warehouse', 'Batch', 'Qty', 'State Transition', 'Note'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
              </thead>
              <tbody>
                {(movementPage?.data ?? []).length === 0 ? (
                  <tr><td colSpan={9} className="px-3 py-6 text-center text-muted-foreground">No stock movements recorded yet.</td></tr>
                ) : (movementPage?.data ?? []).map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="px-3 py-2">{new Date(m.createdAt).toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2"><Badge variant="outline">{m.kind}</Badge></td>
                    <td className="px-3 py-2 font-mono">{m.direction ?? '—'}</td>
                    <td className="px-3 py-2 font-mono">{m.sku.code}</td>
                    <td className="px-3 py-2">{m.warehouse.code}</td>
                    <td className="px-3 py-2 font-mono">{m.batchNo || '—'}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums">{m.quantity}</td>
                    <td className="px-3 py-2 text-[11px]">{m.sourceBucket ?? '—'} → {m.targetBucket ?? '—'}</td>
                    <td className="px-3 py-2">{m.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total movements: {movementPage?.total ?? 0}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span>Page {page} of {Math.max(1, movementPage?.totalPages ?? 1)}</span>
              <Button size="sm" variant="outline" disabled={page >= (movementPage?.totalPages ?? 1)} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
