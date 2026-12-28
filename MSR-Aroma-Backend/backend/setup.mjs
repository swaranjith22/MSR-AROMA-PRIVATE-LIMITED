import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const envPath = '.env'
if (!existsSync(envPath)) {
  const key = randomBytes(24).toString('hex')
  writeFileSync(envPath, `POSTGRES_PASSWORD=${key}\nDATABASE_URL=postgresql://msr:${key}@127.0.0.1:55432/msr_dev\n`, { flag: 'wx', mode: 0o600 })
}
let configured = readFileSync(envPath, 'utf8')
const missing = []
for (const [name, value] of [
  ['JWT_SECRET', randomBytes(48).toString('hex')],
  ['MFA_ENCRYPTION_KEY', randomBytes(48).toString('hex')],
  ['NODE_ENV', 'development'],
  ['EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS', 'false'],
  ['PORT', '4000'],
  ['FRONTEND_ORIGIN', 'http://127.0.0.1:3000,http://localhost:3000'],
  ['REFRESH_TOKEN_DAYS', '7'],
  ['REMEMBER_ME_REFRESH_DAYS', '30'],
  ['APP_DB_PASSWORD', randomBytes(32).toString('hex')],
]) {
  if (!new RegExp(`^${name}=`, 'm').test(configured)) {
    missing.push(`${name}=${value}`)
    configured += `${name}=${value}\n`
  }
}
if (missing.length) appendFileSync(envPath, `${configured.endsWith('\n') ? '' : '\n'}${missing.join('\n')}\n`, { mode: 0o600 })
process.loadEnvFile(envPath)
if (!/^postgresql:\/\/msr:[a-f0-9]{48}@127\.0\.0\.1:55432\/msr_dev$/.test(process.env.DATABASE_URL ?? '')) throw Error('Local development DB only')
if (!/^[a-f0-9]{64}$/.test(process.env.APP_DB_PASSWORD ?? '')) throw Error('Application database password is invalid')
const run = (cmd,...args) => execFileSync(cmd,args,{stdio:'inherit'})
run('docker','compose','up','-d','--wait','db')
const backupDir = 'backups'
mkdirSync(backupDir, { recursive: true })
const backupFile = `${backupDir}/pre-migration-${new Date().toISOString().replaceAll(':', '-')}.dump`
const backup = execFileSync('docker', ['compose', 'exec', '-T', 'db', 'pg_dump', '-U', 'msr', '-d', 'msr_dev', '-Fc'], { maxBuffer: 256 * 1024 * 1024 })
writeFileSync(backupFile, backup, { flag: 'wx', mode: 0o600 })
const hasUserTable = execFileSync('docker', [
  'compose', 'exec', '-T', 'db', 'psql', '-U', 'msr', '-d', 'msr_dev', '-tAc',
  `SELECT to_regclass('public."User"') IS NOT NULL`,
], { encoding: 'utf8' }).trim() === 't'
if (hasUserTable) {
  const hasMigrationTable = execFileSync('docker', [
    'compose', 'exec', '-T', 'db', 'psql', '-U', 'msr', '-d', 'msr_dev', '-tAc',
    `SELECT to_regclass('public._prisma_migrations') IS NOT NULL`,
  ], { encoding: 'utf8' }).trim() === 't'
  const baselineApplied = hasMigrationTable && execFileSync('docker', [
    'compose', 'exec', '-T', 'db', 'psql', '-U', 'msr', '-d', 'msr_dev', '-tAc',
    `SELECT EXISTS (SELECT 1 FROM "_prisma_migrations" WHERE "migration_name" = '0001_baseline' AND "finished_at" IS NOT NULL)`,
  ], { encoding: 'utf8' }).trim() === 't'
  if (!baselineApplied) {
    run(process.execPath, 'node_modules/prisma/build/index.js', 'migrate', 'resolve', '--applied', '0001_baseline')
  }
}
run(process.execPath,'node_modules/prisma/build/index.js','migrate','deploy')
const appPassword = process.env.APP_DB_PASSWORD
const provisionSql = `
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'msr_app') THEN
    EXECUTE format('ALTER ROLE msr_app LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT', '${appPassword}');
  ELSE
    EXECUTE format('CREATE ROLE msr_app LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT', '${appPassword}');
  END IF;
END
$$;
GRANT CONNECT ON DATABASE msr_dev TO msr_app;
GRANT USAGE ON SCHEMA public TO msr_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO msr_app;
ALTER DEFAULT PRIVILEGES FOR ROLE msr IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO msr_app;
`
execFileSync('docker', [
  'compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1',
  '-U', 'msr', '-d', 'msr_dev', '-c', provisionSql,
], { stdio: 'inherit' })
run(process.execPath,process.env.npm_execpath,'run','build')
run(process.execPath,'dist/seed.js')
