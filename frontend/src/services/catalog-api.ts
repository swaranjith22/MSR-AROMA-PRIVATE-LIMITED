import { apiClient, ApiPage } from './api-client';
import { InventoryType } from '@/types/products';

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: InventoryType;
  active: boolean;
  version: number;
  categoryId: string | null;
  brandId: string | null;
}
export interface CatalogSku {
  id: string;
  productId: string;
  product: { name: string };
  code: string;
  barcode: string | null;
  packSize: string;
  unitId: string;
  packagingTypeId?: string | null;
  unitsPerCarton: number;
  mrpPaise: string;
  active: boolean;
  version: number;
}
export interface CatalogName { id: string; name: string; active: boolean; code?: string }

export interface CatalogTaxConfig {
  id: string;
  productId: string;
  hsnCode: string;
  classification: string;
  gstRate: string;
  cgstRate: string;
  sgstRate: string;
  igstRate: string;
  cessRate: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  verifiedAt: string | null;
  verifiedById: string | null;
  createdById: string;
}

export interface CatalogPriceHistoryEntry {
  id: string;
  previousPaise: string | null;
  newPaise: string;
  reason: string;
  changedAt: string;
  changedBy: { id: string; name: string; employeeId: string | null };
  sku: { id: string; code: string; packSize: string; product: { id: string; name: string; code: string } };
  priceList: { id: string; channel: string; taxInclusive: boolean; effectiveFrom: string; effectiveTo: string | null };
  minimumQuantity: string;
}

export const catalogApi = {
  products: (filters: { page: number; limit: number; search?: string; kind?: InventoryType; active?: boolean }) => {
    const query = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
    if (filters.search?.trim()) query.set('search', filters.search.trim());
    if (filters.kind) query.set('kind', filters.kind);
    if (filters.active !== undefined) query.set('active', String(filters.active));
    return apiClient.request<ApiPage<CatalogProduct>>(`/products?${query.toString()}`);
  },
  product: (id: string) => apiClient.request<CatalogProduct>(`/products/${encodeURIComponent(id)}`),
  productHistory: (id: string) => apiClient.request<Array<{ id: string; action: string; actorId: string | null; createdAt: string; newValues: unknown }>>(`/products/${encodeURIComponent(id)}/history`),
  skus: (productId?: string) => apiClient.request<CatalogSku[]>(productId ? `/products/${encodeURIComponent(productId)}/skus` : '/skus'),
  names: (path: 'categories' | 'brands' | 'units' | 'packaging-types') => apiClient.request<CatalogName[]>(`/${path}`),
  createName: (path: 'categories' | 'brands' | 'packaging-types', name: string) =>
    apiClient.request<CatalogName>(`/${path}`, { method: 'POST', body: JSON.stringify({ name }) }),
  createUnit: (name: string, code: string) =>
    apiClient.request<CatalogName>('/units', { method: 'POST', body: JSON.stringify({ name, code }) }),
  createProduct: (body: { name: string; kind: InventoryType; description: string; categoryId?: string; brandId?: string }) =>
    apiClient.request<CatalogProduct>('/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: string, body: { version: number; name?: string; description?: string; categoryId?: string; brandId?: string; active?: boolean }) =>
    apiClient.request<CatalogProduct>(`/products/${encodeURIComponent(id)}${body.active === undefined ? '' : '/status'}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createSku: (id: string, body: { unitId: string; packSize: string; unitsPerCarton: number; mrpPaise: number; barcode?: string; packagingTypeId?: string }) =>
    apiClient.request<CatalogSku>(`/products/${encodeURIComponent(id)}/skus`, { method: 'POST', body: JSON.stringify(body) }),
  updateSku: (id: string, body: { version: number; active?: boolean; mrpPaise?: number; barcode?: string }) =>
    apiClient.request<CatalogSku>(`/skus/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  setPrice: (body: { skuId: string; channel: string; minimumQuantity: string; pricePaise: number; effectiveFrom: string; taxInclusive: boolean; reason: string }) =>
    apiClient.request<{ id: string; pricePaise: string; previousPaise: string | null }>('/price-lists/items', { method: 'POST', body: JSON.stringify(body) }),
  priceHistory: (filter?: { skuId?: string; productId?: string }) => {
    const query = new URLSearchParams();
    if (filter?.skuId) query.set('skuId', filter.skuId);
    if (filter?.productId) query.set('productId', filter.productId);
    const qs = query.toString();
    return apiClient.request<CatalogPriceHistoryEntry[]>(`/price-lists/history${qs ? `?${qs}` : ''}`);
  },
  taxes: () => apiClient.request<CatalogTaxConfig[]>('/tax-configurations'),
  createTax: (body: {
    productId: string;
    hsnCode: string;
    classification: string;
    gstRate: string;
    cgstRate: string;
    sgstRate: string;
    igstRate: string;
    cessRate: string;
    effectiveFrom: string;
  }) => apiClient.request<CatalogTaxConfig>('/tax-configurations', { method: 'POST', body: JSON.stringify(body) }),
  verifyTax: (id: string) => apiClient.request<CatalogTaxConfig>(`/tax-configurations/${encodeURIComponent(id)}/verify`, { method: 'PATCH' }),
};
