# 01 — PostgreSQL Database Architecture (Pre-Development Blueprint)

**Client:** MSR Aroma Private Limited (Indian Spices & FMCG Manufacturing and Distribution)  
**Target Engine:** PostgreSQL 16 (Transactional ACID System of Record)  
**ORM Layer:** Prisma ORM (paired with versioned SQL migrations for triggers, views, constraints & RLS)  
**Stage:** Pre-Development Database Architecture Review (**No migrations executed yet**)

---

## 1. Architectural Objectives & Design Philosophy

1. **Single Authoritative System of Record:** Both the Next.js Web ERP (including the Restricted CA Portal) and the Flutter Android application read and mutate data exclusively through the NestJS REST API backed by a single PostgreSQL 16 database.
2. **Zero Floating-Point Arithmetic:** Every monetary value (`NUMERIC(16,2)` / `NUMERIC(14,2)`), inventory quantity (`NUMERIC(14,3)`), unit cost (`NUMERIC(14,4)`), and tax percentage (`NUMERIC(5,2)`) uses exact fixed-point `NUMERIC` types—never `REAL`, `DOUBLE PRECISION`, or JS `number`.
3. **Database-Enforced Financial & Audit Integrity:** Business-critical invariants—balanced double-entry journals, immutable posted records, append-only stock/audit ledgers, and tenant isolation—are enforced directly in PostgreSQL via `CHECK` constraints, `DEFERRABLE` constraint triggers, `BEFORE UPDATE/DELETE` triggers, and Row-Level Security (RLS), not merely in application code.
4. **Historical Snapshot Preservation:** Posted `tax_invoice_lines`, `credit_note_lines`, `purchase_invoice_lines`, and `sales_order_lines` store exact point-in-time prices, discounts, HSN codes, and GST rates so future master price or tax-rate updates never alter historical financial documents.
5. **No Silent Business Policy Assumptions:** Where statutory or accounting rules vary by CA interpretation or company policy (e.g., FIFO vs. Weighted Average inventory valuation, e-Invoice IRP applicability, secondary channel stock tracking, statutory payroll), the schema supports configurable structures and flags each decision explicitly for Accountant/CA/Client sign-off.

---

## 2. Evolution From Baseline `schema.sql`

The repository baseline `../../schema.sql` established 31 core tables and 1 view (`stock_on_hand`). Architectural analysis against all 19 functional modules and 29 database domains expanded the design to a normalized **~85-table architecture** resolving key structural gaps:

| Domain | Baseline `schema.sql` Coverage | Architectural Expansion Added |
|---|---|---|
| Multi-Branch & GSTIN | Single `gstin` on `companies` | `company_branches` + `gst_registrations` for multi-state depots & branch-wise invoice series. |
| Auth & RBAC | Rigid `user_role` enum + `users` | `roles`, `permissions`, `role_permissions`, `user_role_assignments`, `user_mfa`, `refresh_tokens`, `user_scopes`. |
| Products & Pricing | Basic `products`, `product_skus`, `price_lists` | Added `units_of_measurement`, `uom_conversions`, `price_history_log`, `hsn_sac_masters`, `gst_tax_rates`. |
| Procurement | `purchase_orders`, `purchase_invoices` | Added `supplier_profiles`, `supplier_sku_terms`, `goods_receipt_notes`, `grn_lines`, `purchase_returns`, `debit_notes`. |
| Inventory | `warehouses`, `stock_batches`, `stock_ledger` | Added `warehouse_zones`, `stock_reservations`, `stock_adjustments`, `stock_transfers`. |
| Sales & Returns | `sales_orders`, `tax_invoices`, `credit_notes` | Added `sales_returns`, `sales_return_lines`, `credit_note_lines`, `invoice_e_compliance` (IRN/QR), `trade_schemes`, `scheme_slabs`, `scheme_bonus_items`, `scheme_applications`. |
| Dispatch & Delivery | *Missing* | Added `delivery_challans`, `delivery_challan_lines`, `proof_of_deliveries`. |
| Manufacturing & QC | `boms`, `bom_lines`, `production_batches` | Added `production_material_issues`, `production_outputs`, `quality_check_templates`, `quality_checks`, `production_wastage_logs`, `production_overhead_allocations`. |
| Payments & Bank | `payments`, `payment_allocations` | Added `bank_accounts`, `cheque_instruments`, `cheque_events`, `bank_statements`, `bank_reconciliation_matches`. |
| Accounting & GST | `chart_of_accounts`, `journal_*`, `gst_returns` | Added `fiscal_years`, `accounting_periods`, `posting_control_accounts`, `journal_reversal_links`, `gst_tax_ledger_entries`, `gst_filing_acknowledgements`. |
| HR & Payroll | Minimal `employees` | Added `departments`, `designations`, `sales_targets`, `incentive_accruals`, `attendance_logs`, `leave_*`, `salary_structures`, `payroll_runs`, `payslips`. |
| Governance & System | `approval_requests`, `audit_logs`, `attachments` | Added `approval_policies`, `approval_policy_steps`, `approval_delegations`, `document_access_logs`, `notifications`, `notification_deliveries`, `report_schedules`, `idempotency_keys`. |

