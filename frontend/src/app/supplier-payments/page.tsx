'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function SupplierPaymentsPage(){
 const suppliers=useErpStore((s)=>s.suppliers);const purchases=useErpStore((s)=>s.purchases);const push=useErpStore((s)=>s.pushToast);
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">FINANCE</Badge><h1 className="mt-2 text-2xl font-bold">Supplier Payments</h1><p className="text-sm text-muted-foreground">Approved purchase invoice allocations and clearance tracking.</p></div><Button onClick={()=>push('Payment draft','Supplier payment form prepared in this prototype.','info')}>New Supplier Payment</Button></div><div className="grid gap-3 md:grid-cols-3">{suppliers.map((supplier)=>{const payable=supplier.openingBalancePaise+purchases.filter((p)=>p.supplierId===supplier.id&&p.status==='Approved').reduce((sum,p)=>sum+p.amountPaise,0);return <Card key={supplier.id}><CardHeader><CardTitle className="text-base">{supplier.name}</CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">Outstanding payable</p><p className="mt-1 text-lg font-bold">{formatPaiseINR(payable)}</p><p className="mt-2 text-xs">{supplier.paymentTerms}</p></CardContent></Card>;})}</div><Card><CardHeader><CardTitle className="text-base">Payment history</CardTitle></CardHeader><CardContent className="p-4 text-sm text-muted-foreground">No posted supplier payment is available in the demo. Pending payments will not reduce supplier outstanding.</CardContent></Card></div>;
}
