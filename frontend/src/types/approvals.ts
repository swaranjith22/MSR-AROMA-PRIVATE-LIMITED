import { CanonicalRole } from './auth';

export type ApprovalCategory =
  | 'Bill Approvals'
  | 'Payment Approvals'
  | 'Discount Approvals'
  | 'Purchase Orders'
  | 'Supplier Payments'
  | 'Expense Approvals'
  | 'Sales Returns'
  | 'Credit Notes'
  | 'Stock Adjustments'
  | 'Credit Limit Changes';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Resubmitted';

export type ApprovalWorkflowStage =
  | 'DRAFT'
  | 'PENDING_DISCOUNT_APPROVAL'
  | 'PENDING_BILL_APPROVAL'
  | 'PENDING_PAYMENT_APPROVAL'
  | 'AWAITING_CHEQUE_CLEARANCE'
  | 'PENDING_OPERATIONAL_APPROVAL'
  | 'APPROVED'
  | 'REJECTED';

export type PaymentMethodKind = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export type ChequeLifecycleStatus =
  | 'Pending Approval'
  | 'Awaiting Clearance'
  | 'Cleared'
  | 'Bounced';

export type DiscountTypeOption =
  | 'Cash Discount'
  | 'Festival Offer'
  | 'Dealer Scheme'
  | 'Quantity Discount'
  | 'Special Promotion'
  | 'Rate Adjustment'
  | 'Other';

export type RejectionReasonCategory =
  | 'Incorrect amount'
  | 'Missing proof'
  | 'Incorrect product details'
  | 'Unauthorized discount'
  | 'Duplicate transaction'
  | 'Incorrect dealer'
  | 'Invalid supporting document'
  | 'Other';

export type ApprovalTimelineAction =
  | 'Request created'
  | 'Request submitted'
  | 'Discount reviewed'
  | 'Bill reviewed'
  | 'Approved'
  | 'Rejected'
  | 'Resubmitted';

export interface ApprovalTimelineEventRecord {
  id: string;
  action: ApprovalTimelineAction;
  user: string;
  role: string;
  date: string; // DD/MM/YYYY
  time: string; // HH:MM AM/PM
  remarks: string;
  outcome?: 'positive' | 'negative' | 'neutral';
}

export interface RequestVersionSnapshot {
  version: number;
  revisedAt: string;
  amountPaise: number;
  remarks: string;
  rejectionReason?: string;
}

export interface SupportingDocumentMock {
  id: string;
  fileName: string;
  docType: string;
  fileSize: string;
  uploadedAt: string;
  previewSummary: string;
  referenceCode: string;
}

export interface InvoiceLineItemDetail {
  sku: string;
  productName: string;
  quantity: number;
  unit: string;
  originalRatePaise: number;
  requestedRatePaise: number;
  subtotalPaise: number;
  discountPct: number;
  discountPaise: number;
  taxablePaise: number;
  gstPct: number;
  gstPaise: number;
  finalTotalPaise: number;
}

export interface BillDetailsPayload {
  kind: 'bill';
  dealerId: string;
  dealerName: string;
  invoiceRequestNo: string;
  hasDiscountOverride: boolean;
  discountType?: DiscountTypeOption;
  discountReason?: string;
  discountPct?: number;
  originalAmountPaise: number;
  discountPaise: number;
  taxablePaise: number;
  gstPaise: number;
  finalAmountPaise: number;
  lines: InvoiceLineItemDetail[];
}

export interface PaymentDetailsPayload {
  kind: 'payment';
  dealerId: string;
  dealerName: string;
  paymentMode: PaymentMethodKind;
  transactionReference: string;
  collectionDate: string; // YYYY-MM-DD
  paymentAmountPaise: number;
  previousOutstandingPaise: number;
  chequeStatus?: ChequeLifecycleStatus;
  chequeBankName?: string;
  chequeDate?: string;
}

export interface PurchaseOrderDetailsPayload {
  kind: 'purchase_order';
  supplierName: string;
  supplierCode: string;
  items: { product: string; quantityLabel: string; ratePaise: number; taxPaise: number; totalPaise: number }[];
  subtotalPaise: number;
  taxPaise: number;
  totalAmountPaise: number;
}

export interface SupplierPaymentDetailsPayload {
  kind: 'supplier_payment';
  supplierName: string;
  previousPayablePaise: number;
  paymentMode: PaymentMethodKind;
  paymentReference: string;
  paymentAmountPaise: number;
}

export interface ExpenseDetailsPayload {
  kind: 'expense';
  expenseCategory: string;
  billRefNo: string;
  description: string;
  amountPaise: number;
}

export interface SalesReturnDetailsPayload {
  kind: 'sales_return';
  dealerId: string;
  dealerName: string;
  originalInvoiceNo: string;
  returnedProducts: { product: string; quantityLabel: string; condition: 'Saleable' | 'Damaged' | 'Expired'; amountPaise: number }[];
  returnReason: string;
  returnAmountPaise: number;
}

export interface CreditNoteDetailsPayload {
  kind: 'credit_note';
  dealerId: string;
  dealerName: string;
  relatedInvoiceNo: string;
  creditAmountPaise: number;
  reason: string;
}

export interface StockAdjustmentDetailsPayload {
  kind: 'stock_adjustment';
  productName: string;
  skuCode: string;
  warehouse: string;
  batchNo: string;
  currentStockLabel: string;
  requestedAdjustmentLabel: string;
  adjustmentReason: string;
  impactValuePaise: number;
}

export interface CreditLimitDetailsPayload {
  kind: 'credit_limit';
  dealerId: string;
  dealerName: string;
  existingCreditLimitPaise: number;
  requestedCreditLimitPaise: number;
  currentOutstandingPaise: number;
  reason: string;
}

export type ApprovalDetailsPayload =
  | BillDetailsPayload
  | PaymentDetailsPayload
  | PurchaseOrderDetailsPayload
  | SupplierPaymentDetailsPayload
  | ExpenseDetailsPayload
  | SalesReturnDetailsPayload
  | CreditNoteDetailsPayload
  | StockAdjustmentDetailsPayload
  | CreditLimitDetailsPayload;

export interface ApprovalRequestRecord {
  id: string;
  requestId: string; // e.g., INV-2660, PMT-1095, PO-2041
  category: ApprovalCategory;
  requestTypeLabel: string;
  submittedByAccountId: string;
  submittedByName: string;
  submittedByEmployeeId: string;
  submittedByRole: string;
  submissionDate: string; // YYYY-MM-DD
  submissionTime: string; // e.g., 11:14 AM
  pendingHours: number; // for Pending Duration filter & display
  dealerOrSupplierId?: string;
  dealerOrSupplierName: string;
  dealerMonthYearKey?: string; // e.g. '2026-12' for employee MTD ledger reconciliation
  amountPaise: number;
  workflowStage: ApprovalWorkflowStage;
  approvalStageLabel: string;
  status: ApprovalStatus;
  rejectionReasonCategory?: RejectionReasonCategory;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  remarks: string;
  supportingDocs: SupportingDocumentMock[];
  details: ApprovalDetailsPayload;
  timeline: ApprovalTimelineEventRecord[];
  versionHistory: RequestVersionSnapshot[];
}

export interface ApprovalPolicyRule {
  id: string;
  category: ApprovalCategory;
  policyLabel: string;
  description: string;
  approvalRequired: boolean;
  thresholdPaise: number; // 0 = all requests require approval
  approverRole: CanonicalRole;
  multiStageEnabled: boolean;
  multiStageNote: string;
}
