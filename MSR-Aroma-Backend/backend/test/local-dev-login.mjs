import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
import { createRequire } from 'node:module'

process.loadEnvFile('.env')
const require = createRequire(import.meta.url)
const { hashPassword } = require('../dist/core.js')
const name = `msr-auth-isolated-${Date.now()}`
const databasePassword = randomBytes(24).toString('hex')
const initialPassword = `${randomBytes(24).toString('base64url')}aA1!`
let loginPassword = initialPassword
const appPassword = randomBytes(24).toString('hex')
function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`Docker operation failed (${args[0]}).`)
  return result.stdout.trim()
}
let server
let owner
let created = false
try {
  docker(['run', '-d', '--name', name, '-p', '127.0.0.1::5432', '-e', 'POSTGRES_USER=msr', '-e', `POSTGRES_PASSWORD=${databasePassword}`, '-e', 'POSTGRES_DB=msr_dev', 'postgres:16-alpine'])
  created = true
  for (let i = 0; i < 100; i++) {
    const ready = spawnSync('docker', ['exec', name, 'pg_isready', '-U', 'msr', '-d', 'msr_dev'])
    if (ready.status === 0) break
    if (i === 99) throw new Error('Isolated database did not become ready.')
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  const port = docker(['port', name, '5432/tcp']).split(':').pop()
  assert.match(port, /^\d+$/)
  const ownerUrl = `postgresql://msr:${databasePassword}@127.0.0.1:${port}/msr_dev`
  const migration = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: ownerUrl }, encoding: 'utf8' })
  if (migration.status !== 0) throw new Error('Isolated migrations failed.')
  owner = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  await owner.company.create({ data: { id: 'demo', name: 'Synthetic isolated test' } })
  const passwordHash = await hashPassword(loginPassword)
  await owner.user.createMany({ data: [
    { companyId: 'demo', email: 'super_admin@msr.test', name: 'Synthetic Super Admin', role: 'SUPER_ADMIN', passwordHash },
    { companyId: 'demo', email: 'not-synthetic@example.test', name: 'Other Super Admin', role: 'SUPER_ADMIN', passwordHash },
    { companyId: 'demo', email: 'sales1@msr.test', name: 'Synthetic Sales', role: 'SALES_EMPLOYEE', passwordHash },
  ] })
  docker(['exec', name, 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'msr', '-d', 'msr_dev', '-c', `CREATE ROLE local_test_app LOGIN PASSWORD '${appPassword}' NOSUPERUSER; GRANT USAGE ON SCHEMA public TO local_test_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO local_test_app;`])
  const appEnv = { ...process.env, NODE_ENV: 'development', DATABASE_URL: `postgresql://local_test_app:${appPassword}@127.0.0.1:${port}/msr_dev`, ALLOW_LOCAL_DEV_SHORT_PASSWORDS: 'true', INTEGRATION_TEST_MODE: 'true', FRONTEND_ORIGIN: 'http://localhost:3000', PORT: '4103' }
  // Prisma may load missing values from the workspace .env at startup. An
  // explicit empty value prevents the local bootstrap from replacing the
  // isolated database URL with the existing development database.
  appEnv.APP_DB_PASSWORD = ''
  delete appEnv.APP_ENV
  server = spawn(process.execPath, ['dist/main.js'], { env: appEnv, stdio: 'ignore' })
  const base = 'http://127.0.0.1:4103/api/v1'
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`${base}/health`)).ok) break } catch {}
    if (i === 79) throw new Error('Isolated API did not become healthy.')
    await new Promise((resolve) => setTimeout(resolve, 125))
  }
  const accounts = await fetch(`${base}/auth/development-accounts`)
  assert.equal(accounts.status, 200)
  assert.equal((await accounts.json()).length, 13)
  async function login(email, password) {
    return fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' }, body: JSON.stringify({ email, password, rememberMe: true }) })
  }
  const other = await login('not-synthetic@example.test', loginPassword)
  assert.equal(other.status, 200, 'Privileged login should return an authenticated session directly without MFA')
  const otherBody = await other.json()
  assert.ok(otherBody.accessToken)
  assert.equal(otherBody.mfaRequired, undefined)
  assert.equal(await owner.loginAttempt.count({ where: { email: 'not-synthetic@example.test', succeeded: true } }), 1, 'API must use the isolated database')
  assert.equal((await login('super_admin@msr.test', 'wrong-password')).status, 401)
  const response = await login('super_admin@msr.test', loginPassword)
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.equal(data.user.role, 'SUPER_ADMIN')
  assert.ok(data.accessToken)
  const cookie = response.headers.getSetCookie()[0]
  assert.match(cookie, /HttpOnly/i)
  const profile = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${data.accessToken}` } })
  assert.equal(profile.status, 200)
  const refreshed = await fetch(`${base}/auth/refresh`, { method: 'POST', headers: { Origin: 'http://localhost:3000', 'X-CSRF-Protection': '1', Cookie: cookie.split(';')[0] } })
  assert.equal(refreshed.status, 200)
  const refreshedBody = await refreshed.json()
  const rotated = refreshed.headers.getSetCookie()[0]
  assert.notEqual(cookie.split(';')[0], rotated.split(';')[0])
  assert.equal((await fetch(`${base}/auth/logout`, { method: 'POST', headers: { Origin: 'http://localhost:3000', 'X-CSRF-Protection': '1', Cookie: rotated.split(';')[0] } })).status, 204)
  assert.equal((await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${refreshedBody.accessToken}` } })).status, 401)
  const beforeChange = await (await login('super_admin@msr.test', loginPassword)).json()
  const headers = { Authorization: `Bearer ${beforeChange.accessToken}`, 'Content-Type': 'application/json' }
  const policy = await fetch(`${base}/auth/password-policy`, { headers })
  assert.equal((await policy.json()).minLength, 6)
  const tooShort = await fetch(`${base}/auth/change-password`, { method: 'POST', headers, body: JSON.stringify({ currentPassword: loginPassword, newPassword: 'abcde' }) })
  assert.equal(tooShort.status, 400)
  const shortPassword = randomBytes(3).toString('hex')
  const changed = await fetch(`${base}/auth/change-password`, { method: 'POST', headers, body: JSON.stringify({ currentPassword: loginPassword, newPassword: shortPassword }) })
  assert.equal(changed.status, 200)
  loginPassword = shortPassword
  const relogin = await login('super_admin@msr.test', loginPassword)
  assert.ok((await relogin.json()).accessToken)
  for (const mode of ['staging', 'production']) {
    await new Promise((resolve) => { server.once('exit', resolve); server.kill() })
    server = spawn(process.execPath, ['dist/main.js'], { env: { ...appEnv, NODE_ENV: mode }, stdio: 'ignore' })
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw new Error(`${mode} test server exited unexpectedly.`)
      try { if ((await fetch(`${base}/health`)).ok) break } catch {}
      if (i === 79) throw new Error(`${mode} test server did not become healthy.`)
      await new Promise((resolve) => setTimeout(resolve, 125))
    }
    assert.equal((await fetch(`${base}/auth/development-accounts`)).status, 404)
    const privileged = await login('super_admin@msr.test', loginPassword)
    assert.equal(privileged.status, 200)
    const privilegedBody = await privileged.json()
    assert.ok(privilegedBody.accessToken, `${mode} must authenticate super_admin directly with password`)
    assert.equal(privilegedBody.mfaRequired, undefined)
    const salesResponse = await login('sales1@msr.test', initialPassword)
    const sales = await salesResponse.json()
    assert.ok(sales.accessToken)
    const salesHeaders = { Authorization: `Bearer ${sales.accessToken}`, 'Content-Type': 'application/json' }
    const normalPolicy = await fetch(`${base}/auth/password-policy`, { headers: salesHeaders })
    assert.equal((await normalPolicy.json()).minLength, 12)
    const rejected = await fetch(`${base}/auth/change-password`, { method: 'POST', headers: salesHeaders, body: JSON.stringify({ currentPassword: initialPassword, newPassword: 'abc123' }) })
    assert.equal(rejected.status, 400, `${mode} must reject a short password`)
  }
  console.log(`Isolated local-development login, refresh and logout passed; stopped test container ${name} retained.`)
} finally {
  if (server) server.kill()
  if (owner) await owner.$disconnect()
  if (created) docker(['stop', name])
}
