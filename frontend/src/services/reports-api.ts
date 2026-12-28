import { apiClient } from './api-client';

export type ApiReportType =
  | 'sales'
  | 'payments'
  | 'outstanding'
  | 'aging'
  | 'ledger'
  | 'product-sales'
  | 'sku-sales'
  | 'dealer-performance'
  | 'employee-performance'
  | 'returns'
  | 'inventory'
  | 'stock-movements'
  | 'discounts'
  | 'gst-sales';

export interface ApiReportResponse {
  type: ApiReportType;
  title: string;
  generatedAt: string;
  data: Array<Record<string, unknown>>;
  totals: Record<string, string | number>;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const reportsApi = {
  fetch: (
    type: ApiReportType,
    params?: {
      page?: number;
      limit?: number;
      fromDate?: string;
      toDate?: string;
      dealerId?: string;
      employeeId?: string;
      warehouseId?: string;
      productId?: string;
      search?: string;
    },
  ) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.fromDate) query.set('fromDate', params.fromDate);
    if (params?.toDate) query.set('toDate', params.toDate);
    if (params?.dealerId && params.dealerId !== 'ALL') query.set('dealerId', params.dealerId);
    if (params?.employeeId && params.employeeId !== 'ALL') query.set('employeeId', params.employeeId);
    if (params?.warehouseId && params.warehouseId !== 'ALL') query.set('warehouseId', params.warehouseId);
    if (params?.productId && params.productId !== 'ALL') query.set('productId', params.productId);
    if (params?.search?.trim()) query.set('search', params.search.trim());
    const qs = query.toString();
    return apiClient.request<ApiReportResponse>(`/reports/${encodeURIComponent(type)}${qs ? `?${qs}` : ''}`);
  },
};
