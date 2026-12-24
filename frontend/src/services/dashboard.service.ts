import {
  BASE_EMPLOYEE_PERFORMANCE,
  BASE_INVENTORY_OVERVIEW,
  BASE_PRODUCT_SALES,
  BASE_RECENT_TRANSACTIONS,
  BASE_REGIONAL_PERFORMANCE,
  REVENUE_SERIES_DAILY,
  REVENUE_SERIES_MONTHLY,
  REVENUE_SERIES_WEEKLY,
} from '@/data/mock-dashboard-data';
import { DashboardFilters, DashboardPayload, DatePreset, RoleKey } from '@/types/erp';

const DATE_MULTIPLIERS: Record<DatePreset, { factor: number; label: string; deltaRevenue: number }> = {
  today: { factor: 0.08, label: 'vs yesterday', deltaRevenue: 11.4 },
  yesterday: { factor: 0.072, label: 'vs prior day', deltaRevenue: 4.8 },
  this_week: { factor: 0.25, label: 'vs last week', deltaRevenue: 14.2 },
  this_month: { factor: 1.0, label: 'vs Nov 2026', deltaRevenue: 12.5 },
  this_quarter: { factor: 2.74, label: 'vs Q2 FY26-27', deltaRevenue: 16.8 },
  financial_year: { factor: 7.58, label: 'vs FY 2025-26 YTD', deltaRevenue: 21.3 },
  custom: { factor: 0.68, label: 'vs prior period', deltaRevenue: 9.6 },
};

const STATE_SHARES: Record<string, number> = {
  'All States': 1,
  Telangana: 2140000 / 4860000,
  'Andhra Pradesh': 1380000 / 4860000,
  Karnataka: 860000 / 4860000,
  'Other States': 480000 / 4860000,
};

const ROLE_FACTORS: Record<RoleKey, number> = {
  founder_admin: 1,
  general_manager: 1,
  sales_manager: 0.72,
  employee: 0.21,
  accountant: 1,
  stock_manager: 1,
  production_manager: 1,
  chartered_accountant: 1,
  dealer: 0.14,
};

