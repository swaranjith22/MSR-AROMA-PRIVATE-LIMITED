'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function InvoiceDetailPage(){
 const params=useParams<{id:string}>();const invoices=useErpStore((s)=>s.invoices);const inv=invoices.find((i)=>i.id===params.id);const push=useErpStore((s)=>s.pushToast);
 if(!inv)return <Card><CardContent className="p-6">Invoice not found.<Button asChild variant="outline" className="mt-3"><Link href="/sales-invoices">Back</Link></Button></CardContent></Card>;
 return <div className="space-y-5"><Button size="sm" variant="ghost" asChild><Link href="/sales-invoices"><ArrowLeft className="h-4 w-4"/>Sales Invoices</Link></Button><div className="flex flex-wrap justify-between gap-3"><div><h1 className="text-2xl font-bold">{inv.invoiceNumber}</h1><p className="text-sm text-muted-foreground">DEMO · {inv.requestNumber} · {inv.invoiceDate}</p></div><div className="flex gap-2"><Badge variant={inv.status==='Approved'?'success':'warning'}>{inv.status}</Badge><Button size="sm" variant="outline" onClick={()=>push('PDF preview','Branded A4 prototype invoice PDF is prepared in this demo.','info')}><Download className="h-4 w-4"/>Print / PDF</Button></div></div>
 <Card><CardHeader><CardTitle className="text-base">Dealer and tax details</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm md:grid-cols-3"><p><span className="text-muted-foreground">Dealer</span><br/><strong>{inv.dealerName}</strong></p><p><span className="text-muted-foreground">Invoice date / due date</span><br/><strong>{inv.invoiceDate} / {inv.dueDate}</strong></p><p><span className="text-muted-foreground">Tax preview</span><br/><strong>Illustrative 5% · CA verification required</strong></p></CardContent></Card>
 <Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['SKU','Pack','Qty','Free','Rate','Discount','Taxable','CGST','SGST','IGST','Line total'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{inv.lines.map((l)=><tr key={l.skuId} className="border-t"><td className="px-3 py-3 font-mono">{l.skuCode}</td><td className="px-3 py-3">{l.packSize}</td><td className="px-3 py-3">{l.quantity}</td><td className="px-3 py-3">{l.freeQuantity}</td><td className="px-3 py-3">{formatPaiseINR(l.ratePaise)}</td><td className="px-3 py-3">{l.discountPct}%</td><td className="px-3 py-3">{formatPaiseINR(l.taxablePaise)}</td><td className="px-3 py-3">{formatPaiseINR(l.cgstPaise)}</td><td className="px-3 py-3">{formatPaiseINR(l.sgstPaise)}</td><td className="px-3 py-3">{formatPaiseINR(l.igstPaise)}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(l.lineTotalPaise)}</td></tr>)}</tbody></table></CardContent></Card>
 <Card><CardContent className="ml-auto max-w-sm space-y-2 p-4 text-sm"><p className="flex justify-between"><span>Taxable</span><strong>{formatPaiseINR(inv.taxablePaise)}</strong></p><p className="flex justify-between"><span>CGST / SGST</span><strong>{formatPaiseINR(inv.cgstPaise+inv.sgstPaise)}</strong></p><p className="flex justify-between border-t pt-2 text-lg"><span>Payable</span><strong>{formatPaiseINR(inv.totalPaise)}</strong></p></CardContent></Card></div>;
}
