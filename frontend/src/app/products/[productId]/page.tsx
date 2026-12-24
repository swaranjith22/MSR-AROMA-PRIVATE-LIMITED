'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, DollarSign, Package, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseINR } from '@/lib/money';
import { getAvailableStock, getSkuStockStatus } from '@/services/product.service';
import { useErpStore } from '@/store/use-erp-store';

export default function ProductDetailPage() {
  const params = useParams<{ productId: string }>();
  const productId = params.productId;
  const currentUser = useErpStore((s) => s.currentUser);
  const products = useErpStore((s) => s.products);
  const skus = useErpStore((s) => s.skus);
  const stock = useErpStore((s) => s.productStock);
  const history = useErpStore((s) => s.priceHistory);
  const activities = useErpStore((s) => s.productActivities);
  const toggleProductStatus = useErpStore((s) => s.toggleProductStatus);
  const canManage = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';
  const canSeeCosts = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  const product = products.find((item) => item.id === productId);
  const matchingSkus = skus.filter((sku) => sku.productId === productId);
  const available = matchingSkus.reduce((total, sku) => total + getAvailableStock(sku.id, stock), 0);
  const inventoryValue = matchingSkus.reduce(
    (total, sku) => total + getAvailableStock(sku.id, stock) * sku.sellingPricePaise,
    0
  );

  if (!product) {
    return <Card><CardContent className="p-6"><p>Product not found.</p><Button className="mt-3" variant="outline" asChild><Link href="/products">Back to products</Link></Button></CardContent></Card>;
  }

  const productHistory = history.filter((row) => row.productId === product.id);
  const productActivities = activities.filter((row) => row.productId === product.id);

  return (
    <div className="space-y-5">
      <Button size="sm" variant="ghost" asChild><Link href="/products"><ArrowLeft className="h-4 w-4" />Back to Products</Link></Button>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-lg border bg-primary/5 text-center text-[10px] text-primary">MSR AROMA<br />Placeholder</div>
          <div><h1 className="font-heading text-2xl font-bold">{product.name}</h1><p className="text-sm text-muted-foreground">{product.code} · {product.category}</p><Badge variant={product.status === 'Active' ? 'success' : 'secondary'}>{product.status}</Badge></div>
        </div>
        {canManage && <div className="flex gap-2"><Button size="sm" variant="outline" asChild><Link href="/products/skus"><Package className="h-4 w-4" />Add SKU</Link></Button><Button size="sm" variant="outline" asChild><Link href="/products/pricing"><DollarSign className="h-4 w-4" />Manage prices</Link></Button><Button size="sm" variant="ghost" onClick={() => toggleProductStatus(product.id)}>{product.status === 'Active' ? 'Deactivate' : 'Activate'}</Button></div>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[['Total SKUs', matchingSkus.length],['Available stock',`${available.toLocaleString('en-IN')} units`],['Approved sales','₹18.4L demo'],['Quantity sold','8,450 packets'],['Inventory value',formatPaiseINR(inventoryValue)]].map(([label,value]) => <Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-bold">{value}</p></CardContent></Card>)}
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex h-auto max-w-full flex-wrap justify-start">
          {['overview','skus','pricing','history','stock','batches','analytics','documents','activity'].map((tab)=><TabsTrigger key={tab} value={tab} className="capitalize">{tab === 'skus' ? 'SKUs & Variants' : tab === 'history' ? 'Price History' : tab}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="overview" className="mt-4"><Card><CardHeader><CardTitle className="text-base">Product overview</CardTitle></CardHeader><CardContent className="grid gap-4 text-sm md:grid-cols-2"><div><p className="text-muted-foreground">Description</p><p>{product.description}</p></div><div><p className="text-muted-foreground">Brand / category</p><p>{product.brand} · {product.category}</p></div><div><p className="text-muted-foreground">Inventory type</p><p>{product.inventoryType.replaceAll('_',' ')}</p></div><div><p className="text-muted-foreground">Tax demo setting</p><p>{product.tax.gstClassification} · {product.tax.status}</p></div></CardContent></Card></TabsContent>
        <TabsContent value="skus" className="mt-4"><Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['SKU','Pack','Barcode','Unit','MRP','Selling','Stock','Status'].map(h=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{matchingSkus.map((sku)=><tr key={sku.id} className="border-t"><td className="px-3 py-3 font-mono">{sku.code}</td><td className="px-3 py-3">{sku.packSize}</td><td className="px-3 py-3">{sku.barcode}</td><td className="px-3 py-3">{sku.unitOfSale}</td><td className="px-3 py-3">{formatPaiseINR(sku.mrpPaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.sellingPricePaise)}</td><td className="px-3 py-3">{getAvailableStock(sku.id,stock)}</td><td className="px-3 py-3"><Badge variant={getSkuStockStatus(sku,stock)==='In Stock'?'success':'warning'}>{getSkuStockStatus(sku,stock)}</Badge></td></tr>)}</tbody></table></CardContent></Card></TabsContent>
        <TabsContent value="pricing" className="mt-4"><Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['SKU','Pack','MRP','Super Stockist','Distributor','Retailer','Standard'].map(h=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{matchingSkus.map((sku)=><tr key={sku.id} className="border-t"><td className="px-3 py-3">{sku.code}</td><td className="px-3 py-3">{sku.packSize}</td><td className="px-3 py-3">{formatPaiseINR(sku.mrpPaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.superStockistPricePaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.distributorPricePaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.retailerPricePaise)}</td><td className="px-3 py-3">{formatPaiseINR(sku.sellingPricePaise)}</td></tr>)}</tbody></table></CardContent></Card></TabsContent>
        <TabsContent value="history" className="mt-4"><Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[750px] text-xs"><thead className="bg-muted/40"><tr>{['Category','Previous','New','Effective','Updated by','Reason'].map(h=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{productHistory.map((row)=><tr key={row.id} className="border-t"><td className="px-3 py-3">{row.priceCategory}</td><td className="px-3 py-3">{formatPaiseINR(row.previousPaise)}</td><td className="px-3 py-3">{formatPaiseINR(row.newPaise)}</td><td className="px-3 py-3">{row.effectiveDate}</td><td className="px-3 py-3">{row.updatedBy}</td><td className="px-3 py-3">{row.reason}</td></tr>)}</tbody></table></CardContent></Card></TabsContent>
        <TabsContent value="stock" className="mt-4"><Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[1100px] text-xs"><thead className="bg-muted/40"><tr>{['Warehouse','SKU','Batch','Mfg','Expiry','Physical','Reserved','Quarantine','Damaged','Available','Reorder','Status'].map(h=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{stock.filter((row)=>matchingSkus.some((sku)=>sku.id===row.skuId)).map((row)=>{const sku=matchingSkus.find((item)=>item.id===row.skuId)!; const available=Math.max(0,row.physicalStock-row.reservedStock-row.quarantinedStock-row.damagedStock); const status=available<=0?'Out of Stock':available<=row.reorderLevel?'Low Stock':row.quarantinedStock>0?'Quarantined':'In Stock'; return <tr key={row.id} className="border-t"><td className="px-3 py-3">{row.warehouse}</td><td className="px-3 py-3">{sku.code}</td><td className="px-3 py-3">{row.batchNumber}</td><td className="px-3 py-3">{row.manufacturingDate}</td><td className="px-3 py-3">{row.expiryDate}</td><td className="px-3 py-3">{row.physicalStock}</td><td className="px-3 py-3">{row.reservedStock}</td><td className="px-3 py-3">{row.quarantinedStock}</td><td className="px-3 py-3">{row.damagedStock}</td><td className="px-3 py-3 font-medium">{available}</td><td className="px-3 py-3">{row.reorderLevel}</td><td className="px-3 py-3"><Badge variant={status==='In Stock'?'success':'warning'}>{status}</Badge></td></tr>;})}</tbody></table></CardContent></Card></TabsContent>
        <TabsContent value="batches" className="mt-4"><Card><CardHeader><CardTitle className="text-base">Batch details</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Batch tracking and expiry information is shown in the Stock Availability tab. Physical stock editing is intentionally unavailable in the product master.</CardContent></Card></TabsContent>
        <TabsContent value="analytics" className="mt-4"><Card><CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4" />Mock approved sales analytics</CardTitle></CardHeader><CardContent><div className="grid gap-3 md:grid-cols-3">{['Monthly sales: ₹18.4L','Top pack: 100g','Return percentage: 1.8%'].map((item)=><div key={item} className="rounded-md border p-4 text-sm">{item}</div>)}</div></CardContent></Card></TabsContent>
        <TabsContent value="documents" className="mt-4"><Card><CardContent className="p-6 text-sm text-muted-foreground">No official product documents or photographs are stored. Placeholder labels are used until supplied by the client.</CardContent></Card></TabsContent>
        <TabsContent value="activity" className="mt-4"><Card><CardContent className="space-y-2 p-4">{productActivities.map((row)=><div key={row.id} className="rounded-md border p-3 text-sm"><p className="font-medium">{row.action}</p><p className="text-xs text-muted-foreground">{row.detail} · {row.actor} · {row.date} {row.time}</p></div>)}</CardContent></Card></TabsContent>
      </Tabs>
    </div>
  );
}
