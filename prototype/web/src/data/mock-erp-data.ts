import { ErpStatus } from '@/components/erp/status-badge';

export type DemoRoleKey =
  | 'founder'
  | 'admin'
  | 'general_manager'
  | 'sales_manager'
  | 'sales_employee'
  | 'accountant'
  | 'stock_manager'
  | 'production_manager'
  | 'chartered_accountant'
  | 'distributor';

export interface DemoPersona {
  role: DemoRoleKey;
  shortLabel: string;
  name: string;
  title: string;
  initials: string;
  email: string;
  mfaRequired: boolean;
  scopeLabel: string;
  landingRoute: string;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    role: 'founder',
    shortLabel: 'Founder',
    name: 'Arjun Singh',
    title: 'Founder · Super Admin',
    initials: 'AS',
    email: 'arjun.singh@msraroma-demo.in',
    mfaRequired: true,
    scopeLabel: 'Company-Wide (All Territories, Warehouses & P&L)',
    landingRoute: '/dashboard',
  },
  {
    role: 'admin',
    shortLabel: 'Admin',
    name: 'Meera Deshmukh',
    title: 'System & Operations Admin',
    initials: 'MD',
    email: 'admin@msraroma-demo.in',
    mfaRequired: true,
    scopeLabel: 'Governance, Approvals, Master Data & Audit Controls',
    landingRoute: '/dashboard',
  },
  {
    role: 'general_manager',
    shortLabel: 'General Manager',
    name: 'Siddharth Rao',
    title: 'General Manager (Operations)',
    initials: 'SR',
    email: 'gm@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Cross-Functional Commercial, Plant & Fulfilment',
    landingRoute: '/dashboard',
  },
  {
    role: 'sales_manager',
    shortLabel: 'Sales Manager',
    name: 'Ananya Nair',
    title: 'Area Sales Manager',
    initials: 'AN',
    email: 'ananya.nair@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Territory: Telangana & AP North (36 Distributors)',
    landingRoute: '/dashboard',
  },
  {
    role: 'sales_employee',
    shortLabel: 'Sales Employee',
    name: 'Ramesh Kumar',
    title: 'Field Sales Executive',
    initials: 'RK',
    email: 'ramesh.k@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Hyderabad West · 42 Assigned Retail & Dist. Outlets',
    landingRoute: '/dashboard',
  },
  {
    role: 'accountant',
    shortLabel: 'Accountant',
    name: 'Suresh Iyer',
    title: 'Senior Accountant',
    initials: 'SI',
    email: 'accounts@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Receivables, Payables, Expenses, GL & GST Prep',
    landingRoute: '/dashboard',
  },
  {
    role: 'stock_manager',
    shortLabel: 'Stock Manager',
    name: 'Vikram Reddy',
    title: 'Warehouse & Dispatch Manager',
    initials: 'VR',
    email: 'warehouse@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Hyderabad Central FG, Raw Store, Packaging & Warangal Depot',
    landingRoute: '/dashboard',
  },
  {
    role: 'production_manager',
    shortLabel: 'Production Manager',
    name: 'Kavitha Sharma',
    title: 'Production & QC Head',
    initials: 'KS',
    email: 'production@msraroma-demo.in',
    mfaRequired: false,
    scopeLabel: 'Factory Unit 01 · Grinding, Blending & Packaging',
    landingRoute: '/dashboard',
  },
  {
    role: 'chartered_accountant',
    shortLabel: 'CA',
    name: 'CA Rajeshwari & Co.',
    title: 'Chartered Accountant (Restricted)',
    initials: 'CA',
    email: 'ca.audit@msraroma-demo.in',
    mfaRequired: true,
    scopeLabel: 'Approved Financial & GST Artifacts Only (Read/Filing)',
    landingRoute: '/dashboard',
  },
  {
    role: 'distributor',
    shortLabel: 'Distributor',
    name: 'Agarwal Distributors',
    title: 'Channel Partner · Distributor',
    initials: 'AD',
    email: 'orders@agarwaldist-demo.in',
    mfaRequired: false,
    scopeLabel: 'Own Partner Ledger · Hyderabad West',
    landingRoute: '/dashboard',
  },
];

export interface MonthlyFinancialPoint {
  month: string;
  revenue: number;
  purchases: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  collections: number;
}

// Internally consistent FY 2026-27 (Apr - Dec 2026):
// grossProfit = revenue - cogs; netProfit = grossProfit - expenses.
// Sum of revenue Apr-Dec = ₹ 2,96,54,000; Dec revenue = ₹ 38,46,000; Dec purchases = ₹ 14,80,000;
// Dec expenses = ₹ 5,62,000; Dec grossProfit = ₹ 16,48,000; Dec netProfit = ₹ 10,86,000.
export const MONTHLY_FINANCIALS_FY26: MonthlyFinancialPoint[] = [
  { month: 'Apr 26', revenue: 2840000, purchases: 1180000, cogs: 1648000, grossProfit: 1192000, expenses: 462000, netProfit: 730000, collections: 2610000 },
  { month: 'May 26', revenue: 2980000, purchases: 1210000, cogs: 1720000, grossProfit: 1260000, expenses: 475000, netProfit: 785000, collections: 2790000 },
  { month: 'Jun 26', revenue: 3120000, purchases: 1260000, cogs: 1795000, grossProfit: 1325000, expenses: 488000, netProfit: 837000, collections: 2940000 },
  { month: 'Jul 26', revenue: 3050000, purchases: 1240000, cogs: 1762000, grossProfit: 1288000, expenses: 492000, netProfit: 796000, collections: 2880000 },
  { month: 'Aug 26', revenue: 3310000, purchases: 1320000, cogs: 1905000, grossProfit: 1405000, expenses: 510000, netProfit: 895000, collections: 3120000 },
  { month: 'Sep 26', revenue: 3540000, purchases: 1390000, cogs: 2030000, grossProfit: 1510000, expenses: 528000, netProfit: 982000, collections: 3360000 },
  { month: 'Oct 26', revenue: 3720000, purchases: 1460000, cogs: 2132000, grossProfit: 1588000, expenses: 548000, netProfit: 1040000, collections: 3510000 },
  { month: 'Nov 26', revenue: 3248000, purchases: 1394000, cogs: 1862000, grossProfit: 1386000, expenses: 545000, netProfit: 841000, collections: 3095000 },
  { month: 'Dec 26', revenue: 3846000, purchases: 1480000, cogs: 2198000, grossProfit: 1648000, expenses: 562000, netProfit: 1086000, collections: 3624000 },
];

