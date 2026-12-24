'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function GstPage(){
 const invoices=useErpStore((s)=>s.invoices);const purchases=useErpStore((s)=>s.purchases);const filings=useErpStore((s)=>s.gstFilings);const notices=useErpStore((s)=>s.gstNotices);
 const output=invoices.filter((i)=>i.status==='Approved').reduce((s,i)=>s+i.cgstPaise+i.sgstPaise+i.igstPaise,0);
 const input=purchases.filter((p)=>p.status==='Approved').reduce((s,p)=>s+Math.round(p.amountPaise*.05),0);
 const routes=['sales-register','purchase-register','gstr-1','gstr-3b','gstr-2b','gstr-9','gstr-9c','reconciliation','filings','notices'];
 return <div className="space-y-5"><div><Badge variant="outline">TAXATION</Badge><h1 className="mt-2 text-2xl font-bold">GST Dashboard</h1><p className="text-sm text-muted-foreground">Illustrative GST registers and return preparation for CA verification.</p></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[['Output GST',output],['Potential ITC',input],['CGST preview',Math.round(output/3)],['SGST preview',Math.round(output/3)],['IGST preview',Math.round(output/3)]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{formatPaiseINR(Number(v)||0)}</p></CardContent></Card>)}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{routes.map((x)=><Button key={x} variant="outline" className="h-auto justify-start whitespace-normal py-3" asChild><Link href={`/gst/${x}`}>{x.toUpperCase().replaceAll('-',' ')}</Link></Button>)}</div><div className="grid gap-4 lg:grid-cols-2"><Card><CardHeader><CardTitle className="text-base">Filing records</CardTitle></CardHeader><CardContent className="space-y-2">{filings.map((f)=><div key={f.id} className="flex items-center justify-between rounded-md border p-3 text-xs"><div><p className="font-medium">{f.returnType} · {f.taxPeriod}</p><p className="text-muted-foreground">Due {f.dueDate}</p></div><Badge variant={f.status==='Filed'?'success':'warning'}>{f.status}</Badge></div>)}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">GST notices</CardTitle></CardHeader><CardContent className="space-y-2">{notices.map((n)=><div key={n.id} className="rounded-md border p-3 text-xs"><p className="font-medium">{n.number}</p><p className="text-muted-foreground">{n.summary}</p><Badge variant="warning" className="mt-2">{n.status}</Badge></div>)}</CardContent></Card></div><p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">DEMO: GST amounts and classifications are illustrative. They require CA confirmation and must not be represented as statutory returns or official filing submissions.</p></div>;
}
