# MSR Aroma command centre

An interactive, responsive ERP interface foundation for MSR Aroma Private Limited. It covers the company dashboard plus functional workspaces for sales, distribution, inventory, production, collections, accounts & GST, purchases, expenses, people, warehouse operations, reports and configurable approvals.

## Run locally

Open [index.html](./index.html) in a modern browser. No build, network dependency, or local server is required. Use the navigation to switch operational workspaces, the `Create new` action to exercise governed workflows, and `⌘ K` / `Ctrl K` for global search.

## Implementation handover

- [Production architecture](docs/architecture.md)
- [PostgreSQL baseline](database/schema.sql)
- [REST API contract](docs/api-contract.md)

The UI data is illustrative. It is deliberately separated from the production database and API design; customer, GST, payment and stock data must only be handled by the backend outlined in the linked documents.