export const TOP_SELLING_PRODUCTS_DATA = [
  { sku: 'MSR-GM-100G', name: 'Royal Garam Masala 100g', units: 16420, revenue: 1124800, marginPct: 44.2 },
  { sku: 'MSR-KM-500G', name: 'Kashmiri Mirch 500g', units: 3280, revenue: 924960, marginPct: 41.8 },
  { sku: 'MSR-TP-200G', name: 'Salem Turmeric 200g', units: 11640, revenue: 768240, marginPct: 43.5 },
  { sku: 'MSR-CM-050G', name: 'Chicken Masala 50g', units: 18900, revenue: 627480, marginPct: 45.0 },
  { sku: 'MSR-DH-500G', name: 'Coriander Powder 500g', units: 4120, revenue: 400520, marginPct: 39.4 },
];

export const EMPLOYEE_PERFORMANCE_DATA = [
  { name: 'Ananya Nair', role: 'ASM · Telangana', target: 1050000, achieved: 1126400, collections: 980000 },
  { name: 'Ramesh Kumar', role: 'FSE · Hyd West', target: 750000, achieved: 842600, collections: 745000 },
  { name: 'Priya K.', role: 'SE · Warangal', target: 720000, achieved: 684220, collections: 612000 },
  { name: 'Mukesh P.', role: 'CE · Central', target: 500000, achieved: 418900, collections: 418900 },
  { name: 'Vikram S.', role: 'SE · Nizamabad', target: 650000, achieved: 615000, collections: 540000 },
];

export const DISTRIBUTOR_PERFORMANCE_DATA = [
  { name: 'Kohinoor SS', tier: 'Super Stockist', revenue: 940000, target: 900000, outstanding: 318240 },
  { name: 'Agarwal Dist.', tier: 'Distributor', revenue: 524580, target: 500000, outstanding: 182560 },
  { name: 'Prakash Ent.', tier: 'Distributor', revenue: 496220, target: 480000, outstanding: 61940 },
  { name: 'Deccan Spice', tier: 'Super Stockist', revenue: 480000, target: 600000, outstanding: 195000 },
  { name: 'Annapurna Tr.', tier: 'Distributor', revenue: 392000, target: 400000, outstanding: 94500 },
];

export const LOW_STOCK_ALERTS_DATA = [
  { id: 'ls-1', sku: 'MSR-KM-500G', name: 'MSR Kashmiri Mirch 500g', warehouse: 'Hyderabad Central FG', onHand: 640, reorderPoint: 1000, uom: 'Units' },
  { id: 'ls-2', sku: 'PK-BOPP-100G', name: 'Printed BOPP Pouch · 100g', warehouse: 'Packaging Store', onHand: 4200, reorderPoint: 5000, uom: 'Units' },
  { id: 'ls-3', sku: 'MSR-DH-500G', name: 'MSR Coriander Powder 500g', warehouse: 'Warangal Depot', onHand: 310, reorderPoint: 600, uom: 'Units' },
];

export const NEAR_EXPIRY_ALERTS_DATA = [
  { id: 'ne-1', batchNo: 'CM-2604A', sku: 'MSR-CM-050G', name: 'MSR Chicken Masala 50g', warehouse: 'Hyderabad Central FG', qty: 920, expiryDate: '2027-02-15', daysLeft: 53 },
  { id: 'ne-2', batchNo: 'TP-2603C', sku: 'MSR-TP-200G', name: 'MSR Salem Turmeric 200g', warehouse: 'Warangal Depot', qty: 1280, expiryDate: '2027-02-28', daysLeft: 66 },
];

export const GST_FILING_STATUS_DATA = {
  periodLabel: 'December 2026',
  gstr1Status: 'Ready (284 Invoices)',
  gstr2bMatchPct: 82,
  gstr2bExceptions: 2,
  gstr3bStatus: 'In Review (Due 20/01/2027)',
  outputGst: 1128560,
  inputItc: 518240,
  netPayableEstimate: 610320,
};

export const REVENUE_TREND_DATA = [
  { label: '01 Dec', sales: 410000, collections: 295000 },
  { label: '05 Dec', sales: 560000, collections: 420000 },
  { label: '09 Dec', sales: 485000, collections: 390000 },
  { label: '13 Dec', sales: 690000, collections: 510000 },
  { label: '17 Dec', sales: 610000, collections: 495000 },
  { label: '21 Dec', sales: 745000, collections: 615000 },
  { label: '24 Dec', sales: 820000, collections: 680000 },
];

export const CHANNEL_PERFORMANCE_DATA = [
  { channel: 'Super Stockist', revenue: 1420000, target: 1500000 },
  { channel: 'Distributor', revenue: 1840000, target: 1750000 },
  { channel: 'Direct Retail', revenue: 586000, target: 650000 },
];

export const STOCK_MIX_DATA = [
  { name: 'Finished Spice SKUs', value: 1480000, color: '#14532D' },
  { name: 'Raw Whole Spices', value: 940000, color: '#EA580C' },
  { name: 'Packaging Material', value: 366000, color: '#64748B' },
];

export interface SalesOrderRow {
  id: string;
  orderNo: string;
  invoiceNo: string;
  date: string;
  customer: string;
  channel: 'Super Stockist' | 'Distributor' | 'Retailer';
  territory: string;
  taxableAmount: number;
  gstAmount: number;
  grandTotal: number;
  status: ErpStatus;
  paymentStatus: ErpStatus;
}

