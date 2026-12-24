'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function NewPaymentPage(){
 const dealers=useErpStore((s)=>s.dealers);const invoices=useErpStore((s)=>s.invoices);const add=useErpStore((s)=>s.addPayment);const push=useErpStore((s)=>s.pushToast);
 const [dealerId,setDealerId]=React.useState(dealers[0]?.id??'');const [method,setMethod]=React.useState<'Cash'|'UPI'|'Bank Transfer'|'Cheque'>('UPI');const [amount,setAmount]=React.useState('20000');const [reference,setReference]=React.useState('DEMO-PAY-001');
 const dealer=dealers.find((d)=>d.id===dealerId);const posted=invoices.filter((i)=>i.dealerId===dealerId&&i.status==='Approved').reduce((s,i)=>s+i.totalPaise,0);const amountPaise=Math.round((Number(amount)||0)*100);
 const submit=()=>{if(!dealer||amountPaise<=0){push('Validation required','Select a dealer and enter a positive amount.','warning');return;}add({id:`pay-${Date.now()}`,receiptNumber:`MSR-RCP-2026-${String(Date.now()).slice(-4)}`,dealerId:dealer.id,dealerName:dealer.businessName,amountPaise,method,referenceNo:reference,paymentDate:'2026-12-24',status:'Pending Approval',allocations:invoices.filter((i)=>i.dealerId===dealerId&&i.status==='Approved').slice(0,1).map((i)=>({invoiceId:i.id,amountPaise})),notes:'Created in payment prototype.',ledgerPosted:false,chequeNumber:method==='Cheque'?`CHQ-${String(Date.now()).slice(-6)}`:undefined,chequeDate:method==='Cheque'?'2026-12-24':undefined});push('Payment submitted','Pending payments do not reduce outstanding until approval.','success');};
 return <div className="space-y-5"><Button size="sm" variant="ghost" asChild><Link href="/receive-payments"><ArrowLeft className="h-4 w-4"/>Payments</Link></Button><h1 className="text-2xl font-bold">New Payment Collection</h1><div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><CardHeader><CardTitle className="text-base">Collection details</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-2"><div><Label>Dealer</Label><Select value={dealerId} onValueChange={setDealerId}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{dealers.map((d)=><SelectItem key={d.id} value={d.id}>{d.businessName}</SelectItem>)}</SelectContent></Select></div><div><Label>Payment method</Label><Select value={method} onValueChange={(v)=>setMethod(v as typeof method)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="UPI">UPI</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Cheque">Cheque</SelectItem></SelectContent></Select></div><div><Label>Amount (₹)</Label><Input type="number" min="0" value={amount} onChange={(e)=>setAmount(e.target.value)}/></div><div><Label>Transaction reference</Label><Input value={reference} onChange={(e)=>setReference(e.target.value)}/></div></CardContent></Card><Card><CardHeader><CardTitle className="text-base">Outstanding preview</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><p>Approved invoice balance: <strong>{formatPaiseINR(posted)}</strong></p><p>Payment submitted: <strong>{formatPaiseINR(amountPaise)}</strong></p><p className="text-xs text-muted-foreground">Pending or uncleared cheque payments do not reduce outstanding.</p><Button className="mt-3" onClick={submit}>Submit for Approval</Button></CardContent></Card></div></div>;
}
