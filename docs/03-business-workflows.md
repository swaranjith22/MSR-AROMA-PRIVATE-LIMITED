# 03 — End-to-End Business Workflows

**Purpose:** Document operational, financial, and governance state transitions across MSR Aroma's core business cycles. All calculations, validations, and state locks shown below are executed exclusively on the NestJS + PostgreSQL backend.

---

## 1. Common Record Lifecycle & Immutability Rule

Across transactional entities (`sales_orders`, `tax_invoices`, `purchase_orders`, `purchase_invoices`, `payments`, `expenses`, `production_batches`, `journal_entries`), the baseline status machine is:

```text
draft ──(submit)──► submitted ──(approve)──► approved ──(post*)──► posted [IMMUTABLE]
  │                     │
  └──(cancel)           └──(reject / send back)──► rejected (or returned to draft)
```
*\*Note: Depending on module configuration, `approved` and `posted` may occur atomically in one step (e.g., invoice approval posts stock + accounting) or as a distinct posting step (e.g., approved GRN vs. posted Purchase Invoice).*

**Non-Negotiable Rule:** Once a financial/stock record reaches `approved`, `posted`, or `cancelled`, database triggers (`prevent_locked_mutation`) block direct `UPDATE` or `DELETE`. Any correction requires a **Credit Note**, **Debit Note**, **Sales/Purchase Return**, **Stock Adjustment**, or **Reversing Journal Entry**.

---

## 2. Order-to-Cash (O2C) Workflow

```text
[Field Sales / Partner / Web]
   │  1. Create Sales Order (Draft)
   ▼
[Backend Pricing & Validation]
   │  - Resolve party tier (Super Stockist / Distributor / Retailer)
   │  - Apply effective Price List + MOQ slabs + eligible Schemes
   │  - Check Credit Limit & Overdue ageing
   │  - Check Warehouse Stock availability
   ▼
[Approval Gate (if triggered)] ──(Rejected)──► Returned to Draft / Cancelled
   │ (Approved)
   ▼
[Warehouse Pick & Dispatch]
   │  - Allocate Batch (FEFO/FIFO per policy)
   │  - Generate Delivery Challan (DC) & e-Way Bill (if applicable)
   ▼
[Post GST Tax Invoice] ◄── Single Atomic DB Transaction ──► [Stock Ledger OUT] + [AR & Output GST Journal]
   │
   ▼
[Delivery & POD Capture (Android/Web)]
   │  - Mark Delivered + Upload signed challan / photo / OTP
   ▼
[Collection & Settlement]
   │  - Record Cash / UPI / Bank / Cheque + Proof (Status: Submitted)
   │  - Receivables UNCHANGED until Accounts Approves
   ▼
[Collection Approved] ──► [Allocate to Invoices] + [Bank/Cash vs. AR Journal]
```

### Key Exception Branches
- **Credit Limit / Discount Override:** Order/invoice enters `approval_requests` (`Commercial` or `Financial` queue) assigned to `sales_manager` / `admin` / `super_admin` per configured rules.
- **Cheque Dishonour / Bounce:** Does not delete the approved payment; creates a governed reversal entry restoring customer receivable and optionally posting bank bounce charges.

---

## 3. Procure-to-Pay (P2P) Workflow

```text
[Purchase Manager]
   │  1. Create Purchase Order (Raw Spices / Packaging / Services)
   ▼
[PO Approval Gate] ──► Approved PO issued to Supplier (PDF)
   │
   ▼
[Warehouse Inbound / GRN] *(Gap to add to schema)*
   │  - Count received quantity, record Supplier Batch / Expiry
   │  - Create Quarantine / Pending-QC Stock Ledger IN
   ▼
[Quality Control (QC)]
   │  - Pass ──► Batch released to Available Stock
   │  - Fail ──► Quarantine / Supplier Return / Debit Note
   ▼
[Accounts: Purchase Invoice Entry]
   │  - 3-Way Match (PO vs. GRN vs. Supplier Bill)
   │  - Capture Input CGST / SGST / IGST
   ▼
[Post Purchase Invoice] ──► [Inventory/GRNI Clearing + Input GST + AP Journal]
   │
   ▼
[Supplier Payment Approval & Payout] ──► [AP vs. Bank Journal + TDS if applicable]
```

---

## 4. Manufacturing & Production (Plan-to-Produce)

