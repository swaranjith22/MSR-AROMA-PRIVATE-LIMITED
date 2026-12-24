# 02 — Software Requirements Specification (SRS)

**Project:** MSR Aroma Enterprise Resource Planning (ERP) Platform  
**Scope:** Functional & Non-Functional Requirements across all 19 Client Pillars  
**Legend:**
- **[Baseline]** Confirmed in client prompt and/or baseline files (`architecture.md`, `api-contract.md`, `schema.sql`, `app.js`).
- **[Inferred-Gap]** Identified as structurally required to fulfill the brief, absent from `schema.sql`, awaiting client confirmation.
- **[Client-TBD]** Business/statutory rule that must NOT be assumed and requires client/CA sign-off (cross-referenced to `07-client-clarification-questions.md`).

---

## 1. Functional Requirements by Module

### Module 1: Role-Based Authentication & Authorization (`REQ-AUTH`)
- **FR-AUTH-01 [Baseline]:** Authenticate users via email or mobile number and password using secure password hashing (`argon2` or `bcrypt`), issuing short-lived JWT access tokens and revocable refresh tokens.
- **FR-AUTH-02 [Baseline]:** Enforce Multi-Factor Authentication (MFA) for privileged roles (`super_admin`, `admin`, `chartered_accountant`, and others if specified by client).
- **FR-AUTH-03 [Baseline]:** Derive `company_id` and `user_id` strictly from the verified JWT token on every request; reject any client-supplied tenant override.
- **FR-AUTH-04 [Baseline]:** Enforce combined **RBAC + Data Scopes** (`territory`, `party`, `warehouse`, `employee`) at the API service and PostgreSQL RLS layers so users only view/act on authorized records.
- **FR-AUTH-05 [Inferred-Gap]:** Support account lockout after failed attempts, active session listing/revocation, device binding/revocation for Android, and role-change session invalidation.

### Module 2: Founder & Admin Dashboards (`REQ-DASH`)
- **FR-DASH-01 [Baseline]:** Provide an executive command centre displaying period-filtered Net Sales, Sales Trend chart, Collection Rate vs. Target, Receivables Due, Stock Valuation (raw material + finished goods), Channel Performance (`Super Stockist`, `Distributor`, `Retail`), Pending Approvals count/queue, Live Activity feed, Recent Invoices, and GST Reconciliation progress.
- **FR-DASH-02 [Baseline]:** Support global quick search (`Cmd/Ctrl + K`) across customers, invoices, batches, products, and reports, respecting user data scopes.
- **FR-DASH-03 [Baseline]:** Provide role-specific dashboard views (e.g., Sales Manager sees territory/team metrics; Warehouse Manager sees dispatches, low stock, expiring batches; CA sees filing status only).
- **FR-DASH-04 [Inferred-Gap]:** Define refresh cadence and caching policy for dashboard aggregates so large ledger queries do not degrade transactional performance.

### Module 3: Sales Orders & GST Billing (`REQ-SALES`)
- **FR-SALES-01 [Baseline]:** Create, edit (in `draft`), submit, approve, and cancel Sales Orders (`sales_orders`) with line-level SKU, warehouse, quantity, price list resolution, discount, and GST preview.
- **FR-SALES-02 [Baseline]:** Enforce server-side calculation of unit price (from effective price list/channel/tier), discounts, taxable value, CGST/SGST vs. IGST (based on place of supply vs. origin state), round-off, and grand total.
- **FR-SALES-03 [Baseline]:** Validate customer credit limit, credit days / overdue blocks, and stock availability before order approval or invoice posting (exact blocking vs. approval-override rules **[Client-TBD]**).
- **FR-SALES-04 [Baseline]:** Generate GST-compliant Tax Invoices (`tax_invoices`) from approved Sales Orders (supporting partial or full invoicing) or authorized direct billing.
- **FR-SALES-05 [Baseline]:** Upon invoice posting, atomically create outbound `stock_ledger` entries (batch-wise) and balanced `journal_entries` within a single database transaction.
- **FR-SALES-06 [Baseline]:** Lock posted/approved invoices against direct edit or deletion; require Credit Notes or governed reversals for post-posting corrections.
- **FR-SALES-07 [Client-TBD]:** Determine whether B2B e-Invoicing (IRN + QR code via IRP) and automated e-Way Bill generation are required in Phase 1 based on MSR Aroma's turnover and shipment thresholds.

