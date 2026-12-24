'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Info, RotateCcw, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ALL_ROLE_DEFINITIONS } from '@/constants/roles';
import { fromPaise, toPaise } from '@/lib/money';
import { useErpStore } from '@/store/use-erp-store';
import { CanonicalRole } from '@/types/auth';

const APPROVER_ROLE_OPTIONS = ALL_ROLE_DEFINITIONS.filter((r) =>
  [
    'SUPER_ADMIN',
    'ADMIN',
    'GENERAL_MANAGER',
    'SALES_MANAGER',
    'ACCOUNTANT',
    'STOCK_MANAGER',
  ].includes(r.role)
);

export default function ApprovalSettingsPage() {
  const approvalPolicies = useErpStore((s) => s.approvalPolicies);
  const updateApprovalPolicy = useErpStore((s) => s.updateApprovalPolicy);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const pushToast = useErpStore((s) => s.pushToast);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">SYSTEM · GOVERNANCE</Badge>
            <Badge variant="gold">Prospective Prototype Rules</Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Configurable Approval Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Define maker-checker thresholds, authorized approvers, and multi-stage rules across all 10 business workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetDemoData();
              pushToast('Policies Reset', 'Restored default maker-checker approval settings.', 'info');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Policies
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/approvals">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Approval Centre
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border bg-secondary/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          Financial requests default to pending approval. Policy edits apply{' '}
          <strong className="text-foreground">prospectively to newly submitted demo requests</strong>{' '}
          and never alter historical approval audit trails. Test new rules using the{' '}
          <strong>Demo Request</strong> button inside Approval Centre.
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {approvalPolicies.map((policy) => (
          <Card key={policy.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                    {policy.policyLabel}
                  </CardTitle>
                  <CardDescription className="mt-1">{policy.description}</CardDescription>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={policy.approvalRequired}
                    onChange={(e) => {
                      updateApprovalPolicy(policy.id, { approvalRequired: e.target.checked });
                      pushToast(
                        `${policy.policyLabel} Updated`,
                        e.target.checked
                          ? 'Approval now required for new requests.'
                          : 'New requests below/within scope auto-approve.',
                        'info'
                      );
                    }}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>{policy.approvalRequired ? 'Required' : 'Bypass'}</span>
                </label>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Approval Threshold (₹)
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="500"
                    value={fromPaise(policy.thresholdPaise)}
                    onChange={(e) =>
                      updateApprovalPolicy(policy.id, {
                        thresholdPaise: Math.max(0, toPaise(Number(e.target.value) || 0)),
                      })
                    }
                    className="h-8 text-xs tabular-nums"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    0 = approve every request regardless of amount
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Authorized Approver Role
                  </span>
                  <Select
                    value={policy.approverRole}
                    onValueChange={(v) =>
                      updateApprovalPolicy(policy.id, { approverRole: v as CanonicalRole })
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {APPROVER_ROLE_OPTIONS.map((r) => (
                        <SelectItem key={r.role} value={r.role}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-md border bg-secondary/35 px-3 py-2">
                <span className="text-[11px] text-muted-foreground leading-snug">
                  {policy.multiStageNote}
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={policy.multiStageEnabled}
                    onChange={(e) =>
                      updateApprovalPolicy(policy.id, { multiStageEnabled: e.target.checked })
                    }
                    className="h-3.5 w-3.5 rounded accent-primary"
                  />
                  Multi-stage
                </label>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
