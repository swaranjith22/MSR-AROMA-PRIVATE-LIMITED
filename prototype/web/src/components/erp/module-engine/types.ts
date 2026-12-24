import { ErpStatus } from '@/components/erp/status-badge';
import { UploadedFilePreviewItem } from '@/components/erp/file-upload-preview';
import { DemoRoleKey } from '@/data/mock-erp-data';

export type ModuleSlug =
  | 'products'
  | 'distribution'
  | 'invoices'
  | 'purchases'
  | 'inventory'
  | 'production'
  | 'payments'
  | 'accounting'
  | 'ca-portal'
  | 'expenses'
  | 'hr'
  | 'schemes'
  | 'returns'
  | 'dispatch'
  | 'approvals'
  | 'reports'
  | 'users'
  | 'company-settings'
  | 'audit-backups';

export interface ModuleHistoryEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  note: string;
}

export interface ModuleLineRow {
  id: string;
  itemLabel: string;
  codeOrHsn: string;
  qty: number;
  rate: number;
  taxOrPct: number;
  notes?: string;
}

export interface ModuleRecord {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD
  amount: number; // INR or primary numeric metric
  amountDisplay?: string; // Optional non-currency metric override (e.g. '96.2%')
  category: string;
  ownerOrParty: string;
  status: Extract<ErpStatus, 'draft' | 'submitted' | 'approved' | 'posted' | 'rejected'>;
  secondaryBadge?: ErpStatus;
  rejectionReason?: string;
  fields: Record<string, string | number | boolean>;
  lines?: ModuleLineRow[];
  attachments: UploadedFilePreviewItem[];
  history: ModuleHistoryEvent[];
}

export interface ModuleFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
}

export interface ModuleRolePermission {
  canView: boolean;
  approvedOnly?: boolean;
  canCreate: boolean;
  canEditDraft: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canPost?: boolean;
  canExport: boolean;
  scopeDescription: string;
}

export interface ModuleDefinition {
  slug: ModuleSlug;
  route: string;
  moduleBadge: string;
  name: string;
  singularName: string;
  description: string;
  codePrefix: string;
  hasLineItems?: boolean;
  lineSectionTitle?: string;
  lineRateLabel?: string;
  lineTaxLabel?: string;
  amountLabel: string;
  amountIsCurrency?: boolean;
  categoryOptions: string[];
  formFields: ModuleFieldDef[];
  exportFormats: string[];
  printTitle: string;
  extraNotes?: string;
  initialRecords: ModuleRecord[];
  getRolePermissions: (role: DemoRoleKey) => ModuleRolePermission;
}
