# 02 — PostgreSQL 16 Data Dictionary (All 29 Domains)

**Conventions:**
- Every monetary column uses `NUMERIC(16,2)` or `NUMERIC(14,2)`; quantities use `NUMERIC(14,3)`; unit costs use `NUMERIC(14,4)`; tax/percentage rates use `NUMERIC(5,2)`. **Zero floating-point types (`float`, `real`, `double precision`) are used.**
- Unless noted otherwise, every tenant table carries `company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT`, `created_at timestamptz NOT NULL DEFAULT now()`, and `updated_at timestamptz NOT NULL DEFAULT now()`.
- **Deletion Policy Summary:** Financial, ledger, stock, manufacturing, and audit tables enforce `ON DELETE RESTRICT` (plus `BEFORE DELETE` triggers on posted/append-only records). Master tables use `is_active boolean` soft deactivation.

---

## Domain 1: Companies, Branches & GST Registrations

### 1.1 `companies`
- **Purpose:** Top-level legal entity tenant record (MSR Aroma Private Limited).
- **Columns:** `id uuid PK`, `legal_name text NOT NULL`, `trade_name text`, `pan varchar(10)`, `cin varchar(21)`, `currency char(3) NOT NULL DEFAULT 'INR'`, `fy_start_month smallint NOT NULL DEFAULT 4`, `is_active boolean NOT NULL DEFAULT true`, `created_at timestamptz`.
- **Constraints & Indexes:** `PK(id)`, `UNIQUE(pan)`, `CHECK (fy_start_month BETWEEN 1 AND 12)`, `CHECK (currency = 'INR')`.
- **Relationships:** Parent of all tenant-scoped tables. **Deletion:** `RESTRICT` always.

### 1.2 `company_branches`
- **Purpose:** Physical plants, offices, and regional billing branches.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `branch_code varchar(20) NOT NULL`, `branch_name text NOT NULL`, `branch_type text NOT NULL`, `address_line1 text NOT NULL`, `city text NOT NULL`, `state_code char(2) NOT NULL`, `pincode varchar(10)`, `is_head_office boolean NOT NULL DEFAULT false`, `is_active boolean NOT NULL DEFAULT true`.
- **Constraints & Indexes:** `PK(id)`, `UNIQUE(company_id, branch_code)`, `CHECK (branch_type IN ('hq','factory','depot','office'))`, `IX(company_id, state_code)`.
- **Relationships:** `N:1 companies`; `1:N warehouses`, `N:1 gst_registrations`. **Deletion:** `RESTRICT` if referenced by warehouses or invoices.

### 1.3 `gst_registrations`
- **Purpose:** State-wise Indian GSTIN registrations and invoice numbering series *(supports single or multi-state GSTINs per Q9)*.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `branch_id uuid FK NULL`, `gstin varchar(15) NOT NULL`, `state_code char(2) NOT NULL`, `registration_type text NOT NULL`, `effective_from date NOT NULL`, `effective_to date`, `invoice_prefix varchar(10) NOT NULL`, `is_active boolean NOT NULL DEFAULT true`.
- **Constraints & Indexes:** `PK(id)`, `UNIQUE(company_id, gstin)`, `CHECK (registration_type IN ('regular','composition','isd'))`, `CHECK (char_length(gstin) = 15)`.
- **Relationships:** `1:N tax_invoices`, `1:N gst_returns`, `1:N gst_tax_ledger_entries`. **Deletion:** `RESTRICT` if linked to any tax record or return.

---

## Domain 2: Users, Roles, Permissions & Assignments

### 2.1 `users`
- **Purpose:** Authentication accounts for internal staff, CA, and external channel partners.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `full_name text NOT NULL`, `email citext`, `mobile varchar(15)`, `password_hash text NOT NULL`, `is_active boolean NOT NULL DEFAULT true`, `failed_attempts smallint NOT NULL DEFAULT 0`, `locked_until timestamptz`, `last_login_at timestamptz`, `created_at timestamptz`, `updated_at timestamptz`.
- **Constraints & Indexes:** `PK(id)`, `UNIQUE(email)`, `UNIQUE(mobile)`, `CHECK (email IS NOT NULL OR mobile IS NOT NULL)`, `IX(company_id, is_active)`.
- **Relationships:** `1:1? user_mfa`, `1:N refresh_tokens`, `1:N user_role_assignments`, `1:N user_scopes`. **Deletion:** `RESTRICT` if referenced in `audit_logs` or transactions; deactivate via `is_active = false`.

### 2.2 `user_mfa`
- **Purpose:** TOTP MFA secrets and recovery hashes (mandatory for Super Admin, Admin, CA).
- **Columns:** `user_id uuid PK FK -> users(id)`, `mfa_method text NOT NULL`, `encrypted_secret text NOT NULL`, `recovery_codes_hash jsonb NOT NULL`, `is_verified boolean NOT NULL DEFAULT false`, `verified_at timestamptz`.
- **Constraints:** `CHECK (mfa_method IN ('totp','email_otp'))`. **Deletion:** `CASCADE` only on unreferenced user cleanup; otherwise `RESTRICT`.

### 2.3 `refresh_tokens`
- **Purpose:** Revocable session tokens with device tracking for Web & Flutter Android.
- **Columns:** `id uuid PK`, `user_id uuid FK -> users(id)`, `token_hash text NOT NULL`, `device_label text`, `ip inet`, `expires_at timestamptz NOT NULL`, `revoked_at timestamptz`, `created_at timestamptz`.
- **Constraints & Indexes:** `UNIQUE(token_hash)`, `IX(user_id, revoked_at, expires_at)`. **Deletion:** Prune expired/revoked rows after retention window.

### 2.4 `roles` & `permissions` & `role_permissions`
- **Purpose:** Extensible RBAC catalog preserving system role keys (`founder`, `admin`, `general_manager`, `sales_manager`, `sales_employee`, `accountant`, `purchase_manager`, `stock_manager`, `production_manager`, `chartered_accountant`, `super_stockist`, `distributor`, `retailer`).
- **`roles` Columns:** `id uuid PK`, `company_id uuid FK`, `role_key text NOT NULL`, `display_name text NOT NULL`, `is_system boolean NOT NULL DEFAULT true`, `requires_mfa boolean NOT NULL DEFAULT false`. `UNIQUE(company_id, role_key)`.
- **`permissions` Columns:** `id uuid PK`, `permission_key text UNIQUE NOT NULL`, `module_code text NOT NULL`, `description text NOT NULL`.
- **`role_permissions` Columns:** `role_id uuid FK`, `permission_id uuid FK`, `PK(role_id, permission_id)`. **Deletion:** `RESTRICT` on system roles.

### 2.5 `user_role_assignments` & `user_scopes`
- **Purpose:** Assigns roles and data-isolation scopes (`territory`, `party`, `warehouse`, `employee`) to users.
- **`user_role_assignments`:** `id uuid PK`, `user_id uuid FK`, `role_id uuid FK`, `assigned_by uuid FK -> users(id)`, `assigned_at timestamptz`, `is_active boolean DEFAULT true`, `UNIQUE(user_id, role_id)`.
- **`user_scopes`:** `user_id uuid FK`, `scope_type text CHECK(scope_type IN ('territory','party','warehouse','employee'))`, `scope_id uuid NOT NULL`, `PK(user_id, scope_type, scope_id)`, `IX(scope_type, scope_id)`. **Deletion:** `RESTRICT` if historical audit references exist; deactivate or remove stale scope assignments with audit log.

---

## Domain 3: Employees & Organizational Hierarchy