export const SALES_ORDERS_DATA: SalesOrderRow[] = [
  {
    id: 'so-1',
    orderNo: 'SO-261058',
    invoiceNo: 'INV-2651',
    date: '2026-12-24',
    customer: 'Prakash Enterprises',
    channel: 'Distributor',
    territory: 'Warangal',
    taxableAmount: 80247.62,
    gstAmount: 4012.38,
    grandTotal: 84260,
    status: 'posted',
    paymentStatus: 'paid',
  },
  {
    id: 'so-2',
    orderNo: 'SO-261057',
    invoiceNo: 'INV-2650',
    date: '2026-12-23',
    customer: 'Agarwal Distributors',
    channel: 'Distributor',
    territory: 'Hyderabad West',
    taxableAmount: 59942.86,
    gstAmount: 2997.14,
    grandTotal: 62940,
    status: 'posted',
    paymentStatus: 'partial',
  },
  {
    id: 'so-3',
    orderNo: 'SO-261056',
    invoiceNo: 'INV-2649',
    date: '2026-12-22',
    customer: 'Shree Mahavir Stores',
    channel: 'Retailer',
    territory: 'Nizamabad',
    taxableAmount: 26952.38,
    gstAmount: 1347.62,
    grandTotal: 28300,
    status: 'posted',
    paymentStatus: 'paid',
  },
  {
    id: 'so-4',
    orderNo: 'SO-261055',
    invoiceNo: 'INV-2648',
    date: '2026-12-21',
    customer: 'Kohinoor Super Stockist',
    channel: 'Super Stockist',
    territory: 'Telangana North',
    taxableAmount: 141638.1,
    gstAmount: 7081.9,
    grandTotal: 148720,
    status: 'submitted',
    paymentStatus: 'overdue',
  },
  {
    id: 'so-5',
    orderNo: 'SO-261054',
    invoiceNo: '—',
    date: '2026-12-20',
    customer: 'Deccan Spice Agencies',
    channel: 'Super Stockist',
    territory: 'Coastal Andhra',
    taxableAmount: 210000,
    gstAmount: 10500,
    grandTotal: 220500,
    status: 'approved',
    paymentStatus: 'partial',
  },
  {
    id: 'so-6',
    orderNo: 'SO-261053',
    invoiceNo: 'INV-2647',
    date: '2026-12-18',
    customer: 'Balaji Super Market',
    channel: 'Retailer',
    territory: 'Hyderabad Central',
    taxableAmount: 18400,
    gstAmount: 920,
    grandTotal: 19320,
    status: 'draft',
    paymentStatus: 'partial',
  },
];

export interface PartyNode {
  id: string;
  name: string;
  tier: 'Company' | 'Super Stockist' | 'Distributor' | 'Retailer' | 'Customer';
  parentId: string | null;
  territory: string;
  gstin: string;
  creditLimit: number;
  creditDays: number;
  monthlySales: number;
  outstanding: number;
  status: ErpStatus;
}

export const DISTRIBUTION_NODES: PartyNode[] = [
  {
    id: 'p-comp',
    name: 'MSR Aroma Private Limited',
    tier: 'Company',
    parentId: null,
    territory: 'HQ · Hyderabad, Telangana',
    gstin: '36AABCM9999K1Z5 (Demo)',
    creditLimit: 0,
    creditDays: 0,
    monthlySales: 3846000,
    outstanding: 1924000,
    status: 'active',
  },
  {
    id: 'p-ss-1',
    name: 'Kohinoor Super Stockist',
    tier: 'Super Stockist',
    parentId: 'p-comp',
    territory: 'Telangana North',
    gstin: '36AAACK1234L1Z2 (Demo)',
    creditLimit: 800000,
    creditDays: 30,
    monthlySales: 940000,
    outstanding: 318240,
    status: 'active',
  },
  {
    id: 'p-ss-2',
    name: 'Deccan Spice Agencies',
    tier: 'Super Stockist',
    parentId: 'p-comp',
    territory: 'Coastal Andhra',
    gstin: '37AABCD4411M1Z8 (Demo)',
    creditLimit: 1000000,
    creditDays: 30,
    monthlySales: 480000,
    outstanding: 195000,
    status: 'active',
  },
  {
    id: 'p-dist-1',
    name: 'Agarwal Distributors',
    tier: 'Distributor',
    parentId: 'p-ss-1',
    territory: 'Hyderabad West',
    gstin: '36AABCA7712P1Z4 (Demo)',
    creditLimit: 400000,
    creditDays: 21,
    monthlySales: 524580,
    outstanding: 182560,
    status: 'active',
  },
  {
    id: 'p-dist-2',
    name: 'Prakash Enterprises',
    tier: 'Distributor',
    parentId: 'p-ss-1',
    territory: 'Warangal',
    gstin: '36AAECP8821R1Z9 (Demo)',
    creditLimit: 350000,
    creditDays: 21,
    monthlySales: 496220,
    outstanding: 61940,
    status: 'active',
  },
  {
    id: 'p-ret-1',
    name: 'Shree Mahavir Stores',
    tier: 'Retailer',
    parentId: 'p-dist-1',
    territory: 'Nizamabad',
    gstin: 'Unregistered / Composition (Demo)',
    creditLimit: 75000,
    creditDays: 14,
    monthlySales: 184360,
    outstanding: 27800,
    status: 'active',
  },
  {
    id: 'p-ret-2',
    name: 'Balaji Super Market',
    tier: 'Retailer',
    parentId: 'p-dist-1',
    territory: 'Hyderabad Central',
    gstin: '36AAFCB2210N1Z1 (Demo)',
    creditLimit: 100000,
    creditDays: 15,
    monthlySales: 142000,
    outstanding: 41200,
    status: 'active',
  },
  {
    id: 'p-cust-1',
    name: 'Spice Garden Institutional Kitchen',
    tier: 'Customer',
    parentId: 'p-ret-2',
    territory: 'Gachibowli, Hyderabad',
    gstin: 'End B2C / HoReCa Buyer (Demo)',
    creditLimit: 25000,
    creditDays: 7,
    monthlySales: 46500,
    outstanding: 8400,
    status: 'active',
  },
];

export interface ProductSkuRow {
  id: string;
  skuCode: string;
  productName: string;
  category: string;
  stockType: 'Finished Goods' | 'Raw Material' | 'Packaging Material';
  packSize: string;
  hsnCode: string;
  sampleGstPct: number;
  mrp: number;
  distributorPrice: number;
  superStockistPrice: number;
  reorderPoint: number;
  status: ErpStatus;
}