### Module 4: Distribution Hierarchy Management (`REQ-DIST`)
- **FR-DIST-01 [Baseline]:** Model the hierarchical channel: `Company → Super Stockist → Distributor → Retailer → Customer` alongside `Supplier` in `parties` and `territories` (multi-level territory tree).
- **FR-DIST-02 [Baseline]:** Maintain party profiles (legal name, trade name, GSTIN, PAN, contact details, parent party, assigned territory, credit limit, credit days, opening balance, active status).
- **FR-DIST-03 [Baseline]:** Track channel-wise sales performance, network outstandings, overdue ageing, and active partner counts across tiers.
- **FR-DIST-04 [Client-TBD]:** Clarify whether Super Stockists and Distributors use the system solely for primary orders/statements with MSR Aroma, or also record **secondary sales** (Super Stockist → Distributor → Retailer) and maintain partner-held virtual inventory within the ERP.

### Module 5: Products, SKUs & Pricing (`REQ-PROD`)
- **FR-PROD-01 [Baseline]:** Manage Product Categories and Product Masters classified by `raw_material`, `finished_goods`, and `packaging_material`, with HSN/SAC code, configurable GST rate, base UOM, shelf-life days, and active flag.
- **FR-PROD-02 [Baseline]:** Manage Product SKUs (`product_skus`) with unique SKU code, pack size, pack UOM, barcode, MRP, and reorder point.
- **FR-PROD-03 [Baseline]:** Manage channel-specific and date-effective Price Lists (`price_lists`, `price_list_items`) supporting minimum quantity tiers (MOQ/slab pricing) and customer-specific overrides if approved.
- **FR-PROD-04 [Client-TBD]:** Confirm UOM conversion rules (e.g., kg ↔ g, pouch ↔ jar ↔ master carton/case), MRP-based vs. margin-based pricing, and whether GST rates are strictly SKU/HSN-driven (no hardcoded defaults in production).

### Module 6: Purchase & Supplier Management (`REQ-PURCH`)
- **FR-PURCH-01 [Baseline]:** Maintain Supplier profiles (GSTIN, state code, payment terms, bank details, active status) and supplier-SKU price/lead-time associations.
- **FR-PURCH-02 [Baseline]:** Create and approve Purchase Orders (`purchase_orders`) for raw spices, packaging materials, trading goods, or job-work services.
- **FR-PURCH-03 [Inferred-Gap]:** Record Goods Receipt Notes (**GRN**) against Purchase Orders (supporting partial deliveries, batch/expiry capture, and QC hold/quarantine before stock becomes available for production or sale).
- **FR-PURCH-04 [Baseline]:** Record Supplier Purchase Invoices (`purchase_invoices`) matched against PO and GRN (3-way match tolerances **[Client-TBD]**), capturing Input CGST/SGST/IGST and locking posted bills against mutation.
- **FR-PURCH-05 [Baseline]:** Support supplier payment tracking, ageing, and debit notes/purchase returns for short/damaged receipts.

### Module 7: Inventory & Warehouse Management (`REQ-INV`)
- **FR-INV-01 [Baseline]:** Manage multiple Warehouses/Depots (factory raw store, packaging store, finished goods central warehouse, regional depots) with address/state metadata.
- **FR-INV-02 [Baseline]:** Track inventory strictly via an append-only `stock_ledger` (`quantity_in`, `quantity_out`, `unit_cost`, `movement_type`, `reference_type`, `reference_id`, `posted_by`, `posted_at`); derive on-hand balances from the ledger, never from editable quantity fields.
- **FR-INV-03 [Baseline]:** Enforce batch-level tracking (`stock_batches`) with `batch_no`, `manufactured_on`, `expires_on`, and `qc_status`.
- **FR-INV-04 [Baseline]:** Support inter-warehouse transfers (`transfer_out` / `transfer_in` including in-transit state), stock adjustments, damage write-offs, expiry quarantines, and opening stock migration—all governed by approvals where configured.
- **FR-INV-05 [Baseline]:** Trigger low-stock reorder alerts (`reorder_point`) and near-expiry alerts (e.g., configurable window such as 30/60/90 days).
- **FR-INV-06 [Client-TBD]:** Confirm batch picking rule (FEFO vs. FIFO vs. manual selection), inventory valuation method (Weighted Average vs. FIFO), and whether negative stock is strictly blocked across all movement types.

