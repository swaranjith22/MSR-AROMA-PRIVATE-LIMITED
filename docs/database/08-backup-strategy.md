# 08 — Backup, Disaster Recovery & Pre-Development Decision Summary

**Purpose:** Define automated PostgreSQL 16 backup, encryption, Point-in-Time Recovery (PITR), object storage durability, restore-drill verification, and consolidate all open Accountant/CA/Client decisions prior to production migrations.

---

## 1. Backup & Disaster Recovery Architecture (Module 19)

| Layer | Mechanism | Frequency | Storage & Security |
|---|---|---|---|
| **PostgreSQL Full Base Backup** | Automated `pgBackRest` / `pg_basebackup` | Daily (off-peak, e.g. 02:00 IST) | AES-256 encrypted, pushed to off-host / cross-region private S3 bucket. |
| **Continuous WAL Archiving (PITR)** | PostgreSQL `archive_mode = on` streaming WAL segments | Continuous (≤ 5–15 min RPO target) | Encrypted WAL segments stored in versioned S3 bucket with Object Lock / immutability policy. |
| **Logical Schema + Data Dump** | Automated `pg_dump --format=custom` | Daily + Pre-deployment migration hook | Secondary safety artifact for selective table/environment verification. |
| **Private File Bucket (Attachments)** | S3 Bucket Versioning + Cross-Region Replication | Continuous / Real-time | Protects GST acknowledgements, cheque scans, expense bills, and POD photos against accidental deletion. |
| **Automated Restore Drill** | Ephemeral Docker PostgreSQL restore test job | Weekly / Monthly automated verification | Restores latest base + WAL into isolated container, runs `SELECT count(*)` & `assert_balanced_journal` sanity checks, and alerts Super Admin on result. |

### Target Recovery Objectives *(Confirm Final SLA in Client Q26)*
- **Proposed RPO (Recovery Point Objective):** ≤ 15 minutes (via WAL archiving).
- **Proposed RTO (Recovery Time Objective):** ≤ 2 hours (full Docker + PostgreSQL + S3 recovery).
- **Backup Access Control:** Production app DB credentials have **no** delete/overwrite permissions on backup S3 buckets (write-once / append-only IAM policy).

---

## 2. Pre-Deployment Migration Safety Rules

1. **Zero Uncontrolled Production Scripts:** All schema changes must run via versioned Prisma + SQL migrations inside CI/CD.
2. **Pre-Migration Snapshot:** Every production deployment automatically triggers and verifies a fresh DB snapshot before running `prisma migrate deploy`.
3. **Zero Silent Data Loss:** Destructive column drops or enum removals require a two-phase expand-and-contract migration with explicit Architect approval.

---

## 3. Master Sign-Off Checklist (Accountant, CA & Client Decisions Required)

**No production migrations will be generated or executed until these items are confirmed:**

| Ref | Domain | Decision Required | Owner |
|---|---|---|---|
| **D1 / Q9** | Branches & GST | Single Telangana GSTIN vs. multi-state warehouse GSTINs & IGST stock-transfer billing? | Client + CA |
| **D2 / Q1–Q3** | Distribution | Primary billing only vs. partner-operated secondary sales (`SS → Dist → Ret`) inside ERP? | Client |
| **D3 / A1 / I1** | Accounting & Stock | Inventory valuation method (**Weighted Average** vs. **FIFO**) and perpetual vs. periodic COGS posting? | CA + Accountant |
| **A2** | Procurement | Post GRN Clearing (`GRNI`) accounting entry at physical receipt, or only at `purchase_invoice` posting? | CA + Accountant |
| **A3** | Payments | Does a cheque reduce customer AR when deposited/approved, or only on bank clearance? | Accountant + CA |
| **A4 / A5** | Statutory Tax | Exact **HSN/SAC GST rate master** (zero default rate), **TDS** (`194C/194Q/194H`), **TCS**, and **RCM** on GTA freight? | CA |
| **A6 / Q7** | Schemes & GST | GST treatment on bonus/free-goods (`scheme_bonus_items`) and credit-note turnover rebates? | CA |
| **D4 / Q11** | e-Compliance | Phase 1 GSP API integration for **e-Invoice (IRN/QR)** & **e-Way Bill**, or GST portal export? | Client + CA |
| **I2 / I3 / I4** | Warehouse Ops | Strict FEFO vs. FIFO picking; reservation at order submission vs. approval; strict zero-negative-stock block? | Client + Ops |
| **I5 / I6 / I7** | Manufacturing | Multi-stage `wip_bulk` vs. single-stage BOM; labor/power overhead absorption; external job-work ITC-04? | Client + Accountant |
| **D5 / Q22** | HR & Payroll | Full Indian statutory payroll (`salary_structures`, `payroll_runs`, `payslips`) vs. attendance + targets/incentives only? | Client + Accountant |
| **CA-Portal / Q15** | CA Access | CA write boundary: ARN/acknowledgement upload + 2B notes only, or ability to propose draft audit adjustments? | CA + Client |
| **T1 / Q14** | Numbering & Locks | Gapless FY invoice numbering series rules (max 16 chars) & monthly GSTR-3B period lock policy? | CA + Accountant |
| **B1 / Q26** | Hosting & DR | Cloud region / on-prem hosting, final RPO/RTO SLA, and statutory 8-year retention confirmation? | Client + CA |