export function getDashboardDataSync(
  filters: DashboardFilters,
  role: RoleKey,
  financialYear: string
): DashboardPayload {
  const dateCfg = DATE_MULTIPLIERS[filters.datePreset] ?? DATE_MULTIPLIERS.this_month;
  const fyFactor = financialYear === 'FY 2025–26' ? 0.86 : 1;
  const stateFactor = STATE_SHARES[filters.state] ?? 1;
  const districtFactor = filters.district !== 'All Districts' ? 0.42 : 1;
  const employeeFactor = filters.employee !== 'All Employees' ? 0.26 : 1;
  const dealerFactor = filters.dealer !== 'All Dealers' ? 0.18 : 1;
  const productFactor = filters.product !== 'All Products' ? 0.22 : 1;
  const warehouseFactor = filters.warehouse !== 'All Warehouses' ? 0.48 : 1;
  const roleFactor = ROLE_FACTORS[role] ?? 1;

  const combinedFactor =
    dateCfg.factor *
    fyFactor *
    stateFactor *
    districtFactor *
    employeeFactor *
    dealerFactor *
    productFactor *
    warehouseFactor *
    roleFactor;

  const balanceFactor =
    fyFactor * stateFactor * districtFactor * employeeFactor * dealerFactor * roleFactor;

  const totalRevenue = Math.round(4860000 * combinedFactor);
  const paymentsReceived = Math.round(3540000 * combinedFactor);
  const outstandingBalance = Math.round(2340000 * balanceFactor);
  const totalPurchases = Math.round(2140000 * combinedFactor);
  const totalExpenses = Math.round(645000 * combinedFactor);
  const netProfit = Math.round(1325000 * combinedFactor);
  const salesReturns = Math.round(148000 * combinedFactor);
  const discountsGiven = Math.round(216000 * combinedFactor);
  const inventoryValue = Math.round(3420000 * warehouseFactor * productFactor);

  const productSales = BASE_PRODUCT_SALES.filter(
    (p) => filters.product === 'All Products' || p.product === filters.product
  ).map((p) => ({
    ...p,
    revenue: Math.round(p.revenue * combinedFactor),
    unitsKg: Math.max(12, Math.round(p.unitsKg * combinedFactor)),
    packets: Math.max(24, Math.round(p.packets * combinedFactor)),
  }));

  const regionalRows = BASE_REGIONAL_PERFORMANCE.filter(
    (r) => filters.state === 'All States' || r.state === filters.state
  ).map((r) => ({
    ...r,
    sales: Math.round(r.sales * dateCfg.factor * fyFactor * roleFactor * productFactor),
    payments: Math.round(r.payments * dateCfg.factor * fyFactor * roleFactor * productFactor),
    outstanding: Math.round(r.outstanding * fyFactor * roleFactor),
    overdueAmount: Math.round(r.overdueAmount * fyFactor * roleFactor),
    dealerCount: Math.max(1, Math.round(r.dealerCount * (role === 'employee' ? 0.28 : role === 'dealer' ? 0.02 : 1))),
  }));

  const employeePerf = BASE_EMPLOYEE_PERFORMANCE.filter((e) => {
    if (filters.state !== 'All States' && e.state !== filters.state) return false;
    if (filters.employee !== 'All Employees' && e.name !== filters.employee) return false;
    if (role === 'employee' && e.name !== 'Ramesh Kumar') return false;
    return true;
  }).map((e) => ({
    ...e,
    target: Math.round(e.target * dateCfg.factor * fyFactor),
    achieved: Math.round(e.achieved * dateCfg.factor * fyFactor),
  }));

  const scaleSeries = (arr: typeof REVENUE_SERIES_MONTHLY) =>
    arr.map((pt) => ({
      ...pt,
      revenue: Math.round(pt.revenue * fyFactor * stateFactor * districtFactor * employeeFactor * dealerFactor * productFactor * roleFactor),
      collections: Math.round(pt.collections * fyFactor * stateFactor * districtFactor * employeeFactor * dealerFactor * productFactor * roleFactor),
      expenses: Math.round(pt.expenses * fyFactor * stateFactor * districtFactor * roleFactor),
    }));

  const recentTransactions = BASE_RECENT_TRANSACTIONS.filter((t) => {
    if (filters.state !== 'All States' && t.state !== filters.state) return false;
    if (filters.district !== 'All Districts' && t.district !== filters.district) return false;
    if (filters.employee !== 'All Employees' && t.employee !== filters.employee) return false;
    if (filters.dealer !== 'All Dealers' && t.dealer !== filters.dealer) return false;
    if (filters.product !== 'All Products' && t.product !== filters.product) return false;
    if (filters.warehouse !== 'All Warehouses' && t.warehouse !== filters.warehouse) return false;
    if (role === 'chartered_accountant' && t.status !== 'approved' && t.status !== 'posted') return false;
    if (role === 'employee' && t.employee !== 'Ramesh Kumar') return false;
    if (role === 'dealer' && !t.dealer.includes('Agarwal')) return false;
    return true;
  });

  const receivedBucket = Math.round(3540000 * combinedFactor);
  const pendingBucket = Math.round(1420000 * balanceFactor);
  const overdueBucket = Math.round(920000 * balanceFactor);

  return {
    primaryKpis: [
      {
        id: 'revenue',
        label: 'Total Revenue',
        value: totalRevenue,
        deltaPct: dateCfg.deltaRevenue,
        comparisonLabel: dateCfg.label,
        trendPoints: [34, 38, 37, 41, 44, 43, 49],
        href: '/sales-invoices',
      },
      {
        id: 'payments',
        label: 'Payments Received',
        value: paymentsReceived,
        deltaPct: 9.8,
        comparisonLabel: 'Approved collections',
        trendPoints: [26, 29, 31, 30, 34, 33, 35],
        href: '/receive-payments',
      },
      {
        id: 'outstanding',
        label: 'Outstanding Balance',
        value: outstandingBalance,
        deltaPct: -4.2,
        overdueAmount: overdueBucket,
        comparisonLabel: `${formatCompactINR(overdueBucket)} overdue`,
        trendPoints: [28, 27, 26, 27, 25, 24, 23],
        href: '/outstanding',
      },
      {
        id: 'net_profit',
        label: 'Net Profit',
        value: netProfit,
        deltaPct: 14.6,
        comparisonLabel: '27.3% net margin',
        trendPoints: [9, 10, 11, 10, 12, 11, 13],
        href: '/accounting',
      },
    ],
    secondaryMetrics: [
      {
        id: 'purchases',
        label: 'Total Purchases',
        valueDisplay: formatCompactINR(totalPurchases),
        fullValueTooltip: `₹${new Intl.NumberFormat('en-IN').format(totalPurchases)}`,
        subtext: 'Whole spices & packaging',
        href: '/purchases',
      },
      {
        id: 'expenses',
        label: 'Total Expenses',
        valueDisplay: formatCompactINR(totalExpenses),
        fullValueTooltip: `₹${new Intl.NumberFormat('en-IN').format(totalExpenses)}`,
        subtext: 'Freight, BTL & operations',
        href: '/expenses',
      },
      {
        id: 'returns',
        label: 'Sales Returns',
        valueDisplay: formatCompactINR(salesReturns),
        fullValueTooltip: `₹${new Intl.NumberFormat('en-IN').format(salesReturns)}`,
        subtext: '3.0% of gross sales',
        href: '/sales-returns',
      },
      {
        id: 'discounts',
        label: 'Discounts Given',
        valueDisplay: formatCompactINR(discountsGiven),
        fullValueTooltip: `₹${new Intl.NumberFormat('en-IN').format(discountsGiven)}`,
        subtext: 'Slabs & approved overrides',
        href: '/schemes',
      },
      {
        id: 'dealers',
        label: 'Total Dealers',
        valueDisplay: String(regionalRows.reduce((acc, r) => acc + r.dealerCount, 0)),
        subtext: 'Active B2B network',
        href: '/dealers',
      },
      {
        id: 'employees',
        label: 'Active Employees',
        valueDisplay: role === 'employee' ? '1' : '46',
        subtext: 'Field, plant & finance',
        href: '/employees',
      },
      {
        id: 'delivered',
        label: 'Stock Delivered',
        valueDisplay: `${Math.max(120, Math.round(41850 * combinedFactor)).toLocaleString('en-IN')} kg`,
        fullValueTooltip: `${Math.max(120, Math.round(41850 * combinedFactor)).toLocaleString('en-IN')} kg (${Math.max(240, Math.round(83700 * combinedFactor)).toLocaleString('en-IN')} packets)`,
        subtext: `${Math.max(240, Math.round(83700 * combinedFactor)).toLocaleString('en-IN')} pkts dispatched`,
        href: '/dispatch',
      },
      {
        id: 'inv_value',
        label: 'Inventory Value',
        valueDisplay: formatCompactINR(inventoryValue),
        fullValueTooltip: `₹${new Intl.NumberFormat('en-IN').format(inventoryValue)}`,
        subtext: 'Across 4 warehouses',
        href: '/inventory',
      },
    ],
    revenueSeries: {
      daily: scaleSeries(REVENUE_SERIES_DAILY),
      weekly: scaleSeries(REVENUE_SERIES_WEEKLY),
      monthly: scaleSeries(REVENUE_SERIES_MONTHLY),
    },
    productSales,
    collectionOverview: [
      { bucket: 'Received', amount: receivedBucket, count: 64, color: '#065F46' },
      { bucket: 'Pending', amount: pendingBucket, count: 38, color: '#D4A853' },
      { bucket: 'Overdue', amount: overdueBucket, count: 14, color: '#DC2626' },
    ],
    regionalPerformance: regionalRows,
    employeePerformance: employeePerf,
    inventoryOverview: {
      ...BASE_INVENTORY_OVERVIEW,
      rawMaterialsValue: Math.round(BASE_INVENTORY_OVERVIEW.rawMaterialsValue * warehouseFactor),
      finishedGoodsValue: Math.round(BASE_INVENTORY_OVERVIEW.finishedGoodsValue * warehouseFactor),
      packagingValue: Math.round(BASE_INVENTORY_OVERVIEW.packagingValue * warehouseFactor),
      breakdown: BASE_INVENTORY_OVERVIEW.breakdown.map((b) => ({
        ...b,
        value: Math.round(b.value * warehouseFactor),
      })),
    },
    recentTransactions,
  };
}

function formatCompactINR(amount: number): string {
  if (Math.abs(amount) >= 10_000_000) return `₹ ${(amount / 10_000_000).toFixed(2)} Cr`;
  if (Math.abs(amount) >= 100_000) return `₹ ${(amount / 100_000).toFixed(2)} L`;
  return `₹ ${new Intl.NumberFormat('en-IN').format(amount)}`;
}
