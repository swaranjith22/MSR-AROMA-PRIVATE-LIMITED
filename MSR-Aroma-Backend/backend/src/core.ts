import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import * as argon2 from 'argon2'
const derive = promisify(scrypt)
export async function hashPassword(password: string) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  })
}
export async function matches(password: string, stored: string) {
  if (stored.startsWith('$argon2id$')) return argon2.verify(stored, password)
  const [salt, hex, ...extra] = stored.split(':')
  if (!salt || !hex || extra.length || !/^[a-f0-9]+$/i.test(hex)) return false
  const key = await derive(password, salt, 64) as Buffer
  const expected = Buffer.from(hex, 'hex')
  return expected.length === key.length && timingSafeEqual(key, expected)
}
export function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
export function randomToken(bytes = 48) {
  return randomBytes(bytes).toString('base64url')
}
export function partyScope(user: {id:string, companyId:string, role:string}) {
  if (user.role !== 'SALES_EMPLOYEE') return null
  return {companyId:user.companyId, assignedTo:user.id}
}
export function credentials(body: unknown) {
  if (!body || typeof body !== 'object') return null
  const { email, password, rememberMe, mfaCode } = body as Record<string,unknown>
  if (typeof email !== 'string' || typeof password !== 'string' ||
      !email.trim() || email.length > 254 || !password || password.length > 256 ||
      (rememberMe !== undefined && typeof rememberMe !== 'boolean') ||
      (mfaCode !== undefined && typeof mfaCode !== 'string')) return null
  return {
    email: email.trim().toLowerCase(),
    password,
    rememberMe: rememberMe === true,
    mfaCode: typeof mfaCode === 'string' ? mfaCode.trim() : undefined,
  }
}

export function loginIdentifierWhere(identifier: string) {
  const value = identifier.trim()
  if (value.includes('@')) return { email: value.toLowerCase() }
  // IDs are unique per company, not globally; numbers can also be mobile
  // numbers. The login service refuses ambiguous matches rather than guessing.
  return { OR: [{ mobile: value }, { employeeId: value }] }
}