### Module 8: Manufacturing & Production (`REQ-MFG`)
- **FR-MFG-01 [Baseline]:** Maintain versioned Bills of Materials (`boms`, `bom_lines`) mapping input raw spices and packaging SKUs to output finished SKUs with expected wastage percentages.
- **FR-MFG-02 [Baseline]:** Plan and execute Production Batches (`production_batches`) at a designated warehouse, issuing raw/packaging materials to work-in-progress (WIP) and recording finished goods output and actual wastage/process loss.
- **FR-MFG-03 [Baseline]:** Record Quality Check (`QC`) inspection outcomes before finished batches are released for sale (`qc_status`: pending/passed/failed/hold).
- **FR-MFG-04 [Baseline / Client-TBD]:** Support third-party / contract manufacturing (`third_party_party_id` exists in `schema.sql`), pending confirmation of job-work material dispatch, conversion charges, and GST job-work compliance.
- **FR-MFG-05 [Client-TBD]:** Confirm production costing rules (direct material + packaging only vs. labor/power/grinding/machinery overhead absorption) and handling of multi-stage processing (cleaning/drying/roasting/grinding → bulk blend → retail packing) and by-products/rework.

### Module 9: Payments & Collections (`REQ-PAY`)
- **FR-PAY-01 [Baseline]:** Record customer collections across `cash`, `upi`, `bank_transfer`, and `cheque`, capturing reference/UTR numbers, cheque dates, and uploaded proof attachments.
- **FR-PAY-02 [Baseline]:** Enforce that submitted collections do **not** reduce customer receivables or post to final cash/bank ledgers until approved (`payments.status = 'approved'`).
- **FR-PAY-03 [Baseline]:** Support invoice-wise payment allocations (`payment_allocations`), partial payments, advance/on-account receipts, and cheque clearing/bounce reversals.
- **FR-PAY-04 [Inferred-Gap]:** Support outbound supplier and expense payments (`PAY-*`) with approval gates, payment advice, and bank account selection.

### Module 10: Double-Entry Accounting & Indian GST (`REQ-FIN`)
- **FR-FIN-01 [Baseline]:** Maintain a hierarchical Chart of Accounts (`asset`, `liability`, `equity`, `income`, `expense`) with control accounts (Accounts Receivable, Accounts Payable, Inventory, Input/Output GST ledgers) protected from arbitrary manual posting.
- **FR-FIN-02 [Baseline]:** Enforce balanced double-entry journals (`SUM(debit) = SUM(credit)`) at both application and PostgreSQL deferred constraint trigger levels (`assert_balanced_journal`).
- **FR-FIN-03 [Baseline]:** Automatically generate journal entries for posted sales invoices, credit notes, purchase invoices, debit notes, approved payments/collections, approved expenses, and production/inventory valuation events (exact accounting policy **[Client-TBD]**).
- **FR-FIN-04 [Inferred-Gap]:** Manage Fiscal Years, Accounting Periods, and period-close locks so transactions cannot be backdated into closed periods.
- **FR-FIN-05 [Baseline]:** Support Bank Reconciliation (`/bank-reconciliation`), matching ERP bank ledger entries against imported bank statements.
- **FR-FIN-06 [Baseline]:** Maintain GST Registers and Return Workspaces (`GSTR-1`, `GSTR-3B`, `GSTR-2B`, `GSTR-9`, `GSTR-9C`), including GSTR-2B JSON/Excel import, automated 2B-vs-Purchase-Register reconciliation (matched, mismatched, missing in books, missing in 2B), filing status tracking, ARN, and acknowledgement document storage.
- **FR-FIN-07 [Client-TBD]:** Confirm TDS/TCS applicability (e.g., 194C/194Q/206C), Reverse Charge Mechanism (RCM) on GTA/freight/unregistered purchases, and multi-state GSTIN handling if warehouses operate in multiple states.

