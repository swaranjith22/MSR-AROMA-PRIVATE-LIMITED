# 01 — Project Overview

**Project:** MSR Aroma Enterprise Resource Planning (ERP) Platform  
**Client:** MSR Aroma Private Limited (Indian Spices & FMCG Manufacturing and Distribution)  
**Document Purpose:** Executive & technical overview establishing scope, objectives, target stack, pre-approval deliverables, and baseline alignment prior to production development.  
**Status:** Discovery & Pre-Approval Architecture Phase (Production development is **on hold** pending client sign-off).

---

## 1. Executive Summary

MSR Aroma Private Limited is commissioning a unified enterprise ERP system tailored to Indian spices and FMCG manufacturing and multi-tier distribution. The platform will replace fragmented or manual operational tracking with a single, backend-governed system of record shared across a **Web ERP** (for leadership, operations, finance, warehouse, and Chartered Accountant users) and a **native-experience Android Application** (for field sales, collections, warehouse/delivery operations, and eligible channel partners, subject to client confirmation).

A core design mandate is **server-side authority**: all financial calculations, Indian GST computations, pricing and scheme evaluations, credit limit validations, approval routing, stock ledger postings, and double-entry accounting entries must execute exclusively in the backend API and PostgreSQL database—never in web or mobile clients.

---

## 2. Existing Baseline Assets in This Repository

Before full development, an initial discovery/prototype baseline exists in the repository:

| Asset | Location | Nature & Role |
|---|---|---|
| Interactive UI Prototype | `../index.html`, `../styles.css`, `../app.js` | Static front-end prototype illustrating brand direction, navigation across 11 operational modules + Approvals board, KPI cards, and modal flows using illustrative sample data. |
| Architecture Outline | `../architecture.md` | High-level stack notes, domain relationships, non-negotiable financial/stock/security controls, and 6-stage build order. |
| REST API Outline | `../api-contract.md` | Initial `/api/v1` resource map, JWT/MFA expectations, idempotency, and optimistic locking conventions. |
| PostgreSQL 16 Baseline | `../schema.sql` | Initial relational schema (tables, enums, `stock_on_hand` view, `assert_balanced_journal()` and `prevent_locked_mutation()` triggers, RLS note). |

> **Important Note on Baseline Gaps:** The prototype and `schema.sql` provide an architectural starting point, not a complete production specification. Several required capabilities—such as Goods Receipt Notes (GRNs), Dispatch/Delivery & POD, Trade Schemes/Returns, Configurable Approval Policy tables, HR/Attendance/Targets/Payroll scope, and Multi-GSTIN/Fiscal Period locks—are absent or only partially represented in `schema.sql` and must be finalized with client sign-off before coding begins.

---

## 3. Business Objectives

1. **End-to-End Distribution Visibility:** Connect primary and channel workflows across `Company → Super Stockist → Distributor → Retailer → Customer` with territory, credit, and pricing governance.
2. **Real-Time Batch & Inventory Accuracy:** Track raw materials, packaging materials, and finished goods by warehouse and batch/expiry using an append-only `stock_ledger` rather than mutable stock counters.
3. **Manufacturing & Yield Traceability:** Standardize Bills of Materials (BOMs), production batch execution, material consumption, output/wastage tracking, quality checks (QC), and manufacturing cost capture (including potential third-party/contract manufacturing).
4. **GST-Compliant Billing & Audit-Ready Accounting:** Enforce automated double-entry accounting, immutable posted financial documents, credit-note/reversal governance, and structured Indian GST compliance (`GSTR-1`, `GSTR-3B`, `GSTR-2B` reconciliation, `GSTR-9`/`9C` readiness).
5. **Governed Approvals & Accountability:** Route sensitive commercial, financial, and inventory exceptions (discounts, credit overrides, collections, expenses, stock adjustments) through configurable approval policies with full audit trails.
6. **Controlled Chartered Accountant (CA) Collaboration:** Provide a restricted, read/filing-focused portal where the CA accesses only approved financial and GST artifacts without altering operational transactions.
7. **Unified Web & Mobile Operations:** Power Web and Android workflows from a single NestJS + PostgreSQL backend so field activity and head-office ledgers stay consistent.

---

## 4. Complete Client Scope (19 Core Functional Pillars)

Every requirement from the original client brief is preserved below:

| # | Capability Area | Summary Scope |
|---|---|---|
| 1 | Role-based authentication & authorization | Secure login, JWT/refresh sessions, MFA for privileged roles, RBAC paired with territory/party/warehouse/employee scopes. |
| 2 | Founder and admin dashboards | Executive KPIs (sales, collections, receivables, stock valuation, channel performance, pending approvals, live activity, GST status). |
| 3 | Sales orders and GST billing | Order capture, stock/credit checks, GST tax invoice generation, credit notes, server-side pricing & tax computation. |
| 4 | Distribution hierarchy management | `Company → Super Stockist → Distributor → Retailer → Customer` master hierarchy, territories, credit limits/days, partner onboarding. |
| 5 | Products, SKUs and pricing | Categories, products (raw/packaging/finished), HSN codes, SKUs (pack sizes, barcodes, MRP, reorder levels), channel/tier/date-effective price lists. |
| 6 | Purchase and supplier management | Supplier master, purchase orders, inbound receipts (GRN), supplier purchase invoices, input GST capture, payables. |
| 7 | Inventory and warehouse management | Multi-warehouse tracking, batch/expiry/QC status, immutable stock ledger, transfers, adjustments, damage/expiry write-offs. |
| 8 | Manufacturing and production | Versioned BOMs, production batches, raw/packaging issue, finished output & wastage recording, QC sign-off, batch costing (plus third-party production if applicable). |
| 9 | Payments and collections | Cash, UPI, bank transfer, and cheque receipts with proof uploads; approval-gated invoice allocation; supplier payouts; customer/supplier ledgers. |
| 10 | Double-entry accounting and Indian GST | Chart of accounts, automated & manual balanced journals, P&L/Balance Sheet/Trial Balance, bank reconciliation, GST registers & returns. |
| 11 | Restricted Chartered Accountant portal | Segregated portal restricted to approved invoices, approved purchases, GST registers/reconciliation, filing docs/ARNs, and audit exports. |
| 12 | Expenses | Operating & field expense claims, GST input capture (where eligible), bill attachments, approval workflows, and ledger posting. |
| 13 | Employee and HR management | Employee directory, reporting hierarchy, territory assignment, attendance/leave, sales targets & incentives (and payroll scope to be confirmed). |
| 14 | Returns, schemes and discounts | Sales/purchase returns, damaged/expired goods handling, trade schemes (slab/quantity/free goods/credit notes), governed discounts. |
| 15 | Warehouse dispatch and delivery | Picking, packing, delivery challans, inter-warehouse transfers, route/vehicle dispatch, Proof of Delivery (POD), e-Way Bill readiness. |
| 16 | Configurable approval workflows | Rule-driven multi-level approvals across sales, discounts, credit limits, collections, expenses, purchases, and stock adjustments. |
| 17 | PDF and Excel reports | Standardized operational, financial, inventory, GST, and management reports exportable in PDF and Excel formats (on-demand & scheduled). |
| 18 | Android application | Flutter mobile app sharing the single backend/DB for field sales, collections, approvals/dashboards, warehouse/delivery, and/or channel partners (roles TBD). |
| 19 | Audit logging and automated backups | Append-only before/after audit trails across writes and sensitive reads/exports, automated encrypted database/object backups, and tested restore procedures. |

---

## 5. Proposed Technology Stack

| Layer | Technology Choice | Architectural Role |
|---|---|---|
| Web Frontend | **Next.js, TypeScript, Tailwind CSS, shadcn/ui** | Role-aware Web ERP for Founder/Admin, Sales, Finance, Warehouse, HR, and CA portals. |
| Mobile App | **Flutter** | Android application consuming the same REST APIs, with offline capture/sync queue where required. |
| Backend API | **NestJS, TypeScript** (Modular Monolith) | Single authoritative business-logic tier, REST APIs (`/api/v1`), RBAC/scope guards, workflow engine, and posting services. |
| Database | **PostgreSQL (16)** | Transactional system of record using `NUMERIC` precision, triggers, constraints, and Row-Level Security (RLS). |
| ORM / Data Access | **Prisma** (+ raw SQL migrations for triggers/views/RLS) | Type-safe data access paired with versioned SQL migrations for PostgreSQL-native financial controls. |
| Async Jobs / Cache | **Redis + BullMQ** *(recommended from baseline)* | Background PDF/Excel generation, scheduled reports, notifications, GSTR-2B parsing, and retryable jobs. |
| File Storage | **S3-compatible private object storage** *(recommended from baseline)* | Encrypted storage for payment proofs, expense bills, POD photos, GST ARNs, and generated reports via signed URLs. |
| Deployment | **Docker** (Docker Compose / container orchestration) | Reproducible multi-container deployment across staging and production environments. |

---

## 6. Pre-Approval Gate & Required Client Deliverables

Per client instruction, **full production development will NOT start** until the client reviews and approves the following pre-development package:

1. **System & Requirement Blueprint** (this `docs/` documentation suite).
2. **UI/UX Designs** (wireframes / high-fidelity Figma screens covering Web ERP portals and Android mobile flows, extending the HTML prototype).
3. **Database Architecture** (validated ERD and finalized PostgreSQL + Prisma schema covering all 19 modules).
4. **Module-Wise Quotation** (commercial breakdown tied to confirmed scope and clarified requirements).
5. **Delivery Timeline** (phased roadmap with milestones, dependencies, and UAT/go-live gates).

---

## 7. Guiding Principles & Non-Invention Rule

- **Zero Invented Statutory or Accounting Rules:** This documentation does **not** assume GST tax slabs, HSN codes, TDS/TCS applicability, e-Invoicing/e-Way Bill thresholds, inventory valuation methods (FIFO vs. weighted average), or credit/scheme settlement policies. Every statutory or accounting rule is marked for confirmation by MSR Aroma's leadership and Chartered Accountant in [07-client-clarification-questions.md](07-client-clarification-questions.md).
- **Immutability Over Silent Edits:** Approved or posted financial and stock records are never overwritten; corrections occur exclusively through credit notes, debit notes, returns, or reversing entries.
- **Single Source of Truth:** Web and Android share identical business rules, validation gates, and PostgreSQL state.
