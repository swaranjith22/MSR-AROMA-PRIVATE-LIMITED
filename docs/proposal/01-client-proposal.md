# Client Proposal — MSR Aroma Private Limited Enterprise ERP

**Prepared For:** Management & Leadership, MSR Aroma Private Limited  
**Project:** End-to-End Spices & FMCG Manufacturing and Distribution ERP (Web ERP + Restricted CA Portal + Android Application)  
**Proposal Stage:** Pre-Development Commercial & Technical Proposal (Post-Discovery, Clickable Prototype & Database Architecture Review)  
**Date:** 24/12/2026  
**Validity:** `[ENTER_VALIDITY_DAYS]` days from formal submission  

> **Commercial Integrity Notice:** All effort estimates in this proposal are expressed in **Person-Days** across **MVP** and **Complete ERP** tracks. Commercial INR totals are intentionally driven by an **editable rate table** in [02-estimation-worksheet.md](02-estimation-worksheet.md) and [msr-aroma-estimation-worksheet.csv](msr-aroma-estimation-worksheet.csv); no team day-rates or third-party vendor subscription fees have been fabricated without client/vendor confirmation.

---

## 1. Executive Summary

MSR Aroma Private Limited operates across raw spice procurement, grinding/blending/packaging manufacturing, multi-warehouse inventory, and a 5-tier Indian FMCG distribution network (`Company → Super Stockist → Distributor → Retailer → Customer`). To unify operations, enforce Indian GST compliance, protect financial accuracy, and empower field teams, we propose building a custom, backend-authoritative **Enterprise Resource Planning (ERP) Platform**.

Prior to this proposal, the discovery & pre-approval assets have already been delivered in this repository for client review:
- **Requirements, Workflows, Roles & Risk Documentation:** `docs/01`–`10`
- **Clickable 20-Module UI/UX Prototype (Next.js + Tailwind + shadcn/ui + Recharts):** `prototype/web/` (including 10-role dashboard views and full create/draft-edit/detail/approval/print/export flows)
- **Normalized PostgreSQL 16 Database Architecture (29 Domains):** `docs/database/01`–`08`

This proposal outlines the complete production delivery plan, separated **MVP** vs. **Complete ERP** effort estimates in person-days, team capacity model, milestone timeline, recurring infrastructure/third-party vendor cost separation, warranty options, and formal sign-off gates.

---

## 2. Business Objectives

1. **Single Authoritative System of Record:** Unify Web ERP, Restricted CA Portal, and Flutter Android app on one NestJS + PostgreSQL backend so pricing, GST, credit, and stock rules are enforced server-side.
2. **Distribution & Credit Discipline:** Track territory/channel hierarchies, party credit limits, overdue blocks, and approval-gated customer collections (pending collections never reduce official receivables).
3. **Batch, Expiry & Manufacturing Traceability:** Track raw whole spices, packaging, and finished masala batches via an immutable `stock_ledger` with FEFO expiry alerts, BOM consumption, wastage variance, and QC gates.
4. **Audit-Ready Double-Entry Accounting & GST:** Guarantee balanced journals (`DR = CR`), immutable posted financial documents corrected only via Credit/Debit Notes or reversals, and structured `GSTR-1`, `GSTR-2B`, and `GSTR-3B` readiness.
5. **Restricted Chartered Accountant (CA) Governance:** Isolate CA users via MFA to approved/posted financial and GST records only—zero operational mutation risk.
6. **Field Force Productivity:** Equip field sales, collection, and delivery teams with an offline-resilient Android app synchronized idempotently with headquarters.

---

## 3. Complete Project Scope

