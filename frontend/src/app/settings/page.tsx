'use client';

import * as React from 'react';
import Link from 'next/link';
import { Settings } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiWarehouse, commerceApi } from '@/services/commerce-api';
import { ApiCompanySettings, settingsApi } from '@/services/settings-api';
import { useErpStore } from '@/store/use-erp-store';

export default function SettingsPage() {
  const pushToast = useErpStore((s) => s.pushToast);
  const permissions = useErpStore((s) => s.currentUser?.permissions ?? []);
  const canManage = permissions.includes('settings:MANAGE');

  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [form, setForm] = React.useState<ApiCompanySettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    Promise.all([settingsApi.get(), commerceApi.warehouses().catch(() => [] as ApiWarehouse[])])
      .then(([s, w]) => {
        if (!active) return;
        setForm(s);
        setWarehouses(w);
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load company settings.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError('');
    try {
      const updated = await settingsApi.update({
        companyName: form.companyName,
        tradeName: form.tradeName,
        tagline: form.tagline,
        logoUrl: form.logoUrl,
        gstin: form.gstin,
        pan: form.pan,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        phone: form.phone,
        email: form.email,
        financialYear: form.financialYear,
        invoicePrefix: form.invoicePrefix,
        nextInvoiceSequence: Number(form.nextInvoiceSequence) || 1,
        receiptPrefix: form.receiptPrefix,
        nextReceiptSequence: Number(form.nextReceiptSequence) || 1,
        creditNotePrefix: form.creditNotePrefix,
        documentFooter: form.documentFooter,
        bankName: form.bankName,
        bankAccountName: form.bankAccountName,
        bankAccountNumber: form.bankAccountNumber,
        bankIfsc: form.bankIfsc,
        bankBranch: form.bankBranch,
        defaultPaymentTermsDays: Number(form.defaultPaymentTermsDays) || 0,
        defaultGstRateBasisPoints: Number(form.defaultGstRateBasisPoints) || 0,
        maxDiscountBasisPoints: Number(form.maxDiscountBasisPoints) || 0,
        defaultWarehouseId: form.defaultWarehouseId || null,
      });
      setForm(updated);
      pushToast('Settings saved', 'Company, tax, numbering, bank & document settings updated in PostgreSQL.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const setField = <K extends keyof ApiCompanySettings>(key: K, value: ApiCompanySettings[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">SYSTEM · PERSISTENT CONFIGURATION</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Company & System Settings</h1>
          <p className="text-sm text-muted-foreground">PostgreSQL-persisted company branding, GST, numbering, banking, tax defaults & RBAC links.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" asChild><Link href="/settings/approvals">Approval Policies</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/users">Users</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/roles">Roles & Permissions</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/sessions">Sessions & Security</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/products">Product Tax Rules</Link></Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {loading || !form ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading company settings…</CardContent></Card>
      ) : (
        <form onSubmit={save} className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Settings className="h-4 w-4" />Company Profile & GST Registration</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3 text-sm">
              <div><Label>Legal Company Name *</Label><Input disabled={!canManage} required value={form.companyName} onChange={(e) => setField('companyName', e.target.value)} /></div>
              <div><Label>Trade Name</Label><Input disabled={!canManage} value={form.tradeName} onChange={(e) => setField('tradeName', e.target.value)} /></div>
              <div><Label>Tagline</Label><Input disabled={!canManage} value={form.tagline} onChange={(e) => setField('tagline', e.target.value)} /></div>
              <div><Label>Logo Image URL</Label><Input disabled={!canManage} value={form.logoUrl} onChange={(e) => setField('logoUrl', e.target.value)} placeholder="https://..." /></div>
              <div><Label>GSTIN</Label><Input disabled={!canManage} value={form.gstin} onChange={(e) => setField('gstin', e.target.value)} placeholder="36AABCM0000A1Z5" /></div>
              <div><Label>PAN</Label><Input disabled={!canManage} value={form.pan} onChange={(e) => setField('pan', e.target.value)} /></div>
              <div className="md:col-span-3"><Label>Registered Address</Label><Input disabled={!canManage} value={form.address} onChange={(e) => setField('address', e.target.value)} /></div>
              <div><Label>City</Label><Input disabled={!canManage} value={form.city} onChange={(e) => setField('city', e.target.value)} /></div>
              <div><Label>State</Label><Input disabled={!canManage} value={form.state} onChange={(e) => setField('state', e.target.value)} /></div>
              <div><Label>Pincode</Label><Input disabled={!canManage} value={form.pincode} onChange={(e) => setField('pincode', e.target.value)} /></div>
              <div><Label>Support Phone</Label><Input disabled={!canManage} value={form.phone} onChange={(e) => setField('phone', e.target.value)} /></div>
              <div><Label>Support Email</Label><Input disabled={!canManage} value={form.email} onChange={(e) => setField('email', e.target.value)} /></div>
              <div><Label>Financial Year</Label><Input disabled={!canManage} value={form.financialYear} onChange={(e) => setField('financialYear', e.target.value)} /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Document Numbering, Tax Thresholds & Payment Terms</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3 text-sm">
              <div><Label>Invoice Prefix</Label><Input disabled={!canManage} value={form.invoicePrefix} onChange={(e) => setField('invoicePrefix', e.target.value)} /></div>
              <div><Label>Next Invoice Seq</Label><Input disabled={!canManage} type="number" min={1} value={form.nextInvoiceSequence} onChange={(e) => setField('nextInvoiceSequence', Number(e.target.value))} /></div>
              <div><Label>Receipt Prefix</Label><Input disabled={!canManage} value={form.receiptPrefix} onChange={(e) => setField('receiptPrefix', e.target.value)} /></div>
              <div><Label>Next Receipt Seq</Label><Input disabled={!canManage} type="number" min={1} value={form.nextReceiptSequence} onChange={(e) => setField('nextReceiptSequence', Number(e.target.value))} /></div>
              <div><Label>Credit Note Prefix</Label><Input disabled={!canManage} value={form.creditNotePrefix} onChange={(e) => setField('creditNotePrefix', e.target.value)} /></div>
              <div><Label>Default Payment Terms (Days)</Label><Input disabled={!canManage} type="number" min={0} max={365} value={form.defaultPaymentTermsDays} onChange={(e) => setField('defaultPaymentTermsDays', Number(e.target.value))} /></div>
              <div><Label>Fallback GST Rate (Basis Points, 500 = 5%)</Label><Input disabled={!canManage} type="number" min={0} max={10000} value={form.defaultGstRateBasisPoints} onChange={(e) => setField('defaultGstRateBasisPoints', Number(e.target.value))} /></div>
              <div><Label>Max Auto Discount (Basis Points, 200 = 2%)</Label><Input disabled={!canManage} type="number" min={0} max={10000} value={form.maxDiscountBasisPoints} onChange={(e) => setField('maxDiscountBasisPoints', Number(e.target.value))} /></div>
              <div>
                <Label>Default Dispatch Warehouse</Label>
                <Select disabled={!canManage} value={form.defaultWarehouseId ?? 'NONE'} onValueChange={(v) => setField('defaultWarehouseId', v === 'NONE' ? null : v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {warehouses.filter((w) => w.active).map((w) => <SelectItem key={w.id} value={w.id}>{w.code} · {w.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3"><Label>PDF Document Footer</Label><Input disabled={!canManage} value={form.documentFooter} onChange={(e) => setField('documentFooter', e.target.value)} /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Company Bank Account Details (Printed on Invoices)</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3 text-sm">
              <div><Label>Bank Name</Label><Input disabled={!canManage} value={form.bankName} onChange={(e) => setField('bankName', e.target.value)} /></div>
              <div><Label>Account Holder Name</Label><Input disabled={!canManage} value={form.bankAccountName} onChange={(e) => setField('bankAccountName', e.target.value)} /></div>
              <div><Label>Account Number</Label><Input disabled={!canManage} value={form.bankAccountNumber} onChange={(e) => setField('bankAccountNumber', e.target.value)} /></div>
              <div><Label>IFSC Code</Label><Input disabled={!canManage} value={form.bankIfsc} onChange={(e) => setField('bankIfsc', e.target.value)} /></div>
              <div><Label>Branch</Label><Input disabled={!canManage} value={form.bankBranch} onChange={(e) => setField('bankBranch', e.target.value)} /></div>
            </CardContent>
          </Card>

          {canManage && (
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? 'Saving Settings…' : 'Save Settings'}</Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
