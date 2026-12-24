# 05 — Inventory, Batch Traceability & Manufacturing Database Model

**Purpose:** Define the append-only stock movement engine, reservation mechanics, batch/expiry FEFO controls, and spice manufacturing BOM costing model.

---

## 1. Immutable Stock Ledger Principle

**Mandatory Rule:** *Inventory quantities and valuations are never stored as directly editable columns on `products`, `product_skus`, or `stock_batches`.*

Every physical or accounting change in inventory—purchases, production consumption, finished output, sales dispatch, returns, transfers, damage, expiry, or opening balance—inserts an immutable row into `stock_ledger`:
- `quantity_in NUMERIC(14,3) >= 0`
- `quantity_out NUMERIC(14,3) >= 0`
- `CHECK ((quantity_in = 0) <> (quantity_out = 0))` (one side strictly positive, the other strictly zero)
- Protected by `BEFORE UPDATE OR DELETE` trigger so historical movements can never be altered; mistakes are corrected via compensating `adjustment_in` / `adjustment_out` entries approved through `stock_adjustments`.

### Derived Balance & Available-to-Promise Views

```sql
-- Physical Stock On Hand per Warehouse + Zone + SKU + Batch
CREATE VIEW v_stock_on_hand AS
SELECT
  company_id,
  warehouse_id,
  zone_id,
  sku_id,
  batch_id,
  SUM(quantity_in - quantity_out) AS on_hand_qty,
  SUM((quantity_in * unit_cost) - (quantity_out * unit_cost)) AS stock_value
FROM stock_ledger
GROUP BY company_id, warehouse_id, zone_id, sku_id, batch_id;

-- Sellable Available-to-Promise (ATP) excluding quarantine/scrap & active reservations
-- Available = SUM(sellable on_hand_qty where batch qc_status = 'passed') - SUM(active reservations)
```

---

## 2. Batch, Expiry & Quality Control (QC) Gating

Spice products have strict shelf-life, moisture, and FSSAI traceability requirements:
1. **Batch Creation:** Created either on `goods_receipt_notes` (raw whole spices/packaging with `supplier_batch_no` and `expires_on`) or on `production_batches` (finished masala packs).
2. **QC Quarantine Gate:**
   - New GRN receipts and completed production batches default to `stock_batches.qc_status = 'pending'` (and/or land in a `warehouse_zones.zone_type = 'quarantine'` bin).
   - Sales dispatch (`sales_dispatch`) and production issue (`production_issue`) queries strictly enforce `qc_status = 'passed'` and `expires_on > CURRENT_DATE` (unless overridden via governed expired-scrap write-off).
3. **FEFO Picking Support:** Composite index `stock_batches(company_id, sku_id, expires_on ASC)` enables fast **First Expired, First Out (FEFO)** batch allocation during order picking and dispatch.

---

## 3. Stock Reservations & Concurrency Protection

When a `sales_orders` record is approved (or reserved per policy) before physical truck loading:
1. Backend inserts rows into `stock_reservations` (`status = 'active'`, `source_type = 'sales_order'`).
2. Before inserting a reservation or posting an outbound `stock_ledger` row, the transaction acquires a deterministic row lock on the target `(warehouse_id, sku_id, batch_id)` (or `stock_batches` row) using `SELECT ... FOR UPDATE`, recalculates `on_hand_qty - active_reserved_qty`, and rejects the operation if insufficient stock remains (`negative stock blocked`).
3. Upon `delivery_challans` / `tax_invoices` dispatch posting, the `stock_reservations` row transitions atomically to `status = 'fulfilled'` in the same transaction that inserts `stock_ledger (movement_type = 'sales_dispatch')`.

---

## 4. Inter-Warehouse Transfers & Damage/Return Flows

- **Inter-Warehouse Transfer (`stock_transfers`):**
  - Dispatch from Source Warehouse inserts `transfer_out` (`quantity_out`) and sets `stock_transfers.status = 'in_transit'`.
  - Receipt at Destination Warehouse inserts `transfer_in` (`quantity_in`) for accepted quantity; any transit loss creates an approval-gated `damage` entry so total network stock balances (`Out = In + Verified Loss`).
- **Sales Returns (`sales_returns`):**
  - Warehouse inspection sets `qc_disposition`:
    - `restock_saleable` → `sales_return` into `sellable` zone.
    - `scrap_damaged` → `sales_return` into `damaged_scrap` zone (or `sales_return` + `damage` write-off) so damaged spices never pollute sellable ATP.

---

## 5. Manufacturing BOM, Wastage & Batch Costing

1. **Versioned BOMs (`boms` + `bom_lines`):** Allows spice recipes to evolve (`version = 1, 2, 3...`) without invalidating historical `production_batches` that reference an older `bom_id`.
2. **Material Issue (`production_material_issues`):** Records exact raw spice & packaging batches issued to WIP (`stock_ledger.movement_type = 'production_issue'`), capturing exact `unit_cost`.
3. **Output, By-Products & Wastage:**
   - `production_outputs` captures primary finished goods + any recoverable by-products (`is_byproduct = true`).
   - `production_wastage_logs` captures grinding/moisture/packaging wastage per stage (`cleaning`, `roasting`, `grinding`, `packing`) for variance alerts against `bom_lines.expected_wastage_pct`.
4. **Batch Unit Cost Calculation:**
   ```text
   Batch Total Cost = SUM(production_material_issues: issued_qty * unit_cost)
                    + SUM(production_overhead_allocations: amount)   [if enabled by policy]
                    - By-Product Credit Value                        [if applicable]

   Finished Unit Cost = Batch Total Cost / SUM(primary production_outputs.output_qty)
   ```

---

## 6. Decisions Requiring Accountant, Operations, or Client Confirmation

| # | Inventory / Manufacturing Decision | Options / Impact |
|---|---|---|
| **I1** | **Costing Valuation Method:** Weighted Average Cost vs. FIFO? | Determines how `stock_ledger.unit_cost` is computed on outbound `sales_dispatch` and `production_issue`. |
| **I2** | **Picking Policy:** Strict FEFO, Strict FIFO, or Warehouse-Selectable Batch? | Governs automated batch selection algorithm during reservation and dispatch. |
| **I3** | **Stock Reservation Trigger:** Reserve stock when Sales Order is `submitted`, when `approved`, or only at Pick/Dispatch? | Controls when `stock_reservations` rows are created and released. |
| **I4** | **Negative Stock Policy:** Zero exceptions (recommended) vs. temporary negative stock for urgent billing? | Enforces hard block in DB lock check vs. override permission. |
| **I5** | **Multi-Stage WIP vs. Single-Stage BOM:** Are intermediate bulk masala blends stored as `wip_bulk` SKUs before retail packing? | `products.product_type` already includes `'wip_bulk'` to support multi-stage if confirmed. |
| **I6** | **Overhead Absorption:** Include labor/power/machinery overheads (`production_overhead_allocations`) in FG unit cost, or raw+pack material cost only? | Affects finished goods inventory valuation and P&L gross margin. |
| **I7** | **Job-Work (Third-Party Grinding):** Do external job-workers hold MSR raw spice stock (`third_party_party_id`) requiring GST ITC-04 tracking? | May add an external-jobworker virtual warehouse type. |
