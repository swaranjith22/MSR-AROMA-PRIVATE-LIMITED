import { apiClient } from './api-client';

export interface ApiDashboardSummary {
  scope: {
    role: string;
    dealerCount: number;
    employeeCount: number;
    fromDate: string | null;
    toDate: string | null;
  };
  kpis: {
    dailySalesPaise: string;
    monthlySalesPaise: string;
    yearlySalesPaise: string;
    totalBilledPaise: string;
    approvedCollectionsPaise: string;
    outstandingBalancePaise: string;
    overdueBalancePaise: string;
    salesReturnsPaise: string;
    discountsGivenPaise: string;
    totalDealers: number;
    totalEmployees: number;
    inventoryQuantity: string;
    quarantinedQuantity: string;
    damagedQuantity: string;
    expiredQuantity: string;
    inventoryValuePaise: string;
    lowStockCount: number;
    nearExpiryCount: number;
    pendingApprovalsCount: number;
    pendingInvoicesCount: number;
    pendingPaymentsCount: number;
    pendingReturnsCount: number;
  };
  targetAchievement: {
    yearMonth: string;
    targetPaise: string;
    achievedPaise: string;
    achievementPercent: number;
  };
  revenueTrend: Array<{
    date: string;
    salesPaise: string;
    collectionsPaise: string;
    returnsPaise: string;
  }>;
  productPerformance: Array<{
    productId: string;
    productName: string;
    quantity: string;
    revenuePaise: string;
  }>;
  statePerformance: Array<{
    state: string;
    dealerCount: number;
    salesPaise: string;
    collectionsPaise: string;
    outstandingPaise: string;
  }>;
  employeePerformance: Array<{
    employeeId: string;
    employeeCode: string;
    name: string;
    territory: string;
    targetPaise: string;
    achievedPaise: string;
    collectionsPaise: string;
    achievementPercent: number;
  }>;
  pendingApprovals: Array<{
    id: string;
    entityType: string;
    entityId: string;
    stage: string;
    requestedAt: string;
  }>;
  recentTransactions: Array<{
    id: string;
    number: string;
    date: string;
    dealerName: string;
    type: 'INVOICE' | 'PAYMENT' | 'RETURN';
    amountPaise: string;
    status: string;
  }>;
  filterOptions: {
    states: string[];
    districts: string[];
    employees: Array<{ id: string; name: string }>;
    dealers: Array<{ id: string; name: string }>;
    products: Array<{ id: string; name: string }>;
    warehouses: Array<{ id: string; name: string }>;
  };
}

export const dashboardApi = {
  summary: (params: {
    datePreset?: string;
    fromDate?: string;
    toDate?: string;
    financialYear?: string;
    state?: string;
    district?: string;
    employeeId?: string;
    dealerId?: string;
    productId?: string;
    warehouseId?: string;
  }) => {
    const query = new URLSearchParams();
    if (params.datePreset) query.set('datePreset', params.datePreset);
    if (params.fromDate) query.set('fromDate', params.fromDate);
    if (params.toDate) query.set('toDate', params.toDate);
    if (params.financialYear) query.set('financialYear', params.financialYear);
    if (params.state && params.state !== 'All States') query.set('state', params.state);
    if (params.district && params.district !== 'All Districts') query.set('district', params.district);
    if (params.employeeId && params.employeeId !== 'ALL') query.set('employeeId', params.employeeId);
    if (params.dealerId && params.dealerId !== 'ALL') query.set('dealerId', params.dealerId);
    if (params.productId && params.productId !== 'ALL') query.set('productId', params.productId);
    if (params.warehouseId && params.warehouseId !== 'ALL') query.set('warehouseId', params.warehouseId);
    const qs = query.toString();
    return apiClient.request<ApiDashboardSummary>(`/dashboard/summary${qs ? `?${qs}` : ''}`);
  },
};