export const PRODUCTS_SKUS_DATA: ProductSkuRow[] = [
  {
    id: 'sku-1',
    skuCode: 'MSR-GM-100G',
    productName: 'MSR Royal Garam Masala',
    category: 'Blended Masalas',
    stockType: 'Finished Goods',
    packSize: '100 g Pouch (50/Case)',
    hsnCode: '09109100',
    sampleGstPct: 5,
    mrp: 98,
    distributorPrice: 68.5,
    superStockistPrice: 64.0,
    reorderPoint: 1500,
    status: 'active',
  },
  {
    id: 'sku-2',
    skuCode: 'MSR-KM-500G',
    productName: 'MSR Kashmiri Mirch Powder',
    category: 'Straight Spices',
    stockType: 'Finished Goods',
    packSize: '500 g Box (20/Case)',
    hsnCode: '09042211',
    sampleGstPct: 5,
    mrp: 390,
    distributorPrice: 282.0,
    superStockistPrice: 265.0,
    reorderPoint: 1000,
    status: 'low_stock',
  },
  {
    id: 'sku-3',
    skuCode: 'MSR-TP-200G',
    productName: 'MSR Salem Turmeric Powder',
    category: 'Straight Spices',
    stockType: 'Finished Goods',
    packSize: '200 g Pouch (40/Case)',
    hsnCode: '09103030',
    sampleGstPct: 5,
    mrp: 95,
    distributorPrice: 66.0,
    superStockistPrice: 61.5,
    reorderPoint: 1200,
    status: 'active',
  },
  {
    id: 'sku-4',
    skuCode: 'MSR-CM-050G',
    productName: 'MSR Chicken Masala',
    category: 'Blended Masalas',
    stockType: 'Finished Goods',
    packSize: '50 g Carton (100/Case)',
    hsnCode: '09109100',
    sampleGstPct: 5,
    mrp: 48,
    distributorPrice: 33.2,
    superStockistPrice: 30.8,
    reorderPoint: 2000,
    status: 'active',
  },
  {
    id: 'sku-5',
    skuCode: 'RM-GNT-CHILLI',
    productName: 'Guntur Sannam Whole Red Chilli',
    category: 'Raw Whole Spices',
    stockType: 'Raw Material',
    packSize: '25 kg Jute Bag',
    hsnCode: '09042110',
    sampleGstPct: 0,
    mrp: 0,
    distributorPrice: 195.0,
    superStockistPrice: 195.0,
    reorderPoint: 500,
    status: 'active',
  },
  {
    id: 'sku-6',
    skuCode: 'PK-BOPP-100G',
    productName: 'Printed BOPP Pouch · 100g',
    category: 'Flexible Packaging',
    stockType: 'Packaging Material',
    packSize: '1,000 Units Roll',
    hsnCode: '39232990',
    sampleGstPct: 18,
    mrp: 0,
    distributorPrice: 2.15,
    superStockistPrice: 2.15,
    reorderPoint: 5000,
    status: 'low_stock',
  },
];

export interface PurchaseRow {
  id: string;
  docNo: string;
  docType: 'PO' | 'GRN' | 'Purchase Invoice';
  date: string;
  supplier: string;
  materialSummary: string;
  taxableValue: number;
  inputGst: number;
  grandTotal: number;
  status: ErpStatus;
}

export const PURCHASES_DATA: PurchaseRow[] = [
  {
    id: 'pur-1',
    docNo: 'PO-481',
    docType: 'PO',
    date: '2026-12-22',
    supplier: 'Deccan Spices & Agro Traders',
    materialSummary: 'Guntur Whole Chilli · 1,500 kg',
    taxableValue: 286400,
    inputGst: 0,
    grandTotal: 286400,
    status: 'approved',
  },
  {
    id: 'pur-2',
    docNo: 'GRN-249',
    docType: 'GRN',
    date: '2026-12-23',
    supplier: 'Nagarjuna Whole Spices Mandi',
    materialSummary: 'Salem Turmeric Fingers · 1,200 kg (QC Pending)',
    taxableValue: 168000,
    inputGst: 0,
    grandTotal: 168000,
    status: 'qc_pending',
  },
  {
    id: 'pur-3',
    docNo: 'PI-804',
    docType: 'Purchase Invoice',
    date: '2026-12-20',
    supplier: 'Vijaya Flexible Packaging Pvt Ltd',
    materialSummary: 'Printed BOPP Pouches 100g & 200g',
    taxableValue: 121016.95,
    inputGst: 21783.05,
    grandTotal: 142800,
    status: 'posted',
  },
  {
    id: 'pur-4',
    docNo: 'PI-803',
    docType: 'Purchase Invoice',
    date: '2026-12-18',
    supplier: 'Sree Lakshmi Cardamom & Cloves',
    materialSummary: 'Green Cardamom & Whole Cloves',
    taxableValue: 80914.29,
    inputGst: 4045.71,
    grandTotal: 84960,
    status: 'submitted',
  },
];

export interface InventoryBatchRow {
  id: string;
  skuCode: string;
  itemName: string;
  batchNo: string;
  warehouse: string;
  onHandQty: number;
  uom: string;
  unitCost: number;
  mfgDate: string;
  expiryDate: string;
  qcStatus: ErpStatus;
  healthStatus: ErpStatus;
}

export const INVENTORY_BATCHES_DATA: InventoryBatchRow[] = [
  {
    id: 'inv-1',
    skuCode: 'MSR-GM-100G',
    itemName: 'MSR Royal Garam Masala 100g',
    batchNo: 'GM-2612A',
    warehouse: 'Hyderabad Central FG',
    onHandQty: 2480,
    uom: 'Units',
    unitCost: 48.2,
    mfgDate: '2026-12-10',
    expiryDate: '2027-12-09',
    qcStatus: 'qc_pass',
    healthStatus: 'healthy',
  },
  {
    id: 'inv-2',
    skuCode: 'MSR-KM-500G',
    itemName: 'MSR Kashmiri Mirch 500g',
    batchNo: 'KM-2611B',
    warehouse: 'Hyderabad Central FG',
    onHandQty: 640,
    uom: 'Units',
    unitCost: 214.0,
    mfgDate: '2026-11-18',
    expiryDate: '2027-11-17',
    qcStatus: 'qc_pass',
    healthStatus: 'low_stock',
  },
  {
    id: 'inv-3',
    skuCode: 'MSR-TP-200G',
    itemName: 'MSR Salem Turmeric 200g',
    batchNo: 'TP-2603C',
    warehouse: 'Warangal Depot',
    onHandQty: 1280,
    uom: 'Units',
    unitCost: 44.5,
    mfgDate: '2026-03-05',
    expiryDate: '2027-02-28',
    qcStatus: 'qc_pass',
    healthStatus: 'near_expiry',
  },
  {
    id: 'inv-4',
    skuCode: 'RM-GNT-CHILLI',
    itemName: 'Guntur Whole Red Chilli',
    batchNo: 'RM-GC-908',
    warehouse: 'Hyderabad Raw Spice Store',
    onHandQty: 1850,
    uom: 'kg',
    unitCost: 192.0,
    mfgDate: '2026-11-01',
    expiryDate: '2027-10-31',
    qcStatus: 'qc_pass',
    healthStatus: 'healthy',
  },
  {
    id: 'inv-5',
    skuCode: 'PK-BOPP-100G',
    itemName: 'Printed BOPP Pouch · 100g',
    batchNo: 'PK-092',
    warehouse: 'Packaging Store',
    onHandQty: 4200,
    uom: 'Units',
    unitCost: 2.15,
    mfgDate: '2026-12-01',
    expiryDate: '2029-12-01',
    qcStatus: 'qc_pass',
    healthStatus: 'low_stock',
  },
];

