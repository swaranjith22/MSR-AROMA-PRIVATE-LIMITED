'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  FileText,
  HandCoins,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  RotateCcw,
  ShieldAlert,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateIN } from '@/lib/formatters';
import {
  exportDealerLedgerXlsx,
  exportDealerPaymentsXlsx,
  exportDealerSkuSalesXlsx,
} from '@/lib/excel-dealers';
import { formatPaiseINR } from '@/lib/money';
import {
  buildDealerAccountLedger,
  canUserAccessDealer,
  computeDealerFinancials,
} from '@/services/dealer.service';
import { useErpStore } from '@/store/use-erp-store';
import { BaseDealerTxnKind } from '@/types/dealers';
import {
  DealerAccountLedgerTab,
  DealerOverviewTab,
} from '@/components/dealers/profile/dealer-profile-overview-and-ledger';
import {
  DealerActivityTab,
  DealerDocumentsTab,
  DealerInvoicesTab,
  DealerPaymentsTab,
  DealerReturnsTab,
  DealerSkuSalesTab,
  DealerTransactionsTab,
} from '@/components/dealers/profile/dealer-profile-tabs-extra';
import { DealerFormWizardDialog } from '@/components/dealers/dealer-form-wizard';
import { StatementPreviewModal } from '@/components/dealers/statement-preview-modal';
import {
  WhatsAppMessageKind,
  WhatsAppPreviewDialog,
} from '@/components/dealers/whatsapp-preview-dialog';
import { CreditLimitRequestDialog } from '@/components/dealers/credit-limit-request-dialog';
import { downloadDealerStatementPdf } from '@/lib/pdf-statement';
import { cn } from '@/lib/utils';

