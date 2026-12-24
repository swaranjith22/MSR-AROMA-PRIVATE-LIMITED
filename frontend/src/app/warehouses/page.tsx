'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';

export default function WarehousesPage(){
 const warehouses=useErpStore((s)=>s.warehouses);const movements=useErpStore((s)=>s.stockMovements);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">OPERATIONS</Badge><h1 className="mt-2 text-2xl font-bold">Warehouse Management</h1><p className="text-sm text-muted-foreground">Locations, zones, capacity and stock transfer controls.</p></div><Button size="sm" asChild><Link href="/warehouses/transfers">Warehouse Transfers</Link></Button></div><div className="grid gap-3 md:grid-cols-3">{warehouses.map((wh)=><Card key={wh.id}><CardHeader><div className="flex justify-between"><CardTitle className="text-base">{wh.name}</CardTitle><Badge variant="success">{wh.status}</Badge></div></CardHeader><CardContent className="space-y-2 text-sm"><p className="text-muted-foreground">{wh.address}</p><p>Manager: <strong>{wh.manager}</strong></p><p>Capacity: <strong>{wh.capacity.toLocaleString('en-IN')} units</strong></p><p>Zones: {wh.zones.join(', ')}</p></CardContent></Card>)}</div><Card><CardHeader><CardTitle className="text-base">Warehouse stock references</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[750px] text-xs"><thead className="bg-muted/40"><tr>{['Warehouse','SKU','Batch','Movement','Qty'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{movements.map((m)=><tr key={m.id} className="border-t"><td className="px-3 py-3">{m.warehouseName}</td><td className="px-3 py-3">{m.skuCode}</td><td className="px-3 py-3">{m.batchNumber}</td><td className="px-3 py-3">{m.type}</td><td className="px-3 py-3">{m.quantity}</td></tr>)}</tbody></table></CardContent></Card></div>;
}
