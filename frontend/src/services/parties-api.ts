import { apiClient, ApiPage } from './api-client';

export type ApiDealerType = 'SUPER_STOCKIST' | 'DISTRIBUTOR' | 'RETAILER' | 'DIRECT_CUSTOMER';
export type ApiOpeningBalanceDirection = 'DEBIT' | 'CREDIT';
export type ApiPriceChannel = 'SUPER_STOCKIST' | 'DISTRIBUTOR' | 'RETAILER' | 'DIRECT_CUSTOMER';

export interface ApiParty {
  id: string;
  companyId: string;
  dealerCode: string;
  businessName: string;
  assignedTo: string;
  contactPerson: string;
  mobile: string | null;
  alternateMobile: string | null;
  email: string | null;
  gstin: string | null;
  billingAddress: string;
  shippingAddress: string;
  state: string | null;
  district: string | null;
  city: string | null;
  pincode: string | null;
  territory: string | null;
  dealerType: ApiDealerType;
  parentPartyId: string | null;
  openingBalancePaise: string;
  openingBalanceDirection: ApiOpeningBalanceDirection;
  openingBalanceDate: string | null;
  creditLimitPaise: string;
  paymentTermsDays: number;
  pricingCategory: ApiPriceChannel;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  employee?: { id: string; name: string; employeeId: string | null };
  parentParty?: { id: string; dealerCode: string; businessName: string } | null;
}

export interface CreatePartyInput {
  businessName: string;
  contactPerson?: string;
  mobile?: string;
  alternateMobile?: string;
  email?: string;
  gstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
  state?: string;
  district?: string;
  city?: string;
  pincode?: string;
  territory?: string;
  dealerType?: ApiDealerType;
  assignedTo?: string;
  parentPartyId?: string;
  openingBalancePaise?: number;
  openingBalanceDirection?: ApiOpeningBalanceDirection;
  openingBalanceDate?: string;
  creditLimitPaise?: number;
  paymentTermsDays?: number;
  pricingCategory?: ApiPriceChannel;
}

export interface UpdatePartyInput {
  version: number;
  businessName?: string;
  contactPerson?: string;
  mobile?: string;
  alternateMobile?: string;
  email?: string;
  gstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
  state?: string;
  district?: string;
  city?: string;
  pincode?: string;
  territory?: string;
  dealerType?: ApiDealerType;
  assignedTo?: string;
  parentPartyId?: string;
  creditLimitPaise?: number;
  paymentTermsDays?: number;
  pricingCategory?: ApiPriceChannel;
  active?: boolean;
}

export const partiesApi = {
  search: (params: {
    page?: number;
    limit?: number;
    search?: string;
    state?: string;
    district?: string;
    territory?: string;
    assignedTo?: string;
    dealerType?: ApiDealerType;
    active?: boolean;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('limit', String(params.limit ?? 25));
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.state?.trim()) query.set('state', params.state.trim());
    if (params.district?.trim()) query.set('district', params.district.trim());
    if (params.territory?.trim()) query.set('territory', params.territory.trim());
    if (params.assignedTo?.trim()) query.set('assignedTo', params.assignedTo.trim());
    if (params.dealerType) query.set('dealerType', params.dealerType);
    if (params.active !== undefined) query.set('active', String(params.active));
    return apiClient.request<ApiPage<ApiParty>>(`/parties/search?${query.toString()}`);
  },
  list: () => apiClient.request<ApiParty[]>('/parties'),
  get: (id: string) => apiClient.request<ApiParty>(`/parties/${encodeURIComponent(id)}`),
  create: (input: CreatePartyInput) =>
    apiClient.request<ApiParty>('/parties', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: UpdatePartyInput) =>
    apiClient.request<ApiParty>(`/parties/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};
