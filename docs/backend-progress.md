# Backend implementation progress

Last reviewed: 28 December 2026

Statuses describe the requested production behavior, not whether a route or screen exists. A module is not `TESTED` until its relevant persistence, authorization, and workflow acceptance checks pass.

## Active modules

| Module | Status | Verified implementation and remaining work |
| --- | --- | --- |
| Dashboard | NOT STARTED | Dashboard is still backed by prototype state. Implement authorized PostgreSQL aggregates and filters; reconcile metrics against posted invoices, eligible payments, returns, and stock. |
| Dealers | IN PROGRESS | Tenant-scoped party list/detail/search and create/update APIs now persist dealer profiles with assignment validation, hierarchy cycle protection, audit logging, and optimistic version checks. Isolated integration covers create/search/update, duplicates, cross-company access, assignments, and cycles. Dealer UI persistence, complete profile coverage, ledger totals, exports, and employee CRUD remain. |
| Sales & Invoices | IN PROGRESS | API-backed invoice creation, server calculations, approval, stock issue, and ledger posting exist and pass isolated commerce integration. Invoice list/create/detail pages call APIs. Remaining: rejection/reversal, order conversion, PDF, and browser acceptance. |
| Receive Payments | IN PROGRESS | API-backed payment create/approve/reject, allocations, and cheque clearance pass isolated commerce integration; register and creation pages call APIs. Remaining: receipt/PDF and reversal UX, browser acceptance. |
| Outstanding Balances | IN PROGRESS | Authorized balances derive from posted invoices and eligible payment/return credits; frontend reads API. No aging date model exists, so aging buckets are intentionally not fabricated. |
| Account Ledger | IN PROGRESS | Append-only subledger posts invoice, payment and return effects; ledger page reads API. Remaining: statement PDF/export and browser verification. |
| Sales Returns | IN PROGRESS | Paginated, authorization-scoped API list and frontend register, submission form and approval action are connected. Approval posts credit and optional restock once; integration verifies listing and financial/stock effects. Remaining: rejection route, credit note PDF, multi-item form and browser acceptance. |
| Products & SKU | IN PROGRESS | Tenant-scoped product, SKU, category, brand, unit, tax, and price APIs and a live catalogue component exist. Several product screens still contain unused prototype implementations; full master editing, price history/overlap handling, tax UI, imports/exports, and restart-persistence browser acceptance remain. |
| Inventory | IN PROGRESS | Additive `0005_commerce_inventory` provides warehouse, SKU/batch balances and immutable movement records. Opening stock, approved invoice issue, return restock, insufficient-stock rollback, and restart persistence pass isolated integration. `/inventory` reads balances/movements and submits opening stock; `/warehouses` reads API data and supports warehouse creation. Remaining: inward/adjustment/damaged stock, transfers, low-stock rules, editing/deactivation, prototype subpages, browser testing. |
| Employees | IN PROGRESS | User, role, and employee-profile foundations exist. Employee CRUD, targets, assignments, performance APIs, and employee-scoped integration tests remain. |
| Reports | NOT STARTED | Report screens are not backed by eligible database transactions or protected exports. |
| WhatsApp | NOT STARTED | The current experience is a prototype. Implement user-initiated message preparation and communication history only; do not auto-send. |
| Settings | IN PROGRESS | Authentication, user, role, permission and audit APIs exist; commerce configuration model/API is used by the workflow. Settings pages are not fully connected; tax and approval-policy management remain. |
| User Guide | NOT STARTED | Existing guidance needs searchable, implementation-accurate instructions for all 14 active modules. |

## Shared platform

- Authentication, sessions, MFA, roles/permissions, audit logging, and tenant context were implemented in earlier work. This is not a claim that every requested security acceptance test has passed.
- The active sidebar already contains the requested 14 modules. Excluded business areas are not being added to active navigation or deleted from the repository/database.
- PostgreSQL is not reset by this work. Use additive reviewed migrations only; run database acceptance tests against a newly named isolated test database and retain it for inspection.
- Do not apply a development-database migration without first taking and verifying a backup.
- Business screens outside the live product catalogue continue to use prototype data. They must not be presented as production-backed.

## Current work batch

- Completed: additive `0005_commerce_inventory` models and tenant-scoped APIs for company commerce settings, warehouses, opening stock, invoices, payments, returns, outstanding balances, customer ledger, and stock movements. Invoice/payment/return posting is transactional and idempotent; ledger and stock movement history is immutable. Only isolated test databases were migrated.
- Completed: invoice, payment, outstanding, ledger, returns, inventory and warehouse pages now call the commerce API for their described workflows. Main inventory page shows live balances and paged movements and records opening stock; warehouse page supports creation and shows API-backed stock balances. Returns page lists persisted returns, submits a return against an approved invoice and exposes approval actions subject to backend permissions.
- Validation for this batch: backend build and Prisma validation passed; `npm run test:commerce` passed against newly created, retained database `msr_test_commerce_1798447689955`, including the returns-list API response. Frontend typecheck, lint and production build passed. Existing warnings: dashboard unnecessary React hook dependency and Next.js multiple-lockfile workspace-root inference.
- Still incomplete: dealer pages remain disconnected from party APIs; employee CRUD, assignment/territory enforcement, targets and performance are incomplete; inventory subpages and advanced inventory operations, company settings UI, database-backed dashboard/reports, PDFs/Excel, and the full browser acceptance workflow remain open. Return rejection and multi-item submission are also incomplete. The 30-step user acceptance sequence has not been completed.
- Completed repository review and refreshed the code graph on 28 December 2026.
- Completed this batch: product search, kind/status filters, and pagination now run in the tenant-scoped product API; the live catalogue uses debounced server search and page controls instead of filtering a fixed first-100 result set. The isolated product integration test now exercises search, filters, pagination, tenant isolation, and invalid filter rejection.
- Completed this batch: added the additive `0004_party_master` migration and tenant-scoped dealer create/update/search APIs. The isolated product/dealer integration verifies persisted create, search pagination, assignment enforcement, duplicate GSTIN rejection, cross-company isolation, optimistic updates, and hierarchy cycle protection. Search pagination explicitly transforms URL query parameters to numbers before validation.
- Next: connect the dealer form and directory to the persistent API, implement employee CRUD and backend assignment scopes, then finish returns UI/remaining inventory operations and proceed with dashboard, reports, documents, and browser acceptance.
- Validation for this batch: backend build passed; all 15 backend unit tests passed; combined product/dealer API integration passed against newly created and retained database `msr_test_products_1798441883195`; frontend typecheck and lint passed. Lint retains one unrelated `reportOpen` dependency warning in `dashboard/page.tsx`; frontend browser persistence workflow remains open.
- Final acceptance remains open: the full 30-step fictional-company workflow, all employee-isolation checks, isolated PostgreSQL restart-persistence test, browser workflow, PDF/Excel validation, full builds, and regression tests have not been run for the complete scope.

## Known limits and confirmation points

- Product tax records require authorized CA verification; example GST rates are not production tax advice.
- The request proposes approved invoicing as the stock issue event because dispatch is excluded. Treat this as an implementation assumption until the business confirms it.
- Password-reset email delivery and private production document storage require deployment configuration and are not claimed as operational.
- No paid service, external deployment, database reset, or GitHub push is part of this work.
