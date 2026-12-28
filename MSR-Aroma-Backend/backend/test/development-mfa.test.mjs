import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { DEVELOPMENT_ACCOUNTS, localDevelopmentMfaOptional } = require('../dist/modules/auth/development-accounts.js')
const { AuthService } = require('../dist/modules/auth/auth.service.js')
const { hashPassword } = require('../dist/core.js')
const founder = { companyId: 'demo', email: 'super_admin@msr.test', role: 'SUPER_ADMIN' }

test('local MFA option requires explicit opt-in and only the 13 synthetic accounts', () => {
  const keys = ['NODE_ENV', 'APP_ENV', 'DATABASE_URL', 'ALLOW_LOCAL_DEV_MFA_OPTIONAL']
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]))
  try {
    process.env.NODE_ENV = 'development'
    delete process.env.APP_ENV
    process.env.DATABASE_URL = 'postgresql://user:pass@127.0.0.1:55432/msr_dev'
    delete process.env.ALLOW_LOCAL_DEV_MFA_OPTIONAL
    assert.equal(localDevelopmentMfaOptional(founder), false)
    process.env.ALLOW_LOCAL_DEV_MFA_OPTIONAL = 'true'
    assert.equal(DEVELOPMENT_ACCOUNTS.length, 13)
    for (const account of DEVELOPMENT_ACCOUNTS) assert.equal(localDevelopmentMfaOptional({ ...account, companyId: 'demo' }), true)
    assert.equal(localDevelopmentMfaOptional({ ...founder, email: 'other@msr.test' }), false)
    assert.equal(localDevelopmentMfaOptional({ ...founder, companyId: 'other' }), false)
    assert.equal(localDevelopmentMfaOptional({ ...founder, role: 'ADMIN' }), false)
    process.env.APP_ENV = 'staging'
    assert.equal(localDevelopmentMfaOptional(founder), false)
    delete process.env.APP_ENV
    for (const mode of ['production', 'staging', 'test']) {
      process.env.NODE_ENV = mode
      assert.equal(localDevelopmentMfaOptional(founder), false)
    }
    process.env.NODE_ENV = 'development'
    for (const url of ['postgresql://user:pass@db.example/msr_dev', 'postgresql://user:pass@localhost/msr_test_auth']) {
      process.env.DATABASE_URL = url
      assert.equal(localDevelopmentMfaOptional(founder), false)
    }
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  }
})

test('local founder password creates a non-MFA session only while the option is enabled', async () => {
  const keys = ['NODE_ENV', 'APP_ENV', 'DATABASE_URL', 'ALLOW_LOCAL_DEV_MFA_OPTIONAL']
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]))
  try {
    process.env.NODE_ENV = 'development'; delete process.env.APP_ENV
    process.env.DATABASE_URL = 'postgresql://user:pass@127.0.0.1:55432/msr_dev'
    process.env.ALLOW_LOCAL_DEV_MFA_OPTIONAL = 'true'
    const user = { ...founder, id: 'test-user', active: true, deactivatedAt: null, lockedUntil: null, passwordHash: await hashPassword('Synthetic-password-456!'), mfaConfiguration: { enabledAt: new Date() } }
    const audits = []
    let session
    const tx = {
      user: { update: async () => ({ failedLoginAttempts: 1 }) },
      loginAttempt: { create: async () => ({}) },
      session: { create: async ({ data }) => { session = data; return data } },
      refreshToken: { create: async () => ({}) },
      auditLog: { create: async ({ data }) => { audits.push(data.action) } },
      $executeRaw: async () => 1,
    }
    const db = {
      loginAttempt: { count: async () => 0 },
      user: { findMany: async () => [user] },
      session: { findUnique: async () => ({ ...session, user }) },
      $transaction: async (callback) => callback(tx),
    }
    const tokens = { sign: () => 'test-access-token', verify: () => ({ typ: 'access', sid: session.digest, companyId: 'demo' }) }
    const auth = new AuthService(db, tokens)
    const result = await auth.login({ email: founder.email, password: 'Synthetic-password-456!' }, { headers: {} })
    assert.ok(result.response.accessToken)
    assert.equal(session.mfaVerified, false)
    assert.ok(audits.includes('MFA_SKIPPED_LOCAL_DEVELOPMENT'))
    assert.equal((await auth.authenticateAccessToken('test')).email, founder.email)
    process.env.ALLOW_LOCAL_DEV_MFA_OPTIONAL = 'false'
    await assert.rejects(auth.authenticateAccessToken('test'))
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  }
})
