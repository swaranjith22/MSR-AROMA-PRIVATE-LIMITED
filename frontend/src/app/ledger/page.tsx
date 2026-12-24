'use client';

import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function LedgerPage(){
 const invoices=useErpStore((s)=>s.invoices);const payments=useErpStore((s)=>s.payments);const returns=useErpStore((s)=>s.salesReturns);const dealers=useErpStore((s)=>s.dealers);const push=useErpStore((s)=>s.pushToast);
 const rows=dealers.slice(0,6).map((dealer)=>{const opening=dealer.openingBalancePaise;const debits=invoices.filter((i)=>i.dealerId===dealer.id&&i.postedLedger).reduce((s,i)=>s+i.totalPaise,0);const paymentsCredit=payments.filter((p)=>p.dealerId===dealer.id&&p.ledgerPosted).reduce((s,p)=>s+p.amountPaise,0);const returnCredits=returns.filter((r)=>r.dealerId===dealer.id&&r.creditPosted).reduce((s,r)=>s+r.creditPaise,0);const credits=paymentsCredit+returnCredits;return {...dealer,opening,debits,paymentsCredit,returnCredits,credits,running:opening+debits-credits};});
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">FINANCE</Badge><h1 className="mt-2 text-2xl font-bold">Account Ledger</h1><p className="text-sm text-muted-foreground">Unified party balances from approved invoices, cleared payments and approved credits.</p></div><Button variant="outline" onClick={()=>push('Statement prepared','Dealer ledger PDF / Excel export is ready.','info')}><Download className="h-4 w-4"/>Statement / Excel</Button></div><Card><CardHeader><CardTitle className="text-base">Dealer ledger summary</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[850px] text-xs"><thead className="bg-muted/40"> <tr>{['Dealer','Opening','Approved invoices','Return credits','Cleared payments','Closing balance'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{rows.map((r)=><tr key={r.id} className="border-t"><td className="px-3 py-3">{r.businessName}</td><td className="px-3 py-3">{formatPaiseINR(r.opening)}</td><td className="px-3 py-3">{formatPaiseINR(r.debits)}</td> <td className="px-3 py-3">{formatPaiseINR(r.returnCredits)}</td><td className="px-3 py-3">{formatPaiseINR(r.paymentsCredit)}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(r.running)}</td></tr>)}</tbody></table></CardContent></Card></div>;
}
