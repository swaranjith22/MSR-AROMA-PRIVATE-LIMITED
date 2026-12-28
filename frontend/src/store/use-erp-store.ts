'use client';

import { create } from 'zustand';
import {
  ALL_ROLE_DEFINITIONS,
  DEMO_ACCOUNTS,
  getDefaultRouteForRole,
  getDemoAccountById,
} from '@/constants/roles';
import { ApiError, ApiUser, apiClient } from '@/services/api-client';
import {
  INITIAL_APPROVAL_POLICIES,
  INITIAL_APPROVAL_REQUESTS,
} from '@/data/mock-approvals-data';
import {
  INITIAL_DEALERS,
  INITIAL_DEALER_ACTIVITIES,
  INITIAL_DEALER_TRANSACTIONS,
} from '@/data/mock-dealers-data';
import {
  INITIAL_FUTURE_PRICES,
  INITIAL_PRICE_HISTORY,
  INITIAL_PRODUCTS,
  INITIAL_PRODUCT_ACTIVITIES,
  INITIAL_SKUS,
  INITIAL_STOCK,
} from '@/data/mock-products-data';
import {
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  INITIAL_RETURNS,
  INITIAL_SALES_ORDERS,
  INITIAL_SCHEMES,
} from '@/data/mock-commerce-data';
import {
  INITIAL_BOMS,
  INITIAL_DISPATCHES,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_LEAVES,
  INITIAL_PAYROLL,
  INITIAL_PRODUCTION_ORDERS,
  INITIAL_PURCHASES,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_WAREHOUSES,
} from '@/data/mock-operations-data';
import {
  INITIAL_AUDIT_RECORDS,
  INITIAL_DOCUMENTS,
  INITIAL_GST_FILINGS,
  INITIAL_GST_NOTICES,
  INITIAL_JOURNALS,
} from '@/data/mock-final-data';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_PENDING_APPROVALS,
} from '@/data/mock-dashboard-data';
import { toPaise, calculateInvoiceLinePaise, formatPaiseINR } from '@/lib/money';
import {
  generateNextDealerCode,
  wouldCreateCircularHierarchy,
} from '@/services/dealer.service';
import { buildInitialEmployeeDraftsMap } from '@/services/employee.service';
import {
  ApprovalPolicyRule,
  ApprovalRequestRecord,
  ApprovalTimelineEventRecord,
  RejectionReasonCategory,
} from '@/types/approvals';
import {
  DealerActivityLog,
  DealerLedgerSourceTxn,
  DealerRecord,
} from '@/types/dealers';
import { CanonicalRole, DemoAccount } from '@/types/auth';
import {
  DashboardFilters,
  EmployeeTransactionEntry,
  EmployeeTxnType,
  NotificationItem,
  PendingApprovalItem,
  RoleKey,
} from '@/types/erp';
import {
  FuturePriceRecord,
  PriceHistoryRecord,
  ProductActivityRecord,
  ProductRecord,
  SkuRecord,
  StockRecord,
} from '@/types/products';
import {
  InvoiceRecord,
  PaymentRecord,
  SalesOrderRecord,
  SalesReturnRecord,
  SchemeRecord,
} from '@/types/commerce';
import {
  BomRecord,
  DispatchRecord,
  EmployeeRecord,
  ExpenseRecord,
  LeaveRecord,
  PayrollRecord,
  ProductionOrderRecord,
  PurchaseRecord,
  StockMovementRecord,
  SupplierRecord,
  WarehouseRecord,
} from '@/types/operations';
import {
  AuditRecord,
  DocumentRecord,
  GstFilingRecord,
  GstNoticeRecord,
  JournalRecord,
} from '@/types/final';

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'info';
}

const THEME_STORAGE_KEY = 'msr_erp_theme';

const DEFAULT_FILTERS: DashboardFilters = {
  datePreset: 'this_month',
  customFrom: '2026-12-01',
  customTo: '2026-12-24',
  state: 'All States',
  district: 'All Districts',
  employee: 'All Employees',
  dealer: 'All Dealers',
  product: 'All Products',
  warehouse: 'All Warehouses',
};

function mapCanonicalRoleToDashboardRole(role: CanonicalRole): RoleKey {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return 'founder_admin';
    case 'GENERAL_MANAGER':
      return 'general_manager';
    case 'SALES_MANAGER':
      return 'sales_manager';
    case 'SALES_EMPLOYEE':
      return 'employee';
    case 'ACCOUNTANT':
      return 'accountant';
    case 'STOCK_MANAGER':
      return 'stock_manager';
    case 'PRODUCTION_MANAGER':
      return 'production_manager';
    case 'CA':
      return 'chartered_accountant';
    case 'SUPER_STOCKIST':
    case 'DISTRIBUTOR':
    case 'RETAILER':
      return 'dealer';
    default:
      return 'founder_admin';
  }
}

function toDemoAccount(user: ApiUser): DemoAccount {
  const definition = ALL_ROLE_DEFINITIONS.find((item) => item.role === user.role);
  const nameParts = user.name.trim().split(/\s+/).filter(Boolean);
  const initials = nameParts.slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return {
    id: user.id,
    employeeId: user.employeeId ?? user.id,
    email: user.email,
    name: user.name,
    initials: initials || 'U',
    role: user.role,
    roleLabel: definition?.label ?? user.role.replaceAll('_', ' '),
    designation: user.designation ?? definition?.label ?? '',
    territory: user.territory ?? '',
    reportingManager: user.reportingManagerId ?? '',
    phone: user.mobile ?? '',
    joiningDate: user.createdAt.slice(0, 10),
    branch: user.branch ?? '',
    dashboardImplemented: definition?.dashboardImplemented ?? false,
    defaultRoute: getDefaultRouteForRole(user.role),
    scopeSummary: 'Access and data scope are enforced by the MSR AROMA API.',
    permissions: user.permissions ?? [],
    mustChangePassword: user.mustChangePassword,
  };
}

function getDemoTimeStamp(): { date: string; time: string } {
  const now = new Date();
  const time = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { date: '24/12/2026', time: time.toUpperCase() };
}

interface ErpStoreState {
  // Layout & UI
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  commandOpen: boolean;
  theme: 'light' | 'dark';
  financialYear: string;

  // Authentication state. Access tokens are held only by the API client in memory.
  hydrated: boolean;
  isAuthenticated: boolean;
  currentUser: DemoAccount | null;
  role: RoleKey;

  // Dashboard Filters & Legacy Widget
  filters: DashboardFilters;
  approvals: PendingApprovalItem[];
  notifications: NotificationItem[];
  toasts: ToastNotice[];

  // Centralized Approval Centre + Policies + Employee Drafts + Dealers
  approvalRequests: ApprovalRequestRecord[];
  approvalPolicies: ApprovalPolicyRule[];
  employeeDraftsByAccount: Record<string, EmployeeTransactionEntry[]>;
  dealers: DealerRecord[];
  dealerTransactions: DealerLedgerSourceTxn[];
  dealerActivities: DealerActivityLog[];
  products: ProductRecord[];
  skus: SkuRecord[];
  productStock: StockRecord[];
  priceHistory: PriceHistoryRecord[];
  futurePrices: FuturePriceRecord[];
  productActivities: ProductActivityRecord[];
  salesOrders: SalesOrderRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  salesReturns: SalesReturnRecord[];
  schemes: SchemeRecord[];
  warehouses: WarehouseRecord[];
  stockMovements: StockMovementRecord[];
  suppliers: SupplierRecord[];
  purchases: PurchaseRecord[];
  boms: BomRecord[];
  productionOrders: ProductionOrderRecord[];
  dispatches: DispatchRecord[];
  expenses: ExpenseRecord[];
  employees: EmployeeRecord[];
  leaves: LeaveRecord[];
  payroll: PayrollRecord[];
  journals: JournalRecord[];
  gstFilings: GstFilingRecord[];
  gstNotices: GstNoticeRecord[];
  auditRecords: AuditRecord[];
  documents: DocumentRecord[];

  // Auth Actions
  hydrateSession: () => Promise<void>;
  acceptApiUser: (user: ApiUser) => void;
  loginWithCredentials: (
    identifier: string,
    passwordAttempt: string,
    rememberMe?: boolean
  ) => Promise<
    | { ok: true; redirectTo: string; mfaRequired?: boolean; setupRequired?: boolean; challengeToken?: string }
    | { ok: false; error: string }
  >;
  logout: () => Promise<void>;

