'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Download, History, Percent } from 'lucide-react';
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
import { formatPaiseINR } from '@/lib/money';
import { getApplicableSkuPrice, getDealerPricingTier } from '@/services/product.service';
import { useErpStore } from '@/store/use-erp-store';
import { DealerPricingTier } from '@/types/products';
import { LiveProductCatalogue } from '@/components/products/live-product-catalogue';

type PriceCategory = 'MRP' | 'Standard Selling Price' | 'Super Stockist Price' | 'Distributor Price' | 'Retailer Price';
type UpdateMode = 'percentage_increase' | 'percentage_decrease' | 'fixed_increase' | 'fixed_decrease';

function ProductPricingPrototypePage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const products = useErpStore((s) => s.products);
  const skus = useErpStore((s) => s.skus);
  const dealers = useErpStore((s) => s.dealers);
  const priceHistory = useErpStore((s) => s.priceHistory);
  const applyBulk = useErpStore((s) => s.applyBulkSkuPriceUpdate);
  const pushToast = useErpStore((s) => s.pushToast);
  const canManage = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  const [selected, setSelected] = React.useState<string[]>([]);
  const [category, setCategory] = React.useState<PriceCategory>('Distributor Price');
  const [mode, setMode] = React.useState<UpdateMode>('percentage_increase');
  const [amount, setAmount] = React.useState('5');
  const [reason, setReason] = React.useState('Periodic commercial price review');
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [previewDealerId, setPreviewDealerId] = React.useState(dealers[0]?.id ?? '');
  const [previewSkuId, setPreviewSkuId] = React.useState(skus[0]?.id ?? '');
  const [invoiceDate, setInvoiceDate] = React.useState('2026-12-24');

  const previewSku = skus.find((sku) => sku.id === previewSkuId);
  const previewDealer = dealers.find((dealer) => dealer.id === previewDealerId);
  const previewTier: DealerPricingTier = previewDealer ? getDealerPricingTier(previewDealer) : 'DIRECT_CUSTOMER';
  const previewPrice = previewSku ? getApplicableSkuPrice(previewSku, previewTier, invoiceDate) : 0;

  const toggleAll = () =>
    setSelected((value) => value.length === skus.length ? [] : skus.map((sku) => sku.id));

  const categoryKey = (skuId: string) => {
    const sku = skus.find((item) => item.id === skuId);
    if (!sku) return 0;
    if (category === 'MRP') return sku.mrpPaise;
    if (category === 'Standard Selling Price') return sku.sellingPricePaise;
    if (category === 'Super Stockist Price') return sku.superStockistPricePaise;
    if (category === 'Distributor Price') return sku.distributorPricePaise;
    return sku.retailerPricePaise;
  };

  const proposedPrice = (skuId: string) => {
    const previous = categoryKey(skuId);
    const numericAmount = Number(amount) || 0;
    let proposed = mode === 'percentage_increase'
      ? previous * (1 + numericAmount / 100)
      : mode === 'percentage_decrease'
      ? previous * (1 - numericAmount / 100)
      : mode === 'fixed_increase'
      ? previous + numericAmount * 100
      : previous - numericAmount * 100;
    return Math.max(0, Math.round(proposed));
  };

  const applyUpdate = () => {
    const changed = applyBulk(selected, category, mode, Number(amount) || 0, reason);
    pushToast('Price update applied', `${changed} selected SKU(s) updated. Historical invoices remain unchanged.`, 'success');
    setPreviewOpen(false);
    setSelected([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Button size="sm" variant="ghost" asChild><Link href="/products"><ArrowLeft className="h-4 w-4" />Products</Link></Button><h1 className="mt-2 font-heading text-2xl font-bold">Multi-Level Price Management</h1><p className="text-sm text-muted-foreground">Effective-dated commercial price matrix for SKU variants.</p></div>
        {canManage && <Button size="sm" variant="outline" onClick={() => setPreviewOpen(true)} disabled={!selected.length}><Percent className="h-4 w-4" />Bulk Update</Button>}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle className="text-base">Pricing matrix</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[1250px] text-xs">
              <thead className="bg-muted/40"><tr>{['Select','Product','SKU','Pack','Cost','Purchase','MRP','SS','Distributor','Retailer','Standard','Updated','Actions'].map((h) => <th key={h} className="px-2 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody>{skus.map((sku) => {
                const product = products.find((item) => item.id === sku.productId);
                return <tr key={sku.id} className="border-t"><td className="px-2 py-3"><input type="checkbox" checked={selected.includes(sku.id)} onChange={(e) => setSelected((value) => e.target.checked ? [...value, sku.id] : value.filter((id) => id !== sku.id))} /></td><td className="px-2 py-3">{product?.name}</td><td className="px-2 py-3 font-mono">{sku.code}</td><td className="px-2 py-3">{sku.packSize}</td><td className="px-2 py-3">{canManage ? formatPaiseINR(sku.manufacturingCostPaise) : 'Restricted'}</td><td className="px-2 py-3">{canManage ? formatPaiseINR(sku.purchasePricePaise) : 'Restricted'}</td><td className="px-2 py-3">{formatPaiseINR(sku.mrpPaise)}</td><td className="px-2 py-3">{formatPaiseINR(sku.superStockistPricePaise)}</td><td className="px-2 py-3">{formatPaiseINR(sku.distributorPricePaise)}</td><td className="px-2 py-3">{formatPaiseINR(sku.retailerPricePaise)}</td><td className="px-2 py-3">{formatPaiseINR(sku.sellingPricePaise)}</td><td className="px-2 py-3">24/12/2026</td><td className="px-2 py-3"><Button size="sm" variant="ghost" asChild><Link href={`/products/${sku.productId}`}><History className="h-3 w-3" />History</Link></Button></td></tr>;
              })}</tbody>
            </table></div>
            <div className="mt-3 flex items-center justify-between"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={selected.length === skus.length && skus.length > 0} onChange={toggleAll} />Select all SKUs</label><Badge variant="outline">{selected.length} selected</Badge></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">Dealer pricing preview</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label>Dealer / customer</Label><Select value={previewDealerId} onValueChange={setPreviewDealerId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{dealers.map((dealer) => <SelectItem key={dealer.id} value={dealer.id}>{dealer.businessName} · {dealer.dealerType}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>SKU</Label><Select value={previewSkuId} onValueChange={setPreviewSkuId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{skus.map((sku) => <SelectItem key={sku.id} value={sku.id}>{sku.code} · {sku.packSize}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Invoice date</Label><Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} /></div>
            <div className="rounded-md border bg-primary/5 p-4"><p className="text-xs text-muted-foreground">Applicable price</p><p className="mt-1 text-2xl font-bold text-primary">{formatPaiseINR(previewPrice)}</p><p className="mt-1 text-xs">{previewTier.replaceAll('_', ' ')} · Demo precedence: dealer-specific override → date-effective tier price → direct standard price.</p></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Recent price history</CardTitle></CardHeader>
        <CardContent><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-xs"><thead className="bg-muted/40"><tr>{['Price category','Previous','New','Difference','Effective','Updated by','Reason'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{priceHistory.slice(0,12).map((row)=><tr key={row.id} className="border-t"><td className="px-3 py-3">{row.priceCategory}</td><td className="px-3 py-3">{formatPaiseINR(row.previousPaise)}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(row.newPaise)}</td><td className="px-3 py-3">{formatPaiseINR(row.newPaise-row.previousPaise)}</td><td className="px-3 py-3">{row.effectiveDate}</td><td className="px-3 py-3">{row.updatedBy}</td><td className="px-3 py-3">{row.reason}</td></tr>)}</tbody></table></div></CardContent>
      </Card>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Preview bulk price update</DialogTitle></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Price category</Label><Select value={category} onValueChange={(v) => setCategory(v as PriceCategory)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(['MRP','Standard Selling Price','Super Stockist Price','Distributor Price','Retailer Price'] as PriceCategory[]).map((item)=><SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Update method</Label><Select value={mode} onValueChange={(v) => setMode(v as UpdateMode)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="percentage_increase">Percentage increase</SelectItem><SelectItem value="percentage_decrease">Percentage decrease</SelectItem><SelectItem value="fixed_increase">Fixed amount increase</SelectItem><SelectItem value="fixed_decrease">Fixed amount decrease</SelectItem></SelectContent></Select></div>
            <div><Label>{mode.startsWith('percentage') ? 'Percentage (%)' : 'Amount (₹)'}</Label><Input type="number" min="0" value={amount} onChange={(e)=>setAmount(e.target.value)} /></div>
            <div><Label>Reason</Label><Input value={reason} onChange={(e)=>setReason(e.target.value)} /></div>
          </div>
          <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[650px] text-xs"><thead className="bg-muted/40"><tr>{['SKU','Existing','Proposed','Difference','Change'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{selected.map((id)=>{const sku=skus.find((item)=>item.id===id); if(!sku)return null; const existing=categoryKey(id); const proposed=proposedPrice(id); const diff=proposed-existing; const pct=existing?Math.round((diff/existing)*100):0; return <tr key={id} className="border-t"><td className="px-3 py-2 font-mono">{sku.code}</td><td className="px-3 py-2">{formatPaiseINR(existing)}</td><td className="px-3 py-2 font-medium">{formatPaiseINR(proposed)}</td><td className="px-3 py-2">{formatPaiseINR(diff)}</td><td className="px-3 py-2">{pct}%</td></tr>;})}</tbody></table></div>
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200"><CheckCircle2 className="mr-1 inline h-4 w-4" />Review unusual pricing relationships. Changes do not modify approved invoice snapshots.</div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setPreviewOpen(false)}>Cancel</Button><Button onClick={applyUpdate}>Confirm {selected.length} SKU Update(s)</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ProductPricingPage() { void ProductPricingPrototypePage; return <LiveProductCatalogue />; }
