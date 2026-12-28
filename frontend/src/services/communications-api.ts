import { apiClient } from './api-client';

export type CommunicationCategory =
  | 'PAYMENT_REMINDER'
  | 'INVOICE_SHARE'
  | 'RECEIPT_SHARE'
  | 'STATEMENT_SHARE'
  | 'GENERAL';

export interface ApiCommunicationTemplate {
  id: string;
  name: string;
  channel: string;
  category: CommunicationCategory;
  subject: string;
  body: string;
  active: boolean;
}

export interface ApiCommunicationLog {
  id: string;
  dealerId: string;
  templateId: string | null;
  channel: string;
  category: CommunicationCategory;
  recipientPhone: string;
  message: string;
  referenceType: string | null;
  referenceId: string | null;
  status: string;
  createdAt: string;
  waMeUrl?: string;
  dealer: {
    id: string;
    dealerCode: string;
    businessName: string;
    mobile: string | null;
  };
}

export const communicationsApi = {
  templates: () => apiClient.request<ApiCommunicationTemplate[]>('/communications/templates'),
  createTemplate: (input: { name: string; category: CommunicationCategory; subject?: string; body: string }) =>
    apiClient.request<ApiCommunicationTemplate>('/communications/templates', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateTemplate: (id: string, input: { name?: string; subject?: string; body?: string; active?: boolean }) =>
    apiClient.request<ApiCommunicationTemplate>(`/communications/templates/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  logs: (dealerId?: string) => {
    const qs = dealerId ? `?dealerId=${encodeURIComponent(dealerId)}` : '';
    return apiClient.request<ApiCommunicationLog[]>(`/communications/logs${qs}`);
  },
  createLog: (input: {
    dealerId: string;
    templateId?: string;
    category: CommunicationCategory;
    recipientPhone: string;
    message: string;
    referenceType?: string;
    referenceId?: string;
    status?: 'PREPARED' | 'LAUNCHED_WHATSAPP';
  }) =>
    apiClient.request<ApiCommunicationLog & { waMeUrl: string }>('/communications/logs', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};
