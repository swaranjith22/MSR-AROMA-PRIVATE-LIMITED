# MSR AROMA ERP implementation audit

**Audit date:** 28 December 2026
**Result:** The repository is still not a complete database-backed ERP. Authentication/RBAC, product catalogue, dealer APIs, and a subset of order-to-cash and inventory workflows now have persistent backend foundations. Several modules and operational actions remain prototype-backed; this report distinguishes implemented and tested paths from incomplete work.

The implementation update added the additive `0005_commerce_inventory` migration and connected selected finance, returns, inventory, and warehouse pages to APIs. Validation ran against newly named isolated PostgreSQL databases; no existing application database was migrated, reset, or edited. Integration databases are retained for inspection.

## Module-by-module status

| Module | Frontend | Backend | Database | Integration | Tests | Remaining Work |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard | Still prototype-backed; no database-derived metrics | No dashboard controller/service | Commerce transaction models now exist, but dashboard queries do not use them | None | Production build passes; no dashboard data/reconciliation test | Implement authorized database aggregates, date filters, and reconciliation against posted transactions |
| Dealers | Directory, details, and wizard still use mock store; not connected to party API | Tenant-scoped list/detail/search/create/update, assignment checks, cycle guard, audit, optimistic versioning | `Party` and indexes/constraints in additive `0004_party_master` | API persistence and tenant/assignment isolation pass in isolated PostgreSQL test | Covered by `test:products`; no browser persistence test | Connect directory/forms/status changes to API; complete all profile fields, export and ledger integration |
| Sales & Invoices | Invoice list, creation, detail and approval actions call commerce APIs; legacy order flows remain prototypes | Invoice create/read/approval service; server-side pricing, discount and tax calculation; atomic stock issue and ledger debit | Invoice, item, approval, stock and ledger models in additive `0005` | Isolated PostgreSQL workflow passed; browser workflow not run | Commerce integration verifies ₹1,018.50 example, stock issue, ledger and duplicate approval guard | Invoice rejection/reversal, order conversion, PDF download, and full browser acceptance remain |
| Receive Payments | Payment creation and approval register call commerce APIs; receipt/download UI remains incomplete | Payment create/approve/reject, allocation, and cheque-clearance paths with idempotent posting | Payment/allocation/approval/ledger models in `0005` | Pending, approved, rejected and cleared flows pass isolated integration | Commerce integration verifies pending payment leaves balance unchanged and approved ₹500 payment reduces it | Receipt PDF, reversal workflow, and full browser workflow remain |
| Outstanding Balances | Reads authorized balances from API; no fabricated aging buckets | Outstanding service derives from posted invoices and eligible payment/return credits | Invoice/payment/return/ledger models in `0005` | Reconciled in isolated commerce workflow | Integration verifies ₹1,018.50 before payment and ₹518.50 after approval | Aging dates/buckets are not modeled; browser and broader reconciliation tests remain |
| Account Ledger | Reads customer ledger from API | Append-only customer subledger with invoice/payment/return effects | Ledger entries in `0005`; migration enforces immutable history | Invoice, payment, return ledger effects pass isolated integration | Commerce integration checks ledger effects; no statement PDF test | Statement export/PDF and browser validation remain |
| Sales Returns | Register, submit form and approval action call APIs; one return item per submission; latest 100 approved invoices are offered | Scoped, paginated list; create and approval service posts credit once and optionally restocks | Return/approval/ledger/stock models in `0005` | Return listing, credit and restock verified in isolated integration | Commerce integration checks list response and approved return effects; no browser test | Rejection endpoint, credit note PDF, multi-line return entry, and complete browser flow remain |
| Products & SKU | `/products`, `/products/skus`, and `/products/pricing` render the live API catalogue; other legacy prototype code remains | Tenant-scoped product, SKU, master-data, tax and pricing APIs | Product/category/brand/unit/SKU/tax/price-list/history models; additive migrations | Create/read/update, filtering, paging, pricing, tenant isolation and invalid-input checks pass against isolated PostgreSQL | `test:products` passes; browser refresh was not exercised | Finish master/tax/price-history UI and validate the browser refresh flow against an authenticated persistent session |
| Inventory | `/inventory` reads API stock balances and paged movements and supports API-backed opening stock; `/warehouses` reads and creates warehouse records and displays balances; inventory subpages/transfers remain prototypes | Tenant-scoped warehouse, opening-stock, stock-balance and movement APIs; invoice issue and approved return restock run transactionally | Warehouse, batch balance, stock movement and invoice/return relations in `0005`; movement history is immutable | Opening stock, invoice issue, return restock, insufficient-stock rollback and persistence verified in isolated integration | Commerce integration passes; no browser inventory test | Inward/adjustment/damaged stock, batch and low-stock workflows, transfers, editing/deactivation, and complete inventory subpages remain |
| Employees | Directory/profile still use mock records; visibility is now role-filtered in the UI | User account APIs exist; no employee-specific controller/service or server-side employee assignment API | `User` and basic `EmployeeProfile` exist; no targets/attendance/payroll models | No employee database integration | UI visibility helper tests pass; not a server authorization test | Persist employee profile/targets and implement server-side self/team/assignment scopes. Client-side filtering alone is not a security boundary |
| Reports | Report buttons display “prepared” toasts; not backed by report data | No report controller/service | No reporting/transaction facts for these reports | None | No report/export test | Build authorized reports from posted database records and verify generated exports |
| WhatsApp | Demo templates/contact preview; no external messages sent | No messaging/history API | No communication-history model | None | No message preparation or history test | Implement user-initiated message preparation and persistent history; keep sends manual |
| Settings | User/role/permission areas partly connected; company/tax/approval/configuration pages remain prototypes | Auth/RBAC/audit APIs plus commerce settings and warehouse endpoints | Company settings and commerce configuration models in migrations | Relevant commerce settings used in isolated workflow; settings-page integration not tested | Commerce test passes; settings UI not tested | Connect settings forms, tax rules and approval policy management to APIs |
| User Guide | Static prototype cards; no search or implementation-accurate walkthroughs | No guide API (not required for static help) | No guide model | None | No guide test | Write searchable, accurate instructions for the actual supported flows and limitations |

