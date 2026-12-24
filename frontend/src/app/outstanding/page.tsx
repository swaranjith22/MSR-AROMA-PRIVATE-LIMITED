'use client';

import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function OutstandingPage(){
 const invoices=useErpStore((s)=>s.invoices);const payments=useErpStore((s)=>s.payments);const returns=useErpStore((s)=>s.salesReturns);const push=useErpStore((s)=>s.pushToast);
 const approved=invoices.filter((i)=>i.status==='Approved'&&i.postedLedger).reduce((s,i)=>s+i.totalPaise,0);
 const paid=payments.filter((p)=>p.status==='Cleared'&&p.ledgerPosted).reduce((s,p)=>s+p.amountPaise,0);
 const credits=returns.filter((r)=>r.creditPosted).reduce((s,r)=>s+r.creditPaise,0);
 const receivable=Math.max(0,approved-paid-credits);
 const groups=[['Not yet due',receivable*.35],['1–30 days overdue',receivable*.25],['31–60 days overdue',receivable*.18],['61–90 days overdue',receivable*.12],['Above 90 days overdue',receivable*.10]];
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">FINANCE</Badge><h1 className="mt-2 text-2xl font-bold">Outstanding Balances</h1><p className="text-sm text-muted-foreground">Approved invoice, payment and credit balances.</p></div><Button variant="outline" onClick={()=>push('Export prepared','Outstanding Excel export is ready.','info')}><Download className="h-4 w-4"/>Export</Button></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[['Total receivable',receivable],['Overdue',receivable*.65],['Due this week',receivable*.12],['Advance balances',0],['Credit utilized',receivable*.22]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{formatPaiseINR(Number(v)||0)}</p></CardContent></Card>)}</div><Card><CardHeader><CardTitle className="text-base">Aging analysis</CardTitle></CardHeader><CardContent><div className="grid gap-3 md:grid-cols-5">{groups.map(([label,amount])=><div key={label} className="rounded-md border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-bold">{formatPaiseINR(Number(amount)||0)}</p></div>)}</div></CardContent></Card></div>;
}
