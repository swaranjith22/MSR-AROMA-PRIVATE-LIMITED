'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function PurchasesPage(){
 const purchases=useErpStore((s)=>s.purchases);const push=useErpStore((s)=>s.pushToast);
 return <div className="space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><Badge variant="outline">OPERATIONS</Badge><h1 className="mt-2 text-2xl font-bold">Purchase Management</h1><p className="text-sm text-muted-foreground">Requisition to purchase invoice and inventory receipt.</p></div><div className="flex flex-wrap gap-2">{['requisitions','orders','receipts','invoices','returns'].map((x)=><Button key={x} size="sm" variant="outline" asChild><Link href={`/purchases/${x}`}>{x[0].toUpperCase()+x.slice(1)}</Link></Button>)}</div></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{['Requisition','Purchase Order','Goods Receipt','Purchase Invoice'].map((kind)=><Card key={kind}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{kind}</p><p className="mt-1 text-lg font-bold">{purchases.filter((p)=>p.kind===kind).length}</p></CardContent></Card>)}</div><Card><CardHeader><CardTitle className="text-base">Purchase register</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[850px] text-xs"><thead className="bg-muted/40"><tr>{['Number','Supplier','Type','Date','Amount','Status','Action'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{purchases.map((p)=><tr key={p.id} className="border-t"><td className="px-3 py-3 font-mono">{p.number}</td><td className="px-3 py-3">{p.supplierName}</td><td className="px-3 py-3">{p.kind}</td><td className="px-3 py-3">{p.date}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(p.amountPaise)}</td><td className="px-3 py-3"><Badge variant={p.status==='Approved'?'success':'warning'}>{p.status}</Badge></td><td className="px-3 py-3"><Button size="sm" variant="outline" onClick={()=>push('Purchase document','This prototype document preview is ready.','info')}>View</Button></td></tr>)}</tbody></table></CardContent></Card></div>;
}