---

## 3. PostgreSQL Extensions & Shared Primitives

| Extension / Type | Purpose |
|---|---|
| `pgcrypto` | `gen_random_uuid()` for globally unique primary keys without sequence contention across mobile/offline references. |
| `citext` | Case-insensitive emails, GSTINs, SKU codes, and party codes where case variants must remain unique. |
| `btree_gist` | Exclusion constraints for non-overlapping `effective_from` / `effective_to` ranges on `price_lists`, `gst_tax_rates`, and `fiscal_years`. |
| `pg_trgm` | Fast substring/fuzzy search (`GIN`/`GiST` trigram indexes) for global search (`Cmd/Ctrl+K`) across customer names, spice SKUs, and invoices. |

### Shared Conventions Across All Tables
- **Multi-Tenancy Key:** Every business table includes `company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT` to enforce strict tenant isolation via RLS.
- **Optimistic Locking:** Mutable operational/draft tables include `version integer NOT NULL DEFAULT 1` checked on `UPDATE` via `If-Match`.
- **Standard Audit Columns:** `created_at timestamptz NOT NULL DEFAULT now()`, `created_by uuid REFERENCES users(id)`, `updated_at timestamptz NOT NULL DEFAULT now()`, `updated_by uuid REFERENCES users(id)`.
- **Safe Deletion Policy:** Financial, inventory, manufacturing, and audit tables forbid physical `DELETE` (`ON DELETE RESTRICT`). Master data uses soft deactivation (`is_active boolean NOT NULL DEFAULT true`).

---

## 4. Prisma ORM + PostgreSQL Native Controls Integration

Because Prisma Migrate manages DDL declaratively while PostgreSQL requires triggers, RLS, partial indexes, exclusion constraints, and views, the project follows a **Prisma + Custom SQL Migration Pattern**:

1. **Schema Ownership:** Tables, foreign keys, `NUMERIC` (`Decimal` in Prisma), and basic indexes are modeled in `schema.prisma`.
2. **Custom SQL Blocks:** Every Prisma migration SQL file is augmented (before applying) with:
   - `ENABLE ROW LEVEL SECURITY` and `CREATE POLICY` referencing `current_setting('app.company_id', true)::uuid`.
   - `DEFERRABLE INITIALLY DEFERRED` journal balance triggers.
   - `BEFORE UPDATE OR DELETE` immutability triggers (`prevent_locked_mutation()`).
   - `EXCLUDE USING gist` date-range overlap guards and `stock_on_hand` views.
3. **Request Transaction Wrapper:** Every NestJS service request executes inside a Prisma `$transaction` that immediately sets transaction-local session context:
   ```sql
   SELECT set_config('app.company_id', $1, true),
          set_config('app.user_id', $2, true),
          set_config('app.user_role', $3, true);
   ```
   Using `is_local = true` ensures PgBouncer / Prisma connection pools never leak tenant context across requests.

---

## 5. High-Level Partitioning & Archival Strategy

- **High-Growth Append-Only Tables:** `audit_logs`, `stock_ledger`, `notifications`, and `document_access_logs` are designed for **declarative PostgreSQL `RANGE` partitioning by `created_at` / `posted_at` (yearly or quarterly)** once row counts scale, while keeping `PRIMARY KEY (id, partition_key)`.
- **Indian Statutory Retention:** All financial, GST, invoice, journal, and audit partitions are retained for a minimum of **8 financial years** (pending formal CA sign-off on exact retention duration).

---

## 6. Decisions Requiring Accountant, CA, or Client Confirmation

| # | Architectural Decision | Impact on Schema | Owner |
|---|---|---|---|
| **D1** | **Multi-State GSTIN Operations:** Does MSR Aroma operate warehouses/billing branches in multiple states? | Determines whether `warehouses` and `tax_invoices` require mandatory `gst_registration_id` and inter-branch IGST stock transfer billing. | Client + CA |
| **D2** | **Secondary Channel Stock & Billing:** Do Super Stockists/Distributors record onward secondary sales in MSR's ERP? | Determines whether `stock_ledger` and `tax_invoices` track `owner_party_id` beyond MSR Aroma HQ. | Client |
| **D3** | **Inventory Valuation Method:** Weighted Average vs. FIFO? | Determines `stock_ledger.unit_cost` consumption formula and COGS journal calculation. | CA + Accountant |
| **D4** | **e-Invoice (IRP) & e-Way Bill Automation:** API integration in Phase 1 or portal export? | Governs `invoice_e_compliance` and `delivery_challans.eway_bill_no` automation fields. | CA + Client |
| **D5** | **Payroll Module Depth:** Full statutory Indian payroll (PF/ESIC/PT/TDS) or attendance + incentives only? | Determines whether `salary_structures`, `payroll_runs`, and `payslips` are enabled in Phase 1 migrations. | Client + Accountant |
| **D6** | **Job-Work / Third-Party Manufacturing:** ITC-04 compliance & conversion billing required? | Governs `production_batches.third_party_party_id` and job-work challan linkages. | Client + CA |
