'use client';

import * as React from 'react';
import Link from 'next/link';
import { BookOpen, FileSpreadsheet, FileText, HandCoins, ReceiptText, RotateCcw, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiCompanyProfile, settingsApi } from '@/services/settings-api';

export default function DocumentsPage() {
  const [profile, setProfile] = React.useState<ApiCompanyProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    settingsApi.profile()
      .then((res) => { if (active) setProfile(res); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Document settings unavailable.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">DOCUMENT & PRINT CENTRE</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Authorized Documents & Print Configuration</h1>
          <p className="text-sm text-muted-foreground">Live company branding, GST document prefixes, and direct access to downloadable PDFs & Excel workbooks.</p>
        </div>
        <Button size="sm" variant="outline" asChild>
          <Link href="/settings"><Settings className="h-4 w-4" />Configure Document Settings</Link>
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardHeader><CardTitle className="text-base">Active A4 Header, Numbering & Footer</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading document configuration…</p>
          ) : profile ? (
            <div className="grid gap-3 text-sm md:grid-cols-3">
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Legal Entity & Tagline</p>
                <p className="font-semibold">{profile.companyName}</p>
                <p className="text-xs text-muted-foreground">{profile.tagline || '—'}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Document Series Prefixes</p>
                <p className="font-mono text-xs">Invoice: {profile.invoicePrefix} · Receipt: {profile.receiptPrefix} · Credit Note: {profile.creditNotePrefix}</p>
                <p className="text-xs text-muted-foreground">FY: {profile.financialYear}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Tax & Bank Footer</p>
                <p className="font-mono text-xs">GSTIN: {profile.gstin || '—'} · PAN: {profile.pan || '—'}</p>
                <p className="text-xs text-muted-foreground truncate">{profile.documentFooter || '—'}</p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          { title: 'Sales Invoice PDF', desc: 'A4 GST tax invoice with HSN, taxable breakdown, discount, and company bank details.', href: '/sales-invoices', icon: ReceiptText, cta: 'Open Invoices' },
          { title: 'Payment Receipt PDF', desc: 'Authorized collection acknowledgement with mode, UTR/cheque number, and amount in INR.', href: '/receive-payments', icon: HandCoins, cta: 'Open Payments' },
          { title: 'Dealer Account Statement PDF', desc: 'Server-reconciled opening, debit, credit, running balance, and closing statement.', href: '/ledger', icon: BookOpen, cta: 'Open Account Ledger' },
          { title: 'Credit Note PDF', desc: 'A4 credit note tied to original invoice and approved sales return lines.', href: '/sales-returns', icon: RotateCcw, cta: 'Open Sales Returns' },
          { title: 'Financial & Sales Reports', desc: '14 real PostgreSQL reports with A4 PDF & formatted multi-row Excel (.xlsx) downloads.', href: '/reports', icon: FileSpreadsheet, cta: 'Open Reports' },
          { title: 'Master Directory & Price Exports', desc: 'Dealer Directory, Product Price List, and Inventory Balance Excel workbooks.', href: '/dealers', icon: FileText, cta: 'Open Dealers' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                <div>
                  <Icon className="h-5 w-5 text-primary" />
                  <p className="mt-2 font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Button size="sm" variant="outline" asChild><Link href={item.href}>{item.cta}</Link></Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
