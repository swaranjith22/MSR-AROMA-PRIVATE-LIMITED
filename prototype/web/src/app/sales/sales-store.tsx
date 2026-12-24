'use client';

import * as React from 'react';
import { ErpStatus } from '@/components/erp/status-badge';
import { UploadedFilePreviewItem } from '@/components/erp/file-upload-preview';
import { DemoRoleKey } from '@/data/mock-erp-data';

export interface SalesLineItem {
  id: string;
  skuCode: string;
  productName: string;
  hsnCode: string;
  batchNo: string;
  qty: number;
  unitPrice: number;
  discountPct: number;
  sampleGstPct: number;
}

export interface SalesHistoryEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  note: string;
}

export interface DetailedSalesRecord {
  id: string;
  orderNo: string;
  invoiceNo: string;
  orderDate: string;
  expectedDispatchDate: string;
  customerId: string;
  customerName: string;
  customerGstin: string;
  channel: 'Super Stockist' | 'Distributor' | 'Retailer';
  territory: string;
  placeOfSupplyCode: string;
  placeOfSupplyName: string;
  warehouse: string;
  salesperson: string;
  creditLimit: number;
  currentOutstanding: number;
  status: Extract<ErpStatus, 'draft' | 'submitted' | 'approved' | 'posted' | 'rejected'>;
  paymentStatus: Extract<ErpStatus, 'paid' | 'partial' | 'overdue'>;
  rejectionReason?: string;
  notes?: string;
  lines: SalesLineItem[];
  attachments: UploadedFilePreviewItem[];
  history: SalesHistoryEvent[];
}

export interface SalesRoleCapabilities {
  canAccessModule: boolean;
  approvedOnly: boolean;
  scopeNote: string;
  canCreate: boolean;
  canEditDraft: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canPostInvoice: boolean;
  canExport: boolean;
  canInitiateCreditNote: boolean;
}

export function getSalesCapabilities(role: DemoRoleKey): SalesRoleCapabilities {
  switch (role) {
    case 'founder':
    case 'admin':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Company-wide access across all territories, drafts, approvals & posted invoices.',
        canCreate: true,
        canEditDraft: true,
        canSubmit: true,
        canApprove: true,
        canPostInvoice: true,
        canExport: true,
        canInitiateCreditNote: true,
      };
    case 'general_manager':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Oversight access: Read all orders, Approve commercial exceptions, and Export.',
        canCreate: false,
        canEditDraft: false,
        canSubmit: false,
        canApprove: true,
        canPostInvoice: false,
        canExport: true,
        canInitiateCreditNote: false,
      };
    case 'sales_manager':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Territory scope (Telangana & AP North): Create, edit drafts, approve discounts/orders, export.',
        canCreate: true,
        canEditDraft: true,
        canSubmit: true,
        canApprove: true,
        canPostInvoice: true,
        canExport: true,
        canInitiateCreditNote: false,
      };
    case 'sales_employee':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Own records only (Ramesh Kumar): Create & edit own drafts; approvals and bulk exports restricted.',
        canCreate: true,
        canEditDraft: true,
        canSubmit: true,
        canApprove: false,
        canPostInvoice: false,
        canExport: false,
        canInitiateCreditNote: false,
      };
    case 'accountant':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Finance review: Approve/post tax invoices, initiate credit notes & export GST registers.',
        canCreate: false,
        canEditDraft: false,
        canSubmit: false,
        canApprove: true,
        canPostInvoice: true,
        canExport: true,
        canInitiateCreditNote: true,
      };
    case 'stock_manager':
      return {
        canAccessModule: true,
        approvedOnly: true,
        scopeNote: 'Fulfilment read-only scope: View approved & posted orders for picking/dispatch.',
        canCreate: false,
        canEditDraft: false,
        canSubmit: false,
        canApprove: false,
        canPostInvoice: false,
        canExport: false,
        canInitiateCreditNote: false,
      };
    case 'production_manager':
      return {
        canAccessModule: false,
        approvedOnly: true,
        scopeNote: 'Production Managers do not have access to customer pricing, billing, or receivables.',
        canCreate: false,
        canEditDraft: false,
        canSubmit: false,
        canApprove: false,
        canPostInvoice: false,
        canExport: false,
        canInitiateCreditNote: false,
      };
    case 'chartered_accountant':
      return {
        canAccessModule: true,
        approvedOnly: true,
        scopeNote: 'Restricted CA Portal Isolation: Strictly Approved/Posted GST invoices only. Drafts hidden & edits blocked.',
        canCreate: false,
        canEditDraft: false,
        canSubmit: false,
        canApprove: false,
        canPostInvoice: false,
        canExport: true,
        canInitiateCreditNote: false,
      };
    case 'distributor':
      return {
        canAccessModule: true,
        approvedOnly: false,
        scopeNote: 'Partner Scope (Agarwal Distributors): Create & edit own draft orders; view own invoices & print PDFs.',
        canCreate: true,
        canEditDraft: true,
        canSubmit: true,
        canApprove: false,
        canPostInvoice: false,
        canExport: false,
        canInitiateCreditNote: false,
      };
  }
}