### 3.1 `departments` & `designations`
- **Purpose:** Organizational taxonomy for reporting and expense/payroll grouping.
- **`departments`:** `id uuid PK`, `company_id uuid FK`, `code varchar(20)`, `name text NOT NULL`, `UNIQUE(company_id, code)`.
- **`designations`:** `id uuid PK`, `company_id uuid FK`, `title text NOT NULL`, `grade_level smallint`, `UNIQUE(company_id, title)`. **Deletion:** `RESTRICT` if referenced by `employees`.

### 3.2 `employees`
- **Purpose:** HR profile, reporting manager tree, territory assignment, and optional ERP user link.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `user_id uuid UNIQUE FK -> users(id)`, `employee_code text NOT NULL`, `full_name text NOT NULL`, `department_id uuid FK`, `designation_id uuid FK`, `manager_id uuid FK -> employees(id)`, `primary_territory_id uuid FK -> territories(id)`, `joining_date date NOT NULL`, `exit_date date`, `employment_status text NOT NULL DEFAULT 'active'`.
- **Constraints & Indexes:** `UNIQUE(company_id, employee_code)`, `CHECK (employment_status IN ('active','on_leave','resigned','terminated'))`, `CHECK (manager_id <> id)`, `IX(company_id, manager_id)`. **Deletion:** `RESTRICT` always.

### 3.3 `sales_targets` & `incentive_accruals`
- **Purpose:** Monthly/quarterly quotas and calculated incentive accruals linked to verified sales/collections.
- **`sales_targets`:** `id uuid PK`, `company_id uuid FK`, `employee_id uuid FK`, `period_month char(7) NOT NULL`, `target_sales_amount NUMERIC(16,2) NOT NULL`, `target_collection_amount NUMERIC(16,2) NOT NULL DEFAULT 0`, `UNIQUE(company_id, employee_id, period_month)`, `CHECK(target_sales_amount >= 0)`.
- **`incentive_accruals`:** `id uuid PK`, `company_id uuid FK`, `employee_id uuid FK`, `period_month char(7) NOT NULL`, `achieved_sales NUMERIC(16,2) NOT NULL`, `accrued_amount NUMERIC(16,2) NOT NULL`, `status text NOT NULL DEFAULT 'draft'`, `approved_by uuid FK -> users(id)`. **Deletion:** `RESTRICT` once approved/paid.

---

## Domain 4: Customers & Distribution Hierarchy

### 4.1 `territories`
- **Purpose:** Hierarchical geographic sales territories (Zone → State → Region → City/Beat).
- **Columns:** `id uuid PK`, `company_id uuid FK`, `parent_id uuid FK -> territories(id)`, `code text NOT NULL`, `name text NOT NULL`, `level_name text NOT NULL`, `is_active boolean NOT NULL DEFAULT true`.
- **Constraints & Indexes:** `UNIQUE(company_id, code)`, `CHECK (parent_id <> id)`, `IX(company_id, parent_id)`. **Deletion:** `RESTRICT`.

### 4.2 `parties`
- **Purpose:** Unified B2B/B2C party registry (`company`, `super_stockist`, `distributor`, `retailer`, `customer`, `supplier`).
- **Columns:** `id uuid PK`, `company_id uuid FK`, `party_code text NOT NULL`, `party_type text NOT NULL`, `parent_party_id uuid FK -> parties(id)`, `territory_id uuid FK -> territories(id)`, `legal_name text NOT NULL`, `trade_name text`, `gstin varchar(15)`, `pan varchar(10)`, `state_code char(2)`, `mobile varchar(15)`, `email citext`, `opening_balance NUMERIC(16,2) NOT NULL DEFAULT 0`, `is_active boolean NOT NULL DEFAULT true`.
- **Constraints & Indexes:** `UNIQUE(company_id, party_code)`, `CHECK (party_type IN ('company','super_stockist','distributor','retailer','customer','supplier'))`, `CHECK (parent_party_id <> id)`, `IX(company_id, parent_party_id, party_type)`, `GIN(legal_name gin_trgm_ops)`. **Deletion:** `RESTRICT` if any invoice, order, payment, or journal references `party_id`.

### 4.3 `customer_profiles`, `distribution_hierarchy_links` & `party_credit_histories`
- **`customer_profiles`:** `party_id uuid PK FK -> parties(id)`, `credit_limit NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(credit_limit >= 0)`, `credit_days integer NOT NULL DEFAULT 0 CHECK(credit_days >= 0)`, `default_price_list_id uuid FK -> price_lists(id)`, `assigned_salesperson_id uuid FK -> employees(id)`, `is_credit_blocked boolean NOT NULL DEFAULT false`.
- **`distribution_hierarchy_links`:** Closure table (`ancestor_party_id uuid FK`, `descendant_party_id uuid FK`, `depth smallint NOT NULL CHECK(depth >= 0)`, `PK(ancestor_party_id, descendant_party_id)`) enabling O(1) subtree queries for Super Stockists & Distributors.
- **`party_credit_histories`:** `id uuid PK`, `company_id uuid FK`, `party_id uuid FK`, `previous_limit NUMERIC(16,2)`, `new_limit NUMERIC(16,2)`, `changed_by uuid FK`, `approval_request_id uuid FK`, `changed_at timestamptz`. **Deletion:** `RESTRICT`.

---

## Domain 5: Suppliers

### 5.1 `supplier_profiles` & `supplier_sku_terms`
- **Purpose:** Vendor payment terms, bank KYC, MSME/TDS classification, and SKU lead-time/rate agreements.
- **`supplier_profiles`:** `party_id uuid PK FK -> parties(id)`, `payment_terms_days integer NOT NULL DEFAULT 30`, `msme_reg_no text`, `tds_section varchar(10)`, `bank_account_no text`, `ifsc_code varchar(11)`, `is_approved_vendor boolean NOT NULL DEFAULT true`.
- **`supplier_sku_terms`:** `id uuid PK`, `company_id uuid FK`, `supplier_id uuid FK -> parties(id)`, `sku_id uuid FK -> product_skus(id)`, `agreed_unit_cost NUMERIC(14,4) NOT NULL CHECK(agreed_unit_cost >= 0)`, `lead_time_days integer NOT NULL DEFAULT 7`, `min_order_qty NUMERIC(14,3) NOT NULL DEFAULT 1`, `effective_from date NOT NULL`, `effective_to date`, `UNIQUE(company_id, supplier_id, sku_id, effective_from)`. **Deletion:** `RESTRICT` if referenced by POs or bills.

---

## Domain 6: Products, Categories, SKUs & Units of Measurement

### 6.1 `units_of_measurement` & `uom_conversions`
- **Purpose:** Explicit UOM definitions (`kg`, `g`, `pouch`, `jar`, `case`, `roll`) and deterministic conversion factors (e.g., `1 case = 50 pouches`).
- **`units_of_measurement`:** `id uuid PK`, `company_id uuid FK`, `uom_code varchar(12) NOT NULL`, `uom_name text NOT NULL`, `is_base boolean NOT NULL DEFAULT false`, `UNIQUE(company_id, uom_code)`.
- **`uom_conversions`:** `id uuid PK`, `company_id uuid FK`, `sku_id uuid FK NULL`, `from_uom_id uuid FK`, `to_uom_id uuid FK`, `multiplier NUMERIC(14,6) NOT NULL CHECK(multiplier > 0)`, `UNIQUE(company_id, sku_id, from_uom_id, to_uom_id)`. **Deletion:** `RESTRICT`.

