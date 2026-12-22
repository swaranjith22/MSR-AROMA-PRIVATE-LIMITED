-- MSR AROMA ERP · PostgreSQL 16 baseline schema
-- Ownership: MSR Aroma Private Limited
-- All monetary values are NUMERIC (never floating point) and stored in INR.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TYPE user_role AS ENUM ('super_admin','admin','general_manager','sales_manager','sales_employee','accountant','purchase_manager','stock_manager','production_manager','chartered_accountant','super_stockist','distributor','retailer');
CREATE TYPE party_type AS ENUM ('company','super_stockist','distributor','retailer','customer','supplier');
CREATE TYPE record_status AS ENUM ('draft','submitted','approved','rejected','cancelled','posted');
CREATE TYPE payment_mode AS ENUM ('cash','upi','bank_transfer','cheque');
CREATE TYPE stock_type AS ENUM ('raw_material','finished_goods','packaging_material');
CREATE TYPE stock_movement_type AS ENUM ('purchase_receipt','production_issue','production_receipt','sales_dispatch','sales_return','transfer_out','transfer_in','adjustment','damage','expiry','opening_balance');

CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), legal_name text NOT NULL,
  gstin varchar(15), pan varchar(10), state_code char(2), currency char(3) NOT NULL DEFAULT 'INR',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id),
  full_name text NOT NULL, email citext UNIQUE, mobile varchar(15) UNIQUE, password_hash text NOT NULL,
  role user_role NOT NULL, is_active boolean NOT NULL DEFAULT true, last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), user_id uuid UNIQUE REFERENCES users(id),
  employee_code text NOT NULL, manager_id uuid REFERENCES employees(id), territory_id uuid, joining_date date,
  designation text, employment_status text NOT NULL DEFAULT 'active', UNIQUE(company_id, employee_code)
);
CREATE TABLE roles_permissions (
  role user_role NOT NULL, permission text NOT NULL, PRIMARY KEY(role, permission)
);
CREATE TABLE user_scopes (
  user_id uuid NOT NULL REFERENCES users(id), scope_type text NOT NULL CHECK(scope_type IN ('territory','party','warehouse','employee')),
  scope_id uuid NOT NULL, PRIMARY KEY(user_id, scope_type, scope_id)
);

CREATE TABLE territories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), parent_id uuid REFERENCES territories(id),
  name text NOT NULL, code text NOT NULL, active boolean NOT NULL DEFAULT true, UNIQUE(company_id, code)
);
CREATE TABLE parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), parent_party_id uuid REFERENCES parties(id),
  territory_id uuid REFERENCES territories(id), party_type party_type NOT NULL, legal_name text NOT NULL, trade_name text,
  gstin varchar(15), pan varchar(10), mobile varchar(15), email citext, credit_limit numeric(16,2) NOT NULL DEFAULT 0,
  credit_days integer NOT NULL DEFAULT 0, opening_balance numeric(16,2) NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX parties_hierarchy_ix ON parties(company_id, parent_party_id, party_type);

CREATE TABLE product_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), name text NOT NULL, UNIQUE(company_id,name));
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), category_id uuid REFERENCES product_categories(id),
  product_type stock_type NOT NULL, name text NOT NULL, hsn_code varchar(16), gst_rate numeric(5,2) NOT NULL DEFAULT 5,
  uom text NOT NULL DEFAULT 'kg', shelf_life_days integer, active boolean NOT NULL DEFAULT true, UNIQUE(company_id,name)
);
CREATE TABLE product_skus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), product_id uuid NOT NULL REFERENCES products(id),
  sku_code text NOT NULL, pack_size numeric(12,3), pack_uom text, barcode text, mrp numeric(14,2) NOT NULL,
  reorder_point numeric(14,3) NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true, UNIQUE(company_id,sku_code)
);
CREATE TABLE price_lists (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), name text NOT NULL, channel party_type, effective_from date NOT NULL, effective_to date, active boolean NOT NULL DEFAULT true);
CREATE TABLE price_list_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), price_list_id uuid NOT NULL REFERENCES price_lists(id), sku_id uuid NOT NULL REFERENCES product_skus(id), selling_price numeric(14,2) NOT NULL, min_quantity numeric(14,3) NOT NULL DEFAULT 1, UNIQUE(price_list_id,sku_id,min_quantity));

