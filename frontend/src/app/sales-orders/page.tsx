'use client';

import * as React from 'react';
import Link from 'next/link';
import { Download, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function SalesOrdersPage() {
  const orders = useErpStore((s) => s.salesOrders);
  const convertOrder = useErpStore((s) => s.convertOrderToInvoice);
  const cancelOrder = useErpStore((s) => s.cancelSalesOrder);
  const pushToast = useErpStore((s) => s.pushToast);
  const [search, setSearch] = React.useState('');
  const filtered = orders.filter((order) =>
    `${order.orderNumber} ${order.dealerName}`.toLowerCase().includes(search.toLowerCase())
  );

  const convert = (orderId: string) => {
    const invoiceId = convertOrder(orderId);
    if (!invoiceId) {
      pushToast('Cannot convert', 'This order is already converted or cannot be converted.', 'warning');
      return;
    }
    pushToast('Draft invoice created', 'The order was converted once; duplicate conversion is blocked.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Badge variant="outline">SALES</Badge><h1 className="mt-2 text-2xl font-bold">Sales Orders</h1><p className="text-sm text-muted-foreground">Dealer orders, fulfilment progress and invoice conversion.</p></div>
        <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => pushToast('Export ready', 'Sales order Excel export is prepared in this prototype.', 'info')}><Download className="h-4 w-4" />Export</Button><Button size="sm" asChild><Link href="/sales-orders/new"><Plus className="h-4 w-4" />New Sales Order</Link></Button></div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['All Orders', orders.length],['Confirmed',orders.filter((o)=>o.status==='Confirmed').length],['Partially Fulfilled',orders.filter((o)=>o.status==='Partially Fulfilled').length],['Fulfilled',orders.filter((o)=>o.status==='Fulfilled').length]].map(([label,value])=><Card key={label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></CardContent></Card>)}
      </div>
      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Order register</CardTitle></CardHeader><CardContent className="space-y-3">
        <div className="relative max-w-md"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search order or dealer" /></div>
        <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['Order','Dealer','Date','Employee','Fulfilment','Amount','Status','Actions'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{filtered.map((order)=>{const requested=order.lines.reduce((s,l)=>s+l.quantity,0);const fulfilled=order.lines.reduce((s,l)=>s+l.fulfilledQuantity,0);return <tr key={order.id} className="border-t"><td className="px-3 py-3 font-mono">{order.orderNumber}</td><td className="px-3 py-3">{order.dealerName}</td><td className="px-3 py-3">{order.orderDate}</td><td className="px-3 py-3">{order.employeeName}</td><td className="px-3 py-3">{fulfilled}/{requested}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(order.totalPaise)}</td><td className="px-3 py-3"><Badge variant={order.status==='Cancelled'?'secondary':order.status==='Confirmed'?'success':'warning'}>{order.status}</Badge></td><td className="px-3 py-3"><div className="flex gap-1"><Button size="sm" variant="outline" asChild><Link href={`/sales-orders/${order.id}`}>View</Link></Button>{order.status==='Confirmed'&&!order.convertedInvoiceId&&<Button size="sm" onClick={()=>convert(order.id)}>Convert</Button>}</div></td></tr>;})}</tbody></table></div>
      </CardContent></Card>
    </div>
  );
}
