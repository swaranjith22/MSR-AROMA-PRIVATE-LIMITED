# 10 — Acceptance Criteria & Verification Gates

**Purpose:** Define objective, verifiable acceptance criteria for both the **Pre-Approval Design Package** and every **Production Module & Non-Functional Control** prior to UAT and go-live sign-off.

---

## 1. Pre-Approval Package Acceptance Criteria (Phase 0 Gate)

Full development is authorized **only when**:
1. **Requirements & Clarifications:** All 27 items in [07-client-clarification-questions.md](07-client-clarification-questions.md) are answered and signed off by MSR Aroma and its CA.
2. **UI/UX Designs:** Clickable designs cover every role workspace (Founder/Admin, Sales, Warehouse, Production, Accounts, HR, Restricted CA Portal, and Android app screens) and are approved by client stakeholders.
3. **Database Architecture:** Updated ERD and PostgreSQL/Prisma schema cover all 19 modules with zero unresolved entity/relationship gaps, reviewed by a senior developer/architect.
4. **Quotation & Timeline:** Module-wise commercial quotation and phase schedule are signed off.

---

## 2. Module-Level Production Acceptance Criteria (UAT)

| # | Module | Verifiable Acceptance Criteria |
|---|---|---|
| **1** | **Auth & RBAC** | - Login succeeds with valid credentials; invalid tenant parameter in payload/query is ignored or rejected.<br>- MFA enforced for `super_admin`, `admin`, `chartered_accountant`.<br>- Territory/party/warehouse-scoped users cannot read or mutate out-of-scope records via UI or direct REST calls (HTTP 403/404 verified by automated tests). |
| **2** | **Founder & Admin Dashboards** | - KPIs (Net Sales, Collections, Receivables, Stock Value, Channel split, Pending Approvals, GST reconciliation) match underlying posted ledger queries to the exact paisa (`NUMERIC(16,2)`).<br>- Global search (`Cmd/Ctrl + K`) returns only scope-permitted records. |
| **3** | **Sales Orders & GST Billing** | - Client-submitted price/tax overrides are ignored; backend computes authoritative price, discount, CGST/SGST or IGST, and grand total.<br>- Posting an invoice creates outbound `stock_ledger` and balanced `journal_entries` atomically; failed stock check rolls back the entire transaction.<br>- Posted invoices cannot be edited or deleted via API or direct SQL (`prevent_locked_mutation`). |
| **4** | **Distribution Hierarchy** | - Full hierarchy (`Company → Super Stockist → Distributor → Retailer → Customer`) renders accurately with parent-child mapping, territory assignment, credit limit/days, and accurate outstanding balance. |
| **5** | **Products, SKUs & Pricing** | - Price resolution honors channel tier, effective date window, and MOQ slab.<br>- HSN codes and CA-confirmed GST rates are enforced per product/SKU with zero hardcoded fallback rates. |
| **6** | **Purchases & Suppliers** | - PO → GRN (with batch/expiry/QC hold) → Purchase Invoice 3-way match functions end to end.<br>- Posted purchase invoices capture Input CGST/SGST/IGST accurately and are immutable. |
| **7** | **Inventory & Warehouses** | - Stock-on-hand equals `SUM(quantity_in - quantity_out)` from `stock_ledger`; direct balance edits are impossible.<br>- Batch/expiry tracking, low-stock alerts, near-expiry alerts, inter-warehouse transfers, and approval-gated adjustments/damage/expiry work as specified. |
| **8** | **Manufacturing & Production** | - Versioned BOM consumption posts `production_issue`; finished output & wastage post `production_receipt` upon QC sign-off.<br>- Calculated batch unit cost reconciles with issued raw/packaging costs (+ approved overheads if enabled). |
| **9** | **Payments & Collections** | - Collections (`cash`, `upi`, `bank_transfer`, `cheque`) require proof where configured and do **not** reduce customer outstanding until `approved`.<br>- Partial allocations, cheque bounce reversals, and supplier payouts update ledgers accurately. |
| **10** | **Double-Entry Accounting & GST** | - Every posted journal satisfies `SUM(debit) = SUM(credit)` (verified by DB deferred trigger).<br>- Trial Balance balances (`Debits = Credits`), P&L and Balance Sheet reconcile with GL, Bank Reconciliation matches statements, and GSTR-2B import flags exact matches vs. exceptions.<br>- Transactions cannot be posted into closed accounting periods. |
| **11** | **Restricted CA Portal** | - CA login enforces MFA and displays **only** approved invoices, approved purchases, GST registers/reconciliations, financial statements, and filing docs.<br>- Automated tests prove CA tokens receive `403 Forbidden` on draft orders, inventory mutations, pricing, and HR endpoints. |
| **12** | **Expenses** | - Expense claims with uploaded bill attachments route through approvals and post accurate Expense/Input GST/Payable journals only after approval. |
| **13** | **Employee & HR** | - Employee directory, reporting manager tree, territory linkage, attendance/leave (per confirmed scope), and sales target vs. achievement reports match underlying posted data. |
| **14** | **Returns, Schemes & Discounts** | - Sales returns route through physical QC (saleable restock vs. damaged scrap) before Credit Note posting.<br>- Configured schemes and discount caps apply deterministically on server and trigger approvals when exceeded. |
| **15** | **Warehouse Dispatch & Delivery** | - Pick lists, Delivery Challans (`DC-*`), and Inter-Warehouse Transfers (`ST-*`) track status through Delivered with captured POD proof (photo/signature/OTP per confirmed rule). |
| **16** | **Configurable Approvals** | - Admins can configure approval thresholds/chains without code changes; maker-checker prevents self-approval; every approve/reject decision writes immutable `approval_history`. |
| **17** | **PDF & Excel Reports** | - All core transactional PDFs (Tax Invoice, Credit/Debit Note, PO, DC, Payment Receipt) and `.xlsx` registers match on-screen totals and respect user data scopes.<br>- Scheduled reports deliver reliably via background queue. |
| **18** | **Android Application** | - Consumes shared NestJS `/api/v1` endpoints; offline orders/collections/PODs sync reliably with `Idempotency-Key` (zero duplicates on network retry) and surface server price/credit/stock conflicts cleanly. |
| **19** | **Audit Logging & Backups** | - Every state-changing write and sensitive auth/export event creates an append-only `audit_logs` row (`before_state`, `after_state`, `actor_id`, `request_id`, `ip`).<br>- Automated encrypted DB + object storage backup runs on schedule and passes an end-to-end restore drill to a clean test environment within target RPO/RTO. |

---

## 3. Cross-Cutting Non-Functional Sign-Off Checklist

- [ ] **Zero Floating-Point Money:** All currency columns verified as PostgreSQL `NUMERIC` and handled via `Decimal` in TypeScript.
- [ ] **Idempotency & Concurrency:** Duplicate `Idempotency-Key` returns original response without double-posting; stale `version` / `If-Match` returns `409 Conflict`.
- [ ] **Private Media Security:** Attachments stored in private S3 bucket; accessible only via short-lived authenticated presigned URLs.
- [ ] **Docker Reproducibility:** Complete stack (`web`, `api`, `worker`, `postgres`, `redis`, `proxy`) boots cleanly via Docker with healthchecks and environment validation.