The Complete ERP covers **19 functional pillars** (20 operational UI modules):
1. Role-based authentication, MFA, and RBAC + data scopes (`territory`, `party`, `warehouse`, `employee`).
2. Founder, Admin, and 10 role-specific command centre dashboards.
3. Sales orders and GST billing (CGST/SGST/IGST, historical price/tax snapshots, credit checks).
4. Distribution hierarchy management (`Company → Super Stockist → Distributor → Retailer → Customer`).
5. Products, categories, SKUs, UOM conversions, HSN codes, and effective-dated price lists.
6. Purchase orders, supplier management, Goods Receipt Notes (GRNs + QC), and 3-way matched supplier invoices.
7. Multi-warehouse inventory, batch/expiry tracking, reservations, transfers, and adjustments.
8. Manufacturing BOMs, production batches, material consumption, output, wastage, and QC.
9. Customer and supplier payments, invoice allocations, and cheque clearance/bounce reversals.
10. Double-entry accounting, Chart of Accounts, Bank Reconciliation, and Indian GST registers/reconciliation.
11. Restricted Chartered Accountant (CA) portal.
12. Operating expenses and employee/vendor reimbursements.
13. Employee & HR management (directory, reporting tree, attendance, leave, sales targets, incentives; optional payroll per Q22).
14. Returns (sales/purchase), Credit/Debit Notes, trade schemes, and discount caps.
15. Warehouse dispatch, Delivery Challans (`DC-*`), inter-depot transfers (`ST-*`), and Proof of Delivery (POD).
16. Configurable multi-step approval workflows and delegations.
17. On-demand and scheduled PDF & Excel reports.
18. Flutter Android application sharing the same REST backend and PostgreSQL database.
19. Append-only audit logging (`before`/`after` diffs) and automated encrypted WAL/snapshot backups.

---

## 4. Module-Wise Deliverables

| # | Module | Production Deliverables | MVP Included? |
|---|---|---|---|
| 1 | Auth, Users, Roles & Company Setup | JWT + refresh rotation, MFA (TOTP), RBAC + RLS scopes, branch/GSTIN setup, user management | **Yes** |
| 2 | Executive & Role Dashboards | Live KPIs, Recharts analytics, date filters, drill-downs across 10 roles | **Yes (Core KPIs)** / Full in Complete |
| 3 | Sales Orders & GST Invoices | Order intake, credit check, server GST engine, immutable invoices, A4 PDF | **Yes** |
| 4 | Distribution & Customers | Hierarchy master, territories, credit limits, partner ledger & ageing | **Yes (Primary)** / Secondary TBD |
| 5 | Products, SKUs & Pricing | Categories, UOM conversions, HSN/tax master, channel & MOQ price lists | **Yes** |
| 6 | Purchases & Suppliers | Suppliers, POs, GRNs + QC hold, Purchase Invoices | **Yes (Core PO/GRN/Bill)** |
| 7 | Inventory & Warehouses | Multi-warehouse `stock_ledger`, batches/expiry, reservations, transfers, adjustments | **Yes (Core Ledger)** / Full Alerts |
| 8 | Manufacturing, BOM & QC | Versioned BOMs, batch issue/output, wastage logs, QC checklists, batch costing | **Phase 2 (Complete ERP)** |
| 9 | Payments & Collections | Cash/UPI/Bank/Cheque receipts, proof uploads, approval gate, cheque bounce reversal | **Yes** |
| 10 | Double-Entry Accounting & GST | CoA, auto/manual balanced journals, Trial Balance, P&L, Balance Sheet, Bank Reco, GSTR-2B | **Yes (Core GL + GSTR-1/3B)** / Full in Complete |
| 11 | Restricted CA Portal | MFA-isolated portal for approved invoices/bills, 2B exceptions, ARN uploads | **Yes** |
| 12 | Expense Management | Category budgets, bill attachments, approval workflow, GL posting | **Phase 2 (Complete ERP)** |
| 13 | HR & Employees | Employee master, attendance, leave, targets, incentives *(payroll optional)* | **Core Master in MVP** / Full in Complete |
| 14 | Discounts, Schemes & Returns | Slab/bonus schemes, discount caps, Sales/Purchase returns QC, Credit/Debit Notes | **Basic Disc/CN in MVP** / Full Schemes in Complete |
| 15 | Dispatch & Delivery | Pick lists, Delivery Challans, Inter-depot transfers, Android POD, e-Way Bill readiness | **Phase 2 (Complete ERP)** |
| 16 | Configurable Approval Workflows | Rule-driven multi-level policies, delegations, unified approval inbox | **Basic Queue in MVP** / Policy Builder in Complete |
| 17 | PDF & Excel Reports | Transactional PDFs, Excel statutory registers, BullMQ scheduled deliveries | **Core PDF/Excel in MVP** / Full Scheduler in Complete |
| 18 | Flutter Android Application | Field orders, collections + proof, offline `Idempotency-Key` outbox, POD | **Field Sales & Collect in MVP** / Full POD & Partner TBD |
| 19 | Audit Logs & Automated Backups | Append-only DB audit trail, S3 presigned media, PITR WAL backups & restore drills | **Yes** |

