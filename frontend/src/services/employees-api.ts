import { apiClient, ApiPage } from './api-client';
import { CanonicalRole } from '@/types/auth';

export interface ApiEmployeeMetrics {
  monthlyTargetPaise: string;
  approvedSalesPaise: string;
  pendingSalesPaise: string;
  approvedCollectionsPaise: string;
  pendingCollectionsPaise: string;
  dealerOutstandingPaise: string;
  assignedDealerCount: number;
  pendingSubmissionsCount: number;
  achievementPercent: number;
  yearMonth: string;
}

export interface ApiEmployee {
  id: string;
  companyId: string;
  employeeId: string | null;
  email: string;
  mobile: string | null;
  name: string;
  role: CanonicalRole;
  designation: string | null;
  department: string | null;
  branch: string | null;
  territory: string | null;
  reportingManagerId: string | null;
  reportingManager?: { id: string; name: string; employeeId: string | null } | null;
  joiningDate: string | null;
  active: boolean;
  status: 'Active' | 'Inactive';
  assignedDealerIds: string[];
  assignedTerritories: string[];
  metrics: ApiEmployeeMetrics;
  createdAt: string;
  updatedAt: string;
}

export interface ApiEmployeeDetail extends ApiEmployee {
  assignedDealers: Array<{
    id: string;
    dealerCode: string;
    businessName: string;
    dealerType: string;
    city: string | null;
    state: string | null;
    territory: string | null;
    creditLimitPaise: string;
    outstandingPaise: string;
    active: boolean;
  }>;
  recentInvoices: Array<{
    id: string;
    invoiceNumber: string;
    dealer: { id: string; dealerCode: string; businessName: string };
    status: string;
    totalPaise: string;
    createdAt: string;
  }>;
  recentPayments: Array<{
    id: string;
    receiptNumber: string;
    dealer: { id: string; dealerCode: string; businessName: string };
    method: string;
    status: string;
    amountPaise: string;
    collectedAt: string;
  }>;
  recentReturns: Array<{
    id: string;
    creditNoteNumber: string;
    dealer: { id: string; dealerCode: string; businessName: string };
    invoice: { id: string; invoiceNumber: string };
    status: string;
    totalPaise: string;
    createdAt: string;
  }>;
}

export interface ApiEmployeeMySummary {
  employee: ApiEmployeeDetail;
  kpis: {
    approvedSalesPaise: string;
    pendingBillsPaise: string;
    approvedCollectionsPaise: string;
    pendingCollectionsPaise: string;
    salesReturnsPaise: string;
    dealerOutstandingPaise: string;
    totalDealers: number;
    monthlyTargetPaise: string;
    monthlyAchievedPaise: string;
    achievementPercent: number;
  };
  skuPerformance: Array<{
    skuId: string;
    skuCode: string;
    productName: string;
    packSize: string;
    quantity: string;
    netSalesPaise: string;
  }>;
  submissions: Array<{
    id: string;
    number: string;
    type: 'INVOICE' | 'PAYMENT' | 'RETURN';
    dealerId: string;
    dealerName: string;
    amountPaise: string;
    status: string;
    rejectionReason: string | null;
    date: string;
  }>;
}

export const employeesApi = {
  list: (params?: { page?: number; limit?: number; search?: string; status?: 'active' | 'inactive'; yearMonth?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status) query.set('status', params.status);
    if (params?.yearMonth) query.set('yearMonth', params.yearMonth);
    const qs = query.toString();
    return apiClient.request<ApiPage<ApiEmployee>>(`/employees${qs ? `?${qs}` : ''}`);
  },
  get: (id: string, yearMonth?: string) => {
    const qs = yearMonth ? `?yearMonth=${encodeURIComponent(yearMonth)}` : '';
    return apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}${qs}`);
  },
  mySummary: (params?: { datePreset?: string; fromDate?: string; toDate?: string }) => {
    const query = new URLSearchParams();
    if (params?.datePreset) query.set('datePreset', params.datePreset);
    if (params?.fromDate) query.set('fromDate', params.fromDate);
    if (params?.toDate) query.set('toDate', params.toDate);
    const qs = query.toString();
    return apiClient.request<ApiEmployeeMySummary>(`/employees/me/summary${qs ? `?${qs}` : ''}`);
  },
  create: (input: {
    email: string;
    name: string;
    role: CanonicalRole;
    employeeId?: string;
    mobile?: string;
    designation?: string;
    department?: string;
    branch?: string;
    territory?: string;
    reportingManagerId?: string;
    joiningDate?: string;
    monthlyTargetPaise?: string;
    dealerIds?: string[];
  }) => apiClient.request<{ employee: ApiEmployeeDetail; initialPassword: string }>('/employees', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  update: (id: string, input: {
    name?: string;
    employeeId?: string;
    mobile?: string;
    designation?: string;
    department?: string;
    branch?: string;
    territory?: string;
    reportingManagerId?: string | null;
    joiningDate?: string | null;
    monthlyTargetPaise?: string;
    active?: boolean;
    dealerIds?: string[];
  }) => apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }),
  setTarget: (id: string, input: { monthlyTargetPaise: string; yearMonth?: string }) =>
    apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}/target`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  assignDealers: (id: string, input: { dealerIds: string[]; makePrimaryOwner?: boolean }) =>
    apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}/dealers`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  activate: (id: string) =>
    apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}/activate`, { method: 'PATCH' }),
  deactivate: (id: string) =>
    apiClient.request<ApiEmployeeDetail>(`/employees/${encodeURIComponent(id)}/deactivate`, { method: 'PATCH' }),
};
