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
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DEMO_ACCOUNTS } from '@/constants/roles';
import { formatDateIN, formatINR } from '@/lib/formatters';
import {
  getEmployeeDashboardSnapshot,
  getSyncedEmployeeEntries,
} from '@/services/employee.service';
import { useErpStore } from '@/store/use-erp-store';

export default function EmployeeProfilePage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const employeeDraftsByAccount = useErpStore((s) => s.employeeDraftsByAccount);

  const activeEmployee =
    currentUser?.role === 'SALES_EMPLOYEE' ? currentUser : DEMO_ACCOUNTS[2];
  const entriesForEmployee = React.useMemo(
    () =>
      getSyncedEmployeeEntries(
        activeEmployee.id,
        approvalRequests,
        employeeDraftsByAccount[activeEmployee.id] ?? []
      ),
    [activeEmployee.id, approvalRequests, employeeDraftsByAccount]
  );

  const snapshot = React.useMemo(
    () =>
      getEmployeeDashboardSnapshot(
        activeEmployee.id,
        entriesForEmployee,
        'this_month',
        '2026-12-01',
        '2026-12-24',
        'All Products',
        'All'
      ),
    [activeEmployee.id, entriesForEmployee]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="gold">Sales Executive Profile (Demo)</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground">
            My Profile & Territory Portfolio
          </h1>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/employee/dashboard">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Dashboard
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Identity & Contact Card */}
        <Card className="lg:col-span-5 p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-primary text-xl font-bold text-white ring-2 ring-gold/50">
              {activeEmployee.initials}
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                {activeEmployee.name}
              </h2>
              <p className="text-xs font-medium text-primary">{activeEmployee.designation}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {activeEmployee.employeeId}
                </Badge>
                <Badge variant="secondary">{activeEmployee.role}</Badge>
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t pt-4 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Assigned Territory</p>
                <p className="font-semibold text-foreground">{activeEmployee.territory}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <UserCheck className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Reporting Manager</p>
                <p className="font-semibold text-foreground">{activeEmployee.reportingManager}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Contact Number</p>
                <p className="font-semibold text-foreground">{activeEmployee.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Work Email</p>
                <p className="font-semibold text-foreground">{activeEmployee.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Base Depot / Branch</p>
                <p className="font-semibold text-foreground">{activeEmployee.branch}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="text-muted-foreground">Joining Date</p>
                <p className="font-semibold text-foreground tabular-nums">
                  {formatDateIN(activeEmployee.joiningDate)}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Performance Summary + Quota */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              December 2026 Performance Summary
            </CardTitle>
            <CardDescription>
              Live metrics computed from your approved invoices & reconciled collections
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Monthly Target</p>
                <p className="mt-1 font-heading text-lg font-bold tabular-nums">
                  {formatINR(snapshot.targetSummary.monthlyTarget)}
                </p>
              </div>
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Approved Sales (MTD)</p>
                <p className="mt-1 font-heading text-lg font-bold text-primary tabular-nums">
                  {formatINR(snapshot.targetSummary.approvedSales)}
                </p>
              </div>
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Target Achievement</p>
                <p className="mt-1 font-heading text-lg font-bold text-foreground tabular-nums">
                  {snapshot.targetSummary.achievementPct.toFixed(1)}%
                </p>
              </div>
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Approved Collections</p>
                <p className="mt-1 font-heading text-lg font-bold text-status-success tabular-nums">
                  {formatINR(snapshot.kpis.approvedCollections)}
                </p>
              </div>
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Dealer Outstanding</p>
                <p className="mt-1 font-heading text-lg font-bold text-red-600 dark:text-red-400 tabular-nums">
                  {formatINR(snapshot.kpis.officialOutstanding)}
                </p>
              </div>
              <div className="rounded-md border bg-secondary/35 p-3.5">
                <p className="text-muted-foreground">Assigned Dealers</p>
                <p className="mt-1 font-heading text-lg font-bold tabular-nums">
                  {snapshot.dealers.length} Accounts
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-semibold text-foreground">
                Recent Monthly History
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
                {snapshot.monthlyHistory.map((m) => (
                  <div key={m.month} className="rounded border p-2.5 text-center bg-card">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                      {m.month}
                    </p>
                    <p className="mt-1 font-semibold text-primary tabular-nums">
                      {formatINR(m.approvedSales)}
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      /{formatINR(m.target)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Dealers Portfolio */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            My Assigned Dealers ({snapshot.dealers.length})
          </CardTitle>
          <CardDescription>
            Official outstanding balances exclude unapproved pending bills and uncleared payment receipts
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Dealer Code & Name</th>
                  <th className="px-4 py-2.5">Tier</th>
                  <th className="px-4 py-2.5">Location & Contact</th>
                  <th className="px-4 py-2.5 text-right">Opening Bal.</th>
                  <th className="px-4 py-2.5 text-right">Approved Sales</th>
                  <th className="px-4 py-2.5 text-right">Approved Paid</th>
                  <th className="px-4 py-2.5 text-right">Official Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {snapshot.dealers.map((d) => (
                  <tr key={d.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{d.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{d.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{d.tier}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <p className="text-foreground">
                        {d.city}, {d.district}
                      </p>
                      <p className="text-[11px]">{d.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatINR(d.openingBalance)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-primary tabular-nums">
                      {formatINR(d.approvedSales)}
                    </td>
                    <td className="px-4 py-3 text-right text-status-success tabular-nums">
                      {formatINR(d.approvedCollections)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      <span
                        className={
                          d.overdueDays > 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-foreground'
                        }
                      >
                        {formatINR(d.officialOutstanding)}
                      </span>
                      {d.overdueDays > 0 && (
                        <p className="text-[10px] font-medium text-red-600 dark:text-red-400">
                          {d.overdueDays}d overdue
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