---

## 5. Web ERP Scope

- **Technology:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide icons, Recharts.
- **Portals Included:**
  1. **Internal Operations & Executive Web ERP:** Command Centre dashboards, all commercial, supply-chain, manufacturing, finance, HR, approval, reporting, and administration workspaces.
  2. **Restricted CA Portal:** Segregated route/experience displaying only `approved`/`posted` financial & GST records and filing ARN uploads.
  3. **Optional External Partner Web View:** Super Stockist / Distributor order placement & ledger statement view *(subject to Client Q3 confirmation)*.

---

## 6. Android Application Scope

- **Technology:** Flutter (Android APK / Play Store bundle) communicating strictly with NestJS `/api/v1` REST APIs.
- **MVP Mobile Scope:**
  - Secure login + scoped customer & SKU sync
  - Field sales order capture with server-side price/credit validation on sync
  - Collection receipt capture (Cash/UPI/Cheque) with camera proof upload via presigned S3 URLs
  - Encrypted local SQLite outbox queue with deterministic `Idempotency-Key` offline synchronization and conflict resolution screen
- **Complete ERP Mobile Additions:**
  - Warehouse dispatch / Delivery Executive POD capture (signed challan photo, receiver OTP, GPS tag)
  - Manager mobile approval quick-actions & push notifications (FCM)
  - Optional Channel Partner self-ordering mode / Bluetooth thermal printing / barcode scanning *(subject to Client Q24 confirmation)*

---

## 7. Database Architecture

- **Engine:** PostgreSQL 16 managed via Prisma ORM + versioned SQL migrations (detailed in `docs/database/01`–`08`).
- **Key Guarantees:**
  - Fixed-point `NUMERIC` types for every monetary, quantity, cost, and tax field (zero floating point).
  - Row-Level Security (`SET LOCAL app.company_id`, `app.user_id`) per transaction.
  - Database-enforced `assert_balanced_journal()`, `prevent_locked_mutation()`, append-only `stock_ledger` & `audit_logs` triggers, `stock_reservations` row locks, and `idempotency_keys`.

---

## 8. Technology Stack

| Layer | Selection |
|---|---|
| Web Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts |
| Android Mobile | Flutter (Dart), local SQLite/Drift offline store |
| Backend API | NestJS, TypeScript (Modular Monolith, REST `/api/v1`, OpenAPI/Swagger) |
| Database & ORM | PostgreSQL 16 + Prisma ORM + SQL Triggers/RLS |
| Async Jobs & Cache | Redis + BullMQ (PDF/Excel jobs, GSTR-2B parsing, scheduled reports, alerts) |
| Object Storage | S3-compatible private bucket (AWS S3 / DigitalOcean Spaces / MinIO) |
| Deployment | Docker & Docker Compose behind Nginx/Caddy TLS reverse proxy |

---

## 9. Development Methodology

- **Iterative Agile-Milestone Delivery** structured in 2-week sprints with fortnightly staging demonstrations to MSR Aroma stakeholders.
- **Pre-Development Gate (Phase 0):** Sign-off on `docs/07-client-clarification-questions.md`, UI/UX prototype (`prototype/web/`), database architecture (`docs/database/`), and this commercial proposal prior to writing production code.
- **Quality Controls:** TypeScript strict mode, OpenAPI typed API contracts, automated unit & integration tests against a real PostgreSQL instance verifying double-entry balance, immutability triggers, RBAC/RLS isolation, and idempotent offline sync.

---

## 10. Development Milestones

### Option A — MVP Track (Core Commercial, Inventory, Collections, Core Accounting/CA & Field Android)
- **M1:** Project Setup, Docker, Auth/RBAC/MFA, Masters (Parties, SKUs, Price Lists, Warehouses)
- **M2:** Sales Orders, GST Tax Invoices, PDF Generation, Core Approvals & Audit Trail
- **M3:** Inventory Stock Ledger, Purchases (PO/GRN/Bill), Collections & Approval-Gated Receivables
- **M4:** Core GL Auto-Posting, GST Registers, Restricted CA Portal, Field Android App MVP & UAT Go-Live