export function computeLineTotals(line: SalesLineItem) {
  const gross = line.qty * line.unitPrice;
  const discountAmt = (gross * line.discountPct) / 100;
  const taxable = gross - discountAmt;
  const gstAmt = (taxable * line.sampleGstPct) / 100;
  const total = taxable + gstAmt;
  return { gross, discountAmt, taxable, gstAmt, total };
}

export function computeOrderTotals(lines: SalesLineItem[], placeOfSupplyCode: string) {
  let subtotal = 0;
  let totalDiscount = 0;
  let taxableAmount = 0;
  let totalGst = 0;

  for (const line of lines) {
    const calc = computeLineTotals(line);
    subtotal += calc.gross;
    totalDiscount += calc.discountAmt;
    taxableAmount += calc.taxable;
    totalGst += calc.gstAmt;
  }

  const isIntraState = placeOfSupplyCode === '36'; // Telangana HQ demo
  const cgst = isIntraState ? totalGst / 2 : 0;
  const sgst = isIntraState ? totalGst / 2 : 0;
  const igst = isIntraState ? 0 : totalGst;
  const exactTotal = taxableAmount + totalGst;
  const grandTotal = Math.round(exactTotal);
  const roundOff = grandTotal - exactTotal;

  return {
    subtotal,
    totalDiscount,
    taxableAmount,
    cgst,
    sgst,
    igst,
    totalGst,
    roundOff,
    grandTotal,
    isIntraState,
  };
}

