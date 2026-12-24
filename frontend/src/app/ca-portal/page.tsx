'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function CaPortalPage(){
 const invoices=useErpStore((s)=>s.invoices);const filings=useErpStore((s)=>s.gstFilings);const notices=useErpStore((s)=>s.gstNotices);
 const approved=invoices.filter((i)=>i.status==='Approved');
 const tax=approved.reduce((s,i)=>s+i.cgstPaise+i.sgstPaise+i.igstPaise,0);
 const links=['gst/sales-register','gst/purchase-register','gst/gstr-1','gst/gstr-3b','gst/gstr-2b','gst/gstr-9','gst/gstr-9c','gst/filings','gst/notices'];
 return <div className="space-y-5"><div><Badge variant="outline">CA PORTAL · RESTRICTED</Badge><h1 className="mt-2 text-2xl font-bold">Chartered Accountant Dashboard</h1><p className="text-sm text-muted-foreground">Approved financial records and GST drafts only.</p></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Approved invoices',approved.length],['Approved sales',formatPaiseINR(approved.reduce((s,i)=>s+i.totalPaise,0))],['Illustrative tax',formatPaiseINR(tax)],['Open notices',notices.filter((n)=>n.status==='Open').length]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 font-bold">{v}</p></CardContent></Card>)}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{links.map((href)=><Button key={href} variant="outline" asChild><Link href={`/${href}`}>{href.split('/').pop()?.replaceAll('-',' ').toUpperCase()}</Link></Button>)}</div><Card><CardHeader><CardTitle className="text-base">Filing status</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-3">{filings.map((f)=><div key={f.id} className="rounded-md border p-3 text-xs"><p className="font-medium">{f.returnType} · {f.taxPeriod}</p><p className="text-muted-foreground">Due {f.dueDate}</p><Badge variant={f.status==='Filed'?'success':'warning'} className="mt-2">{f.status}</Badge></div>)}</CardContent></Card></div>;
}
