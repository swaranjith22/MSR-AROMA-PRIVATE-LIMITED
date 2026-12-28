'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiApprovalPolicy, settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

const APPROVER_ROLES = ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'ACCOUNTANT', 'STOCK_MANAGER'];

export default function ApprovalSettingsPage() {
  const pushToast = useErpStore((s) => s.pushToast);
  const canManage = useErpStore((s) => s.currentUser?.permissions?.includes('settings:MANAGE') ?? false);

  const [policies, setPolicies] = React.useState<ApiApprovalPolicy[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyCategory, setBusyCategory] = React.useState<string | null>(null);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPolicies(await settingsApi.approvalPolicies());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load approval policies.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  const savePolicy = async (policy: ApiApprovalPolicy, patch: Partial<{ required: boolean; thresholdPaise: string; approverRole: string; multiStage: boolean }>) => {
    setBusyCategory(policy.category);
    setError('');
    try {
      await settingsApi.updateApprovalPolicy(policy.category, {
        version: policy.version,
        ...patch,
      });
      pushToast('Policy saved', `${policy.policyLabel} persisted to PostgreSQL.`, 'success');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Policy update failed.');
    } finally {
      setBusyCategory(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">SYSTEM · POSTGRESQL GOVERNANCE</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Configurable Approval Policies</h1>
          <p className="text-sm text-muted-foreground">Manage maker-checker rules, thresholds, and authorized approver roles persisted in PostgreSQL.</p>
        </div>
        <Button variant="outline" size="sm" asChild><Link href="/settings"><ArrowLeft className="h-3.5 w-3.5" />Back to Settings</Link></Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading approval policies…</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {policies.map((policy) => (
            <Card key={policy.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" />{policy.policyLabel}</CardTitle>
                    <CardDescription className="mt-1">{policy.description}</CardDescription>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManage || busyCategory === policy.category}
                      checked={policy.required}
                      onChange={(e) => void savePolicy(policy, { required: e.target.checked })}
                    />
                    Required
                  </label>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2 text-xs">
                <div>
                  <Label className="text-xs">Authorized Approver Role</Label>
                  <Select
                    disabled={!canManage || busyCategory === policy.category}
                    value={policy.approverRole}
                    onValueChange={(val) => void savePolicy(policy, { approverRole: val })}
                  >
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {APPROVER_ROLES.map((r) => <SelectItem key={r} value={r}>{r.replaceAll('_', ' ')}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Threshold (₹)</Label>
                  <Input
                    className="h-9"
                    disabled={!canManage || busyCategory === policy.category}
                    type="number"
                    min={0}
                    defaultValue={String(Math.round(Number(policy.thresholdPaise) / 100))}
                    onBlur={(e) => {
                      const nextPaise = String(Math.max(0, Math.round(Number(e.target.value || '0') * 100)));
                      if (nextPaise !== policy.thresholdPaise) {
                        void savePolicy(policy, { thresholdPaise: nextPaise });
                      }
                    }}
                  />
                </div>
                <label className="md:col-span-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!canManage || busyCategory === policy.category}
                    checked={policy.multiStage}
                    onChange={(e) => void savePolicy(policy, { multiStage: e.target.checked })}
                  />
                  Multi-stage verification enabled
                </label>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
