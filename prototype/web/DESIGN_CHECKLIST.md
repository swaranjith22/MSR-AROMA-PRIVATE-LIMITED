# MSR Aroma ERP — UI/UX Completion Checklist

**Scope:** Client Approval Frontend Prototype (`prototype/web/`)  
**Status:** Complete 20-Module Clickable Prototype (Demonstration data only; no live backend or financial processing).

Every one of the 20 ERP modules below implements: **Overview, List view, Create form (`/new`), Edit form for eligible drafts (`/[id]/edit`), Details page (`/[id]`), Search & filters, Pagination, Approval workflow, Rejection reason, Transaction history, Document upload, Print preview, Export options, Validation messages, Loading & empty states, Responsive mobile layout, and Role-based visibility with Read-Only locked approved/posted records.**

| # | Module | Routes Created | Status | Client / CA Sign-Off Dependencies |
|---|---|---|---|---|
| 1 | Product and SKU management | `/products`, `/products/new`, `/products/[id]`, `/products/[id]/edit` | **Completed (Pending Policy Input)** | UOM carton conversions & CA-verified HSN/GST rates (Q5–Q6, Q10). |
| 2 | Customer and distribution management | `/distribution`, `/distribution/new`, `/distribution/[id]`, `/distribution/[id]/edit` | **Completed (Pending Policy Input)** | Primary vs. secondary sales depth (Q1–Q3). |
| 3 | Sales orders | `/sales`, `/sales/new`, `/sales/[id]`, `/sales/[id]/edit` | **Completed** | Custom multi-line SKU order intake, credit checks & approval workflow. |
| 4 | GST invoices | `/invoices`, `/invoices/new`, `/invoices/[id]`, `/invoices/[id]/edit` | **Completed (Pending Policy Input)** | e-Invoice IRN / e-Way Bill GSP integration (Q11). |
| 5 | Purchase and suppliers | `/purchases`, `/purchases/new`, `/purchases/[id]`, `/purchases/[id]/edit` | **Completed** | PO, GRN QC, and 3-way matched Purchase Invoices. |
| 6 | Inventory and warehouses | `/inventory`, `/inventory/new`, `/inventory/[id]`, `/inventory/[id]/edit` | **Completed** | Batch/expiry FEFO tracking & approval-gated stock adjustments. |
| 7 | Manufacturing and BOM | `/production`, `/production/new`, `/production/[id]`, `/production/[id]/edit` | **Completed (Pending Policy Input)** | Multi-stage WIP & overhead costing rules (Q17–Q19). |
| 8 | Payment collections | `/payments`, `/payments/new`, `/payments/[id]`, `/payments/[id]/edit` | **Completed** | Cash/UPI/Bank/Cheque proofs; AR reduces only after approval. |
| 9 | Accounting | `/accounting`, `/accounting/new`, `/accounting/[id]`, `/accounting/[id]/edit` | **Completed (Pending Policy Input)** | Inventory valuation & TDS/RCM rules (Q12–Q14). |
| 10 | GST and CA portal | `/ca-portal`, `/ca-portal/new`, `/ca-portal/[id]`, `/ca-portal/[id]/edit` | **Completed** | Restricted approved-only isolation, GSTR-2B & ARN uploads. |
| 11 | Expense management | `/expenses`, `/expenses/new`, `/expenses/[id]`, `/expenses/[id]/edit` | **Completed** | Field & vendor claims with bill uploads & approvals. |
| 12 | HR and employees | `/hr`, `/hr/new`, `/hr/[id]`, `/hr/[id]/edit` | **Completed (Pending Policy Input)** | Directory, targets, attendance; statutory payroll scope (Q22). |
| 13 | Discounts and schemes | `/schemes`, `/schemes/new`, `/schemes/[id]`, `/schemes/[id]/edit` | **Completed (Pending Policy Input)** | Bonus-quantity GST & rebate settlement rules (Q7). |
| 14 | Returns and credit notes | `/returns`, `/returns/new`, `/returns/[id]`, `/returns/[id]/edit` | **Completed (Pending Policy Input)** | Return valuation & mandatory QC rules (Q8). |
| 15 | Dispatch and delivery | `/dispatch`, `/dispatch/new`, `/dispatch/[id]`, `/dispatch/[id]/edit` | **Completed** | Delivery Challans (`DC-*`), Stock Transfers (`ST-*`) & POD proofs. |
| 16 | Approval management | `/approvals`, `/approvals/new`, `/approvals/[id]`, `/approvals/[id]/edit` | **Completed (Pending Policy Input)** | Threshold matrix confirmation (Q23). |
| 17 | Reports | `/reports`, `/reports/new`, `/reports/[id]`, `/reports/[id]/edit` | **Completed** | Scheduled & on-demand PDF/Excel report configurations. |
| 18 | User management | `/users`, `/users/new`, `/users/[id]`, `/users/[id]/edit` | **Completed** | RBAC roles, MFA flags & territory/party/warehouse scopes. |
| 19 | Company settings | `/company-settings`, `/company-settings/new`, `/company-settings/[id]`, `/company-settings/[id]/edit` | **Completed (Pending Policy Input)** | Multi-state GSTINs & backup SLA (Q9, Q26). |
| 20 | Audit logs | `/audit-backups`, `/audit-backups/new`, `/audit-backups/[id]`, `/audit-backups/[id]/edit` | **Completed** | Append-only before/after audit diffs & restore drill verification. |

## Supporting Shell & Views
- **Login & MFA Simulation:** `/login` (**Completed**)
- **10-Role Command Centre Dashboards:** `/dashboard` (**Completed**)
- **Flutter Android App Viewport:** `/mobile-preview` (**Completed — Scope Pending Q24**)
- **Design System Showcase:** `/design-system` (**Completed**)
