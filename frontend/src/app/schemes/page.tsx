'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';

export default function SchemesPage(){
 const schemes=useErpStore((s)=>s.schemes);const push=useErpStore((s)=>s.pushToast);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">SALES</Badge><h1 className="mt-2 text-2xl font-bold">Schemes &amp; Discounts</h1><p className="text-sm text-muted-foreground">Date-effective channel promotions and billing suggestions.</p></div><Button onClick={()=>push('Demo scheme','Scheme creation is represented in the prototype.','info')}>New Scheme</Button></div><div className="grid gap-3 md:grid-cols-2">{schemes.map((scheme)=><Card key={scheme.id}><CardHeader><div className="flex justify-between"><CardTitle className="text-base">{scheme.name}</CardTitle><Badge variant={scheme.status==='Active'?'success':'secondary'}>{scheme.status}</Badge></div></CardHeader><CardContent className="space-y-2 text-sm"><p>{scheme.channel} · {scheme.type}</p><p className="text-muted-foreground">{scheme.startDate} to {scheme.endDate}</p><div className="grid grid-cols-2 gap-2 rounded-md border p-3"><p>Minimum quantity<br/><strong>{scheme.minimumQuantity}</strong></p><p>Free quantity<br/><strong>{scheme.freeQuantity}</strong></p><p>Discount<br/><strong>{scheme.discountPct}%</strong></p><p>Usage<br/><strong>{scheme.usageCount}</strong></p></div><p className="text-xs text-muted-foreground">Promotion tax treatment is configurable and requires CA confirmation.</p></CardContent></Card>)}</div></div>;
}