const INITIAL_DETAILED_SALES: DetailedSalesRecord[] = [
  {
    id: 'so-1',
    orderNo: 'SO-261058',
    invoiceNo: 'INV-2651',
    orderDate: '2026-12-24',
    expectedDispatchDate: '2026-12-24',
    customerId: 'p-dist-2',
    customerName: 'Prakash Enterprises',
    customerGstin: '36AAECP8821R1Z9',
    channel: 'Distributor',
    territory: 'Warangal',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ramesh Kumar',
    creditLimit: 350000,
    currentOutstanding: 61940,
    status: 'posted',
    paymentStatus: 'paid',
    notes: 'Priority festival restock for Warangal retail belt.',
    lines: [
      {
        id: 'l-101',
        skuCode: 'MSR-GM-100G',
        productName: 'MSR Royal Garam Masala 100g',
        hsnCode: '09109100',
        batchNo: 'GM-2612A',
        qty: 800,
        unitPrice: 68.5,
        discountPct: 2,
        sampleGstPct: 5,
      },
      {
        id: 'l-102',
        skuCode: 'MSR-TP-200G',
        productName: 'MSR Salem Turmeric Powder 200g',
        hsnCode: '09103030',
        batchNo: 'TP-2603C',
        qty: 400,
        unitPrice: 66.0,
        discountPct: 0,
        sampleGstPct: 5,
      },
    ],
    attachments: [
      {
        id: 'att-so1',
        name: 'Prakash_PO_Dec24.pdf',
        sizeLabel: '192 KB',
        kind: 'pdf',
        uploadedAt: '24/12/2026',
        note: 'Verified dealer indent',
      },
    ],
    history: [
      {
        id: 'h-1',
        timestamp: '24/12/2026, 09:40 AM',
        actor: 'Ramesh Kumar',
        role: 'Sales Employee',
        action: 'CREATED_DRAFT',
        note: 'Created SO-261058 via field beat.',
      },
      {
        id: 'h-2',
        timestamp: '24/12/2026, 10:15 AM',
        actor: 'Arjun Singh',
        role: 'Founder · Super Admin',
        action: 'POSTED_INVOICE',
        note: 'Posted INV-2651; stock_ledger OUT & JV-2612-084 committed atomically.',
      },
    ],
  },
  {
    id: 'so-2',
    orderNo: 'SO-261057',
    invoiceNo: 'INV-2650',
    orderDate: '2026-12-23',
    expectedDispatchDate: '2026-12-24',
    customerId: 'p-dist-1',
    customerName: 'Agarwal Distributors',
    customerGstin: '36AABCA7712P1Z4',
    channel: 'Distributor',
    territory: 'Hyderabad West',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ramesh Kumar',
    creditLimit: 400000,
    currentOutstanding: 182560,
    status: 'posted',
    paymentStatus: 'partial',
    notes: 'Regular weekly replenishment.',
    lines: [
      {
        id: 'l-201',
        skuCode: 'MSR-KM-500G',
        productName: 'MSR Kashmiri Mirch Powder 500g',
        hsnCode: '09042211',
        batchNo: 'KM-2611B',
        qty: 215,
        unitPrice: 282.0,
        discountPct: 1,
        sampleGstPct: 5,
      },
    ],
    attachments: [],
    history: [
      {
        id: 'h-21',
        timestamp: '23/12/2026, 02:10 PM',
        actor: 'Ramesh Kumar',
        role: 'Sales Employee',
        action: 'SUBMITTED',
        note: 'Submitted within credit terms.',
      },
      {
        id: 'h-22',
        timestamp: '23/12/2026, 03:05 PM',
        actor: 'Suresh Iyer',
        role: 'Accountant',
        action: 'POSTED_INVOICE',
        note: 'Posted INV-2650 and locked record.',
      },
    ],
  },
  {
    id: 'so-3',
    orderNo: 'SO-261056',
    invoiceNo: 'INV-2649',
    orderDate: '2026-12-22',
    expectedDispatchDate: '2026-12-23',
    customerId: 'p-ret-1',
    customerName: 'Shree Mahavir Stores',
    customerGstin: 'Unregistered / Composition',
    channel: 'Retailer',
    territory: 'Nizamabad',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Warangal Depot',
    salesperson: 'Priya K.',
    creditLimit: 75000,
    currentOutstanding: 27800,
    status: 'posted',
    paymentStatus: 'paid',
    lines: [
      {
        id: 'l-301',
        skuCode: 'MSR-CM-050G',
        productName: 'MSR Chicken Masala 50g',
        hsnCode: '09109100',
        batchNo: 'CM-2604A',
        qty: 810,
        unitPrice: 33.2,
        discountPct: 0,
        sampleGstPct: 5,
      },
    ],
    attachments: [],
    history: [
      {
        id: 'h-31',
        timestamp: '22/12/2026, 05:32 PM',
        actor: 'Ananya Nair',
        role: 'Sales Manager',
        action: 'POSTED_INVOICE',
        note: 'Direct retail order posted as INV-2649.',
      },
    ],
  },
  {
    id: 'so-4',
    orderNo: 'SO-261055',
    invoiceNo: '—',
    orderDate: '2026-12-21',
    expectedDispatchDate: '2026-12-25',
    customerId: 'p-ss-1',
    customerName: 'Kohinoor Super Stockist',
    customerGstin: '36AAACK1234L1Z2',
    channel: 'Super Stockist',
    territory: 'Telangana North',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ananya Nair',
    creditLimit: 800000,
    currentOutstanding: 318240,
    status: 'submitted',
    paymentStatus: 'overdue',
    notes: 'Requires approval: 8% promotional discount + 30-day overdue bill pending.',
    lines: [
      {
        id: 'l-401',
        skuCode: 'MSR-GM-100G',
        productName: 'MSR Royal Garam Masala 100g',
        hsnCode: '09109100',
        batchNo: 'GM-2612A',
        qty: 2400,
        unitPrice: 64.0,
        discountPct: 8,
        sampleGstPct: 5,
      },
    ],
    attachments: [
      {
        id: 'att-so4',
        name: 'Kohinoor_Festival_Commitment.pdf',
        sizeLabel: '240 KB',
        kind: 'pdf',
        uploadedAt: '21/12/2026',
        note: 'Cheque CL-809 submitted for clearance',
      },
    ],
    history: [
      {
        id: 'h-41',
        timestamp: '21/12/2026, 11:15 AM',
        actor: 'Ananya Nair',
        role: 'Sales Manager',
        action: 'SUBMITTED_FOR_APPROVAL',
        note: 'Discount 8% exceeds 6% standard policy; routed to Founder/Admin.',
      },
    ],
  },
  {
    id: 'so-5',
    orderNo: 'SO-261054',
    invoiceNo: '—',
    orderDate: '2026-12-20',
    expectedDispatchDate: '2026-12-25',
    customerId: 'p-ss-2',
    customerName: 'Deccan Spice Agencies',
    customerGstin: '37AABCD4411M1Z8',
    channel: 'Super Stockist',
    territory: 'Coastal Andhra',
    placeOfSupplyCode: '37',
    placeOfSupplyName: 'Andhra Pradesh (37 · IGST)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ananya Nair',
    creditLimit: 1000000,
    currentOutstanding: 195000,
    status: 'approved',
    paymentStatus: 'partial',
    notes: 'Inter-state IGST supply to Vijayawada hub. Ready for invoice posting & dispatch.',
    lines: [
      {
        id: 'l-501',
        skuCode: 'MSR-KM-500G',
        productName: 'MSR Kashmiri Mirch Powder 500g',
        hsnCode: '09042211',
        batchNo: 'KM-2611B',
        qty: 750,
        unitPrice: 265.0,
        discountPct: 0,
        sampleGstPct: 5,
      },
    ],
    attachments: [],
    history: [
      {
        id: 'h-51',
        timestamp: '20/12/2026, 04:00 PM',
        actor: 'Siddharth Rao',
        role: 'General Manager',
        action: 'APPROVED',
        note: 'Approved for inter-state dispatch.',
      },
    ],
  },
  {
    id: 'so-6',
    orderNo: 'SO-261053',
    invoiceNo: '—',
    orderDate: '2026-12-24',
    expectedDispatchDate: '2026-12-26',
    customerId: 'p-dist-1',
    customerName: 'Agarwal Distributors',
    customerGstin: '36AABCA7712P1Z4',
    channel: 'Distributor',
    territory: 'Hyderabad West',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ramesh Kumar',
    creditLimit: 400000,
    currentOutstanding: 182560,
    status: 'draft',
    paymentStatus: 'partial',
    notes: 'Draft order created by distributor / field rep — eligible for editing.',
    lines: [
      {
        id: 'l-601',
        skuCode: 'MSR-GM-100G',
        productName: 'MSR Royal Garam Masala 100g',
        hsnCode: '09109100',
        batchNo: 'GM-2612A',
        qty: 200,
        unitPrice: 68.5,
        discountPct: 3,
        sampleGstPct: 5,
      },
      {
        id: 'l-602',
        skuCode: 'MSR-CM-050G',
        productName: 'MSR Chicken Masala 50g',
        hsnCode: '09109100',
        batchNo: 'CM-2604A',
        qty: 300,
        unitPrice: 33.2,
        discountPct: 0,
        sampleGstPct: 5,
      },
    ],
    attachments: [],
    history: [
      {
        id: 'h-61',
        timestamp: '24/12/2026, 12:05 PM',
        actor: 'Ramesh Kumar',
        role: 'Sales Employee',
        action: 'CREATED_DRAFT',
        note: 'Saved draft for Agarwal Distributors weekend restock.',
      },
    ],
  },
  {
    id: 'so-7',
    orderNo: 'SO-261052',
    invoiceNo: '—',
    orderDate: '2026-12-19',
    expectedDispatchDate: '2026-12-22',
    customerId: 'p-ret-2',
    customerName: 'Balaji Super Market',
    customerGstin: '36AAFCB2210N1Z1',
    channel: 'Retailer',
    territory: 'Hyderabad Central',
    placeOfSupplyCode: '36',
    placeOfSupplyName: 'Telangana (36)',
    warehouse: 'Hyderabad Central FG',
    salesperson: 'Ramesh Kumar',
    creditLimit: 100000,
    currentOutstanding: 41200,
    status: 'rejected',
    paymentStatus: 'partial',
    rejectionReason: '12% festive discount exceeds permitted 6% retailer cap without GM sign-off. Revise to <=6% and re-submit.',
    notes: 'Sent back by Sales Manager for discount revision.',
    lines: [
      {
        id: 'l-701',
        skuCode: 'MSR-TP-200G',
        productName: 'MSR Salem Turmeric Powder 200g',
        hsnCode: '09103030',
        batchNo: 'TP-2603C',
        qty: 300,
        unitPrice: 66.0,
        discountPct: 12,
        sampleGstPct: 5,
      },
    ],
    attachments: [],
    history: [
      {
        id: 'h-71',
        timestamp: '19/12/2026, 03:12 PM',
        actor: 'Ramesh Kumar',
        role: 'Sales Employee',
        action: 'SUBMITTED',
        note: 'Submitted with 12% launch discount.',
      },
      {
        id: 'h-72',
        timestamp: '19/12/2026, 05:40 PM',
        actor: 'Ananya Nair',
        role: 'Sales Manager',
        action: 'SENT_BACK',
        note: '12% festive discount exceeds permitted 6% retailer cap without GM sign-off.',
      },
    ],
  },
];

