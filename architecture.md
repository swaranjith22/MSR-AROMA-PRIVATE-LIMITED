# MSR Aroma ERP architecture

This workspace contains an interactive web experience plus the production architecture baseline for a shared Web ERP and Android app. The user interface is a front-end prototype; the data model is intentionally PostgreSQL-first so financial, stock and GST rules are enforced server-side.

## Recommended production stack

| Layer | Choice | Purpose |
|---|---|---|
| Web | Next.js + TypeScript | Admin, sales, CA and operations portals |
| Android | Flutter | Role-specific mobile workflows and offline queue |
| API | NestJS + TypeScript | REST API, workflow engine, RBAC and validation |
| Database | PostgreSQL 16 | Transactional system of record |
| Queue/cache | Redis + BullMQ | notifications, reports, integrations and retries |
| Files | S3-compatible private bucket | proof uploads, invoices, bills and GST acknowledgements |
| Authentication | JWT + refresh tokens + MFA for privileged roles | secure role-aware access |

## Core domain relationships

```text
Company
 ├─ Users / employees / assigned territory scopes
 ├─ Partner hierarchy: Super Stockist → Distributor → Retailer → Customer
 ├─ Products → SKUs → Price lists → BOMs
 ├─ Warehouses → Batches → immutable stock ledger
 ├─ Sales orders → GST invoices → deliveries → collections → allocations
 ├─ Purchase orders → GRNs / purchase invoices → supplier payments
 ├─ Production batches → material issue → output / wastage → QC
 ├─ Accounting journals → trial balance / P&L / balance sheet
 └─ GST returns → GSTR-2B reconciliation → ARN / acknowledgement
```

## Non-negotiable controls

- RBAC is combined with territory, party, warehouse and employee scopes. A sales employee sees only customers and activity granted to them.
- The API owns GST, discount, price, outstanding, stock and accounting calculations. Clients only submit commands.
- A posted invoice creates stock and accounting events in one database transaction. A submitted customer collection never reduces receivables until approved.
- Approved / posted records are immutable. Corrections use a credit note, return, reversal or governed amendment and retain history.
- Every write creates an audit event containing actor, request ID, before/after state and source IP. Audit storage is append-only.
- CA users receive only approved invoice, purchase, GST-return and filing-document permissions. They cannot mutate operational transactions.

## Implementation sequence

1. Identity, organisation settings, roles/scopes, products, parties and price lists.
2. Sales, invoices, customer ledger, collections, approvals, PDF and mobile order capture.
3. Warehouse/batches, purchase, dispatch, returns and stock ledger.
4. Production, BOM, QC and manufacturing costing.
5. Double-entry accounting, bank reconciliation, GST registers and CA portal.
6. Reporting, notifications, Android offline synchronisation, backups, monitoring and handover.

The canonical SQL baseline is [database/schema.sql](../database/schema.sql). It is designed to become versioned migrations rather than being applied as one uncontrolled production script.