export interface ProductionBatchRow {
  id: string;
  batchCode: string;
  outputSku: string;
  bomVersion: string;
  plannedKg: number;
  actualKg: number;
  wastagePct: number;
  costPerKg: number;
  mode: 'In-House Plant' | 'Third-Party Job Work';
  qcStatus: ErpStatus;
  status: ErpStatus;
  startedDate: string;
}

export const PRODUCTION_BATCHES_DATA: ProductionBatchRow[] = [
  {
    id: 'pb-1',
    batchCode: 'PB-224',
    outputSku: 'MSR Royal Garam Masala 100g',
    bomVersion: 'BOM-GM-v3',
    plannedKg: 500,
    actualKg: 491,
    wastagePct: 1.8,
    costPerKg: 382.4,
    mode: 'In-House Plant',
    qcStatus: 'qc_pass',
    status: 'posted',
    startedDate: '2026-12-20',
  },
  {
    id: 'pb-2',
    batchCode: 'PB-225',
    outputSku: 'MSR Kashmiri Mirch 500g',
    bomVersion: 'BOM-KM-v2',
    plannedKg: 1200,
    actualKg: 1174,
    wastagePct: 2.16,
    costPerKg: 412.0,
    mode: 'In-House Plant',
    qcStatus: 'qc_pending',
    status: 'submitted',
    startedDate: '2026-12-23',
  },
  {
    id: 'pb-3',
    batchCode: 'PB-226',
    outputSku: 'MSR Chicken Masala 50g',
    bomVersion: 'BOM-CM-v4',
    plannedKg: 360,
    actualKg: 0,
    wastagePct: 0,
    costPerKg: 0,
    mode: 'In-House Plant',
    qcStatus: 'qc_pending',
    status: 'draft',
    startedDate: '2026-12-24',
  },
  {
    id: 'pb-4',
    batchCode: 'PB-227',
    outputSku: 'MSR Salem Turmeric 200g',
    bomVersion: 'BOM-TP-v1',
    plannedKg: 800,
    actualKg: 782,
    wastagePct: 2.25,
    costPerKg: 218.5,
    mode: 'Third-Party Job Work',
    qcStatus: 'qc_pass',
    status: 'approved',
    startedDate: '2026-12-19',
  },
];

export interface PaymentRow {
  id: string;
  paymentNo: string;
  direction: 'Collection (In)' | 'Supplier Payout (Out)';
  date: string;
  party: string;
  mode: 'UPI' | 'Bank Transfer' | 'Cheque' | 'Cash';
  referenceNo: string;
  amount: number;
  collectedBy: string;
  status: ErpStatus;
}

export const PAYMENTS_DATA: PaymentRow[] = [
  {
    id: 'pay-1',
    paymentNo: 'CL-811',
    direction: 'Collection (In)',
    date: '2026-12-24',
    party: 'Prakash Enterprises',
    mode: 'Bank Transfer',
    referenceNo: 'UTR-92043918',
    amount: 84260,
    collectedBy: 'Ramesh Kumar',
    status: 'approved',
  },
  {
    id: 'pay-2',
    paymentNo: 'CL-810',
    direction: 'Collection (In)',
    date: '2026-12-23',
    party: 'Agarwal Distributors',
    mode: 'UPI',
    referenceNo: 'UPI-MSR895130',
    amount: 40000,
    collectedBy: 'Mukesh P.',
    status: 'approved',
  },
  {
    id: 'pay-3',
    paymentNo: 'CL-809',
    direction: 'Collection (In)',
    date: '2026-12-24',
    party: 'Kohinoor Super Stockist',
    mode: 'Cheque',
    referenceNo: 'CHQ-005831 (SBI)',
    amount: 118500,
    collectedBy: 'Ananya Nair',
    status: 'submitted',
  },
  {
    id: 'pay-4',
    paymentNo: 'PAY-392',
    direction: 'Supplier Payout (Out)',
    date: '2026-12-22',
    party: 'Vijaya Flexible Packaging Pvt Ltd',
    mode: 'Bank Transfer',
    referenceNo: 'NEFT-772104',
    amount: 142800,
    collectedBy: 'Suresh Iyer',
    status: 'submitted',
  },
];

export interface JournalRow {
  id: string;
  journalNo: string;
  date: string;
  source: string;
  narration: string;
  debitTotal: number;
  creditTotal: number;
  status: ErpStatus;
}

export const JOURNALS_DATA: JournalRow[] = [
  {
    id: 'jrn-1',
    journalNo: 'JV-2612-084',
    date: '2026-12-24',
    source: 'Sales Invoice · INV-2651',
    narration: 'Dr Prakash Enterprises / Cr Sales & Output CGST/SGST',
    debitTotal: 84260,
    creditTotal: 84260,
    status: 'posted',
  },
  {
    id: 'jrn-2',
    journalNo: 'JV-2612-083',
    date: '2026-12-24',
    source: 'Collection · CL-811',
    narration: 'Dr HDFC Current A/c / Cr Prakash Enterprises (Approved)',
    debitTotal: 84260,
    creditTotal: 84260,
    status: 'posted',
  },
  {
    id: 'jrn-3',
    journalNo: 'JV-2612-082',
    date: '2026-12-20',
    source: 'Purchase Invoice · PI-804',
    narration: 'Dr Packaging Inventory & Input GST / Cr Vijaya Packaging',
    debitTotal: 142800,
    creditTotal: 142800,
    status: 'posted',
  },
];

export interface GstReconRow {
  id: string;
  supplierName: string;
  supplierGstin: string;
  invoiceNo: string;
  invoiceDate: string;
  bookTax: number;
  portal2bTax: number;
  status: ErpStatus;
  notes: string;
}

