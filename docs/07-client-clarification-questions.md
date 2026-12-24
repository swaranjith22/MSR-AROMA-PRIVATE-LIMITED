# 07 — Client Clarification Questions & Decision Log

**Purpose:** Resolve all missing requirements, statutory/accounting policies, and architectural ambiguities **before** finalizing UI/UX designs, database architecture, module-wise quotation, and timeline.  
**Rule:** No GST rates, accounting policies, or business rules have been assumed. Each item below requires explicit sign-off from MSR Aroma's Leadership / Operations / Chartered Accountant.

---

## Section A — Distribution Hierarchy & Partner Portals (Modules 4, 3, 18)

1. **Primary vs. Secondary Sales Scope:**  
   In `Company → Super Stockist → Distributor → Retailer → Customer`, does MSR Aroma ERP track:
   - **Option 1 (Primary Only):** Only transactions billed by MSR Aroma directly (to Super Stockists, Distributors, or direct Retailers), with hierarchy stored for territory/commission/reporting?
   - **Option 2 (Primary + Secondary):** Do Super Stockists and Distributors also record their onward sales (SS → Distributor, Distributor → Retailer) and maintain their own virtual stock inside MSR Aroma's ERP?
2. **Retailer & End-Customer Billing:**  
   Does MSR Aroma ever bill end `Customer` (B2C retail/D2C) directly, or only B2B channel partners? If B2C exists, are simplified B2C GST invoices / POS receipts required?
3. **Channel Partner Portal / App Access:**  
   `schema.sql` includes `super_stockist`, `distributor`, and `retailer` user roles. Confirm which external partners will actually receive Web or Android login credentials in Phase 1 (e.g., placing orders, viewing statements/invoices, uploading payment proofs).
4. **Partner Onboarding & Credit Rules:**  
   When an order breaches a party's `credit_limit` or `credit_days` (overdue invoice exists), should the system: (a) hard-block order creation, (b) allow saving as `submitted` routed to `sales_manager` / `admin` approval, or (c) warn only?

---

## Section B — Products, SKUs, Pricing & Schemes (Modules 5, 14)

5. **Unit of Measure (UOM) Conversions:**  
   Spices are procured in bulk (kg, quintal, MT) and sold in retail packs (`50g`, `100g`, `200g`, `500g`) and outer cartons/cases (e.g., 1 case = 50 pouches). What multi-level UOM conversion rules are required across Purchase, Production, Inventory, and Sales?
6. **Price Calculation Basis:**  
   Are selling prices configured as GST-exclusive base rates or GST-inclusive (MRP/margin-backward calculation)? How do Super Stockist vs. Distributor vs. Retailer margins/price lists interact?
7. **Trade Schemes & Discounts (Module 14):**  
   Which exact scheme mechanics must be supported in Phase 1?
   - Line-item % or ₹/unit discounts
   - Quantity slabs (e.g., buy ≥ 10 cases, get special rate)
   - Free goods / bonus quantity (e.g., 10 + 1 free — and how is GST calculated on free goods per CA advice?)
   - Monthly/quarterly turnover rebates settled via Credit Note
8. **Sales & Purchase Returns:**  
   When goods are returned (near-expiry, transit damage, unsold stock), what is the valuation rule for the Credit Note (original invoice rate vs. current rate), and is physical QC mandatory before Credit Note approval?

---

## Section C — Indian GST & Double-Entry Accounting (Modules 10, 11, 6, 9) — *CA Sign-Off Required*

9. **Multi-State / Multi-GSTIN Operations:**  
   `schema.sql` stores a single `gstin` and `state_code` on `companies`. Does MSR Aroma operate warehouses/depots in more than one Indian state (requiring branch-wise GSTINs and IGST stock-transfer billing between own depots)?
10. **HSN/SAC & GST Rate Governance:**  
    `schema.sql` currently contains `gst_rate DEFAULT 5` as a placeholder. Confirm that **no** default rate should exist in production and that every Product/HSN requires explicit CA-verified GST rate configuration (including 0%/exempt whole spices vs. 5%/12%/18% processed blends/packaging/freight as applicable under current GST law).
11. **e-Invoicing (IRP) & e-Way Bill Integration:**  
    Is MSR Aroma mandated (or opting) for automated API integration with a GSP/NIC for **IRN/QR e-Invoice** generation and **e-Way Bill** generation (`>= ₹50,000` or state-specific threshold), or manual portal upload initially?
12. **Inventory Valuation & COGS Method:**  
    Which inventory valuation method does MSR Aroma's CA mandate for statutory books: **Weighted Average Cost** or **FIFO**?
