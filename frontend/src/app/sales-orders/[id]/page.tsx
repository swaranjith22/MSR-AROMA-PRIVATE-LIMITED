'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function SalesOrderDetailPage(){
  const params=useParams<{id:string}>(); const orders=useErpStore((s)=>s.salesOrders);const order=orders.find((o)=>o.id===params.id);
  if(!order)return <Card><CardContent className="p-6"><p>Order not found.</p><Button asChild variant="outline" className="mt-3"><Link href="/sales-orders">Back</Link></Button></CardContent></Card>;
  return <div className="space-y-5"><Button size="sm" variant="ghost" asChild><Link href="/sales-orders"><ArrowLeft className="h-4 w-4"/>Sales Orders</Link></Button><div className="flex justify-between"><div><h1 className="text-2xl font-bold">{order.orderNumber}</h1><p className="text-sm text-muted-foreground">{order.dealerName} · {order.orderDate}</p></div><Badge variant={order.status==='Cancelled'?'secondary':'success'}>{order.status}</Badge></div><Card><CardHeader><CardTitle className="text-base">Order lines</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[700px] text-xs"><thead className="bg-muted/40"><tr>{['SKU','Product','Pack','Requested','Fulfilled','Unit','Rate','Total'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{order.lines.map((l)=><tr key={l.skuId} className="border-t"><td className="px-3 py-3 font-mono">{l.skuCode}</td><td className="px-3 py-3">{l.productName}</td><td className="px-3 py-3">{l.packSize}</td><td className="px-3 py-3">{l.quantity}</td><td className="px-3 py-3">{l.fulfilledQuantity}</td><td className="px-3 py-3">{l.unit}</td><td className="px-3 py-3">{formatPaiseINR(l.ratePaise)}</td><td className="px-3 py-3">{formatPaiseINR(l.taxablePaise)}</td></tr>)}</tbody></table></CardContent></Card><Card><CardContent className="p-4 text-sm"><p>Warehouse: {order.warehouse}</p><p>Expected delivery: {order.expectedDeliveryDate}</p><p className="mt-2 font-bold">Grand total: {formatPaiseINR(order.totalPaise)}</p></CardContent></Card></div>;
}
