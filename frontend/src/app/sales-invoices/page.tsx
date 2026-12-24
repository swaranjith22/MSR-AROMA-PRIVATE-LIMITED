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

export default function SalesInvoicesPage(){
  const invoices=useErpStore((s)=>s.invoices);const submit=useErpStore((s)=>s.submitInvoiceApproval);const approve=useErpStore((s)=>s.approveInvoice);const pushToast=useErpStore((s)=>s.pushToast);const [search,setSearch]=React.useState('');
  const filtered=invoices.filter((inv)=>`${inv.invoiceNumber} ${inv.dealerName}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge variant="outline">SALES</Badge><h1 className="mt-2 text-2xl font-bold">Sales Invoices</h1><p className="text-sm text-muted-foreground">Draft, approval-gated and posted tax invoices.</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>pushToast('Export prepared','Invoice Excel export is ready.','info')}><Download className="h-4 w-4"/>Export</Button><Button size="sm" asChild><Link href="/sales-invoices/new"><Plus className="h-4 w-4"/>New Invoice</Link></Button></div></div>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['All',invoices.length],['Approved',invoices.filter((i)=>i.status==='Approved').length],['Pending',invoices.filter((i)=>i.status.includes('Pending')).length],['Rejected',invoices.filter((i)=>i.status==='Rejected').length]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{v}</p></CardContent></Card>)}</div>
  <Card><CardHeader className="pb-3"><CardTitle className="text-base">Invoice register</CardTitle></CardHeader><CardContent className="space-y-3"><div className="relative max-w-md"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"/><Input className="pl-8" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search invoice or dealer"/></div><div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[950px] text-xs"><thead className="bg-muted/40"><tr>{['Invoice','Dealer','Date','Due','Total','Status','Posting','Actions'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{filtered.map((inv)=><tr key={inv.id} className="border-t"><td className="px-3 py-3 font-mono">{inv.invoiceNumber}</td><td className="px-3 py-3">{inv.dealerName}</td><td className="px-3 py-3">{inv.invoiceDate}</td><td className="px-3 py-3">{inv.dueDate}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(inv.totalPaise)}</td><td className="px-3 py-3"><Badge variant={inv.status==='Approved'?'success':inv.status==='Rejected'?'secondary':'warning'}>{inv.status}</Badge></td><td className="px-3 py-3">{inv.postedLedger?'Posted':'Not posted'}</td><td className="px-3 py-3"><div className="flex gap-1"><Button size="sm" variant="outline" asChild><Link href={`/sales-invoices/${inv.id}`}>View</Link></Button>{inv.status==='Draft'&&<Button size="sm" onClick={()=>{submit(inv.id);pushToast('Submitted','Invoice moved to approval workflow.','success')}}>Submit</Button>}{inv.status==='Pending Bill Approval'&&<Button size="sm" onClick={()=>{approve(inv.id);pushToast('Invoice approved','Ledger and approved sales are updated once.','success')}}>Approve</Button>}</div></td></tr>)}</tbody></table></div></CardContent></Card></div>;
}
