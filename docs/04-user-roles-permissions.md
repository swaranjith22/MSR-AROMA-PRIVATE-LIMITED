# 04 — User Roles, Scopes & Permissions Matrix

**Purpose:** Define the hybrid access-control model combining **Role-Based Access Control (RBAC)**, **Data Scopes**, **Maker-Checker Approval Controls**, and **PostgreSQL Row-Level Security (RLS)** for MSR Aroma ERP.

---

## 1. Access Control Model Overview

Access to any endpoint or record requires passing **four consecutive server-side gates**:

1. **Authentication & MFA Gate:** Valid JWT + active user status (`is_active = true`). Mandatory MFA for `super_admin`, `admin`, `chartered_accountant` (and any other role the client designates).
2. **Permission Gate (`roles_permissions`):** Does the user's role possess the specific action permission (e.g., `sales_invoice:create`, `payment:approve`, `gst_return:file`)?
3. **Data Scope Gate (`user_scopes`):** Is the target record within the user's assigned `territory`, `party`, `warehouse`, or `employee` hierarchy?
4. **Governance / State Gate:** Is the record in a mutable state (`draft` / `submitted`) and is the actor allowed to act (e.g., cannot approve own transaction)?

> **Architectural Recommendation:** The baseline `schema.sql` defines `user_role` as a PostgreSQL `ENUM` of 13 roles. To support future custom roles (e.g., separate `HR Manager`, `QC Inspector`, `Dispatch / Delivery Executive`, `Collection Executive` seen in the prototype) without database enum migrations, consider evolving `roles` into a managed table with immutable system role keys plus configurable permissions.

---

## 2. Role Catalogue (Baseline + Identified Operational Roles)

### Internal Enterprise Roles (from `schema.sql`)
| Role Key | Display Name | Primary Platform | MFA | Default Data Scope |
|---|---|---|---|---|
| `super_admin` | Founder / Super Admin | Web + Android | **Mandatory** | All company records (unrestricted); sole granter of privileged roles. |
| `admin` | Operations / System Admin | Web + Android | **Mandatory** | Company-wide operational administration (except Super Admin security controls). |
| `general_manager` | General Manager | Web + Android | Recommended | Assigned business units / company-wide oversight & high-value approvals. |
| `sales_manager` | Sales / Area Manager | Web + Android | Optional | Assigned territory subtree & subordinate `sales_employee` team. |
| `sales_employee` | Field Sales / Collection Exec | Android (+ Web) | Optional | Strictly assigned `territory`, `party` accounts, and own orders/collections. |
| `accountant` | Accountant / Finance Exec | Web | Recommended | Company-wide financial ledgers, collections approval, GST prep, bank reco. |
| `purchase_manager` | Purchase Manager | Web | Optional | Suppliers, POs, purchase approvals, inbound GRN visibility. |
| `stock_manager` | Warehouse / Stock Manager | Web + Android | Optional | Strictly assigned `warehouse`(s), batches, transfers, dispatch/POD. |
| `production_manager` | Production Manager | Web (+ Tablet/Android) | Optional | Assigned factory `warehouse`(s), BOMs, production batches, QC. |
| `chartered_accountant` | Chartered Accountant (CA) | **Restricted CA Web Portal** | **Mandatory** | **Approved/posted** invoices, purchases, GST returns/reconciliation & filing docs only. |

### External Channel Partner Roles (from `schema.sql` — Scope Pending Client Confirmation)
| Role Key | Display Name | Primary Platform | MFA | Default Data Scope |
|---|---|---|---|---|
| `super_stockist` | Super Stockist Portal User | Web / Android | Optional | Own `party` profile, own orders/invoices/ledger, and *(if secondary tracking enabled)* downstream mapped Distributors. |
| `distributor` | Distributor Portal User | Web / Android | Optional | Own `party` profile, own orders/invoices/ledger, and *(if secondary tracking enabled)* downstream mapped Retailers. |
| `retailer` | Retailer Portal User | Android / Web | Optional | Own `party` profile, orders, invoices, schemes, and payment status. |

