export type SalesOrderStatus = 'Draft' | 'Pending Approval' | 'Confirmed' | 'Partially Fulfilled' | 'Fulfilled' | 'Cancelled';
export type InvoiceStatus = 'Draft' | 'Pending Discount Approval' | 'Pending Bill Approval' | 'Approved' | 'Rejected';
export type PaymentStatus = 'Pending Approval' | 'Awaiting Clearance' | 'Cleared' | 'Bounced';
export type ReturnStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
export type SchemeStatus = 'Active' | 'Expired' | 'Scheduled';

export interface SalesOrderLine {
  skuId: string;
  skuCode: string;
  productName: string;
  packSize: string;
  quantity: number;
  fulfilledQuantity: number;
  unit: string;
  ratePaise: number;
  taxablePaise: number;
}

export interface SalesOrderRecord {
  id: string;
  orderNumber: string;
  dealerId: string;
  dealerName: string;
  employeeName: string;
  warehouse: string;
  orderDate: string;
  expectedDeliveryDate: string;
  status: SalesOrderStatus;
  lines: SalesOrderLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  gstPaise: number;
  totalPaise: number;
  remarks: string;
  convertedInvoiceId?: string;
}

export interface InvoiceLine {
  skuId: string;
  skuCode: string;
  productName: string;
  packSize: string;
  quantity: number;
  freeQuantity: number;
  unit: string;
  batchNumber: string;
  ratePaise: number;
  discountPct: number;
  taxablePaise: number;
  hsnCode: string;
  gstRate: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  lineTotalPaise: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  requestNumber: string;
  dealerId: string;
  dealerName: string;
  employeeName: string;
  warehouse: string;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  salesOrderId?: string;
  lines: InvoiceLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  transportPaise: number;
  packingPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  discountReason?: string;
  remarks: string;
  postedLedger: boolean;
  stockDeducted: boolean;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  dealerId: string;
  dealerName: string;
  amountPaise: number;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  referenceNo: string;
  paymentDate: string;
  status: PaymentStatus;
  allocations: { invoiceId: string; amountPaise: number }[];
  notes: string;
  ledgerPosted: boolean;
  chequeNumber?: string;
  chequeDate?: string;
}

export interface SalesReturnRecord {
  id: string;
  creditNoteNumber: string;
  originalInvoiceId: string;
  dealerId: string;
  dealerName: string;
  skuId: string;
  skuCode: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  reason: 'Damaged goods' | 'Expired goods' | 'Wrong delivery' | 'Customer rejection';
  condition: 'Restock' | 'Quarantine';
  status: ReturnStatus;
  creditPaise: number;
  creditPosted: boolean;
  createdAt: string;
}

export interface SchemeRecord {
  id: string;
  name: string;
  type: 'Quantity Discount' | 'Percentage Discount' | 'Fixed Discount' | 'Buy X Get Y' | 'Festival Promotion';
  channel: 'Distributor' | 'Retailer' | 'All dealers';
  skuScope: 'All SKUs' | 'SKU-specific';
  startDate: string;
  endDate: string;
  status: SchemeStatus;
  minimumQuantity: number;
  minimumAmountPaise: number;
  discountPct: number;
  freeQuantity: number;
  usageCount: number;
}
