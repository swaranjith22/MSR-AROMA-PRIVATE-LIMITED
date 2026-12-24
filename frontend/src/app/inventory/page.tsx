'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';

export default function InventoryPage(){
 const movements=useErpStore((s)=>s.stockMovements);const warehouses=useErpStore((s)=>s.warehouses);
 const inward=movements.filter((m)=>m.type==='Inward'||m.type==='Opening Stock').reduce((s,m)=>s+m.quantity,0);
 const outward=movements.filter((m)=>m.type==='Outward').reduce((s,m)=>s+m.quantity,0);
 const damaged=movements.filter((m)=>m.type==='Damaged'||m.type==='Write-off').reduce((s,m)=>s+m.quantity,0);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">OPERATIONS</Badge><h1 className="mt-2 text-2xl font-bold">Inventory Control</h1><p className="text-sm text-muted-foreground">Append-only stock movements, batches and warehouse availability.</p></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" asChild><Link href="/inventory/stock">Stock</Link></Button><Button size="sm" variant="outline" asChild><Link href="/inventory/movements">Movements</Link></Button></div></div>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[['Available units',inward-outward-damaged],['Inward movements',inward],['Outward movements',outward],['Damaged / write-off',damaged],['Warehouses',warehouses.length]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{v}</p></CardContent></Card>)}</div>
 <Card><CardHeader><CardTitle className="text-base">Recent stock ledger</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['Reference','SKU','Batch','Warehouse','Movement','Qty','Status'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{movements.map((m)=><tr key={m.id} className="border-t"><td className="px-3 py-3 font-mono">{m.reference}</td><td className="px-3 py-3">{m.skuCode}</td><td className="px-3 py-3">{m.batchNumber}</td><td className="px-3 py-3">{m.warehouseName}</td><td className="px-3 py-3">{m.type}</td><td className="px-3 py-3">{m.quantity} {m.unit}</td><td className="px-3 py-3"><Badge variant={m.status==='Posted'?'success':'warning'}>{m.status}</Badge></td></tr>)}</tbody></table></CardContent></Card></div>;
}
