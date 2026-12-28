'use client';

import * as React from 'react';
import Link from 'next/link';
import { Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiEmployee, employeesApi } from '@/services/employees-api';

export default function PerformanceTargetsPage() {
  const [employees, setEmployees] = React.useState<ApiEmployee[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    employeesApi.list({ page: 1, limit: 100 })
      .then((res) => { if (active) setEmployees(res.data); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load performance metrics.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="outline">PEOPLE · TARGETS & PERFORMANCE</Badge>
        <h1 className="mt-2 font-heading text-2xl font-bold">Employee Sales Targets & Collections</h1>
        <p className="text-sm text-muted-foreground">Live target achievement reconciled from approved PostgreSQL invoices and payments.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Target className="h-4 w-4" />Monthly Performance Leaderboard</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[820px] text-xs">
            <thead className="bg-muted/40">
              <tr>{['Employee', 'Code', 'Territory', 'Monthly Target', 'Approved Sales', 'Approved Collections', 'Achievement', 'Action'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Loading employee metrics…</td></tr>
              ) : employees.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No performance records found.</td></tr>
              ) : employees.map((emp) => (
                <tr key={emp.id} className="border-t">
                  <td className="px-3 py-3 font-medium">{emp.name}</td>
                  <td className="px-3 py-3 font-mono">{emp.employeeId || '—'}</td>
                  <td className="px-3 py-3">{emp.territory || '—'}</td>
                  <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(emp.metrics.monthlyTargetPaise)}</td>
                  <td className="px-3 py-3 tabular-nums font-semibold">{formatPaiseStringINR(emp.metrics.approvedSalesPaise)}</td>
                  <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(emp.metrics.approvedCollectionsPaise)}</td>
                  <td className="px-3 py-3 font-semibold tabular-nums">{emp.metrics.achievementPercent}%</td>
                  <td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/employees/${emp.id}`}>Manage</Link></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
