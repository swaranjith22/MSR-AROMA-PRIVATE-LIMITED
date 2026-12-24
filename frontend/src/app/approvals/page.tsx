'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Filter,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  ApprovalSummaryCards,
  SummaryCardFilterTarget,
} from '@/components/approvals/approval-summary-cards';
import { ApprovalRequestsTable } from '@/components/approvals/approval-requests-table';
import { ApprovalDetailDrawer } from '@/components/approvals/approval-detail-drawer';
import {
  ApproveConfirmationDialog,
  DocumentPreviewModal,
  RejectConfirmationDialog,
} from '@/components/approvals/approval-action-dialogs';
import { formatPaiseINR } from '@/lib/money';
import { useErpStore } from '@/store/use-erp-store';
import {
  ApprovalCategory,
  ApprovalRequestRecord,
  ApprovalStatus,
  RejectionReasonCategory,
  SupportingDocumentMock,
} from '@/types/approvals';
import { cn } from '@/lib/utils';

type CategoryTab =
  | 'All Requests'
  | ApprovalCategory
  | 'Returns and Corrections'
  | 'Purchase Approvals';

const CATEGORY_TABS: { id: CategoryTab; label: string }[] = [
  { id: 'All Requests', label: 'All Requests' },
  { id: 'Bill Approvals', label: 'Bill Approvals' },
  { id: 'Payment Approvals', label: 'Payment Approvals' },
  { id: 'Discount Approvals', label: 'Discount Approvals' },
  { id: 'Purchase Orders', label: 'Purchase Orders' },
  { id: 'Supplier Payments', label: 'Supplier Payments' },
  { id: 'Expense Approvals', label: 'Expense Approvals' },
  { id: 'Sales Returns', label: 'Sales Returns' },
  { id: 'Credit Notes', label: 'Credit Notes' },
  { id: 'Stock Adjustments', label: 'Stock Adjustments' },
  { id: 'Credit Limit Changes', label: 'Credit Limit Changes' },
];

const STATUS_FILTERS: (ApprovalStatus | 'All')[] = [
  'Pending',
  'Resubmitted',
  'Approved',
  'Rejected',
  'All',
];