  // UI Actions
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  toggleTheme: () => void;
  setFinancialYear: (fy: string) => void;
  updateFilters: (patch: Partial<DashboardFilters>) => void;
  resetFilters: () => void;
  decideApproval: (id: string, decision: 'approved' | 'rejected') => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  pushToast: (title: string, description?: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;

  // Centralized Approval Centre Actions
  approveApprovalRequest: (
    id: string,
    remarks?: string
  ) => { ok: boolean; message: string };
  rejectApprovalRequest: (
    id: string,
    reasonCategory: RejectionReasonCategory,
    explanation: string
  ) => { ok: boolean; message: string };
  clearChequeRequest: (id: string, remarks?: string) => { ok: boolean; message: string };
  bounceChequeRequest: (id: string, reason: string) => { ok: boolean; message: string };
  updateApprovalPolicy: (
    policyId: string,
    patch: Partial<ApprovalPolicyRule>
  ) => void;
  createSampleApprovalRequest: (
    kind: 'purchase_order' | 'expense' | 'stock_adjustment' | 'credit_limit'
  ) => ApprovalRequestRecord;
  resetDemoData: () => void;

  // Dealer & Customer Management Actions
  addDealer: (
    input: Omit<DealerRecord, 'id' | 'dealerCode'> & { dealerCode?: string }
  ) => { ok: true; dealer: DealerRecord } | { ok: false; error: string };
  updateDealer: (
    dealerId: string,
    patch: Partial<DealerRecord>
  ) => { ok: true } | { ok: false; error: string };
  toggleDealerStatus: (dealerId: string) => void;
  submitCreditLimitChangeRequest: (input: {
    dealerId: string;
    proposedLimitPaise: number;
    currentOutstandingPaise: number;
    reason: string;
    docName?: string;
  }) => { ok: true; requestId: string } | { ok: false; error: string };
  importDealersBatch: (newDealers: DealerRecord[]) => number;

  // Product & SKU Management Actions
  addProduct: (product: ProductRecord) => { ok: true } | { ok: false; error: string };
  updateProduct: (productId: string, patch: Partial<ProductRecord>) => void;
  toggleProductStatus: (productId: string) => void;
  addSku: (sku: SkuRecord) => { ok: true } | { ok: false; error: string };
  updateSku: (skuId: string, patch: Partial<SkuRecord>) => void;
  applyBulkSkuPriceUpdate: (
    skuIds: string[],
    category: 'MRP' | 'Standard Selling Price' | 'Super Stockist Price' | 'Distributor Price' | 'Retailer Price',
    mode: 'percentage_increase' | 'percentage_decrease' | 'fixed_increase' | 'fixed_decrease',
    amount: number,
    reason: string
  ) => number;
  addSalesOrder: (order: SalesOrderRecord) => void;
  convertOrderToInvoice: (orderId: string) => string | null;
  cancelSalesOrder: (orderId: string, reason: string) => void;
  addInvoice: (invoice: InvoiceRecord) => void;
  approveInvoice: (invoiceId: string) => void;
  submitInvoiceApproval: (invoiceId: string) => void;
  addPayment: (payment: PaymentRecord) => void;
  approvePayment: (paymentId: string) => void;
  addSalesReturn: (record: SalesReturnRecord) => void;
  approveSalesReturn: (returnId: string) => void;

  // Synchronized Employee Submission Actions
  createEmployeeSubmission: (
    accountId: string,
    input: {
      type: EmployeeTxnType;
      dealerId: string;
      dealerName: string;
      amount: number;
      remarks: string;
      discountPct?: number;
      discountReason?: string;
      paymentMode?: 'Cash' | 'UPI' | 'NEFT' | 'Cheque';
      referenceNo?: string;
      saveAsDraft?: boolean;
    }
  ) => void;
  updateEmployeeSubmission: (
    accountId: string,
    entryId: string,
    patch: {
      dealerId: string;
      dealerName: string;
      amount: number;
      remarks: string;
      paymentMode?: 'Cash' | 'UPI' | 'NEFT' | 'Cheque';
      referenceNo?: string;
      action: 'save_draft' | 'submit';
    }
  ) => void;
}

export const useErpStore = create<ErpStoreState>((set, get) => ({
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  commandOpen: false,
  theme: 'light',
  financialYear: 'FY 2026–27',

  hydrated: false,
  isAuthenticated: false,
  currentUser: null,
  role: 'founder_admin',

  filters: DEFAULT_FILTERS,
  approvals: INITIAL_PENDING_APPROVALS,
  notifications: INITIAL_NOTIFICATIONS,
  toasts: [],

  approvalRequests: INITIAL_APPROVAL_REQUESTS,
  approvalPolicies: INITIAL_APPROVAL_POLICIES,
  employeeDraftsByAccount: buildInitialEmployeeDraftsMap(),
  dealers: INITIAL_DEALERS,
  dealerTransactions: INITIAL_DEALER_TRANSACTIONS,
  dealerActivities: INITIAL_DEALER_ACTIVITIES,
  products: INITIAL_PRODUCTS,
  skus: INITIAL_SKUS,
  productStock: INITIAL_STOCK,
  priceHistory: INITIAL_PRICE_HISTORY,
  futurePrices: INITIAL_FUTURE_PRICES,
  productActivities: INITIAL_PRODUCT_ACTIVITIES,
  salesOrders: INITIAL_SALES_ORDERS,
  invoices: INITIAL_INVOICES,
  payments: INITIAL_PAYMENTS,
  salesReturns: INITIAL_RETURNS,
  schemes: INITIAL_SCHEMES,
  warehouses: INITIAL_WAREHOUSES,
  stockMovements: INITIAL_STOCK_MOVEMENTS,
  suppliers: INITIAL_SUPPLIERS,
  purchases: INITIAL_PURCHASES,
  boms: INITIAL_BOMS,
  productionOrders: INITIAL_PRODUCTION_ORDERS,
  dispatches: INITIAL_DISPATCHES,
  expenses: INITIAL_EXPENSES,
  employees: INITIAL_EMPLOYEES,
  leaves: INITIAL_LEAVES,
  payroll: INITIAL_PAYROLL,
  journals: INITIAL_JOURNALS,
  gstFilings: INITIAL_GST_FILINGS,
  gstNotices: INITIAL_GST_NOTICES,
  auditRecords: INITIAL_AUDIT_RECORDS,
  documents: INITIAL_DOCUMENTS,

  hydrateSession: async () => {
    let theme: 'light' | 'dark' = 'light';
    try {
      if (typeof window !== 'undefined' && window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark') theme = 'dark';
    } catch {
      // Use the default when browser storage is unavailable.
    }
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
    try {
      const user = await apiClient.restoreSession();
      if (user) get().acceptApiUser(user);
      else set({ hydrated: true, isAuthenticated: false, currentUser: null });
    } catch (error) {
      set({ hydrated: true, isAuthenticated: false, currentUser: null });
      get().pushToast(
        'Authentication service unavailable',
        error instanceof Error ? error.message : 'The API could not restore your session.',
        'warning'
      );
    }
  },

  acceptApiUser: (user) => {
    const account = toDemoAccount(user);
    set({
      hydrated: true,
      isAuthenticated: true,
      currentUser: account,
      role: mapCanonicalRoleToDashboardRole(account.role),
      filters: DEFAULT_FILTERS,
    });
  },

  loginWithCredentials: async (identifier, passwordAttempt, rememberMe = false) => {
    try {
      const result = await apiClient.login(identifier, passwordAttempt, rememberMe);
      if (result.mfaRequired && result.challengeToken) {
        return {
          ok: true,
          redirectTo: '',
          mfaRequired: true,
          setupRequired: result.setupRequired === true,
          challengeToken: result.challengeToken,
        };
      }
      if (!result.accessToken) return { ok: false, error: 'The API did not return an authenticated session.' };
      const user = await apiClient.me();
      get().acceptApiUser(user);
      const redirectTo = user.mustChangePassword ? '/change-password' : getDefaultRouteForRole(user.role);
      return { ok: true, redirectTo };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof ApiError ? error.message : 'Could not reach the authentication service.',
      };
    }
  },

  logout: async () => {
    try {
      await apiClient.logout();
    } finally {
      set({
        isAuthenticated: false,
        currentUser: null,
        role: 'founder_admin',
        filters: DEFAULT_FILTERS,
      });
    }
  },

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'light' ? 'dark' : 'light';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // The theme still works for this session if storage is unavailable.
      }
      return { theme: next };
    }),
  setFinancialYear: (financialYear) => set({ financialYear }),
  updateFilters: (patch) =>
    set((s) => ({
      filters: {
        ...s.filters,
        ...patch,
        ...(patch.state && patch.state !== s.filters.state ? { district: 'All Districts' } : {}),
      },
    })),
  resetFilters: () => set({ filters: DEFAULT_FILTERS }),
  decideApproval: (id, decision) =>
    set((s) => ({
      approvals: s.approvals.map((a) => (a.id === id ? { ...a, status: decision } : a)),
    })),
  markAllNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, unread: false })),
    })),
  markNotificationRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    })),
  pushToast: (title, description, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, title, description, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  // =========================================================================
  // CENTRALIZED APPROVAL ENGINE (PREVENT DUPLICATE APPROVALS & USE PAISE)
  // =========================================================================
  approveApprovalRequest: (id, remarks = '') => {
    const state = get();
    const req = state.approvalRequests.find((r) => r.id === id);
    if (!req) return { ok: false, message: 'Approval request not found.' };
    if (req.status === 'Approved' || req.workflowStage === 'APPROVED') {
      return {
        ok: false,
        message: `${req.requestId} is already Approved. Duplicate approval is blocked.`,
      };
    }
    if (req.status === 'Rejected' || req.workflowStage === 'REJECTED') {
      return {
        ok: false,
        message: `${req.requestId} was Rejected and must be resubmitted before approval.`,
      };
    }

    const reviewer = state.currentUser ?? DEMO_ACCOUNTS[0];
    if (reviewer.role === 'CA' || reviewer.role === 'SALES_EMPLOYEE') {
      return {
        ok: false,
        message: `${reviewer.roleLabel} does not have operational approval authority.`,
      };
    }

    const ts = getDemoTimeStamp();
    let updatedReq: ApprovalRequestRecord = req;
    let notifTitle = '';
    let notifMessage = '';

    // STAGE 1 -> STAGE 2: Discount Approval moves Invoice to Pending Bill Approval
    if (req.workflowStage === 'PENDING_DISCOUNT_APPROVAL' && req.details.kind === 'bill') {
      const event: ApprovalTimelineEventRecord = {
        id: `tl-${Date.now()}`,
        action: 'Discount reviewed',
        user: reviewer.name,
        role: reviewer.roleLabel,
        date: ts.date,
        time: ts.time,
        remarks:
          remarks.trim() ||
          `Discount approved (${req.details.discountPct ?? 0}%). Routed to Final Bill Approval without finalizing sales yet.`,
        outcome: 'positive',
      };
      updatedReq = {
        ...req,
        category: 'Bill Approvals',
        workflowStage: 'PENDING_BILL_APPROVAL',
        approvalStageLabel: 'Pending Final Bill Approval (Stage 2 of 2)',
        status: 'Pending',
        reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
        reviewedAt: `${ts.date} ${ts.time}`,
        timeline: [...req.timeline, event],
      };
      notifTitle = `Discount Approved · ${req.requestId}`;
      notifMessage = `Discount verified for ${req.dealerOrSupplierName} (${formatPaiseINR(req.amountPaise)}). Now awaiting Final Bill Approval.`;
    } else if (
      req.details.kind === 'payment' &&
      req.details.paymentMode === 'Cheque' &&
      req.workflowStage === 'PENDING_PAYMENT_APPROVAL'
    ) {
      // Cheque Receipt Approved -> moves to Awaiting Clearance (does NOT reduce outstanding yet)
      const event: ApprovalTimelineEventRecord = {
        id: `tl-${Date.now()}`,
        action: 'Bill reviewed',
        user: reviewer.name,
        role: reviewer.roleLabel,
        date: ts.date,
        time: ts.time,
        remarks:
          remarks.trim() ||
          `Cheque receipt verified (${req.details.transactionReference}). Moved to Awaiting Clearance — official outstanding unchanged until cleared.`,
        outcome: 'neutral',
      };
      updatedReq = {
        ...req,
        workflowStage: 'AWAITING_CHEQUE_CLEARANCE',
        approvalStageLabel: 'Cheque · Awaiting Clearance',
        status: 'Pending',
        reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
        reviewedAt: `${ts.date} ${ts.time}`,
        details: { ...req.details, chequeStatus: 'Awaiting Clearance' },
        timeline: [...req.timeline, event],
      };
      notifTitle = `Cheque Sent for Clearing · ${req.requestId}`;
      notifMessage = `${req.dealerOrSupplierName} cheque (${formatPaiseINR(req.amountPaise)}) moved to Awaiting Clearance.`;
    } else if (req.workflowStage === 'AWAITING_CHEQUE_CLEARANCE') {
      return {
        ok: false,
        message: 'Use Mark Cheque Cleared or Mark Cheque Bounced for cheques awaiting clearance.',
      };
    } else {
      // Final approval for Bill, Non-Cheque Payment, PO, Supplier Payment, Expense, Return, CN, Stock Adj, Credit Limit
      const extraReviewEvents: ApprovalTimelineEventRecord[] =
        req.workflowStage === 'PENDING_BILL_APPROVAL'
          ? [
              {
                id: `tl-${Date.now()}-rev`,
                action: 'Bill reviewed',
                user: reviewer.name,
                role: reviewer.roleLabel,
                date: ts.date,
                time: ts.time,
                remarks: 'Taxable, GST & dealer balance verified.',
                outcome: 'positive',
              },
            ]
          : [];

      const approvedEvent: ApprovalTimelineEventRecord = {
        id: `tl-${Date.now()}-app`,
        action: 'Approved',
        user: reviewer.name,
        role: reviewer.roleLabel,
        date: ts.date,
        time: ts.time,
        remarks:
          remarks.trim() ||
          (req.category === 'Bill Approvals'
            ? `Final bill approved (${formatPaiseINR(req.amountPaise)}). Posted to mock approved sales & dealer outstanding.`
            : req.category === 'Payment Approvals'
            ? `Payment approved (${formatPaiseINR(req.amountPaise)}). Official dealer outstanding reduced.`
            : `Authorized & completed (${formatPaiseINR(req.amountPaise)}).`),
        outcome: 'positive',
      };

      updatedReq = {
        ...req,
        workflowStage: 'APPROVED',
        approvalStageLabel:
          req.category === 'Bill Approvals'
            ? 'Approved & Posted to Ledger'
            : req.category === 'Payment Approvals'
            ? 'Reconciled in Bank'
            : 'Approved',
        status: 'Approved',
        pendingHours: 0,
        reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
        reviewedAt: `${ts.date} ${ts.time}`,
        timeline: [...req.timeline, ...extraReviewEvents, approvedEvent],
      };

      notifTitle =
        req.category === 'Bill Approvals'
          ? `Bill Approved · ${req.requestId}`
          : req.category === 'Payment Approvals'
          ? `Payment Approved · ${req.requestId}`
          : `${req.requestTypeLabel} Approved · ${req.requestId}`;
      notifMessage = `${req.dealerOrSupplierName} · ${formatPaiseINR(req.amountPaise)} approved by ${reviewer.name}.`;
    }

    const newNotif: NotificationItem = {
      id: `nt-${Date.now()}`,
      title: notifTitle,
      message: notifMessage,
      timeLabel: 'Just now',
      href:
        req.submittedByAccountId.startsWith('acc-emp-')
          ? '/employee/submissions'
          : `/approvals?requestId=${req.requestId}`,
      requestId: req.requestId,
      unread: true,
      audience: req.submittedByAccountId.startsWith('acc-emp-')
        ? req.submittedByAccountId
        : 'admin',
    };

    const dealerActEntry: DealerActivityLog | null =
      req.dealerOrSupplierId ||
      state.dealers.some((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())
        ? {
            id: `dact-${Date.now()}`,
            dealerId:
              req.dealerOrSupplierId ??
              state.dealers.find((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())?.id ??
              '',
            date: ts.date,
            time: ts.time,
            actor: reviewer.name,
            role: reviewer.roleLabel,
            action: `${req.requestTypeLabel} Updated`,
            detail: `${req.requestId}: ${newNotif.message}`,
          }
        : null;

    set((s) => ({
      approvalRequests: s.approvalRequests.map((r) => (r.id === id ? updatedReq : r)),
      notifications: [newNotif, ...s.notifications],
      dealerActivities: dealerActEntry ? [dealerActEntry, ...s.dealerActivities] : s.dealerActivities,
    }));

    return { ok: true, message: notifMessage };
  },

  clearChequeRequest: (id, remarks = '') => {
    const state = get();
    const req = state.approvalRequests.find((r) => r.id === id);
    if (!req || req.details.kind !== 'payment' || req.details.paymentMode !== 'Cheque') {
      return { ok: false, message: 'Valid cheque payment record required.' };
    }
    if (req.status === 'Approved' || req.details.chequeStatus === 'Cleared') {
      return { ok: false, message: `Cheque ${req.requestId} is already cleared.` };
    }

    const reviewer = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const clearedEvent: ApprovalTimelineEventRecord = {
      id: `tl-${Date.now()}-clr`,
      action: 'Approved',
      user: reviewer.name,
      role: reviewer.roleLabel,
      date: ts.date,
      time: ts.time,
      remarks:
        remarks.trim() ||
        `Cheque #${req.details.transactionReference} cleared. Official dealer outstanding reduced by ${formatPaiseINR(req.amountPaise)}.`,
      outcome: 'positive',
    };

    const updatedReq: ApprovalRequestRecord = {
      ...req,
      workflowStage: 'APPROVED',
      approvalStageLabel: 'Cheque Cleared & Reconciled',
      status: 'Approved',
      pendingHours: 0,
      reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
      reviewedAt: `${ts.date} ${ts.time}`,
      details: { ...req.details, chequeStatus: 'Cleared' },
      timeline: [...req.timeline, clearedEvent],
    };

    const newNotif: NotificationItem = {
      id: `nt-${Date.now()}`,
      title: `Cheque Cleared · ${req.requestId}`,
      message: `${req.dealerOrSupplierName} cheque (${formatPaiseINR(req.amountPaise)}) cleared; official outstanding updated.`,
      timeLabel: 'Just now',
      href: req.submittedByAccountId.startsWith('acc-emp-')
        ? '/employee/submissions'
        : `/approvals?requestId=${req.requestId}`,
      requestId: req.requestId,
      unread: true,
      audience: req.submittedByAccountId.startsWith('acc-emp-')
        ? req.submittedByAccountId
        : 'admin',
    };

    const dealerActEntry: DealerActivityLog | null =
      req.dealerOrSupplierId ||
      state.dealers.some((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())
        ? {
            id: `dact-${Date.now()}`,
            dealerId:
              req.dealerOrSupplierId ??
              state.dealers.find((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())?.id ??
              '',
            date: ts.date,
            time: ts.time,
            actor: reviewer.name,
            role: reviewer.roleLabel,
            action: `${req.requestTypeLabel} Updated`,
            detail: `${req.requestId}: ${newNotif.message}`,
          }
        : null;

    set((s) => ({
      approvalRequests: s.approvalRequests.map((r) => (r.id === id ? updatedReq : r)),
      notifications: [newNotif, ...s.notifications],
      dealerActivities: dealerActEntry ? [dealerActEntry, ...s.dealerActivities] : s.dealerActivities,
    }));

    return { ok: true, message: newNotif.message };
  },

  bounceChequeRequest: (id, reason) => {
    const state = get();
    const req = state.approvalRequests.find((r) => r.id === id);
    if (!req || req.details.kind !== 'payment' || req.details.paymentMode !== 'Cheque') {
      return { ok: false, message: 'Valid cheque payment record required.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'Bounce reason is required.' };
    }

    const reviewer = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const bounceEvent: ApprovalTimelineEventRecord = {
      id: `tl-${Date.now()}-bnc`,
      action: 'Rejected',
      user: reviewer.name,
      role: reviewer.roleLabel,
      date: ts.date,
      time: ts.time,
      remarks: `Cheque Bounced: ${reason.trim()}. Official outstanding unchanged.`,
      outcome: 'negative',
    };

    const updatedReq: ApprovalRequestRecord = {
      ...req,
      workflowStage: 'REJECTED',
      approvalStageLabel: 'Cheque Bounced — Reversed',
      status: 'Rejected',
      rejectionReasonCategory: 'Invalid supporting document',
      rejectionReason: `Cheque Bounced: ${reason.trim()}`,
      reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
      reviewedAt: `${ts.date} ${ts.time}`,
      details: { ...req.details, chequeStatus: 'Bounced' },
      timeline: [...req.timeline, bounceEvent],
    };

    const newNotif: NotificationItem = {
      id: `nt-${Date.now()}`,
      title: `Cheque Bounced · ${req.requestId}`,
      message: `${req.dealerOrSupplierName} cheque (${formatPaiseINR(req.amountPaise)}) bounced: ${reason.trim()}`,
      timeLabel: 'Just now',
      href: req.submittedByAccountId.startsWith('acc-emp-')
        ? '/employee/submissions'
        : `/approvals?requestId=${req.requestId}`,
      requestId: req.requestId,
      unread: true,
      audience: req.submittedByAccountId.startsWith('acc-emp-')
        ? req.submittedByAccountId
        : 'admin',
    };

    const dealerActEntry: DealerActivityLog | null =
      req.dealerOrSupplierId ||
      state.dealers.some((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())
        ? {
            id: `dact-${Date.now()}`,
            dealerId:
              req.dealerOrSupplierId ??
              state.dealers.find((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())?.id ??
              '',
            date: ts.date,
            time: ts.time,
            actor: reviewer.name,
            role: reviewer.roleLabel,
            action: `${req.requestTypeLabel} Updated`,
            detail: `${req.requestId}: ${newNotif.message}`,
          }
        : null;

    set((s) => ({
      approvalRequests: s.approvalRequests.map((r) => (r.id === id ? updatedReq : r)),
      notifications: [newNotif, ...s.notifications],
      dealerActivities: dealerActEntry ? [dealerActEntry, ...s.dealerActivities] : s.dealerActivities,
    }));

    return { ok: true, message: newNotif.message };
  },

  rejectApprovalRequest: (id, reasonCategory, explanation) => {
    const state = get();
    const req = state.approvalRequests.find((r) => r.id === id);
    if (!req) return { ok: false, message: 'Approval request not found.' };
    if (req.status === 'Approved' || req.workflowStage === 'APPROVED') {
      return { ok: false, message: `Approved request ${req.requestId} cannot be rejected.` };
    }

    const fullReason =
      explanation.trim().length > 0
        ? `${reasonCategory}: ${explanation.trim()}`
        : reasonCategory;

    if (!fullReason.trim()) {
      return { ok: false, message: 'A rejection reason is mandatory.' };
    }

    const reviewer = state.currentUser ?? DEMO_ACCOUNTS[0];
    if (reviewer.role === 'CA' || reviewer.role === 'SALES_EMPLOYEE') {
      return { ok: false, message: `${reviewer.roleLabel} cannot reject operational requests.` };
    }

    const ts = getDemoTimeStamp();
    const rejectEvent: ApprovalTimelineEventRecord = {
      id: `tl-${Date.now()}-rej`,
      action: 'Rejected',
      user: reviewer.name,
      role: reviewer.roleLabel,
      date: ts.date,
      time: ts.time,
      remarks: fullReason,
      outcome: 'negative',
    };

    const updatedReq: ApprovalRequestRecord = {
      ...req,
      workflowStage: 'REJECTED',
      approvalStageLabel: 'Rejected — Returned for Correction',
      status: 'Rejected',
      rejectionReasonCategory: reasonCategory,
      rejectionReason: fullReason,
      reviewedBy: `${reviewer.name} (${reviewer.roleLabel})`,
      reviewedAt: `${ts.date} ${ts.time}`,
      timeline: [...req.timeline, rejectEvent],
    };

    const newNotif: NotificationItem = {
      id: `nt-${Date.now()}`,
      title: `Request Rejected · ${req.requestId}`,
      message: `${req.dealerOrSupplierName} (${formatPaiseINR(req.amountPaise)}) rejected: ${fullReason}`,
      timeLabel: 'Just now',
      href: req.submittedByAccountId.startsWith('acc-emp-')
        ? '/employee/submissions'
        : `/approvals?requestId=${req.requestId}`,
      requestId: req.requestId,
      unread: true,
      audience: req.submittedByAccountId.startsWith('acc-emp-')
        ? req.submittedByAccountId
        : 'admin',
    };

    const dealerActEntry: DealerActivityLog | null =
      req.dealerOrSupplierId ||
      state.dealers.some((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())
        ? {
            id: `dact-${Date.now()}`,
            dealerId:
              req.dealerOrSupplierId ??
              state.dealers.find((d) => d.businessName.toLowerCase() === req.dealerOrSupplierName.toLowerCase())?.id ??
              '',
            date: ts.date,
            time: ts.time,
            actor: reviewer.name,
            role: reviewer.roleLabel,
            action: `${req.requestTypeLabel} Updated`,
            detail: `${req.requestId}: ${newNotif.message}`,
          }
        : null;

    set((s) => ({
      approvalRequests: s.approvalRequests.map((r) => (r.id === id ? updatedReq : r)),
      notifications: [newNotif, ...s.notifications],
      dealerActivities: dealerActEntry ? [dealerActEntry, ...s.dealerActivities] : s.dealerActivities,
    }));

    return { ok: true, message: `${req.requestId} rejected and submitter notified.` };
  },

  updateApprovalPolicy: (policyId, patch) => {
    set((s) => ({
      approvalPolicies: s.approvalPolicies.map((p) =>
        p.id === policyId ? { ...p, ...patch } : p
      ),
    }));
  },

  createSampleApprovalRequest: (kind) => {
    const state = get();
    const policies = state.approvalPolicies;
    const ts = getDemoTimeStamp();
    const seq = 300 + state.approvalRequests.length;

    let category: ApprovalRequestRecord['category'] = 'Purchase Orders';
    let requestId = `PO-${2050 + seq}`;
    let requestTypeLabel = 'Raw Material Purchase Order';
    let dealerOrSupplierName = 'Erode Organic Turmeric Hub';
    let amountPaise = 1800000; // ₹18,000 (below ₹25,000 default PO threshold!)
    let details: ApprovalRequestRecord['details'] = {
      kind: 'purchase_order',
      supplierName: dealerOrSupplierName,
      supplierCode: 'SUP-TN-002',
      items: [{ product: 'Raw Finger Turmeric', quantityLabel: '120 kg', ratePaise: 14286, taxPaise: 85714, totalPaise: 1800000 }],
      subtotalPaise: 1714286,
      taxPaise: 85714,
      totalAmountPaise: 1800000,
    };

    if (kind === 'expense') {
      category = 'Expense Approvals';
      requestId = `EXP-${900 + seq}`;
      requestTypeLabel = 'Field Freight Expense';
      dealerOrSupplierName = 'Telangana Cargo Logistics';
      amountPaise = 420000; // ₹4,200 (below ₹5,000 threshold)
      details = {
        kind: 'expense',
        expenseCategory: 'Local Tempo Delivery',
        billRefNo: `TCL-${seq}`,
        description: 'Same-day sample pack dispatch across Hyderabad West.',
        amountPaise,
      };
    } else if (kind === 'stock_adjustment') {
      category = 'Stock Adjustments';
      requestId = `SA-${110 + seq}`;
      requestTypeLabel = 'Cycle Count Adjustment';
      dealerOrSupplierName = 'Hyderabad Central FG';
      amountPaise = 520000;
      details = {
        kind: 'stock_adjustment',
        productName: 'Garam Masala 100g',
        skuCode: 'MSR-GM-100G',
        warehouse: 'Hyderabad Central FG',
        batchNo: 'GM-2612A',
        currentStockLabel: '800 Packets',
        requestedAdjustmentLabel: '-100 Packets (-10 kg)',
        adjustmentReason: 'Damaged seal QA quarantine batch.',
        impactValuePaise: amountPaise,
      };
    } else if (kind === 'credit_limit') {
      category = 'Credit Limit Changes';
      requestId = `CL-${90 + seq}`;
      requestTypeLabel = 'Credit Limit Revision';
      dealerOrSupplierName = 'Kukatpally Spice Mart';
      amountPaise = 9000000; // ₹90,000
      details = {
        kind: 'credit_limit',
        dealerId: 'dlr-a-3',
        dealerName: 'Kukatpally Spice Mart',
        existingCreditLimitPaise: 6000000,
        requestedCreditLimitPaise: 9000000,
        currentOutstandingPaise: 160000,
        reason: 'Festival stock build-up request.',
      };
    }

    const matchingPolicy = policies.find((p) => p.category === category);
    const autoApproved =
      matchingPolicy &&
      (!matchingPolicy.approvalRequired || amountPaise < matchingPolicy.thresholdPaise);

    const newRec: ApprovalRequestRecord = {
      id: `req-sim-${Date.now()}`,
      requestId,
      category,
      requestTypeLabel,
      submittedByAccountId: state.currentUser?.id ?? 'acc-admin',
      submittedByName: state.currentUser?.name ?? 'Meenakshi Verma',
      submittedByEmployeeId: state.currentUser?.employeeId ?? 'MSR-ADM-002',
      submittedByRole: state.currentUser?.roleLabel ?? 'Operations Admin',
      submissionDate: '2026-12-24',
      submissionTime: ts.time,
      pendingHours: autoApproved ? 0 : 1,
      dealerOrSupplierName,
      amountPaise,
      workflowStage: autoApproved ? 'APPROVED' : 'PENDING_OPERATIONAL_APPROVAL',
      approvalStageLabel: autoApproved
        ? `Auto-Approved (Below ${formatPaiseINR(matchingPolicy?.thresholdPaise ?? 0)} policy threshold)`
        : 'Pending Authorization',
      status: autoApproved ? 'Approved' : 'Pending',
      remarks: 'Demo request generated to verify configurable approval policies.',
      supportingDocs: [],
      details,
      timeline: [
        {
          id: `tl-sim-1-${Date.now()}`,
          action: 'Request submitted',
          user: state.currentUser?.name ?? 'Meenakshi Verma',
          role: state.currentUser?.roleLabel ?? 'Operations Admin',
          date: ts.date,
          time: ts.time,
          remarks: autoApproved
            ? 'Submitted and auto-approved per active policy settings.'
            : 'Submitted to Approval Centre queue.',
          outcome: autoApproved ? 'positive' : 'neutral',
        },
      ],
      versionHistory: [],
    };

    set((s) => ({
      approvalRequests: [newRec, ...s.approvalRequests],
    }));

    return newRec;
  },

  addProduct: (product) => {
    const state = get();
    if (state.products.some((item) => item.code.toLowerCase() === product.code.toLowerCase())) {
      return { ok: false, error: 'Duplicate product code.' };
    }
    set((s) => ({
      products: [...s.products, product],
      productActivities: [
        {
          id: `pa-${Date.now()}`,
          productId: product.id,
          date: '24/12/2026',
          time: 'Just now',
          actor: s.currentUser?.name ?? 'Demo Founder',
          action: 'Product created',
          detail: `${product.name} was added to the mock catalogue.`,
        },
        ...s.productActivities,
      ],
    }));
    return { ok: true };
  },

  updateProduct: (productId, patch) =>
    set((s) => ({
      products: s.products.map((product) =>
        product.id === productId
          ? { ...product, ...patch, updatedAt: '2026-12-24' }
          : product
      ),
    })),

  toggleProductStatus: (productId) =>
    set((s) => ({
      products: s.products.map((product) =>
        product.id === productId
          ? { ...product, status: product.status === 'Active' ? 'Inactive' : 'Active', updatedAt: '2026-12-24' }
          : product
      ),
    })),

  addSku: (sku) => {
    const state = get();
    if (
      state.skus.some(
        (item) =>
          item.code.toLowerCase() === sku.code.toLowerCase() ||
          item.barcode.toLowerCase() === sku.barcode.toLowerCase()
      )
    ) {
      return { ok: false, error: 'Duplicate SKU code or barcode.' };
    }
    set((s) => ({
      skus: [...s.skus, sku],
      productStock: [
        ...s.productStock,
        {
          id: `stk-${sku.id}`,
          skuId: sku.id,
          warehouse: 'Hyderabad Central Depot',
          batchNumber: `DRAFT-${String(s.skus.length + 1).padStart(4, '0')}`,
          manufacturingDate: '2026-12-24',
          expiryDate: '2027-12-24',
          physicalStock: 0,
          reservedStock: 0,
          quarantinedStock: 0,
          damagedStock: 0,
          reorderLevel: sku.reorderLevel,
        },
      ],
    }));
    return { ok: true };
  },

  updateSku: (skuId, patch) =>
    set((s) => ({
      skus: s.skus.map((sku) => (sku.id === skuId ? { ...sku, ...patch } : sku)),
    })),

  applyBulkSkuPriceUpdate: (skuIds, category, mode, amount, reason) => {
    const state = get();
    let changed = 0;
    const updatedSkus: SkuRecord[] = [];
    const history: PriceHistoryRecord[] = [];

    for (const sku of state.skus) {
      if (!skuIds.includes(sku.id)) {
        updatedSkus.push(sku);
        continue;
      }
      const categoryKey =
        category === 'MRP'
          ? 'mrpPaise'
          : category === 'Standard Selling Price'
          ? 'sellingPricePaise'
          : category === 'Super Stockist Price'
          ? 'superStockistPricePaise'
          : category === 'Distributor Price'
          ? 'distributorPricePaise'
          : 'retailerPricePaise';
      const previous = sku[categoryKey];
      let proposed =
        mode === 'percentage_increase'
          ? previous * (1 + amount / 100)
          : mode === 'percentage_decrease'
          ? previous * (1 - amount / 100)
          : mode === 'fixed_increase'
          ? previous + Math.round(amount * 100)
          : previous - Math.round(amount * 100);
      proposed = Math.max(0, Math.round(proposed));
      if (proposed === previous) {
        updatedSkus.push(sku);
        continue;
      }
      updatedSkus.push({ ...sku, [categoryKey]: proposed });
      history.push({
        id: `ph-${sku.id}-${Date.now()}-${changed}`,
        productId: sku.productId,
        skuId: sku.id,
        priceCategory: category,
        previousPaise: previous,
        newPaise: proposed,
        effectiveDate: '2026-12-24',
        updatedBy: state.currentUser?.name ?? 'Demo Founder',
        updatedAt: '24/12/2026',
        reason,
      });
      changed += 1;
    }

    set((s) => ({
      skus: updatedSkus,
      priceHistory: [...history, ...s.priceHistory],
    }));
    return changed;
  },

  addSalesOrder: (order) =>
    set((s) => ({ salesOrders: [order, ...s.salesOrders] })),

  convertOrderToInvoice: (orderId) => {
    const state = get();
    const order = state.salesOrders.find((item) => item.id === orderId);
    if (!order || order.convertedInvoiceId) return null;
    const invoiceId = `inv-${Date.now()}`;
    const lines = order.lines.map((line) => ({
      skuId: line.skuId,
      skuCode: line.skuCode,
      productName: line.productName,
      packSize: line.packSize,
      quantity: line.quantity - line.fulfilledQuantity,
      freeQuantity: 0,
      unit: line.unit,
      batchNumber: 'DEMO-BATCH',
      ratePaise: line.ratePaise,
      discountPct: 0,
      taxablePaise: line.taxablePaise,
      hsnCode: 'DEMO-HSN',
      gstRate: 5,
      cgstPaise: Math.round(line.taxablePaise * 0.025),
      sgstPaise: Math.round(line.taxablePaise * 0.025),
      igstPaise: 0,
      lineTotalPaise: Math.round(line.taxablePaise * 1.05),
    }));
    const invoice: InvoiceRecord = {
      id: invoiceId,
      invoiceNumber: `MSR-INV-2026-${String(state.invoices.length + 1).padStart(3, '0')}`,
      requestNumber: `REQ-2026-${String(state.invoices.length + 1).padStart(3, '0')}`,
      dealerId: order.dealerId,
      dealerName: order.dealerName,
      employeeName: order.employeeName,
      warehouse: order.warehouse,
      invoiceDate: '2026-12-24',
      dueDate: order.expectedDeliveryDate,
      status: 'Draft',
      salesOrderId: order.id,
      lines,
      subtotalPaise: order.subtotalPaise,
      discountPaise: order.discountPaise,
      taxablePaise: order.taxablePaise,
      cgstPaise: Math.round(order.taxablePaise * 0.025),
      sgstPaise: Math.round(order.taxablePaise * 0.025),
      igstPaise: 0,
      transportPaise: 0,
      packingPaise: 0,
      roundOffPaise: 0,
      totalPaise: Math.round(order.taxablePaise * 1.05),
      remarks: 'Converted from approved sales order.',
      postedLedger: false,
      stockDeducted: false,
    };
    set((s) => ({
      invoices: [invoice, ...s.invoices],
      salesOrders: s.salesOrders.map((item) =>
        item.id === orderId ? { ...item, convertedInvoiceId: invoiceId } : item
      ),
    }));
    return invoiceId;
  },

  cancelSalesOrder: (orderId, reason) =>
    set((s) => ({
      salesOrders: s.salesOrders.map((order) =>
        order.id === orderId ? { ...order, status: 'Cancelled', remarks: `${order.remarks} Cancelled: ${reason}` } : order
      ),
    })),

  addInvoice: (invoice) =>
    set((s) => ({ invoices: [invoice, ...s.invoices] })),

  submitInvoiceApproval: (invoiceId) =>
    set((s) => ({
      invoices: s.invoices.map((invoice) =>
        invoice.id === invoiceId
          ? { ...invoice, status: invoice.discountReason ? 'Pending Discount Approval' : 'Pending Bill Approval' }
          : invoice
      ),
    })),

  approveInvoice: (invoiceId) =>
    set((s) => ({
      invoices: s.invoices.map((invoice) =>
        invoice.id === invoiceId
          ? { ...invoice, status: 'Approved', postedLedger: true, stockDeducted: true }
          : invoice
      ),
    })),

  addPayment: (payment) =>
    set((s) => ({ payments: [payment, ...s.payments] })),

  approvePayment: (paymentId) =>
    set((s) => ({
      payments: s.payments.map((payment) =>
        payment.id === paymentId
          ? { ...payment, status: payment.method === 'Cheque' ? 'Awaiting Clearance' : 'Cleared', ledgerPosted: payment.method !== 'Cheque' }
          : payment
      ),
    })),

  addSalesReturn: (record) =>
    set((s) => ({ salesReturns: [record, ...s.salesReturns] })),

  approveSalesReturn: (returnId) =>
    set((s) => ({
      salesReturns: s.salesReturns.map((record) =>
        record.id === returnId ? { ...record, status: 'Approved', creditPosted: true } : record
      ),
    })),

  resetDemoData: () => {
    set({
      approvalRequests: INITIAL_APPROVAL_REQUESTS,
      approvalPolicies: INITIAL_APPROVAL_POLICIES,
      approvals: INITIAL_PENDING_APPROVALS,
      notifications: INITIAL_NOTIFICATIONS,
      employeeDraftsByAccount: buildInitialEmployeeDraftsMap(),
      dealers: INITIAL_DEALERS,
      dealerTransactions: INITIAL_DEALER_TRANSACTIONS,
      dealerActivities: INITIAL_DEALER_ACTIVITIES,
      products: INITIAL_PRODUCTS,
      skus: INITIAL_SKUS,
      productStock: INITIAL_STOCK,
      priceHistory: INITIAL_PRICE_HISTORY,
      futurePrices: INITIAL_FUTURE_PRICES,
      productActivities: INITIAL_PRODUCT_ACTIVITIES,
      salesOrders: INITIAL_SALES_ORDERS,
      invoices: INITIAL_INVOICES,
      payments: INITIAL_PAYMENTS,
      salesReturns: INITIAL_RETURNS,
      schemes: INITIAL_SCHEMES,
      warehouses: INITIAL_WAREHOUSES,
      stockMovements: INITIAL_STOCK_MOVEMENTS,
      suppliers: INITIAL_SUPPLIERS,
      purchases: INITIAL_PURCHASES,
      boms: INITIAL_BOMS,
      productionOrders: INITIAL_PRODUCTION_ORDERS,
      dispatches: INITIAL_DISPATCHES,
      expenses: INITIAL_EXPENSES,
      employees: INITIAL_EMPLOYEES,
      leaves: INITIAL_LEAVES,
      payroll: INITIAL_PAYROLL,
      journals: INITIAL_JOURNALS,
      gstFilings: INITIAL_GST_FILINGS,
      gstNotices: INITIAL_GST_NOTICES,
      auditRecords: INITIAL_AUDIT_RECORDS,
      documents: INITIAL_DOCUMENTS,
    });
  },

  addDealer: (input) => {
    const state = get();
    const actor = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const code = (input.dealerCode?.trim() || generateNextDealerCode(state.dealers)).toUpperCase();

    if (state.dealers.some((d) => d.dealerCode.toLowerCase() === code.toLowerCase())) {
      return { ok: false, error: `Duplicate Dealer ID "${code}" already exists.` };
    }
    if (
      input.gstStatus === 'Registered' &&
      input.gstin &&
      state.dealers.some(
        (d) => d.gstin && d.gstin.toLowerCase() === input.gstin!.trim().toLowerCase()
      )
    ) {
      return { ok: false, error: `Duplicate GSTIN "${input.gstin}" is already registered to another dealer.` };
    }
    if (
      wouldCreateCircularHierarchy(
        code,
        input.parentDistributorId ?? input.parentSuperStockistId,
        state.dealers
      )
    ) {
      return { ok: false, error: 'Circular distribution parent relationship detected.' };
    }

    const newDealer: DealerRecord = {
      ...input,
      id: `dlr-custom-${Date.now()}`,
      dealerCode: code,
    };

    const act: DealerActivityLog = {
      id: `dact-add-${Date.now()}`,
      dealerId: newDealer.id,
      date: ts.date,
      time: ts.time,
      actor: actor.name,
      role: actor.roleLabel,
      action: 'Dealer Registered',
      detail: `Created ${newDealer.businessName} (${newDealer.dealerCode}, ${newDealer.dealerType}) assigned to ${newDealer.assignedEmployeeName}.`,
    };

    set((s) => ({
      dealers: [newDealer, ...s.dealers],
      dealerActivities: [act, ...s.dealerActivities],
    }));

    return { ok: true, dealer: newDealer };
  },

  updateDealer: (dealerId, patch) => {
    const state = get();
    const existing = state.dealers.find((d) => d.id === dealerId);
    if (!existing) return { ok: false, error: 'Dealer not found.' };

    const proposedParent =
      patch.parentDistributorId !== undefined
        ? patch.parentDistributorId
        : patch.parentSuperStockistId !== undefined
        ? patch.parentSuperStockistId
        : existing.parentDistributorId ?? existing.parentSuperStockistId;

    if (wouldCreateCircularHierarchy(dealerId, proposedParent, state.dealers)) {
      return {
        ok: false,
        error: 'Cannot assign parent: this would create a circular distribution hierarchy.',
      };
    }

    if (
      patch.gstin &&
      state.dealers.some(
        (d) =>
          d.id !== dealerId &&
          d.gstin &&
          d.gstin.toLowerCase() === patch.gstin!.trim().toLowerCase()
      )
    ) {
      return { ok: false, error: `Duplicate GSTIN "${patch.gstin}" belongs to another dealer.` };
    }

    const actor = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const act: DealerActivityLog = {
      id: `dact-upd-${Date.now()}`,
      dealerId,
      date: ts.date,
      time: ts.time,
      actor: actor.name,
      role: actor.roleLabel,
      action: 'Dealer Profile Updated',
      detail: `Updated details for ${patch.businessName ?? existing.businessName}.`,
    };

    set((s) => ({
      dealers: s.dealers.map((d) => (d.id === dealerId ? { ...d, ...patch } : d)),
      dealerActivities: [act, ...s.dealerActivities],
    }));
    return { ok: true };
  },

  toggleDealerStatus: (dealerId) => {
    const state = get();
    const existing = state.dealers.find((d) => d.id === dealerId);
    if (!existing) return;

    const nextStatus = existing.status === 'Active' ? 'Inactive' : 'Active';
    const actor = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const act: DealerActivityLog = {
      id: `dact-stat-${Date.now()}`,
      dealerId,
      date: ts.date,
      time: ts.time,
      actor: actor.name,
      role: actor.roleLabel,
      action: nextStatus === 'Inactive' ? 'Dealer Deactivated' : 'Dealer Reactivated',
      detail: `Marked ${existing.businessName} as ${nextStatus} (historical ledger preserved).`,
    };

    set((s) => ({
      dealers: s.dealers.map((d) => (d.id === dealerId ? { ...d, status: nextStatus } : d)),
      dealerActivities: [act, ...s.dealerActivities],
    }));
  },

  submitCreditLimitChangeRequest: ({
    dealerId,
    proposedLimitPaise,
    currentOutstandingPaise,
    reason,
    docName,
  }) => {
    const state = get();
    const dealer = state.dealers.find((d) => d.id === dealerId);
    if (!dealer) return { ok: false, error: 'Dealer not found.' };
    if (!reason.trim()) return { ok: false, error: 'Reason for credit limit revision is required.' };

    const actor = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const seq = 90 + state.approvalRequests.length;
    const requestId = `CL-${String(seq).padStart(4, '0')}`;

    const newReq: ApprovalRequestRecord = {
      id: `req-cl-${Date.now()}`,
      requestId,
      category: 'Credit Limit Changes',
      requestTypeLabel: 'Credit Limit Revision',
      submittedByAccountId: actor.id,
      submittedByName: actor.name,
      submittedByEmployeeId: actor.employeeId,
      submittedByRole: actor.roleLabel,
      submissionDate: '2026-12-24',
      submissionTime: ts.time,
      pendingHours: 1,
      dealerOrSupplierId: dealer.id,
      dealerOrSupplierName: dealer.businessName,
      amountPaise: proposedLimitPaise,
      workflowStage: 'PENDING_OPERATIONAL_APPROVAL',
      approvalStageLabel: 'Pending Director Credit Approval',
      status: 'Pending',
      remarks: reason.trim(),
      supportingDocs: docName
        ? [
            {
              id: `doc-cl-${Date.now()}`,
              fileName: docName,
              docType: 'Credit Review Justification (Mock)',
              fileSize: '185 KB',
              uploadedAt: `${ts.date} ${ts.time}`,
              previewSummary: reason.trim(),
              referenceCode: requestId,
            },
          ]
        : [],
      details: {
        kind: 'credit_limit',
        dealerId: dealer.id,
        dealerName: dealer.businessName,
        existingCreditLimitPaise: dealer.creditLimitPaise,
        requestedCreditLimitPaise: proposedLimitPaise,
        currentOutstandingPaise,
        reason: reason.trim(),
      },
      timeline: [
        {
          id: `tl-cl-1-${Date.now()}`,
          action: 'Request submitted',
          user: actor.name,
          role: actor.roleLabel,
          date: ts.date,
          time: ts.time,
          remarks: `Requested limit change from ${formatPaiseINR(dealer.creditLimitPaise)} to ${formatPaiseINR(proposedLimitPaise)}. Existing limit remains unchanged until approved.`,
          outcome: 'neutral',
        },
      ],
      versionHistory: [],
    };

    const act: DealerActivityLog = {
      id: `dact-cl-${Date.now()}`,
      dealerId: dealer.id,
      date: ts.date,
      time: ts.time,
      actor: actor.name,
      role: actor.roleLabel,
      action: 'Credit Limit Requested',
      detail: `Submitted ${requestId}: Proposed ${formatPaiseINR(proposedLimitPaise)} (Current limit ${formatPaiseINR(dealer.creditLimitPaise)} preserved while pending).`,
    };

    const notif: NotificationItem = {
      id: `nt-cl-${Date.now()}`,
      title: `Credit Limit Request · ${requestId}`,
      message: `${actor.name} requested ${formatPaiseINR(proposedLimitPaise)} limit for ${dealer.businessName}.`,
      timeLabel: 'Just now',
      href: `/approvals?requestId=${requestId}`,
      requestId,
      unread: true,
      audience: 'admin',
    };

    set((s) => ({
      approvalRequests: [newReq, ...s.approvalRequests],
      dealerActivities: [act, ...s.dealerActivities],
      notifications: [notif, ...s.notifications],
    }));

    return { ok: true, requestId };
  },

  importDealersBatch: (newDealers) => {
    const state = get();
    const existingCodes = new Set(state.dealers.map((d) => d.dealerCode.toLowerCase()));
    const validToAdd = newDealers.filter(
      (d) => !existingCodes.has(d.dealerCode.toLowerCase())
    );
    if (validToAdd.length === 0) return 0;

    const actor = state.currentUser ?? DEMO_ACCOUNTS[0];
    const ts = getDemoTimeStamp();
    const logs: DealerActivityLog[] = validToAdd.map((d, i) => ({
      id: `dact-imp-${Date.now()}-${i}`,
      dealerId: d.id,
      date: ts.date,
      time: ts.time,
      actor: actor.name,
      role: actor.roleLabel,
      action: 'Dealer Imported',
      detail: `Imported ${d.businessName} (${d.dealerCode}) via bulk sheet.`,
    }));

    set((s) => ({
      dealers: [...validToAdd, ...s.dealers],
      dealerActivities: [...logs, ...s.dealerActivities],
    }));
    return validToAdd.length;
  },

  // =========================================================================
  // SYNCHRONIZED EMPLOYEE SUBMISSIONS -> CENTRALIZED APPROVAL REQUESTS
  // =========================================================================
  createEmployeeSubmission: (accountId, input) => {
    const state = get();
    const account =
      state.currentUser?.id === accountId ? state.currentUser : getDemoAccountById(accountId);
    const ts = getDemoTimeStamp();
    const amountPaise = toPaise(input.amount);
    const seq = 2663 + state.approvalRequests.length;

    if (input.saveAsDraft) {
      const newDraft: EmployeeTransactionEntry = {
        id: `emp-draft-${Date.now()}`,
        employeeAccountId: accountId,
        txnId: `INV-DRAFT-${seq}`,
        date: '2026-12-24',
        type: input.type,
        dealerId: input.dealerId,
        dealerName: input.dealerName,
        amount: input.amount,
        status: 'Draft',
        approvalStage: 'Saved Locally (Unsubmitted)',
        remarks: input.remarks,
        paymentMode: input.paymentMode,
        referenceNo: input.referenceNo,
        timeline: [
          {
            step: 'Created',
            actor: account.name,
            timestamp: `${ts.date} ${ts.time}`,
            note: 'Saved as draft',
            completed: true,
            state: 'current',
          },
          {
            step: 'Submitted',
            actor: 'Not Yet Submitted',
            timestamp: '—',
            completed: false,
            state: 'upcoming',
          },
          {
            step: 'Reviewed',
            actor: 'Pending',
            timestamp: '—',
            completed: false,
            state: 'upcoming',
          },
          {
            step: 'Approved',
            actor: 'Pending',
            timestamp: '—',
            completed: false,
            state: 'upcoming',
          },
        ],
      };

      set((s) => ({
        employeeDraftsByAccount: {
          ...s.employeeDraftsByAccount,
          [accountId]: [newDraft, ...(s.employeeDraftsByAccount[accountId] ?? [])],
        },
      }));
      return;
    }

    const isPayment = input.type === 'Payment Collection';
    const hasDiscount = (input.discountPct ?? 0) > 0 || input.type === 'Discount Request';
    const txnId = isPayment ? `PMT-${1101 + seq}` : `INV-${seq}`;

    const billPolicy = state.approvalPolicies.find((p) => p.category === 'Bill Approvals');
    const pmtPolicy = state.approvalPolicies.find((p) => p.category === 'Payment Approvals');
    const discPolicy = state.approvalPolicies.find((p) => p.category === 'Discount Approvals');

    const mappedPaymentMode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' =
      input.paymentMode === 'NEFT'
        ? 'Bank Transfer'
        : input.paymentMode ?? 'UPI';

    let category: ApprovalRequestRecord['category'] = isPayment
      ? 'Payment Approvals'
      : hasDiscount && (discPolicy?.approvalRequired ?? true)
      ? 'Discount Approvals'
      : 'Bill Approvals';

    const requiresApproval = isPayment
      ? (pmtPolicy?.approvalRequired ?? true) && amountPaise >= (pmtPolicy?.thresholdPaise ?? 0)
      : hasDiscount
      ? true
      : (billPolicy?.approvalRequired ?? true) && amountPaise >= (billPolicy?.thresholdPaise ?? 0);

    const workflowStage: ApprovalRequestRecord['workflowStage'] = !requiresApproval
      ? 'APPROVED'
      : isPayment
      ? 'PENDING_PAYMENT_APPROVAL'
      : hasDiscount && (discPolicy?.approvalRequired ?? true)
      ? 'PENDING_DISCOUNT_APPROVAL'
      : 'PENDING_BILL_APPROVAL';

    const approvalStageLabel = !requiresApproval
      ? 'Auto-Approved per Policy'
      : isPayment
      ? mappedPaymentMode === 'Cheque'
        ? 'Cheque · Pending Receipt Approval'
        : 'Pending Payment Approval'
      : hasDiscount
      ? 'Pending Discount Approval (Stage 1 of 2)'
      : 'Pending Final Bill Approval';

    const discountBps = Math.round((input.discountPct ?? 0) * 100);
    const calc = calculateInvoiceLinePaise(amountPaise, 1, discountBps, 0);

    const newReq: ApprovalRequestRecord = {
      id: `req-emp-${Date.now()}`,
      requestId: txnId,
      category,
      requestTypeLabel: isPayment
        ? `Customer Payment Collection (${mappedPaymentMode})`
        : hasDiscount
        ? 'Discounted Sales Invoice'
        : 'Sales Invoice',
      submittedByAccountId: accountId,
      submittedByName: account.name,
      submittedByEmployeeId: account.employeeId,
      submittedByRole: account.roleLabel,
      submissionDate: '2026-12-24',
      submissionTime: ts.time,
      pendingHours: requiresApproval ? 1 : 0,
      dealerOrSupplierId: input.dealerId,
      dealerOrSupplierName: input.dealerName,
      dealerMonthYearKey: '2026-12',
      amountPaise,
      workflowStage,
      approvalStageLabel,
      status: requiresApproval ? 'Pending' : 'Approved',
      remarks: input.remarks,
      supportingDocs: [
        {
          id: `doc-live-${Date.now()}`,
          fileName: isPayment ? `${txnId.toLowerCase()}-proof.jpg` : `${txnId.toLowerCase()}-slip.pdf`,
          docType: isPayment ? `${mappedPaymentMode} Proof (Mock)` : 'Order Summary',
          fileSize: '142 KB',
          uploadedAt: `${ts.date} ${ts.time}`,
          previewSummary: input.remarks || `${input.type} submitted by ${account.name}`,
          referenceCode: input.referenceNo || txnId,
        },
      ],
      details: isPayment
        ? {
            kind: 'payment',
            dealerId: input.dealerId,
            dealerName: input.dealerName,
            paymentMode: mappedPaymentMode,
            transactionReference: input.referenceNo || `REF-${seq}`,
            collectionDate: '2026-12-24',
            paymentAmountPaise: amountPaise,
            previousOutstandingPaise: 990000,
            chequeStatus: mappedPaymentMode === 'Cheque' ? 'Pending Approval' : undefined,
          }
        : {
            kind: 'bill',
            dealerId: input.dealerId,
            dealerName: input.dealerName,
            invoiceRequestNo: txnId,
            hasDiscountOverride: hasDiscount,
            discountType: hasDiscount ? 'Dealer Scheme' : undefined,
            discountReason: input.discountReason,
            discountPct: input.discountPct,
            originalAmountPaise: calc.grossPaise,
            discountPaise: calc.discountPaise,
            taxablePaise: calc.taxablePaise,
            gstPaise: calc.gstPaise,
            finalAmountPaise: amountPaise,
            lines: [
              {
                sku: 'MSR-CP-500G',
                productName: 'MSR Chilli Powder & Mixed Spices',
                quantity: 1,
                unit: 'Lot',
                originalRatePaise: amountPaise,
                requestedRatePaise: amountPaise,
                subtotalPaise: amountPaise,
                discountPct: input.discountPct ?? 0,
                discountPaise: calc.discountPaise,
                taxablePaise: amountPaise,
                gstPct: 5,
                gstPaise: Math.round(amountPaise * 500 / 10500),
                finalTotalPaise: amountPaise,
              },
            ],
          },
      timeline: [
        {
          id: `tl-c-${Date.now()}`,
          action: 'Request created',
          user: account.name,
          role: account.roleLabel,
          date: ts.date,
          time: ts.time,
          remarks: `Created by ${account.name}.`,
          outcome: 'neutral',
        },
        {
          id: `tl-s-${Date.now()}`,
          action: requiresApproval ? 'Request submitted' : 'Approved',
          user: account.name,
          role: account.roleLabel,
          date: ts.date,
          time: ts.time,
          remarks: requiresApproval
            ? 'Submitted to Approval Centre queue.'
            : 'Auto-approved based on configured policy.',
          outcome: requiresApproval ? 'neutral' : 'positive',
        },
      ],
      versionHistory: [],
    };

    const adminNotif: NotificationItem = {
      id: `nt-adm-${Date.now()}`,
      title: `New Approval Request · ${txnId}`,
      message: `${account.name} submitted ${input.type} (${formatPaiseINR(amountPaise)}) for ${input.dealerName}.`,
      timeLabel: 'Just now',
      href: `/approvals?requestId=${txnId}`,
      requestId: txnId,
      unread: true,
      audience: 'admin',
    };

    set((s) => ({
      approvalRequests: [newReq, ...s.approvalRequests],
      notifications: requiresApproval ? [adminNotif, ...s.notifications] : s.notifications,
    }));
  },

  updateEmployeeSubmission: (accountId, entryId, patch) => {
    const state = get();
    const account =
      state.currentUser?.id === accountId ? state.currentUser : getDemoAccountById(accountId);
    const ts = getDemoTimeStamp();
    const drafts = state.employeeDraftsByAccount[accountId] ?? [];
    const draftMatch = drafts.find((d) => d.id === entryId);

    // 1. Draft update or promotion to Approval Centre
    if (draftMatch) {
      if (patch.action === 'save_draft') {
        set((s) => ({
          employeeDraftsByAccount: {
            ...s.employeeDraftsByAccount,
            [accountId]: drafts.map((d) =>
              d.id === entryId
                ? {
                    ...d,
                    dealerId: patch.dealerId,
                    dealerName: patch.dealerName,
                    amount: patch.amount,
                    remarks: patch.remarks,
                  }
                : d
            ),
          },
        }));
        return;
      }

      // Promote Draft -> live ApprovalRequest
      set((s) => ({
        employeeDraftsByAccount: {
          ...s.employeeDraftsByAccount,
          [accountId]: drafts.filter((d) => d.id !== entryId),
        },
      }));
      get().createEmployeeSubmission(accountId, {
        type: draftMatch.type,
        dealerId: patch.dealerId,
        dealerName: patch.dealerName,
        amount: patch.amount,
        remarks: patch.remarks,
        paymentMode: patch.paymentMode,
        referenceNo: patch.referenceNo,
        saveAsDraft: false,
      });
      return;
    }

    // 2. Rejected record in Approval Centre -> Resubmit (preserving version history & prior rejection!)
    const targetReq = state.approvalRequests.find((r) => r.id === entryId);
    if (!targetReq || targetReq.status === 'Approved') return;

    const newAmountPaise = toPaise(patch.amount);
    const versionNum = targetReq.versionHistory.length + 1;
    const prevSnapshot = {
      version: versionNum,
      revisedAt: `${ts.date} ${ts.time}`,
      amountPaise: targetReq.amountPaise,
      remarks: targetReq.remarks,
      rejectionReason: targetReq.rejectionReason,
    };

    const nextStage: ApprovalRequestRecord['workflowStage'] =
      targetReq.category === 'Payment Approvals'
        ? 'PENDING_PAYMENT_APPROVAL'
        : targetReq.details.kind === 'bill' && targetReq.details.hasDiscountOverride
        ? 'PENDING_DISCOUNT_APPROVAL'
        : targetReq.category === 'Bill Approvals'
        ? 'PENDING_BILL_APPROVAL'
        : 'PENDING_OPERATIONAL_APPROVAL';

    const resubmitEvent: ApprovalTimelineEventRecord = {
      id: `tl-resub-${Date.now()}`,
      action: 'Resubmitted',
      user: account.name,
      role: account.roleLabel,
      date: ts.date,
      time: ts.time,
      remarks: `Corrected & resubmitted at ${formatPaiseINR(newAmountPaise)}: ${patch.remarks}`,
      outcome: 'neutral',
    };

    const updatedReq: ApprovalRequestRecord = {
      ...targetReq,
      dealerOrSupplierId: patch.dealerId,
      dealerOrSupplierName: patch.dealerName,
      amountPaise: newAmountPaise,
      remarks: patch.remarks,
      status: 'Resubmitted',
      workflowStage: nextStage,
      approvalStageLabel:
        nextStage === 'PENDING_DISCOUNT_APPROVAL'
          ? 'Resubmitted · Pending Discount Review'
          : nextStage === 'PENDING_PAYMENT_APPROVAL'
          ? 'Resubmitted · Pending Payment Verification'
          : 'Resubmitted · Pending Review',
      timeline: [...targetReq.timeline, resubmitEvent],
      versionHistory: [...targetReq.versionHistory, prevSnapshot],
      details:
        targetReq.details.kind === 'bill'
          ? {
              ...targetReq.details,
              dealerId: patch.dealerId,
              dealerName: patch.dealerName,
              finalAmountPaise: newAmountPaise,
            }
          : targetReq.details.kind === 'payment'
          ? {
              ...targetReq.details,
              dealerId: patch.dealerId,
              dealerName: patch.dealerName,
              paymentAmountPaise: newAmountPaise,
            }
          : targetReq.details,
    };

    const adminNotif: NotificationItem = {
      id: `nt-resub-${Date.now()}`,
      title: `Request Resubmitted · ${targetReq.requestId}`,
      message: `${account.name} revised and resubmitted ${targetReq.requestId} (${formatPaiseINR(newAmountPaise)}) for ${patch.dealerName}.`,
      timeLabel: 'Just now',
      href: `/approvals?requestId=${targetReq.requestId}`,
      requestId: targetReq.requestId,
      unread: true,
      audience: 'admin',
    };

    set((s) => ({
      approvalRequests: s.approvalRequests.map((r) => (r.id === entryId ? updatedReq : r)),
      notifications: [adminNotif, ...s.notifications],
    }));
  },
}));
