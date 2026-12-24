# 02 — Editable Estimation & Recurring Cost Worksheet

**Project:** MSR Aroma Private Limited Enterprise ERP  
**Purpose:** Transparent effort breakdown in **Person-Days** for both **MVP** and **Complete ERP**, paired with editable INR day-rate inputs, capacity-driven timeline calculation, and separated third-party recurring expenses.  
**Commercial Policy:** **No day-rates or vendor fees are pre-filled with invented prices.** Populate the `[RATE_*]` inputs below (or open [msr-aroma-estimation-worksheet.csv](msr-aroma-estimation-worksheet.csv) in Excel/Google Sheets) to auto-compute final INR totals.

---

## 1. Editable Team Day-Rate Inputs (INR / Person-Day)

| Role Code | Role Description | Editable Rate (INR / Person-Day) |
|---|---|---|
| `RATE_BE` | Senior Backend / PostgreSQL / Architecture (`Arch/BE`) | `₹ [ENTER_RATE_BE]` |
| `RATE_FE` | Frontend Next.js / TypeScript Engineer (`Web`) | `₹ [ENTER_RATE_FE]` |
| `RATE_MOB` | Flutter Android Engineer (`Mobile`) | `₹ [ENTER_RATE_MOB]` |
| `RATE_QA` | QA & Test Automation Engineer (`QA`) | `₹ [ENTER_RATE_QA]` |
| `RATE_PM_OPS` | Project Manager / BA / DevOps (`PM/DevOps`) | `₹ [ENTER_RATE_PM_OPS]` |

**Cost Formula Per Module:**
$$\text{Module Cost (INR)} = (\text{Arch/BE} \times \text{RATE\_BE}) + (\text{Web} \times \text{RATE\_FE}) + (\text{Mobile} \times \text{RATE\_MOB}) + (\text{QA} \times \text{RATE\_QA}) + (\text{PM/DevOps} \times \text{RATE\_PM\_OPS})$$

---

## 2. Module-Wise Effort & Quotation Matrix (MVP vs. Complete ERP)