### Option B — Complete ERP Track (Full 19 Modules)
- **M1–M4:** All MVP milestones above
- **M5:** Manufacturing BOM, Production Batches, Wastage, QC & Batch Costing
- **M6:** Full Accounting (Bank Reco, GSTR-2B Reconciliation, Period Locks), Expenses, Returns & Trade Schemes
- **M7:** Warehouse Dispatch/Transfers/POD, Configurable Approval Policy Engine, HR/Attendance/Targets, Scheduled Reports & Full Android App
- **M8:** Legacy Opening Balance Migration, Security/Performance Hardening, Backup Restore Drills, UAT & Production Go-Live

*Detailed timeline duration by team capacity is provided in [02-estimation-worksheet.md](02-estimation-worksheet.md).*

---

## 11. Module-Wise Estimated Person-Days

Summary totals *(full role-by-role breakdown is in [02-estimation-worksheet.md](02-estimation-worksheet.md) and [msr-aroma-estimation-worksheet.csv](msr-aroma-estimation-worksheet.csv))*:

- **MVP Scope Total:** **229 Person-Days** *(including QA, DevOps, PM & UAT)*
- **Complete ERP Scope Total:** **428 Person-Days** *(including all 19 modules, Manufacturing, Dispatch/POD, Schemes/Returns, HR, Full Accounting/GSTR-2B, Migration & Hardening)*

---

## 12. Team Requirements

### Recommended Core Delivery Team (Complete ERP Optimal Capacity)
- **1 × Solution Architect / Tech Lead** (Part-time / 50% allocation — DB, security, NestJS core)
- **2 × Senior Backend Engineers** (NestJS, TypeScript, Prisma, PostgreSQL 16, BullMQ)
- **2 × Frontend Engineers** (Next.js, TypeScript, Tailwind, shadcn/ui, Recharts)
- **1 × Mobile Engineer** (Flutter Android, offline SQLite sync)
- **1 × QA & Automation Engineer** (API integration, financial/RBAC negative testing, UAT)
- **1 × Project Manager / Business Analyst** (50% allocation — client workshops, CA coordination, sprint delivery)
- **1 × DevOps Engineer** (25% milestone allocation — Docker, TLS, CI/CD, PostgreSQL WAL backups)

*Client-side participation required:* 1 Product Owner (Operations/Founder delegate), 1 Accounts/CA Representative for GST & accounting verification, and 1 UAT Coordinator.

---

## 13. Module-Wise Quotation in INR

Because team billing rates are to be filled/confirmed by the vendor/client, **no final INR commercial prices have been invented**.  
Refer to the editable quotation tables in:
- [02-estimation-worksheet.md](02-estimation-worksheet.md) (Markdown summary & formula structure)
- [msr-aroma-estimation-worksheet.csv](msr-aroma-estimation-worksheet.csv) (Excel/Google Sheets workbook with live `=Person_Days * Rate_INR` formulas)

**Recurring Third-Party / Infrastructure Costs** (Hosting, Managed PostgreSQL, S3 Storage, Backups, Domain, Email, SMS, WhatsApp, GST/GSP API, and Post-Warranty Maintenance) are strictly separated in Section 4 of the Estimation Worksheet and require direct vendor quotes—no compulsory subscriptions are bundled without explicit client approval.

---

## 14. Testing and Deployment

1. **Automated Testing:** Unit tests (pricing, GST split, BOM yield, Indian currency/rounding), PostgreSQL integration tests (triggers, RLS isolation, `403` CA checks, concurrent stock locks, `Idempotency-Key` replay), and end-to-end Playwright smoke suites.
2. **Staging Environment:** Dedicated Docker staging stack mirroring production for client UAT using sanitized opening data.
3. **Production Deployment:** Containerized Docker deployment (`nginx/caddy` + `web` + `api` + `worker` + `postgres` + `redis` + private S3) with TLS certificates, healthchecks, and verified pre-go-live backup restore drill.

---

## 15. Client Acceptance Criteria

Project sign-off is governed by the verifiable criteria defined in `docs/10-acceptance-criteria.md`, including:
- 100% server-side calculation and `NUMERIC` precision (zero client price/tax tampering).
- Balanced double-entry journals (`DR = CR`) and immutable posted invoices/bills/payments/stock ledger.
- Pending collections verified not to reduce official receivables prior to approval.
- Restricted CA Portal verified via negative RBAC tests (`403 Forbidden` on drafts and operational writes).
- Android offline outbox verified for zero duplicate postings across network retries.
- Automated backup + restore drill verified within agreed RPO/RTO SLA.

---

## 16. Warranty and Maintenance Options