interface SalesContextValue {
  orders: DetailedSalesRecord[];
  createOrder: (
    payload: Omit<DetailedSalesRecord, 'id' | 'orderNo' | 'invoiceNo' | 'history'>,
    actorName: string,
    actorRole: string
  ) => DetailedSalesRecord;
  updateDraftOrder: (
    id: string,
    updates: Partial<DetailedSalesRecord>,
    actorName: string,
    actorRole: string,
    actionLabel?: string,
    note?: string
  ) => void;
  decideOrder: (
    id: string,
    decision: 'approved' | 'rejected',
    remarks: string,
    actorName: string,
    actorRole: string
  ) => void;
  postInvoice: (id: string, actorName: string, actorRole: string) => void;
  reopenRejectedToDraft: (id: string, actorName: string, actorRole: string) => void;
  addAttachment: (id: string, file: UploadedFilePreviewItem, actorName: string, actorRole: string) => void;
}

const SalesContext = React.createContext<SalesContextValue | null>(null);

export function SalesModuleProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = React.useState<DetailedSalesRecord[]>(INITIAL_DETAILED_SALES);

  const createOrder = React.useCallback(
    (
      payload: Omit<DetailedSalesRecord, 'id' | 'orderNo' | 'invoiceNo' | 'history'>,
      actorName: string,
      actorRole: string
    ) => {
      const nextNum = 261059 + orders.length;
      const isPosted = payload.status === 'posted';
      const newRecord: DetailedSalesRecord = {
        ...payload,
        id: `so-${Date.now()}`,
        orderNo: `SO-${nextNum}`,
        invoiceNo: isPosted ? `INV-${2652 + orders.length}` : '—',
        history: [
          {
            id: `h-${Date.now()}`,
            timestamp: '24/12/2026, Just Now',
            actor: actorName,
            role: actorRole,
            action:
              payload.status === 'draft'
                ? 'CREATED_DRAFT'
                : payload.status === 'submitted'
                ? 'SUBMITTED_FOR_APPROVAL'
                : 'POSTED_INVOICE',
            note:
              payload.status === 'draft'
                ? 'Saved as editable draft order.'
                : payload.status === 'submitted'
                ? 'Submitted for approval workflow.'
                : 'Invoice posted immediately.',
          },
        ],
      };
      setOrders((prev) => [newRecord, ...prev]);
      return newRecord;
    },
    [orders.length]
  );

  const updateDraftOrder = React.useCallback(
    (
      id: string,
      updates: Partial<DetailedSalesRecord>,
      actorName: string,
      actorRole: string,
      actionLabel = 'UPDATED_DRAFT',
      note = 'Updated draft line items / details.'
    ) => {
      setOrders((prev) =>
        prev.map((rec) => {
          if (rec.id !== id) return rec;
          return {
            ...rec,
            ...updates,
            history: [
              ...rec.history,
              {
                id: `h-${Date.now()}`,
                timestamp: '24/12/2026, Just Now',
                actor: actorName,
                role: actorRole,
                action: actionLabel,
                note,
              },
            ],
          };
        })
      );
    },
    []
  );

  const decideOrder = React.useCallback(
    (
      id: string,
      decision: 'approved' | 'rejected',
      remarks: string,
      actorName: string,
      actorRole: string
    ) => {
      setOrders((prev) =>
        prev.map((rec) => {
          if (rec.id !== id) return rec;
          return {
            ...rec,
            status: decision,
            rejectionReason: decision === 'rejected' ? remarks : undefined,
            history: [
              ...rec.history,
              {
                id: `h-${Date.now()}`,
                timestamp: '24/12/2026, Just Now',
                actor: actorName,
                role: actorRole,
                action: decision === 'approved' ? 'APPROVED' : 'SENT_BACK',
                note: remarks,
              },
            ],
          };
        })
      );
    },
    []
  );

  const postInvoice = React.useCallback(
    (id: string, actorName: string, actorRole: string) => {
      setOrders((prev) =>
        prev.map((rec, idx) => {
          if (rec.id !== id) return rec;
          const invNo = rec.invoiceNo !== '—' ? rec.invoiceNo : `INV-${2660 + idx}`;
          return {
            ...rec,
            status: 'posted',
            invoiceNo: invNo,
            history: [
              ...rec.history,
              {
                id: `h-${Date.now()}`,
                timestamp: '24/12/2026, Just Now',
                actor: actorName,
                role: actorRole,
                action: 'POSTED_INVOICE',
                note: `Posted ${invNo}; simulated atomic stock_ledger OUT & balanced GL journal.`,
              },
            ],
          };
        })
      );
    },
    []
  );

  const reopenRejectedToDraft = React.useCallback(
    (id: string, actorName: string, actorRole: string) => {
      setOrders((prev) =>
        prev.map((rec) => {
          if (rec.id !== id) return rec;
          return {
            ...rec,
            status: 'draft',
            history: [
              ...rec.history,
              {
                id: `h-${Date.now()}`,
                timestamp: '24/12/2026, Just Now',
                actor: actorName,
                role: actorRole,
                action: 'REOPENED_AS_DRAFT',
                note: 'Reopened rejected order to editable draft for correction.',
              },
            ],
          };
        })
      );
    },
    []
  );

  const addAttachment = React.useCallback(
    (id: string, file: UploadedFilePreviewItem, actorName: string, actorRole: string) => {
      setOrders((prev) =>
        prev.map((rec) => {
          if (rec.id !== id) return rec;
          return {
            ...rec,
            attachments: [...rec.attachments, file],
            history: [
              ...rec.history,
              {
                id: `h-${Date.now()}`,
                timestamp: '24/12/2026, Just Now',
                actor: actorName,
                role: actorRole,
                action: 'UPLOADED_ATTACHMENT',
                note: `Attached ${file.name} (presigned S3 simulation).`,
              },
            ],
          };
        })
      );
    },
    []
  );

  return (
    <SalesContext.Provider
      value={{
        orders,
        createOrder,
        updateDraftOrder,
        decideOrder,
        postInvoice,
        reopenRejectedToDraft,
        addAttachment,
      }}
    >
      {children}
    </SalesContext.Provider>
  );
}

export function useSalesModule() {
  const ctx = React.useContext(SalesContext);
  if (!ctx) {
    throw new Error('useSalesModule must be used inside SalesModuleProvider');
  }
  return ctx;
}