| Code | Module | MVP Scope Summary | MVP PD (`BE / Web / Mob / QA / PM`) | MVP Total PD | Complete ERP Additions | Complete PD (`BE / Web / Mob / QA / PM`) | Complete Total PD | Editable MVP Quote (INR) | Editable Complete Quote (INR) |
|---|---|---|---|---:|---|---:|---:|---:|---:|
| **M01** | Auth, RBAC, MFA, Users & Company Setup | JWT, MFA, RBAC+RLS, Users, Primary GSTIN | `8 / 5 / 2 / 3 / 2` | **20** | Multi-branch setup & delegated admin | `10 / 7 / 2 / 4 / 2` | **25** | `=Formula(M01_MVP)` | `=Formula(M01_FULL)` |
| **M02** | Founder, Admin & Role Dashboards | Core executive & ops KPIs | `3 / 6 / 0 / 2 / 1` | **12** | All 10 role dashboards + 7 Recharts + cache | `5 / 11 / 1 / 3 / 2` | **22** | `=Formula(M02_MVP)` | `=Formula(M02_FULL)` |
| **M03** | Sales Orders & GST Invoices | Orders, credit check, CGST/SGST/IGST, PDF | `10 / 8 / 0 / 4 / 2` | **24** | Multi-branch series & e-Invoice prep | `14 / 11 / 0 / 5 / 2` | **32** | `=Formula(M03_MVP)` | `=Formula(M03_FULL)` |
| **M04** | Customer & Distribution Hierarchy | Primary hierarchy, territories, credit limits | `5 / 5 / 0 / 2 / 1` | **13** | Closure tree & partner portal views | `8 / 7 / 0 / 3 / 2` | **20** | `=Formula(M04_MVP)` | `=Formula(M04_FULL)` |
| **M05** | Products, SKUs, UOM & Price Lists | Categories, SKUs, HSN, channel price lists | `5 / 5 / 0 / 2 / 1` | **13** | Multi-UOM conversions & price history | `7 / 6 / 0 / 3 / 1` | **17** | `=Formula(M05_MVP)` | `=Formula(M05_FULL)` |
| **M06** | Purchases, Suppliers & GRNs | Suppliers, POs, basic GRN & purchase bills | `8 / 6 / 0 / 3 / 1` | **18** | 3-way match, GRN QC, purchase returns/DN | `11 / 8 / 0 / 4 / 2` | **25** | `=Formula(M06_MVP)` | `=Formula(M06_FULL)` |
| **M07** | Inventory, Warehouses & Batches | Multi-warehouse `stock_ledger`, batch/expiry | `8 / 5 / 0 / 3 / 1` | **17** | Reservations, FEFO zones, transfers, adj | `12 / 8 / 0 / 5 / 2` | **27** | `=Formula(M07_MVP)` | `=Formula(M07_FULL)` |
| **M08** | Manufacturing, BOM, Wastage & QC | *Excluded in MVP* | `0 / 0 / 0 / 0 / 0` | **0** | Versioned BOM, issue/output, wastage, QC | `12 / 9 / 0 / 4 / 2` | **27** | `₹ 0` | `=Formula(M08_FULL)` |
| **M09** | Payments, Collections & Allocations | Cash/UPI/Bank/Cheque + approval gate | `7 / 5 / 0 / 3 / 1` | **16** | Cheque bounce reversals & bank reco links | `10 / 7 / 0 / 4 / 1` | **22** | `=Formula(M09_MVP)` | `=Formula(M09_FULL)` |
| **M10** | Double-Entry Accounting & Indian GST | Auto-GL, Trial Balance, GSTR-1/3B export | `9 / 6 / 0 / 3 / 2` | **20** | GSTR-2B matching, Bank Reco, P&L/BS, Locks | `16 / 10 / 0 / 6 / 2` | **34** | `=Formula(M10_MVP)` | `=Formula(M10_FULL)` |
| **M11** | Restricted Chartered Accountant Portal | Approved-only read & ARN upload | `3 / 4 / 0 / 2 / 1` | **10** | Full 2B exception triage & audit packs | `4 / 5 / 0 / 3 / 1` | **13** | `=Formula(M11_MVP)` | `=Formula(M11_FULL)` |
| **M12** | Expense Management | *Excluded in MVP* | `0 / 0 / 0 / 0 / 0` | **0** | Expense claims, proofs, budgets, GL post | `4 / 4 / 1 / 2 / 1` | **12** | `₹ 0` | `=Formula(M12_FULL)` |
| **M13** | HR & Employees *(Excl. Full Payroll)* | Employee directory & territory mapping | `2 / 2 / 0 / 1 / 0` | **5** | Attendance, leave, sales targets, incentives | `7 / 6 / 2 / 3 / 1` | **19** | `=Formula(M13_MVP)` | `=Formula(M13_FULL)` |
| **M14** | Discounts, Schemes & Returns | Basic % discount & manual Credit Note | `2 / 2 / 0 / 1 / 0` | **5** | Bonus schemes, slabs, return QC, CN/DN | `9 / 7 / 0 / 4 / 1` | **21** | `=Formula(M14_MVP)` | `=Formula(M14_FULL)` |
| **M15** | Warehouse Dispatch, Transfers & POD | *Excluded in MVP* | `0 / 0 / 0 / 0 / 0` | **0** | Pick lists, DC, transfers, Android POD | `6 / 5 / 3 / 3 / 1` | **18** | `₹ 0` | `=Formula(M15_FULL)` |
| **M16** | Configurable Approval Workflows | Core fixed approval queue | `3 / 3 / 0 / 1 / 1` | **8** | Configurable policy rules & delegations | `6 / 5 / 1 / 3 / 1` | **16** | `=Formula(M16_MVP)` | `=Formula(M16_FULL)` |
| **M17** | PDF & Excel Reports | Invoice PDF & core Excel registers | `4 / 2 / 0 / 1 / 1` | **8** | Full 28+ report pack & BullMQ scheduler | `7 / 4 / 0 / 2 / 1` | **14** | `=Formula(M17_MVP)` | `=Formula(M17_FULL)` |
| **M18** | Flutter Android Application | Field orders, collections + offline outbox | `2 / 0 / 16 / 4 / 2` | **24** | POD capture, approvals, attendance, FCM | `4 / 0 / 26 / 6 / 2` | **38** | `=Formula(M18_MVP)` | `=Formula(M18_FULL)` |
| **M19** | Audit Logs, Backups, Migration & UAT | Append-only audit, Docker, WAL backups | `4 / 2 / 0 / 4 / 6` | **16** | Legacy opening migration, DR drills, perf | `6 / 3 / 0 / 8 / 9` | **26** | `=Formula(M19_MVP)` | `=Formula(M19_FULL)` |
| **TOTAL** | **All Modules Combined** | **MVP Totals** | **`83 / 66 / 18 / 39 / 23`** | **229** | **Complete ERP Totals** | **`158 / 123 / 36 / 75 / 36`** | **428** | **`₹ [AUTO_SUM]`** | **`₹ [AUTO_SUM]`** |

### Optional Scope Add-Ons (Quoted Separately Only If Confirmed in Q1/Q11/Q22)
- **OPT-01 — Full Statutory Indian Payroll** (PF, ESIC, PT, TDS, payslips, bank payout file): `+20 PD` (`10 BE / 5 Web / 0 Mob / 3 QA / 2 PM`)
- **OPT-02 — Automated e-Invoice (IRP) & e-Way Bill GSP API Integration**: `+14 PD` (`9 BE / 2 Web / 0 Mob / 2 QA / 1 PM`)
- **OPT-03 — Partner-Operated Secondary Sales (`SS → Dist → Ret` Virtual Stock & Billing)**: `+30 PD` (`12 BE / 8 Web / 5 Mob / 3 QA / 2 PM`)

