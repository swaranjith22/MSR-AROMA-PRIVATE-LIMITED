import {
  ModuleDefinition,
  ModuleRolePermission,
} from '@/components/erp/module-engine/types';
import { DemoRoleKey } from './mock-erp-data';

const FULL: ModuleRolePermission = {
  canView: true,
  canCreate: true,
  canEditDraft: true,
  canSubmit: true,
  canApprove: true,
  canPost: true,
  canExport: true,
  scopeDescription: 'Full company-wide governance & execution rights.',
};

const DENIED = (scopeDescription: string): ModuleRolePermission => ({
  canView: false,
  canCreate: false,
  canEditDraft: false,
  canSubmit: false,
  canApprove: false,
  canPost: false,
  canExport: false,
  scopeDescription,
});

export const PRODUCTS_DEF: ModuleDefinition = {
  slug: 'products',
  route: '/products',
  moduleBadge: 'Module 5 · Product & SKU Master',
  name: 'Product & SKU Management',
  singularName: 'SKU / Price Spec',
  description:
    'Manage spice categories, raw/packaging/finished SKUs, HSN codes, channel price lists, and reorder thresholds.',
  codePrefix: 'SKU',
  amountLabel: 'Distributor Rate (₹)',
  categoryOptions: ['Blended Masalas', 'Straight Spices', 'Raw Whole Spices', 'Flexible Packaging'],
  formFields: [
    { key: 'skuCode', label: 'SKU Code', type: 'text', required: true, placeholder: 'MSR-JP-100G' },
    { key: 'hsnCode', label: 'HSN Code (CA Verified in Prod)', type: 'text', required: true, placeholder: '09109100' },
    { key: 'packSize', label: 'Pack Size & Carton UOM', type: 'text', required: true, placeholder: '100 g Pouch (50/Case)' },
    { key: 'mrp', label: 'MRP (INR)', type: 'number', required: true },
    { key: 'sampleGstPct', label: 'Sample GST % (CA-TBD)', type: 'number', hint: 'Placeholder only; zero hardcoded defaults in production.' },
    { key: 'reorderPoint', label: 'Warehouse Reorder Point', type: 'number', required: true },
  ],
  exportFormats: ['Product & Price List (.xlsx)', 'HSN Master (.xlsx)', 'Catalog Sheet (.pdf)'],
  printTitle: 'SKU Specification Sheet',
  initialRecords: [
    {
      id: 'prod-1',
      code: 'MSR-GM-100G',
      title: 'MSR Royal Garam Masala 100g',
      subtitle: '100 g Pouch (50/Case) · HSN 09109100',
      date: '2026-12-01',
      amount: 68.5,
      category: 'Blended Masalas',
      ownerOrParty: 'Finished Goods · MRP ₹98',
      status: 'posted',
      fields: { skuCode: 'MSR-GM-100G', hsnCode: '09109100', packSize: '100 g Pouch (50/Case)', mrp: 98, sampleGstPct: 5, reorderPoint: 1500 },
      attachments: [{ id: 'a-p1', name: 'Garam_Masala_Label_Art.pdf', sizeLabel: '420 KB', kind: 'pdf', uploadedAt: '01/12/2026', note: 'FSSAI artwork approved' }],
      history: [{ id: 'hp1', timestamp: '01/12/2026, 10:00 AM', actor: 'Arjun Singh', role: 'Founder', action: 'POSTED_MASTER', note: 'Published to Dec 2026 channel price list.' }],
    },
    {
      id: 'prod-2',
      code: 'MSR-KM-500G',
      title: 'MSR Kashmiri Mirch Powder 500g',
      subtitle: '500 g Box (20/Case) · HSN 09042211',
      date: '2026-12-05',
      amount: 282,
      category: 'Straight Spices',
      ownerOrParty: 'Finished Goods · MRP ₹390',
      status: 'approved',
      fields: { skuCode: 'MSR-KM-500G', hsnCode: '09042211', packSize: '500 g Box (20/Case)', mrp: 390, sampleGstPct: 5, reorderPoint: 1000 },
      attachments: [],
      history: [{ id: 'hp2', timestamp: '05/12/2026, 02:15 PM', actor: 'Meera Deshmukh', role: 'Admin', action: 'APPROVED', note: 'Approved revised winter pricing.' }],
    },
    {
      id: 'prod-3',
      code: 'MSR-SB-200G',
      title: 'MSR Sambar Masala 200g (New Pack)',
      subtitle: '200 g Standup Pouch · HSN 09109100',
      date: '2026-12-23',
      amount: 92,
      category: 'Blended Masalas',
      ownerOrParty: 'Product Launch · Pending CA HSN Check',
      status: 'submitted',
      fields: { skuCode: 'MSR-SB-200G', hsnCode: '09109100', packSize: '200 g Pouch (40/Case)', mrp: 135, sampleGstPct: 5, reorderPoint: 800 },
      attachments: [],
      history: [{ id: 'hp3', timestamp: '23/12/2026, 04:20 PM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'SUBMITTED_FOR_APPROVAL', note: 'Awaiting Founder & Accountant price/HSN verification.' }],
    },
    {
      id: 'prod-4',
      code: 'MSR-JP-100G',
      title: 'MSR Roasted Jeera Powder 100g (Draft)',
      subtitle: '100 g Pouch (50/Case) · Draft',
      date: '2026-12-24',
      amount: 74,
      category: 'Straight Spices',
      ownerOrParty: 'R&D / Product Setup',
      status: 'draft',
      fields: { skuCode: 'MSR-JP-100G', hsnCode: '09093200', packSize: '100 g Pouch (50/Case)', mrp: 110, sampleGstPct: 5, reorderPoint: 1000 },
      attachments: [],
      history: [{ id: 'hp4', timestamp: '24/12/2026, 11:10 AM', actor: 'Meera Deshmukh', role: 'Admin', action: 'CREATED_DRAFT', note: 'Drafted SKU awaiting final packaging weight.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin') return FULL;
    if (role === 'general_manager')
      return { ...FULL, canCreate: false, canEditDraft: false, canSubmit: false, scopeDescription: 'GM: Review, approve & export product catalog.' };
    if (role === 'sales_manager' || role === 'accountant' || role === 'stock_manager' || role === 'production_manager')
      return { canView: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'Read-only SKU & price list reference.' };
    if (role === 'chartered_accountant')
      return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA: Read-only HSN & approved SKU tax configuration.' };
    return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: false, scopeDescription: 'Read-only active SKU catalog.' };
  },
};

export const DISTRIBUTION_DEF: ModuleDefinition = {
  slug: 'distribution',
  route: '/distribution',
  moduleBadge: 'Module 4 · Customer & Distribution Hierarchy',
  name: 'Customer & Distribution Management',
  singularName: 'Channel Partner',
  description:
    'Company → Super Stockist → Distributor → Retailer → Customer master mapping, territories, and credit limits.',
  codePrefix: 'PTY',
  amountLabel: 'Credit Limit (₹)',
  categoryOptions: ['Super Stockist', 'Distributor', 'Retailer', 'Institutional Customer'],
  formFields: [
    { key: 'parentPartner', label: 'Parent Tier Partner', type: 'text', required: true, placeholder: 'Kohinoor Super Stockist' },
    { key: 'territory', label: 'Assigned Territory', type: 'text', required: true, placeholder: 'Hyderabad West' },
    { key: 'gstin', label: 'GSTIN / Tax Registration', type: 'text', required: true, placeholder: '36AABCA7712P1Z4' },
    { key: 'creditDays', label: 'Sanctioned Credit Days', type: 'number', required: true },
    { key: 'outstanding', label: 'Current Outstanding (INR)', type: 'number' },
    { key: 'kycNotes', label: 'Onboarding / Credit Notes', type: 'textarea' },
  ],
  exportFormats: ['Distribution Network (.xlsx)', 'Partner Credit & Ageing (.xlsx)', 'Partner Dossier (.pdf)'],
  printTitle: 'Channel Partner Profile',
  initialRecords: [
    {
      id: 'dist-1',
      code: 'PTY-SS01',
      title: 'Kohinoor Super Stockist',
      subtitle: 'Telangana North · 36AAACK1234L1Z2',
      date: '2026-10-01',
      amount: 800000,
      category: 'Super Stockist',
      ownerOrParty: 'Reports to MSR Aroma HQ',
      status: 'posted',
      fields: { parentPartner: 'MSR Aroma HQ', territory: 'Telangana North', gstin: '36AAACK1234L1Z2', creditDays: 30, outstanding: 318240, kycNotes: 'Primary super stockist for northern Telangana districts.' },
      attachments: [{ id: 'ad1', name: 'Kohinoor_GST_Certificate.pdf', sizeLabel: '215 KB', kind: 'pdf', uploadedAt: '01/10/2026', note: 'KYC verified' }],
      history: [{ id: 'hd1', timestamp: '01/10/2026, 09:00 AM', actor: 'Arjun Singh', role: 'Founder', action: 'ONBOARDED', note: 'Sanctioned ₹8.00L credit limit.' }],
    },
    {
      id: 'dist-2',
      code: 'PTY-DS04',
      title: 'Agarwal Distributors',
      subtitle: 'Hyderabad West · 36AABCA7712P1Z4',
      date: '2026-11-12',
      amount: 400000,
      category: 'Distributor',
      ownerOrParty: 'Parent: Kohinoor Super Stockist',
      status: 'approved',
      fields: { parentPartner: 'Kohinoor Super Stockist', territory: 'Hyderabad West', gstin: '36AABCA7712P1Z4', creditDays: 21, outstanding: 182560, kycNotes: '21-day credit cycle.' },
      attachments: [],
      history: [{ id: 'hd2', timestamp: '12/11/2026, 01:30 PM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'APPROVED', note: 'Territory mapped to Ramesh Kumar.' }],
    },
    {
      id: 'dist-3',
      code: 'PTY-DS09',
      title: 'Sri Venkateswara Masala Agencies',
      subtitle: 'Karimnagar · Credit Onboarding Review',
      date: '2026-12-23',
      amount: 350000,
      category: 'Distributor',
      ownerOrParty: 'Parent: Kohinoor Super Stockist',
      status: 'submitted',
      fields: { parentPartner: 'Kohinoor Super Stockist', territory: 'Karimnagar', gstin: '36AABCS9981L1Z6', creditDays: 21, outstanding: 0, kycNotes: 'Security cheque & shop act license attached.' },
      attachments: [],
      history: [{ id: 'hd3', timestamp: '23/12/2026, 05:10 PM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'SUBMITTED_FOR_APPROVAL', note: 'Requested ₹3.50L credit limit for new Karimnagar distributor.' }],
    },
    {
      id: 'dist-4',
      code: 'PTY-RT18',
      title: 'Royal Mart Gachibowli (Draft)',
      subtitle: 'Hyderabad Central · Draft KYC',
      date: '2026-12-24',
      amount: 100000,
      category: 'Retailer',
      ownerOrParty: 'Parent: Agarwal Distributors',
      status: 'draft',
      fields: { parentPartner: 'Agarwal Distributors', territory: 'Hyderabad Central', gstin: '36AAECR4102M1Z2', creditDays: 14, outstanding: 0, kycNotes: 'Awaiting signed distributor mapping confirmation.' },
      attachments: [],
      history: [{ id: 'hd4', timestamp: '24/12/2026, 10:45 AM', actor: 'Ramesh Kumar', role: 'Sales Employee', action: 'CREATED_DRAFT', note: 'Started retailer onboarding draft.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin') return FULL;
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'GM: Review, approve partner onboarding/credit & export.' };
    if (role === 'sales_manager') return { ...FULL, canPost: false, scopeDescription: 'Sales Manager: Onboard partners, edit drafts & approve within territory.' };
    if (role === 'sales_employee') return { canView: true, canCreate: true, canEditDraft: true, canSubmit: true, canApprove: false, canExport: false, scopeDescription: 'Sales Employee: Draft retailer onboarding in assigned territory.' };
    if (role === 'accountant' || role === 'chartered_accountant') return { canView: true, approvedOnly: role === 'chartered_accountant', canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'Finance/CA: Read-only party GSTIN & credit verification.' };
    if (role === 'distributor') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: false, scopeDescription: 'Distributor: Own profile & credit terms.' };
    return DENIED('Stock & Production roles do not manage commercial customer hierarchies.');
  },
};

export const INVOICES_DEF: ModuleDefinition = {
  slug: 'invoices',
  route: '/invoices',
  moduleBadge: 'Module 3B · GST Tax Invoices',
  name: 'GST Tax Invoices',
  singularName: 'GST Invoice',
  description:
    'B2B/B2C GST tax invoices linked to Sales Orders, CGST/SGST vs. IGST split, e-Invoice IRN readiness, and immutable ledger posting.',
  codePrefix: 'INV',
  hasLineItems: true,
  lineSectionTitle: 'Billed Spice SKU Lines',
  lineRateLabel: 'Unit Price (₹)',
  lineTaxLabel: 'Sample GST %',
  amountLabel: 'Invoice Total (₹)',
  categoryOptions: ['B2B Intra-State (CGST+SGST)', 'B2B Inter-State (IGST)', 'Direct Retail B2C'],
  formFields: [
    { key: 'salesOrderRef', label: 'Linked Sales Order', type: 'text', required: true, placeholder: 'SO-261054' },
    { key: 'customerGstin', label: 'Buyer GSTIN', type: 'text', required: true, placeholder: '36AAECP8821R1Z9' },
    { key: 'placeOfSupply', label: 'Place of Supply (State Code)', type: 'text', required: true, placeholder: '36 · Telangana' },
    { key: 'dueDate', label: 'Payment Due Date', type: 'date', required: true },
    { key: 'irnStatus', label: 'e-Invoice IRN / e-Way Ref', type: 'text', placeholder: 'Pending GSP Integration (Q11)' },
  ],
  exportFormats: ['GSTR-1 Invoice Register (.xlsx)', 'Invoice Batch PDF (.pdf)'],
  printTitle: 'GST Tax Invoice',
  initialRecords: [
    {
      id: 'inv-1',
      code: 'INV-2651',
      title: 'Prakash Enterprises · Warangal',
      subtitle: 'Linked SO-261058 · CGST + SGST (5% Sample)',
      date: '2026-12-24',
      amount: 84260,
      category: 'B2B Intra-State (CGST+SGST)',
      ownerOrParty: 'Prakash Enterprises',
      status: 'posted',
      fields: { salesOrderRef: 'SO-261058', customerGstin: '36AAECP8821R1Z9', placeOfSupply: '36 · Telangana', dueDate: '2027-01-14', irnStatus: 'IRN-DEMO-881204 (Posted)' },
      lines: [
        { id: 'il-1', itemLabel: 'MSR Royal Garam Masala 100g', codeOrHsn: '09109100', qty: 800, rate: 67.13, taxOrPct: 5 },
        { id: 'il-2', itemLabel: 'MSR Salem Turmeric 200g', codeOrHsn: '09103030', qty: 400, rate: 66.0, taxOrPct: 5 },
      ],
      attachments: [],
      history: [{ id: 'hi-1', timestamp: '24/12/2026, 10:15 AM', actor: 'Arjun Singh', role: 'Founder', action: 'POSTED_INVOICE', note: 'Stock OUT & JV-2612-084 posted atomically.' }],
    },
    {
      id: 'inv-2',
      code: 'INV-2650',
      title: 'Agarwal Distributors · Hyderabad West',
      subtitle: 'Linked SO-261057 · CGST + SGST',
      date: '2026-12-23',
      amount: 62940,
      category: 'B2B Intra-State (CGST+SGST)',
      ownerOrParty: 'Agarwal Distributors',
      status: 'posted',
      fields: { salesOrderRef: 'SO-261057', customerGstin: '36AABCA7712P1Z4', placeOfSupply: '36 · Telangana', dueDate: '2027-01-13', irnStatus: 'IRN-DEMO-881190 (Posted)' },
      lines: [{ id: 'il-3', itemLabel: 'MSR Kashmiri Mirch 500g', codeOrHsn: '09042211', qty: 215, rate: 278.8, taxOrPct: 5 }],
      attachments: [],
      history: [{ id: 'hi-2', timestamp: '23/12/2026, 03:05 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'POSTED_INVOICE', note: 'Posted & locked.' }],
    },
    {
      id: 'inv-3',
      code: 'INV-2652-PROP',
      title: 'Deccan Spice Agencies · Coastal Andhra',
      subtitle: 'Linked SO-261054 · Inter-State IGST',
      date: '2026-12-24',
      amount: 208688,
      category: 'B2B Inter-State (IGST)',
      ownerOrParty: 'Deccan Spice Agencies',
      status: 'submitted',
      fields: { salesOrderRef: 'SO-261054', customerGstin: '37AABCD4411M1Z8', placeOfSupply: '37 · Andhra Pradesh', dueDate: '2027-01-23', irnStatus: 'Awaiting Accounts Sign-Off' },
      lines: [{ id: 'il-4', itemLabel: 'MSR Kashmiri Mirch 500g', codeOrHsn: '09042211', qty: 750, rate: 265.0, taxOrPct: 5 }],
      attachments: [],
      history: [{ id: 'hi-3', timestamp: '24/12/2026, 09:55 AM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'SUBMITTED_FOR_APPROVAL', note: 'Submitted inter-state invoice for Accounts verification.' }],
    },
    {
      id: 'inv-4',
      code: 'INV-DRAFT-19',
      title: 'Balaji Super Market · Hyderabad Central',
      subtitle: 'Direct Retail Draft Invoice',
      date: '2026-12-24',
      amount: 19320,
      category: 'Direct Retail B2C',
      ownerOrParty: 'Balaji Super Market',
      status: 'draft',
      fields: { salesOrderRef: 'DIRECT', customerGstin: '36AAFCB2210N1Z1', placeOfSupply: '36 · Telangana', dueDate: '2027-01-07', irnStatus: 'Draft' },
      lines: [{ id: 'il-5', itemLabel: 'MSR Royal Garam Masala 100g', codeOrHsn: '09109100', qty: 268, rate: 68.5, taxOrPct: 5 }],
      attachments: [],
      history: [{ id: 'hi-4', timestamp: '24/12/2026, 12:15 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'CREATED_DRAFT', note: 'Drafted GST invoice.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'accountant') return FULL;
    if (role === 'sales_manager') return { ...FULL, canPost: false, scopeDescription: 'Sales Manager: Create drafts & view territory invoices.' };
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, canPost: false, scopeDescription: 'GM: Review, approve & export.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA Portal Rule: Approved & posted tax invoices only.' };
    if (role === 'sales_employee' || role === 'distributor') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: false, scopeDescription: 'View own posted tax invoices & print PDFs.' };
    return DENIED('Warehouse & Production roles view dispatch challans rather than GST tax invoices.');
  },
};

export const PURCHASES_DEF: ModuleDefinition = {
  slug: 'purchases',
  route: '/purchases',
  moduleBadge: 'Module 6 · Procure to Pay',
  name: 'Purchase & Supplier Management',
  singularName: 'Purchase Document',
  description:
    'Raw spice & packaging Purchase Orders, Goods Receipt Notes (GRN + QC), and 3-way matched Supplier Invoices.',
  codePrefix: 'PO',
  hasLineItems: true,
  lineSectionTitle: 'Procured Raw Spices / Packaging Lines',
  lineRateLabel: 'Unit Cost (₹)',
  lineTaxLabel: 'Input GST %',
  amountLabel: 'Document Total (₹)',
  categoryOptions: ['Purchase Order (PO)', 'Goods Receipt Note (GRN)', 'Purchase Invoice'],
  formFields: [
    { key: 'supplierGstin', label: 'Supplier GSTIN', type: 'text', required: true, placeholder: '36AAACV4521K1Z8' },
    { key: 'supplierRef', label: 'Supplier Bill / Mandi Lot No.', type: 'text', required: true, placeholder: 'VFP/26-27/804' },
    { key: 'warehouse', label: 'Receiving Warehouse', type: 'select', options: [{ label: 'Hyderabad Raw Spice Store', value: 'Hyderabad Raw Spice Store' }, { label: 'Packaging Store', value: 'Packaging Store' }] },
    { key: 'expectedDate', label: 'Expected / Receipt Date', type: 'date', required: true },
  ],
  exportFormats: ['Purchase & ITC Register (.xlsx)', 'Supplier Ageing (.xlsx)', 'PO Print (.pdf)'],
  printTitle: 'Purchase / GRN Document',
  initialRecords: [
    {
      id: 'pur-1',
      code: 'PI-804',
      title: 'Vijaya Flexible Packaging Pvt Ltd',
      subtitle: 'Printed BOPP Pouches 100g & 200g · 3-Way Matched',
      date: '2026-12-20',
      amount: 142800,
      category: 'Purchase Invoice',
      ownerOrParty: 'Vijaya Flexible Packaging',
      status: 'posted',
      fields: { supplierGstin: '36AAACV4521K1Z8', supplierRef: 'VFP/26-27/804', warehouse: 'Packaging Store', expectedDate: '2026-12-20' },
      lines: [{ id: 'pl-1', itemLabel: 'Printed BOPP Pouch · 100g', codeOrHsn: '39232990', qty: 56280, rate: 2.15, taxOrPct: 18 }],
      attachments: [{ id: 'ap1', name: 'VFP_804_TaxBill.pdf', sizeLabel: '165 KB', kind: 'pdf', uploadedAt: '20/12/2026', note: 'Verified against GSTR-2B' }],
      history: [{ id: 'hpu1', timestamp: '20/12/2026, 04:45 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'POSTED_BILL', note: 'Input GST ITC captured & AP credited.' }],
    },
    {
      id: 'pur-2',
      code: 'PO-481',
      title: 'Deccan Spices & Agro Traders',
      subtitle: 'Guntur Sannam Whole Red Chilli · 1,500 kg',
      date: '2026-12-22',
      amount: 286400,
      category: 'Purchase Order (PO)',
      ownerOrParty: 'Deccan Spices & Agro',
      status: 'approved',
      fields: { supplierGstin: '37AABCD1122K1Z3', supplierRef: 'LOT-GNT-481', warehouse: 'Hyderabad Raw Spice Store', expectedDate: '2026-12-26' },
      lines: [{ id: 'pl-2', itemLabel: 'Guntur Sannam Whole Red Chilli', codeOrHsn: '09042110', qty: 1500, rate: 190.93, taxOrPct: 0 }],
      attachments: [],
      history: [{ id: 'hpu2', timestamp: '22/12/2026, 11:20 AM', actor: 'Siddharth Rao', role: 'General Manager', action: 'APPROVED_PO', note: 'Approved PO for raw chilli procurement.' }],
    },
    {
      id: 'pur-3',
      code: 'PI-803',
      title: 'Sree Lakshmi Cardamom & Cloves',
      subtitle: 'Green Cardamom & Whole Cloves · Pending Accounts',
      date: '2026-12-23',
      amount: 84960,
      category: 'Purchase Invoice',
      ownerOrParty: 'Sree Lakshmi Cardamom',
      status: 'submitted',
      fields: { supplierGstin: '33AAACS3391M1Z1', supplierRef: 'SLC/441', warehouse: 'Hyderabad Raw Spice Store', expectedDate: '2026-12-23' },
      lines: [{ id: 'pl-3', itemLabel: 'Whole Green Cardamom 8mm', codeOrHsn: '09083120', qty: 40, rate: 2022.85, taxOrPct: 5 }],
      attachments: [],
      history: [{ id: 'hpu3', timestamp: '23/12/2026, 06:00 PM', actor: 'Vikram Reddy', role: 'Stock Manager', action: 'SUBMITTED_BILL', note: 'GRN received; awaiting Accountant ITC verification.' }],
    },
    {
      id: 'pur-4',
      code: 'PO-482-DRF',
      title: 'Unjha Cumin Growers Co-op (Draft)',
      subtitle: 'Bold Jeera Seeds · 800 kg',
      date: '2026-12-24',
      amount: 212000,
      category: 'Purchase Order (PO)',
      ownerOrParty: 'Unjha Cumin Growers',
      status: 'draft',
      fields: { supplierGstin: '24AABCU9910L1Z7', supplierRef: 'QUOTE-DEC-24', warehouse: 'Hyderabad Raw Spice Store', expectedDate: '2026-12-29' },
      lines: [{ id: 'pl-4', itemLabel: 'Unjha Bold Jeera Raw', codeOrHsn: '09093119', qty: 800, rate: 265, taxOrPct: 0 }],
      attachments: [],
      history: [{ id: 'hpu4', timestamp: '24/12/2026, 10:10 AM', actor: 'Meera Deshmukh', role: 'Admin', action: 'CREATED_DRAFT', note: 'Drafted cumin procurement PO.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin') return FULL;
    if (role === 'accountant') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'Accountant: Approve/post supplier invoices & input GST.' };
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, canPost: false, scopeDescription: 'GM: Approve high-value POs & export.' };
    if (role === 'stock_manager' || role === 'production_manager') return { canView: true, canCreate: true, canEditDraft: true, canSubmit: true, canApprove: false, canExport: false, scopeDescription: 'Warehouse/Plant: Create GRNs & draft raw material POs.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA Portal Rule: Approved purchase invoices & ITC only.' };
    return DENIED('Sales & Distributor roles do not have access to supplier purchase costs.');
  },
};

export const INVENTORY_DEF: ModuleDefinition = {
  slug: 'inventory',
  route: '/inventory',
  moduleBadge: 'Module 7 · Warehouses, Batches & Stock Ledger',
  name: 'Inventory & Warehouses',
  singularName: 'Stock Batch / Adjustment',
  description:
    'Multi-warehouse raw spices, packaging & finished goods tracked via immutable stock_ledger with FEFO expiry alerts.',
  codePrefix: 'STK',
  amountLabel: 'Valuation (₹)',
  categoryOptions: ['Finished Goods Batch', 'Raw Material Batch', 'Packaging Batch', 'Stock Adjustment'],
  formFields: [
    { key: 'warehouse', label: 'Warehouse / Depot', type: 'select', options: [{ label: 'Hyderabad Central FG', value: 'Hyderabad Central FG' }, { label: 'Hyderabad Raw Spice Store', value: 'Hyderabad Raw Spice Store' }, { label: 'Warangal Depot', value: 'Warangal Depot' }, { label: 'Packaging Store', value: 'Packaging Store' }] },
    { key: 'batchNo', label: 'Batch Number', type: 'text', required: true, placeholder: 'GM-2612A' },
    { key: 'qtyDelta', label: 'On-Hand / Delta Qty', type: 'number', required: true },
    { key: 'mfgDate', label: 'Manufacturing Date', type: 'date' },
    { key: 'expiryDate', label: 'Expiry Date (FEFO)', type: 'date', required: true },
    { key: 'reason', label: 'Ledger Reason / QC Note', type: 'textarea' },
  ],
  exportFormats: ['Batch & Expiry Ageing (.xlsx)', 'Stock Ledger Valuation (.xlsx)', 'Warehouse Report (.pdf)'],
  printTitle: 'Warehouse Stock & Batch Sheet',
  initialRecords: [
    {
      id: 'inv-1',
      code: 'GM-2612A',
      title: 'MSR Royal Garam Masala 100g · 2,480 Units',
      subtitle: 'Hyderabad Central FG · Exp 09/12/2027',
      date: '2026-12-10',
      amount: 119536,
      category: 'Finished Goods Batch',
      ownerOrParty: 'Hyderabad Central FG',
      status: 'posted',
      fields: { warehouse: 'Hyderabad Central FG', batchNo: 'GM-2612A', qtyDelta: 2480, mfgDate: '2026-12-10', expiryDate: '2027-12-09', reason: 'QC Passed release from PB-224.' },
      attachments: [],
      history: [{ id: 'hi1', timestamp: '10/12/2026, 05:00 PM', actor: 'Kavitha Sharma', role: 'Production Manager', action: 'PRODUCTION_RECEIPT', note: 'Batch released into FG ledger.' }],
    },
    {
      id: 'inv-2',
      code: 'TP-2603C',
      title: 'MSR Salem Turmeric 200g · Near Expiry (1,280 u)',
      subtitle: 'Warangal Depot · Exp 28/02/2027 (66d left)',
      date: '2026-12-20',
      amount: 56960,
      category: 'Finished Goods Batch',
      ownerOrParty: 'Warangal Depot',
      status: 'approved',
      fields: { warehouse: 'Warangal Depot', batchNo: 'TP-2603C', qtyDelta: 1280, mfgDate: '2026-03-05', expiryDate: '2027-02-28', reason: 'Flagged for FEFO priority dispatch.' },
      attachments: [],
      history: [{ id: 'hi2', timestamp: '20/12/2026, 09:30 AM', actor: 'Vikram Reddy', role: 'Stock Manager', action: 'FEFO_PRIORITY_TAG', note: 'Marked near-expiry watch.' }],
    },
    {
      id: 'inv-3',
      code: 'SA-091',
      title: 'Moisture Damage Write-Off · Garam Masala (-24 u)',
      subtitle: 'Hyderabad Central FG · Adjustment Request',
      date: '2026-12-23',
      amount: 1157,
      category: 'Stock Adjustment',
      ownerOrParty: 'Vikram Reddy',
      status: 'submitted',
      fields: { warehouse: 'Hyderabad Central FG', batchNo: 'GM-2612A', qtyDelta: -24, mfgDate: '2026-12-10', expiryDate: '2027-12-09', reason: 'Monsoon transit carton moisture damage.' },
      attachments: [{ id: 'ai3', name: 'Damaged_Carton_Photo.jpg', sizeLabel: '280 KB', kind: 'image', uploadedAt: '23/12/2026', note: 'Warehouse inspection proof' }],
      history: [{ id: 'hi3', timestamp: '23/12/2026, 03:20 PM', actor: 'Vikram Reddy', role: 'Stock Manager', action: 'SUBMITTED_ADJUSTMENT', note: 'Requires Operations/Admin approval before ledger write-off.' }],
    },
    {
      id: 'inv-4',
      code: 'SA-092-DRF',
      title: 'Cycle Count Variance Draft · BOPP Pouches',
      subtitle: 'Packaging Store · Draft Verification',
      date: '2026-12-24',
      amount: 645,
      category: 'Stock Adjustment',
      ownerOrParty: 'Vikram Reddy',
      status: 'draft',
      fields: { warehouse: 'Packaging Store', batchNo: 'PK-092', qtyDelta: -300, mfgDate: '2026-12-01', expiryDate: '2029-12-01', reason: 'Draft count reconciliation pending recount.' },
      attachments: [],
      history: [{ id: 'hi4', timestamp: '24/12/2026, 11:00 AM', actor: 'Vikram Reddy', role: 'Stock Manager', action: 'CREATED_DRAFT', note: 'Saved draft adjustment.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin') return FULL;
    if (role === 'stock_manager') return { ...FULL, canApprove: false, canPost: false, scopeDescription: 'Stock Manager: Manage warehouse batches & submit adjustments for approval.' };
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'GM: Approve stock adjustments & view valuation.' };
    if (role === 'production_manager' || role === 'accountant') return { canView: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'Read-only stock balances & batch valuation.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA: Approved closing stock valuation only.' };
    if (role === 'sales_manager' || role === 'sales_employee') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: false, scopeDescription: 'Sales: View available sellable stock only.' };
    return DENIED('Distributors do not view internal company warehouse stock ledgers.');
  },
};

export const PRODUCTION_DEF: ModuleDefinition = {
  slug: 'production',
  route: '/production',
  moduleBadge: 'Module 8 · Manufacturing & BOM',
  name: 'Manufacturing & BOM Management',
  singularName: 'Production Batch',
  description:
    'Versioned spice BOMs, raw & packaging material issues, finished output, process wastage %, QC sign-off & job-work.',
  codePrefix: 'PB',
  hasLineItems: true,
  lineSectionTitle: 'BOM Material Inputs (Raw Spices & Packaging)',
  lineRateLabel: 'Unit Cost (₹)',
  lineTaxLabel: 'Wastage %',
  amountLabel: 'Batch Cost (₹)',
  categoryOptions: ['In-House Blending & Grinding', 'In-House Retail Packing', 'Third-Party Job Work'],
  formFields: [
    { key: 'bomVersion', label: 'BOM Version', type: 'text', required: true, placeholder: 'BOM-GM-v3' },
    { key: 'plannedKg', label: 'Planned Output (kg)', type: 'number', required: true },
    { key: 'actualKg', label: 'Actual Output (kg)', type: 'number' },
    { key: 'wastagePct', label: 'Process Wastage %', type: 'number' },
    { key: 'qcNotes', label: 'QC & Aroma Inspection Notes', type: 'textarea' },
  ],
  exportFormats: ['Batch Costing Sheet (.xlsx)', 'BOM Consumption (.xlsx)', 'Batch QC Certificate (.pdf)'],
  printTitle: 'Production Batch & QC Sheet',
  initialRecords: [
    {
      id: 'mfg-1',
      code: 'PB-224',
      title: 'MSR Royal Garam Masala 100g · 491 kg',
      subtitle: 'BOM-GM-v3 · Wastage 1.8% · QC Passed',
      date: '2026-12-20',
      amount: 187758,
      category: 'In-House Blending & Grinding',
      ownerOrParty: 'Kavitha Sharma · Plant 01',
      status: 'posted',
      fields: { bomVersion: 'BOM-GM-v3', plannedKg: 500, actualKg: 491, wastagePct: 1.8, qcNotes: 'Moisture 6.2%, aroma & mesh size passed.' },
      lines: [
        { id: 'ml1', itemLabel: 'Whole Coriander, Cumin, Black Pepper & Cloves Mix', codeOrHsn: 'RM-MIX-GM', qty: 500, rate: 350, taxOrPct: 1.8 },
        { id: 'ml2', itemLabel: 'Printed BOPP Pouch · 100g', codeOrHsn: 'PK-BOPP-100G', qty: 4910, rate: 2.15, taxOrPct: 0.5 },
      ],
      attachments: [{ id: 'am1', name: 'PB224_Lab_QC_Report.pdf', sizeLabel: '140 KB', kind: 'pdf', uploadedAt: '20/12/2026', note: 'QC signed' }],
      history: [{ id: 'hm1', timestamp: '20/12/2026, 06:00 PM', actor: 'Kavitha Sharma', role: 'Production Manager', action: 'POSTED_BATCH', note: 'FG posted to Hyderabad Central FG.' }],
    },
    {
      id: 'mfg-2',
      code: 'PB-225',
      title: 'MSR Kashmiri Mirch 500g · 1,174 kg (Pending QC)',
      subtitle: 'BOM-KM-v2 · Wastage 2.16%',
      date: '2026-12-23',
      amount: 483688,
      category: 'In-House Blending & Grinding',
      ownerOrParty: 'Kavitha Sharma · Plant 01',
      status: 'submitted',
      fields: { bomVersion: 'BOM-KM-v2', plannedKg: 1200, actualKg: 1174, wastagePct: 2.16, qcNotes: 'Awaiting ASTA color & aflatoxin lab sign-off.' },
      lines: [{ id: 'ml3', itemLabel: 'Kashmiri Whole Stemless Chilli', codeOrHsn: 'RM-KM-01', qty: 1200, rate: 395, taxOrPct: 2.1 }],
      attachments: [],
      history: [{ id: 'hm2', timestamp: '23/12/2026, 04:50 PM', actor: 'Kavitha Sharma', role: 'Production Manager', action: 'SUBMITTED_QC', note: 'Submitted batch output for QC release.' }],
    },
    {
      id: 'mfg-3',
      code: 'PB-226',
      title: 'MSR Chicken Masala 50g · Planned 360 kg (Draft)',
      subtitle: 'BOM-CM-v4 · Scheduled 25/12/2026',
      date: '2026-12-24',
      amount: 129600,
      category: 'In-House Retail Packing',
      ownerOrParty: 'Kavitha Sharma · Plant 01',
      status: 'draft',
      fields: { bomVersion: 'BOM-CM-v4', plannedKg: 360, actualKg: 0, wastagePct: 0, qcNotes: 'Material issue draft prepared.' },
      lines: [{ id: 'ml4', itemLabel: 'Chicken Masala Bulk Blend', codeOrHsn: 'WIP-CM-01', qty: 360, rate: 360, taxOrPct: 1.5 }],
      attachments: [],
      history: [{ id: 'hm3', timestamp: '24/12/2026, 09:00 AM', actor: 'Kavitha Sharma', role: 'Production Manager', action: 'CREATED_DRAFT', note: 'Drafted batch schedule.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'production_manager') return FULL;
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'GM: Review & approve batch releases.' };
    if (role === 'stock_manager' || role === 'accountant') return { canView: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'Read-only batch outputs & manufacturing cost.' };
    return DENIED('Sales, CA & Distributor roles do not access plant BOM recipes or WIP batches.');
  },
};

export const PAYMENTS_DEF: ModuleDefinition = {
  slug: 'payments',
  route: '/payments',
  moduleBadge: 'Module 9 · Payments & Collections',
  name: 'Payment Collections & Payouts',
  singularName: 'Payment Entry',
  description:
    'Cash, UPI, bank transfer, and cheque collections with proof uploads. Receivables reduce ONLY after approval.',
  codePrefix: 'CL',
  amountLabel: 'Payment Amount (₹)',
  categoryOptions: ['Customer Collection (UPI)', 'Customer Collection (Bank)', 'Customer Collection (Cheque)', 'Customer Collection (Cash)', 'Supplier Payout'],
  formFields: [
    { key: 'referenceNo', label: 'UTR / Cheque / Receipt No.', type: 'text', required: true, placeholder: 'UTR-92043918' },
    { key: 'invoiceRef', label: 'Allocated Invoice / Bill', type: 'text', required: true, placeholder: 'INV-2651' },
    { key: 'bankAccount', label: 'Bank / Cash Account', type: 'select', options: [{ label: 'HDFC Current A/c', value: 'HDFC Current A/c' }, { label: 'SBI CC A/c', value: 'SBI CC A/c' }, { label: 'Petty Cash HQ', value: 'Petty Cash HQ' }] },
    { key: 'chequeDate', label: 'Cheque / Value Date', type: 'date' },
    { key: 'remarks', label: 'Collection / Verification Notes', type: 'textarea' },
  ],
  exportFormats: ['Collection Register (.xlsx)', 'Cheque Clearance Log (.xlsx)', 'Payment Receipt (.pdf)'],
  printTitle: 'Payment Receipt / Advice',
  initialRecords: [
    {
      id: 'pay-1',
      code: 'CL-811',
      title: 'Prakash Enterprises · UTR92043918',
      subtitle: 'Bank Transfer · Allocated to INV-2651',
      date: '2026-12-24',
      amount: 84260,
      category: 'Customer Collection (Bank)',
      ownerOrParty: 'Prakash Enterprises (By Ramesh Kumar)',
      status: 'posted',
      fields: { referenceNo: 'UTR-92043918', invoiceRef: 'INV-2651', bankAccount: 'HDFC Current A/c', chequeDate: '2026-12-24', remarks: 'Matched in HDFC statement; AR reduced.' },
      attachments: [{ id: 'apy1', name: 'CL811_NEFT_Advice.pdf', sizeLabel: '112 KB', kind: 'pdf', uploadedAt: '24/12/2026', note: 'Bank credit verified' }],
      history: [{ id: 'hpy1', timestamp: '24/12/2026, 11:42 AM', actor: 'Suresh Iyer', role: 'Accountant', action: 'APPROVED_AND_POSTED', note: 'AR credited via JV-2612-083.' }],
    },
    {
      id: 'pay-2',
      code: 'CL-809',
      title: 'Kohinoor Super Stockist · Cheque #005831',
      subtitle: 'Awaiting Bank Clearance & Accounts Approval',
      date: '2026-12-24',
      amount: 118500,
      category: 'Customer Collection (Cheque)',
      ownerOrParty: 'Kohinoor Super Stockist (By Ananya Nair)',
      status: 'submitted',
      fields: { referenceNo: 'CHQ-005831 (SBI)', invoiceRef: 'INV-2645', bankAccount: 'HDFC Current A/c', chequeDate: '2026-12-26', remarks: 'AR remains unchanged until approved.' },
      attachments: [{ id: 'apy2', name: 'Cheque_005831_Scan.jpg', sizeLabel: '220 KB', kind: 'image', uploadedAt: '24/12/2026', note: 'Front scan uploaded' }],
      history: [{ id: 'hpy2', timestamp: '24/12/2026, 09:50 AM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'SUBMITTED_COLLECTION', note: 'Cheque deposited; awaiting clearance approval.' }],
    },
    {
      id: 'pay-3',
      code: 'PAY-392',
      title: 'Vijaya Flexible Packaging · Vendor Payout',
      subtitle: 'Settlement for PI-804',
      date: '2026-12-22',
      amount: 142800,
      category: 'Supplier Payout',
      ownerOrParty: 'Vijaya Flexible Packaging',
      status: 'submitted',
      fields: { referenceNo: 'NEFT-772104', invoiceRef: 'PI-804', bankAccount: 'HDFC Current A/c', chequeDate: '2026-12-22', remarks: 'Awaiting Founder payout sign-off.' },
      attachments: [],
      history: [{ id: 'hpy3', timestamp: '22/12/2026, 03:15 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'SUBMITTED_PAYOUT', note: 'Queued for Founder approval.' }],
    },
    {
      id: 'pay-4',
      code: 'CL-812-DRF',
      title: 'Agarwal Distributors · UPI Collection Draft',
      subtitle: 'Draft receipt before proof attachment',
      date: '2026-12-24',
      amount: 35000,
      category: 'Customer Collection (UPI)',
      ownerOrParty: 'Agarwal Distributors',
      status: 'draft',
      fields: { referenceNo: 'UPI-MSR904112', invoiceRef: 'INV-2650', bankAccount: 'HDFC Current A/c', chequeDate: '2026-12-24', remarks: 'Collecting UPI screenshot.' },
      attachments: [],
      history: [{ id: 'hpy4', timestamp: '24/12/2026, 12:30 PM', actor: 'Ramesh Kumar', role: 'Sales Employee', action: 'CREATED_DRAFT', note: 'Saved draft collection.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'accountant') return FULL;
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'GM: Review & approve payouts/collections.' };
    if (role === 'sales_manager' || role === 'sales_employee' || role === 'distributor')
      return { canView: true, canCreate: true, canEditDraft: true, canSubmit: true, canApprove: false, canExport: role === 'sales_manager', scopeDescription: 'Submit collections with proof; cannot self-approve.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA: Approved payment & bank entries only.' };
    return DENIED('Warehouse & Production roles do not access payment ledgers.');
  },
};

export const ACCOUNTING_DEF: ModuleDefinition = {
  slug: 'accounting',
  route: '/accounting',
  moduleBadge: 'Module 10 · Double-Entry Accounting',
  name: 'Accounting & General Ledger',
  singularName: 'Journal Entry',
  description:
    'Double-entry Chart of Accounts, balanced journals (DR = CR), bank reconciliation, Trial Balance, P&L & period locks.',
  codePrefix: 'JV',
  hasLineItems: true,
  lineSectionTitle: 'Journal Debit / Credit Lines (Must Balance)',
  lineRateLabel: 'Amount (₹)',
  lineTaxLabel: 'Side (1=Dr, 2=Cr)',
  amountLabel: 'Journal Value (₹)',
  categoryOptions: ['Auto-Posted Invoice/Payment', 'Manual Adjustment Journal', 'Depreciation / Provision', 'Bank Reconciliation'],
  formFields: [
    { key: 'fiscalPeriod', label: 'Accounting Period', type: 'text', required: true, placeholder: 'Dec 2026 (Open)' },
    { key: 'sourceRef', label: 'Source Voucher / Reference', type: 'text', required: true, placeholder: 'PROVISION-DEC-26' },
    { key: 'narration', label: 'Journal Narration', type: 'textarea', required: true },
  ],
  exportFormats: ['Trial Balance (.xlsx)', 'Profit & Loss (.pdf)', 'Balance Sheet (.pdf)', 'Journal Ledger (.xlsx)'],
  printTitle: 'Accounting Journal Voucher',
  initialRecords: [
    {
      id: 'acc-1',
      code: 'JV-2612-084',
      title: 'Sales Invoice Posting · INV-2651',
      subtitle: 'Balanced Dr AR ₹84,260 = Cr Sales + GST ₹84,260',
      date: '2026-12-24',
      amount: 84260,
      category: 'Auto-Posted Invoice/Payment',
      ownerOrParty: 'Prakash Enterprises',
      status: 'posted',
      fields: { fiscalPeriod: 'Dec 2026 (Open)', sourceRef: 'INV-2651', narration: 'Auto-posted balanced sales & output GST journal.' },
      lines: [
        { id: 'jl1', itemLabel: 'Dr 1100 · Trade Receivables (Prakash Ent.)', codeOrHsn: 'DR-1100', qty: 1, rate: 84260, taxOrPct: 1 },
        { id: 'jl2', itemLabel: 'Cr 4000 · Spice Sales Revenue', codeOrHsn: 'CR-4000', qty: 1, rate: 80248, taxOrPct: 2 },
        { id: 'jl3', itemLabel: 'Cr 2200 · Output CGST/SGST Control', codeOrHsn: 'CR-2200', qty: 1, rate: 4012, taxOrPct: 2 },
      ],
      attachments: [],
      history: [{ id: 'ha1', timestamp: '24/12/2026, 10:15 AM', actor: 'System Posting Engine', role: 'Backend', action: 'POSTED_BALANCED', note: 'assert_balanced_journal trigger passed.' }],
    },
    {
      id: 'acc-2',
      code: 'JV-2612-085',
      title: 'Dec 2026 Factory Electricity & Grinding Power Provision',
      subtitle: 'Manual Accrual Entry · Awaiting Admin Review',
      date: '2026-12-24',
      amount: 48500,
      category: 'Depreciation / Provision',
      ownerOrParty: 'Suresh Iyer',
      status: 'submitted',
      fields: { fiscalPeriod: 'Dec 2026 (Open)', sourceRef: 'PWR-DEC-26', narration: 'Monthly factory power accrual pending TSSPDCL bill.' },
      lines: [
        { id: 'jl4', itemLabel: 'Dr 5200 · Plant Power & Fuel Expense', codeOrHsn: 'DR-5200', qty: 1, rate: 48500, taxOrPct: 1 },
        { id: 'jl5', itemLabel: 'Cr 2300 · Accrued Expenses Payable', codeOrHsn: 'CR-2300', qty: 1, rate: 48500, taxOrPct: 2 },
      ],
      attachments: [],
      history: [{ id: 'ha2', timestamp: '24/12/2026, 12:10 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'SUBMITTED_JOURNAL', note: 'Routed to Founder/Admin approval.' }],
    },
    {
      id: 'acc-3',
      code: 'JV-2612-DRF',
      title: 'Draft Year-End Packaging Shrinkage Provision',
      subtitle: 'Draft Manual Journal',
      date: '2026-12-24',
      amount: 12000,
      category: 'Manual Adjustment Journal',
      ownerOrParty: 'Suresh Iyer',
      status: 'draft',
      fields: { fiscalPeriod: 'Dec 2026 (Open)', sourceRef: 'PROV-SHRINK', narration: 'Draft provision awaiting warehouse audit count.' },
      lines: [
        { id: 'jl6', itemLabel: 'Dr 5400 · Inventory Shrinkage', codeOrHsn: 'DR-5400', qty: 1, rate: 12000, taxOrPct: 1 },
        { id: 'jl7', itemLabel: 'Cr 1200 · Packaging Reserve', codeOrHsn: 'CR-1200', qty: 1, rate: 12000, taxOrPct: 2 },
      ],
      attachments: [],
      history: [{ id: 'ha3', timestamp: '24/12/2026, 01:00 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'CREATED_DRAFT', note: 'Saved draft journal.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'accountant') return FULL;
    if (role === 'general_manager') return { canView: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'GM: Read-only financial statements & exports.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA Portal Rule: Posted journals & trial balance only.' };
    return DENIED('Operational & Distributor roles do not access company General Ledger journals.');
  },
};

export const CA_PORTAL_DEF: ModuleDefinition = {
  slug: 'ca-portal',
  route: '/ca-portal',
  moduleBadge: 'Module 11 · GST & Restricted CA Portal',
  name: 'GST & Chartered Accountant Portal',
  singularName: 'GST Return / Reconciliation',
  description:
    'Restricted MFA compliance workspace for GSTR-1, GSTR-2B reconciliation, GSTR-3B filing, ARN uploads & audit exports.',
  codePrefix: 'GST',
  amountLabel: 'Tax / ITC Value (₹)',
  categoryOptions: ['GSTR-1 Outward', 'GSTR-2B Reconciliation', 'GSTR-3B Monthly Return', 'GSTR-9 Annual'],
  formFields: [
    { key: 'taxPeriod', label: 'Tax Period (MM/YYYY)', type: 'text', required: true, placeholder: '12/2026' },
    { key: 'arn', label: 'GST Portal ARN', type: 'text', placeholder: 'AA361226094812P' },
    { key: 'filedDate', label: 'Filing / Due Date', type: 'date', required: true },
    { key: 'notes', label: 'CA Reconciliation Remarks', type: 'textarea' },
  ],
  exportFormats: ['GSTR-1 JSON/Excel (.xlsx)', 'GSTR-2B Exception Report (.xlsx)', 'CA Filing Pack (.pdf)'],
  printTitle: 'GST Compliance Summary',
  initialRecords: [
    {
      id: 'gst-1',
      code: 'GSTR3B-NOV26',
      title: 'GSTR-3B Return · November 2026 (Filed)',
      subtitle: 'ARN AA361126041209K · Filed 19/12/2026',
      date: '2026-12-19',
      amount: 548200,
      category: 'GSTR-3B Monthly Return',
      ownerOrParty: 'CA Rajeshwari & Co.',
      status: 'posted',
      fields: { taxPeriod: '11/2026', arn: 'AA361126041209K', filedDate: '2026-12-19', notes: 'Nov 2026 period closed and locked.' },
      attachments: [{ id: 'ag1', name: 'GSTR3B_Nov26_Acknowledgement.pdf', sizeLabel: '210 KB', kind: 'pdf', uploadedAt: '19/12/2026', note: 'Official GST portal acknowledgement' }],
      history: [{ id: 'hg1', timestamp: '19/12/2026, 04:20 PM', actor: 'CA Rajeshwari & Co.', role: 'CA', action: 'FILED_RETURN', note: 'Uploaded ARN & locked Nov 2026 period.' }],
    },
    {
      id: 'gst-2',
      code: 'GSTR2B-DEC26',
      title: 'GSTR-2B Reconciliation · December 2026 (82% Match)',
      subtitle: '2 Supplier Exceptions Flagged for Resolution',
      date: '2026-12-24',
      amount: 518240,
      category: 'GSTR-2B Reconciliation',
      ownerOrParty: 'Suresh Iyer / CA Rajeshwari',
      status: 'submitted',
      fields: { taxPeriod: '12/2026', arn: 'Pending Filing', filedDate: '2027-01-20', notes: 'Nagarjuna GTA missing in 2B; Sree Lakshmi ₹200 variance.' },
      attachments: [],
      history: [{ id: 'hg2', timestamp: '24/12/2026, 10:00 AM', actor: 'Suresh Iyer', role: 'Accountant', action: 'SUBMITTED_TO_CA', note: 'Imported Dec 2B JSON and flagged 2 exceptions.' }],
    },
    {
      id: 'gst-3',
      code: 'GSTR1-DEC26-DRF',
      title: 'GSTR-1 Outward Working · December 2026 (Draft)',
      subtitle: '284 Approved B2B/B2C Invoices Compiled',
      date: '2026-12-24',
      amount: 1128560,
      category: 'GSTR-1 Outward',
      ownerOrParty: 'Suresh Iyer',
      status: 'draft',
      fields: { taxPeriod: '12/2026', arn: 'Not Filed Yet', filedDate: '2027-01-11', notes: 'Awaiting month-end cutoff on 31/12/2026.' },
      attachments: [],
      history: [{ id: 'hg3', timestamp: '24/12/2026, 11:30 AM', actor: 'Suresh Iyer', role: 'Accountant', action: 'GENERATED_WORKING', note: 'Compiled approved outward register.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'accountant') return FULL;
    if (role === 'chartered_accountant')
      return { canView: true, canCreate: true, canEditDraft: true, canSubmit: true, canApprove: false, canPost: false, canExport: true, scopeDescription: 'CA Portal: View approved GST registers, upload ARN/acknowledgements & export audit packs.' };
    return DENIED('GST & CA Portal is restricted to Founder, Admin, Accountant, and Chartered Accountant.');
  },
};

export const EXPENSES_DEF: ModuleDefinition = {
  slug: 'expenses',
  route: '/expenses',
  moduleBadge: 'Module 12 · Operating Expenses',
  name: 'Expense Management',
  singularName: 'Expense Claim',
  description:
    'Transport, freight, fuel, retail display, and vendor expense claims with bill attachments and approval routing.',
  codePrefix: 'EXP',
  amountLabel: 'Claim Amount (₹)',
  categoryOptions: ['Transport & Freight', 'Retail Display & BTL', 'Field Travel & Fuel', 'Courier & Admin'],
  formFields: [
    { key: 'payee', label: 'Paid To / Vendor', type: 'text', required: true, placeholder: 'Nagarjuna Logistics' },
    { key: 'gstIncluded', label: 'Eligible Input GST (INR)', type: 'number' },
    { key: 'paymentSource', label: 'Reimbursement / Payment Mode', type: 'select', options: [{ label: 'Employee Reimbursement', value: 'Employee Reimbursement' }, { label: 'Direct Vendor Payable', value: 'Direct Vendor Payable' }, { label: 'Petty Cash', value: 'Petty Cash' }] },
    { key: 'notes', label: 'Business Justification', type: 'textarea', required: true },
  ],
  exportFormats: ['Expense Register (.xlsx)', 'Claim Summary (.pdf)'],
  printTitle: 'Expense Claim Voucher',
  initialRecords: [
    {
      id: 'exp-1',
      code: 'EXP-451',
      title: 'Retail Display & BTL Banners · Hyderabad',
      subtitle: 'PrintCraft Hyderabad · GST Input ₹3,783',
      date: '2026-12-22',
      amount: 24800,
      category: 'Retail Display & BTL',
      ownerOrParty: 'Ramesh Kumar',
      status: 'posted',
      fields: { payee: 'PrintCraft Hyderabad', gstIncluded: 3783.05, paymentSource: 'Direct Vendor Payable', notes: 'Kirana store shelf strips & spice posters.' },
      attachments: [{ id: 'ae1', name: 'PrintCraft_TaxInv.pdf', sizeLabel: '185 KB', kind: 'pdf', uploadedAt: '22/12/2026', note: 'GST bill verified' }],
      history: [{ id: 'he1', timestamp: '22/12/2026, 05:00 PM', actor: 'Suresh Iyer', role: 'Accountant', action: 'POSTED_EXPENSE', note: 'Posted to Marketing Expense ledger.' }],
    },
    {
      id: 'exp-2',
      code: 'EXP-452',
      title: 'Transport & Freight · Warangal Route',
      subtitle: 'Nagarjuna Logistics · Bill Attached',
      date: '2026-12-24',
      amount: 5640,
      category: 'Transport & Freight',
      ownerOrParty: 'Ananya Nair',
      status: 'submitted',
      fields: { payee: 'Nagarjuna Logistics', gstIncluded: 268.57, paymentSource: 'Direct Vendor Payable', notes: 'Urgent dispatch freight.' },
      attachments: [{ id: 'ae2', name: 'LR_Receipt_452.jpg', sizeLabel: '140 KB', kind: 'image', uploadedAt: '24/12/2026', note: 'Lorry receipt attached' }],
      history: [{ id: 'he2', timestamp: '24/12/2026, 10:30 AM', actor: 'Ananya Nair', role: 'Sales Manager', action: 'SUBMITTED_CLAIM', note: 'Awaiting Accountant verification.' }],
    },
    {
      id: 'exp-3',
      code: 'EXP-453-DRF',
      title: 'Field Fuel & Beat Travel (Draft)',
      subtitle: 'Hyderabad West Weekly Claim',
      date: '2026-12-24',
      amount: 2150,
      category: 'Field Travel & Fuel',
      ownerOrParty: 'Ramesh Kumar',
      status: 'draft',
      fields: { payee: 'Employee Reimbursement', gstIncluded: 0, paymentSource: 'Employee Reimbursement', notes: 'Dec week 4 fuel receipts.' },
      attachments: [],
      history: [{ id: 'he3', timestamp: '24/12/2026, 12:40 PM', actor: 'Ramesh Kumar', role: 'Sales Employee', action: 'CREATED_DRAFT', note: 'Drafted field claim.' }],
    },
  ],
  getRolePermissions: (role: DemoRoleKey) => {
    if (role === 'founder' || role === 'admin' || role === 'accountant') return FULL;
    if (role === 'general_manager') return { ...FULL, canCreate: false, canEditDraft: false, scopeDescription: 'GM: Approve departmental expenses & export.' };
    if (role === 'sales_manager') return { ...FULL, canPost: false, scopeDescription: 'Sales Manager: Submit & approve field team claims.' };
    if (role === 'sales_employee' || role === 'stock_manager' || role === 'production_manager')
      return { canView: true, canCreate: true, canEditDraft: true, canSubmit: true, canApprove: false, canExport: false, scopeDescription: 'Submit & edit own draft expense claims.' };
    if (role === 'chartered_accountant') return { canView: true, approvedOnly: true, canCreate: false, canEditDraft: false, canSubmit: false, canApprove: false, canExport: true, scopeDescription: 'CA: Read-only approved expense vouchers.' };
    return DENIED('External distributors do not submit internal company expenses.');
  },
};
