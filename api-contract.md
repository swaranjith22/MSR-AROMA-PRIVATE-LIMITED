# API contract outline

Base path: `/api/v1`. All calls require TLS and a bearer token except authentication. The backend reads the company and user identity from the verified token; callers cannot choose their tenant through a request parameter.

| Area | Endpoints | Key server-side rule |
|---|---|---|
| Identity | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me` | MFA for Super Admin/Admin/CA; revoke refresh token on logout |
| Users & access | `/users`, `/roles`, `/scopes` | Super Admin alone can grant high-privilege roles |
| Parties | `/parties`, `/territories`, `/price-lists` | Scope check before every read and write |
| Sales | `/sales-orders`, `/invoices`, `/credit-notes`, `/returns` | Server calculates price, GST and credit availability |
| Collections | `/payments`, `/payments/{id}/approve`, `/customer-ledger` | Only approved allocations reduce outstanding |
| Inventory | `/warehouses`, `/stock`, `/stock-transfers`, `/stock-adjustments` | Stock is derived from ledger, never client-submitted balance |
| Production | `/boms`, `/production-batches`, `/quality-checks` | BOM consumption and batch cost are calculated server-side |
| Purchases | `/suppliers`, `/purchase-orders`, `/purchase-invoices` | Goods receipt posts inventory atomically |
| Finance | `/journals`, `/bank-reconciliation`, `/financial-reports` | Posted journals must balance and cannot be edited |
| GST / CA | `/gst/returns`, `/gst/gstr-2b/import`, `/gst/reconcile`, `/gst/filings` | CA can access approved GST artifacts only |
| Workflow | `/approvals`, `/approvals/{id}/approve`, `/approvals/{id}/reject` | approval policy evaluated by backend |
| Files | `POST /uploads/presign`, `POST /attachments` | private object key and signed, short-lived download URLs |

Every mutation returns `requestId`, `entityId`, `status` and current `version`. Send `Idempotency-Key` for invoice, payment, stock and journal creation. Use optimistic locking with `If-Match` / entity version for drafts.
