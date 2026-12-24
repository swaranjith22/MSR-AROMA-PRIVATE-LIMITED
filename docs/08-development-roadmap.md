# 08 — Phased Development Roadmap & Quotation Structure

**Purpose:** Define the pre-approval gate, phased delivery sequence, module dependencies, and module-wise quotation/timeline framework for client review.  
**Governance Rule:** **Production development does NOT begin until Phase 0 deliverables are formally approved by MSR Aroma Private Limited.**

---

## Prototype Implementation Status

- **Product & SKU Management:** Implemented as an interactive mock frontend across `/products`, `/products/skus`, `/products/pricing`, and `/products/[productId]`.
- **Data scope:** Centralized Zustand mock records include the seven required finished products, five standard pack variants per finished product, raw materials, packaging materials, stock, price history, future prices, and role-specific previews.
- **Prototype boundary:** No PostgreSQL writes, database migrations, Android implementation, or sales invoice builder are included.
- **Validation:** Production build, TypeScript typecheck, and lint checks are used to verify the implemented frontend.

---

## 1. Phase 0 — Pre-Approval Discovery & Design Gate *(Mandatory Before Coding)*

| Deliverable | Owner | Output | Exit Gate |
|---|---|---|---|
| **0.1 Requirement & Policy Lock** | BA + ERP Consultant + Client + CA | Signed responses to [07-client-clarification-questions.md](07-client-clarification-questions.md) (GST, valuation, HR/payroll, secondary sales, approvals). | Written client & CA sign-off. |
| **0.2 UI/UX Designs** | UI/UX Designer + Product Lead | Interactive wireframes & high-fidelity designs (Web ERP + CA Portal + Flutter Android screens), extending the baseline prototype aesthetic. | Design sign-off by Founder/Users. |
| **0.3 Database Architecture** | Solution Architect | Complete ERD & finalized PostgreSQL 16 + Prisma schema resolving all gaps in `schema.sql` (GRN, Dispatch/POD, Schemes, Approvals, HR, Periods, RLS). | Senior Dev & Architect sign-off. |
| **0.4 Module-Wise Quotation & Timeline** | Technical PM | Final fixed/milestone commercial quotation & locked calendar dates based on confirmed Phase 1 vs. Phase 2 scope. | PO / Contract & Milestone Approval. |

---

## 2. Production Implementation Phases *(Executed Only After Phase 0 Approval)*

Following [05-module-dependencies.md](05-module-dependencies.md) and `../architecture.md`, production delivery is organized into **6 sequential/overlapping build waves**:

### Phase 1 — Platform Core, Security & Master Data
- **Modules Covered:** M01 (Auth, RBAC, Scopes, MFA), M19 (Audit Log Engine & Backup Automation baseline), M16 (Approval Policy Framework), M04 (Territories & Distribution Hierarchy Master), M05 (Products, SKUs, HSN, Price Lists), M07a (Warehouses), M13a (Employee Master & Scopes).
- **Engineering Focus:** Docker baseline, NestJS modular monolith scaffold, Prisma + SQL migrations (RLS, triggers, `NUMERIC` precision), Next.js shell + `shadcn/ui` design system, CI/CD & automated test harness.
- **Milestone Output:** Authenticated Admin/Founder workspace with full master data setup and verified RBAC/scope/audit enforcement.

### Phase 2 — Order-to-Cash, Collections & Core Approvals
- **Modules Covered:** M03 (Sales Orders & GST Billing), M09 (Customer Collections & Allocations), M14a (Discounts & Basic Schemes), M16 (Sales/Discount/Credit/Collection Approval Queues), M17a (Tax Invoice & Receipt PDFs).
- **Engineering Focus:** Server-side pricing/GST engine, idempotency keys, optimistic locking, credit-limit validation, immutable posted invoices, approval-gated receivables reduction.
- **Milestone Output:** End-to-end Web Order → Approval → GST Tax Invoice → Collection → Party Ledger cycle operational.

### Phase 3 — Inventory, Purchases, Manufacturing & Dispatch
- **Modules Covered:** M07b (Immutable Batch/Expiry Stock Ledger), M06 (Suppliers, POs, GRNs, Purchase Invoices), M08 (BOMs, Production Batches, Material Issue, Output/Wastage, QC), M14b (Sales/Purchase Returns & Advanced Schemes), M15 (Stock Transfers, Delivery Challans, POD).
- **Engineering Focus:** Atomic stock postings, FEFO/FIFO batch allocation, 3-way PO/GRN/Bill matching, batch costing, quarantine/QC holds.
- **Milestone Output:** Full factory-to-warehouse-to-customer physical & financial inventory traceability.

