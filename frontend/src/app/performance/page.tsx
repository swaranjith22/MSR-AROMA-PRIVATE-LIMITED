'use client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
export default function PerformancePage(){const employees=useErpStore((s)=>s.employees);return <div className="space-y-5"><Badge variant="outline">PEOPLE</Badge><h1 className="mt-2 text-2xl font-bold">Targets &amp; Incentives</h1><div className="grid gap-3 md:grid-cols-3">{employees.map((employee,i)=><Card key={employee.id}><CardHeader><CardTitle className="text-base">{employee.name}</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><p>Territory: {employee.territory}</p><p>Sales achievement: <strong>{[86,94,78][i]}%</strong></p><p>Collection achievement: <strong>{[82,91,75][i]}%</strong></p><Badge variant={i===1?'success':'warning'}>{i===1?'Above target':'In progress'}</Badge></CardContent></Card>)}</div></div>}
