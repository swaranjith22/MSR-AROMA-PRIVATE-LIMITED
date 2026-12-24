'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function SuppliersPage(){
 const suppliers=useErpStore((s)=>s.suppliers);const currentUser=useErpStore((s)=>s.currentUser);
 const canSeeBank=currentUser?.role==='SUPER_ADMIN'||currentUser?.role==='ADMIN';
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">OPERATIONS</Badge><h1 className="mt-2 text-2xl font-bold">Supplier Management</h1><p className="text-sm text-muted-foreground">Raw material and packaging vendor directory.</p></div><Button size="sm">Register Supplier</Button></div><div className="grid gap-3 md:grid-cols-3">{suppliers.map((supplier)=><Card key={supplier.id}><CardHeader><div className="flex justify-between"><CardTitle className="text-base">{supplier.name}</CardTitle><Badge variant="success">{supplier.status}</Badge></div></CardHeader><CardContent className="space-y-2 text-sm"><p>{supplier.contactPerson} · {supplier.phone}</p><p className="text-muted-foreground">{supplier.category} · {supplier.paymentTerms}</p><p>Materials: {supplier.materials.join(', ')}</p><p>Opening payable: <strong>{formatPaiseINR(supplier.openingBalancePaise)}</strong></p>{canSeeBank&&<p className="text-xs text-muted-foreground">Bank details protected as fictional/demo information.</p>}<Button size="sm" variant="outline" asChild><Link href={`/suppliers/${supplier.id}`}>View Profile</Link></Button></CardContent></Card>)}</div></div>;
}
