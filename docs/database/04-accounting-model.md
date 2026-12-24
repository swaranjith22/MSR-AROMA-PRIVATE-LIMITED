# 04 — Double-Entry Accounting & Indian GST Database Model

**Purpose:** Define the PostgreSQL accounting engine, control-account isolation, receivable/payable ledger semantics, Indian GST compliance structures, and CA portal boundaries.

---

## 1. Core Accounting Invariants

1. **Exact Decimal Representation:** All amounts use `NUMERIC(16,2)` (INR to the paisa). No floating-point types exist anywhere in the schema.
2. **Balanced Journal Enforcement (Database Level):**
   - `journal_lines` enforces `CHECK (debit >= 0 AND credit >= 0 AND ((debit = 0) <> (credit = 0)))` — every line is strictly either a positive debit or a positive credit, never both and never negative.
   - `assert_balanced_journal()` runs as a `CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED` after `INSERT/UPDATE/DELETE` on `journal_lines`, guaranteeing `SUM(debit) = SUM(credit)` whenever the parent `journal_entries.status = 'posted'`.
3. **Immutability & Reversal Pattern:**
   - Once `journal_entries.status = 'posted'`, `prevent_locked_mutation()` blocks any `UPDATE` or `DELETE` on `journal_entries` and `journal_lines`.
   - Corrections never overwrite history: they create a new counter-balancing `journal_entries` row linked via `journal_reversal_links(original_journal_id, reversal_journal_id, reason)`, or a governed `credit_notes` / `debit_notes` entry.
4. **Control Account Protection:**
   - `chart_of_accounts.is_control_account = true` flags system-managed accounts (Accounts Receivable, Accounts Payable, Inventory Asset, Output/Input GST). Manual journal UI/services block direct arbitrary postings to control accounts unless explicitly authorized under a governed reconciliation workflow.
5. **Accounting Period Locks:**
   - Every `journal_entries` row links to `accounting_periods(id)`. Database triggers/checks reject postings into periods where `lock_status IN ('soft_locked','closed')` (with `soft_locked` optionally permitting CA-reviewed year-end entries only if confirmed by Client/CA).

---

## 2. Standard Automated Posting Map *(Subject to CA Verification)*

The table below shows the structural **debit/credit posting pattern** using `posting_control_accounts` (exact ledger codes and optional accounts like Freight/TDS/Round-off are configurable, not hardcoded):

| Business Event | Triggering State | Debit Ledger(s) | Credit Ledger(s) |
|---|---|---|---|
| **Tax Invoice Posted** | `tax_invoices.status → 'posted'` | Trade Receivables (Party Subledger) | Spice Sales Revenue + Output CGST/SGST/IGST *(± Round-Off)* |
| **Tax Invoice COGS** *(if perpetual inventory)* | Same atomic txn as above | Cost of Goods Sold (COGS) | Finished Goods Inventory Asset |
| **Customer Collection Approved** | `payments.status → 'approved'` | Bank / Cash Account | Trade Receivables (Party Subledger) |
| **Cheque Dishonour / Bounce** | `cheque_events.event_type = 'bounced'` | Trade Receivables (+ Bank Charge Expense if borne) | Bank Account (reversing cleared entry) |
| **Sales Return / Credit Note** | `credit_notes.status → 'posted'` | Sales Returns / Revenue + Output GST Reversal | Trade Receivables (Party Subledger) |
| **Purchase Invoice Posted** | `purchase_invoices.status → 'posted'` | Raw/Pack Inventory (or GRNI Clearing) + Input CGST/SGST/IGST | Trade Payables (Party Subledger) *(+ TDS Payable if applicable)* |
| **Supplier Payout Posted** | `payments.status → 'posted'` (`outbound_payout`) | Trade Payables (Party Subledger) | Bank / Cash Account |
| **Approved Expense Claim** | `expenses.status → 'posted'` | Expense Account (+ Eligible Input GST) | Employee / Vendor Payable (or Petty Cash) |
| **Production Batch Completed** | `production_batches.status → 'posted'` | Finished Goods Inventory | WIP / Raw Material & Packaging Inventory *(+ Overhead Absorbed)* |

---

## 3. Official Customer Outstanding & Pending Payment Rule

**Mandatory Rule:** *Pending payments must NOT reduce official customer outstanding.*

