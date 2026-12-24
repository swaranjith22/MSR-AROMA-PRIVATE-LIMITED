export type DealerType =
  | 'Super Stockist'
  | 'Distributor'
  | 'Retailer'
  | 'Direct Customer';

export type DealerStatus = 'Active' | 'Inactive';

export type GstRegistrationStatus = 'Registered' | 'Unregistered' | 'Composition';

export type PricingCategory =
  | 'Tier-1 Super Stockist'
  | 'Tier-2 Wholesale Distributor'
  | 'Tier-3 Retail MRP-Linked'
  | 'Direct Factory Rate';

export interface DealerDocumentRecord {
  id: string;
  title: string;
  docKind: 'GST Certificate' | 'Business Registration' | 'Supporting Document';
  fileName: string;
  referenceNo: string;
  uploadedAt: string;
  previewNote: string;
}

export interface DealerActivityLog {
  id: string;
  dealerId: string;
  date: string; // DD/MM/YYYY
  time: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
}

export interface DealerRecord {
  id: string;
  dealerCode: string; // e.g. MSR-D0001
  businessName: string;
  tradeName: string;
  contactPerson: string;
  dealerType: DealerType;
  mobile: string;
  alternateMobile?: string;
  email: string;
  registrationDate: string; // YYYY-MM-DD
  gstStatus: GstRegistrationStatus;
  gstin?: string;
  pan?: string;
  status: DealerStatus;

  // Address
  billingAddress: string;
  shippingAddress: string;
  sameAsBilling: boolean;
  landmark?: string;
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  territory: string;

  // Distribution Hierarchy & Assignments
  parentSuperStockistId?: string;
  parentDistributorId?: string;
  assignedEmployeeAccountId: string;
  assignedEmployeeName: string;
  assignedManagerName: string;
  pricingCategory: PricingCategory;
  monthlySalesTargetPaise: number;

  // Financials (integer paise)
  openingBalancePaise: number; // Positive = Debit receivable, Negative = Credit advance
  openingBalanceDate: string; // YYYY-MM-DD
  creditLimitPaise: number;
  creditPeriodDays: number;
  paymentTerms: string;
  defaultPriceList: string;
  preferredPaymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  specialDiscountEligible: boolean;
  overdueDays: number;

  documents: DealerDocumentRecord[];
}

export type BaseDealerTxnKind =
  | 'INVOICE'
  | 'PAYMENT'
  | 'SALES_RETURN'
  | 'CREDIT_NOTE'
  | 'DEBIT_ADJUSTMENT'
  | 'CREDIT_ADJUSTMENT';

export interface DealerSkuLineMock {
  skuCode: string;
  productName:
    | 'Chilli Powder'
    | 'Haldi Powder'
    | 'Coriander Powder'
    | 'Jeera Powder'
    | 'Chicken Masala'
    | 'Mutton Masala'
    | 'Garam Masala';
  packSize: '50g' | '100g' | '200g' | '500g' | '1kg';
  quantityPurchased: number;
  quantityReturned: number;
  unitRatePaise: number;
  taxablePaise: number;
  discountPaise: number;
  gstPaise: number;
  lineTotalPaise: number;
}

export interface DealerLedgerSourceTxn {
  id: string;
  dealerId: string;
  txnNumber: string;
  date: string; // YYYY-MM-DD
  kind: BaseDealerTxnKind;
  description: string;
  referenceNo: string;
  amountPaise: number;
  employeeAccountId: string;
  employeeName: string;
  approvalStatus: 'Approved' | 'Pending' | 'Rejected';
  paymentStatus?: 'Paid' | 'Partially Paid' | 'Unpaid' | 'Overdue';
  paidTowardsInvoicePaise?: number;
  taxablePaise?: number;
  discountPaise?: number;
  gstPaise?: number;
  paymentMode?: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  chequeStatus?: 'Pending Approval' | 'Awaiting Clearance' | 'Cleared' | 'Bounced';
  linkedReturnId?: string; // Prevents double-counting Sales Return + corresponding Credit Note
  skuLines?: DealerSkuLineMock[];
}

export interface ComputedDealerFinancials {
  dealer: DealerRecord;
  effectiveCreditLimitPaise: number;
  openingBalancePaise: number;
  totalBilledPaise: number;
  totalPaidPaise: number;
  totalReturnsPaise: number;
  outstandingPaise: number; // Can be negative when advance/credit balance exists
  overdueAmountPaise: number;
  availableCreditPaise: number; // Negative when limit exceeded (not clamped!)
  exceededByPaise: number;
  creditUtilizationPct: number;
  creditHealthStatus: 'Normal' | 'Approaching Limit' | 'Limit Exceeded';
  pendingInvoicesPaise: number;
  pendingPaymentsPaise: number;
  lastPaymentDate?: string;
  lastTransactionDate?: string;
  transactions: DealerLedgerSourceTxn[];
  pendingTransactions: DealerLedgerSourceTxn[];
  pendingCreditLimitRequest?: {
    id: string;
    requestId: string;
    requestedLimitPaise: number;
    requestedBy: string;
    date: string;
  };
}

export interface AccountLedgerRow {
  id: string;
  date: string; // YYYY-MM-DD
  txnNumber: string;
  description: string;
  referenceNo: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  employeeName: string;
  kind: BaseDealerTxnKind | 'OPENING_BF';
  sourceTxn?: DealerLedgerSourceTxn;
}

export interface DealerSkuSummaryRow {
  skuCode: string;
  productName: string;
  packSize: '50g' | '100g' | '200g' | '500g' | '1kg';
  quantityPurchased: number;
  quantityReturned: number;
  netQuantity: number;
  avgSellingPricePaise: number;
  totalSalesValuePaise: number;
  lastPurchaseDate: string;
}
