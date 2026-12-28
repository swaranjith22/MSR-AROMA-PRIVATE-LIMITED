import { Injectable, UnauthorizedException } from '@nestjs/common'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { requireSecret } from '../../common/utils/config'

export interface TokenClaims {
  typ: 'access'
  sub: string
  companyId: string
  sid?: string
  role: string
  iat: number
  exp: number
}

@Injectable()
export class TokenService {
  sign(claims: Omit<TokenClaims, 'iat' | 'exp'>, ttlSeconds: number) {
    const now = Math.floor(Date.now() / 1000)
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
    const payload = Buffer.from(JSON.stringify({ ...claims, iat: now, exp: now + ttlSeconds })).toString('base64url')
    const unsigned = `${header}.${payload}`
    return `${unsigned}.${this.signature(unsigned)}`
  }

  verify(token: string): TokenClaims {
    const parts = token.split('.')
    if (parts.length !== 3) throw new UnauthorizedException('Invalid authentication token.')
    const unsigned = `${parts[0]}.${parts[1]}`
    const expected = Buffer.from(this.signature(unsigned))
    const actual = Buffer.from(parts[2])
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new UnauthorizedException('Invalid authentication token.')
    }
    let claims: TokenClaims
    try {
      claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as TokenClaims
    } catch {
      throw new UnauthorizedException('Invalid authentication token.')
    }
    if (
      claims.typ !== 'access' ||
      !claims.sub ||
      !claims.companyId ||
      !claims.exp ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException('Authentication token expired or invalid.')
    }
    return claims
  }

  private signature(input: string) {
    return createHmac('sha256', requireSecret('JWT_SECRET')).update(input).digest('base64url')
  }
}