## Requested outcomes: verification

| Check | Verified result |
| --- | --- |
| Real login | Login, refresh rotation, MFA, password reset/change, and role/tenant authorization passed through the API against synthetic users in an isolated PostgreSQL database. No live-company credentials were used. |
| Products survive refresh | Product create followed by API reads/pagination passed against PostgreSQL. A browser refresh/re-login workflow was not run; the UI calls the persistent API on load. |
| Dealers survive refresh | Dealer create/update/search persisted and passed in the isolated API integration. The current dealer UI is not connected to that API, so UI-level persistence is **not verified**. |
| Invoice/outstanding calculations | Isolated integration verified a ₹1,018.50 approved invoice (20 × ₹50, 3% discount, illustrative 5% GST), stock 100→80, and matching outstanding. |
| Pending versus approved payments | Isolated integration verified a pending payment does not reduce outstanding and approval of ₹500 reduces it to ₹518.50; rejected and cheque-clearance paths also pass. |
| Inventory updates | Isolated integration verified opening stock, invoice issue, approved return restock, insufficient-stock rollback, and persistence after API restart. Main inventory and warehouse pages now use API data; browser workflow not run. |
| Employee assignment isolation | UI now hides records outside the viewer's role scope; focused tests pass. **Server-side employee isolation is not implemented.** |
| Database-backed dashboard | **Not implemented:** the dashboard uses a synchronous frontend service/store. |
| PDF/Excel downloads | Some client-side utilities exist, but the Reports and Ledger actions are toast-only. No end-to-end, database-backed download was verified. |
| Duplicate transaction posting | Commerce integration verified duplicate invoice/payment/return approval protections; order conversion is still prototype-backed and unverified. |

## Validation performed

- Latest backend `npm run build`: passed (Prisma Client generation and TypeScript build).
- Latest `npx prisma validate`: passed.
- Latest `npm run test:commerce`: passed against retained isolated database `msr_test_commerce_1798447689955`; exercised invoice calculations, approvals, payment states, ledger, return list/create/approval, stock, insufficient-stock rollback, access denial, immutability and restart persistence.
- Prior backend `npm test` (15 tests), `npm run test:integration`, and `npm run test:products` passed in earlier isolated runs; they were not rerun in this implementation batch.
- Frontend `node --test test/*.test.mjs`: 6 passed, including employee visibility cases.
- Latest frontend `npm run typecheck`: passed.
- Latest frontend `npm run lint`: passed with the existing unnecessary `reportOpen` dependency warning in `src/app/dashboard/page.tsx`.
- Latest frontend `npm run build`: passed; all 123 static pages generated. Next.js reports multiple lockfiles/workspace-root inference.
- Browser smoke check: production `/login` returned HTTP 200 and rendered; submitting empty credentials displayed both required-field errors. No Playwright/browser test suite is configured, and browser login with a live account was not attempted.
- API health returned `{"status":"ok"}` after restart.

## Data safety and fixes made during audit

- The auth integration test previously dropped and recreated a fixed `msr_test_auth` database. It now creates a uniquely named database and never drops/reuses it. The passing run retained `msr_test_auth_1798445728719`; the product test retained `msr_test_products_1798445740007`.
- Employee directory/profile UI previously exposed all mock employee records to sales employees and partner roles, and exposed salaries to most roles. The UI now limits sales employees to their own record, sales managers to direct reports, partner roles to no employee records, and salary visibility to executive roles. This is a presentation safeguard only; backend employee authorization is still required.
- No destructive `DROP`, `TRUNCATE`, or `DELETE` statements were found in the reviewed Prisma migrations. No development/application database migration was applied.

## Overall disposition

Do not mark the ERP complete. Verified transaction APIs now support selected invoice, payment, ledger, return and inventory workflows, but browser acceptance has not been run and numerous screens remain prototypes. Highest-priority remaining work includes dealer UI/API integration, employee persistence and server-side assignment scopes, remaining inventory operations, real dashboard/reports/documents, and the full browser acceptance sequence.
