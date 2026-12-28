# MSR Aroma API

Local development uses Node 24, Docker Desktop, and PostgreSQL 16. From this directory:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run setup
npm.cmd start
```

`setup` preserves existing `.env` values, creates any missing local secrets, takes a
database backup, applies the baseline/additive Prisma migrations, provisions a
non-superuser `msr_app` database role, builds the API, and idempotently seeds the
13 development roles. It does not reset the database. Seed passwords are printed
only when accounts are first created; save them securely. Use synthetic data only.

The API listens on `http://127.0.0.1:4000/api/v1`; health is available at
`/health`, and local Swagger docs at `/api/docs`. The Next.js client defaults to
`http://127.0.0.1:4000/api/v1`; set `NEXT_PUBLIC_API_URL` when using a different
local origin. The frontend runs separately from `frontend` with `npm run dev`.

Access tokens are short-lived and held in frontend memory. Rotating refresh tokens
are stored in an HttpOnly cookie. The browser client restores sessions, signs out,
supports TOTP setup/verification and single-use recovery codes, and exposes session,
user, role/permission, and audit-log APIs. `SUPER_ADMIN`, `ADMIN`, and `CA` require
MFA before receiving a session. New users must change their temporary password.

For local development only, the 13 seeded `@msr.test` accounts in company `demo`
can opt into password-only login for testing by starting the API in PowerShell:

```powershell
$env:ALLOW_LOCAL_DEV_MFA_OPTIONAL = 'true'
$env:ALLOW_LOCAL_DEV_SHORT_PASSWORDS = 'true'
npm.cmd start
```

This is disabled by default. The API additionally requires `NODE_ENV=development`,
an `msr_dev` database on a loopback host, and an exact seeded email/role/company
match. An `APP_ENV` value other than `development` disables the option. It does
not alter enrolled MFA, passwords or production accounts; turning the option off
invalidates access for privileged sessions created without MFA. A password is
still required and password-change requirements still apply. The development
account selector contains email addresses only.

The separate `ALLOW_LOCAL_DEV_SHORT_PASSWORDS` opt-in permits passwords of at
least six characters only for those same local synthetic accounts. With it unset,
and in staging or production, the existing 12-character complexity policy remains
in force. Password recovery continues to use the standard policy.

Tenant context is transaction-local for authenticated API requests. PostgreSQL RLS
is enforced for parties, user customer/territory assignments, employee profiles,
and audit logs. User, session, and authentication lookups additionally use explicit
company/session checks in the services; do not treat the local bootstrap database
superuser as the runtime API account.

Password recovery email delivery is not configured. A response includes a one-time
reset token only when `NODE_ENV=development`, `EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS=true`,
and the database is local `msr_dev` (or a local `msr_test_*` database). Staging and
production responses remain generic. Keep the opt-in disabled by default.

Run `npm run dev:accounts` to verify the 13 seeded development accounts without
printing secrets. Passwords are intentionally never recoverable. If access is
needed, an explicit `npm run dev:accounts -- --reset <email> --confirm` issues one
new terminal-only password for that local account, revokes its sessions, and forces
a password change. Do not run the reset command as part of normal verification.

The operational ERP screens and their sales/inventory/finance datasets remain
prototype data. Authentication and the new user, role, session, and audit pages use
the API; this does not make the operational modules production-backed.

See [Phase 2 authentication and authorization](../../docs/05-authentication-authorization.md)
for endpoint and rollout details.