### Phase 4 — Double-Entry Accounting, Expenses, HR & Restricted CA Portal
- **Modules Covered:** M10 (Chart of Accounts, Auto & Manual Journals, Trial Balance, P&L, Balance Sheet, Bank Reconciliation, GSTR-1/3B/2B Reconciliation), M11 (Restricted CA Portal with MFA), M12 (Expenses & Claims), M13b (Attendance, Sales Targets, Incentives / confirmed HR scope), M02 (Live Founder & Role Dashboards), M17b (Full PDF/Excel Report Suite & BullMQ Scheduler).
- **Engineering Focus:** Accounting period locks, deferred balanced-journal enforcement, GSTR-2B parser & exception matcher, CA strict read/filing isolation, dashboard aggregate performance.
- **Milestone Output:** Audit-ready books, reconciled GST returns, CA portal, and executive command centre.

### Phase 5 — Flutter Android Application & Offline Synchronization
- **Modules Covered:** M18 (Android App for confirmed roles: e.g., Field Sales, Collections, Warehouse/Delivery POD, optional Partner/Executive views).
- **Engineering Focus:** Shared `/api/v1` REST integration, local encrypted SQLite queue, `Idempotency-Key` outbox sync, server conflict resolution, camera/proof uploads via S3 presigned URLs, APK/Play Store signing.
- **Milestone Output:** Field-tested Android app synchronized with Web ERP.

### Phase 6 — Hardening, Data Migration, UAT & Production Go-Live
- **Modules Covered:** All 19 Modules + M19 Production Disaster Recovery & Backup Drills.
- **Engineering Focus:** Opening balance/master/stock data migration scripts + reconciliation sign-off, security & RBAC penetration review, load testing, User Acceptance Testing (UAT), role-based user training, production Docker deployment, backup-restore verification drill, and hypercare handover.
- **Milestone Output:** Production Go-Live Sign-off.

---

## 3. Module-Wise Quotation & Effort Framework *(Template for Client Commercial Proposal)*

*Note: Exact commercial figures (INR) and calendar dates will be populated into this structure upon completion of Phase 0.1–0.3 clarifications (specifically secondary-sales depth, HR/Payroll depth, GST IRP/e-Way API integration, and Android persona count).*

| Quotation Line Item | Included Modules | Primary Effort Drivers (Affecting Final Quote) | Estimated Relative Effort Share | Target Phase |
|---|---|---|---|---|
| **Q0. Pre-Approval Package** | UI/UX + DB Architecture + Specs | Number of web & mobile screens; confirmation of secondary sales & HR depth. | Pre-project fixed fee | Phase 0 |
| **Q1. Platform Core, Auth & Masters** | M01, M04, M05, M07a, M13a, M16 (Core), M19 (Core) | Custom role count, multi-GSTIN branches, legacy master cleanup. | ~14–16% | Phase 1 |
| **Q2. Sales, Billing, Pricing & Schemes** | M03, M14 | Complexity of trade schemes (slabs/freebies), e-Invoice/e-Way API vs. manual export. | ~15–18% | Phase 2 & 3 |
| **Q3. Purchase, Inventory & Dispatch** | M06, M07b, M15 | GRN/QC depth, FEFO enforcement, multi-warehouse transit, POD workflow. | ~14–16% | Phase 3 |
| **Q4. Manufacturing & QC** | M08 | Single-stage vs. multi-stage WIP, overhead absorption, third-party job-work. | ~8–11% | Phase 3 |
| **Q5. Payments, Expenses, Accounting, GST & CA** | M09, M10, M11, M12 | Auto-posting rules complexity, GSTR-2B reconciliation, TDS/RCM, bank reco format. | ~18–22% | Phase 2 & 4 |
| **Q6. HR, Attendance, Targets & Incentives** | M13b | Attendance/targets only vs. full statutory Indian payroll. | ~5–10% *(scope-dependent)* | Phase 4 |
| **Q7. Dashboards & PDF/Excel Reports** | M02, M17 | Number of custom printable templates & scheduled Excel/PDF packs. | ~6–8% | Phase 2 & 4 |
| **Q8. Flutter Android App** | M18 | Number of role modes (Field Sales, Delivery POD, Partner Portal) & offline conflict rules. | ~14–18% | Phase 5 |
| **Q9. Migration, UAT, Docker & DR** | M19 (Backups/DR) + Rollout | Legacy data volume/cleanliness, cloud/on-prem setup, training days. | ~7–9% | Phase 6 |

---

## 4. Target Timeline Estimation Basis

A complete enterprise ERP of this breadth (19 modules + shared NestJS/PostgreSQL core + Next.js Web + CA Portal + offline-capable Flutter Android app) typically spans **multiple structured milestones across ~20–28 weeks** post-Phase 0 sign-off depending on team size and the optional scopes confirmed in [07-client-clarification-questions.md](07-client-clarification-questions.md). A locked week-by-week Gantt schedule will be issued with the commercial quotation at the end of Phase 0.