### 6.2 `product_categories`, `products` & `product_skus`
- **`product_categories`:** `id uuid PK`, `company_id uuid FK`, `parent_id uuid FK NULL`, `name text NOT NULL`, `UNIQUE(company_id, name)`.
- **`products`:** `id uuid PK`, `company_id uuid FK`, `category_id uuid FK`, `product_type text NOT NULL CHECK(product_type IN ('raw_material','finished_goods','packaging_material','wip_bulk'))`, `name text NOT NULL`, `hsn_master_id uuid FK -> hsn_sac_masters(id)`, `base_uom_id uuid FK -> units_of_measurement(id)`, `shelf_life_days integer CHECK(shelf_life_days > 0)`, `is_batch_tracked boolean NOT NULL DEFAULT true`, `is_active boolean NOT NULL DEFAULT true`, `UNIQUE(company_id, name)`.
- **`product_skus`:** `id uuid PK`, `company_id uuid FK`, `product_id uuid FK -> products(id)`, `sku_code citext NOT NULL`, `sku_name text NOT NULL`, `pack_size NUMERIC(12,3) NOT NULL CHECK(pack_size > 0)`, `pack_uom_id uuid FK -> units_of_measurement(id)`, `units_per_case integer CHECK(units_per_case > 0)`, `barcode varchar(32)`, `mrp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(mrp >= 0)`, `reorder_point NUMERIC(14,3) NOT NULL DEFAULT 0`, `is_active boolean NOT NULL DEFAULT true`, `UNIQUE(company_id, sku_code)`, `UNIQUE(company_id, barcode)`. **Deletion:** `RESTRICT` if referenced in stock, BOM, or orders.

---

## Domain 7: Product Price Lists & Effective-Dated Price History

### 7.1 `price_lists`, `price_list_items` & `price_history_log`
- **Purpose:** Channel-tier, territory, and MOQ-slab pricing with non-overlapping effective dates and immutable price change audit.
- **`price_lists`:** `id uuid PK`, `company_id uuid FK`, `name text NOT NULL`, `channel_type text CHECK(channel_type IN ('super_stockist','distributor','retailer','customer'))`, `territory_id uuid FK NULL`, `is_tax_inclusive boolean NOT NULL DEFAULT false`, `effective_from date NOT NULL`, `effective_to date`, `is_active boolean NOT NULL DEFAULT true`, `CHECK(effective_to IS NULL OR effective_to >= effective_from)`.
- **`price_list_items`:** `id uuid PK`, `price_list_id uuid FK -> price_lists(id)`, `sku_id uuid FK -> product_skus(id)`, `min_quantity NUMERIC(14,3) NOT NULL DEFAULT 1 CHECK(min_quantity > 0)`, `selling_price NUMERIC(14,2) NOT NULL CHECK(selling_price >= 0)`, `UNIQUE(price_list_id, sku_id, min_quantity)`.
- **`price_history_log`:** `id uuid PK`, `company_id uuid FK`, `price_list_item_id uuid FK`, `old_price NUMERIC(14,2)`, `new_price NUMERIC(14,2) NOT NULL`, `changed_by uuid FK`, `changed_at timestamptz NOT NULL DEFAULT now()`. **Deletion:** `RESTRICT` on `price_lists` referenced by orders; `price_history_log` is append-only.

---

## Domain 8: Warehouses, Batches & Expiry Dates

### 8.1 `warehouses`, `warehouse_zones` & `stock_batches`
- **`warehouses`:** `id uuid PK`, `company_id uuid FK`, `branch_id uuid FK -> company_branches(id)`, `code text NOT NULL`, `name text NOT NULL`, `warehouse_type text NOT NULL CHECK(warehouse_type IN ('raw_store','packaging_store','fg_central','regional_depot','quarantine'))`, `is_active boolean NOT NULL DEFAULT true`, `UNIQUE(company_id, code)`.
- **`warehouse_zones`:** `id uuid PK`, `warehouse_id uuid FK -> warehouses(id)`, `zone_code text NOT NULL`, `zone_type text CHECK(zone_type IN ('sellable','quarantine','damaged_scrap','staging'))`, `UNIQUE(warehouse_id, zone_code)`.
- **`stock_batches`:** `id uuid PK`, `company_id uuid FK`, `sku_id uuid FK -> product_skus(id)`, `batch_no text NOT NULL`, `supplier_batch_no text`, `manufactured_on date`, `expires_on date`, `qc_status text NOT NULL DEFAULT 'pending' CHECK(qc_status IN ('pending','passed','hold','rejected'))`, `UNIQUE(company_id, sku_id, batch_no)`, `CHECK(expires_on IS NULL OR manufactured_on IS NULL OR expires_on >= manufactured_on)`.
- **Indexes:** `IX(company_id, sku_id, expires_on)` for FEFO picking. **Deletion:** `RESTRICT`.

---

## Domain 9: Inventory Movements & Stock Reservations

### 9.1 `stock_ledger` *(Append-Only)*
- **Purpose:** Authoritative source of truth for all stock quantities and unit costs; direct balance updates are forbidden.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `warehouse_id uuid FK`, `zone_id uuid FK NULL`, `sku_id uuid FK`, `batch_id uuid FK NULL`, `movement_type text NOT NULL`, `quantity_in NUMERIC(14,3) NOT NULL DEFAULT 0`, `quantity_out NUMERIC(14,3) NOT NULL DEFAULT 0`, `unit_cost NUMERIC(14,4) NOT NULL DEFAULT 0`, `total_value NUMERIC(16,2) NOT NULL DEFAULT 0`, `reference_type text NOT NULL`, `reference_id uuid NOT NULL`, `posted_at timestamptz NOT NULL DEFAULT now()`, `posted_by uuid FK -> users(id)`.
- **Constraints & Indexes:** `CHECK (quantity_in >= 0 AND quantity_out >= 0)`, `CHECK ((quantity_in = 0) <> (quantity_out = 0))`, `CHECK (movement_type IN ('opening_balance','purchase_receipt','purchase_return','production_issue','production_receipt','sales_dispatch','sales_return','transfer_out','transfer_in','adjustment_in','adjustment_out','damage','expiry'))`, `IX(company_id, warehouse_id, sku_id, batch_id, posted_at)`, `IX(reference_type, reference_id)`.
- **Deletion:** Blocked by `BEFORE UPDATE OR DELETE` immutability trigger.

### 9.2 `stock_reservations`
- **Purpose:** Prevents overselling by reserving available stock for approved orders/batches prior to dispatch.
- **Columns:** `id uuid PK`, `company_id uuid FK`, `warehouse_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK NULL`, `source_type text NOT NULL`, `source_id uuid NOT NULL`, `reserved_qty NUMERIC(14,3) NOT NULL CHECK(reserved_qty > 0)`, `status text NOT NULL CHECK(status IN ('active','fulfilled','released','expired'))`, `expires_at timestamptz`, `created_at timestamptz`.
- **Constraints & Indexes:** `UNIQUE(company_id, source_type, source_id, sku_id, batch_id)`, `IX(company_id, warehouse_id, sku_id, status)`.

