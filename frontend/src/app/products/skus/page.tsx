'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Plus, Search } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { exportSkuMaster } from '@/lib/excel-products';
import { formatPaiseINR } from '@/lib/money';
import { generateSkuCode, getAvailableStock, getSkuStockStatus } from '@/services/product.service';
import { useErpStore } from '@/store/use-erp-store';
import { SkuRecord } from '@/types/products';
import { LiveProductCatalogue } from '@/components/products/live-product-catalogue';

function SkuPrototypePage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const products = useErpStore((s) => s.products);
  const skus = useErpStore((s) => s.skus);
  const stock = useErpStore((s) => s.productStock);
  const addSku = useErpStore((s) => s.addSku);
  const pushToast = useErpStore((s) => s.pushToast);
  const canManage = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  const [search, setSearch] = React.useState('');
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [productId, setProductId] = React.useState(products.find((p) => p.inventoryType === 'FINISHED_GOODS')?.id ?? '');
  const [packs, setPacks] = React.useState<string[]>(['50g', '100g', '200g']);
  const packOptions = ['25g', '50g', '100g', '200g', '250g', '500g', '1kg', '5kg', 'Custom'];

  const filtered = skus.filter((sku) => {
    const product = products.find((item) => item.id === sku.productId);
    const q = search.toLowerCase();
    return !q || sku.code.toLowerCase().includes(q) || sku.barcode.toLowerCase().includes(q) || product?.name.toLowerCase().includes(q);
  });

  const togglePack = (pack: string) =>
    setPacks((selected) => selected.includes(pack) ? selected.filter((item) => item !== pack) : [...selected, pack]);

  const createBulkSkus = () => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    let created = 0;
    let rejected = 0;
    packs.forEach((pack) => {
      const code = generateSkuCode(product.code, pack);
      const existing = skus.some((sku) => sku.code === code) || skus.some((sku) => sku.barcode === `DEM0-BULK-${code}`);
      if (existing) {
        rejected += 1;
        return;
      }
      const weight = pack.toLowerCase().endsWith('kg') ? Number.parseFloat(pack) : pack.toLowerCase().endsWith('g') ? Number.parseFloat(pack) : 0;
      const weightUnit = pack.toLowerCase().endsWith('kg') ? 'kg' : 'g';
      const sku: SkuRecord = {
        id: `sku-${product.id}-${code}-${Date.now()}-${created}`,
        productId: product.id,
        code,
        barcode: `DEM0-BULK-${code}`,
        packSize: pack,
        weight,
        weightUnit,
        unitOfSale: 'Packets',
        packagingType: 'Laminated pouch',
        unitsPerCarton: pack === '1kg' ? 10 : 50,
        manufacturingCostPaise: 2500,
        purchasePricePaise: 3000,
        mrpPaise: 5000,
        sellingPricePaise: 4500,
        superStockistPricePaise: 3200,
        distributorPricePaise: 3600,
        retailerPricePaise: 4200,
        minimumStock: 30,
        reorderLevel: 60,
        maximumStock: 1500,
        batchTracking: true,
        expiryTracking: true,
        shelfLifeDays: 365,
        storageInstructions: 'Store in a cool, dry place.',
        status: 'Active',
        effectiveDate: '2026-12-24',
      };
      if (addSku(sku).ok) created += 1;
      else rejected += 1;
    });
    pushToast('Bulk SKU draft complete', `${created} SKU(s) created, ${rejected} duplicate or rejected.`, created ? 'success' : 'warning');
    setBulkOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Button variant="ghost" size="sm" asChild><Link href="/products"><ArrowLeft className="h-4 w-4" />Products</Link></Button><h1 className="mt-2 font-heading text-2xl font-bold">SKU Master</h1><p className="text-sm text-muted-foreground">Unique sellable product variants and barcode configuration.</p></div>
        {canManage && <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => exportSkuMaster(filtered, products)}><Download className="h-4 w-4" />Export</Button><Button size="sm" onClick={() => setBulkOpen(true)}><Plus className="h-4 w-4" />Bulk Create SKUs</Button></div>}
      </div>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">SKU catalogue</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="relative max-w-md"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKU, barcode or product" /></div>
          <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[1050px] text-xs">
            <thead className="bg-muted/40"><tr>{['SKU code','Product','Pack size','Barcode','Unit','MRP','Selling price','Distributor price','Available stock','Stock status','Active','Actions'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
            <tbody>{filtered.map((sku) => {
              const product = products.find((item) => item.id === sku.productId);
              const status = getSkuStockStatus(sku, stock);
              return <tr key={sku.id} className="border-t"><td className="px-3 py-3 font-mono">{sku.code}</td><td className="px-3 py-3">{product?.name}</td><td className="px-3 py-3">{sku.packSize}</td><td className="px-3 py-3 font-mono">{sku.barcode}</td><td className="px-3 py-3">{sku.unitOfSale}</td><td className="px-3 py-3">{formatPaiseINR(sku.mrpPaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.sellingPricePaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.distributorPricePaise)}</td><td className="px-3 py-3">{getAvailableStock(sku.id, stock)}</td><td className="px-3 py-3"><Badge variant={status === 'In Stock' ? 'success' : 'warning'}>{status}</Badge></td><td className="px-3 py-3"><Badge variant={sku.status === 'Active' ? 'success' : 'secondary'}>{sku.status}</Badge></td><td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/products/${sku.productId}`}>View</Link></Button></td></tr>;
            })}</tbody>
          </table></div>
        </CardContent>
      </Card>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Bulk SKU creation</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Finished product</Label><Select value={productId} onValueChange={setProductId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{products.filter((p) => p.inventoryType === 'FINISHED_GOODS').map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Pack sizes</Label><div className="mt-2 flex flex-wrap gap-2">{packOptions.map((pack) => <Button key={pack} type="button" size="sm" variant={packs.includes(pack) ? 'default' : 'outline'} onClick={() => togglePack(pack)}>{pack}</Button>)}</div></div>
            <div className="rounded-md border p-3 text-xs text-muted-foreground">{packs.length} separate SKU draft(s) will be generated and checked for duplicate codes and demo barcodes.</div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setBulkOpen(false)}>Cancel</Button><Button onClick={createBulkSkus} disabled={!packs.length}>Create {packs.length} SKUs</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SkuMasterPage() { void SkuPrototypePage; return <LiveProductCatalogue />; }
