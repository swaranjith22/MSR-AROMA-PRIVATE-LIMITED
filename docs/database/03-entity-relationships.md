# 03 — Entity Relationship Diagrams (Separated by Business Domain)

**Purpose:** Domain-by-domain Mermaid ER diagrams illustrating normalized tables, cardinalities, and foreign-key relationships across all 29 MSR Aroma ERP areas.

---

## Domain 1: Organisation, Branches, Users, RBAC & HR

```mermaid
erDiagram
    companies ||--o{ company_branches : operates
    companies ||--o{ gst_registrations : holds
    company_branches ||--o{ gst_registrations : "mapped to"
    companies ||--o{ users : employs_accounts
    users ||--o| user_mfa : secures
    users ||--o{ refresh_tokens : issues
    users ||--o{ user_role_assignments : has
    roles ||--o{ user_role_assignments : granted_in
    roles ||--o{ role_permissions : contains
    permissions ||--o{ role_permissions : referenced_by
    users ||--o{ user_scopes : restricted_by
    companies ||--o{ departments : defines
    companies ||--o{ designations : defines
    companies ||--o{ employees : employs
    employees ||--o| users : links_login
    employees }o--o| employees : reports_to
    departments ||--o{ employees : contains
    designations ||--o{ employees : holds
    employees ||--o{ sales_targets : assigned
    employees ||--o{ incentive_accruals : earns
    employees ||--o{ attendance_logs : records
    employees ||--o{ leave_balances : tracks
    employees ||--o{ leave_requests : submits
    leave_types ||--o{ leave_requests : categorizes
    employees ||--o{ salary_structures : has
    payroll_runs ||--o{ payslips : generates
    employees ||--o{ payslips : receives
```

---

## Domain 2: Distribution Hierarchy, Parties, Products & Pricing

```mermaid
erDiagram
    companies ||--o{ territories : segments
    territories }o--o| territories : parent_territory
    companies ||--o{ parties : manages
    territories ||--o{ parties : locates
    parties }o--o| parties : parent_party
    parties ||--o| customer_profiles : extends_customer
    parties ||--o| supplier_profiles : extends_supplier
    parties ||--o{ distribution_hierarchy_links : ancestor_descendant
    parties ||--o{ party_credit_histories : logs_credit_changes

    companies ||--o{ units_of_measurement : defines
    units_of_measurement ||--o{ uom_conversions : converts_from
    companies ||--o{ product_categories : classifies
    product_categories ||--o{ products : groups
    hsn_sac_masters ||--o{ products : tax_classifies
    products ||--o{ product_skus : variants
    units_of_measurement ||--o{ product_skus : base_uom
    parties ||--o{ supplier_sku_terms : supplies
    product_skus ||--o{ supplier_sku_terms : sourced_via

    companies ||--o{ price_lists : defines
    price_lists ||--o{ price_list_items : prices
    product_skus ||--o{ price_list_items : priced_in
    price_list_items ||--o{ price_history_log : audits_changes
```

---

## Domain 3: Warehouses, Batches, Inventory Movements & Reservations

```mermaid
erDiagram
    company_branches ||--o{ warehouses : houses
    warehouses ||--o{ warehouse_zones : divides_into
    product_skus ||--o{ stock_batches : tracked_in_batches
    warehouses ||--o{ stock_ledger : stores_movements
    warehouse_zones ||--o{ stock_ledger : bins
    product_skus ||--o{ stock_ledger : moves_sku
    stock_batches ||--o{ stock_ledger : moves_batch

    warehouses ||--o{ stock_reservations : reserves_at
    product_skus ||--o{ stock_reservations : reserves_sku
    stock_batches ||--o{ stock_reservations : reserves_batch

    warehouses ||--o{ stock_adjustments : adjusts_at
    stock_adjustments ||--o{ stock_adjustment_lines : details
    product_skus ||--o{ stock_adjustment_lines : adjusts_sku
    stock_batches ||--o{ stock_adjustment_lines : adjusts_batch

    warehouses ||--o{ stock_transfers : transfers_between
    stock_transfers ||--o{ stock_transfer_lines : transfers
    product_skus ||--o{ stock_transfer_lines : item
    stock_batches ||--o{ stock_transfer_lines : batch
```

---

## Domain 4: Order-to-Cash (Sales, Schemes, Dispatch, Returns & Credit Notes)

```mermaid
erDiagram
    parties ||--o{ sales_orders : places
    employees ||--o{ sales_orders : sells
    price_lists ||--o{ sales_orders : prices
    sales_orders ||--o{ sales_order_lines : contains
    product_skus ||--o{ sales_order_lines : ordered_sku

    companies ||--o{ trade_schemes : runs
    trade_schemes ||--o{ scheme_slabs : defines_slabs
    trade_schemes ||--o{ scheme_bonus_items : grants_bonus
    sales_orders ||--o{ scheme_applications : applies
    trade_schemes ||--o{ scheme_applications : applied_via

    sales_orders ||--o{ tax_invoices : billed_as
    gst_registrations ||--o{ tax_invoices : issued_by_gstin
    tax_invoices ||--o{ tax_invoice_lines : bills
    stock_batches ||--o{ tax_invoice_lines : fulfills_batch
    tax_invoices ||--o| invoice_e_compliance : irn_qr_metadata

    tax_invoices ||--o{ delivery_challans : dispatched_via
    delivery_challans ||--o{ delivery_challan_lines : ships
    delivery_challans ||--o| proof_of_deliveries : confirmed_by

    tax_invoices ||--o{ sales_returns : returned_against
    sales_returns ||--o{ sales_return_lines : returns
    sales_returns ||--o| credit_notes : settles_via
    tax_invoices ||--o{ credit_notes : reverses_partially
    credit_notes ||--o{ credit_note_lines : details
```