### 9.3 `stock_adjustments`, `stock_adjustment_lines`, `stock_transfers` & `stock_transfer_lines`
- **`stock_adjustments`:** `id uuid PK`, `company_id uuid FK`, `adjustment_no text NOT NULL`, `warehouse_id uuid FK`, `adjustment_date date NOT NULL`, `reason_code text NOT NULL`, `status text NOT NULL`, `version integer DEFAULT 1`, `approved_by uuid FK`, `UNIQUE(company_id, adjustment_no)`.
- **`stock_adjustment_lines`:** `id uuid PK`, `adjustment_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK`, `qty_delta NUMERIC(14,3) NOT NULL CHECK(qty_delta <> 0)`, `unit_cost NUMERIC(14,4) NOT NULL`.
- **`stock_transfers`:** `id uuid PK`, `company_id uuid FK`, `transfer_no text NOT NULL`, `from_warehouse_id uuid FK`, `to_warehouse_id uuid FK`, `transfer_date date NOT NULL`, `status text NOT NULL CHECK(status IN ('draft','approved','in_transit','received','cancelled'))`, `CHECK(from_warehouse_id <> to_warehouse_id)`, `UNIQUE(company_id, transfer_no)`.
- **`stock_transfer_lines`:** `id uuid PK`, `transfer_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK`, `dispatched_qty NUMERIC(14,3) NOT NULL CHECK(dispatched_qty > 0)`, `received_qty NUMERIC(14,3) DEFAULT 0`. **Deletion:** `RESTRICT` once posted/in-transit.

---

## Domain 10: Sales Orders & Invoices

### 10.1 `sales_orders` & `sales_order_lines`
- **Purpose:** Commercial order intake with server-resolved pricing, scheme discount snapshots, and credit checks.
- **`sales_orders`:** `id uuid PK`, `company_id uuid FK`, `order_no text NOT NULL`, `customer_id uuid FK -> parties(id)`, `salesperson_id uuid FK -> employees(id)`, `price_list_id uuid FK`, `warehouse_id uuid FK`, `order_date date NOT NULL`, `expected_dispatch_date date`, `status text NOT NULL`, `total_before_tax NUMERIC(16,2) NOT NULL DEFAULT 0`, `total_tax NUMERIC(16,2) NOT NULL DEFAULT 0`, `grand_total NUMERIC(16,2) NOT NULL DEFAULT 0`, `version integer NOT NULL DEFAULT 1`, `UNIQUE(company_id, order_no)`.
- **`sales_order_lines`:** `id uuid PK`, `sales_order_id uuid FK`, `sku_id uuid FK`, `quantity NUMERIC(14,3) NOT NULL CHECK(quantity > 0)`, `unit_price NUMERIC(14,2) NOT NULL CHECK(unit_price >= 0)`, `discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0`, `discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0`, `gst_rate NUMERIC(5,2) NOT NULL CHECK(gst_rate >= 0)`, `line_total NUMERIC(16,2) NOT NULL`. **Deletion:** `RESTRICT` once submitted/approved.

### 10.2 `tax_invoices`, `tax_invoice_lines` & `invoice_e_compliance`
- **Purpose:** Immutable GST-compliant tax invoices preserving historical prices, HSN, batch, and CGST/SGST/IGST splits.
- **`tax_invoices`:** `id uuid PK`, `company_id uuid FK`, `gst_registration_id uuid FK -> gst_registrations(id)`, `invoice_no text NOT NULL`, `sales_order_id uuid FK NULL`, `customer_id uuid FK -> parties(id)`, `salesperson_id uuid FK NULL`, `invoice_date date NOT NULL`, `due_date date NOT NULL`, `place_of_supply char(2) NOT NULL`, `supply_type text NOT NULL CHECK(supply_type IN ('b2b','b2c_large','b2c_small','export'))`, `status text NOT NULL`, `subtotal NUMERIC(16,2) NOT NULL`, `cgst NUMERIC(16,2) NOT NULL DEFAULT 0`, `sgst NUMERIC(16,2) NOT NULL DEFAULT 0`, `igst NUMERIC(16,2) NOT NULL DEFAULT 0`, `round_off NUMERIC(12,2) NOT NULL DEFAULT 0`, `grand_total NUMERIC(16,2) NOT NULL`, `journal_entry_id uuid FK NULL`, `version integer NOT NULL DEFAULT 1`, `approved_at timestamptz`, `approved_by uuid FK`, `UNIQUE(company_id, gst_registration_id, invoice_no)`.
- **`tax_invoice_lines`:** `id uuid PK`, `invoice_id uuid FK -> tax_invoices(id)`, `sku_id uuid FK`, `batch_id uuid FK -> stock_batches(id)`, `hsn_code varchar(16) NOT NULL`, `quantity NUMERIC(14,3) NOT NULL CHECK(quantity > 0)`, `unit_price NUMERIC(14,2) NOT NULL`, `discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0`, `taxable_amount NUMERIC(16,2) NOT NULL`, `gst_rate NUMERIC(5,2) NOT NULL`, `cgst_amount NUMERIC(16,2) NOT NULL DEFAULT 0`, `sgst_amount NUMERIC(16,2) NOT NULL DEFAULT 0`, `igst_amount NUMERIC(16,2) NOT NULL DEFAULT 0`, `line_total NUMERIC(16,2) NOT NULL`.
- **`invoice_e_compliance`:** `invoice_id uuid PK FK -> tax_invoices(id)`, `irn varchar(64) UNIQUE`, `ack_no text`, `ack_date timestamptz`, `signed_qr_code text`, `eway_bill_no varchar(20)`, `eway_valid_until timestamptz`.
- **Deletion:** Blocked by `prevent_locked_mutation()` trigger (`RESTRICT`).

---

## Domain 11: Sales Returns & Credit Notes

### 11.1 `sales_returns`, `sales_return_lines`, `credit_notes` & `credit_note_lines`
- **`sales_returns`:** `id uuid PK`, `company_id uuid FK`, `return_no text NOT NULL`, `invoice_id uuid FK -> tax_invoices(id)`, `customer_id uuid FK -> parties(id)`, `warehouse_id uuid FK`, `return_date date NOT NULL`, `qc_disposition text NOT NULL CHECK(qc_disposition IN ('pending_qc','restock_saleable','scrap_damaged'))`, `status text NOT NULL`, `UNIQUE(company_id, return_no)`.
- **`sales_return_lines`:** `id uuid PK`, `sales_return_id uuid FK`, `invoice_line_id uuid FK -> tax_invoice_lines(id)`, `sku_id uuid FK`, `batch_id uuid FK`, `returned_qty NUMERIC(14,3) NOT NULL CHECK(returned_qty > 0)`, `unit_rate NUMERIC(14,2) NOT NULL`.
- **`credit_notes`:** `id uuid PK`, `company_id uuid FK`, `gst_registration_id uuid FK`, `note_no text NOT NULL`, `invoice_id uuid FK -> tax_invoices(id)`, `sales_return_id uuid FK NULL`, `note_date date NOT NULL`, `reason text NOT NULL`, `taxable_amount NUMERIC(16,2) NOT NULL`, `cgst NUMERIC(16,2) DEFAULT 0`, `sgst NUMERIC(16,2) DEFAULT 0`, `igst NUMERIC(16,2) DEFAULT 0`, `grand_total NUMERIC(16,2) NOT NULL`, `journal_entry_id uuid FK NULL`, `status text NOT NULL`, `UNIQUE(company_id, gst_registration_id, note_no)`.
- **`credit_note_lines`:** `id uuid PK`, `credit_note_id uuid FK`, `sku_id uuid FK`, `hsn_code varchar(16) NOT NULL`, `quantity NUMERIC(14,3) NOT NULL`, `unit_price NUMERIC(14,2) NOT NULL`, `gst_rate NUMERIC(5,2) NOT NULL`, `line_total NUMERIC(16,2) NOT NULL`. **Deletion:** `RESTRICT` once approved/posted.

---

## Domain 12: Purchase Orders, Receipts & Purchase Invoices