export const GST_RECON_DATA: GstReconRow[] = [
  {
    id: 'gst-1',
    supplierName: 'Vijaya Flexible Packaging Pvt Ltd',
    supplierGstin: '36AAACV4521K1Z8',
    invoiceNo: 'VFP/26-27/804',
    invoiceDate: '2026-12-20',
    bookTax: 21783.05,
    portal2bTax: 21783.05,
    status: 'reconciled',
    notes: 'Exact match in GSTR-2B (Dec 2026)',
  },
  {
    id: 'gst-2',
    supplierName: 'Nagarjuna Logistics GTA',
    supplierGstin: '36AABCN8842R1Z3',
    invoiceNo: 'NL-9912',
    invoiceDate: '2026-12-16',
    bookTax: 4860.0,
    portal2bTax: 0.0,
    status: 'mismatch',
    notes: 'Missing in GSTR-2B · Follow up supplier filing / verify RCM',
  },
  {
    id: 'gst-3',
    supplierName: 'Sree Lakshmi Cardamom & Cloves',
    supplierGstin: '33AAACS3391M1Z1',
    invoiceNo: 'SLC/441',
    invoiceDate: '2026-12-18',
    bookTax: 4045.71,
    portal2bTax: 3845.71,
    status: 'mismatch',
    notes: '₹200 IGST rounding/rate variance flagged for CA review',
  },
];

export interface ExpenseRow {
  id: string;
  expenseNo: string;
  date: string;
  category: string;
  claimedBy: string;
  payee: string;
  amount: number;
  gstIncluded: number;
  hasProof: boolean;
  status: ErpStatus;
}

export const EXPENSES_DATA: ExpenseRow[] = [
  {
    id: 'exp-1',
    expenseNo: 'EXP-452',
    date: '2026-12-24',
    category: 'Transport & Freight',
    claimedBy: 'Ananya Nair',
    payee: 'Nagarjuna Logistics',
    amount: 5640,
    gstIncluded: 268.57,
    hasProof: true,
    status: 'submitted',
  },
  {
    id: 'exp-2',
    expenseNo: 'EXP-451',
    date: '2026-12-22',
    category: 'Retail Display & BTL',
    claimedBy: 'Ramesh Kumar',
    payee: 'PrintCraft Hyderabad',
    amount: 24800,
    gstIncluded: 3783.05,
    hasProof: true,
    status: 'approved',
  },
  {
    id: 'exp-3',
    expenseNo: 'EXP-450',
    date: '2026-12-20',
    category: 'Field Travel & Fuel',
    claimedBy: 'Mukesh P.',
    payee: 'Employee Reimbursement',
    amount: 8420,
    gstIncluded: 0,
    hasProof: true,
    status: 'paid',
  },
];

export interface EmployeeRow {
  id: string;
  empCode: string;
  name: string;
  designation: string;
  territory: string;
  manager: string;
  attendancePct: number;
  monthlyTarget: number;
  achievedSales: number;
  accruedIncentive: number;
  status: ErpStatus;
}

export const EMPLOYEES_DATA: EmployeeRow[] = [
  {
    id: 'emp-1',
    empCode: 'MSR-014',
    name: 'Ananya Nair',
    designation: 'Area Sales Manager',
    territory: 'Telangana North',
    manager: 'Arjun Singh',
    attendancePct: 98.0,
    monthlyTarget: 1050000,
    achievedSales: 1126400,
    accruedIncentive: 22500,
    status: 'active',
  },
  {
    id: 'emp-2',
    empCode: 'MSR-021',
    name: 'Ramesh Kumar',
    designation: 'Field Sales Executive',
    territory: 'Hyderabad West',
    manager: 'Ananya Nair',
    attendancePct: 96.2,
    monthlyTarget: 750000,
    achievedSales: 842600,
    accruedIncentive: 14800,
    status: 'active',
  },
  {
    id: 'emp-3',
    empCode: 'MSR-029',
    name: 'Priya K.',
    designation: 'Sales Executive',
    territory: 'Warangal',
    manager: 'Ananya Nair',
    attendancePct: 94.5,
    monthlyTarget: 720000,
    achievedSales: 684220,
    accruedIncentive: 8900,
    status: 'active',
  },
  {
    id: 'emp-4',
    empCode: 'MSR-033',
    name: 'Mukesh P.',
    designation: 'Collection Executive',
    territory: 'Hyderabad Central',
    manager: 'Suresh Iyer',
    attendancePct: 95.8,
    monthlyTarget: 500000,
    achievedSales: 418900,
    accruedIncentive: 6400,
    status: 'active',
  },
];

export interface ReturnSchemeRow {
  id: string;
  code: string;
  kind: 'Sales Return' | 'Trade Scheme' | 'Purchase Return';
  titleOrParty: string;
  detail: string;
  valueOrRule: string;
  validTillOrDate: string;
  status: ErpStatus;
}

export const RETURNS_SCHEMES_DATA: ReturnSchemeRow[] = [
  {
    id: 'rs-1',
    code: 'SR-068',
    kind: 'Sales Return',
    titleOrParty: 'Shree Mahavir Stores (vs INV-2621)',
    detail: '24 pouches Garam Masala 100g · Transit torn seal (Routed to Damage Scrap)',
    valueOrRule: '₹ 1,644 (Credit Note)',
    validTillOrDate: '2026-12-22',
    status: 'submitted',
  },
  {
    id: 'rs-2',
    code: 'SCH-DEC-01',
    kind: 'Trade Scheme',
    titleOrParty: 'Distributor Winter Masala Booster',
    detail: 'Buy 20 Master Cases Royal Garam Masala 100g → +1 Case Bonus (Demo Policy)',
    valueOrRule: '5% Effective Bonus',
    validTillOrDate: '2026-12-31',
    status: 'active',
  },
  {
    id: 'rs-3',
    code: 'SCH-DEC-02',
    kind: 'Trade Scheme',
    titleOrParty: 'Super Stockist Volume Slab',
    detail: 'Monthly Lift ≥ ₹5,00,000 → 2% Credit Note Rebate (Subject to CA/Client Confirmation)',
    valueOrRule: '2% Slab Rebate',
    validTillOrDate: '2026-12-31',
    status: 'active',
  },
];

export interface DispatchRow {
  id: string;
  challanNo: string;
  type: 'Sales Dispatch' | 'Warehouse Transfer';
  date: string;
  route: string;
  vehicleAndDriver: string;
  unitsAndValue: string;
  eWayBillNo: string;
  status: ErpStatus;
}

