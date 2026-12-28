import { apiClient } from './api-client';

export interface ApiCompanyProfile {
  companyId: string;
  companyName: string;
  tradeName: string;
  tagline: string;
  logoUrl: string;
  gstin: string;
  pan: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  financialYear: string;
  invoicePrefix: string;
  receiptPrefix: string;
  creditNotePrefix: string;
  documentFooter: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankBranch: string;
  defaultPaymentTermsDays: number;
  defaultGstRateBasisPoints: number;
}

export interface ApiCompanySettings extends ApiCompanyProfile {
  id: string;
  maxDiscountBasisPoints: number;
  defaultWarehouseId: string | null;
  nextInvoiceSequence: number;
  nextReceiptSequence: number;
  version: number;
}

export interface ApiApprovalPolicy {
  id: string;
  category: string;
  policyLabel: string;
  description: string;
  required: boolean;
  thresholdPaise: string;
  approverRole: string;
  multiStage: boolean;
  version: number;
}

export const settingsApi = {
  profile: () => apiClient.request<ApiCompanyProfile>('/company-settings/profile'),
  get: () => apiClient.request<ApiCompanySettings>('/company-settings'),
  update: (input: Partial<Omit<ApiCompanySettings, 'id' | 'companyId' | 'version'>>) =>
    apiClient.request<ApiCompanySettings>('/company-settings', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  approvalPolicies: () => apiClient.request<ApiApprovalPolicy[]>('/approval-policies'),
  updateApprovalPolicy: (
    category: string,
    input: { version: number; required?: boolean; thresholdPaise?: string; approverRole?: string; multiStage?: boolean },
  ) =>
    apiClient.request<ApiApprovalPolicy>(`/approval-policies/${encodeURIComponent(category)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};
