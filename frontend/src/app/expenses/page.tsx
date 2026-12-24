'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function ExpensesPage(){
 const expenses=useErpStore((s)=>s.expenses);const push=useErpStore((s)=>s.pushToast);
 const approved=expenses.filter((e)=>e.status==='Approved').reduce((s,e)=>s+e.amountPaise,0);
 const pending=expenses.filter((e)=>e.status==='Pending Approval').reduce((s,e)=>s+e.amountPaise,0);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">FINANCE</Badge><h1 className="mt-2 text-2xl font-bold">Expense Management</h1><p className="text-sm text-muted-foreground">Claims, bill previews, approval and reimbursement tracking.</p></div><Button onClick={()=>push('Expense draft','Expense registration form prepared in this prototype.','info')}>Register Expense</Button></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Approved',approved],['Pending',pending],['Paid',expenses.filter((e)=>e.paymentStatus==='Paid').length],['Pending claims',expenses.filter((e)=>e.status==='Pending Approval').length]].map(([l,v])=><Card key={l}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold">{typeof v==='number'&&(l==='Approved'||l==='Pending')?formatPaiseINR(v):v}</p></CardContent></Card>)}</div><Card><CardHeader><CardTitle className="text-base">Expense register</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[900px] text-xs"><thead className="bg-muted/40"><tr>{['Number','Date','Category','Department','Employee','Amount','Approval','Payment'].map((h)=><th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead><tbody>{expenses.map((e)=><tr key={e.id} className="border-t"><td className="px-3 py-3">{e.number}</td><td className="px-3 py-3">{e.date}</td><td className="px-3 py-3">{e.category}</td><td className="px-3 py-3">{e.department}</td><td className="px-3 py-3">{e.employeeName}</td><td className="px-3 py-3 font-medium">{formatPaiseINR(e.amountPaise)}</td><td className="px-3 py-3"><Badge variant={e.status==='Approved'?'success':'warning'}>{e.status}</Badge></td><td className="px-3 py-3">{e.paymentStatus}</td></tr>)}</tbody></table></CardContent></Card></div>;
}