### 12.1 `purchase_orders`, `purchase_order_lines`, `goods_receipt_notes`, `grn_lines`
- **`purchase_orders`:** `id uuid PK`, `company_id uuid FK`, `po_no text NOT NULL`, `supplier_id uuid FK -> parties(id)`, `warehouse_id uuid FK`, `order_date date NOT NULL`, `expected_date date`, `status text NOT NULL`, `grand_total NUMERIC(16,2) NOT NULL DEFAULT 0`, `version integer DEFAULT 1`, `UNIQUE(company_id, po_no)`.
- **`purchase_order_lines`:** `id uuid PK`, `purchase_order_id uuid FK`, `sku_id uuid FK`, `quantity NUMERIC(14,3) NOT NULL CHECK(quantity > 0)`, `unit_cost NUMERIC(14,4) NOT NULL`, `gst_rate NUMERIC(5,2) NOT NULL`, `line_total NUMERIC(16,2) NOT NULL`.
- **`goods_receipt_notes`:** `id uuid PK`, `company_id uuid FK`, `grn_no text NOT NULL`, `purchase_order_id uuid FK NULL`, `supplier_id uuid FK`, `warehouse_id uuid FK`, `received_date date NOT NULL`, `qc_status text NOT NULL CHECK(qc_status IN ('pending','passed','partial','rejected'))`, `status text NOT NULL`, `UNIQUE(company_id, grn_no)`.
- **`grn_lines`:** `id uuid PK`, `grn_id uuid FK`, `po_line_id uuid FK NULL`, `sku_id uuid FK`, `batch_id uuid FK -> stock_batches(id)`, `received_qty NUMERIC(14,3) NOT NULL CHECK(received_qty > 0)`, `accepted_qty NUMERIC(14,3) NOT NULL DEFAULT 0`, `rejected_qty NUMERIC(14,3) NOT NULL DEFAULT 0`, `unit_cost NUMERIC(14,4) NOT NULL`.

### 12.2 `purchase_invoices`, `purchase_invoice_lines`, `purchase_returns` & `debit_notes`
- **`purchase_invoices`:** `id uuid PK`, `company_id uuid FK`, `supplier_id uuid FK -> parties(id)`, `supplier_invoice_no text NOT NULL`, `purchase_order_id uuid FK NULL`, `grn_id uuid FK NULL`, `invoice_date date NOT NULL`, `subtotal NUMERIC(16,2) NOT NULL`, `input_cgst NUMERIC(16,2) DEFAULT 0`, `input_sgst NUMERIC(16,2) DEFAULT 0`, `input_igst NUMERIC(16,2) DEFAULT 0`, `tds_deducted NUMERIC(16,2) DEFAULT 0`, `grand_total NUMERIC(16,2) NOT NULL`, `journal_entry_id uuid FK NULL`, `status text NOT NULL`, `UNIQUE(company_id, supplier_id, supplier_invoice_no)`.
- **`purchase_invoice_lines`:** `id uuid PK`, `purchase_invoice_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK NULL`, `hsn_code varchar(16) NOT NULL`, `quantity NUMERIC(14,3) NOT NULL`, `unit_cost NUMERIC(14,4) NOT NULL`, `taxable_amount NUMERIC(16,2) NOT NULL`, `gst_rate NUMERIC(5,2) NOT NULL`, `line_total NUMERIC(16,2) NOT NULL`.
- **`purchase_returns` & `debit_notes`:** Mirror `sales_returns` and `credit_notes` linked to `purchase_invoices(id)`. **Deletion:** `RESTRICT` via `prevent_locked_mutation()`.

---

## Domain 13 & 14: Payments, Allocations, Cheques & Bank Reconciliation

### 13.1 `bank_accounts` & `payments`
- **`bank_accounts`:** `id uuid PK`, `company_id uuid FK`, `account_name text NOT NULL`, `bank_name text NOT NULL`, `account_number text NOT NULL`, `ifsc_code varchar(11)`, `coa_account_id uuid FK -> chart_of_accounts(id)`, `is_active boolean DEFAULT true`, `UNIQUE(company_id, account_number)`.
- **`payments`:** `id uuid PK`, `company_id uuid FK`, `payment_no text NOT NULL`, `direction text NOT NULL CHECK(direction IN ('inbound_receipt','outbound_payout'))`, `party_id uuid FK -> parties(id)`, `bank_account_id uuid FK NULL`, `collected_by uuid FK -> employees(id)`, `payment_date date NOT NULL`, `mode text NOT NULL CHECK(mode IN ('cash','upi','bank_transfer','cheque'))`, `amount NUMERIC(16,2) NOT NULL CHECK(amount > 0)`, `reference_no text`, `proof_attachment_id uuid FK NULL`, `status text NOT NULL DEFAULT 'submitted'`, `journal_entry_id uuid FK NULL`, `approved_by uuid FK`, `approved_at timestamptz`, `UNIQUE(company_id, payment_no)`.

### 13.2 `payment_allocations`, `cheque_instruments`, `cheque_events`, `bank_statements` & `bank_reconciliation_matches`
- **`payment_allocations`:** `id uuid PK`, `payment_id uuid FK -> payments(id)`, `target_type text NOT NULL CHECK(target_type IN ('tax_invoice','purchase_invoice','debit_note','credit_note'))`, `target_id uuid NOT NULL`, `allocated_amount NUMERIC(16,2) NOT NULL CHECK(allocated_amount > 0)`, `UNIQUE(payment_id, target_type, target_id)`. *(Only active when `payments.status = 'approved'` / `'posted'`.)*
- **`cheque_instruments`:** `payment_id uuid PK FK -> payments(id)`, `cheque_no varchar(20) NOT NULL`, `cheque_date date NOT NULL`, `drawer_bank text NOT NULL`, `current_state text NOT NULL CHECK(current_state IN ('received','deposited','cleared','bounced','cancelled'))`.
- **`cheque_events`:** `id uuid PK`, `payment_id uuid FK`, `event_type text NOT NULL`, `event_date date NOT NULL`, `bank_charges NUMERIC(14,2) DEFAULT 0`, `reversal_journal_id uuid FK NULL`, `notes text`.
- **`bank_statements`:** `id uuid PK`, `company_id uuid FK`, `bank_account_id uuid FK`, `txn_date date NOT NULL`, `utr_or_ref text`, `description text`, `debit NUMERIC(16,2) DEFAULT 0`, `credit NUMERIC(16,2) DEFAULT 0`, `is_reconciled boolean DEFAULT false`.
- **`bank_reconciliation_matches`:** `id uuid PK`, `bank_statement_id uuid FK`, `journal_line_id uuid FK`, `matched_amount NUMERIC(16,2) NOT NULL`, `matched_by uuid FK`, `matched_at timestamptz`. **Deletion:** `RESTRICT`.

---

## Domain 15, 16 & 17: Manufacturing BOM, Batches, Consumption, Output, QC & Wastage

