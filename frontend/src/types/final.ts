export type JournalStatus = 'Draft' | 'Pending Approval' | 'Posted' | 'Reversed';
export interface JournalLine { accountCode: string; accountName: string; debitPaise: number; creditPaise: number }
export interface JournalRecord { id:string; voucherNumber:string; date:string; voucherType:'Sales'|'Purchase'|'Receipt'|'Payment'|'Contra'|'Journal'|'Debit Note'|'Credit Note'; narration:string; status:JournalStatus; lines:JournalLine[] }

export interface GstFilingRecord { id:string; returnType:'GSTR-1'|'GSTR-3B'|'GSTR-2B'|'GSTR-9'|'GSTR-9C'; financialYear:string; taxPeriod:string; dueDate:string; status:'Draft'|'Under review'|'Ready for filing'|'Filed'|'Overdue'; arn:string; filedDate:string }
export interface GstNoticeRecord { id:string; number:string; issueDate:string; dueDate:string; status:'Open'|'Under review'|'Closed'; summary:string }
export interface AuditRecord { id:string; timestamp:string; actor:string; role:string; module:string; action:string; recordId:string; previousValue:string; updatedValue:string }
export interface DocumentRecord { id:string; name:string; category:'Sales Invoice'|'Purchase Invoice'|'Payment Proof'|'Receipt'|'Expense Bill'|'Delivery Challan'|'GST Acknowledgement'|'GST Notice'|'Employee Document'; recordId:string; uploadedAt:string; restrictedTo:string[] }