export const DISPATCH_DATA: DispatchRow[] = [
  {
    id: 'dc-1',
    challanNo: 'DC-1284',
    type: 'Sales Dispatch',
    date: '2026-12-24',
    route: 'Hyderabad Central → Warangal (Prakash Ent.)',
    vehicleAndDriver: 'TS-09-UB-4412 · Srinivas',
    unitsAndValue: '840 units · ₹ 84,260',
    eWayBillNo: 'EWB-36198204122 (Demo)',
    status: 'in_transit',
  },
  {
    id: 'dc-2',
    challanNo: 'DC-1283',
    type: 'Sales Dispatch',
    date: '2026-12-23',
    route: 'Hyderabad Central → Nizamabad (Shree Mahavir)',
    vehicleAndDriver: 'TS-08-UA-1190 · Raju',
    unitsAndValue: '580 units · ₹ 28,300',
    eWayBillNo: 'Below Threshold (Demo)',
    status: 'delivered',
  },
  {
    id: 'dc-3',
    challanNo: 'ST-091',
    type: 'Warehouse Transfer',
    date: '2026-12-24',
    route: 'Hyderabad Central FG → Warangal Depot',
    vehicleAndDriver: 'TS-07-TR-8821 · Mahesh',
    unitsAndValue: '1,200 units · Internal Transfer',
    eWayBillNo: 'EWB-36198204501 (Demo)',
    status: 'pod_pending',
  },
];

export interface ApprovalQueueItem {
  id: string;
  refCode: string;
  category: 'Financial' | 'Commercial' | 'Operations';
  entityType: string;
  requestedBy: string;
  summary: string;
  amountOrImpact: string;
  requestedDate: string;
  assignedRole: string;
  status: 'submitted' | 'approved' | 'rejected';
  historyNote?: string;
}

export const INITIAL_APPROVALS_QUEUE: ApprovalQueueItem[] = [
  {
    id: 'apr-1',
    refCode: 'INV-2648',
    category: 'Financial',
    entityType: 'Sales Invoice (Credit Limit Override)',
    requestedBy: 'Priya K.',
    summary: 'Kohinoor Super Stockist exceeds 30-day overdue cap by ₹18,000',
    amountOrImpact: '₹ 1,48,720.00',
    requestedDate: '2026-12-24',
    assignedRole: 'Super Admin / Sales Manager',
    status: 'submitted',
  },
  {
    id: 'apr-2',
    refCode: 'CL-809',
    category: 'Financial',
    entityType: 'Customer Cheque Collection',
    requestedBy: 'Ananya Nair',
    summary: 'SBI Cheque #005831 collected from Kohinoor Super Stockist',
    amountOrImpact: '₹ 1,18,500.00',
    requestedDate: '2026-12-24',
    assignedRole: 'Accountant',
    status: 'submitted',
  },
  {
    id: 'apr-3',
    refCode: 'PAY-392',
    category: 'Financial',
    entityType: 'Supplier Payout',
    requestedBy: 'Suresh Iyer',
    summary: 'Settlement for PI-804 (Vijaya Flexible Packaging)',
    amountOrImpact: '₹ 1,42,800.00',
    requestedDate: '2026-12-22',
    assignedRole: 'Admin / Founder',
    status: 'submitted',
  },
  {
    id: 'apr-4',
    refCode: 'EXP-452',
    category: 'Financial',
    entityType: 'Transport Expense Claim',
    requestedBy: 'Ananya Nair',
    summary: 'Nagarjuna Logistics freight bill attached',
    amountOrImpact: '₹ 5,640.00',
    requestedDate: '2026-12-24',
    assignedRole: 'Accountant',
    status: 'submitted',
  },
  {
    id: 'apr-5',
    refCode: 'DISC-117',
    category: 'Commercial',
    entityType: 'Special Trade Discount',
    requestedBy: 'Ramesh Kumar',
    summary: '12% festive launch discount request for Balaji Super Market',
    amountOrImpact: '12% vs 6% standard cap',
    requestedDate: '2026-12-24',
    assignedRole: 'Sales Manager',
    status: 'submitted',
  },
  {
    id: 'apr-6',
    refCode: 'SA-091',
    category: 'Operations',
    entityType: 'Stock Write-Off / Damage',
    requestedBy: 'Vikram Reddy',
    summary: 'Moisture damage during monsoon transit · Garam Masala 100g',
    amountOrImpact: '24 units (₹ 1,156.80)',
    requestedDate: '2026-12-23',
    assignedRole: 'Admin / Stock Manager',
    status: 'submitted',
  },
  {
    id: 'apr-7',
    refCode: 'SR-068',
    category: 'Operations',
    entityType: 'Sales Return & Credit Note',
    requestedBy: 'Vikram Reddy',
    summary: 'Shree Mahavir Stores damaged seal return verified in QC',
    amountOrImpact: '₹ 1,644.00',
    requestedDate: '2026-12-22',
    assignedRole: 'Accountant / Admin',
    status: 'submitted',
  },
];

export interface AuditLogRow {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  beforeSummary: string;
  afterSummary: string;
  ip: string;
  requestId: string;
}

export const AUDIT_LOGS_DATA: AuditLogRow[] = [
  {
    id: 'aud-101',
    timestamp: '24/12/2026, 11:42 AM',
    actor: 'Suresh Iyer',
    role: 'Accountant',
    action: 'PAYMENT_APPROVED',
    entity: 'payments / CL-811',
    beforeSummary: '{"status":"submitted","allocated":0}',
    afterSummary: '{"status":"approved","allocated":84260}',
    ip: '103.21.54.18',
    requestId: 'req-984f-2a11',
  },
  {
    id: 'aud-102',
    timestamp: '24/12/2026, 10:15 AM',
    actor: 'Arjun Singh',
    role: 'Super Admin',
    action: 'INVOICE_POSTED',
    entity: 'tax_invoices / INV-2651',
    beforeSummary: '{"status":"approved","stockPosted":false}',
    afterSummary: '{"status":"posted","stockPosted":true,"journalNo":"JV-2612-084"}',
    ip: '103.21.54.12',
    requestId: 'req-771a-09c4',
  },
  {
    id: 'aud-103',
    timestamp: '23/12/2026, 06:08 PM',
    actor: 'CA Rajeshwari & Co.',
    role: 'Chartered Accountant',
    action: 'EXPORT_GSTR1_EXCEL',
    entity: 'gst_returns / 2026-12',
    beforeSummary: 'MFA_VERIFIED',
    afterSummary: 'Downloaded GSTR-1 Dec 2026 Working Pack (Approved Only)',
    ip: '49.37.118.42',
    requestId: 'req-552c-88e2',
  },
  {
    id: 'aud-104',
    timestamp: '23/12/2026, 03:20 PM',
    actor: 'Vikram Reddy',
    role: 'Stock Manager',
    action: 'STOCK_ADJUSTMENT_SUBMITTED',
    entity: 'stock_adjustments / SA-091',
    beforeSummary: '{"qty":2504}',
    afterSummary: '{"requestedDelta":-24,"reason":"moisture_damage"}',
    ip: '103.21.54.19',
    requestId: 'req-312b-44d0',
  },
];