---

## Domain 5: Procure-to-Pay (Suppliers, POs, GRNs, Purchase Bills & Debit Notes)

```mermaid
erDiagram
    parties ||--o{ purchase_orders : supplies_to
    warehouses ||--o{ purchase_orders : delivers_to
    purchase_orders ||--o{ purchase_order_lines : requests
    product_skus ||--o{ purchase_order_lines : orders_sku

    purchase_orders ||--o{ goods_receipt_notes : received_via
    warehouses ||--o{ goods_receipt_notes : receives_at
    goods_receipt_notes ||--o{ grn_lines : inspects
    stock_batches ||--o{ grn_lines : creates_batch

    purchase_orders ||--o{ purchase_invoices : billed_by
    goods_receipt_notes ||--o{ purchase_invoices : matched_to
    purchase_invoices ||--o{ purchase_invoice_lines : itemizes

    purchase_invoices ||--o{ purchase_returns : returned_against
    purchase_returns ||--o| debit_notes : settles_via
```

---

## Domain 6: Manufacturing, BOM, Quality Control & Wastage

```mermaid
erDiagram
    product_skus ||--o{ boms : outputs_sku
    boms ||--o{ bom_lines : requires_input
    product_skus ||--o{ bom_lines : consumed_sku

    boms ||--o{ production_batches : executes
    warehouses ||--o{ production_batches : produces_at
    parties ||--o{ production_batches : "job_work_vendor (optional)"

    production_batches ||--o{ production_material_issues : consumes
    stock_batches ||--o{ production_material_issues : issues_batch
    production_batches ||--o{ production_outputs : yields
    stock_batches ||--o{ production_outputs : produces_batch

    quality_check_templates ||--o{ quality_checks : defines_criteria
    production_batches ||--o{ quality_checks : inspected_by
    goods_receipt_notes ||--o{ quality_checks : inward_qc
    production_batches ||--o{ production_wastage_logs : records_loss
    production_batches ||--o{ production_overhead_allocations : absorbs_overhead
```

---

## Domain 7: Payments, Accounting, Expenses & Indian GST

```mermaid
erDiagram
    companies ||--o{ bank_accounts : holds
    parties ||--o{ payments : pays_or_receives
    bank_accounts ||--o{ payments : settles_through
    payments ||--o{ payment_allocations : allocates_to
    tax_invoices ||--o{ payment_allocations : settled_by
    purchase_invoices ||--o{ payment_allocations : paid_by
    payments ||--o| cheque_instruments : uses_cheque
    cheque_instruments ||--o{ cheque_events : tracks_clearance
    bank_accounts ||--o{ bank_statements : imports
    bank_statements ||--o{ bank_reconciliation_matches : matches
    journal_lines ||--o{ bank_reconciliation_matches : reconciles

    companies ||--o{ fiscal_years : defines
    fiscal_years ||--o{ accounting_periods : splits_into
    companies ||--o{ chart_of_accounts : maintains
    chart_of_accounts }o--o| chart_of_accounts : parent_account
    chart_of_accounts ||--o{ posting_control_accounts : maps_system_events

    accounting_periods ||--o{ journal_entries : contains
    journal_entries ||--o{ journal_lines : balances
    chart_of_accounts ||--o{ journal_lines : posts_to
    parties ||--o{ journal_lines : subledger_party
    journal_entries ||--o{ journal_reversal_links : reverses

    hsn_sac_masters ||--o{ gst_tax_rates : rates_over_time
    gst_registrations ||--o{ gst_tax_ledger_entries : reports_tax
    gst_registrations ||--o{ gst_returns : files
    gst_returns ||--o{ gst_reconciliation_items : reconciles_2b
    purchase_invoices ||--o{ gst_reconciliation_items : compares_against
    gst_returns ||--o{ gst_filing_acknowledgements : stores_arn

    expense_categories ||--o{ expenses : classifies
    expenses ||--o{ expense_lines : itemizes
    expenses ||--o{ expense_settlements : settles_via
```

---

## Domain 8: Approvals, Documents, Notifications & Audit Governance

```mermaid
erDiagram
    companies ||--o{ approval_policies : configures
    approval_policies ||--o{ approval_policy_steps : defines_chain
    users ||--o{ approval_delegations : delegates_to
    approval_policies ||--o{ approval_requests : instantiates
    approval_requests ||--o{ approval_history : records_decisions

    companies ||--o{ attachments : stores_metadata
    attachments ||--o{ document_access_logs : audits_downloads

    users ||--o{ notifications : receives
    notifications ||--o{ notification_deliveries : dispatches_via
    companies ||--o{ report_schedules : schedules

    companies ||--o{ audit_logs : appends
    companies ||--o{ idempotency_keys : deduplicates_writes
```
