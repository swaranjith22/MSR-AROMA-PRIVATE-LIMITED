'use client';

import * as React from 'react';
import {
  Building2,
  Download,
  Filter,
  GitBranch,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table as TableIcon,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  downloadDealerImportTemplateXlsx,
  exportDealersDirectoryXlsx,
} from '@/lib/excel-dealers';
import { formatPaiseINR } from '@/lib/money';
import {
  buildDealerAccountLedger,
  computeDealerFinancials,
  getAuthorizedDealersForUser,
} from '@/services/dealer.service';
import { useErpStore } from '@/store/use-erp-store';
import { ComputedDealerFinancials, DealerRecord } from '@/types/dealers';
import { DealerSummaryCards } from '@/components/dealers/dealer-summary-cards';
import { DealerDirectoryTable } from '@/components/dealers/dealer-directory-table';
import { DealerCardGrid } from '@/components/dealers/dealer-card-grid';
import { DistributionHierarchyView } from '@/components/dealers/distribution-hierarchy-view';
import { DealerFormWizardDialog } from '@/components/dealers/dealer-form-wizard';
import { DealerImportDialog } from '@/components/dealers/dealer-import-dialog';
import { StatementPreviewModal } from '@/components/dealers/statement-preview-modal';
import { cn } from '@/lib/utils';

type ViewMode = 'table' | 'cards' | 'hierarchy';

