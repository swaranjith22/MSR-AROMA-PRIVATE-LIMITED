# MSR AROMA ERP Frontend Progress

## 24 December 2026

### Implemented

- Product and SKU dashboard, grid, table, registration, SKU master, pricing matrix and product detail routes.
- Centralized mock product, SKU, stock, price history and commerce records.
- Sales order dashboard, creation and detail workflows.
- Sales invoice dashboard, invoice builder, detail preview and approval-gated state transitions.
- Payment collection dashboard and creation workflow with pending, cleared and cheque clearance statuses.
- Outstanding ageing and unified dealer ledger summaries.
- Sales return and credit note register.
- Scheme and promotion catalogue.
- Sales order, invoice, payment and return routes are available in both existing and `/sales/*` aliases where applicable.
- Dealer, product and approval mock data remains centralized and reset together.

### Prototype limitations

- GST rates and HSN classifications are illustrative demo values requiring CA confirmation.
- PDF, XLSX and label downloads use prototype generation or prepared-download behavior until printer/PDF infrastructure is added.
- Inventory posting is linked to approved demo invoice state but does not implement a full warehouse ledger.
- No PostgreSQL or production backend is connected.
- No Android application or manufacturing/accounting modules were started.

### Validation

- TypeScript typecheck.
- Next.js production build.
- Next lint check.

## 24 December 2026 — Operations Suite

### Implemented

- Inventory stock ledger, batch, movement and adjustment routes.
- Warehouse directory and transfer workspace.
- Supplier directory and profile routes.
- Purchase requisition, order, receipt, invoice and return routes.
- Supplier payment workspace.
- Manufacturing BOM, production, batch, quality and costing routes.
- Dispatch, shipment and delivery routes.
- Expense register.
- Employee directory and profile tabs.
- Attendance, leave, payroll and target/performance routes.
- Centralized operations mock state integrated with Reset Demo Data.

### Remaining prototype limitations

- Full warehouse movement approval and stock posting controls are represented as centralized mock workflows, not backend-enforced transactions.
- Manufacturing and supplier records use fictional demo values.
- Payroll deductions and tax components are explicitly unverified demo calculations.
- PDF/Excel printer integration remains a prototype preview rather than production document infrastructure.

## 24 December 2026 — Final ERP Integration

### Implemented

- Accounting dashboard and route-complete accounting submodules.
- GST dashboard, return previews, filing records and notice surfaces.
- Restricted CA portal and `/ca/dashboard` route.
- Role-specific dashboard identity and partner route access.
- Categorized report centre and business intelligence workspace.
- Simulated WhatsApp and reminder communication previews.
- Settings, user management, document centre, audit logs and help centre.
- 13-role demo account and route definitions.
- Centralized final mock domain state for journals, GST, notices, audit and documents.
- Backend readiness, route, module, permission, data model, test, demo and limitation documentation.

### Validation status

- Build and lint checks will be run as the final validation pass.
- Browser automation and production statutory/GSP integrations remain outside this prototype scope.