export default function DealerProfilePage() {
  const params = useParams<{ dealerId: string }>();
  const router = useRouter();
  const dealerId = params?.dealerId ?? '';

  const currentUser = useErpStore((s) => s.currentUser);
  const dealers = useErpStore((s) => s.dealers);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const dealerTransactions = useErpStore((s) => s.dealerTransactions);
  const dealerActivities = useErpStore((s) => s.dealerActivities);
  const createEmployeeSubmission = useErpStore((s) => s.createEmployeeSubmission);
  const pushToast = useErpStore((s) => s.pushToast);

  const dealer = React.useMemo(
    () => dealers.find((d) => d.id === dealerId || d.dealerCode === dealerId) ?? null,
    [dealerId, dealers]
  );

  const hasAccess = React.useMemo(
    () => (dealer ? canUserAccessDealer(dealer, currentUser) : false),
    [currentUser, dealer]
  );

  const role = currentUser?.role ?? 'SUPER_ADMIN';
  const caApprovedOnly = role === 'CA';
  const canEditDealer = role === 'SUPER_ADMIN' || role === 'ADMIN';
  const canRequestCreditLimit =
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'SALES_MANAGER' ||
    role === 'SALES_EMPLOYEE';
  const canCreateTxns =
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'SALES_MANAGER' ||
    role === 'SALES_EMPLOYEE';

  const financials = React.useMemo(() => {
    if (!dealer) return null;
    return computeDealerFinancials(dealer, approvalRequests, dealerTransactions, caApprovedOnly);
  }, [approvalRequests, caApprovedOnly, dealer, dealerTransactions]);

  // Tab & Ledger Filter State
  const [activeTab, setActiveTab] = React.useState('overview');
  const [fyFilter, setFyFilter] = React.useState('FY 2026–27');
  const [fromDate, setFromDate] = React.useState('2026-12-01');
  const [toDate, setToDate] = React.useState('2026-12-31');
  const [ledgerType, setLedgerType] = React.useState<BaseDealerTxnKind | 'ALL'>('ALL');
  const [ledgerEmp, setLedgerEmp] = React.useState('ALL');
  const [ledgerSearch, setLedgerSearch] = React.useState('');

  // Modals
  const [editOpen, setEditOpen] = React.useState(false);
  const [statementOpen, setStatementOpen] = React.useState(false);
  const [whatsappState, setWhatsappState] = React.useState<{
    open: boolean;
    kind: WhatsAppMessageKind;
  }>({ open: false, kind: 'Send Payment Reminder' });
  const [creditModalOpen, setCreditModalOpen] = React.useState(false);
  const [quickEntryModal, setQuickEntryModal] = React.useState<
    'invoice' | 'payment' | 'return' | null
  >(null);
  const [quickAmount, setQuickAmount] = React.useState('2000');
  const [quickNotes, setQuickNotes] = React.useState('');

  React.useEffect(() => {
    if (dealer) {
      setFromDate(dealer.openingBalanceDate);
    }
  }, [dealer]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t) setActiveTab(t);
  }, []);

  const ledger = React.useMemo(() => {
    if (!financials) return null;
    return buildDealerAccountLedger(financials, {
      fromDate,
      toDate,
      txnType: ledgerType,
      employee: ledgerEmp,
      searchQuery: ledgerSearch,
    });
  }, [financials, fromDate, ledgerEmp, ledgerSearch, ledgerType, toDate]);

  if (!dealer || !financials || !ledger) {
    return (
      <div className="space-y-4 p-6">
        <h1 className="font-heading text-xl font-bold">Dealer Not Found</h1>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dealers">
            <ArrowLeft className="h-4 w-4" />
            Back to Dealers Directory
          </Link>
        </Button>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <Card className="p-6 max-w-lg mx-auto my-10 space-y-4">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <ShieldAlert className="h-5 w-5" />
          <h1 className="font-heading text-lg font-bold">Restricted Dealer Account</h1>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Signed in as <strong>{currentUser?.name}</strong> ({currentUser?.roleLabel}). You cannot view another territory or employee&apos;s assigned dealer in this prototype.
        </p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => router.push('/dealers')}>
            Return to Authorized Dealers
          </Button>
        </div>
      </Card>
    );
  }

  const initials = dealer.businessName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const activities = dealerActivities.filter((a) => a.dealerId === dealer.id);

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" asChild>
          <Link href="/dealers">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dealers & Customers
          </Link>
        </Button>
        {caApprovedOnly && (
          <Badge variant="gold">CA Read-Only · Approved Transactions Only</Badge>
        )}
      </div>

      {/* Dealer Profile Header */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white ring-2 ring-gold/40">
              {initials}
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                  {dealer.businessName}
                </h1>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {dealer.dealerCode}
                </Badge>
                <Badge variant="gold">{dealer.dealerType}</Badge>
                <Badge variant={dealer.status === 'Active' ? 'success' : 'secondary'}>
                  {dealer.status}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-primary" />
                  {dealer.contactPerson} · Exec: <strong>{dealer.assignedEmployeeName}</strong>
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {dealer.mobile}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {dealer.city}, {dealer.state}
                </span>
                <span>
                  GST: <strong>{dealer.gstStatus}</strong>
                  {dealer.gstin ? ` (${dealer.gstin})` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {canCreateTxns && (
              <>
                <Button size="sm" onClick={() => { setQuickEntryModal('invoice'); setQuickAmount('3500'); setQuickNotes(''); }}>
                  <Plus className="h-3.5 w-3.5" />
                  New Invoice
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setQuickEntryModal('payment'); setQuickAmount('2000'); setQuickNotes(''); }}>
                  <HandCoins className="h-3.5 w-3.5 text-primary" />
                  Receive Payment
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setQuickEntryModal('return'); setQuickAmount('500'); setQuickNotes(''); }}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Add Sales Return
                </Button>
              </>
            )}

            <Button size="sm" variant="outline" onClick={() => setStatementOpen(true)}>
              <FileText className="h-3.5 w-3.5 text-primary" />
              Account Statement
            </Button>

            {!caApprovedOnly && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setWhatsappState({ open: true, kind: 'Send Payment Reminder' })}
              >
                <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                WhatsApp
              </Button>
            )}

            {canEditDealer && (
              <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit Dealer
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 8 Financial Summary Cards */}
      <section aria-label="Dealer Financial Summary" className="grid gap-3 grid-cols-2 sm:grid-cols-4 xl:grid-cols-8">
        {[
          {
            label: 'Total Billed',
            value: formatPaiseINR(financials.totalBilledPaise),
            tone: 'text-foreground',
          },
          {
            label: 'Total Paid',
            value: formatPaiseINR(financials.totalPaidPaise),
            tone: 'text-status-success',
          },
          {
            label: 'Total Returns',
            value: formatPaiseINR(financials.totalReturnsPaise),
            tone: 'text-foreground',
          },
          {
            label: 'Outstanding Balance',
            value:
              financials.outstandingPaise < 0
                ? `Cr ${formatPaiseINR(Math.abs(financials.outstandingPaise))}`
                : formatPaiseINR(financials.outstandingPaise),
            tone:
              financials.overdueAmountPaise > 0
                ? 'text-red-600 dark:text-red-400'
                : financials.outstandingPaise < 0
                ? 'text-status-success'
                : 'text-foreground',
            warning: financials.overdueAmountPaise > 0 ? `${dealer.overdueDays}d overdue` : undefined,
          },
          {
            label: 'Opening Balance',
            value:
              financials.openingBalancePaise < 0
                ? `Cr ${formatPaiseINR(Math.abs(financials.openingBalancePaise))}`
                : formatPaiseINR(financials.openingBalancePaise),
            tone: 'text-foreground',
          },
          {
            label: 'Credit Limit',
            value: formatPaiseINR(financials.effectiveCreditLimitPaise),
            tone: 'text-foreground',
          },
          {
            label: 'Available Credit',
            value:
              financials.availableCreditPaise < 0
                ? `-${formatPaiseINR(Math.abs(financials.availableCreditPaise))}`
                : formatPaiseINR(financials.availableCreditPaise),
            tone:
              financials.availableCreditPaise < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-status-success',
            warning:
              financials.exceededByPaise > 0
                ? `Exceeded ${formatPaiseINR(financials.exceededByPaise)}`
                : undefined,
          },
          {
            label: 'Last Payment Date',
            value: financials.lastPaymentDate ? formatDateIN(financials.lastPaymentDate) : '—',
            tone: 'text-foreground',
          },
        ].map((card) => (
          <Card
            key={card.label}
            className={cn(
              'p-3',
              card.warning && 'border-red-200/80 dark:border-red-900/50'
            )}
          >
            <p className="text-[11px] font-medium text-muted-foreground">{card.label}</p>
            <p className={cn('mt-1 font-heading text-base font-bold tabular-nums', card.tone)}>
              {card.value}
            </p>
            {card.warning && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {card.warning}
              </p>
            )}
          </Card>
        ))}
      </section>

      {/* 9 Dealer Profile Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 w-full justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ledger">Account Ledger</TabsTrigger>
          <TabsTrigger value="invoices">Sales Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="returns">Sales Returns</TabsTrigger>
          <TabsTrigger value="sku">SKU-wise Sales</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="activity">Activity History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <DealerOverviewTab
            financials={financials}
            allDealers={dealers}
            canRequestCreditLimit={canRequestCreditLimit}
            onOpenCreditLimitModal={() => setCreditModalOpen(true)}
          />
        </TabsContent>

        <TabsContent value="ledger">
          <DealerAccountLedgerTab
            financials={financials}
            ledger={ledger}
            fyFilter={fyFilter}
            fromDate={fromDate}
            toDate={toDate}
            txnType={ledgerType}
            employeeFilter={ledgerEmp}
            searchQuery={ledgerSearch}
            caApprovedOnly={caApprovedOnly}
            onFyChange={(fy) => {
              setFyFilter(fy);
              if (fy === 'FY 2025–26') {
                setFromDate('2025-04-01');
                setToDate('2026-03-31');
              } else {
                setFromDate(dealer.openingBalanceDate);
                setToDate('2026-12-31');
              }
            }}
            onFromDateChange={setFromDate}
            onToDateChange={setToDate}
            onTxnTypeChange={setLedgerType}
            onEmployeeChange={setLedgerEmp}
            onSearchChange={setLedgerSearch}
            onPreviewPdf={() => setStatementOpen(true)}
            onExportExcel={() => {
              exportDealerLedgerXlsx(
                dealer,
                ledger.rows,
                ledger,
                `${formatDateIN(fromDate)} – ${formatDateIN(toDate)}`
              );
              pushToast('Ledger Exported (XLSX)', `Saved Ledger_${dealer.dealerCode}.xlsx`, 'success');
            }}
          />
        </TabsContent>

        <TabsContent value="invoices">
          <DealerInvoicesTab financials={financials} />
        </TabsContent>

        <TabsContent value="payments">
          <DealerPaymentsTab
            financials={financials}
            onExportPayments={(payments) => {
              exportDealerPaymentsXlsx(dealer, payments);
              pushToast('Payments Exported (XLSX)', `Saved Payments_${dealer.dealerCode}.xlsx`, 'success');
            }}
          />
        </TabsContent>

        <TabsContent value="returns">
          <DealerReturnsTab financials={financials} />
        </TabsContent>

        <TabsContent value="sku">
          <DealerSkuSalesTab
            financials={financials}
            onExportSku={(rows) => {
              exportDealerSkuSalesXlsx(dealer, rows);
              pushToast('SKU Report Exported (XLSX)', `Saved SKU_Sales_${dealer.dealerCode}.xlsx`, 'success');
            }}
          />
        </TabsContent>

        <TabsContent value="transactions">
          <DealerTransactionsTab financials={financials} />
        </TabsContent>

        <TabsContent value="documents">
          <DealerDocumentsTab docs={dealer.documents} />
        </TabsContent>

        <TabsContent value="activity">
          <DealerActivityTab logs={activities} />
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <DealerFormWizardDialog
        open={editOpen}
        editingDealer={dealer}
        onOpenChange={setEditOpen}
      />

      <StatementPreviewModal
        open={statementOpen}
        financials={financials}
        ledger={ledger}
        fromDate={fromDate}
        toDate={toDate}
        onOpenChange={setStatementOpen}
      />

      <WhatsAppPreviewDialog
        open={whatsappState.open}
        initialKind={whatsappState.kind}
        financials={financials}
        onOpenChange={(open) => setWhatsappState((prev) => ({ ...prev, open }))}
        onPreviewStatement={() => {
          setWhatsappState((prev) => ({ ...prev, open: false }));
          setStatementOpen(true);
        }}
        onDownloadStatement={() =>
          downloadDealerStatementPdf(financials, ledger, fromDate, toDate)
        }
      />

      <CreditLimitRequestDialog
        open={creditModalOpen}
        financials={financials}
        onOpenChange={setCreditModalOpen}
      />

      <Dialog open={!!quickEntryModal} onOpenChange={(o) => !o && setQuickEntryModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {quickEntryModal === 'payment'
                ? 'Receive Payment'
                : quickEntryModal === 'return'
                ? 'Add Sales Return'
                : 'New Sales Invoice'}{' '}
              · {dealer.businessName}
            </DialogTitle>
            <DialogDescription>
              Submits a pending request into the Approval Centre. Official ledger balances update only upon approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Amount (₹)</Label>
              <Input
                type="number"
                step="0.01"
                value={quickAmount}
                onChange={(e) => setQuickAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Input
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                placeholder="Order reference or collection details..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setQuickEntryModal(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const parsed = Number(quickAmount);
                  if (!Number.isFinite(parsed) || parsed <= 0) return;
                  createEmployeeSubmission(dealer.assignedEmployeeAccountId, {
                    type:
                      quickEntryModal === 'payment'
                        ? 'Payment Collection'
                        : quickEntryModal === 'return'
                        ? 'Sales Return'
                        : 'Sales Invoice',
                    dealerId: dealer.id,
                    dealerName: dealer.businessName,
                    amount: parsed,
                    remarks: quickNotes.trim() || `Submitted from ${dealer.businessName} profile`,
                    paymentMode: quickEntryModal === 'payment' ? 'UPI' : undefined,
                  });
                  pushToast(
                    'Submitted to Approval Centre',
                    'Created pending request without altering official balance prematurely.',
                    'success'
                  );
                  setQuickEntryModal(null);
                }}
              >
                Submit for Approval
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
