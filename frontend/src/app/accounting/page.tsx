'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function AccountingPage(){
 const invoices=useErpStore((s)=>s.invoices);const payments=useErpStore((s)=>s.payments);const expenses=useErpStore((s)=>s.expenses);const journals=useErpStore((s)=>s.journals);const purchase=useErpStore((s)=>s.purchases);
 const revenue=invoices.filter((i)=>i.status==='Approved').reduce((s,i)=>s+i.totalPaise,0);
 const collection=payments.filter((p)=>p.ledgerPosted).reduce((s,p)=>s+p.amountPaise,0);
 const expense=expenses.filter((e)=>e.status==='Approved').reduce((s,e)=>s+e.amountPaise,0);
 const purchases=purchase.filter((p)=>p.status==='Approved').reduce((s,p)=>s+p.amountPaise,0);
 const net=revenue-purchases-expense;
 const subRoutes=['chart-of-accounts','journals','general-ledger','cash-book','bank-book','receivables','payables','trial-balance','profit-loss','balance-sheet','cash-flow','reconciliation'];
 const rows=[['Sales revenue',revenue],['Purchase expense',purchases],['Operating expense',expense],['Net result',net],['Cleared collections',collection]];
 return <div className="space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><Badge variant="outline">FINANCE</Badge><h1 className="mt-2 text-2xl font-bold">Accounting</h1><p className="text-sm text-muted-foreground">Illustrative double-entry controls and financial report workspace.</p></div><Button variant="outline" asChild><Link href="/accounting/journals">Journal Entries</Link></Button></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{rows.map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{formatPaiseINR(Number(v)||0)}</p></CardContent></Card>)}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{subRoutes.map((x)=><Button key={x} variant="outline" className="h-auto justify-start whitespace-normal py-3" asChild><Link href={`/accounting/${x}`}>{x.split('-').map((w)=>w[0].toUpperCase()+w.slice(1)).join(' ')}</Link></Button>)}</div><Card><CardHeader><CardTitle className="text-base">Recent journal entries</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[800px] text-xs"><thead className="bg-muted/40"><tr>{['Voucher','Date','Type','Narration','Debit','Credit','Status'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{journals.map((j)=>{const debit=j.lines.reduce((s,l)=>s+l.debitPaise,0);const credit=j.lines.reduce((s,l)=>s+l.creditPaise,0);return <tr key={j.id} className="border-t"><td className="px-3 py-3 font-mono">{j.voucherNumber}</td><td className="px-3 py-3">{j.date}</td><td className="px-3 py-3">{j.voucherType}</td><td className="px-3 py-3">{j.narration}</td><td className="px-3 py-3">{formatPaiseINR(debit)}</td><td className="px-3 py-3">{formatPaiseINR(credit)}</td><td className="px-3 py-3"><Badge variant={j.status==='Posted'?'success':'warning'}>{j.status}</Badge></td></tr>;})}</tbody></table><p className="mt-3 text-xs text-muted-foreground">All journal treatment is illustrative and requires accountant / CA verification. Posted journals are simulated and remain read-only in the demo.</p></CardContent></Card></div>;
}
