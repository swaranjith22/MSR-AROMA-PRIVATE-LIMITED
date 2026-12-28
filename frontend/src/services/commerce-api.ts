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
  warehouseId: string | null;
  salesOrderId?: string | null;
  dueDate?: string | null;
  dealer: { id: string; dealerCode: string; businessName: string; paymentTermsDays?: number };
  status: 'DRAFT' | 'PENDING_DISCOUNT_APPROVAL' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'VOIDED';
  taxablePaise: string;
  discountPaise: string;
  gstPaise: string;
  totalPaise: string;
  rejectionReason?: string | null;
  reversalReason?: string | null;
  approvedAt: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    skuId: string;
    descriptionSnapshot: string;
    quantity: string;
    unitPricePaise: string;
    discountBasisPoints?: number;
    discountPaise: string;
    gstPaise: string;
    totalPaise: string;
  }>;
}

export interface ApiSalesOrder {
  id: string;
  orderNumber: string;
  dealerId: string;
  warehouseId: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'CANCELLED';
  expectedDeliveryDate: string | null;
  remarks: string;
  taxablePaise: string;
  discountPaise: string;
  gstPaise: string;
  totalPaise: string;
  createdAt: string;
  dealer: { id: string; dealerCode: string; businessName: string };
  warehouse: { id: string; code: string; name: string };
  items: Array<{
    id: string;
    skuId: string;
    lineNumber: number;
    descriptionSnapshot: string;
    quantity: string;
    fulfilledQuantity: string;
    unitPricePaise: string;
    discountBasisPoints: number;
    discountPaise: string;
    taxablePaise: string;
    gstPaise: string;
    totalPaise: string;
  }>;
  invoices?: Array<{ id: string; invoiceNumber: string; status: string; totalPaise: string }>;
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
  rejectionReason?: string | null;
  bouncedReason?: string | null;
  reversalReason?: string | null;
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
  rejectionReason?: string | null;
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

export interface ApiCreditNote {
  id: string;
  creditNoteNumber: string;
  dealerId: string;
  invoiceId: string;
  salesReturnId: string;
  status: 'ISSUED' | 'REVERSED';
  amountPaise: string;
  reason: string;
  issuedAt: string;
  dealer: { id: string; dealerCode: string; businessName: string };
  invoice: { id: string; invoiceNumber: string };
  salesReturn: { id: string; status: string; reason: string };
}

export interface ApiOutstanding {
  id: string;
  dealerCode: string;
  businessName: string;
  creditLimitPaise?: string;
  outstandingPaise: string;
  currentPaise?: string;
  bucket1To30Paise?: string;
  bucket31To60Paise?: string;
  bucket61To90Paise?: string;
  bucket90PlusPaise?: string;
  overduePaise?: string;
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
  address?: string;
  city?: string;
  state?: string;
  active: boolean;
  version: number;
}

export interface ApiStockBalance {
  id: string;
  skuId: string;
  warehouseId: string;
  batchNo: string;
  manufacturingDate?: string | null;
  expiryDate: string | null;
  quantity: string;
  quarantinedQuantity?: string;
  damagedQuantity?: string;
  expiredQuantity?: string;
  reorderLevel?: string;
  sku: { id: string; code: string; reorderLevel?: string; minimumStock?: string; product: { name: string } };
  warehouse: { id: string; code: string; name: string; active?: boolean };
}

export interface ApiStockMovement {
  id: string;
  kind: string;
  direction?: string;
  sourceBucket?: string;
  targetBucket?: string;
  skuId: string;
  warehouseId: string;
  toWarehouseId?: string | null;
  batchNo: string;
  manufacturingDate?: string | null;
  expiryDate: string | null;
  quantity: string;
  referenceType: string;
  referenceId: string;
  note: string;
  createdAt: string;
  sku: { id: string; code: string; product: { name: string } };
  warehouse: { id: string; code: string; name: string };
}

export interface ApiStockAlerts {
  lowStock: Array<{
    balanceId: string;
    skuId: string;
    skuCode: string;
    productName: string;
    warehouseCode: string;
    warehouseName: string;
    batchNo: string;
    availableQuantity: string;
    reorderLevel: string;
  }>;
  nearExpiry: Array<{
    balanceId: string;
    skuId: string;
    skuCode: string;
    productName: string;
    warehouseCode: string;
    batchNo: string;
    expiryDate: string;
    expired: boolean;
    availableQuantity: string;
  }>;
}

export const commerceApi = {
  dealers: async () => (await apiClient.request<ApiPage<ApiDealer>>('/parties/search?active=true&limit=100')).data,
  invoices: (page = 1, filters?: { dealerId?: string; status?: ApiInvoice['status']; search?: string; limit?: number }) => {
    const query = new URLSearchParams({ page: String(page), limit: String(filters?.limit ?? 50) });
    if (filters?.dealerId) query.set('dealerId', filters.dealerId);
    if (filters?.status) query.set('status', filters.status);
    if (filters?.search?.trim()) query.set('search', filters.search.trim());
    return apiClient.request<ApiPage<ApiInvoice>>(`/invoices?${query.toString()}`);
  },
  invoice: (id: string) => apiClient.request<ApiInvoice>(`/invoices/${encodeURIComponent(id)}`),
  payments: (page = 1, filters?: { dealerId?: string; status?: ApiPayment['status']; search?: string; limit?: number }) => {
    const query = new URLSearchParams({ page: String(page), limit: String(filters?.limit ?? 50) });
    if (filters?.dealerId) query.set('dealerId', filters.dealerId);
    if (filters?.status) query.set('status', filters.status);
    if (filters?.search?.trim()) query.set('search', filters.search.trim());
    return apiClient.request<ApiPage<ApiPayment>>(`/payments?${query.toString()}`);
  },
  returns: (page = 1, filters?: { dealerId?: string; status?: ApiSalesReturn['status']; search?: string }) => {
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    if (filters?.dealerId) query.set('dealerId', filters.dealerId);
    if (filters?.status) query.set('status', filters.status);
    if (filters?.search?.trim()) query.set('search', filters.search.trim());
    return apiClient.request<ApiPage<ApiSalesReturn>>(`/returns?${query.toString()}`);
  },
  creditNotes: (page = 1, dealerId?: string) => {
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    if (dealerId) query.set('dealerId', dealerId);
    return apiClient.request<ApiPage<ApiCreditNote>>(`/credit-notes?${query.toString()}`);
  },
  outstanding: () => apiClient.request<ApiOutstanding[]>('/outstanding'),
  ledger: (dealerId: string) => apiClient.request<ApiCustomerLedger>(`/parties/${encodeURIComponent(dealerId)}/ledger`),
  warehouses: () => apiClient.request<ApiWarehouse[]>('/warehouses'),
  createWarehouse: (input: { code: string; name: string; address?: string; city?: string; state?: string }) =>
    apiClient.request<ApiWarehouse>('/warehouses', { method: 'POST', body: JSON.stringify(input) }),
  updateWarehouse: (id: string, input: { version: number; name?: string; active?: boolean; address?: string; city?: string; state?: string }) =>
    apiClient.request<ApiWarehouse>(`/warehouses/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(input) }),
  stock: () => apiClient.request<ApiStockBalance[]>('/stock'),
  stockAlerts: () => apiClient.request<ApiStockAlerts>('/stock/alerts'),
  stockMovements: (page = 1) => apiClient.request<ApiPage<ApiStockMovement>>(`/stock/movements?page=${page}&limit=100`),
  openingStock: (input: {
    skuId: string;
    warehouseId: string;
    quantity: string;
    batchNo?: string;
    manufacturingDate?: string;
    expiryDate?: string;
    reorderLevel?: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/opening', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  stockInward: (input: {
    skuId: string;
    warehouseId: string;
    quantity: string;
    batchNo?: string;
    manufacturingDate?: string;
    expiryDate?: string;
    reorderLevel?: string;
    note?: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/inward', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  adjustStock: (input: {
    skuId: string;
    warehouseId: string;
    deltaType: 'INCREASE' | 'DECREASE';
    quantity: string;
    batchNo?: string;
    reason: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/adjust', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  transferStockStatus: (input: {
    skuId: string;
    warehouseId: string;
    batchNo?: string;
    sourceBucket: 'AVAILABLE' | 'QUARANTINED';
    targetBucket: 'AVAILABLE' | 'QUARANTINED' | 'DAMAGED' | 'EXPIRED';
    quantity: string;
    reason: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/status', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  transferWarehouse: (input: {
    skuId: string;
    fromWarehouseId: string;
    toWarehouseId: string;
    batchNo?: string;
    quantity: string;
    note?: string;
    idempotencyKey: string;
  }) => apiClient.request<{ id: string; duplicate: boolean }>('/stock/transfer', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  salesOrders: (page = 1, filters?: { status?: ApiSalesOrder['status']; search?: string; dealerId?: string }) => {
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    if (filters?.status) query.set('status', filters.status);
    if (filters?.dealerId) query.set('dealerId', filters.dealerId);
    if (filters?.search?.trim()) query.set('search', filters.search.trim());
    return apiClient.request<ApiPage<ApiSalesOrder>>(`/sales-orders?${query.toString()}`);
  },
  salesOrder: (id: string) => apiClient.request<ApiSalesOrder>(`/sales-orders/${encodeURIComponent(id)}`),
  createSalesOrder: (input: {
    dealerId: string;
    warehouseId?: string;
    expectedDeliveryDate?: string;
    remarks?: string;
    submit?: boolean;
    idempotencyKey: string;
    items: Array<{ skuId: string; quantity: string; discountBasisPoints: number }>;
  }) => apiClient.request<ApiSalesOrder>('/sales-orders', { method: 'POST', body: JSON.stringify(input) }),
  approveSalesOrder: (id: string) => apiClient.request<{ id: string; status: string }>(
    `/sales-orders/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  ),
  cancelSalesOrder: (id: string) => apiClient.request<{ id: string; status: string }>(
    `/sales-orders/${encodeURIComponent(id)}/cancel`,
    { method: 'POST' },
  ),
  convertSalesOrder: (id: string, input: {
    idempotencyKey: string;
    dueDate?: string;
    items?: Array<{ orderItemId: string; quantity: string; discountBasisPoints?: number }>;
  }) => apiClient.request<ApiInvoice>(`/sales-orders/${encodeURIComponent(id)}/convert`, {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  createInvoice: (input: {
    dealerId: string;
    warehouseId?: string;
    dueDate?: string;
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
  rejectInvoice: (id: string, reason: string) => apiClient.request<{ id: string; status: string }>(
    `/invoices/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  ),
  reverseInvoice: (id: string, reason: string) => apiClient.request<{ id: string; status: string }>(
    `/invoices/${encodeURIComponent(id)}/reverse`,
    { method: 'POST', body: JSON.stringify({ reason }) },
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
  bounceCheque: (id: string, reason: string) => apiClient.request<{ id: string; status: string }>(
    `/payments/${encodeURIComponent(id)}/bounce`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  ),
  reversePayment: (id: string, reason: string) => apiClient.request<{ id: string; status: string }>(
    `/payments/${encodeURIComponent(id)}/reverse`,
    { method: 'POST', body: JSON.stringify({ reason }) },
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
  rejectSalesReturn: (id: string, reason: string) => apiClient.request<{ id: string; status: string }>(
    `/returns/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  ),
};