### Additional Roles Highlighted by Prototype / Brief Gaps *(Confirm in Q&A)*
- **Collection Executive** (seen in `app.js`: *"Collection Executive · Central"* — may map to `sales_employee` with collection-only permissions or a distinct role).
- **Dispatch / Delivery Executive** (required for Module #15 Android POD capture).
- **HR / Payroll Officer** (required if Module #13 includes attendance/leave/payroll management).
- **QC Inspector** (if quality sign-off must be separated from `production_manager` / `stock_manager` via maker-checker).

---

## 3. Module-Level Permission Matrix

**Legend:** `C` = Create/Draft, `R` = Read (Scoped), `U` = Update Draft, `A` = Approve/Post, `X` = Export, `R(App)` = Read Approved Records Only, `—` = No Access.

| Module / Capability | `super_admin` | `admin` | `general_manager` | `sales_manager` | `sales_employee` | `accountant` | `purchase_manager` | `stock_manager` | `production_manager` | `chartered_accountant` | Channel Partners (`SS/Dist/Ret`) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **1. Auth, Users & Roles** | Full | Manage non-SA | R (Team) | R (Team) | Self only | Self only | Self only | Self only | Self only | Self only (MFA) | Self only |
| **2. Executive Dashboard** | Full | Full | Full | Territory KPIs | Personal KPIs | Finance KPIs | Purchase KPIs | Warehouse KPIs | Production KPIs | GST Filing Summary | Partner Summary |
| **3. Sales Orders & Billing** | C,R,U,A,X | C,R,U,A,X | R,A,X | C,R,U,A,X | C,R,U (Own) | R,A(Inv),X | — | R (Fulfilment) | — | **R(App), X** | C(Order), R(Own Inv) |
| **4. Distribution Hierarchy** | C,R,U,A,X | C,R,U,A,X | R,A,X | C,R,U (Scope) | R (Assigned) | R (Party KYC) | — | — | — | R(App Master) | R (Own/Downstream*) |
| **5. Products, SKUs & Pricing** | C,R,U,A,X | C,R,U,A,X | R,A,X | R (Pricing) | R (Assigned) | R (Tax/HSN) | R | R (SKUs) | R (SKUs) | R (HSN/GST) | R (Catalog/Prices) |
| **6. Purchases & Suppliers** | C,R,U,A,X | C,R,U,A,X | R,A,X | — | — | R,A(Bills),X | C,R,U,A(PO),X | C,R(GRN) | R (Inbound RM) | **R(App Bills), X** | — |
| **7. Inventory & Warehouses** | C,R,U,A,X | C,R,U,A,X | R,A,X | R (Avail Qty) | R (Avail Qty) | R (Valuation) | R (Stock Levels) | C,R,U,X | R,C(Issue) | R (Closing Val*) | — |
| **8. Manufacturing & QC** | C,R,U,A,X | C,R,U,A,X | R,A,X | — | — | R (Batch Cost) | — | R (FG Receipt) | C,R,U,A,X | — | — |
| **9. Payments & Collections** | C,R,U,A,X | C,R,U,A,X | R,A,X | R (Team) | C,R (Collect) | C,R,A,X | R (Vendor Pay) | — | — | **R(App), X** | C(Submit Proof), R(Own) |
| **10. Accounting & Indian GST** | C,R,U,A,X | R,A,X | R,X | — | — | C,R,U,A,X | — | — | — | **R(App), File ARN, X** | — |
| **11. CA Portal** | R (Audit) | R (Audit) | — | — | — | R (Collab) | — | — | — | **Full CA Portal** | — |
| **12. Expenses** | C,R,U,A,X | C,R,U,A,X | R,A,X | C,R,A(Team) | C,R (Own) | R,A,Pay,X | C,R (Own) | C,R (Own) | C,R (Own) | **R(App), X** | — |
| **13. Employee & HR** | C,R,U,A,X | C,R,U,A,X | R,A,X | R,A(Targets) | R (Self/Target) | R (Payroll*) | R (Team) | R (Team) | R (Team) | R (Payroll Sum*) | — |
| **14. Returns & Schemes** | C,R,U,A,X | C,R,U,A,X | R,A,X | C,R,A(Disc) | C,R (Request) | R,A(CN/DN),X | C,R(PRet) | C,R(QC Ret) | — | **R(App CN/DN)** | C(Return Req*), R |
| **15. Dispatch & Delivery** | C,R,U,A,X | C,R,U,A,X | R,X | R (Order Track) | R (Order Track) | R (e-Way/DC) | — | C,R,U,A,X | — | R (e-Way/DC*) | R (Own Delivery) |
| **16. Approval Workflows** | Config + All | Config + App | App (Policy) | App (Comm) | — | App (Fin) | App (Purch) | App (Stock) | App (Mfg) | — | — |
| **17. Reports (PDF/Excel)** | All | All | All | Scoped Sales | Scoped Own | Financial/GST | Scoped Purch | Scoped Inv | Scoped Mfg | **Approved Fin/GST** | Own Statements |
| **18. Android App Access** | Optional | Optional | Optional | Yes | **Primary** | — | — | Yes (WH/POD) | Optional | — | **TBD (Client)** |
| **19. Audit Logs & Backups** | R,X / Config | R,X | R (Ops Audit) | — | — | R (Fin Audit) | — | — | — | R (Fin/GST Audit) | — |

*\*Starred items indicate exact boundaries requiring client confirmation in [07-client-clarification-questions.md](07-client-clarification-questions.md).*

---

## 4. Strict Segregation & Governance Rules

1. **No Self-Approval:** An employee/manager cannot approve their own expense claim, discount override, credit limit increase, or stock adjustment.
2. **CA Isolation:** `chartered_accountant` accounts can **never** view `draft`, `submitted`, or `rejected` operational orders, nor mutate inventory, prices, parties, or HR records.
3. **Collection Before Approval:** When `sales_employee` submits a cash/cheque/UPI collection on Android, customer outstanding balance remains unchanged until `accountant` (or configured approver) verifies proof/bank credit and marks it `approved`.
4. **Privilege Escalation Prevention:** Only `super_admin` can create or modify `super_admin`, `admin`, and `chartered_accountant` role assignments. Every role/scope change generates a high-severity audit log entry.
