import { AuditRecord, DocumentRecord, GstFilingRecord, GstNoticeRecord, JournalRecord } from '@/types/final';

export const INITIAL_JOURNALS: JournalRecord[]=[
 {id:'jr-1',voucherNumber:'JV-2026-001',date:'2026-12-20',voucherType:'Sales',narration:'Illustrative approved invoice posting.',status:'Posted',lines:[
  {accountCode:'1201',accountName:'Trade Receivables',debitPaise:101850,creditPaise:0},
  {accountCode:'4101',accountName:'Product Sales',debitPaise:0,creditPaise:97000},
  {accountCode:'2201',accountName:'CGST / SGST Payable',debitPaise:0,creditPaise:4850},
 ]},
 {id:'jr-2',voucherNumber:'PV-2026-001',date:'2026-12-23',voucherType:'Purchase',narration:'Illustrative eligible purchase invoice posting.',status:'Pending Approval',lines:[
  {accountCode:'5101',accountName:'Purchases',debitPaise:390476,creditPaise:0},
  {accountCode:'1301',accountName:'Input GST',debitPaise:19524,creditPaise:0},
  {accountCode:'2101',accountName:'Supplier Payables',debitPaise:0,creditPaise:410000},
 ]},
];

export const INITIAL_GST_FILINGS:GstFilingRecord[]=[
 {id:'gst-1',returnType:'GSTR-1',financialYear:'FY 2026-27',taxPeriod:'November 2026',dueDate:'2026-12-11',status:'Filed',arn:'DEMO-ARN-PLACEHOLDER-001',filedDate:'2026-12-10'},
 {id:'gst-2',returnType:'GSTR-3B',financialYear:'FY 2026-27',taxPeriod:'November 2026',dueDate:'2026-12-20',status:'Under review',arn:'',filedDate:''},
 {id:'gst-3',returnType:'GSTR-2B',financialYear:'FY 2026-27',taxPeriod:'November 2026',dueDate:'2026-12-14',status:'Ready for filing',arn:'',filedDate:''},
];
export const INITIAL_GST_NOTICES:GstNoticeRecord[]=[
 {id:'notice-1',number:'DEMO-NOTICE-2026-001',issueDate:'2026-12-18',dueDate:'2027-01-17',status:'Open',summary:'Illustrative reconciliation clarification notice. No official submission.'},
];
export const INITIAL_AUDIT_RECORDS:AuditRecord[]=[
 {id:'audit-1',timestamp:'24/12/2026 14:30:10',actor:'Meenakshi Verma',role:'Operations Admin',module:'Invoice',action:'Approved',recordId:'MSR-INV-2026-001',previousValue:'Pending Bill Approval',updatedValue:'Approved'},
 {id:'audit-2',timestamp:'24/12/2026 13:12:44',actor:'Ramesh Kumar',role:'Sales Employee',module:'Payment',action:'Submitted',recordId:'MSR-RCP-2026-001',previousValue:'-',updatedValue:'Pending Approval'},
 {id:'audit-3',timestamp:'24/12/2026 11:05:20',actor:'Vikram Reddy',role:'Stock Manager',module:'Inventory',action:'Posted movement',recordId:'MOV-003',previousValue:'460 units',updatedValue:'440 units'},
];
export const INITIAL_DOCUMENTS:DocumentRecord[]=[
 {id:'doc-1',name:'MSR-INV-2026-001-DEMO.pdf',category:'Sales Invoice',recordId:'MSR-INV-2026-001',uploadedAt:'2026-12-20',restrictedTo:['SUPER_ADMIN','ADMIN','ACCOUNTANT','CA','DISTRIBUTOR','RETAILER']},
 {id:'doc-2',name:'B2B-Purchase-Summary-DEMO.xlsx',category:'Purchase Invoice',recordId:'PINV-2026-001',uploadedAt:'2026-12-23',restrictedTo:['SUPER_ADMIN','ADMIN','ACCOUNTANT','CA','PURCHASE_MANAGER']},
 {id:'doc-3',name:'Dispatch-Challan-DEMO.pdf',category:'Delivery Challan',recordId:'DC-2026-001',uploadedAt:'2026-12-24',restrictedTo:['SUPER_ADMIN','ADMIN','STOCK_MANAGER','SALES_EMPLOYEE','DISTRIBUTOR','RETAILER']},
];
