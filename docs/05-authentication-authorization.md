# Phase 2 — Authentication and Authorization

## Authentication

The NestJS API under `MSR-Aroma-Backend/backend` is the authentication authority.
Login accepts a work email or mobile number and password. Successful login returns
a short-lived bearer access token and sets a rotating, HttpOnly refresh cookie.
The Next.js client keeps the access token in memory only and refreshes once after an
expired-token response. The browser refresh/logout requests require the configured
origin and CSRF header.

Passwords are stored using Argon2id. Existing scrypt hashes are verified and
upgraded on successful login. `SUPER_ADMIN`, `ADMIN`, and `CA` must complete TOTP
MFA before a session can be created. Recovery codes are single-use and stored as
digests. New accounts receive a random temporary password and are restricted to
the change-password screen until it is changed.

## Access control

The canonical database roles are `SUPER_ADMIN`, `ADMIN`, `GENERAL_MANAGER`,
`SALES_MANAGER`, `SALES_EMPLOYEE`, `ACCOUNTANT`, `PURCHASE_MANAGER`,
`STOCK_MANAGER`, `PRODUCTION_MANAGER`, `CA`, `SUPER_STOCKIST`, `DISTRIBUTOR`,
and `RETAILER`. API permissions are resource/action records; authorization is
deny-by-default. Company IDs and actor IDs are taken from the verified access
session, never from client-supplied tenant parameters.

Authenticated requests run in a transaction with transaction-local
`app.company_id` and `app.user_id` PostgreSQL settings. RLS protects `Party`,
`UserCustomerAssignment`, `UserTerritoryAssignment`, `EmployeeProfile`, and
`AuditLog`. Other user/session/authentication operations also apply explicit
company, user, and session checks in their services. Audit records are append-only
at the database layer.

## API surface

- `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`
- `/auth/me`, `/auth/sessions`, `/auth/sessions/:id`
- `/auth/mfa/setup`, `/auth/mfa/enable`, `/auth/mfa/verify`, `/auth/mfa/recovery`
- `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password`
- `/users` and user activation, deactivation, role, permission override, password
  reset, and session-revocation routes
- `/roles`, `/roles/:id/permissions`, `/permissions`
- `/audit-logs`

The Next.js login supports MFA enrollment/challenge and recovery codes. User
management, role/permission review, active sessions, and audit history use these
APIs. The backend remains the authority; hidden navigation is not a security
boundary.

## Local setup and verification

Run `npm run setup` from the backend directory. It takes a backup before applying
the additive migration, keeps the existing database and `.env` values, and
provisions a non-superuser `msr_app` role for the running API. Migrations and
development seeding run with the local bootstrap database account. Never use the
development compose credentials or seed accounts in production.

Run `npm test`, `npm run build`, and `npx prisma validate` in the backend, and
`npm run typecheck`, `npm run lint`, and `npm run build` in `frontend`.

## Current prototype boundary

Password-reset email delivery is not configured. Local development returns a
one-time reset token in the API response; production intentionally returns a
generic response until a recovery channel is configured. ERP operational modules
and their sales, inventory, finance, HR, and GST records remain frontend prototype
data and are not backed by the new APIs.
