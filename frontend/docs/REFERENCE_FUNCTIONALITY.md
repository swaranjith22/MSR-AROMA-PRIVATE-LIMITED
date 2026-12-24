# Preserved Reference Functionality Specification (Section 9)

**Purpose:** Document the functional specifications derived from the seven client reference screenshots so subsequent module implementation tasks preserve every workflow, calculation, field, and permission rule.

---

## 1. Approval Centre (`/approvals`)
- Dedicated segmented queues: **Bill approvals**, **Payment approvals**, **Discount approvals**, and **Other approvals** (Returns, Credit Notes, Expenses).
- Status filters: **Pending**, **Approved**, and **Rejected**.
- Queue header summaries displaying **Approval counts** and **Total Approval amount (INR)** per tab/status.
- Mandatory **Rejection reason** capture on Reject/Send Back decisions with immutable audit timestamp.

## 2. Sales Invoice & Two-Stage Discount Approval (`/sales-invoices`)
- **Fields:** Dealer selection, Invoice Date (`DD/MM/YYYY`), Multiple product rows (`SKU`, `Quantity`, `Unit`, `Rate`, `Discount %`, `GST %`), Automatic server/UI preview calculation (`Taxable`, `CGST/SGST` or `IGST`, `Grand Total`).
- **Discount Governance:**
  - `Discount type` (`%` or flat) and **Mandatory discount reason** whenever discount > 0 or exceeds role cap.
  - Supporting document attachment + Remarks.
  - Actions: **Save draft** and **Submit for approval**.
- **Two-Stage Flow:** Discounted employee invoices must pass **Discount Approval** first before advancing to **Final Billing Approval / Invoice Posting**.

## 3. Employee Dashboard (Role View: `employee`)
- Personal **Approved sales**, **Pending bills**, **Submitted payments**, **Approved collections**, **Pending collections**.
- **Assigned dealer outstanding**, **Total assigned dealers**, **Sales returns**, **Today's sales**, **Monthly sales**, and **Target achievement %**.
- **Recent submissions** list and **SKU-wise sales** breakdown scoped strictly to the employee's territory/beat.

## 4. Dealer Profile (`/dealers/[id]`)
- **Summary Header & Balances:** Dealer KYC/territory info, **Opening balance**, **Total billed**, **Total paid**, **Total returns**, **Outstanding balance**, and **Last payment** details.
- **Quick Actions:** Add invoice, Receive payment, Add sales return, **Account statement PDF**, **WhatsApp statement**, **WhatsApp reminder**, Share statement, Call dealer, Edit details.
- **Sub-Tabs:** **Account ledger**, **SKU-wise sales**, and **Transactions** with Date filters (`DD/MM/YYYY`) and **Excel export**.

## 5. Account Statement A4 PDF
- **MSR Aroma Private Limited** company branding, GSTIN, and address header.
- Dealer details & **Statement period** (`From` – `To` in `DD/MM/YYYY`).
- Tabular ledger columns: **Date**, **Particulars / Voucher**, **Opening balance**, **Debit**, **Credit**, **Running balance**, and **Closing outstanding** in crisp A4 print-ready PDF layout.

---

## 6. Frontend Prototype Progress Log

### Phase 1 — Initial Design System & Admin Dashboard (Completed)
- Initialized `frontend/` (`Next.js 15`, `TypeScript`, `Tailwind CSS 3.4`, `Recharts`, `TanStack Table`, `React Hook Form`, `Zod`, `Zustand`, `Motion`).
- Delivered collapsible `#071F1B` sidebar, top navigation with `Ctrl/Cmd + K` command palette, Light/Dark modes, and Business Overview dashboard (`/dashboard`) with 6 interactive analytics charts and 36 wired placeholder routes.

