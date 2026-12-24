'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function SalesReturnsPage(){
 const returns=useErpStore((s)=>s.salesReturns);const approve=useErpStore((s)=>s.approveSalesReturn);const push=useErpStore((s)=>s.pushToast);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">SALES</Badge><h1 className="mt-2 text-2xl font-bold">Sales Returns &amp; Credit Notes</h1><p className="text-sm text-muted-foreground">Approved-invoice returns with batch and disposition controls.</p></div><Button onClick={()=>push('Return workflow','Use the existing approved-invoice return workflow.','info')}>New Return</Button></div><Card><CardHeader><CardTitle className="text-base">Return register</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['Credit note','Invoice','Dealer','SKU','Batch','Qty','Reason','Disposition','Credit','Status','Action'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{returns.map((r)=><tr key={r.id} className="border-t"><td className="px-3 py-3 font-mono">{r.creditNoteNumber}</td><td className="px-3 py-3">{r.originalInvoiceId}</td><td className="px-3 py-3">{r.dealerName}</td><td className="px-3 py-3">{r.skuCode}</td><td className="px-3 py-3">{r.batchNumber}</td><td className="px-3 py-3">{r.quantity}</td><td className="px-3 py-3">{r.reason}</td><td className="px-3 py-3">{r.condition}</td><td className="px-3 py-3">{formatPaiseINR(r.creditPaise)}</td><td className="px-3 py-3"><Badge variant={r.status==='Approved'?'success':'warning'}>{r.status}</Badge></td><td className="px-3 py-3">{r.status==='Pending Approval'&&<Button size="sm" onClick={()=>approve(r.id)}>Approve Credit</Button>}</td></tr>)}</tbody></table></CardContent></Card></div>;
}