### 15.1 `boms`, `bom_lines` & `production_batches`
- **`boms`:** `id uuid PK`, `company_id uuid FK`, `output_sku_id uuid FK -> product_skus(id)`, `version integer NOT NULL DEFAULT 1`, `standard_output_qty NUMERIC(14,3) NOT NULL CHECK(standard_output_qty > 0)`, `is_active boolean DEFAULT true`, `UNIQUE(company_id, output_sku_id, version)`.
- **`bom_lines`:** `id uuid PK`, `bom_id uuid FK -> boms(id)`, `input_sku_id uuid FK -> product_skus(id)`, `standard_qty NUMERIC(14,3) NOT NULL CHECK(standard_qty > 0)`, `expected_wastage_pct NUMERIC(5,2) NOT NULL DEFAULT 0`.
- **`production_batches`:** `id uuid PK`, `company_id uuid FK`, `batch_code text NOT NULL`, `bom_id uuid FK -> boms(id)`, `warehouse_id uuid FK -> warehouses(id)`, `third_party_party_id uuid FK NULL -> parties(id)`, `planned_qty NUMERIC(14,3) NOT NULL CHECK(planned_qty > 0)`, `actual_output_qty NUMERIC(14,3) DEFAULT 0`, `total_cost NUMERIC(16,2) DEFAULT 0`, `unit_cost NUMERIC(14,4) DEFAULT 0`, `status text NOT NULL`, `started_at timestamptz`, `completed_at timestamptz`, `UNIQUE(company_id, batch_code)`.

### 16.1 `production_material_issues` & `production_outputs`
- **`production_material_issues`:** `id uuid PK`, `production_batch_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK -> stock_batches(id)`, `issued_qty NUMERIC(14,3) NOT NULL CHECK(issued_qty > 0)`, `unit_cost NUMERIC(14,4) NOT NULL`, `stock_ledger_id uuid FK -> stock_ledger(id)`.
- **`production_outputs`:** `id uuid PK`, `production_batch_id uuid FK`, `output_sku_id uuid FK`, `output_batch_id uuid FK -> stock_batches(id)`, `output_qty NUMERIC(14,3) NOT NULL CHECK(output_qty > 0)`, `is_byproduct boolean DEFAULT false`, `stock_ledger_id uuid FK -> stock_ledger(id)`.

### 17.1 `quality_check_templates`, `quality_checks`, `production_wastage_logs` & `production_overhead_allocations`
- **`quality_check_templates`:** `id uuid PK`, `company_id uuid FK`, `product_category_id uuid FK NULL`, `checklist_schema jsonb NOT NULL`.
- **`quality_checks`:** `id uuid PK`, `company_id uuid FK`, `target_type text NOT NULL CHECK(target_type IN ('production_batch','grn','sales_return'))`, `target_id uuid NOT NULL`, `template_id uuid FK NULL`, `inspected_by uuid FK -> users(id)`, `result text NOT NULL CHECK(result IN ('pending','passed','hold','failed'))`, `measured_values jsonb NOT NULL DEFAULT '{}'::jsonb`, `inspected_at timestamptz`.
- **`production_wastage_logs`:** `id uuid PK`, `production_batch_id uuid FK`, `stage text NOT NULL`, `wastage_qty NUMERIC(14,3) NOT NULL CHECK(wastage_qty >= 0)`, `reason text NOT NULL`.
- **`production_overhead_allocations`:** `id uuid PK`, `production_batch_id uuid FK`, `cost_head text NOT NULL`, `amount NUMERIC(16,2) NOT NULL CHECK(amount >= 0)`, `coa_account_id uuid FK`. **Deletion:** `RESTRICT`.

---

## Domain 18 & 19: Double-Entry Accounting, Chart of Accounts & Journal Entries

### 18.1 `fiscal_years`, `accounting_periods`, `posting_control_accounts` & `journal_reversal_links`
- **`fiscal_years`:** `id uuid PK`, `company_id uuid FK`, `fy_code varchar(10) NOT NULL`, `start_date date NOT NULL`, `end_date date NOT NULL`, `is_closed boolean DEFAULT false`, `UNIQUE(company_id, fy_code)`, `EXCLUDE USING gist (company_id WITH =, daterange(start_date, end_date, '[]') WITH &&)`.
- **`accounting_periods`:** `id uuid PK`, `company_id uuid FK`, `fiscal_year_id uuid FK`, `period_code char(7) NOT NULL`, `start_date date NOT NULL`, `end_date date NOT NULL`, `lock_status text NOT NULL CHECK(lock_status IN ('open','soft_locked','closed'))`, `UNIQUE(company_id, period_code)`.
- **`posting_control_accounts`:** `id uuid PK`, `company_id uuid FK`, `event_key text NOT NULL`, `debit_account_id uuid FK`, `credit_account_id uuid FK`, `UNIQUE(company_id, event_key)`.
- **`journal_reversal_links`:** `original_journal_id uuid FK -> journal_entries(id)`, `reversal_journal_id uuid FK -> journal_entries(id)`, `reason text NOT NULL`, `PK(original_journal_id, reversal_journal_id)`.

### 19.1 `chart_of_accounts`, `journal_entries` & `journal_lines`
- **`chart_of_accounts`:** `id uuid PK`, `company_id uuid FK`, `account_code text NOT NULL`, `account_name text NOT NULL`, `account_type text NOT NULL CHECK(account_type IN ('asset','liability','equity','income','expense'))`, `parent_id uuid FK NULL`, `is_control_account boolean NOT NULL DEFAULT false`, `is_active boolean DEFAULT true`, `UNIQUE(company_id, account_code)`.
- **`journal_entries`:** `id uuid PK`, `company_id uuid FK`, `accounting_period_id uuid FK -> accounting_periods(id)`, `journal_no text NOT NULL`, `entry_date date NOT NULL`, `source_type text NOT NULL`, `source_id uuid`, `narration text`, `status text NOT NULL DEFAULT 'draft'`, `posted_at timestamptz`, `posted_by uuid FK`, `UNIQUE(company_id, journal_no)`, `UNIQUE(company_id, source_type, source_id)` *(partial `WHERE source_id IS NOT NULL AND status = 'posted'` preventing duplicate auto-postings)*.
- **`journal_lines`:** `id uuid PK`, `journal_id uuid FK -> journal_entries(id)`, `account_id uuid FK -> chart_of_accounts(id)`, `party_id uuid FK NULL -> parties(id)`, `debit NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(debit >= 0)`, `credit NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(credit >= 0)`, `narration text`, `CHECK((debit = 0) <> (credit = 0))`, `IX(journal_id)`, `IX(account_id, party_id)`.
- **Deletion:** `RESTRICT` + `assert_balanced_journal()` deferred trigger + `prevent_locked_mutation()` trigger.

---

## Domain 20 & 21: GST Classifications, Tax Ledger, Filing Periods & Acknowledgements

### 20.1 `hsn_sac_masters`, `gst_tax_rates` & `gst_tax_ledger_entries`
- **`hsn_sac_masters`:** `id uuid PK`, `company_id uuid FK`, `code varchar(16) NOT NULL`, `code_type text CHECK(code_type IN ('HSN','SAC'))`, `description text NOT NULL`, `UNIQUE(company_id, code)`.
- **`gst_tax_rates`:** `id uuid PK`, `company_id uuid FK`, `hsn_sac_id uuid FK`, `cgst_rate NUMERIC(5,2) NOT NULL`, `sgst_rate NUMERIC(5,2) NOT NULL`, `igst_rate NUMERIC(5,2) NOT NULL`, `cess_rate NUMERIC(5,2) DEFAULT 0`, `effective_from date NOT NULL`, `effective_to date`, `is_exempt boolean DEFAULT false`, `CHECK(igst_rate = cgst_rate + sgst_rate)` *(zero default rate; requires CA config)*.
- **`gst_tax_ledger_entries`:** `id uuid PK`, `company_id uuid FK`, `gst_registration_id uuid FK`, `source_type text NOT NULL`, `source_id uuid NOT NULL`, `tax_direction text CHECK(tax_direction IN ('output','input_itc','rcm_liability'))`, `tax_period char(7) NOT NULL`, `taxable_value NUMERIC(16,2) NOT NULL`, `cgst NUMERIC(16,2) DEFAULT 0`, `sgst NUMERIC(16,2) DEFAULT 0`, `igst NUMERIC(16,2) DEFAULT 0`, `posted_at timestamptz NOT NULL`.

