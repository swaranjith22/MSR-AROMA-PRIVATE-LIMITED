import { InvoiceRecord, PaymentRecord, SalesOrderRecord, SalesReturnRecord, SchemeRecord } from '@/types/commerce';

export const INITIAL_SALES_ORDERS: SalesOrderRecord[] = [
  {
    id: 'ord-001',
    orderNumber: 'MSR-SO-2026-001',
    dealerId: 'dlr-a-1',
    dealerName: 'Agarwal Distributors',
    employeeName: 'Ramesh Kumar',
    warehouse: 'Hyderabad Central Depot',
    orderDate: '2026-12-22',
    expectedDeliveryDate: '2026-12-26',
    status: 'Confirmed',
    lines: [
      { skuId: 'sku-prd-chilli-50g', skuCode: 'MSR-CHL-050', productName: 'Chilli Powder', packSize: '50g', quantity: 100, fulfilledQuantity: 40, unit: 'Packets', ratePaise: 3600, taxablePaise: 360000 },
      { skuId: 'sku-prd-haldi-100g', skuCode: 'MSR-HLD-100', productName: 'Haldi Powder', packSize: '100g', quantity: 50, fulfilledQuantity: 50, unit: 'Packets', ratePaise: 4200, taxablePaise: 210000 },
    ],
    subtotalPaise: 570000,
    discountPaise: 17000,
    taxablePaise: 553000,
    gstPaise: 27650,
    totalPaise: 580650,
    remarks: 'Demonstration confirmed order.',
  },
];

export const INITIAL_INVOICES: InvoiceRecord[] = [
  {
    id: 'inv-001',
    invoiceNumber: 'MSR-INV-2026-001',
    requestNumber: 'REQ-2026-001',
    dealerId: 'dlr-a-1',
    dealerName: 'Agarwal Distributors',
    employeeName: 'Ramesh Kumar',
    warehouse: 'Hyderabad Central Depot',
    invoiceDate: '2026-12-20',
    dueDate: '2027-01-10',
    status: 'Approved',
    salesOrderId: 'ord-001',
    lines: [
      { skuId: 'sku-prd-chilli-100g', skuCode: 'MSR-CHL-100', productName: 'Chilli Powder', packSize: '100g', quantity: 20, freeQuantity: 0, unit: 'Packets', batchNumber: 'B26001', ratePaise: 5000, discountPct: 3, taxablePaise: 97000, hsnCode: 'DEMO-HSN', gstRate: 5, cgstPaise: 2425, sgstPaise: 2425, igstPaise: 0, lineTotalPaise: 101850 },
    ],
    subtotalPaise: 100000,
    discountPaise: 3000,
    taxablePaise: 97000,
    cgstPaise: 2425,
    sgstPaise: 2425,
    igstPaise: 0,
    transportPaise: 0,
    packingPaise: 0,
    roundOffPaise: 0,
    totalPaise: 101850,
    remarks: 'Illustrative approved invoice. Tax settings require CA verification.',
    postedLedger: true,
    stockDeducted: true,
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-001',
    receiptNumber: 'MSR-RCP-2026-001',
    dealerId: 'dlr-a-1',
    dealerName: 'Agarwal Distributors',
    amountPaise: 500000,
    method: 'UPI',
    referenceNo: 'UPI-DEMO-001',
    paymentDate: '2026-12-24',
    status: 'Cleared',
    allocations: [{ invoiceId: 'inv-001', amountPaise: 500000 }],
    notes: 'Partial demo collection.',
    ledgerPosted: true,
  },
];

export const INITIAL_RETURNS: SalesReturnRecord[] = [
  {
    id: 'ret-001',
    creditNoteNumber: 'MSR-CN-2026-001',
    originalInvoiceId: 'inv-001',
    dealerId: 'dlr-a-1',
    dealerName: 'Agarwal Distributors',
    skuId: 'sku-prd-chilli-100g',
    skuCode: 'MSR-CHL-100',
    productName: 'Chilli Powder',
    batchNumber: 'B26001',
    quantity: 2,
    reason: 'Damaged goods',
    condition: 'Quarantine',
    status: 'Approved',
    creditPaise: 10170,
    creditPosted: true,
    createdAt: '2026-12-23',
  },
];

export const INITIAL_SCHEMES: SchemeRecord[] = [
  { id: 'sch-001', name: 'Distributor 100 Packet Booster', type: 'Buy X Get Y', channel: 'Distributor', skuScope: 'All SKUs', startDate: '2026-12-01', endDate: '2027-01-31', status: 'Active', minimumQuantity: 100, minimumAmountPaise: 0, discountPct: 0, freeQuantity: 10, usageCount: 18 },
  { id: 'sch-002', name: 'Retailer Festival 3%', type: 'Percentage Discount', channel: 'Retailer', skuScope: 'SKU-specific', startDate: '2026-12-15', endDate: '2027-01-05', status: 'Active', minimumQuantity: 20, minimumAmountPaise: 100000, discountPct: 3, freeQuantity: 0, usageCount: 9 },
];
