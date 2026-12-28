import { apiClient, ApiPage } from './api-client';

export interface ApiDealer {
  id: string;
  dealerCode: string;
  businessName: string;
  pricingCategory: string;
}

export interface ApiInvoice {
  id: string;
  invoiceNumber: string;
  dealerId: string;
  dealer: { id: string; dealerCode: string; businessName: string };
  status: 'DRAFT' | 'PENDING_DISCOUNT_APPROVAL' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'VOIDED';
  taxablePaise: string;
  discountPaise: string;
  gstPaise: string;
  totalPaise: string;
  approvedAt: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    skuId: string;
    descriptionSnapshot: string;
    quantity: string;
    unitPricePaise: string;
    discountPaise: string;
    gstPaise: string;
    totalPaise: string;
  }>;
}

export interface ApiPayment {
  id: string;
  receiptNumber: string;
  dealerId: string;
  dealer: { id: string; dealerCode: string; businessName: string };
  method: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE';
  amountPaise: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'AWAITING_CLEARANCE' | 'REJECTED' | 'BOUNCED' | 'REVERSED';
  reference: string;
  collectedAt: string;
}

export interface ApiSalesReturn {
  id: string;
  creditNoteNumber: string;
  invoiceId: string;
  invoice: { id: string; invoiceNumber: string };
  dealerId: string;
  dealer: { id: string; dealerCode: string; businessName: string };
  reason: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'REVERSED';
  totalPaise: string;
  createdAt: string;
  items: Array<{
    id: string;
    skuId: string;
    sku: { code: string; product: { name: string } };
    quantity: string;
    batchNo: string;
    creditPaise: string;
    restock: boolean;
  }>;
}

export interface ApiOutstanding {
  id: string;
  dealerCode: string;
  businessName: string;
  outstandingPaise: string;
}

export interface ApiCustomerLedger {
  dealer: { id: string; dealerCode: string; businessName: string };
  entries: Array<{
    id: string;
    kind: string;
    sourceType: string;
    sourceId: string;
    debitPaise: string;
    creditPaise: string;
    description: string;
    createdAt: string;
    runningBalancePaise: string;
  }>;
  closingBalancePaise: string;
}

export interface ApiWarehouse {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export interface ApiStockBalance {
  id: string;
  skuId: string;
  warehouseId: string;
  batchNo: string;
  expiryDate: string | null;
  quantity: string;
  sku: { id: string; code: string; product: { name: string } };
  warehouse: { id: string; code: string; name: string };
}

export interface ApiStockMovement {
  id: string;
  kind: string;
  skuId: string;
  warehouseId: string;
  batchNo: string;
  expiryDate: string | null;
  quantity: string;
  referenceType: string;
  referenceId: string;
  note: string;
  createdAt: string;
  sku: { id: string; code: string; product: { name: string } };
  warehouse: { id: string; code: string; name: string };
}

export const commerceApi = {
  dealers: async () => (await apiClient.request<ApiPage<ApiDealer>>('/parties/search?active=true&limit=100')).data,
  invoices: (page = 1) => apiClient.request<ApiPage<ApiInvoice>>(`/invoices?page=${page}&limit=100`),
  payments: (page = 1) => apiClient.request<ApiPage<ApiPayment>>(`/payments?page=${page}&limit=100`),
  returns: (page = 1) => apiClient.request<ApiPage<ApiSalesReturn>>(`/returns?page=${page}&limit=100`),
  outstanding: () => apiClient.request<ApiOutstanding[]>('/outstanding'),
  ledger: (dealerId: string) => apiClient.request<ApiCustomerLedger>(`/parties/${encodeURIComponent(dealerId)}/ledger`),
  warehouses: () => apiClient.request<ApiWarehouse[]>('/warehouses'),
  stock: () => apiClient.request<ApiStockBalance[]>('/stock'),
  stockMovements: (page = 1) => apiClient.request<ApiPage<ApiStockMovement>>(`/stock/movements?page=${page}&limit=100`),
  createWarehouse: (input: { code: string; name: string }) => apiClient.request<ApiWarehouse>(
    '/warehouses',
    { method: 'POST', body: JSON.stringify(input) },
  ),
  openingStock: (input: {
    skuId: string;
    warehouseId: string;
    quantity: string;
    batchNo?: string;
    expiryDate?: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/opening', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  createInvoice: (input: {
    dealerId: string;
    idempotencyKey: string;
    items: Array<{ skuId: string; quantity: string; discountBasisPoints: number }>;
  }) => apiClient.request<ApiInvoice>('/invoices', { method: 'POST', body: JSON.stringify(input) }),
  approveDiscount: (id: string) => apiClient.request<{ status: string }>(
    `/invoices/${encodeURIComponent(id)}/discount/approve`,
    { method: 'POST' },
  ),
  approveInvoice: (id: string) => apiClient.request<{ status: string }>(
    `/invoices/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  ),
  createPayment: (input: {
    dealerId: string;
    method: ApiPayment['method'];
    amountPaise: string;
    collectedAt: string;
    reference?: string;
    idempotencyKey: string;
  }) => apiClient.request<ApiPayment>('/payments', { method: 'POST', body: JSON.stringify(input) }),
  approvePayment: (id: string) => apiClient.request<{ status: string }>(
    `/payments/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  ),
  rejectPayment: (id: string, reason: string) => apiClient.request<{ status: string }>(
    `/payments/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  ),
  clearCheque: (id: string) => apiClient.request<{ status: string }>(
    `/payments/${encodeURIComponent(id)}/clear`,
    { method: 'POST' },
  ),
  createSalesReturn: (input: {
    invoiceId: string;
    reason: string;
    items: Array<{ skuId: string; quantity: string; restock: boolean; batchNo?: string }>;
    idempotencyKey: string;
  }) => apiClient.request<ApiSalesReturn>('/returns', { method: 'POST', body: JSON.stringify(input) }),
  approveSalesReturn: (id: string) => apiClient.request<{ status: string; totalPaise: string }>(
    `/returns/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  ),
};