export default function DealersDirectoryPage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const dealers = useErpStore((s) => s.dealers);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const dealerTransactions = useErpStore((s) => s.dealerTransactions);
  const toggleDealerStatus = useErpStore((s) => s.toggleDealerStatus);
  const createEmployeeSubmission = useErpStore((s) => s.createEmployeeSubmission);
  const pushToast = useErpStore((s) => s.pushToast);

  const role = currentUser?.role ?? 'SUPER_ADMIN';
  const caApprovedOnly = role === 'CA';
  const canCreateOrEditDealer = role === 'SUPER_ADMIN' || role === 'ADMIN';
  const canImport = role === 'SUPER_ADMIN' || role === 'ADMIN';
  const canCreateTxn =
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'SALES_MANAGER' ||
    role === 'SALES_EMPLOYEE';

  const authorizedDealers = React.useMemo(
    () => getAuthorizedDealersForUser(dealers, currentUser),
    [currentUser, dealers]
  );

  const computedList = React.useMemo(
    () =>
      authorizedDealers.map((d) =>
        computeDealerFinancials(d, approvalRequests, dealerTransactions, caApprovedOnly)
      ),
    [approvalRequests, authorizedDealers, caApprovedOnly, dealerTransactions]
  );

  // Filters
  const [viewMode, setViewMode] = React.useState<ViewMode>('table');
  const [search, setSearch] = React.useState('');
  const [dealerType, setDealerType] = React.useState('All');
  const [stateFilter, setStateFilter] = React.useState('All');
  const [districtFilter, setDistrictFilter] = React.useState('All');
  const [cityFilter, setCityFilter] = React.useState('All');
  const [territoryFilter, setTerritoryFilter] = React.useState('All');
  const [employeeFilter, setEmployeeFilter] = React.useState('All');
  const [outstandingFilter, setOutstandingFilter] = React.useState<'all' | 'has_due' | 'zero' | 'credit'>('all');
  const [overdueFilter, setOverdueFilter] = React.useState<'all' | 'overdue' | 'current'>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'Active' | 'Inactive'>('all');
  const [regMonthFilter, setRegMonthFilter] = React.useState<'all' | 'dec2026'>('all');
  const [creditLimitFilter, setCreditLimitFilter] = React.useState<'all' | 'exceeded' | 'approaching' | 'normal'>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = React.useState(false);

  // Modals
  const [wizardOpen, setWizardOpen] = React.useState(false);
  const [editingDealer, setEditingDealer] = React.useState<DealerRecord | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [statementFin, setStatementFin] = React.useState<ComputedDealerFinancials | null>(null);
  const [quickTxnModal, setQuickTxnModal] = React.useState<{
    fin: ComputedDealerFinancials;
    kind: 'invoice' | 'payment';
  } | null>(null);
  const [quickAmount, setQuickAmount] = React.useState('1500');
  const [quickRemarks, setQuickRemarks] = React.useState('');

  // Dynamic Filter Options
  const uniqueStates = ['All', ...Array.from(new Set(authorizedDealers.map((d) => d.state)))];
  const uniqueDistricts = ['All', ...Array.from(new Set(authorizedDealers.map((d) => d.district)))];
  const uniqueCities = ['All', ...Array.from(new Set(authorizedDealers.map((d) => d.city)))];
  const uniqueTerritories = ['All', ...Array.from(new Set(authorizedDealers.map((d) => d.territory)))];
  const uniqueEmployees = [
    'All',
    ...Array.from(new Set(authorizedDealers.map((d) => d.assignedEmployeeName))),
  ];

  const handleResetFilters = () => {
    setSearch('');
    setDealerType('All');
    setStateFilter('All');
    setDistrictFilter('All');
    setCityFilter('All');
    setTerritoryFilter('All');
    setEmployeeFilter('All');
    setOutstandingFilter('all');
    setOverdueFilter('all');
    setStatusFilter('all');
    setRegMonthFilter('all');
    setCreditLimitFilter('all');
  };

  const handleQuickSummaryFilter = (
    kind: 'all' | 'active' | 'overdue' | 'exceeded' | 'new'
  ) => {
    handleResetFilters();
    if (kind === 'active') setStatusFilter('Active');
    if (kind === 'overdue') setOverdueFilter('overdue');
    if (kind === 'exceeded') setCreditLimitFilter('exceeded');
    if (kind === 'new') setRegMonthFilter('dec2026');
  };

  const filteredList = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return computedList.filter((fin) => {
      const d = fin.dealer;
      if (dealerType !== 'All' && d.dealerType !== dealerType) return false;
      if (stateFilter !== 'All' && d.state !== stateFilter) return false;
      if (districtFilter !== 'All' && d.district !== districtFilter) return false;
      if (cityFilter !== 'All' && d.city !== cityFilter) return false;
      if (territoryFilter !== 'All' && d.territory !== territoryFilter) return false;
      if (employeeFilter !== 'All' && d.assignedEmployeeName !== employeeFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (regMonthFilter === 'dec2026' && !d.registrationDate.startsWith('2026-12')) return false;

      if (outstandingFilter === 'has_due' && fin.outstandingPaise <= 0) return false;
      if (outstandingFilter === 'zero' && fin.outstandingPaise !== 0) return false;
      if (outstandingFilter === 'credit' && fin.outstandingPaise >= 0) return false;

      if (overdueFilter === 'overdue' && fin.overdueAmountPaise <= 0) return false;
      if (overdueFilter === 'current' && fin.overdueAmountPaise > 0) return false;

      if (creditLimitFilter === 'exceeded' && fin.creditHealthStatus !== 'Limit Exceeded')
        return false;
      if (creditLimitFilter === 'approaching' && fin.creditHealthStatus !== 'Approaching Limit')
        return false;
      if (creditLimitFilter === 'normal' && fin.creditHealthStatus !== 'Normal') return false;

      if (
        q &&
        !d.dealerCode.toLowerCase().includes(q) &&
        !d.businessName.toLowerCase().includes(q) &&
        !d.contactPerson.toLowerCase().includes(q) &&
        !d.mobile.toLowerCase().includes(q) &&
        !d.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    cityFilter,
    computedList,
    creditLimitFilter,
    dealerType,
    districtFilter,
    employeeFilter,
    outstandingFilter,
    overdueFilter,
    regMonthFilter,
    search,
    stateFilter,
    statusFilter,
    territoryFilter,
  ]);

  const statementLedger = React.useMemo(() => {
    if (!statementFin) return null;
    return buildDealerAccountLedger(statementFin, {
      fromDate: statementFin.dealer.openingBalanceDate,
      toDate: '2026-12-31',
    });
  }, [statementFin]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">SALES & DISTRIBUTION</Badge>
            <Badge variant="gold">
              {authorizedDealers.length} Authorized Accounts ({currentUser?.roleLabel ?? 'Admin'})
            </Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Dealers & Customers
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your distribution network, customer relationships, collections and outstanding balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateOrEditDealer && (
            <Button
              size="sm"
              onClick={() => {
                setEditingDealer(null);
                setWizardOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Dealer
            </Button>
          )}

          {canImport && (
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              Import Dealers
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              exportDealersDirectoryXlsx(
                filteredList,
                `Type=${dealerType}, State=${stateFilter}, Territory=${territoryFilter}`
              );
              pushToast(
                'Excel Export Downloaded',
                `Exported ${filteredList.length} dealer row(s) cleanly.`,
                'success'
              );
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-3.5 w-3.5" />
                More Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Directory Tools</DropdownMenuLabel>
              {canImport && (
                <DropdownMenuItem onClick={() => downloadDealerImportTemplateXlsx()}>
                  <Download className="h-3.5 w-3.5" />
                  Download Import Template
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setViewMode('hierarchy')}>
                <GitBranch className="h-3.5 w-3.5" />
                Open Hierarchy Tree
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleResetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Filters
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 6 Summary Metrics */}
      <DealerSummaryCards items={computedList} onQuickFilter={handleQuickSummaryFilter} />

      {/* Directory Workspace Card */}
      <Card>
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID (MSR-D0001), name, city..."
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <Select value={dealerType} onValueChange={setDealerType}>
                <SelectTrigger className="w-[150px] h-8 text-xs">
                  <SelectValue placeholder="Dealer Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Types</SelectItem>
                  {['Super Stockist', 'Distributor', 'Retailer', 'Direct Customer'].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={territoryFilter} onValueChange={setTerritoryFilter}>
                <SelectTrigger className="w-[165px] h-8 text-xs">
                  <SelectValue placeholder="Territory" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueTerritories.map((tr) => (
                    <SelectItem key={tr} value={tr}>
                      {tr === 'All' ? 'All Territories' : tr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={stateFilter} onValueChange={setStateFilter}>
                <SelectTrigger className="w-[140px] h-8 text-xs">
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueStates.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st === 'All' ? 'All States' : st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowAdvancedFilters((v) => !v)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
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

              {/* View Switcher */}
              <div className="inline-flex rounded-md border bg-secondary/40 p-0.5 text-xs">
                {(
                  [
                    { id: 'table', icon: TableIcon, label: 'Table' },
                    { id: 'cards', icon: LayoutGrid, label: 'Cards' },
                    { id: 'hierarchy', icon: GitBranch, label: 'Hierarchy' },
                  ] as const
                ).map((vm) => {
                  const Icon = vm.icon;
                  return (
                    <button
                      key={vm.id}
                      type="button"
                      onClick={() => setViewMode(vm.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm px-2.5 py-1 font-medium transition-colors',
                        viewMode === vm.id
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{vm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="grid gap-2.5 border-t pt-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
              <div className="space-y-1">
                <span className="flex items-center gap-1 text-[10px] font-semibold uppercase text-muted-foreground">
                  <Filter className="h-3 w-3" /> District
                </span>
                <Select value={districtFilter} onValueChange={setDistrictFilter}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueDistricts.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d === 'All' ? 'All Districts' : d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">City</span>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueCities.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c === 'All' ? 'All Cities' : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Assigned Employee
                </span>
                <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueEmployees.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e === 'All' ? 'All Employees' : e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Outstanding
                </span>
                <Select
                  value={outstandingFilter}
                  onValueChange={(v) => setOutstandingFilter(v as typeof outstandingFilter)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Balances</SelectItem>
                    <SelectItem value="has_due">Has Balance (&gt; ₹0)</SelectItem>
                    <SelectItem value="zero">Zero Balance (₹0)</SelectItem>
                    <SelectItem value="credit">Advance Credit Balance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Overdue / Status
                </span>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Active & Inactive</SelectItem>
                    <SelectItem value="Active">Active Only</SelectItem>
                    <SelectItem value="Inactive">Inactive Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  Credit Health
                </span>
                <Select
                  value={creditLimitFilter}
                  onValueChange={(v) => setCreditLimitFilter(v as typeof creditLimitFilter)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Credit Levels</SelectItem>
                    <SelectItem value="exceeded">Limit Exceeded</SelectItem>
                    <SelectItem value="approaching">Approaching Limit (80%+)</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {viewMode === 'table' && (
            <DealerDirectoryTable
              data={filteredList}
              canEdit={canCreateOrEditDealer}
              canToggleStatus={canCreateOrEditDealer}
              canCreateTransactions={canCreateTxn}
              onEditDealer={(d) => {
                setEditingDealer(d);
                setWizardOpen(true);
              }}
              onDownloadStatement={(fin) => setStatementFin(fin)}
              onQuickTxn={(fin, kind) => {
                setQuickTxnModal({ fin, kind });
                setQuickAmount(kind === 'payment' ? '2000' : '3500');
                setQuickRemarks('');
              }}
              onToggleStatus={(d) => {
                toggleDealerStatus(d.id);
                pushToast(
                  d.status === 'Active' ? 'Dealer Deactivated' : 'Dealer Reactivated',
                  `${d.businessName} status updated while preserving all historical ledger records.`,
                  'info'
                );
              }}
              onResetFilters={handleResetFilters}
            />
          )}

          {viewMode === 'cards' && <DealerCardGrid items={filteredList} />}

          {viewMode === 'hierarchy' && <DistributionHierarchyView items={filteredList} />}
        </CardContent>
      </Card>

      {/* Add / Edit Dealer Multi-Step Wizard */}
      <DealerFormWizardDialog
        open={wizardOpen}
        editingDealer={editingDealer}
        onOpenChange={setWizardOpen}
      />

      {/* Import Dealers Dialog */}
      <DealerImportDialog open={importOpen} onOpenChange={setImportOpen} />

      {/* A4 PDF Statement Modal */}
      <StatementPreviewModal
        open={!!statementFin}
        financials={statementFin}
        ledger={statementLedger}
        fromDate={statementFin?.dealer.openingBalanceDate ?? '2026-12-01'}
        toDate="2026-12-31"
        onOpenChange={(o) => !o && setStatementFin(null)}
      />

      {/* Quick Create Invoice / Receive Payment for Dealer */}
      <Dialog open={!!quickTxnModal} onOpenChange={(o) => !o && setQuickTxnModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              {quickTxnModal?.kind === 'payment'
                ? 'Receive Payment (Routes to Approval)'
                : 'Quick Sales Invoice (Routes to Approval)'}
            </DialogTitle>
            <DialogDescription>
              {quickTxnModal
                ? `${quickTxnModal.fin.dealer.businessName} (${quickTxnModal.fin.dealer.dealerCode})`
                : ''}
            </DialogDescription>
          </DialogHeader>
          {quickTxnModal && (
            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground">
                Current Official Outstanding:{' '}
                <strong className="text-foreground tabular-nums">
                  {formatPaiseINR(quickTxnModal.fin.outstandingPaise)}
                </strong>
              </p>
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
                  value={quickRemarks}
                  onChange={(e) => setQuickRemarks(e.target.value)}
                  placeholder="Optional reference or SKU summary..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setQuickTxnModal(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const parsed = Number(quickAmount);
                    if (!Number.isFinite(parsed) || parsed <= 0) return;
                    createEmployeeSubmission(
                      quickTxnModal.fin.dealer.assignedEmployeeAccountId,
                      {
                        type:
                          quickTxnModal.kind === 'payment'
                            ? 'Payment Collection'
                            : 'Sales Invoice',
                        dealerId: quickTxnModal.fin.dealer.id,
                        dealerName: quickTxnModal.fin.dealer.businessName,
                        amount: parsed,
                        remarks:
                          quickRemarks.trim() ||
                          `${quickTxnModal.kind === 'payment' ? 'Payment collection' : 'Sales order'} submitted from Dealer Directory`,
                        paymentMode: quickTxnModal.kind === 'payment' ? 'UPI' : undefined,
                      }
                    );
                    pushToast(
                      'Submitted to Approval Centre',
                      'Pending request created — official dealer outstanding stays unchanged until approved.',
                      'success'
                    );
                    setQuickTxnModal(null);
                  }}
                >
                  Submit for Approval
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