CREATE TABLE warehouses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), name text NOT NULL, code text NOT NULL, address jsonb NOT NULL DEFAULT '{}'::jsonb, active boolean NOT NULL DEFAULT true, UNIQUE(company_id,code));
CREATE TABLE stock_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), sku_id uuid NOT NULL REFERENCES product_skus(id),
  batch_no text NOT NULL, manufactured_on date, expires_on date, qc_status text NOT NULL DEFAULT 'pending', UNIQUE(company_id,sku_id,batch_no)
);
CREATE TABLE stock_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), warehouse_id uuid NOT NULL REFERENCES warehouses(id),
  sku_id uuid NOT NULL REFERENCES product_skus(id), batch_id uuid REFERENCES stock_batches(id), movement_type stock_movement_type NOT NULL,
  quantity_in numeric(14,3) NOT NULL DEFAULT 0 CHECK(quantity_in >= 0), quantity_out numeric(14,3) NOT NULL DEFAULT 0 CHECK(quantity_out >= 0),
  unit_cost numeric(14,4) NOT NULL DEFAULT 0, reference_type text NOT NULL, reference_id uuid NOT NULL, posted_at timestamptz NOT NULL DEFAULT now(), posted_by uuid REFERENCES users(id),
  CHECK ((quantity_in = 0) <> (quantity_out = 0))
);
CREATE INDEX stock_ledger_balance_ix ON stock_ledger(company_id, warehouse_id, sku_id, batch_id, posted_at);
CREATE VIEW stock_on_hand AS SELECT company_id, warehouse_id, sku_id, batch_id, sum(quantity_in-quantity_out) AS quantity, sum((quantity_in-quantity_out)*unit_cost) AS value FROM stock_ledger GROUP BY 1,2,3,4;

CREATE TABLE boms (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), output_sku_id uuid NOT NULL REFERENCES product_skus(id), version integer NOT NULL DEFAULT 1, output_quantity numeric(14,3) NOT NULL, active boolean NOT NULL DEFAULT true, UNIQUE(company_id,output_sku_id,version));
CREATE TABLE bom_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bom_id uuid NOT NULL REFERENCES boms(id), input_sku_id uuid NOT NULL REFERENCES product_skus(id), quantity numeric(14,3) NOT NULL, wastage_percent numeric(5,2) NOT NULL DEFAULT 0);
CREATE TABLE production_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), batch_code text NOT NULL, bom_id uuid NOT NULL REFERENCES boms(id), warehouse_id uuid NOT NULL REFERENCES warehouses(id),
  planned_quantity numeric(14,3) NOT NULL, output_quantity numeric(14,3), wastage_quantity numeric(14,3) NOT NULL DEFAULT 0, status record_status NOT NULL DEFAULT 'draft', qc_result text, third_party_party_id uuid REFERENCES parties(id), started_at timestamptz, completed_at timestamptz, UNIQUE(company_id,batch_code)
);

CREATE TABLE sales_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), order_no text NOT NULL, customer_id uuid NOT NULL REFERENCES parties(id), salesperson_id uuid REFERENCES employees(id), price_list_id uuid REFERENCES price_lists(id), order_date date NOT NULL, status record_status NOT NULL DEFAULT 'draft', total_before_tax numeric(16,2) NOT NULL DEFAULT 0, total_tax numeric(16,2) NOT NULL DEFAULT 0, grand_total numeric(16,2) NOT NULL DEFAULT 0, UNIQUE(company_id,order_no)
);
CREATE TABLE sales_order_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sales_order_id uuid NOT NULL REFERENCES sales_orders(id), sku_id uuid NOT NULL REFERENCES product_skus(id), warehouse_id uuid REFERENCES warehouses(id), quantity numeric(14,3) NOT NULL, unit_price numeric(14,2) NOT NULL, discount_amount numeric(14,2) NOT NULL DEFAULT 0, gst_rate numeric(5,2) NOT NULL, line_total numeric(16,2) NOT NULL);
CREATE TABLE tax_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), invoice_no text NOT NULL, sales_order_id uuid REFERENCES sales_orders(id), customer_id uuid NOT NULL REFERENCES parties(id), salesperson_id uuid REFERENCES employees(id), invoice_date date NOT NULL, place_of_supply char(2), status record_status NOT NULL DEFAULT 'draft', subtotal numeric(16,2) NOT NULL DEFAULT 0, cgst numeric(16,2) NOT NULL DEFAULT 0, sgst numeric(16,2) NOT NULL DEFAULT 0, igst numeric(16,2) NOT NULL DEFAULT 0, round_off numeric(12,2) NOT NULL DEFAULT 0, grand_total numeric(16,2) NOT NULL DEFAULT 0, due_date date, approved_at timestamptz, approved_by uuid REFERENCES users(id), UNIQUE(company_id,invoice_no)
);
CREATE TABLE tax_invoice_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), invoice_id uuid NOT NULL REFERENCES tax_invoices(id), sku_id uuid NOT NULL REFERENCES product_skus(id), batch_id uuid REFERENCES stock_batches(id), quantity numeric(14,3) NOT NULL, unit_price numeric(14,2) NOT NULL, discount_amount numeric(14,2) NOT NULL DEFAULT 0, taxable_amount numeric(16,2) NOT NULL, gst_rate numeric(5,2) NOT NULL, cgst_amount numeric(16,2) NOT NULL DEFAULT 0, sgst_amount numeric(16,2) NOT NULL DEFAULT 0, igst_amount numeric(16,2) NOT NULL DEFAULT 0, line_total numeric(16,2) NOT NULL);
CREATE TABLE credit_notes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), note_no text NOT NULL, invoice_id uuid NOT NULL REFERENCES tax_invoices(id), amount numeric(16,2) NOT NULL, reason text NOT NULL, status record_status NOT NULL DEFAULT 'draft', UNIQUE(company_id,note_no));

