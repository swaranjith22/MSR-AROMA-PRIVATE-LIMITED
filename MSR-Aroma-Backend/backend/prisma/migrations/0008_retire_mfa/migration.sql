-- Retire MFA enrollment secrets, recovery codes, and per-session MFA flags
-- non-destructively without touching User, Session, RefreshToken, or AuditLog rows.

DROP TABLE IF EXISTS "MfaRecoveryCode";
DROP TABLE IF EXISTS "MfaConfiguration";
ALTER TABLE "Session" DROP COLUMN IF EXISTS "mfaVerified";
