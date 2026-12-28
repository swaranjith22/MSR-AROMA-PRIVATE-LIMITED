'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { catalogApi, CatalogSku } from '@/services/catalog-api';
import { ApiDealer, ApiWarehouse, commerceApi } from '@/services/commerce-api';
import { useErpStore } from '@/store/use-erp-store';

export default function NewSalesOrderPage() {
  const router = useRouter();
  const pushToast = useErpStore((s) => s.pushToast);

  const [dealers, setDealers] = React.useState<ApiDealer[]>([]);
  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [dealerId, setDealerId] = React.useState('');
  const [warehouseId, setWarehouseId] = React.useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = React.useState('');
  const [remarks, setRemarks] = React.useState('');
  const [lines, setLines] = React.useState<Array<{ skuId: string; quantity: string; discountPercent: string }>>([
    { skuId: '', quantity: '10', discountPercent: '0' },
  ]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    Promise.all([commerceApi.dealers(), commerceApi.warehouses(), catalogApi.skus()])
      .then(([dealerRows, whRows, skuRows]) => {
        if (!active) return;
        const activeWh = whRows.filter((w) => w.active);
        const activeSkus = skuRows.filter((s) => s.active);
        setDealers(dealerRows);
        setWarehouses(activeWh);
        setSkus(activeSkus);
        setDealerId(dealerRows[0]?.id ?? '');
        setWarehouseId(activeWh[0]?.id ?? '');
        setLines([{ skuId: activeSkus[0]?.id ?? '', quantity: '10', discountPercent: '0' }]);
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load master data.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const submitOrder = async (submitForApproval: boolean) => {
    setError('');
    if (!dealerId || !warehouseId || lines.some((l) => !l.skuId || Number(l.quantity) <= 0)) {
      setError('Select dealer, warehouse, and valid SKU quantities.');
      return;
    }
    setSaving(true);
    try {
      const created = await commerceApi.createSalesOrder({
        dealerId,
        warehouseId,
        ...(expectedDeliveryDate ? { expectedDeliveryDate } : {}),
        remarks: remarks.trim(),
        submit: submitForApproval,
        idempotencyKey: crypto.randomUUID(),
        items: lines.map((l) => ({
          skuId: l.skuId,
          quantity: l.quantity,
          discountBasisPoints: Math.round((Number(l.discountPercent) || 0) * 100),
        })),
      });
      pushToast('Sales order created', `${created.orderNumber} (${created.status}) saved to PostgreSQL.`, 'success');
      router.push(`/sales-orders/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sales order.');
    } finally {
      setSaving(false);
    }
  };

  const selectCls = 'h-10 w-full rounded-md border bg-background px-3 text-sm';

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/sales-orders"><ArrowLeft className="h-4 w-4" />Sales Orders</Link></Button>
      <div>
        <h1 className="font-heading text-2xl font-bold">New Sales Order</h1>
        <p className="text-sm text-muted-foreground">Pricing and GST are resolved server-side from active Price Lists and CA-verified Tax Configurations.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading dealers, warehouses & SKUs…</CardContent></Card>
      ) : (
        <Card>
          <CardHeader><CardTitle className="text-base">Order Details & Lines</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <Label>Dealer *</Label>
                <select className={selectCls} value={dealerId} onChange={(e) => setDealerId(e.target.value)}>
                  {dealers.map((d) => <option key={d.id} value={d.id}>{d.dealerCode} · {d.businessName}</option>)}
                </select>
              </div>
              <div>
                <Label>Warehouse *</Label>
                <select className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}
                </select>
              </div>
              <div>
                <Label>Expected Delivery</Label>
                <Input type="date" value={expectedDeliveryDate} onChange={(e) => setExpectedDeliveryDate(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between">
                <Label>Order Lines</Label>
                <Button size="sm" variant="outline" onClick={() => setLines((prev) => [...prev, { skuId: skus[0]?.id ?? '', quantity: '1', discountPercent: '0' }])}>
                  <Plus className="h-3.5 w-3.5" />Add Line
                </Button>
              </div>
              {lines.map((line, idx) => (
                <div key={idx} className="grid gap-2 md:grid-cols-12 items-end">
                  <div className="md:col-span-6">
                    <Label className="text-xs">SKU</Label>
                    <select className={selectCls} value={line.skuId} onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, skuId: e.target.value } : r))}>
                      {skus.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.product.name} ({s.packSize})</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <Label className="text-xs">Quantity</Label>
                    <Input value={line.quantity} onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, quantity: e.target.value } : r))} />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs">Discount %</Label>
                    <Input value={line.discountPercent} onChange={(e) => setLines((prev) => prev.map((r, i) => i === idx ? { ...r, discountPercent: e.target.value } : r))} />
                  </div>
                  <div className="md:col-span-1">
                    {lines.length > 1 && (
                      <Button size="icon" variant="ghost" onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <Label>Remarks</Label>
              <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Delivery instructions or PO reference" />
            </div>

            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button variant="outline" disabled={saving} onClick={() => void submitOrder(false)}>Save as Draft</Button>
              <Button disabled={saving} onClick={() => void submitOrder(true)}>{saving ? 'Submitting…' : 'Submit Order'}</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