export interface DesignChecklistItem {
  id: string;
  screen: string;
  route: string;
  moduleGroup: string;
  status: 'Completed' | 'In Review' | 'Pending Client Input';
  notes: string;
}

export const DESIGN_CHECKLIST_ITEMS: DesignChecklistItem[] = [
  { id: 'chk-01', screen: 'Login & Role/MFA Simulation Screen', route: '/login', moduleGroup: '1. Auth & Access', status: 'Completed', notes: 'Includes password + simulated TOTP MFA & persona switcher' },
  { id: 'chk-02', screen: 'Application Shell, Collapsible Sidebar & Global Search', route: '/dashboard', moduleGroup: 'Shell & Navigation', status: 'Completed', notes: 'Cmd/Ctrl+K search, notifications, DD/MM/YYYY & INR formatting' },
  { id: 'chk-03', screen: 'Founder/Super Admin & 10-Role Dashboards', route: '/dashboard', moduleGroup: '2. Dashboards', status: 'Completed', notes: '15 KPIs/alerts, 7 interactive charts, date filters, drill-downs & 10 role views' },
  { id: 'chk-04', screen: 'Sales Orders, GST Billing & Credit Notes (/sales, /new, /[id], /[id]/edit)', route: '/sales', moduleGroup: '3. Sales & Billing', status: 'Completed', notes: 'Role-scoped overview/list, multi-line create & edit draft, approval/rejection, history & A4 print' },
  { id: 'chk-05', screen: 'Distribution Hierarchy Tree & Partner Credit', route: '/distribution', moduleGroup: '4. Distribution', status: 'Pending Client Input', notes: 'Primary vs. secondary sales depth pending client Q1–Q3 confirmation' },
  { id: 'chk-06', screen: 'Products, SKUs, HSN & Channel Price Lists', route: '/products', moduleGroup: '5. Products & Pricing', status: 'Pending Client Input', notes: 'UOM carton conversions & CA-confirmed GST rates pending Q5–Q6, Q10' },
  { id: 'chk-07', screen: 'Purchases, Suppliers, GRNs & Purchase Bills', route: '/purchases', moduleGroup: '6. Purchases', status: 'Completed', notes: 'PO → GRN QC → Purchase Invoice 3-way flow preview' },
  { id: 'chk-08', screen: 'Inventory, Warehouses, Batches & Stock Ledger', route: '/inventory', moduleGroup: '7. Inventory', status: 'Completed', notes: 'FEFO expiry warnings, batch ledger & simulated adjustment modal' },
  { id: 'chk-09', screen: 'Manufacturing, BOMs, Wastage & QC', route: '/production', moduleGroup: '8. Manufacturing', status: 'Pending Client Input', notes: 'Multi-stage WIP & overhead absorption pending Q17–Q19' },
  { id: 'chk-10', screen: 'Payments, Collections & Approval Gating', route: '/payments', moduleGroup: '9. Payments', status: 'Completed', notes: 'Cheque/UPI proof preview + approval-before-ledger-reduction rule' },
  { id: 'chk-11', screen: 'Double-Entry Accounting & Indian GST Centre', route: '/accounting', moduleGroup: '10. Accounting & GST', status: 'Pending Client Input', notes: 'CoA, Journals, Bank Reco & GSTR-2B; TDS/RCM/e-Invoice pending Q11–Q14' },
  { id: 'chk-12', screen: 'Restricted Chartered Accountant (CA) Portal', route: '/ca-portal', moduleGroup: '11. CA Portal', status: 'Completed', notes: 'Strict approved-only isolation & filing ARN upload preview' },
  { id: 'chk-13', screen: 'Expenses & Bill Proof Approvals', route: '/expenses', moduleGroup: '12. Expenses', status: 'Completed', notes: 'Claim submission with file preview & approval trail' },
  { id: 'chk-14', screen: 'Employee, Attendance, Targets & Incentives', route: '/hr', moduleGroup: '13. Employee & HR', status: 'Pending Client Input', notes: 'Attendance/targets covered; full payroll scope pending Q22' },
  { id: 'chk-15', screen: 'Returns, Trade Schemes & Discounts', route: '/returns-schemes', moduleGroup: '14. Returns & Schemes', status: 'Pending Client Input', notes: 'Bonus-qty GST & rebate credit-note rules pending Q7–Q8' },
  { id: 'chk-16', screen: 'Warehouse Dispatch, Transfers & POD', route: '/dispatch', moduleGroup: '15. Dispatch', status: 'Completed', notes: 'Delivery challans, transit status & POD upload preview' },
  { id: 'chk-17', screen: 'Configurable Approval Workflows & Policy Matrix', route: '/approvals', moduleGroup: '16. Approvals', status: 'Completed', notes: 'Interactive Approve/Send Back queue + policy threshold rules' },
  { id: 'chk-18', screen: 'PDF & Excel Reports Centre & Templates', route: '/reports', moduleGroup: '17. Reports', status: 'Completed', notes: 'Print-ready GST Tax Invoice preview & Excel export simulation' },
  { id: 'chk-19', screen: 'Flutter Android App Interactive Viewport', route: '/mobile-preview', moduleGroup: '18. Android App', status: 'Pending Client Input', notes: 'Field sales/collection/POD offline queue preview; partner app scope Q24' },
  { id: 'chk-20', screen: 'Audit Logging, Backups & Design System Showcase', route: '/audit-backups', moduleGroup: '19. Audit & Backups', status: 'Completed', notes: 'Append-only audit diff viewer, backup drills & UI component gallery' },
];
