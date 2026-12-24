import { CanonicalRole } from './auth';

export type RoleKey =
  | 'founder_admin'
  | 'general_manager'
  | 'sales_manager'
  | 'employee'
  | 'accountant'
  | 'stock_manager'
  | 'production_manager'
  | 'chartered_accountant'
  | 'dealer';

export interface RolePersona {
  key: RoleKey;
  canonicalRole: CanonicalRole;
  label: string;
  userName: string;
  initials: string;
  title: string;
  scopeSummary: string;
}

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'this_quarter'
  | 'financial_year'
  | 'custom';

export type EmployeeDatePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'financial_year'
  | 'all_time'
  | 'custom';

export interface DashboardFilters {
  datePreset: DatePreset;
  customFrom: string;
  customTo: string;
  state: string;
  district: string;
  employee: string;
  dealer: string;
  product: string;
  warehouse: string;
}

export interface PrimaryKpiMetric {
  id: 'revenue' | 'payments' | 'outstanding' | 'net_profit';
  label: string;
  value: number;
  deltaPct: number;
  comparisonLabel: string;
  overdueAmount?: number;
  trendPoints: number[];
  href: string;
}

export interface SecondaryMetricItem {
  id: string;
  label: string;
  valueDisplay: string;
  fullValueTooltip?: string;
  subtext: string;
  href: string;
}

export interface RevenueSeriesPoint {
  period: string;
  revenue: number;
  collections: number;
  expenses: number;
}

export interface ProductSalesPoint {
  product: string;
  skuCode: string;
  revenue: number;
  unitsKg: number;
  packets: number;
  sharePct: number;
}

export interface CollectionBreakdownPoint {
  bucket: 'Received' | 'Pending' | 'Overdue';
  amount: number;
  count: number;
  color: string;
}

export interface RegionalPerformanceRow {
  state: 'Telangana' | 'Andhra Pradesh' | 'Karnataka' | 'Other States';
  sales: number;
  payments: number;
  outstanding: number;
  overdueAmount: number;
  dealerCount: number;
}

export interface EmployeePerformanceRow {
  id: string;
  name: string;
  district: string;
  state: string;
  target: number;
  achieved: number;
  achievementPct: number;
}

export interface InventoryOverviewData {
  rawMaterialsValue: number;
  finishedGoodsValue: number;
  packagingValue: number;
  lowStockCount: number;
  nearExpiryCount: number;
  breakdown: { category: string; value: number; color: string }[];
  lowStockItems: {
    sku: string;
    name: string;
    warehouse: string;
    onHand: number;
    reorder: number;
    unit: 'kg' | 'packets';
    secondaryQtyLabel: string;
  }[];
  expiringBatches: {
    batchNo: string;
    product: string;
    warehouse: string;
    expiryDate: string;
    daysLeft: number;
  }[];
}

export type TransactionStatus = 'approved' | 'posted' | 'pending' | 'rejected' | 'overdue' | 'draft';

export interface RecentTransactionRow {
  id: string;
  txnId: string;
  date: string;
  dealer: string;
  state: string;
  district: string;
  type: 'Sales Invoice' | 'Payment Receipt' | 'Sales Return' | 'Credit Note' | 'Expense' | 'Purchase Bill';
  employee: string;
  product: string;
  warehouse: string;
  amount: number;
  status: TransactionStatus;
}

export interface PendingApprovalItem {
  id: string;
  refNo: string;
  category: 'Bills' | 'Payments' | 'Discounts' | 'Returns' | 'Credit Notes' | 'Expenses';
  partyOrEmployee: string;
  summary: string;
  amount: number;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface BusinessAlertItem {
  id: string;
  kind: 'overdue_payments' | 'low_stock' | 'expiring_products' | 'pending_approvals' | 'gst_deadlines';
  severity: 'danger' | 'warning' | 'info';
  title: string;
  detail: string;
  href: string;
  actionLabel: string;
  employeeId?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  href: string;
  requestId?: string;
  unread: boolean;
  audience: 'all' | 'admin' | string; // 'admin' or specific employee accountId
}

export interface DashboardPayload {
  primaryKpis: PrimaryKpiMetric[];
  secondaryMetrics: SecondaryMetricItem[];
  revenueSeries: {
    daily: RevenueSeriesPoint[];
    weekly: RevenueSeriesPoint[];
    monthly: RevenueSeriesPoint[];
  };
  productSales: ProductSalesPoint[];
  collectionOverview: CollectionBreakdownPoint[];
  regionalPerformance: RegionalPerformanceRow[];
  employeePerformance: EmployeePerformanceRow[];
  inventoryOverview: InventoryOverviewData;
  recentTransactions: RecentTransactionRow[];
}

/* ---------------- Employee Portal Types ---------------- */

export type EmployeeTxnType =
  | 'Sales Invoice'
  | 'Payment Collection'
  | 'Sales Return'
  | 'Discount Request';

export type EmployeeSubmissionStatus =
  | 'Draft'
  | 'Pending Discount Approval'
  | 'Pending Bill Approval'
  | 'Pending Payment Approval'
  | 'Approved'
  | 'Rejected';

export type ApprovalTimelineStepKey =
  | 'Created'
  | 'Submitted'
  | 'Reviewed'
  | 'Approved'
  | 'Rejected'
  | 'Resubmitted';

export interface ApprovalTimelineEvent {
  step: ApprovalTimelineStepKey;
  actor: string;
  timestamp: string;
  note?: string;
  completed: boolean;
  state: 'done' | 'current' | 'rejected' | 'upcoming';
}

export interface AssignedDealerRecord {
  id: string;
  employeeAccountId: string;
  name: string;
  code: string;
  tier: 'Super Stockist' | 'Distributor' | 'Retailer';
  city: string;
  district: string;
  state: string;
  phone: string;
  openingBalance: number;
  creditLimit: number;
  overdueDays: number;
}

export interface EmployeeTransactionEntry {
  id: string;
  employeeAccountId: string;
  txnId: string;
  date: string; // YYYY-MM-DD
  type: EmployeeTxnType;
  dealerId: string;
  dealerName: string;
  amount: number;
  status: EmployeeSubmissionStatus;
  approvalStage: string;
  rejectionReason?: string;
  remarks: string;
  paymentMode?: 'Cash' | 'UPI' | 'NEFT' | 'Cheque';
  referenceNo?: string;
  timeline: ApprovalTimelineEvent[];
}

export type SpicePackSize = '50g' | '100g' | '200g' | '500g' | '1kg';

export interface EmployeeSkuSaleRecord {
  id: string;
  employeeAccountId: string;
  date: string; // YYYY-MM-DD
  product:
    | 'Chilli Powder'
    | 'Haldi Powder'
    | 'Coriander Powder'
    | 'Jeera Powder'
    | 'Chicken Masala'
    | 'Mutton Masala'
    | 'Garam Masala';
  packSize: SpicePackSize;
  packetsSold: number;
  weightKg: number;
  salesAmount: number;
  returnsAmount: number;
  netSales: number;
}

export interface EmployeeMonthlyHistoryPoint {
  month: string;
  target: number;
  approvedSales: number;
  approvedCollections: number;
}

export interface EmployeeTargetSummary {
  monthlyTarget: number;
  approvedSales: number;
  achievementPct: number;
  remainingTarget: number;
  exceededAmount: number;
  totalWorkingDays: number;
  elapsedWorkingDays: number;
  remainingWorkingDays: number;
  requiredDailySales: number;
  previousMonthLabel: string;
  previousMonthTarget: number;
  previousMonthAchieved: number;
  previousMonthPct: number;
}