---

## 3. Realistic Milestone Timeline Based on Developer Capacity

*Note: Software projects have critical-path dependencies (`Auth/Masters → Stock/Sales → Accounting/GST → Mobile Sync`). Adding parallel developers helps up to ~7–8 FTE; below are two realistic capacity models:*

| Capacity Model | Team Composition | MVP (229 PD) Elapsed Timeline | Complete ERP (428 PD) Elapsed Timeline |
|---|---|---|---|
| **Recommended Standard Team (~7.25 FTE)** | 0.5 Architect, 2 BE, 2 FE, 1 Mobile, 1 QA, 0.5 PM/BA, 0.25 DevOps | **9–10 Weeks** (4 Sprints + 1–2 wks UAT/Go-Live) | **17–19 Weeks** (8 Sprints + 2–3 wks Migration/UAT) |
| **Lean Team (~4.0 FTE)** | 1 BE, 1 FE, 1 Mobile, 0.5 QA, 0.5 PM/DevOps | **15–17 Weeks** | **26–30 Weeks** |

---

## 4. Separated Recurring Infrastructure & Third-Party Vendor Expenses

**Important:** All recurring expenses below are **paid directly by MSR Aroma Private Limited** to the respective cloud/telecom/compliance vendors (or passed through at actual invoice value). **No compulsory subscriptions are included without explicit client approval.**

| # | Recurring Item | Purpose in Architecture | Vendor / Model Options | Estimated Cost Status | Client Approval Needed? |
|---|---|---|---|---|---|
| 1 | **Application Hosting (Compute)** | Docker containers (`web`, `api`, `worker`, `redis`, `proxy`) | AWS EC2 / DigitalOcean Droplets / Azure / Client On-Prem | `[ACTUAL_VENDOR_QUOTE_INR / mo]` | Yes (Hosting choice Q26) |
| 2 | **Managed PostgreSQL 16** | High-availability relational DB + automated failover | AWS RDS PostgreSQL / DigitalOcean Managed DB / Self-hosted Docker | `[ACTUAL_VENDOR_QUOTE_INR / mo]` | Yes |
| 3 | **Cloud Object Storage** | Private S3 bucket for bills, PODs, GST ARNs, PDFs | AWS S3 / Cloudflare R2 / DigitalOcean Spaces / MinIO | `[ACTUAL_VENDOR_QUOTE_INR / mo]` | Yes |
| 4 | **Automated Off-Site Backups** | Encrypted PostgreSQL WAL (PITR) + cross-region snapshots | S3 Glacier / Object Lock storage (`GB-month` usage) | `[ACTUAL_VENDOR_QUOTE_INR / mo]` | Yes (RPO/RTO SLA Q26) |
| 5 | **Domain & SSL Certificates** | Corporate ERP subdomain (`erp.msraroma...`) + TLS | Cloudflare / GoDaddy / Namecheap (Let's Encrypt SSL is ₹0) | `[ACTUAL_REGISTRAR_INR / yr]` | Yes |
| 6 | **Transactional Email Service** | Scheduled PDF/Excel reports, password/alert emails | AWS SES / Postmark / Resend / Client Google Workspace SMTP | `[ACTUAL_VENDOR_QUOTE_INR / mo]` | Yes |
| 7 | **SMS Gateway (Optional)** | Delivery OTP / Payment alert SMS (DLT required in India) | MSG91 / Gupshup / Twilio / Kaleyra (DLT entity fee + per SMS) | `[OPTIONAL — ACTUAL_VENDOR_QUOTE]` | Optional — Only if enabled |
| 8 | **WhatsApp Business API (Optional)** | Automated invoice PDF / dispatch / overdue alerts | Interakt / Wati / Gupshup / Meta Cloud API (per conversation) | `[OPTIONAL — ACTUAL_VENDOR_QUOTE]` | Optional — Only if enabled |
| 9 | **GST / GSP API Integration (Optional)** | Automated e-Invoice IRN/QR & e-Way Bill via NIC/GSP | ClearTax / Masters India / Cygnet / IrisGST API plan | `[OPTIONAL — ACTUAL_VENDOR_QUOTE]` | Optional (Confirm Q11) |
| 10 | **Post-Warranty Maintenance** | Ongoing L2/L3 support, patching, minor updates | Vendor AMC Plan A / Plan B / T&M (per Proposal §16) | `[ENTER_AMC_INR / mo]` | Yes (Post-Warranty) |
