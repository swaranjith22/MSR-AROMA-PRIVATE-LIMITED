'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpStore } from '@/store/use-erp-store';
import { formatPaiseINR } from '@/lib/money';

export default function EmployeesPage(){
 const employees=useErpStore((s)=>s.employees);const currentUser=useErpStore((s)=>s.currentUser);
 const restricted=currentUser?.role==='SALES_EMPLOYEE';
 return <div className="space-y-5"><div className="flex justify-between"><div><Badge variant="outline">PEOPLE</Badge><h1 className="mt-2 text-2xl font-bold">Employee Management</h1><p className="text-sm text-muted-foreground">Directory, territory assignments and role-scoped profiles.</p></div>{!restricted&&<Button>Register Employee</Button>}</div><div className="grid gap-3 md:grid-cols-3">{employees.map((employee)=><Card key={employee.id}><CardHeader><div className="flex justify-between"><CardTitle className="text-base">{employee.name}</CardTitle><Badge variant={employee.status==='Active'?'success':'secondary'}>{employee.status}</Badge></div></CardHeader><CardContent className="space-y-2 text-sm"><p>{employee.designation}</p><p className="text-muted-foreground">{employee.department} · {employee.employeeId}</p><p>Territory: {employee.territory}</p>{!restricted&&<p>Monthly salary: <strong>{formatPaiseINR(employee.monthlySalaryPaise)}</strong></p>}<Button size="sm" variant="outline" asChild><Link href={`/employees/${employee.id}`}>View Profile</Link></Button></CardContent></Card>)}</div></div>;
}