- When a field rep submits a cash, UPI, or cheque collection (`payments.status = 'submitted'`), the row is recorded for visibility in **"Awaiting Verification"**, **but**:
  - `payment_allocations` are either not credited in official AR views or are strictly filtered by `p.status IN ('approved','posted')`.
  - For cheques (`cheque_instruments`), official cleared balance additionally verifies `current_state <> 'bounced'` (and, per CA policy, whether uncleared deposited cheques reduce credit limit exposure vs. legal AR balance).
- **Authoritative AR Outstanding Formula (Party Subledger View):**
  ```sql
  Official Outstanding =
      parties.opening_balance
    + SUM(posted tax_invoices.grand_total)
    - SUM(posted credit_notes.grand_total)
    - SUM(approved/posted inbound payments not reversed by bounce)
  ```
  *(Or equivalently derived directly from `journal_lines` joined to the Trade Receivables control account grouped by `party_id`!)*

---

## 4. Historical Price & Tax Preservation

- `tax_invoice_lines` stores snapshot columns: `hsn_code`, `unit_price`, `discount_amount`, `taxable_amount`, `gst_rate`, `cgst_amount`, `sgst_amount`, `igst_amount`, and `line_total`.
- Future edits to `price_list_items` or `gst_tax_rates` create new effective-dated rows (`price_history_log`, `gst_tax_rates.effective_from`) and **never** mutate historical `tax_invoice_lines` or `credit_note_lines`.

---

## 5. Indian GST & Restricted CA Portal Model

1. **Tax Classification Separation:** `hsn_sac_masters` and `gst_tax_rates` hold effective-dated CGST/SGST/IGST/Cess percentages configured by the Accountant/CA—no default tax rate is assumed by schema DDL.
2. **GST Tax Ledger (`gst_tax_ledger_entries`):** Every posted `tax_invoice`, `credit_note`, `purchase_invoice`, `debit_note`, and eligible `expense` writes a structured GST ledger row tagged by `gst_registration_id`, `tax_direction` (`output`, `input_itc`, `rcm_liability`), and `tax_period` (`YYYY-MM`).
3. **GSTR-2B Reconciliation (`gst_returns` + `gst_reconciliation_items`):** Stores imported portal figures (`portal_tax`) side-by-side with `book_tax` and `match_status` (`matched`, `value_mismatch`, `missing_in_2b`, `missing_in_books`, `itc_deferred`) without altering posted purchase invoices.
4. **Restricted CA Portal Isolation:**
   - RLS / API views exposed to `chartered_accountant` filter strictly on `status IN ('approved','posted')`.
   - CA users have zero write permissions on operational tables; their write scope is limited to `gst_reconciliation_items.ca_notes` / `match_status` and `gst_filing_acknowledgements` (`arn`, `filed_on`, `attachment_id`), subject to Client/CA confirmation.

---

## 6. Decisions Requiring Accountant, CA, or Client Confirmation

| # | Accounting / Tax Question | Options / Impact |
|---|---|---|
| **A1** | **Perpetual vs. Periodic Inventory Accounting:** Should every `tax_invoice` and `production_batch` post real-time COGS/WIP journals, or periodic closing stock journals? | Perpetual gives live P&L; periodic avoids mid-month provisional cost adjustments. |
| **A2** | **GRN Clearing (GRNI) Account:** Should physical `goods_receipt_notes` post `Dr Inventory / Cr GRNI` immediately before the `purchase_invoice` arrives? | Standard 3-way accrual accounting vs. billing-only inventory accounting. |
| **A3** | **Cheque Credit Timing:** Does a cheque reduce AR on `approved` deposit, or only when `cheque_instruments.current_state = 'cleared'`? | Affects `payments` approval vs. cheque clearing journal trigger. |
| **A4** | **TDS & TCS Rules:** Which TDS sections (`194C`, `194Q`, `194H`) and TCS (`206C(1H)`) require automated deduction lines on `purchase_invoices` / `tax_invoices`? | Determines dedicated TDS/TCS payable accounts and calculation hooks. |
| **A5** | **Reverse Charge Mechanism (RCM):** Auto-post RCM liability & ITC on GTA freight (`expenses` / `purchase_invoices`)? | Requires RCM tax direction handling in `gst_tax_ledger_entries`. |
| **A6** | **Free-Goods Bonus Schemes GST:** Under `scheme_bonus_items` (e.g., 20 + 1 free), is GST computed on effective discounted unit price or MRP/value per CA interpretation? | Directly affects `tax_invoice_lines` taxable calculation and ITC reversal logic. |
| **A7** | **Round-Off Rule:** Nearest ₹1 (`round_off` ± ₹0.50) on invoice grand total? | Confirms `posting_control_accounts` mapping for Round-Off Income/Expense. |