### Module 11: Restricted Chartered Accountant (CA) Portal (`REQ-CA`)
- **FR-CA-01 [Baseline]:** Provide a segregated login/portal for `chartered_accountant` users protected by mandatory MFA.
- **FR-CA-02 [Baseline]:** Restrict CA visibility strictly to **approved/posted** financial and GST records: approved tax invoices, credit/debit notes, approved purchase invoices, GST returns, GSTR-2B reconciliation items, trial balance/P&L/balance sheet, and filing acknowledgements.
- **FR-CA-03 [Baseline]:** Prohibit CA users from creating, editing, approving, or cancelling operational records (sales orders, inventory, production, pricing, HR). Allow only CA-scoped actions (e.g., reviewing reconciliation exceptions, uploading/recording GST filing ARN & acknowledgements, downloading audit/compliance packs—exact write boundaries **[Client-TBD]**).

### Module 12: Expenses (`REQ-EXP`)
- **FR-EXP-01 [Baseline]:** Allow employees and accounts staff to submit operating and field expenses (transport/freight, fuel, courier, marketing/display, travel, utilities) with bill/receipt attachments.
- **FR-EXP-02 [Baseline]:** Capture supplier/payee details and GST input components (if tax invoice provided) and route through configurable approval workflows before posting to expense and payable/reimbursement ledgers.
- **FR-EXP-03 [Inferred-Gap]:** Support expense budgets/category caps, employee reimbursement settlement batches vs. direct vendor expense bills, and petty cash accounting.

### Module 13: Employee & HR Management (`REQ-HR`)
- **FR-HR-01 [Baseline]:** Maintain Employee Master linked optionally to ERP User accounts, with employee code, reporting manager hierarchy, assigned territory, designation, joining date, and employment status.
- **FR-HR-02 [Baseline / Inferred-Gap]:** Manage monthly/quarterly Sales Targets by employee/territory and calculate sales/collection achievement metrics (and incentive accruals if in scope **[Client-TBD]**).
- **FR-HR-03 [Baseline / Client-TBD]:** Track Employee Attendance (highlighted in prototype `96.2%`) and Leave Management.
- **FR-HR-04 [Client-TBD]:** Clarify whether full Payroll processing (CTC, PF/ESIC/PT/TDS deductions, payslips, salary bank payout file) is required in this ERP or only attendance + targets/incentives + summary payroll journal entry.

### Module 14: Returns, Schemes & Discounts (`REQ-RET`)
- **FR-RET-01 [Inferred-Gap]:** Manage Sales Return Requests (`SR-*`) referencing original invoices/batches, distinguishing **saleable returns** (restocked after QC) from **damaged/expired returns** (routed to damage/scrap ledger) and triggering approval-gated Credit Notes + GST reversal.
- **FR-RET-02 [Inferred-Gap]:** Manage Purchase Returns / Debit Notes to suppliers for rejected or damaged inward goods.
- **FR-RET-03 [Inferred-Gap / Client-TBD]:** Support configurable Trade Schemes & Discounts: line-item % or flat discounts, quantity slabs, free-goods/bonus-quantity schemes (e.g., Buy X get Y), display/monthly turnover rebates, and role-based discount caps requiring approval when exceeded.

### Module 15: Warehouse Dispatch & Delivery (`REQ-DISP`)
- **FR-DISP-01 [Inferred-Gap]:** Generate Pick Lists and Delivery Challans (`DC-*`) from approved Sales Orders/Invoices and Inter-Warehouse Stock Transfers (`ST-*`).
- **FR-DISP-02 [Inferred-Gap]:** Track dispatch lifecycle (`Picking → Packed → Dispatched / In Transit → Delivered / Partial / Failed`), transporter/vehicle/driver details, and e-Way Bill reference.
- **FR-DISP-03 [Inferred-Gap]:** Capture Proof of Delivery (POD) via signed challan photo, receiver name/timestamp, or OTP/signature on Android.

### Module 16: Configurable Approval Workflows (`REQ-APPR`)
- **FR-APPR-01 [Inferred-Gap]:** Provide an admin-configurable Approval Policy Engine defining rules by entity type, amount threshold, discount percentage, credit-limit breach, department/territory, and ordered multi-step approver roles.
- **FR-APPR-02 [Baseline]:** Provide a centralized Approval Queue (categorized e.g. Financial, Commercial, Operations) where authorized approvers can Approve or Reject/Send Back with mandatory notes, recording immutable `approval_history`.
- **FR-APPR-03 [Inferred-Gap]:** Prevent self-approval (maker-checker separation) and support escalation/delegation if an approver is unavailable.

