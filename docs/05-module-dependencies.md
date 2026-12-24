# 05 — Module Dependencies & Integration Map

**Purpose:** Define structural dependencies across all 19 capabilities so architecture, database migrations, API contracts, and phased development follow a deterministic build order without circular coupling.

---

## 1. Dependency Tier Architecture

```text
================================================================================
TIER 0 — PLATFORM FOUNDATION (Must exist before any business module)
  [M01] Auth, RBAC, Scopes & MFA  ◄──►  [M19] Audit Logging & Automated Backups
  [M16] Configurable Approval Engine (Core state/policy framework)
================================================================================
                                    │
                                    ▼
================================================================================
TIER 1 — MASTER DATA & ORGANIZATION
  [M13] Employee & HR Master (Reporting tree, territories, targets)
  [M04] Distribution Hierarchy & Parties (Company → SS → Dist → Ret → Cust + Suppliers)
  [M05] Products, SKUs, HSN/GST Metadata & Channel Price Lists
  [M07a] Warehouses & Locations Master
================================================================================
                                    │
          ┌─────────────────────────┼─────────────────────────┐
          ▼                         ▼                         ▼
================================================================================
TIER 2 — CORE OPERATIONAL ENGINES
  [M07b] Inventory & Batch Ledger ◄─────── [M06] Purchase, GRN & Suppliers
          ▲                                        │
          │                                        ▼
  [M08] Manufacturing, BOM & QC            [M14] Returns, Schemes & Discounts
          │                                        │
          ▼                                        ▼
  [M03] Sales Orders & GST Billing ◄───────────────┘
          │
          ▼
  [M15] Warehouse Dispatch & Delivery (DC, Transfers, POD)
================================================================================
                                    │
                                    ▼
================================================================================
TIER 3 — FINANCIAL, ACCOUNTING & COMPLIANCE CORE
  [M09] Payments & Collections (Receivables & Supplier Payouts)
  [M12] Expenses & Reimbursements
  [M10] Double-Entry Accounting & Indian GST (GL, Bank Reco, GSTR-1/2B/3B)
  [M11] Restricted Chartered Accountant (CA) Portal
================================================================================
                                    │
                                    ▼
================================================================================
TIER 4 — EXPERIENCE, ANALYTICS & OMNI-CHANNEL DELIVERY
  [M02] Founder & Admin Dashboards (Aggregated live KPIs)
  [M17] PDF & Excel Reports Engine (Sync + BullMQ Scheduled Exports)
  [M18] Flutter Android Application (Consumes Tier 0–4 REST APIs + Offline Sync)
================================================================================
```

---

## 2. Detailed Module-to-Module Dependency Matrix

