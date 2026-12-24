# 06 — System & Database Architecture

**Purpose:** Define the target production architecture, NestJS modular monolith layout, PostgreSQL + Prisma integration strategy, REST API standards, Android sync design, infrastructure/Docker topology, and a detailed gap analysis against the baseline `schema.sql`.

---

## 1. High-Level Logical Architecture

```text
┌──────────────────────────────┐        ┌──────────────────────────────────┐
│   Web ERP (Next.js 15/App)   │        │   Android App (Flutter)          │
│   TypeScript · Tailwind      │        │   Role-Based UI · Local SQLite   │
│   shadcn/ui · App + CA Portals│       │   Offline Queue + Idempotency    │
└──────────────┬───────────────┘        └────────────────┬─────────────────┘
               │ HTTPS (TLS 1.2+) / REST JSON            │
               └────────────────────┬────────────────────┘
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   API Gateway / Reverse Proxy (Nginx / Caddy)            │
│                   Rate Limiting · TLS Termination · Security Headers     │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               NestJS Modular Monolith (TypeScript · /api/v1)             │
│                                                                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────────────────┐  │
│  │ Auth / RBAC │ │ Workflow /  │ │ Pricing,    │ │ Double-Entry       │  │
│  │ Scopes / MFA│ │ Approvals   │ │ GST & Rules │ │ Posting Engine     │  │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └─────────┬──────────┘  │
│         └───────────────┴───────────────┴──────────────────┘             │
│                                                                          │
│  Domain Modules:                                                         │
│  [parties] [products] [sales] [purchases] [inventory] [production]       │
│  [payments] [expenses] [hr] [returns-schemes] [dispatch] [gst-ca]        │
│  [reports] [audit]                                                       │
└───────────────┬───────────────────────────────┬──────────────────────────┘
                │ Prisma + Tx SQL (`SET LOCAL`) │ BullMQ / S3 SDK
                ▼                               ▼
┌───────────────────────────────┐   ┌──────────────────────────────────────┐
│      PostgreSQL 16 (ACID)     │   │  Redis + BullMQ  │  Private S3 Bucket│
│  - NUMERIC financial columns  │   │  - PDF / Excel   │  - Proofs / Bills │
│  - Triggers (Balance/Lock)    │   │  - GSTR-2B jobs  │  - POD / ARNs     │
│  - RLS (`app.company_id`)     │   │  - Notifications │  - DB Backups     │
│  - Append-only Audit & Stock  │   └──────────────────┴───────────────────┘
└───────────────────────────────┘
```

---

## 2. Backend Architecture (NestJS Modular Monolith)

- **Why Modular Monolith:** Delivers strict domain boundaries (`src/modules/<domain>`) with zero distributed-transaction overhead. Financial postings (`Sales + Stock + GL`) execute inside single ACID PostgreSQL transactions.
- **Cross-Cutting Guards & Interceptors:**
  1. `JwtAuthGuard` + `MfaVerifiedGuard` (enforced on `super_admin`, `admin`, `chartered_accountant`).
  2. `PermissionsGuard` (verifies role permission strings).
  3. `ScopeInterceptor` / `TenantContextService` (binds `app.company_id`, `app.user_id`, and user scopes inside the DB transaction).
  4. `IdempotencyInterceptor` (persists `Idempotency-Key` response hashes for `POST` invoice, payment, stock, and journal endpoints).
  5. `OptimisticLockGuard` (`If-Match` / integer `version` check on editable drafts).
  6. `AuditInterceptor` (captures `requestId`, actor, IP, and before/after snapshots into `audit_logs`).

---

## 3. PostgreSQL + Prisma Integration Strategy

The prompt specifies **Prisma ORM**, while `schema.sql` relies on PostgreSQL-native features (`citext`, `NUMERIC`, views like `stock_on_hand`, deferred constraint triggers `assert_balanced_journal()`, immutability triggers `prevent_locked_mutation()`, and Row-Level Security `app.company_id`).

To preserve **both** Prisma productivity and PostgreSQL financial integrity:

1. **Prisma Schema as Model Contract:** Define tables, relations, enums, and `Decimal` (`NUMERIC`) mappings in `schema.prisma`. Never use JavaScript `number` for money/quantities—use `Prisma.Decimal` / `decimal.js`.
2. **Versioned SQL Migrations (`prisma migrate` + custom SQL):** After generating a Prisma migration, append PostgreSQL-specific DDL (`CREATE TRIGGER`, `CREATE VIEW`, `ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`, partial/composite indexes) directly in the migration SQL so triggers and RLS are version-controlled alongside tables.
3. **Transaction-Scoped RLS Wrapper:** Implement a NestJS `PrismaService.withTenantContext(actor, fn)` helper executing inside `prisma.$transaction`:
   ```sql
   SELECT set_config('app.company_id', $1, true),
          set_config('app.user_id', $2, true);
   ```
   Using `SET LOCAL` (`is_local = true`) prevents connection-pool leakage between requests.
4. **Immutable Audit & Stock Enforcement:** Add a `BEFORE UPDATE OR DELETE` trigger on `audit_logs` and `stock_ledger` in addition to `tax_invoices`, `payments`, and `purchase_invoices`.

---

## 4. Database Architecture Baseline & Gap Analysis (`schema.sql`)