*Rates/retainer fees left editable pending commercial selection:*

| Option | Coverage | Term / Pricing Placeholder |
|---|---|---|
| **Included Post-Go-Live Hypercare & Defect Warranty** | Bug fixes for defects deviating from signed SRS/Acceptance Criteria; critical P1 response SLA | `[30 / 60 / 90 Days]` included post-UAT sign-off |
| **Plan A — Essential AMC (L2/L3 Support)** | Critical bug fixes, security patches, backup/restore drill monitoring, minor config support | `₹ [ENTER_MONTHLY_INR] / month` |
| **Plan B — Managed Operations + Enhancements** | Plan A + dedicated monthly enhancement bank (`[X] hours/month`), OS/Docker/DB upgrades, GST rule updates | `₹ [ENTER_MONTHLY_INR] / month` |
| **Time & Material (T&M) Support** | Ad-hoc feature changes billed via Change Request day-rate | `₹ [ENTER_DAY_RATE_INR] / person-day` |

---

## 17. Source Code and Database Handover

Upon milestone settlement and final acceptance:
1. **Full Intellectual Property & Git Repository Handover:** Complete Next.js, NestJS, Prisma/SQL migrations, Flutter Android source, and Docker deployment configs transferred to MSR Aroma's GitHub/Git organization.
2. **Database & Documentation Pack:** Finalized ERD, data dictionary, runbooks, `.env.example` templates (without embedded secrets), and admin/CA/field user training guides + recorded walkthroughs.
3. **Zero Vendor Lock-In:** All infrastructure accounts (cloud VM/DB, S3, domain, GSP/WhatsApp/SMS accounts) may be owned directly under MSR Aroma Private Limited's billing credentials.

---

## 18. Dependencies and Exclusions

### Client Dependencies
- Timely written answers to `docs/07-client-clarification-questions.md` and `docs/database/08-backup-strategy.md` (GST rates, valuation method, HR/payroll scope, secondary sales scope, approval thresholds).
- Provision of clean opening master data (Parties + GSTINs, SKUs + HSNs, BOMs, Trial Balance, party-wise invoice outstandings, batch-wise physical stock) in provided Excel templates.
- Client-procured third-party accounts (Cloud hosting, Domain, Email SMTP, SMS/WhatsApp BSP, GST GSP API credentials if automated e-Invoice/e-Way Bill is chosen).

### Explicit Exclusions (Unless Added via Approved Scope / CR)
- Third-party subscription/usage fees (AWS/Cloud, GSP API per-call fees, WhatsApp Meta conversation charges, DLT SMS fees, Play Store developer account).
- Custom hardware procurement (biometric attendance machines, barcode scanners, Bluetooth thermal printers).
- Legal/tax advisory or manual statutory GST filing services (software enables compliance; CA retains statutory responsibility).
- Data entry/cleanup of unstructured paper ledgers prior to template import.

---

## 19. Change Request (CR) Process

Any requirement introduced after Phase 0 SRS & DB sign-off follows a formal 4-step Change Request workflow:
1. **Submission:** Client submits written change description to the Project Manager.
2. **Impact Analysis:** PM & Tech Lead assess effort (person-days), database/API impact, and timeline shift within `[3]` business days.
3. **Commercial Sign-Off:** Client approves CR person-days × agreed CR day-rate and updated milestone date.
4. **Execution:** CR enters the next sprint backlog without destabilizing active UAT milestones.

---

## 20. Client Approval & Authorization

By signing below, MSR Aroma Private Limited approves the selected scope (**MVP** or **Complete ERP**), milestone structure, and authorizes commencement of the next contracted stage:

- **Selected Scope:** `[ ] Option A: MVP` &nbsp;&nbsp;&nbsp; `[ ] Option B: Complete ERP`
- **Selected Maintenance Plan (Post-Warranty):** `[ ] Plan A` &nbsp;&nbsp;&nbsp; `[ ] Plan B` &nbsp;&nbsp;&nbsp; `[ ] T&M / Decide Later`
- **Approved Development Total (from Worksheet):** `₹ [AUTO_CALCULATED_FROM_WORKSHEET]` *(excluding applicable taxes & third-party recurring vendor bills)*

| Role | Name & Designation | Signature | Date (DD/MM/YYYY) |
|---|---|---|---|
| **For MSR Aroma Private Limited** | | | |
| **For Delivery Partner / Vendor** | | | |
