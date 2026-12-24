'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function NewSalesOrderPage() {
  const dealers = useErpStore((s)=>s.dealers);
  const skus = useErpStore((s)=>s.skus);
  const products = useErpStore((s)=>s.products);
  const addOrder = useErpStore((s)=>s.addSalesOrder);
  const pushToast = useErpStore((s)=>s.pushToast);
  const [dealerId,setDealerId]=React.useState(dealers[0]?.id ?? '');
  const [skuId,setSkuId]=React.useState(skus[0]?.id ?? '');
  const [quantity,setQuantity]=React.useState('100');
  const [warehouse,setWarehouse]=React.useState('Hyderabad Central Depot');
  const dealer=dealers.find((d)=>d.id===dealerId);
  const sku=skus.find((s)=>s.id===skuId);
  const rate=sku?.distributorPricePaise ?? 0;
  const total=Math.max(0,Number(quantity)||0)*rate;

  const save=(draft:boolean)=>{
    if(!dealer||!sku){pushToast('Missing selection','Select a dealer and SKU.','warning');return;}
    const qty=Math.max(1,Number(quantity)||1);
    addOrder({
      id:`ord-${Date.now()}`,orderNumber:`MSR-SO-2026-${String(Date.now()).slice(-4)}`,
      dealerId:dealer.id,dealerName:dealer.businessName,employeeName:'Ramesh Kumar',warehouse,
      orderDate:'2026-12-24',expectedDeliveryDate:'2026-12-28',
      status:draft?'Draft':'Pending Approval',
      lines:[{skuId:sku.id,skuCode:sku.code,productName:products.find((p)=>p.id===sku.productId)?.name ?? sku.code,packSize:sku.packSize,quantity:qty,fulfilledQuantity:0,unit:sku.unitOfSale,ratePaise:rate,taxablePaise:qty*rate}],
      subtotalPaise:total,discountPaise:0,taxablePaise:total,gstPaise:Math.round(total*.05),totalPaise:total+Math.round(total*.05),
      remarks:'Created in the sales order prototype.',
    });
    pushToast(draft?'Order draft saved':'Order submitted','The centralized mock order register was updated.','success');
  };

  return <div className="space-y-5"><Button size="sm" variant="ghost" asChild><Link href="/sales-orders"><ArrowLeft className="h-4 w-4"/>Sales Orders</Link></Button><h1 className="text-2xl font-bold">New Sales Order</h1><div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><CardHeader><CardTitle className="text-base">Order details</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-2"><div><Label>Dealer</Label><Select value={dealerId} onValueChange={setDealerId}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{dealers.map((d)=><SelectItem key={d.id} value={d.id}>{d.businessName}</SelectItem>)}</SelectContent></Select></div><div><Label>Warehouse</Label><Select value={warehouse} onValueChange={setWarehouse}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Hyderabad Central Depot">Hyderabad Central Depot</SelectItem></SelectContent></Select></div><div><Label>Product / SKU</Label><Select value={skuId} onValueChange={setSkuId}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{skus.map((s)=><SelectItem key={s.id} value={s.id}>{s.code} · {s.packSize}</SelectItem>)}</SelectContent></Select></div><div><Label>Quantity</Label><Input type="number" min="1" value={quantity} onChange={(e)=>setQuantity(e.target.value)}/></div></CardContent></Card><Card><CardHeader><CardTitle className="text-base">Order preview</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><p>Applicable dealer rate: <strong>{formatPaiseINR(rate)}</strong></p><p>Illustrative GST preview: <strong>{formatPaiseINR(Math.round(total*.05))}</strong></p><p>Estimated total: <strong>{formatPaiseINR(total+Math.round(total*.05))}</strong></p><p className="text-xs text-muted-foreground">Tax data is illustrative and requires CA verification.</p><div className="flex gap-2 pt-2"><Button variant="outline" onClick={()=>save(true)}>Save Draft</Button><Button onClick={()=>save(false)}>Submit for Approval</Button></div></CardContent></Card></div></div>;
}
