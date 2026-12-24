# 06 — Transaction Rules, Concurrency, Idempotency & Immutability

**Purpose:** Define exact ACID transaction boundaries, locking protocols, duplicate-posting prevention, immutability triggers, and audit guarantees in PostgreSQL 16.

---

## 1. Mandatory Atomic Transaction Flows

Every multi-table operational posting executes inside **one PostgreSQL `READ COMMITTED` (with explicit row locks) or `REPEATABLE READ` transaction**. If any constraint or check fails, the entire transaction rolls back.

### 1.1 Tax Invoice Posting (`Sales + Stock + GST + GL + Audit`)
1. `SET LOCAL app.company_id`, `app.user_id`.
2. Check `idempotency_keys` for `(company_id, idempotency_key, '/invoices/post')`. If found, return stored response immediately.
3. `SELECT * FROM tax_invoices WHERE id = $1 FOR UPDATE` — verify `status IN ('draft','approved')` and `version = expected_version`.
4. Verify `accounting_periods.lock_status = 'open'` for `invoice_date`.
5. Lock customer `customer_profiles` row `FOR UPDATE`; recompute live `Official Outstanding + grand_total <= credit_limit` (unless valid override approval exists).
6. Acquire deterministic locks on `stock_batches` rows ordered by `batch_id ASC` (prevents deadlocks); verify `on_hand_qty >= dispatch_qty` and `qc_status = 'passed'`.
7. Update `stock_reservations` → `'fulfilled'` and `INSERT` `stock_ledger (movement_type = 'sales_dispatch')`.
8. Generate sequential FY invoice number (row-locked `gst_registrations` sequence counter so GST invoice numbers remain gapless per branch/FY).
9. `INSERT` `journal_entries` + `journal_lines` (`Dr AR / Cr Sales + Output GST`) and `gst_tax_ledger_entries`. Deferred trigger `assert_balanced_journal()` verifies `SUM(debit) = SUM(credit)` at commit.
10. Update `tax_invoices.status = 'posted'`, `approved_at`, `approved_by`, `version = version + 1`.
11. `INSERT` `audit_logs` + `idempotency_keys`, then `COMMIT`.

### 1.2 Customer Collection Approval (`Payment + Allocation + GL + Audit`)
1. Pending/submitted collections (`payments.status = 'submitted'`) NEVER touch `journal_lines` or official `payment_allocations`.
2. On Accountant approval: lock `payments` row `FOR UPDATE` → verify maker != checker (`collected_by_user_id <> approver_id` per policy) → verify open accounting period → insert `payment_allocations` (verifying `SUM(allocations) <= payment.amount` and `<= invoice remaining due`) → post balanced `Dr Bank/Cash / Cr Trade Receivables` journal → set `payments.status = 'approved'` → append `audit_logs`.

### 1.3 Cheque Dishonour / Bounce Reversal
- Never mutates or deletes the original approved `payments` record.
- Inside one transaction: set `cheque_instruments.current_state = 'bounced'`, insert `cheque_events`, post a reversing journal (`Dr Trade Receivables / Cr Bank Account` ± bank bounce charges) via `journal_reversal_links`, and mark/reverse affected `payment_allocations` so official customer outstanding immediately reflects the unpaid balance.

---

## 2. Concurrency & Deadlock Prevention Rules

| Hazard | Database Control |
|---|---|
| **Double-Selling Same Batch Stock** | Lock target `(warehouse_id, sku_id, batch_id)` rows via `SELECT ... FOR UPDATE` sorted strictly by `(sku_id ASC, batch_id ASC)` before checking ATP. Deterministic lock ordering eliminates circular deadlocks. |
| **Lost Draft Updates (Two Tabs / Mobile + Web)** | Every mutable header carries `version integer NOT NULL DEFAULT 1`. Updates require `WHERE id = $1 AND version = $2`; zero affected rows raises `409 Conflict` (`If-Match`). |
| **Duplicate Submission on Network Retry / Offline Sync** | Clients send UUID `Idempotency-Key`. `UNIQUE(company_id, idempotency_key, endpoint)` guarantees at-most-once execution even across Flutter Android offline retries. |
| **Duplicate Auto-Posted Journals** | Partial unique index `UNIQUE(company_id, source_type, source_id) WHERE source_id IS NOT NULL AND status = 'posted'` physically prevents posting two GL journals for the same invoice, bill, or payment. |
| **Credit Limit Race Condition** | Lock `customer_profiles WHERE party_id = $1 FOR UPDATE` before computing exposure during concurrent order approvals from multiple sales reps. |

---

## 3. Immutability Triggers (Database-Enforced)

1. **`prevent_locked_mutation()`** attached `BEFORE UPDATE OR DELETE` on:
   - `tax_invoices`, `tax_invoice_lines`, `credit_notes`, `credit_note_lines`
   - `purchase_invoices`, `purchase_invoice_lines`, `debit_notes`
   - `payments`, `payment_allocations`, `expenses`, `expense_lines`
   - `journal_entries`, `journal_lines`, `production_batches`
   - Rule: Rejects `DELETE` always once `status <> 'draft'` and rejects `UPDATE` whenever `OLD.status IN ('approved','posted','cancelled')` (except strictly whitelisted non-financial status transitions such as `payment_status` cache or `irn` attachment if separated into `invoice_e_compliance`).
2. **`prevent_append_only_mutation()`** attached `BEFORE UPDATE OR DELETE` on:
   - `stock_ledger`
   - `audit_logs`
   - `approval_history`
   - `gst_tax_ledger_entries`
   - `price_history_log`
   - Rule: Unconditionally raises SQL exception (`RAISE EXCEPTION 'Append-only ledger table % cannot be modified or deleted', TG_TABLE_NAME`).

---

## 4. Audit Trail Enforcement

- Every API mutation executes inside `PrismaService.withTenantContext()`, capturing `request_id` (`uuid`), `actor_id`, `ip`, `user_agent`, `before_state`, and `after_state` into `audit_logs`.
- Privileged reads/exports (e.g., CA downloading GSTR-1/2B packs, Admin exporting user/audit logs) also emit `audit_logs` and `document_access_logs` rows.

---

## 5. Decisions Requiring Client / Accountant Confirmation

- **T1 (Gapless Invoice Numbering):** Confirm whether draft/cancelled invoices may consume sequence numbers or if gapless sequential GST numbering must be assigned strictly at `posted` moment (recommended).
- **T2 (Over-Allocation / Advance Receipts):** Confirm whether unallocated excess receipt amounts remain as "On-Account Advance" on the customer subledger or require explicit advance ledger posting.