### 4.1 Tables Already Present in `../schema.sql` (31 Tables + 1 View)
- **Tenancy & Access:** `companies`, `users`, `employees`, `roles_permissions`, `user_scopes`
- **Network & Masters:** `territories`, `parties`, `product_categories`, `products`, `product_skus`, `price_lists`, `price_list_items`
- **Inventory & Production:** `warehouses`, `stock_batches`, `stock_ledger`, `stock_on_hand` (view), `boms`, `bom_lines`, `production_batches`
- **Sales & Purchases:** `sales_orders`, `sales_order_lines`, `tax_invoices`, `tax_invoice_lines`, `credit_notes`, `purchase_orders`, `purchase_order_lines`, `purchase_invoices`, `purchase_invoice_lines`
- **Finance, GST & Governance:** `payments`, `payment_allocations`, `expenses`, `chart_of_accounts`, `journal_entries`, `journal_lines`, `approval_requests`, `approval_history`, `attachments`, `audit_logs`, `gst_returns`, `gst_reconciliation_items`

### 4.2 Required Schema Additions Identified During Analysis
These additions are **architectural recommendations** required to fulfill all 19 client modules and must be finalized in the pre-approval Database Architecture sign-off:

| Area | Missing Tables / Columns | Purpose |
|---|---|---|
| **Auth & Security** | `user_mfa`, `refresh_tokens`, `idempotency_keys`, `version` columns on mutable tables | MFA secret/recovery, refresh revocation, safe retries, optimistic locking. |
| **Multi-GSTIN / Branches** | `company_branches` (or branch `gstin` + `state_code` on `warehouses`) | Required if MSR Aroma bills/stocks from multiple Indian states. |
| **Purchase GRN & Returns** | `goods_receipt_notes`, `grn_lines`, `debit_notes`, `purchase_returns` | Separates physical stock receipt (`GRN-249` in prototype) from supplier billing. |
| **Dispatch & Delivery** | `stock_transfers`, `stock_transfer_lines`, `delivery_challans`, `delivery_challan_lines`, `proof_of_deliveries` | Supports `ST-*`, `DC-*`, transit tracking, e-Way Bill metadata, and Android POD. |
| **Returns & Schemes** | `sales_returns`, `sales_return_lines`, `trade_schemes`, `scheme_slabs`, `scheme_applications` | Supports saleable vs. damaged return QC, Buy-X-Get-Y, and slab/rebate schemes. |
| **Manufacturing Depth** | `production_material_issues`, `production_outputs`, `quality_checks`, `production_overheads` | Tracks actual raw/pack issues, multi-output/by-products, QC checklists, and costing. |
| **Payments & Bank Reco** | `bank_accounts`, `bank_statements`, `bank_reconciliation_matches`, `payment_direction` (`inbound`/`outbound`), `cheque_events` | Supports supplier payouts (`PAY-392`), bank reconciliation API, and cheque bounce reversals. |
| **Accounting Periods** | `fiscal_years`, `accounting_periods` (status: `open`/`soft_locked`/`closed`) | Prevents backdated postings into filed GST or closed financial periods. |
| **Approval Config** | `approval_policies`, `approval_policy_steps`, `approval_delegations` | Makes Module #16 truly configurable by amount, discount %, credit breach, and role. |
| **HR, Attendance & Targets** | `attendance_logs`, `leave_requests`, `sales_targets`, `incentive_accruals` *(+ payroll tables if in scope)* | Supports attendance (`96.2%`), targets, and incentive tracking seen in `app.js`. |
| **Reports & Notifications** | `report_schedules`, `notifications`, `device_tokens` | Supports scheduled PDF/Excel reports and mobile/web alerts. |

---

## 5. REST API & Mobile Architecture

- **Base URL & Versioning:** `/api/v1` over HTTPS (`TLS 1.2+`). OpenAPI/Swagger specification auto-generated from NestJS DTOs so Next.js and Flutter share typed clients.
- **Standard Envelope & Concurrency:**
  - Every mutation returns `requestId`, `entityId`, `status`, and `version`.
  - Financial/stock `POST` endpoints require `Idempotency-Key`.
  - Draft updates require `If-Match` / `version` to prevent lost updates.
- **Flutter Android App Architecture:**
  - Feature-first clean architecture (`Riverpod` / `Bloc` + `Dio` + encrypted local `Drift`/SQLite store).
  - Outbox sync queue replays offline orders, collections, and PODs with stored `Idempotency-Key`s when online; server remains authoritative on pricing, taxes, credit, and stock.
  - Files (cheque photos, expense bills, POD signatures) upload directly to private S3 via short-lived presigned URLs (`POST /uploads/presign`), then link `attachmentId` to the domain command.

---

## 6. Docker Deployment & Backup Topology

```text
docker-compose / container stack:
  ├── reverse-proxy (Nginx / Caddy + TLS)
  ├── web (Next.js SSR/Client)
  ├── api (NestJS REST API)
  ├── worker (NestJS BullMQ Consumer: PDF, Excel, GSTR-2B, Schedules, Alerts)
  ├── postgres (PostgreSQL 16 + WAL archiving)
  ├── redis (BullMQ queues & short-lived cache)
  └── minio / external S3 (Private attachments & encrypted backup target)
```

- **Automated Backups (Module #19):**
  - Continuous PostgreSQL WAL archiving + scheduled daily encrypted `pg_dump` / `pgBackRest` snapshots pushed to off-host/cross-region S3 storage.
  - Automated periodic restore-verification job spinning up an ephemeral DB container to verify checksum/row integrity and alert admins on failure.