### 21.1 `gst_returns`, `gst_reconciliation_items` & `gst_filing_acknowledgements`
- **`gst_returns`:** `id uuid PK`, `company_id uuid FK`, `gst_registration_id uuid FK`, `return_type text CHECK(return_type IN ('GSTR-1','GSTR-3B','GSTR-2B','GSTR-9','GSTR-9C'))`, `tax_period char(7) NOT NULL`, `status text NOT NULL CHECK(status IN ('open','reconciling','ready_for_ca','filed'))`, `UNIQUE(company_id, gst_registration_id, return_type, tax_period)`.
- **`gst_reconciliation_items`:** `id uuid PK`, `gst_return_id uuid FK`, `purchase_invoice_id uuid FK NULL`, `supplier_gstin varchar(15)`, `invoice_no text`, `invoice_date date`, `book_tax NUMERIC(16,2)`, `portal_tax NUMERIC(16,2)`, `match_status text CHECK(match_status IN ('matched','value_mismatch','missing_in_2b','missing_in_books','itc_deferred'))`, `ca_notes text`.
- **`gst_filing_acknowledgements`:** `id uuid PK`, `gst_return_id uuid FK`, `arn varchar(32) NOT NULL`, `filed_on date NOT NULL`, `filed_by uuid FK -> users(id)`, `attachment_id uuid FK -> attachments(id)`, `UNIQUE(gst_return_id, arn)`. **Deletion:** `RESTRICT`.

---

## Domain 22: Expenses

### 22.1 `expense_categories`, `expenses`, `expense_lines` & `expense_settlements`
- **`expense_categories`:** `id uuid PK`, `company_id uuid FK`, `name text NOT NULL`, `coa_account_id uuid FK`, `monthly_budget_limit NUMERIC(16,2)`, `UNIQUE(company_id, name)`.
- **`expenses`:** `id uuid PK`, `company_id uuid FK`, `expense_no text NOT NULL`, `expense_date date NOT NULL`, `category_id uuid FK`, `paid_to_party_id uuid FK NULL`, `claimed_by uuid FK -> employees(id)`, `total_amount NUMERIC(16,2) NOT NULL CHECK(total_amount > 0)`, `eligible_gst_amount NUMERIC(16,2) DEFAULT 0`, `status text NOT NULL`, `journal_entry_id uuid FK NULL`, `UNIQUE(company_id, expense_no)`.
- **`expense_lines`:** `id uuid PK`, `expense_id uuid FK`, `description text NOT NULL`, `taxable_amount NUMERIC(16,2) NOT NULL`, `gst_amount NUMERIC(16,2) DEFAULT 0`, `bill_attachment_id uuid FK NULL`.
- **`expense_settlements`:** `id uuid PK`, `expense_id uuid FK`, `payment_id uuid FK -> payments(id)`, `settled_amount NUMERIC(16,2) NOT NULL`. **Deletion:** `RESTRICT` once approved/posted.

---

## Domain 23: Attendance, Leave & Salary Records

### 23.1 `attendance_logs`, `leave_types`, `leave_balances` & `leave_requests`
- **`attendance_logs`:** `id uuid PK`, `company_id uuid FK`, `employee_id uuid FK`, `attendance_date date NOT NULL`, `check_in_at timestamptz`, `check_out_at timestamptz`, `source text CHECK(source IN ('android_gps','biometric','manual_hr'))`, `status text CHECK(status IN ('present','half_day','absent','holiday','on_leave'))`, `UNIQUE(company_id, employee_id, attendance_date)`.
- **`leave_types`:** `id uuid PK`, `company_id uuid FK`, `code varchar(10)`, `name text NOT NULL`, `annual_quota NUMERIC(5,1) NOT NULL`, `UNIQUE(company_id, code)`.
- **`leave_balances`:** `employee_id uuid FK`, `leave_type_id uuid FK`, `year smallint NOT NULL`, `allocated NUMERIC(5,1)`, `used NUMERIC(5,1) DEFAULT 0`, `PK(employee_id, leave_type_id, year)`.
- **`leave_requests`:** `id uuid PK`, `company_id uuid FK`, `employee_id uuid FK`, `leave_type_id uuid FK`, `from_date date NOT NULL`, `to_date date NOT NULL`, `days_count NUMERIC(5,1) CHECK(days_count > 0)`, `status text NOT NULL`, `approved_by uuid FK`.

### 23.2 `salary_structures`, `payroll_runs` & `payslips` *(Scope Pending Client Q22)*
- **`salary_structures`:** `id uuid PK`, `company_id uuid FK`, `employee_id uuid FK`, `effective_from date NOT NULL`, `basic_pay NUMERIC(14,2) NOT NULL`, `hra NUMERIC(14,2) DEFAULT 0`, `allowances NUMERIC(14,2) DEFAULT 0`, `pf_applicable boolean DEFAULT true`, `esic_applicable boolean DEFAULT false`, `UNIQUE(company_id, employee_id, effective_from)`.
- **`payroll_runs`:** `id uuid PK`, `company_id uuid FK`, `payroll_month char(7) NOT NULL`, `status text NOT NULL`, `total_gross NUMERIC(16,2) NOT NULL`, `total_deductions NUMERIC(16,2) NOT NULL`, `total_net_pay NUMERIC(16,2) NOT NULL`, `journal_entry_id uuid FK NULL`, `UNIQUE(company_id, payroll_month)`.
- **`payslips`:** `id uuid PK`, `payroll_run_id uuid FK`, `employee_id uuid FK`, `gross_earnings NUMERIC(14,2) NOT NULL`, `pf_employee NUMERIC(14,2) DEFAULT 0`, `esic_employee NUMERIC(14,2) DEFAULT 0`, `pt_amount NUMERIC(14,2) DEFAULT 0`, `tds_amount NUMERIC(14,2) DEFAULT 0`, `net_payable NUMERIC(14,2) NOT NULL`, `UNIQUE(payroll_run_id, employee_id)`. **Deletion:** `RESTRICT` once payroll approved/posted.

---

## Domain 24: Approval Workflows

### 24.1 `approval_policies`, `approval_policy_steps`, `approval_delegations`, `approval_requests` & `approval_history`
- **`approval_policies`:** `id uuid PK`, `company_id uuid FK`, `entity_type text NOT NULL`, `policy_name text NOT NULL`, `condition_expr jsonb NOT NULL`, `priority integer NOT NULL DEFAULT 100`, `is_active boolean DEFAULT true`.
- **`approval_policy_steps`:** `id uuid PK`, `policy_id uuid FK -> approval_policies(id)`, `step_order smallint NOT NULL`, `approver_role_id uuid FK -> roles(id)`, `min_amount NUMERIC(16,2) DEFAULT 0`, `UNIQUE(policy_id, step_order)`.
- **`approval_delegations`:** `id uuid PK`, `company_id uuid FK`, `delegator_user_id uuid FK`, `delegate_user_id uuid FK`, `valid_from date NOT NULL`, `valid_to date NOT NULL`, `CHECK(delegator_user_id <> delegate_user_id)`.
- **`approval_requests`:** `id uuid PK`, `company_id uuid FK`, `policy_id uuid FK NULL`, `entity_type text NOT NULL`, `entity_id uuid NOT NULL`, `current_step smallint NOT NULL DEFAULT 1`, `requested_by uuid FK -> users(id)`, `assigned_role_id uuid FK`, `status text NOT NULL DEFAULT 'submitted'`, `requested_at timestamptz NOT NULL DEFAULT now()`, `decided_at timestamptz`, `decided_by uuid FK`, `rejection_reason text`, `UNIQUE(company_id, entity_type, entity_id, current_step)`.
- **`approval_history`:** `id uuid PK`, `approval_request_id uuid FK`, `step_order smallint NOT NULL`, `action text NOT NULL CHECK(action IN ('submitted','approved','rejected','delegated','escalated'))`, `actor_id uuid FK -> users(id)`, `notes text`, `created_at timestamptz NOT NULL DEFAULT now()`. **Deletion:** `RESTRICT` (append-only history).