### Module 17: PDF & Excel Reports (`REQ-REP`)
- **FR-REP-01 [Baseline]:** Generate formatted **PDF** documents for transactional outputs (GST Tax Invoice, Credit/Debit Note, Purchase Order, Delivery Challan, Production Batch Sheet, Payment Receipt) and analytical reports (P&L, Balance Sheet, Trial Balance, Inventory Ageing).
- **FR-REP-02 [Baseline]:** Generate **Excel (`.xlsx`)** exports for registers and reconciliations (Sales/GST Register, Purchase/ITC Register, GSTR-2B Exception Report, Party Ledger & Ageing, Stock Ledger, Target vs. Achievement, Expense Register).
- **FR-REP-03 [Baseline]:** Support scheduled report generation and delivery (email / in-app download) via background workers, respecting user scopes and watermarking/audit logging.

### Module 18: Android Application (`REQ-MOB`)
- **FR-MOB-01 [Baseline]:** Deliver a Flutter Android app communicating with the exact same NestJS REST APIs (`/api/v1`), enforcing identical server-side permissions, calculations, and validations.
- **FR-MOB-02 [Baseline]:** Support offline-resilient capture (local encrypted queue + `Idempotency-Key` sync) for field order intake, collection entry with photo proof, and delivery POD capture when network connectivity drops; server validates prices, credit, and stock upon sync.
- **FR-MOB-03 [Client-TBD]:** Confirm exact target user personas on Android (Field Sales Executive, Area Manager, Collection Executive, Warehouse/Delivery Staff, Super Stockist/Distributor/Retailer, Founder executive view) and hardware/field features (GPS check-in, barcode scan, thermal printer).

### Module 19: Audit Logging & Automated Backups (`REQ-AUD`)
- **FR-AUD-01 [Baseline]:** Record an append-only `audit_logs` entry for every state-changing write (`actor_id`, `entity_type`, `entity_id`, `action`, `before_state`, `after_state`, `request_id`, `ip`, `created_at`) plus authentication events, permission changes, approval decisions, and sensitive exports.
- **FR-AUD-02 [Inferred-Gap]:** Enforce database-level immutability on `audit_logs` (`BEFORE UPDATE OR DELETE` trigger raising exception).
- **FR-AUD-03 [Inferred-Gap]:** Configure automated encrypted PostgreSQL backups (daily full + WAL/PITR archiving) and private object storage replication/versioning, with scheduled automated restore verification drills.

---

## 2. Non-Functional Requirements (NFRs)

| Category | Requirement | Target / Control |
|---|---|---|
| **Financial Integrity** | Zero floating-point arithmetic | PostgreSQL `NUMERIC(16,2)` / `NUMERIC(14,3)` / `NUMERIC(14,4)`; deterministic rounding rules confirmed by CA. |
| **Concurrency & Idempotency** | Prevent duplicate postings on retries/offline sync | Mandatory `Idempotency-Key` header on invoice, payment, stock, and journal creation; optimistic locking (`If-Match` / `version`) on drafts. |
| **Security & Tenant Isolation** | Defense in depth | TLS 1.2+, JWT + refresh rotation, MFA on privileged roles, RBAC + scope guards + PostgreSQL RLS (`app.company_id`, `app.user_id`), private S3 buckets with short-lived presigned URLs. |
| **Performance** | Responsive operational UX | P95 API response < 300ms for transactional reads/writes; heavy PDF/Excel reports and GSTR-2B imports offloaded to BullMQ background jobs. |
| **Reliability & DR** | Data durability | Target RPO / RTO (e.g., RPO ≤ 15 min via WAL, RTO ≤ 2 hours — final SLA **[Client-TBD]**); atomic DB transactions for multi-ledger writes. |
| **Maintainability** | Modular monolith discipline | Clear NestJS module boundaries, strict TypeScript, OpenAPI/Swagger contract, versioned SQL/Prisma migrations, automated unit/integration tests for all financial/stock invariants. |
| **Compliance & Retention** | Indian statutory record retention | Immutable financial/GST records retained per Indian statutory requirements (minimum 8 years **[Client-TBD]**). |
