# 07 — PostgreSQL Indexing, Partitioning & Query Performance Strategy

**Purpose:** Ensure sub-second operational queries, fast FEFO batch picking, responsive founder dashboards, and scalable append-only ledgers as MSR Aroma grows across thousands of retail outlets and daily dispatches.

---

## 1. Core Indexing Patterns by Workload

| Workload / Query | Target Table(s) | Recommended Index Definition | Rationale |
|---|---|---|---|
| **Tenant + Status Queues** | `sales_orders`, `tax_invoices`, `purchase_invoices`, `payments`, `expenses` | `CREATE INDEX ix_<table>_co_status_date ON <table>(company_id, status, <date_col> DESC);` | Accelerates default list views, CA approved-only filters, and approval queues. |
| **CA Approved-Only Partial Index** | `tax_invoices`, `purchase_invoices`, `credit_notes` | `CREATE INDEX ix_inv_ca_approved ON tax_invoices(company_id, invoice_date DESC) WHERE status IN ('approved','posted');` | Keeps CA Portal queries tiny by excluding drafts/rejected records. |
| **FEFO Batch Picking** | `stock_batches` | `CREATE INDEX ix_batches_fefo ON stock_batches(company_id, sku_id, expires_on ASC) WHERE qc_status = 'passed';` | Instant lookup of earliest-expiring QC-passed spice batches. |
| **Stock On-Hand Aggregation** | `stock_ledger` | `CREATE INDEX ix_stock_ledger_bal ON stock_ledger(company_id, warehouse_id, sku_id, batch_id) INCLUDE (quantity_in, quantity_out, unit_cost);` | Enables index-only scans for live warehouse + batch balances. |
| **Active Stock Reservations** | `stock_reservations` | `CREATE INDEX ix_res_active ON stock_reservations(company_id, warehouse_id, sku_id) WHERE status = 'active';` | Fast ATP calculation excluding already-fulfilled/released reservations. |
| **Party Subledger & Ageing** | `journal_lines`, `tax_invoices`, `payments` | `CREATE INDEX ix_jl_acct_party ON journal_lines(account_id, party_id) INCLUDE (debit, credit);` and `CREATE INDEX ix_inv_party_due ON tax_invoices(company_id, customer_id, due_date) WHERE status = 'posted';` | Instant customer/supplier outstanding and 30/60/90-day ageing buckets. |
| **Distribution Tree Traversal** | `distribution_hierarchy_links` | `PK(ancestor_party_id, descendant_party_id)` + `CREATE INDEX ix_dist_desc ON distribution_hierarchy_links(descendant_party_id);` | Instant rollups for Super Stockist → Distributor → Retailer hierarchies. |
| **GSTR-2B Matching** | `gst_reconciliation_items`, `purchase_invoices` | `CREATE INDEX ix_2b_match ON gst_reconciliation_items(gst_return_id, match_status);` and `CREATE INDEX ix_pi_gst_date ON purchase_invoices(company_id, supplier_id, invoice_date);` | Speeds up monthly GSTR-2B reconciliation & exception triage. |
| **Global Search (`Cmd/Ctrl+K`)** | `parties`, `product_skus`, `tax_invoices` | `CREATE INDEX ix_parties_name_trgm ON parties USING gin (legal_name gin_trgm_ops);` and `CREATE INDEX ix_sku_name_trgm ON product_skus USING gin (sku_name gin_trgm_ops);` | Sub-50ms substring/fuzzy matching across thousands of kirana/distributor names and SKUs. |
| **Effective-Date Overlap Guard** | `price_lists`, `gst_tax_rates`, `fiscal_years` | `EXCLUDE USING gist (...)` (via `btree_gist`) | Prevents conflicting overlapping price lists or tax rates at DB level. |
| **Unread Notifications** | `notifications` | `CREATE INDEX ix_notif_unread ON notifications(user_id, created_at DESC) WHERE is_read = false;` | Keeps notification bell queries near-zero cost. |

---

## 2. Partitioning Strategy for Append-Only Tables

| Table | Partition Key | Strategy | Retention / Maintenance |
|---|---|---|---|
| **`audit_logs`** | `created_at` | `PARTITION BY RANGE (created_at)` — Yearly or Quarterly partitions | Retains 8+ financial years; older partitions moved to colder tablespace or archived to S3 Parquet/SQL after statutory retention review. |
| **`stock_ledger`** | `posted_at` | `PARTITION BY RANGE (posted_at)` — Yearly (aligned with Indian FY `Apr–Mar`, `PK(id, posted_at)`) | Keeps active FY ledger hot in RAM; note `production_material_issues` / `production_outputs` omit FK or use composite `(stock_ledger_id, posted_at)` when partitioned. |
| **`document_access_logs`** | `accessed_at` | `PARTITION BY RANGE (accessed_at)` — Quarterly | Easy archival/drop after security log retention window. |
| **`notifications`** | `created_at` | `PARTITION BY RANGE (created_at)` — Monthly | Prune read notifications > 180 days without `VACUUM` bloat. |

---

## 3. Dashboard Aggregation & Read Performance

1. **Avoid N+1 & Full-Table Ledger Scans on `/dashboard`:**
   - Maintain indexed summary queries scoped by `accounting_period_id` / `date` range, or refresh lightweight materialized views (`mv_monthly_sales_summary`, `mv_stock_valuation_summary`) on a short BullMQ schedule / trigger-notified refresh for executive charts.
   - Transactional checks (credit limits, ATP stock, invoice totals) **always** query live indexed tables—never stale materialized views.
2. **Connection Pooling:** Deploy PgBouncer (transaction pooling mode) or tuned Prisma pool sizing matched to NestJS container concurrency, ensuring `SET LOCAL` works cleanly per transaction.