```text
[Production Manager]
   │  1. Select Approved BOM Version for Output SKU
   │  2. Create Production Batch (Planned Qty, Warehouse, In-house or Third-Party)
   ▼
[Material Issue]
   │  - Validate Raw Material & Packaging Batch availability
   │  - Post `production_issue` in Stock Ledger (Qty OUT, Cost captured)
   ▼
[Production Execution]
   │  - Record actual Finished Output Qty + Actual Wastage Qty
   │  - Compare Actual vs. BOM standard wastage (flag variance if threshold exceeded)
   ▼
[Quality Check (QC)]
   │  - Inspect batch; record `qc_result` (Pass / Hold / Reject)
   ▼
[Batch Completion & Posting]
   │  - Post `production_receipt` in Stock Ledger for Finished Goods Batch
   │  - Post WIP/Production Costing Journal (Material + Packaging + Overheads per policy)
```

---

## 5. Inventory Transfer, Adjustment & Returns

### A. Inter-Warehouse Transfer
1. Stock Manager initiates Transfer Request (`Source Warehouse → Destination Warehouse`, SKUs, Batches, Quantities).
2. Approval gate (if required by policy).
3. Dispatch posts `transfer_out` from Source Warehouse (moving to In-Transit tracking).
4. Destination Warehouse verifies receipt (including any transit shortage/damage) and posts `transfer_in`.

### B. Stock Adjustment / Damage / Expiry
1. Stock Manager submits adjustment/damage/expiry entry with reason code and supporting photo/notes.
2. Routes to Operations/Admin Approval (`SA-*`).
3. Only upon approval does `stock_ledger` post `adjustment` / `damage` / `expiry` and accounting post Inventory Write-Off / Variance journal.

### C. Sales Return & Credit Note
1. Sales/Warehouse logs Return Request referencing original Invoice & Batch.
2. Warehouse receives physical return and performs QC inspection:
   - **Saleable:** Posts `sales_return` IN to available stock.
   - **Damaged/Expired:** Posts `sales_return` followed by `damage`/`expiry` (or directly to scrap/quarantine location) so damaged stock never re-enters sellable inventory.
3. Accounts/Approver approves Credit Note; system atomically locks Credit Note, reverses Output GST & Revenue/Sales Return accounts, and credits Party Ledger.

---

## 6. Expense Claim & Approval Workflow

1. Employee or Accountant submits Expense (`EXP-*`) with date, category, payee/claimant, amount, optional GST bill details, and mandatory bill attachment (presigned upload).
2. Backend checks category policy/caps and routes to `approval_requests` (e.g., Manager → Accounts/Admin).
3. Upon approval, system posts Expense + Input GST (if eligible) against Employee Payable or Cash/Bank/Vendor Payable.
4. Settlement run marks reimbursement `paid` with payment reference.

---

## 7. Double-Entry Accounting & Monthly GST Filing (including CA Portal)

```text
[Operational Transactions Posted]
  (Sales Invoices, Credit Notes, Purchase Invoices, Approved Payments, Approved Expenses, Production)
   │
   ▼  Auto-generated Balanced Journals (Server-Side)
[General Ledger & Registers]
   │  - Trial Balance, P&L, Balance Sheet
   │  - Bank Reconciliation (ERP vs. Bank Statement)
   │  - Output GST Register (GSTR-1) & Input GST Register
   ▼
[Monthly GST Reconciliation Workspace]
   │  - Accountant imports GSTR-2B file from GST Portal
   │  - Backend matches Purchase Invoices vs. 2B (Matched / Mismatched / Missing)
   │  - Exceptions resolved (follow up supplier / defer ITC)
   ▼
[Restricted CA Portal Review]
   │  - CA logs in (MFA mandatory)
   │  - Views ONLY approved invoices, approved purchases, reconciliation & financial statements
   │  - Downloads GSTR-1 / GSTR-3B summaries & audit schedules
   │  - Uploads filed ARN & official GST Acknowledgement PDF
   ▼
[Accounting Period Lock]
   │  - Period marked Filed / Closed; backdated operational edits blocked
```

---

## 8. Android Field Sync & Offline Workflow

1. **Pre-Shift Sync:** While online, Flutter app caches scoped customer master, active price lists, SKU catalog, and read-only credit/stock snapshots.
2. **Offline Capture:** Sales Executive creates draft order or collection receipt locally, generating a deterministic UUID `Idempotency-Key` and capturing local timestamp/proof photo.
3. **Reconnect & Upload:** When connectivity returns, app replays queued requests sequentially to NestJS `/api/v1`.
4. **Server Re-Validation:** Backend ignores any cached client prices/totals, recomputes authoritative price/GST/credit status, checks idempotency key to prevent duplicates, and either accepts (`submitted`/`approved`) or flags a sync conflict (e.g., price changed, credit limit exceeded, stock exhausted) for user/manager action.