---

## Domain 25: Discounts & Promotional Schemes

### 25.1 `trade_schemes`, `scheme_slabs`, `scheme_bonus_items` & `scheme_applications`
- **`trade_schemes`:** `id uuid PK`, `company_id uuid FK`, `scheme_code text NOT NULL`, `name text NOT NULL`, `scheme_type text CHECK(scheme_type IN ('slab_discount','free_goods','turnover_rebate'))`, `channel_type text`, `effective_from date NOT NULL`, `effective_to date NOT NULL`, `status text NOT NULL`, `UNIQUE(company_id, scheme_code)`.
- **`scheme_slabs`:** `id uuid PK`, `scheme_id uuid FK`, `sku_id uuid FK NULL`, `min_qty NUMERIC(14,3) DEFAULT 0`, `min_value NUMERIC(16,2) DEFAULT 0`, `discount_pct NUMERIC(5,2) DEFAULT 0`, `flat_rebate NUMERIC(14,2) DEFAULT 0`.
- **`scheme_bonus_items`:** `id uuid PK`, `scheme_id uuid FK`, `trigger_sku_id uuid FK`, `trigger_qty NUMERIC(14,3) NOT NULL`, `bonus_sku_id uuid FK`, `bonus_qty NUMERIC(14,3) NOT NULL`.
- **`scheme_applications`:** `id uuid PK`, `scheme_id uuid FK`, `sales_order_id uuid FK`, `tax_invoice_id uuid FK NULL`, `benefit_value NUMERIC(16,2) NOT NULL`, `bonus_qty_granted NUMERIC(14,3) DEFAULT 0`. **Deletion:** `RESTRICT` once applied to posted orders/invoices.

---

## Domain 26: Dispatch & Delivery

### 26.1 `delivery_challans`, `delivery_challan_lines` & `proof_of_deliveries`
- **`delivery_challans`:** `id uuid PK`, `company_id uuid FK`, `challan_no text NOT NULL`, `challan_type text CHECK(challan_type IN ('sales_dispatch','stock_transfer','job_work'))`, `reference_id uuid NOT NULL`, `warehouse_id uuid FK`, `vehicle_no varchar(20)`, `driver_name text`, `driver_mobile varchar(15)`, `eway_bill_no varchar(20)`, `dispatch_status text CHECK(dispatch_status IN ('picking','packed','in_transit','delivered','failed'))`, `dispatched_at timestamptz`, `UNIQUE(company_id, challan_no)`.
- **`delivery_challan_lines`:** `id uuid PK`, `challan_id uuid FK`, `sku_id uuid FK`, `batch_id uuid FK`, `dispatched_qty NUMERIC(14,3) NOT NULL CHECK(dispatched_qty > 0)`.
- **`proof_of_deliveries`:** `challan_id uuid PK FK -> delivery_challans(id)`, `receiver_name text NOT NULL`, `receiver_mobile varchar(15)`, `otp_verified boolean DEFAULT false`, `gps_lat NUMERIC(9,6)`, `gps_lng NUMERIC(9,6)`, `pod_attachment_id uuid FK -> attachments(id)`, `captured_by uuid FK -> users(id)`, `captured_at timestamptz NOT NULL`. **Deletion:** `RESTRICT`.

---

## Domain 27: Document Management

### 27.1 `attachments` & `document_access_logs`
- **`attachments`:** `id uuid PK`, `company_id uuid FK`, `entity_type text NOT NULL`, `entity_id uuid NOT NULL`, `bucket_name text NOT NULL`, `object_key text NOT NULL`, `original_name text NOT NULL`, `content_type text NOT NULL`, `size_bytes bigint NOT NULL CHECK(size_bytes > 0)`, `sha256_hash char(64)`, `uploaded_by uuid FK -> users(id)`, `uploaded_at timestamptz NOT NULL DEFAULT now()`, `UNIQUE(bucket_name, object_key)`, `IX(company_id, entity_type, entity_id)`.
- **`document_access_logs`:** `id bigint GENERATED ALWAYS AS IDENTITY`, `attachment_id uuid FK`, `accessed_by uuid FK`, `access_type text CHECK(access_type IN ('presigned_download','preview','export'))`, `ip inet`, `accessed_at timestamptz NOT NULL DEFAULT now()`, `PK(id, accessed_at)`. **Deletion:** `RESTRICT` for attachments linked to posted records.

---

## Domain 28: Notifications

### 28.1 `notifications`, `notification_deliveries` & `report_schedules`
- **`notifications`:** `id uuid NOT NULL`, `company_id uuid FK`, `user_id uuid FK -> users(id)`, `category text NOT NULL`, `title text NOT NULL`, `body text NOT NULL`, `target_route text`, `is_read boolean NOT NULL DEFAULT false`, `read_at timestamptz`, `created_at timestamptz NOT NULL DEFAULT now()`, `PK(id, created_at)`, `IX(user_id, is_read, created_at DESC)`.
- **`notification_deliveries`:** `id uuid PK`, `notification_id uuid FK`, `channel text CHECK(channel IN ('in_app','email','push_fcm','whatsapp'))`, `delivery_status text CHECK(delivery_status IN ('queued','sent','failed'))`, `sent_at timestamptz`, `error_detail text`.
- **`report_schedules`:** `id uuid PK`, `company_id uuid FK`, `report_key text NOT NULL`, `cron_expr text NOT NULL`, `output_format text CHECK(output_format IN ('pdf','xlsx','both'))`, `recipient_user_ids jsonb NOT NULL`, `is_active boolean DEFAULT true`.

---

## Domain 29: Audit Logs & Idempotency

### 29.1 `audit_logs` *(Append-Only)* & `idempotency_keys`
- **`audit_logs`:** `id bigint GENERATED ALWAYS AS IDENTITY`, `company_id uuid NOT NULL FK`, `actor_id uuid FK NULL -> users(id)`, `entity_type text NOT NULL`, `entity_id uuid NOT NULL`, `action text NOT NULL`, `before_state jsonb`, `after_state jsonb`, `request_id uuid NOT NULL`, `ip inet`, `user_agent text`, `created_at timestamptz NOT NULL DEFAULT now()`, `PK(id, created_at)`, `IX(company_id, entity_type, entity_id, created_at DESC)`, `IX(company_id, actor_id, created_at DESC)`. Protected by `BEFORE UPDATE OR DELETE` trigger raising exception.
- **`idempotency_keys`:** `id uuid PK`, `company_id uuid FK`, `idempotency_key varchar(128) NOT NULL`, `endpoint text NOT NULL`, `request_hash char(64) NOT NULL`, `response_status integer NOT NULL`, `response_body jsonb NOT NULL`, `created_at timestamptz NOT NULL DEFAULT now()`, `expires_at timestamptz NOT NULL`, `UNIQUE(company_id, idempotency_key, endpoint)`.
