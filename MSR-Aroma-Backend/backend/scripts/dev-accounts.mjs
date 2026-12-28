import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import * as argon2 from 'argon2'
import { PrismaClient } from '@prisma/client'

process.loadEnvFile('.env')

const accounts = [
  'super_admin@msr.test', 'admin@msr.test', 'general_manager@msr.test',
  'sales_manager@msr.test', 'sales1@msr.test', 'accountant@msr.test',
  'purchase_manager@msr.test', 'stock_manager@msr.test', 'production_manager@msr.test',
  'ca@msr.test', 'super_stockist@msr.test', 'distributor@msr.test', 'retailer@msr.test',
]
const database = new URL(process.env.DATABASE_URL ?? '')
const isLocalDevelopment = process.env.NODE_ENV === 'development' &&
  ['127.0.0.1', 'localhost', '::1'].includes(database.hostname) && database.pathname === '/msr_dev'
assert.ok(isLocalDevelopment, 'This credential utility is restricted to the configured local msr_dev development database.')

const resetIndex = process.argv.indexOf('--reset')
const resetEmail = resetIndex >= 0 ? process.argv[resetIndex + 1]?.trim().toLowerCase() : undefined
const confirmed = process.argv.includes('--confirm')
const db = new PrismaClient()

try {
  if (!resetEmail) {
    const rows = await db.user.findMany({
      where: { email: { in: accounts } },
      select: { email: true, role: true, active: true, mustChangePassword: true },
      orderBy: { email: 'asc' },
    })
    for (const account of accounts) {
      const row = rows.find((item) => item.email === account)
      console.log(row ? `${row.email}\t${row.role}\t${row.active ? 'active' : 'inactive'}\t${row.mustChangePassword ? 'password change required' : 'password current'}` : `${account}\tMISSING`)
    }
    console.log('\nPasswords are intentionally never listed. To issue one new, one-time local development password:')
    console.log('npm run dev:accounts -- --reset <email> --confirm')
  } else {
    assert.ok(confirmed, 'Refusing to change a password without --confirm.')
    assert.ok(accounts.includes(resetEmail), 'Only the 13 local development accounts may be reset by this utility.')
    const user = await db.user.findFirst({ where: { email: resetEmail, companyId: 'demo' } })
    assert.ok(user, 'Development account not found.')
    const temporaryPassword = randomBytes(24).toString('base64url')
    const passwordHash = await argon2.hash(temporaryPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 })
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { passwordHash, passwordChangedAt: new Date(), mustChangePassword: true } }),
      db.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
      db.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ])
    console.log(`One-time password for ${resetEmail}: ${temporaryPassword}`)
    console.log('It is displayed only in this terminal. Sign in, complete MFA if required, and change it immediately.')
  }
} finally {
  await db.$disconnect()
}
