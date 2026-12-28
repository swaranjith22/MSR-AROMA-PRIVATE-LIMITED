'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Target,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiEmployeeMySummary, employeesApi } from '@/services/employees-api';

export default function EmployeeProfilePage() {
  const [summary, setSummary] = React.useState<ApiEmployeeMySummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    employeesApi.mySummary({ datePreset: 'this_month' })
      .then((res) => { if (active) setSummary(res); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Employee profile could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">Loading employee profile from PostgreSQL…</CardContent>
      </Card>
    );
  }

  if (error || !summary) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-destructive">
          {error || 'Employee profile is unavailable.'}
        </CardContent>
      </Card>
    );
  }

  const emp = summary.employee;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/employee/dashboard">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              My Employee Profile
            </h1>
            <p className="text-xs text-muted-foreground">
              Territory assignment, manager mapping, monthly target, and assigned dealers.
            </p>
          </div>
        </div>
        <Badge variant={emp.active ? 'success' : 'secondary'}>{emp.status}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-xl font-bold text-primary-foreground shadow-sm">
                {emp.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">{emp.name}</h2>
                <p className="text-xs text-muted-foreground">{emp.designation ?? emp.role}</p>
                <Badge variant="secondary" className="mt-1.5 font-mono text-[10px]">
                  {emp.employeeId ?? emp.id.slice(0, 8)}
                </Badge>
              </div>
            </div>

            <div className="space-y-3 border-t pt-4 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Assigned Territory</p>
                  <p className="font-medium text-foreground">{emp.territory ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Base Branch</p>
                  <p className="font-medium text-foreground">{emp.branch ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Reporting Manager</p>
                  <p className="font-medium text-foreground">{emp.reportingManager?.name ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Official Email</p>
                  <p className="font-medium text-foreground">{emp.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Contact Number</p>
                  <p className="font-medium text-foreground">{emp.mobile ?? '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-muted-foreground">Joining Date</p>
                  <p className="font-medium text-foreground">{emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString('en-IN') : '—'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-4 w-4 text-primary" />
                    Monthly Performance Summary
                  </CardTitle>
                  <CardDescription>Live sales and collections synced from PostgreSQL.</CardDescription>
                </div>
                <Badge variant="outline">{summary.kpis.achievementPercent.toFixed(1)}% of Target</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border p-3">
                <p className="text-[11px] text-muted-foreground">Monthly Target</p>
                <p className="mt-1 font-heading text-base font-bold tabular-nums">{formatPaiseStringINR(summary.kpis.monthlyTargetPaise)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-[11px] text-muted-foreground">Approved Sales</p>
                <p className="mt-1 font-heading text-base font-bold text-primary tabular-nums">{formatPaiseStringINR(summary.kpis.approvedSalesPaise)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-[11px] text-muted-foreground">Approved Collections</p>
                <p className="mt-1 font-heading text-base font-bold tabular-nums">{formatPaiseStringINR(summary.kpis.approvedCollectionsPaise)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-[11px] text-muted-foreground">Dealer Outstanding</p>
                <p className="mt-1 font-heading text-base font-bold tabular-nums">{formatPaiseStringINR(summary.kpis.dealerOutstandingPaise)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assigned Dealers ({emp.assignedDealers.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {emp.assignedDealers.length === 0 ? (
                <p className="text-xs text-muted-foreground">No dealers assigned yet.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {emp.assignedDealers.map((dealer) => (
                    <div key={dealer.id} className="rounded-lg border p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link href={`/dealers/${dealer.id}`} className="text-xs font-semibold text-primary hover:underline">{dealer.businessName}</Link>
                          <p className="font-mono text-[10px] text-muted-foreground">{dealer.dealerCode} · {dealer.dealerType}</p>
                        </div>
                        <Badge variant={dealer.active ? 'success' : 'secondary'}>{dealer.active ? 'Active' : 'Inactive'}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{[dealer.city, dealer.state].filter(Boolean).join(', ') || '—'}</p>
                      <div className="flex items-center justify-between border-t pt-2 text-[11px]">
                        <span className="text-muted-foreground">Outstanding</span>
                        <span className="font-semibold tabular-nums">{formatPaiseStringINR(dealer.outstandingPaise)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