CREATE TABLE purchase_orders (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), po_no text NOT NULL, supplier_id uuid NOT NULL REFERENCES parties(id), order_date date NOT NULL, expected_date date, status record_status NOT NULL DEFAULT 'draft', grand_total numeric(16,2) NOT NULL DEFAULT 0, UNIQUE(company_id,po_no));
CREATE TABLE purchase_order_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), purchase_order_id uuid NOT NULL REFERENCES purchase_orders(id), sku_id uuid NOT NULL REFERENCES product_skus(id), quantity numeric(14,3) NOT NULL, unit_cost numeric(14,2) NOT NULL, gst_rate numeric(5,2) NOT NULL, line_total numeric(16,2) NOT NULL);
CREATE TABLE purchase_invoices (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), supplier_invoice_no text NOT NULL, supplier_id uuid NOT NULL REFERENCES parties(id), purchase_order_id uuid REFERENCES purchase_orders(id), invoice_date date NOT NULL, status record_status NOT NULL DEFAULT 'draft', subtotal numeric(16,2) NOT NULL, input_cgst numeric(16,2) NOT NULL DEFAULT 0, input_sgst numeric(16,2) NOT NULL DEFAULT 0, input_igst numeric(16,2) NOT NULL DEFAULT 0, grand_total numeric(16,2) NOT NULL, UNIQUE(company_id,supplier_id,supplier_invoice_no));
CREATE TABLE purchase_invoice_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), purchase_invoice_id uuid NOT NULL REFERENCES purchase_invoices(id), sku_id uuid NOT NULL REFERENCES product_skus(id), batch_id uuid REFERENCES stock_batches(id), quantity numeric(14,3) NOT NULL, unit_cost numeric(14,2) NOT NULL, taxable_amount numeric(16,2) NOT NULL, gst_rate numeric(5,2) NOT NULL, line_total numeric(16,2) NOT NULL);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), payment_no text NOT NULL, party_id uuid NOT NULL REFERENCES parties(id), collected_by uuid REFERENCES employees(id), payment_date date NOT NULL, mode payment_mode NOT NULL, amount numeric(16,2) NOT NULL CHECK(amount > 0), reference_no text, cheque_date date, cheque_status text, proof_attachment_id uuid, status record_status NOT NULL DEFAULT 'submitted', approved_by uuid REFERENCES users(id), approved_at timestamptz, UNIQUE(company_id,payment_no)
);
CREATE TABLE payment_allocations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payment_id uuid NOT NULL REFERENCES payments(id), invoice_id uuid NOT NULL REFERENCES tax_invoices(id), amount numeric(16,2) NOT NULL CHECK(amount > 0), UNIQUE(payment_id,invoice_id));
CREATE TABLE expenses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), expense_no text NOT NULL, expense_date date NOT NULL, category text NOT NULL, paid_to_party_id uuid REFERENCES parties(id), claimed_by uuid REFERENCES employees(id), amount numeric(16,2) NOT NULL, gst_amount numeric(16,2) NOT NULL DEFAULT 0, status record_status NOT NULL DEFAULT 'submitted', approval_required boolean NOT NULL DEFAULT true, UNIQUE(company_id,expense_no));

