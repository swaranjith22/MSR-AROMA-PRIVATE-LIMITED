import { apiClient, ApiPage } from './api-client';
import { InventoryType } from '@/types/products';

export interface CatalogProduct { id: string; code: string; name: string; description: string; kind: InventoryType; active: boolean; version: number; categoryId: string | null; brandId: string | null }
export interface CatalogSku { id: string; productId: string; product: { name: string }; code: string; barcode: string | null; packSize: string; unitId: string; mrpPaise: string; active: boolean; version: number }
export interface CatalogName { id: string; name: string; active: boolean; code?: string }

export const catalogApi = {
  products: (filters: { page: number; limit: number; search?: string; kind?: InventoryType; active?: boolean }) => {
    const query = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
    if (filters.search?.trim()) query.set('search', filters.search.trim());
    if (filters.kind) query.set('kind', filters.kind);
    if (filters.active !== undefined) query.set('active', String(filters.active));
    return apiClient.request<ApiPage<CatalogProduct>>(`/products?${query.toString()}`);
  },
  skus: () => apiClient.request<CatalogSku[]>('/skus'),
  names: (path: 'categories' | 'brands' | 'units') => apiClient.request<CatalogName[]>(`/${path}`),
  createProduct: (body: { name: string; kind: InventoryType; description: string; categoryId?: string; brandId?: string }) => apiClient.request<CatalogProduct>('/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: string, body: { version: number; name?: string; active?: boolean }) => apiClient.request<CatalogProduct>(`/products/${encodeURIComponent(id)}${body.active === undefined ? '' : '/status'}`, { method: 'PATCH', body: JSON.stringify(body) }),
  createSku: (id: string, body: { unitId: string; packSize: string; unitsPerCarton: number; mrpPaise: number; barcode?: string }) => apiClient.request<CatalogSku>(`/products/${encodeURIComponent(id)}/skus`, { method: 'POST', body: JSON.stringify(body) }),
  updateSku: (id: string, body: { version: number; active?: boolean; mrpPaise?: number }) => apiClient.request<CatalogSku>(`/skus/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  setPrice: (body: { skuId: string; channel: string; minimumQuantity: string; pricePaise: number; effectiveFrom: string; taxInclusive: boolean; reason: string }) => apiClient.request('/price-lists/items', { method: 'POST', body: JSON.stringify(body) }),
};