13. **TDS, TCS & Reverse Charge (RCM):**  
    - Should the ERP auto-calculate **TDS** (e.g., 194C transport/job-work, 194Q purchases, 194H commission) and **TCS** (206C(1H) if applicable)?
    - Does MSR Aroma incur **RCM** GST on GTA freight or unregistered purchases?
14. **Fiscal Year, Voucher Numbering & Period Locking:**  
    Confirm Indian FY (`1 Apr – 31 Mar`), invoice/credit-note/journal numbering series (continuous per FY, branch-wise prefix, max 16 chars for GST compliance), and whether soft-lock/hard-lock controls are required after monthly GSTR-3B filing.
15. **CA Portal Exact Permissions (Module 11):**  
    Confirm which actions `chartered_accountant` can perform: read-only + download exports, mark GSTR-2B reconciliation status/notes, upload filed `ARN` and acknowledgement PDFs, propose audit adjustment journals (requiring Admin approval) vs. zero journal creation?
16. **Opening Balances & Legacy Data Migration:**  
    Will go-live require migrating opening Trial Balance, party-wise invoice-by-invoice receivables/payables, and batch-wise opening stock from an existing tool (e.g., Tally, Excel, legacy software)?

---

## Section D — Manufacturing, Quality & Warehousing (Modules 7, 8, 15)

17. **Production Complexity & Multi-Stage Processing:**  
    Does MSR Aroma run single-stage blending/packing BOMs, or multi-stage WIP (e.g., Raw Cleaning/Drying → Grinding/Blending → Bulk Stock → Pouch/Box Packaging)?
18. **Production Costing Policy:**  
    Should finished-goods batch cost include only raw material + packaging BOM cost, or also allocate direct labor, electricity/machinery overheads, and wastage absorption?
19. **Third-Party / Contract Manufacturing:**  
    `schema.sql` includes `third_party_party_id` on `production_batches`. Does MSR Aroma outsource grinding/packing to job-workers (requiring job-work challans and GST ITC-04 tracking)?
20. **Batch Picking & Negative Stock Policy:**  
    Must warehouse dispatch strictly enforce **FEFO** (First Expired, First Out) or **FIFO**, and is negative stock strictly prohibited across every transaction type?
21. **Dispatch & Proof of Delivery (Module 15):**  
    What constitutes valid POD on Android/Web (customer signature on screen, photo of stamped Delivery Challan, OTP to retailer mobile, GPS coordinates)?

---

## Section E — Expenses, HR & Approval Workflows (Modules 12, 13, 16)

22. **Employee & HR Scope (Module 13):**  
    The brief specifies "Employee and HR management" and the prototype displays Attendance (`96.2%`), Sales Targets, and Accrued Incentives. Confirm which HR features are in Phase 1:
    - Employee directory & reporting hierarchy (Confirmed)
    - Attendance (selfie/GPS check-in on Android vs. biometric import vs. manual) & Leave management?
    - Sales/Collection targets & automated incentive calculation rules?
    - Full **Payroll** (salary structures, PF/ESIC/PT/TDS deductions, payslips, bank payout files) or external payroll with summary accounting entry only?
23. **Approval Matrix Rules (Module 16):**  
    Provide MSR Aroma's threshold table for configurable approvals: e.g., which roles approve (a) Sales discounts > X%, (b) Credit overrides, (c) Purchase Orders above ₹X, (d) Customer collections (all or cash/cheque only?), (e) Expenses above ₹X, (f) Stock adjustments/write-offs, (g) Manual journals.

---

## Section F — Android App, Reports, Infrastructure & Pre-Approval Gate (Modules 17, 18, 19)

24. **Android App Target Users & Offline Scope:**  
    Which exact roles will use the Flutter Android app (`sales_employee`, `sales_manager`, `stock_manager`/delivery staff, `super_stockist`/`distributor`/`retailer`, `super_admin`)? Are offline order/collection capture, barcode scanning, GPS route tracking, or Bluetooth thermal receipt printing required?
25. **Invoice / Report Templates & Scheduling:**  
    Confirm required invoice formats (A4 GST Tax Invoice, thermal slip, Delivery Challan) and which PDF/Excel reports require automated email/WhatsApp/in-app scheduling. *(Note: WhatsApp/SMS notifications require external provider accounts if desired.)*
26. **Hosting, Backup SLA & Security:**  
    Confirm preferred hosting environment (AWS Mumbai, DigitalOcean, GCP, or on-premise server), target **RPO/RTO** for automated backups, and whether MFA via Authenticator App (TOTP) or Email/SMS OTP is preferred.
27. **Pre-Approval Deliverables Format:**  
    Confirm sign-off expectations for the pre-development deliverables (Figma interactive UI/UX prototypes, full ERD + SQL/Prisma schema, module-wise commercial quotation, and target launch window).
