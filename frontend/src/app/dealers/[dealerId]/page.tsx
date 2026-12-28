'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Edit3, HandCoins, MapPin, Phone, Plus, Printer, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseStringINR } from '@/lib/money';
import { downloadAccountStatementPdf } from '@/lib/erp-documents';
import { settingsApi } from '@/services/settings-api';
import { ApiParty, partiesApi } from '@/services/parties-api';
import {
  ApiCreditNote,
  ApiCustomerLedger,
  ApiInvoice,
  ApiOutstanding,
  ApiPayment,
  ApiSalesReturn,
  commerceApi,
} from '@/services/commerce-api';
import { employeesApi } from '@/services/employees-api';
import { useErpStore } from '@/store/use-erp-store';
import { PartyAssigneeOption, PartyFormDialog } from '@/components/dealers/party-wizard-dialog';

export default function DealerProfilePage() {
  const params = useParams<{ dealerId: string }>();
  const dealerId = params?.dealerId ?? '';
  const currentUser = useErpStore((s) => s.currentUser);
  const canEdit = currentUser?.permissions?.includes('parties:UPDATE') ?? false;

  const [dealer, setDealer] = React.useState<ApiParty | null>(null);
  const [allParties, setAllParties] = React.useState<ApiParty[]>([]);
  const [assignees, setAssignees] = React.useState<PartyAssigneeOption[]>([]);
  const [ledger, setLedger] = React.useState<ApiCustomerLedger | null>(null);
  const [invoices, setInvoices] = React.useState<ApiInvoice[]>([]);
  const [payments, setPayments] = React.useState<ApiPayment[]>([]);
  const [returns, setReturns] = React.useState<ApiSalesReturn[]>([]);
  const [creditNotes, setCreditNotes] = React.useState<ApiCreditNote[]>([]);
  const [outstandingRow, setOutstandingRow] = React.useState<ApiOutstanding | null>(null);
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [editOpen, setEditOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!dealerId) return;
    setLoading(true);
    setError('');
    try {
      const [
        partyData,
        partyList,
        ledgerData,
        invPage,
        payPage,
        retPage,
        cnPage,
        outstandingList,
        empPage,
      ] = await Promise.all([
        partiesApi.get(dealerId),
        partiesApi.list(),
        commerceApi.ledger(dealerId),
        commerceApi.invoices(1, { dealerId, limit: 100 }),
        commerceApi.payments(1, { dealerId, limit: 100 }),
        commerceApi.returns(1, { dealerId }),
        commerceApi.creditNotes(1, dealerId).catch(() => ({ data: [] as ApiCreditNote[] })),
        commerceApi.outstanding().catch(() => [] as ApiOutstanding[]),
        employeesApi.list({ page: 1, limit: 100 }).catch(() => null),
      ]);
      setDealer(partyData);
      setAllParties(partyList);
      setLedger(ledgerData);
      setInvoices(invPage.data);
      setPayments(payPage.data);
      setReturns(retPage.data);
      setCreditNotes(cnPage.data);
      setOutstandingRow(outstandingList.find((o) => o.id === dealerId) ?? null);
      setAssignees(
        empPage
          ? empPage.data.map((e) => ({ id: e.id, name: e.name, employeeId: e.employeeId }))
          : currentUser
            ? [{ id: currentUser.id, name: currentUser.name, employeeId: currentUser.employeeId }]
            : []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dealer profile.');
    } finally {
      setLoading(false);
    }
  }, [currentUser, dealerId]);

  React.useEffect(() => { void load(); }, [load]);

  if (loading) {
    return <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Loading dealer profile from PostgreSQL…</CardContent></Card>;
  }

  if (error || !dealer) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">{error || 'Dealer not found.'}</p>
          <Button variant="outline" asChild><Link href="/dealers"><ArrowLeft className="h-4 w-4" />Back to Dealers</Link></Button>
        </CardContent>
      </Card>
    );
  }

  const totalBilled = invoices.filter((i) => i.status === 'APPROVED').reduce((s, i) => s + BigInt(i.totalPaise), 0n);
  const totalPaid = payments.filter((p) => p.status === 'APPROVED').reduce((s, p) => s + BigInt(p.amountPaise), 0n);
  const totalReturns = returns.filter((r) => r.status === 'APPROVED').reduce((s, r) => s + BigInt(r.totalPaise), 0n);
  const closingBalance = BigInt(ledger?.closingBalancePaise ?? outstandingRow?.outstandingPaise ?? '0');
  const creditLimit = BigInt(dealer.creditLimitPaise);
  const availableCredit = creditLimit - closingBalance;
  const utilizationPct = creditLimit > 0n ? Number((Number(closingBalance) / Number(creditLimit)) * 100) : 0;

  const filteredLedgerEntries = (ledger?.entries ?? []).filter((e) => {
    const iso = e.createdAt.slice(0, 10);
    if (fromDate && iso < fromDate) return false;
    if (toDate && iso > toDate) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button size="sm" variant="ghost" asChild>
            <Link href="/dealers"><ArrowLeft className="h-4 w-4" />Back to Dealers</Link>
          </Button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold">{dealer.businessName}</h1>
            <Badge variant="outline" className="font-mono">{dealer.dealerCode}</Badge>
            <Badge variant={dealer.active ? 'success' : 'secondary'}>{dealer.active ? 'Active' : 'Inactive'}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>{dealer.dealerType.replaceAll('_', ' ')} · Pricing: {dealer.pricingCategory.replaceAll('_', ' ')}</span>
            {dealer.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[dealer.city, dealer.district, dealer.state].filter(Boolean).join(', ')}</span>}
            {dealer.mobile && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{dealer.mobile}</span>}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild><Link href="/sales-invoices/new"><Plus className="h-4 w-4" />New Invoice</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/payments/new"><HandCoins className="h-4 w-4" />Receive Payment</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/sales-returns"><RotateCcw className="h-4 w-4" />Sales Return</Link></Button>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              if (!ledger) return;
              const profile = await settingsApi.profile().catch(() => undefined);
              await downloadAccountStatementPdf(dealer, ledger, profile);
            }}
          >
            <Printer className="h-4 w-4" />Statement PDF
          </Button>
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
              <Edit3 className="h-4 w-4" />Edit Dealer
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          ['Opening Balance', `${formatPaiseStringINR(dealer.openingBalancePaise)} (${dealer.openingBalanceDirection})`],
          ['Total Billed (Approved)', formatPaiseStringINR(totalBilled.toString())],
          ['Total Paid (Cleared)', formatPaiseStringINR(totalPaid.toString())],
          ['Approved Returns', formatPaiseStringINR(totalReturns.toString())],
          ['Official Outstanding', formatPaiseStringINR(closingBalance.toString())],
          ['Overdue Balance', formatPaiseStringINR(outstandingRow?.overduePaise ?? '0')],
        ].map(([label, val]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-base font-bold tabular-nums">{val}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {creditLimit > 0n && (
        <Card>
          <CardContent className="space-y-2 p-4 text-xs">
            <div className="flex flex-wrap justify-between gap-2">
              <span>Credit Limit: <strong>{formatPaiseStringINR(creditLimit.toString())}</strong></span>
              <span>
                Available Credit:{' '}
                <strong className={availableCredit < 0n ? 'text-destructive' : 'text-emerald-700 dark:text-emerald-400'}>
                  {availableCredit < 0n
                    ? `Exceeded by ${formatPaiseStringINR((-availableCredit).toString())}`
                    : formatPaiseStringINR(availableCredit.toString())}
                </strong>
              </span>
              <span>Utilization: <strong>{utilizationPct.toFixed(1)}%</strong></span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all ${availableCredit < 0n ? 'bg-destructive' : utilizationPct >= 80 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                style={{ width: `${Math.min(100, Math.max(0, utilizationPct))}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="overview">
        <TabsList className="flex h-auto flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ledger">Account Ledger ({ledger?.entries.length ?? 0})</TabsTrigger>
          <TabsTrigger value="invoices">Invoices ({invoices.length})</TabsTrigger>
          <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
          <TabsTrigger value="returns">Returns & Credit Notes ({returns.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Profile & Distribution Hierarchy</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm md:grid-cols-2">
              <div><p className="text-xs text-muted-foreground">Contact Person</p><p>{dealer.contactPerson || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Email / Mobile</p><p>{dealer.email || '—'} · {dealer.mobile || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">GSTIN</p><p className="font-mono">{dealer.gstin || 'Unregistered / Not set'}</p></div>
              <div><p className="text-xs text-muted-foreground">Payment Terms</p><p>{dealer.paymentTermsDays} days</p></div>
              <div><p className="text-xs text-muted-foreground">Assigned Employee</p><p>{dealer.employee ? `${dealer.employee.name} (${dealer.employee.employeeId ?? ''})` : dealer.assignedTo}</p></div>
              <div>
                <p className="text-xs text-muted-foreground">Parent Partner</p>
                <p>{dealer.parentParty ? `${dealer.parentParty.dealerCode} · ${dealer.parentParty.businessName}` : 'Direct Company Account'}</p>
              </div>
              <div><p className="text-xs text-muted-foreground">Billing Address</p><p>{dealer.billingAddress || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Shipping Address</p><p>{dealer.shippingAddress || dealer.billingAddress || '—'}</p></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Input className="max-w-44" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="From date" />
            <Input className="max-w-44" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="To date" />
            {(fromDate || toDate) && <Button size="sm" variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>Clear dates</Button>}
          </div>
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[800px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Date', 'Type', 'Source', 'Description', 'Debit', 'Credit', 'Running Balance'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filteredLedgerEntries.length === 0 ? (
                    <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">No customer ledger entries recorded.</td></tr>
                  ) : filteredLedgerEntries.map((entry) => (
                    <tr key={entry.id} className="border-t">
                      <td className="px-3 py-3">{new Date(entry.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{entry.kind.replaceAll('_', ' ')}</Badge></td>
                      <td className="px-3 py-3 font-mono">{entry.sourceType}</td>
                      <td className="px-3 py-3">{entry.description}</td>
                      <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(entry.debitPaise)}</td>
                      <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(entry.creditPaise)}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(entry.runningBalancePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[780px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Invoice #', 'Date', 'Due Date', 'Taxable', 'GST', 'Total', 'Status', 'Action'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {invoices.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No invoices found for this dealer.</td></tr>
                  ) : invoices.map((inv) => (
                    <tr key={inv.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{inv.invoiceNumber}</td>
                      <td className="px-3 py-3">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(inv.taxablePaise)}</td>
                      <td className="px-3 py-3 tabular-nums">{formatPaiseStringINR(inv.gstPaise)}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(inv.totalPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{inv.status.replaceAll('_', ' ')}</Badge></td>
                      <td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/sales-invoices/${inv.id}`}>View</Link></Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[720px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Receipt #', 'Collected', 'Method', 'Reference', 'Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No payments found for this dealer.</td></tr>
                  ) : payments.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{p.receiptNumber}</td>
                      <td className="px-3 py-3">{new Date(p.collectedAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{p.method.replaceAll('_', ' ')}</td>
                      <td className="px-3 py-3">{p.reference || '—'}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(p.amountPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{p.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="returns" className="mt-4 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Sales Returns & Credit Notes</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[720px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Credit Note #', 'Invoice #', 'Date', 'Reason', 'Credit Amount', 'Status'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {returns.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No sales returns recorded.</td></tr>
                  ) : returns.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="px-3 py-3 font-mono">{r.creditNoteNumber}</td>
                      <td className="px-3 py-3 font-mono">{r.invoice.invoiceNumber}</td>
                      <td className="px-3 py-3">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{r.reason}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(r.totalPaise)}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{r.status.replaceAll('_', ' ')}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
          {creditNotes.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Issued Credit Note Register</CardTitle></CardHeader>
              <CardContent className="text-xs space-y-2">
                {creditNotes.map((cn) => (
                  <div key={cn.id} className="flex flex-wrap justify-between rounded border p-3">
                    <span><strong className="font-mono">{cn.creditNoteNumber}</strong> · Invoice {cn.invoice.invoiceNumber}</span>
                    <span className="font-semibold">{formatPaiseStringINR(cn.amountPaise)} · {cn.status}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <PartyFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingParty={dealer}
        allParties={allParties}
        assignees={assignees}
        currentUserId={currentUser?.id ?? ''}
        onSaved={() => { void load(); }}
      />
    </div>
  );
}