### Phase 2 — Admin Polish, Login, Mock RBAC & Employee Portal (Completed)
- **Admin Dashboard Polish (`/dashboard`):** Removed visible developer `ready/loading/error` buttons while keeping URL-testable states (`?state=loading|error`), slim dark sidebar scrollbar, exact full-INR hover tooltips on compact currency values, OS-aware `Ctrl + K` / `Command + K` hint, accessible red overdue highlighting with warning icons, `kg` + `packets` stock support, and `1366x768`/`1920x1080` responsive metric spacing.
- **Enterprise Login (`/login`) & Unauthorized Guard (`/unauthorized`):** Split-screen forest-green branded layout (`PURITY IS OUR PROMISE`), demo validation/loading/password-toggle/forgot-password flow, demo account selector (`Founder / Super Admin`, `Admin`, `Sales Employee A`, `Sales Employee B`) plus 10 prepared future role previews.
- **Centralized Mock RBAC & Session Persistence:** Defined 13 canonical role identifiers, strict `SALES_EMPLOYEE` 16-item sidebar & global search isolation, route guards redirecting logged-out users to `/login` and unauthorized paths to `/unauthorized`.
- **Employee Portal (`/employee/dashboard`, `/employee/submissions`, `/employee/profile`):** Reconciled distinct Employee A (`Ramesh Kumar`, ₹14,900 approved / ₹1,018.50 pending / ₹5,000 collected / ₹9,900 official outstanding / 29.8% of ₹50,000 quota) and Employee B (`Priya K.`, 110.7% target exceeded), animated circular target ring, 4 Recharts charts, SKU-wise packet/kg analysis, interactive submission edits (draft & rejected) with visual approval timelines, and read-only approved locks.
### Phase 3 — Interactive Approval Centre & Configurable Governance (Completed)
- **Approval Centre (`/approvals`):** Enterprise inbox with 8 clickable summary KPI cards, 11 category tabs (`All Requests`, `Bill Approvals`, `Payment Approvals`, `Discount Approvals`, `Purchase Orders`, `Supplier Payments`, `Expense Approvals`, `Sales Returns`, `Credit Notes`, `Stock Adjustments`, `Credit Limit Changes`), colour-coded status pills (`Pending` Amber, `Approved` Green, `Rejected` Red, `Resubmitted` Blue), multi-dimension filtering (date range, employee, dealer/party, amount range, request type, pending duration), TanStack Table sorting/pagination, and 26 seeded realistic transactions across roles.
- **Two-Stage & Category Workflows:**
  - Integer-paise precision engine (`src/lib/money.ts`) preventing IEEE-754 drift and blocking duplicate approvals.
  - Discount Override (`INV-2660` ₹1,018.50: ₹50 × 20, 3% Festival Offer -> ₹970 + ₹48.50 GST): approving discount advances stage to `Pending Bill Approval` without prematurely counting sales or outstanding; final bill approval updates Employee A Approved Sales (`₹14,900` → `₹15,918.50`) and Official Outstanding (`₹9,900` → `₹10,918.50`).
  - Payment Approvals: Cash, UPI, Bank Transfer, and Cheque lifecycle (`Pending Approval` → `Awaiting Clearance` → `Cleared` / `Bounced`, reducing outstanding strictly upon clearance/eligible approval).
  - Rejection workflow requiring reason selection + explanation, preserving read-only audit timeline + version snapshots, notifying employees, and supporting resubmission from `/employee/submissions`.
- **Configurable Approval Settings (`/settings/approvals`):** Admin-only configuration for all 10 approval workflows (required toggle, ₹ threshold, authorized role, multi-stage toggle) applied prospectively to new demo requests.
### Phase 4 — Dealer & Customer Management (Completed)
- **Dealer Directory (`/dealers`):** 32 fictional dealers & customers across Hyderabad, Warangal, Karimnagar, Vijayawada, Guntur, Visakhapatnam, Bengaluru, and Mysuru spanning `Super Stockist`, `Distributor`, `Retailer`, and `Direct Customer`. Includes 6 dynamic summary metrics, Table / Card / Expandable Distribution Hierarchy views, column visibility & sorting, multi-dimension filters, soft deactivation (`Active`/`Inactive`), XLSX directory export (formula-safe), and CSV/XLSX import validator with duplicate ID/GSTIN checks.
- **Multi-Step Dealer Registration (`DealerFormWizardDialog`):** 6-step React Hook Form + Zod wizard (`Business Info`, `Address`, `Distribution`, `Financials`, `Documents`, `Review & Save`) with auto-generated `MSR-D00xx` codes, circular hierarchy prevention, and duplicate checks.
- **Dealer Profile (`/dealers/[dealerId]`):** Role-guarded profile with 8 integer-paise summary cards, credit utilization bar (showing exceeded limits without clamping negative available credit), credit limit revision requests synced with Approval Centre, and 9 interactive tabs (`Overview`, `Account Ledger` with brought-forward opening balance & pending isolation, `Sales Invoices`, `Payments`, `Sales Returns`, `SKU-wise Sales`, `Transactions`, `Documents`, `Activity History`).
- **Branded A4 Statement PDF & WhatsApp Preview:** Generates downloadable/printable A4 PDF statements (`jsPDF` + `jspdf-autotable` with embedded `DejaVuSans` Rupee `₹` glyph support, repeating table headers, watermarks, and page footers) plus customizable WhatsApp reminder/statement preview modal (`Demo Only`).
- **Remaining:** Complete interactive module builders for Products & SKU (`/products`), Sales Invoice Builder (`/sales-invoices`), Purchase & Suppliers (`/purchases`), Inventory & Warehouses (`/inventory`), Manufacturing, and Accounting/GST modules.