export default function ApprovalCentrePage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const approveApprovalRequest = useErpStore((s) => s.approveApprovalRequest);
  const rejectApprovalRequest = useErpStore((s) => s.rejectApprovalRequest);
  const clearChequeRequest = useErpStore((s) => s.clearChequeRequest);
  const bounceChequeRequest = useErpStore((s) => s.bounceChequeRequest);
  const createSampleApprovalRequest = useErpStore((s) => s.createSampleApprovalRequest);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const pushToast = useErpStore((s) => s.pushToast);

  const canApprove =
    currentUser?.role === 'SUPER_ADMIN' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'GENERAL_MANAGER' ||
    currentUser?.role === 'SALES_MANAGER' ||
    currentUser?.role === 'ACCOUNTANT' ||
    currentUser?.role === 'STOCK_MANAGER';
  const canConfigurePolicies =
    currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  // Filters
  const [activeTab, setActiveTab] = React.useState<CategoryTab>('All Requests');
  const [summaryTarget, setSummaryTarget] = React.useState<SummaryCardFilterTarget>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<ApprovalStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [employeeFilter, setEmployeeFilter] = React.useState('All Employees');
  const [dealerFilter, setDealerFilter] = React.useState('All Parties');
  const [amountFilter, setAmountFilter] = React.useState<'all' | 'lt10k' | '10k_1l' | 'gt1l'>('all');
  const [typeFilter, setTypeFilter] = React.useState('All Types');
  const [durationFilter, setDurationFilter] = React.useState<'all' | 'lt12' | '12_48' | 'gt48'>('all');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');
  const [showMoreFilters, setShowMoreFilters] = React.useState(false);

  // Drawers & Modals
  const [selectedRequestId, setSelectedRequestId] = React.useState<string | null>(null);
  const [confirmApproveReq, setConfirmApproveReq] = React.useState<{
    req: ApprovalRequestRecord;
    mode: 'approve' | 'clear_cheque';
  } | null>(null);
  const [rejectModalState, setRejectModalState] = React.useState<{
    req: ApprovalRequestRecord;
    isChequeBounce: boolean;
  } | null>(null);
  const [previewDoc, setPreviewDoc] = React.useState<SupportingDocumentMock | null>(null);

  // Deep link support (?requestId=INV-2660)
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const reqParam = new URLSearchParams(window.location.search).get('requestId');
    if (reqParam) {
      const match = approvalRequests.find((r) => r.requestId === reqParam || r.id === reqParam);
      if (match) {
        setSelectedRequestId(match.id);
      }
    }
  }, [approvalRequests]);

  const selectedRequest = React.useMemo(
    () => approvalRequests.find((r) => r.id === selectedRequestId) ?? null,
    [approvalRequests, selectedRequestId]
  );

  const uniqueEmployees = React.useMemo(
    () => ['All Employees', ...Array.from(new Set(approvalRequests.map((r) => r.submittedByName)))],
    [approvalRequests]
  );
  const uniqueParties = React.useMemo(
    () => ['All Parties', ...Array.from(new Set(approvalRequests.map((r) => r.dealerOrSupplierName)))],
    [approvalRequests]
  );
  const uniqueTypes = React.useMemo(
    () => ['All Types', ...Array.from(new Set(approvalRequests.map((r) => r.requestTypeLabel)))],
    [approvalRequests]
  );

  const handleSummarySelect = (target: SummaryCardFilterTarget) => {
    setSummaryTarget(target);
    if (target === 'ALL') {
      setActiveTab('All Requests');
      setStatusFilter('Pending');
    } else if (target === 'RETURNS_CORRECTIONS') {
      setActiveTab('Returns and Corrections');
      setStatusFilter('Pending');
    } else if (target === 'PURCHASES_ALL') {
      setActiveTab('Purchase Approvals');
      setStatusFilter('Pending');
    } else {
      setActiveTab(target);
      setStatusFilter('Pending');
    }
  };

  const handleResetFilters = () => {
    setActiveTab('All Requests');
    setSummaryTarget('ALL');
    setStatusFilter('All');
    setSearchQuery('');
    setEmployeeFilter('All Employees');
    setDealerFilter('All Parties');
    setAmountFilter('all');
    setTypeFilter('All Types');
    setDurationFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const filteredRequests = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvalRequests.filter((r) => {
      if (activeTab === 'Returns and Corrections') {
        if (
          r.category !== 'Sales Returns' &&
          r.category !== 'Credit Notes' &&
          r.category !== 'Credit Limit Changes'
        ) {
          return false;
        }
      } else if (activeTab === 'Purchase Approvals') {
        if (r.category !== 'Purchase Orders' && r.category !== 'Supplier Payments') {
          return false;
        }
      } else if (activeTab !== 'All Requests' && r.category !== activeTab) {
        return false;
      }

      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (employeeFilter !== 'All Employees' && r.submittedByName !== employeeFilter) return false;
      if (dealerFilter !== 'All Parties' && r.dealerOrSupplierName !== dealerFilter) return false;
      if (typeFilter !== 'All Types' && r.requestTypeLabel !== typeFilter) return false;
      if (dateFrom && r.submissionDate < dateFrom) return false;
      if (dateTo && r.submissionDate > dateTo) return false;

      if (amountFilter === 'lt10k' && r.amountPaise >= 1000000) return false;
      if (amountFilter === '10k_1l' && (r.amountPaise < 1000000 || r.amountPaise > 10000000))
        return false;
      if (amountFilter === 'gt1l' && r.amountPaise <= 10000000) return false;

      if (durationFilter === 'lt12' && (r.pendingHours >= 12 || r.pendingHours === 0)) return false;
      if (durationFilter === '12_48' && (r.pendingHours < 12 || r.pendingHours > 48)) return false;
      if (durationFilter === 'gt48' && r.pendingHours <= 48) return false;

      if (
        q &&
        !r.requestId.toLowerCase().includes(q) &&
        !r.submittedByName.toLowerCase().includes(q) &&
        !r.dealerOrSupplierName.toLowerCase().includes(q) &&
        !r.requestTypeLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    activeTab,
    amountFilter,
    approvalRequests,
    dateFrom,
    dateTo,
    dealerFilter,
    durationFilter,
    employeeFilter,
    searchQuery,
    statusFilter,
    typeFilter,
  ]);

  const handleConfirmApprove = (remarks: string) => {
    if (!confirmApproveReq) return;
    const { req, mode } = confirmApproveReq;
    const res =
      mode === 'clear_cheque'
        ? clearChequeRequest(req.id, remarks)
        : approveApprovalRequest(req.id, remarks);
    pushToast(
      res.ok ? 'Approval Action Completed' : 'Action Blocked',
      res.message,
      res.ok ? 'success' : 'warning'
    );
    setConfirmApproveReq(null);
  };

  const handleConfirmReject = (category: RejectionReasonCategory, explanation: string) => {
    if (!rejectModalState) return;
    const { req, isChequeBounce } = rejectModalState;
    const res = isChequeBounce
      ? bounceChequeRequest(req.id, explanation)
      : rejectApprovalRequest(req.id, category, explanation);
    pushToast(
      res.ok ? (isChequeBounce ? 'Cheque Marked Bounced' : 'Request Rejected') : 'Blocked',
      res.message,
      res.ok ? 'warning' : 'info'
    );
    setRejectModalState(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">OVERVIEW</Badge>
            <Badge variant="gold">Maker-Checker Governance</Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Approval Centre
          </h1>
          <p className="text-sm text-muted-foreground">
            Review, verify and manage business transactions requiring authorization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canApprove && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Demo Request
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Simulate New Operational Request</DropdownMenuLabel>
                {(
                  [
                    { k: 'purchase_order', label: 'New Purchase Order (₹18,000)' },
                    { k: 'expense', label: 'New Freight Expense (₹4,200)' },
                    { k: 'stock_adjustment', label: 'New Stock Adjustment (₹5,200)' },
                    { k: 'credit_limit', label: 'New Credit Limit Change (₹90,000)' },
                  ] as const
                ).map((opt) => (
                  <DropdownMenuItem
                    key={opt.k}
                    onClick={() => {
                      const created = createSampleApprovalRequest(opt.k);
                      pushToast(
                        `${created.requestId} Created`,
                        `${created.status} (${created.approvalStageLabel}) · ${formatPaiseINR(created.amountPaise)}`,
                        'info'
                      );
                    }}
                  >
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {canConfigurePolicies && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/settings/approvals">
                <Settings2 className="h-3.5 w-3.5" />
                Approval Settings
              </Link>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetDemoData();
              setSelectedRequestId(null);
              handleResetFilters();
              pushToast('Reset Demo Data', 'Restored all 26 seeded requests and initial policies.', 'info');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </Button>
        </div>
      </div>

      {/* CA Audit Read-Only Notice */}
      {!canApprove && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/75 dark:border-amber-900/50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            <strong>Chartered Accountant / Audit View:</strong> You can inspect approval history and audit timelines, while operational Approve/Reject controls remain restricted to authorized management roles.
          </span>
        </div>
      )}

      {/* 8 Summary Cards */}
      <ApprovalSummaryCards
        requests={approvalRequests}
        activeTarget={summaryTarget}
        onSelectTarget={handleSummarySelect}
      />

      {/* Category Navigation + Filters + Interactive Inbox Table */}
      <Card>
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Approval Inbox ({filteredRequests.length})</CardTitle>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    statusFilter === st
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* 11 Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => {
              const count = approvalRequests.filter((r) =>
                tab.id === 'All Requests' ? true : r.category === tab.id
              ).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSummaryTarget('ALL');
                  }}
                  className={cn(
                    'whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                    activeTab === tab.id
                      ? 'bg-primary/12 text-primary ring-1 ring-primary/30 font-semibold'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  {tab.label} <span className="ml-1 text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Request ID, dealer, employee..."
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                <SelectTrigger className="w-[160px]" aria-label="Filter by employee">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {uniqueEmployees.map((e) => (
                    <SelectItem key={e} value={e}>
                      {e}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={dealerFilter} onValueChange={setDealerFilter}>
                <SelectTrigger className="w-[180px]" aria-label="Filter by dealer or supplier">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {uniqueParties.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowMoreFilters((v) => !v)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                More Filters
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground"
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </div>

          {showMoreFilters && (
            <div className="grid gap-2.5 pt-2 border-t sm:grid-cols-2 lg:grid-cols-5 text-xs">
              <div className="space-y-1">
                <span className="flex items-center gap-1 text-[10px] font-semibold uppercase text-muted-foreground">
                  <Filter className="h-3 w-3" /> Amount Range
                </span>
                <Select value={amountFilter} onValueChange={(v) => setAmountFilter(v as typeof amountFilter)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Amounts</SelectItem>
                    <SelectItem value="lt10k">Under ₹10,000</SelectItem>
                    <SelectItem value="10k_1l">₹10,000 – ₹1,00,000</SelectItem>
                    <SelectItem value="gt1l">Above ₹1,00,000</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Request Type
                </span>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Pending Duration
                </span>
                <Select value={durationFilter} onValueChange={(v) => setDurationFilter(v as typeof durationFilter)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any Duration</SelectItem>
                    <SelectItem value="lt12">Under 12 hours</SelectItem>
                    <SelectItem value="12_48">12 – 48 hours</SelectItem>
                    <SelectItem value="gt48">Over 48 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Date From
                </span>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Date To
                </span>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          <ApprovalRequestsTable
            data={filteredRequests}
            canApprove={canApprove}
            onInspect={(req) => setSelectedRequestId(req.id)}
            onApproveRequest={(req) => setConfirmApproveReq({ req, mode: 'approve' })}
            onClearChequeRequest={(req) => setConfirmApproveReq({ req, mode: 'clear_cheque' })}
            onRejectRequest={(req) => setRejectModalState({ req, isChequeBounce: false })}
            onResetFilters={handleResetFilters}
          />
        </CardContent>
      </Card>

      {/* Details Drawer & Modals */}
      <ApprovalDetailDrawer
        request={selectedRequest}
        canApprove={canApprove}
        onClose={() => setSelectedRequestId(null)}
        onApproveClick={(req) => setConfirmApproveReq({ req, mode: 'approve' })}
        onClearChequeClick={(req) => setConfirmApproveReq({ req, mode: 'clear_cheque' })}
        onBounceChequeClick={(req) => setRejectModalState({ req, isChequeBounce: true })}
        onRejectClick={(req) => setRejectModalState({ req, isChequeBounce: false })}
        onPreviewDoc={(doc) => setPreviewDoc(doc)}
      />

      <ApproveConfirmationDialog
        request={confirmApproveReq?.req ?? null}
        mode={confirmApproveReq?.mode ?? 'approve'}
        onClose={() => setConfirmApproveReq(null)}
        onConfirm={handleConfirmApprove}
      />

      <RejectConfirmationDialog
        request={rejectModalState?.req ?? null}
        isChequeBounce={rejectModalState?.isChequeBounce ?? false}
        onClose={() => setRejectModalState(null)}
        onConfirm={handleConfirmReject}
      />

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