| Module | Hard Prerequisites (Must Be Built First) | Soft / Bidirectional Integrations | Data / Events Emitted |
|---|---|---|---|
| **M01 Auth & RBAC** | None (Company seed) | M13 (Employee link), M04 (Partner portal link), M19 (Auth audit) | Verified JWT context (`company_id`, `user_id`, `role`, `scopes`). |
| **M02 Dashboards** | M01, M03, M07, M09, M10, M16 | M04, M08, M12, M13, M15 | Read-only aggregated KPI snapshots & drill-down links. |
| **M03 Sales & Billing** | M01, M04, M05, M07b, M10 (GL accounts), M16 | M14 (Schemes/Returns), M15 (Dispatch), M17 (Invoice PDF) | Reserved/dispatched stock events, AR & Output GST journals, Salesperson credit. |
| **M04 Distribution** | M01, M13 (Territory/Employee owners) | M03 (Credit check), M09 (Party ledger), M14 (Channel schemes) | Party hierarchy tree, credit limits/days, channel tier for price resolution. |
| **M05 Products & Pricing** | M01, M04 (Channel tiers) | M03, M06, M07, M08, M14 | Authoritative SKU unit prices, MOQ tiers, MRP, HSN & GST tax configuration. |
| **M06 Purchase & Suppliers** | M01, M04 (Suppliers), M05, M07b, M10, M16 | M08 (RM availability), M09 (Vendor payment), M14 (Debit notes) | Inbound GRN stock batches, Input GST register, AP liability journals. |
| **M07 Inventory & Warehouse** | M01, M05, M16 (Adjustments) | M03, M06, M08, M14, M15 | Immutable `stock_ledger`, batch/expiry balances, stock valuation, reorder alerts. |
| **M08 Manufacturing** | M01, M05 (BOM SKUs), M07b, M10 (WIP/FG accounts) | M04 (Third-party job-worker), M06 (RM procurement) | Material issue (`OUT`), FG batch receipt (`IN`), QC status, batch unit cost. |
| **M09 Payments & Collections** | M01, M04, M03 (Invoices), M06 (Vendor bills), M10, M16 | M13 (Collector target credit), M17 (Receipts) | Approved payment allocations, Bank/Cash vs. AR/AP journals, cheque status. |
| **M10 Accounting & GST** | M01, M03, M06, M09, M12 | M07/M08 (Inventory/COGS valuation), M11 (CA access), M17 | Balanced GL, Trial Balance, P&L, Balance Sheet, GSTR-1/2B/3B datasets. |
| **M11 CA Portal** | M01 (MFA), M03, M06, M10 | M17 (Audit/GST packs) | Filing status updates (`ARN`, `filed_on`, acknowledgement PDFs). |
| **M12 Expenses** | M01, M10, M13, M16 | M04 (Payee vendor), M09 (Reimbursement payout) | Approved expense & eligible Input GST journals. |
| **M13 Employee & HR** | M01 | M03 (Sales targets), M09 (Collection targets), M12 (Claims) | Employee reporting tree, territory scope, target vs. achievement metrics. |
| **M14 Returns & Schemes** | M01, M03, M04, M05, M07b, M10, M16 | M06 (Purchase returns) | Applied scheme discounts/freebies, Credit/Debit notes, return QC stock movements. |
| **M15 Dispatch & Delivery** | M01, M03, M07b | M18 (Android POD capture), M17 (Delivery Challan PDF) | Pick/pack status, transfer in-transit state, POD proof & delivery timestamps. |
| **M16 Approvals** | M01, M13 (Reporting chain) | All transactional modules (M03, M06, M07, M09, M12, M14) | Approval/rejection decisions triggering downstream posting. |
| **M17 PDF & Excel Reports** | M01 + Source Modules | Redis/BullMQ (Scheduled reports), S3 (Archive) | Formatted PDFs & `.xlsx` exports logged in M19. |
| **M18 Android App** | M01 + REST APIs of M03, M04, M05, M07, M09, M15, M16 | M12 (Field expenses), M13 (Attendance/Targets) | Offline-queued orders, collections, PODs, field check-ins via idempotent REST calls. |
| **M19 Audit & Backups** | M01 (Actor context) | Every module (Append-only interceptor + DB triggers) | Immutable audit log stream, scheduled DB/S3 encrypted snapshots. |

---

## 3. Critical Coupling & Transaction Boundaries

To prevent partial failures in a financial ERP, the following operations **must execute inside a single ACID PostgreSQL transaction** inside the Modular Monolith:

1. **Tax Invoice Posting (`M03 + M07 + M10 + M19`):** Lock draft invoice → validate stock & credit → insert outbound `stock_ledger` rows → insert balanced `journal_entries` + `journal_lines` → update invoice `status = 'posted'` → append `audit_logs`.
2. **Collection Approval (`M09 + M10 + M16 + M19`):** Approve `approval_requests` → update `payments.status = 'approved'` → insert `payment_allocations` → insert Bank/Cash vs. AR `journal_entries` → append `audit_logs`.
3. **Purchase Invoice Posting (`M06 + M07/GRNI + M10 + M19`):** Match PO/GRN → lock `purchase_invoices` → insert Inventory/GRNI + Input GST + AP `journal_entries` → append `audit_logs`.
4. **Production Completion (`M08 + M07 + M10 + M19`):** Verify material issue & QC pass → insert `production_receipt` in `stock_ledger` with calculated batch unit cost → insert WIP-to-FG `journal_entries` → append `audit_logs`.

---

## 4. Sequencing Implication for Quotations & Timeline

Because **M10 (Double-Entry Accounting)** and **M07 (Immutable Stock Ledger)** sit at the center of almost every operational transaction, building Sales or Purchases *without* locking down the Accounting & Inventory event contracts first would cause major rework. Therefore, the delivery roadmap ([08-development-roadmap.md](08-development-roadmap.md)) sequences Master Data + Ledger/Accounting foundations before high-velocity operational modules and mobile offline sync.