CREATE TABLE chart_of_accounts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), account_code text NOT NULL, account_name text NOT NULL, account_type text NOT NULL CHECK(account_type IN ('asset','liability','equity','income','expense')), parent_id uuid REFERENCES chart_of_accounts(id), is_control boolean NOT NULL DEFAULT false, UNIQUE(company_id,account_code));
CREATE TABLE journal_entries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), journal_no text NOT NULL, entry_date date NOT NULL, source_type text NOT NULL, source_id uuid, narration text, status record_status NOT NULL DEFAULT 'draft', posted_at timestamptz, posted_by uuid REFERENCES users(id), UNIQUE(company_id,journal_no));
CREATE TABLE journal_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), journal_id uuid NOT NULL REFERENCES journal_entries(id), account_id uuid NOT NULL REFERENCES chart_of_accounts(id), party_id uuid REFERENCES parties(id), debit numeric(16,2) NOT NULL DEFAULT 0 CHECK(debit >= 0), credit numeric(16,2) NOT NULL DEFAULT 0 CHECK(credit >= 0), narration text, CHECK((debit = 0) <> (credit = 0)));

CREATE TABLE approval_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), entity_type text NOT NULL, entity_id uuid NOT NULL, requested_by uuid NOT NULL REFERENCES users(id), assigned_role user_role, status record_status NOT NULL DEFAULT 'submitted', requested_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz, decided_by uuid REFERENCES users(id), rejection_reason text);
CREATE TABLE approval_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), approval_request_id uuid NOT NULL REFERENCES approval_requests(id), action text NOT NULL, actor_id uuid REFERENCES users(id), notes text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE attachments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), entity_type text NOT NULL, entity_id uuid NOT NULL, object_key text NOT NULL, original_name text NOT NULL, content_type text NOT NULL, size_bytes bigint NOT NULL, uploaded_by uuid REFERENCES users(id), uploaded_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE audit_logs (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, company_id uuid NOT NULL REFERENCES companies(id), actor_id uuid REFERENCES users(id), entity_type text NOT NULL, entity_id uuid NOT NULL, action text NOT NULL, before_state jsonb, after_state jsonb, request_id uuid, ip inet, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE gst_returns (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id), return_type text NOT NULL CHECK(return_type IN ('GSTR-1','GSTR-3B','GSTR-2B','GSTR-9','GSTR-9C')), tax_period char(7) NOT NULL, status text NOT NULL DEFAULT 'open', arn text, filed_on date, filed_by uuid REFERENCES users(id), acknowledgement_attachment_id uuid REFERENCES attachments(id), UNIQUE(company_id,return_type,tax_period));
CREATE TABLE gst_reconciliation_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), gst_return_id uuid NOT NULL REFERENCES gst_returns(id), purchase_invoice_id uuid REFERENCES purchase_invoices(id), supplier_gstin varchar(15), invoice_no text, invoice_date date, book_tax numeric(16,2), portal_tax numeric(16,2), match_status text NOT NULL, notes text);

-- Post only balanced journal entries.
CREATE OR REPLACE FUNCTION assert_balanced_journal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM journal_entries j WHERE j.id = NEW.journal_id AND j.status = 'posted') AND
     (SELECT coalesce(sum(debit),0) FROM journal_lines WHERE journal_id = NEW.journal_id) <> (SELECT coalesce(sum(credit),0) FROM journal_lines WHERE journal_id = NEW.journal_id) THEN
    RAISE EXCEPTION 'Posted journal % is not balanced', NEW.journal_id;
  END IF;
  RETURN NEW;
END $$;
CREATE CONSTRAINT TRIGGER journal_must_balance AFTER INSERT OR UPDATE OR DELETE ON journal_lines DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION assert_balanced_journal();

-- Approved/posted financial records are immutable. Corrections must be a credit note, reversal, or governed amendment.
CREATE OR REPLACE FUNCTION prevent_locked_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('approved','posted','cancelled') THEN RAISE EXCEPTION 'Approved/posted record is immutable; create a governed adjustment instead'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER invoice_immutable BEFORE UPDATE OR DELETE ON tax_invoices FOR EACH ROW EXECUTE FUNCTION prevent_locked_mutation();
CREATE TRIGGER payment_immutable BEFORE UPDATE OR DELETE ON payments FOR EACH ROW EXECUTE FUNCTION prevent_locked_mutation();
CREATE TRIGGER purchase_invoice_immutable BEFORE UPDATE OR DELETE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION prevent_locked_mutation();

-- Application must set `app.company_id` and `app.user_id` after JWT validation. Enable tenant RLS on every tenant table in migrations.
