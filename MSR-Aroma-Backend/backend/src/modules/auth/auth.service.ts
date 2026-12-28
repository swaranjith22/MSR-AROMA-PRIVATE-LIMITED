import {
  BadRequestException,
  Injectable,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common'
import { PermissionAction, Prisma, Role, User } from '@prisma/client'
import { Request } from 'express'
import { generateSecret, generateURI, verify } from 'otplib'
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from 'node:crypto'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { mayExposeDevelopmentResetTokens, requireSecret } from '../../common/utils/config'
import { digest, hashPassword, loginIdentifierWhere, matches, randomToken } from '../../core'
import { PrismaService } from '../../database/prisma.service'
import {
  ChangePasswordDto,
  LoginDto,
  MfaCodeDto,
  ResetPasswordDto,
} from './auth.dto'
import { TokenClaims, TokenService } from './token.service'
import { localDevelopmentMfaOptional, localDevelopmentShortPasswordsAllowed } from './development-accounts'

const PRIVILEGED_MFA_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'CA']
const MAX_FAILED_LOGINS = 5
const LOCK_MINUTES = 15
const ACCESS_TOKEN_SECONDS = 15 * 60
const MFA_CHALLENGE_SECONDS = 5 * 60
const SAFE_USER_SELECT = {
  id: true,
  companyId: true,
  employeeId: true,
  email: true,
  mobile: true,
  name: true,
  role: true,
  designation: true,
  department: true,
  branch: true,
  territory: true,
  reportingManagerId: true,
  profileImageUrl: true,
  active: true,
  lastLoginAt: true,
  mustChangePassword: true,
  createdAt: true,
  updatedAt: true,
}

type SafeUser = Pick<User,
  | 'id' | 'companyId' | 'employeeId' | 'email' | 'mobile' | 'name' | 'role'
  | 'designation' | 'department' | 'branch' | 'territory' | 'reportingManagerId'
  | 'profileImageUrl' | 'active' | 'lastLoginAt' | 'mustChangePassword'
  | 'createdAt' | 'updatedAt'
>

export interface AuthSessionResult {
  session: { digest: string; userId: string }
  refreshToken: string
  refreshExpiresAt: Date
  response: {
    accessToken: string
    tokenType: 'Bearer'
    expiresIn: number
    user: SafeUser
  }
}

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService, private readonly tokens: TokenService) {}

  async login(input: LoginDto, request: Request) {
    const email = input.email.trim().toLowerCase()
    const ipAddress = this.ipAddress(request)
    const windowStart = new Date(Date.now() - 15 * 60 * 1000)
    const recentAttempts = await this.db.loginAttempt.count({
      where: {
        createdAt: { gte: windowStart },
        OR: [{ email }, ...(ipAddress ? [{ ipAddress }] : [])],
      },
    })
    if (recentAttempts >= 20) throw new HttpException('Too many sign-in attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS)

    const candidateUsers = await this.db.user.findMany({
      where: loginIdentifierWhere(input.email),
      include: { mfaConfiguration: true },
      take: 2,
    })
    const user = candidateUsers.length === 1 ? candidateUsers[0] : null
    const now = new Date()
    const locked = user?.lockedUntil && user.lockedUntil > now
    const valid = Boolean(
      user &&
      user.active &&
      !user.deactivatedAt &&
      !locked &&
      (await matches(input.password, user.passwordHash)),
    )
    if (!valid || !user) {
      await this.recordFailedLogin(user, email, ipAddress, request)
      throw new UnauthorizedException('Invalid email or password.')
    }

    const passwordWasLegacy = !user.passwordHash.startsWith('$argon2id$')
    const passwordHash = passwordWasLegacy ? await hashPassword(input.password) : undefined
    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: now,
          ...(passwordHash ? { passwordHash, passwordChangedAt: now } : {}),
        },
      })
      await tx.loginAttempt.create({
        data: { userId: user.id, email, ipAddress, succeeded: true },
      })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'PASSWORD_VERIFIED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })

    if (localDevelopmentMfaOptional(user)) {
      return this.createSession(user, request, input.rememberMe === true, false)
    }
    const requiresMfa = PRIVILEGED_MFA_ROLES.includes(user.role)
    const mfaEnabled = Boolean(user.mfaConfiguration?.enabledAt)
    if (requiresMfa && !mfaEnabled) {
      return {
        mfaRequired: true as const,
        setupRequired: true,
        challengeToken: this.challenge(user, 'mfa_setup'),
      }
    }
    if (mfaEnabled) {
      return {
        mfaRequired: true as const,
        setupRequired: false,
        challengeToken: this.challenge(user, 'mfa'),
      }
    }
    return this.createSession(user, request, input.rememberMe === true, false)
  }

  async authenticateAccessToken(token: string): Promise<AuthenticatedUser> {
    const claims = this.tokens.verify(token)
    if (claims.typ !== 'access' || !claims.sid) throw new UnauthorizedException()
    const session = await this.db.session.findUnique({
      where: { digest: claims.sid },
      include: { user: true },
    })
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.user.active ||
      session.user.deactivatedAt ||
      (session.user.lockedUntil && session.user.lockedUntil > new Date()) ||
      session.user.companyId !== claims.companyId ||
      (PRIVILEGED_MFA_ROLES.includes(session.user.role) && !session.mfaVerified && !localDevelopmentMfaOptional(session.user))
    ) {
      throw new UnauthorizedException()
    }
    return {
      id: session.user.id,
      companyId: session.user.companyId,
      role: session.user.role,
      sessionId: session.digest,
      mfaVerified: session.mfaVerified,
      email: session.user.email,
      name: session.user.name,
      mustChangePassword: session.user.mustChangePassword,
    }
  }

  async hasPermission(user: AuthenticatedUser, resource: string, action: PermissionAction) {
    const permission = await this.db.permission.findUnique({
      where: { resource_action: { resource, action } },
      select: { id: true },
    })
    if (!permission) return false
    const override = await this.db.userPermissionOverride.findUnique({
      where: { userId_permissionId: { userId: user.id, permissionId: permission.id } },
      select: { allowed: true },
    })
    if (override) return override.allowed
    const mapping = await this.db.rolePermission.findUnique({
      where: { role_permissionId: { role: user.role as Role, permissionId: permission.id } },
      select: { id: true },
    })
    return Boolean(mapping)
  }

  async publicUser(id: string, companyId: string) {
    const user = await this.db.user.findFirst({
      where: { id, companyId, active: true, deactivatedAt: null },
      select: SAFE_USER_SELECT,
    })
    if (!user) throw new UnauthorizedException()
    const [rolePermissions, overrides] = await Promise.all([
      this.db.rolePermission.findMany({
        where: { role: user.role },
        select: { permission: { select: { resource: true, action: true } } },
      }),
      this.db.userPermissionOverride.findMany({
        where: { userId: user.id },
        select: { allowed: true, permission: { select: { resource: true, action: true } } },
      }),
    ])
    const effective = new Set(rolePermissions.map(({ permission }) => `${permission.resource}:${permission.action}`))
    for (const override of overrides) {
      const key = `${override.permission.resource}:${override.permission.action}`
      if (override.allowed) effective.add(key)
      else effective.delete(key)
    }
    return { ...user, permissions: [...effective].sort() }
  }

  async refresh(token: string, request: Request): Promise<AuthSessionResult> {
    const tokenDigest = digest(token)
    const stored = await this.db.refreshToken.findUnique({
      where: { digest: tokenDigest },
      include: { session: { include: { user: true } } },
    })
    if (!stored) throw new UnauthorizedException()
    if (stored.revokedAt) {
      await this.revokeEverySession(stored.userId, request, 'REFRESH_TOKEN_REUSE')
      throw new UnauthorizedException('Refresh token reuse detected. Sign in again.')
    }
    if (
      stored.expiresAt <= new Date() ||
      stored.session.revokedAt ||
      !stored.session.user.active ||
      stored.session.user.deactivatedAt
    ) {
      await this.db.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      throw new UnauthorizedException()
    }
    const user = stored.session.user
    if (PRIVILEGED_MFA_ROLES.includes(user.role) && !stored.session.mfaVerified && !localDevelopmentMfaOptional(user)) {
      throw new UnauthorizedException('MFA verification is required.')
    }

    const nextToken = randomToken()
    const refreshDays = this.refreshDays(stored.session.rememberMe)
    const refreshExpiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000)
    const replacementId = randomUUID()
    await this.db.$transaction(async (tx) => {
      await tx.refreshToken.create({
        data: {
          id: replacementId,
          digest: digest(nextToken),
          userId: user.id,
          sessionId: stored.sessionId,
          expiresAt: refreshExpiresAt,
        },
      })
      // The replacement is created first because replacedById is an immediate
      // foreign key. The conditional update also makes a concurrent replay
      // lose atomically rather than minting a second usable refresh token.
      const rotated = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date(), replacedById: replacementId },
      })
      if (rotated.count !== 1) throw new UnauthorizedException('Refresh token reuse detected. Sign in again.')
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'SESSION_REFRESHED',
        module: 'auth',
        entityType: 'Session',
        entityId: stored.sessionId,
        request,
      })
    })
    return this.sessionResponse(user, stored.sessionId, nextToken, refreshExpiresAt, stored.session.mfaVerified)
  }

  async logout(token: unknown, request: Request) {
    if (typeof token !== 'string') return
    const stored = await this.db.refreshToken.findUnique({
      where: { digest: digest(token) },
      include: { session: true, user: true },
    })
    if (!stored) return
    await this.db.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { sessionId: stored.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await tx.session.updateMany({
        where: { digest: stored.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await this.writeAudit(tx, {
        companyId: stored.user.companyId,
        actorId: stored.userId,
        action: 'LOGOUT',
        module: 'auth',
        entityType: 'Session',
        entityId: stored.sessionId,
        request,
      })
    })
  }

  async logoutAll(user: AuthenticatedUser, request: Request) {
    await this.revokeEverySession(user.id, request, 'LOGOUT_ALL')
  }

  async forgotPassword(email: string, request: Request) {
    const user = await this.db.user.findUnique({ where: { email: email.trim().toLowerCase() } })
    const result: { message: string; developmentResetToken?: string } = {
      message: 'If the account exists, password recovery instructions will be provided through the configured recovery channel.',
    }
    if (!user || !user.active || user.deactivatedAt) return result
    const token = randomToken(32)
    await this.db.$transaction(async (tx) => {
      await tx.passwordResetToken.create({
        data: {
          digest: digest(token),
          userId: user.id,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })
    if (mayExposeDevelopmentResetTokens()) {
      result.message = 'Development only: no email was sent. Use the one-time token below to complete recovery.'
      result.developmentResetToken = token
    }
    return result
  }

  async resetPassword(input: ResetPasswordDto, request: Request) {
    this.assertStrongPassword(input.newPassword)
    const reset = await this.db.passwordResetToken.findUnique({
      where: { digest: digest(input.token) },
      include: { user: true },
    })
    if (!reset || reset.usedAt || reset.expiresAt <= new Date() || !reset.user.active) {
      throw new BadRequestException('The password reset token is invalid or expired.')
    }
    const passwordHash = await hashPassword(input.newPassword)
    await this.db.$transaction(async (tx) => {
      await tx.passwordResetToken.update({ where: { id: reset.id }, data: { usedAt: new Date() } })
      await tx.user.update({
        where: { id: reset.userId },
        data: { passwordHash, passwordChangedAt: new Date(), mustChangePassword: false, failedLoginAttempts: 0, lockedUntil: null },
      })
      await tx.session.updateMany({
        where: { userId: reset.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await tx.refreshToken.updateMany({
        where: { userId: reset.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await this.writeAudit(tx, {
        companyId: reset.user.companyId,
        actorId: reset.userId,
        action: 'PASSWORD_RESET',
        module: 'auth',
        entityType: 'User',
        entityId: reset.userId,
        request,
      })
    })
    return { message: 'Password changed. Sign in again and complete any required MFA verification.' }
  }

  async changePassword(user: AuthenticatedUser, input: ChangePasswordDto, request: Request) {
    const record = await this.db.user.findFirst({
      where: { id: user.id, companyId: user.companyId },
    })
    if (!record || !(await matches(input.currentPassword, record.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect.')
    }
    if (localDevelopmentShortPasswordsAllowed(record)) {
      if (input.newPassword.length < 6) throw new BadRequestException('Password must be at least 6 characters.')
    } else {
      this.assertStrongPassword(input.newPassword)
    }
    const passwordHash = await hashPassword(input.newPassword)
    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash, passwordChangedAt: new Date(), mustChangePassword: false },
      })
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'PASSWORD_CHANGED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })
    return { message: 'Password changed. Sign in again.' }
  }

  passwordPolicy(user: AuthenticatedUser) {
    const short = localDevelopmentShortPasswordsAllowed(user)
    return { minLength: short ? 6 : 12, requireComplexity: !short }
  }

  async setupMfa(user: AuthenticatedUser | undefined, challengeToken?: string) {
    const target = user ? await this.db.user.findFirst({
      where: { id: user.id, companyId: user.companyId, active: true },
    })     : await this.challengeUser(challengeToken, 'mfa_setup')
    if (!target) throw new UnauthorizedException()
    const existing = await this.db.mfaConfiguration.findUnique({ where: { userId: target.id } })
    if (existing?.enabledAt) throw new BadRequestException('MFA is already enabled for this account.')
    const secret = generateSecret()
    if (existing) {
      const updated = await this.db.mfaConfiguration.updateMany({
        where: { id: existing.id, enabledAt: null },
        data: { secretEncrypted: this.encrypt(secret), lastVerifiedStep: null },
      })
      if (updated.count !== 1) throw new BadRequestException('MFA is already enabled for this account.')
    } else {
      try {
        await this.db.mfaConfiguration.create({ data: { userId: target.id, secretEncrypted: this.encrypt(secret) } })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new BadRequestException('MFA setup changed. Please try again.')
        }
        throw error
      }
    }
    return {
      secret,
      provisioningUri: generateURI({
        issuer: 'MSR AROMA PRIVATE LIMITED',
        label: target.email,
        secret,
      }),
    }
  }

  async verifyMfa(user: AuthenticatedUser | undefined, input: MfaCodeDto, request: Request) {
    if (!user) return this.completeMfaChallenge(input.challengeToken, input.code, request)
    const config = await this.db.mfaConfiguration.findUnique({ where: { userId: user.id } })
    if (!config?.enabledAt || !(await this.assertMfaCode(user.id, input.code, request))) {
      throw new UnauthorizedException('Invalid MFA code.')
    }
    return { verified: true }
  }

  async enableMfa(user: AuthenticatedUser | undefined, input: MfaCodeDto, request: Request) {
    const target = user
      ? await this.db.user.findFirst({ where: { id: user.id, companyId: user.companyId, active: true } })
      : await this.challengeUser(input.challengeToken, 'mfa_setup')
    if (!target) throw new UnauthorizedException()
    const config = await this.db.mfaConfiguration.findUnique({ where: { userId: target.id } })
    if (!config || config.enabledAt || !(await this.assertMfaCode(target.id, input.code, request))) {
      throw new UnauthorizedException('Invalid MFA code.')
    }
    const recoveryCodes = Array.from({ length: 10 }, () => randomToken(8).toUpperCase())
    await this.db.$transaction(async (tx) => {
      await tx.mfaConfiguration.update({
        where: { id: config.id },
        data: { enabledAt: new Date() },
      })
      await tx.mfaRecoveryCode.createMany({
        data: recoveryCodes.map((code) => ({ userId: target.id, digest: digest(code) })),
      })
      await this.writeAudit(tx, {
        companyId: target.companyId,
        actorId: target.id,
        action: 'MFA_ENABLED',
        module: 'auth',
        entityType: 'User',
        entityId: target.id,
        request,
      })
    })
    if (user) return { enabled: true, recoveryCodes }
    const updated = await this.db.user.findUniqueOrThrow({
      where: { id: target.id },
      select: SAFE_USER_SELECT,
    })
    const result = await this.createSession(updated, request, false, true)
    return { ...result, response: { ...result.response, recoveryCodes } }
  }

  async disableMfa(user: AuthenticatedUser, code: string, request: Request) {
    if (PRIVILEGED_MFA_ROLES.includes(user.role as Role)) {
      throw new BadRequestException('MFA cannot be disabled for this privileged role.')
    }
    const config = await this.db.mfaConfiguration.findUnique({ where: { userId: user.id } })
    if (!config?.enabledAt || !(await this.assertMfaCode(user.id, code, request))) {
      throw new UnauthorizedException('Invalid MFA code.')
    }
    await this.db.$transaction(async (tx) => {
      await tx.mfaRecoveryCode.deleteMany({ where: { userId: user.id } })
      await tx.mfaConfiguration.delete({ where: { id: config.id } })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'MFA_DISABLED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })
    return { enabled: false }
  }

  async recoverMfa(input: { challengeToken: string; recoveryCode: string }, request: Request) {
    const user = await this.challengeUser(input.challengeToken, 'mfa')
    const codeDigest = digest(input.recoveryCode.trim().toUpperCase())
    const code = await this.db.mfaRecoveryCode.findFirst({
      where: { userId: user.id, digest: codeDigest, usedAt: null },
    })
    if (!code) {
      await this.recordMfaFailure(user.id, request)
      throw new UnauthorizedException('Invalid or already used recovery code.')
    }
    await this.db.$transaction(async (tx) => {
      const consumed = await tx.mfaRecoveryCode.updateMany({
        where: { id: code.id, usedAt: null },
        data: { usedAt: new Date() },
      })
      if (consumed.count !== 1) throw new UnauthorizedException('Recovery code has already been used.')
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'MFA_RECOVERY_USED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })
    const safeUser = await this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: SAFE_USER_SELECT })
    return this.createSession(safeUser, request, false, true)
  }

  async sessions(user: AuthenticatedUser) {
    return this.db.session.findMany({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        digest: true,
        createdAt: true,
        expiresAt: true,
        userAgent: true,
        ipAddress: true,
        mfaVerified: true,
      },
      orderBy: { createdAt: 'desc' },
    }).then((rows) => rows.map((row) => ({
      id: row.digest,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      userAgent: row.userAgent,
      ipAddress: row.ipAddress,
      mfaVerified: row.mfaVerified,
      current: row.digest === user.sessionId,
    })))
  }

  async revokeSession(user: AuthenticatedUser, sessionId: string, request: Request) {
    const session = await this.db.session.findFirst({
      where: { digest: sessionId, userId: user.id, user: { companyId: user.companyId } },
    })
    if (!session) return { revoked: false }
    await this.db.$transaction(async (tx) => {
      await tx.session.updateMany({ where: { digest: sessionId, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { sessionId, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'SESSION_REVOKED',
        module: 'auth',
        entityType: 'Session',
        entityId: sessionId,
        request,
      })
    })
    return { revoked: true }
  }

  private async completeMfaChallenge(challengeToken: string | undefined, code: string, request: Request) {
    const user = await this.challengeUser(challengeToken, 'mfa')
    const config = await this.db.mfaConfiguration.findUnique({ where: { userId: user.id } })
    if (!config?.enabledAt || !(await this.assertMfaCode(user.id, code, request))) {
      throw new UnauthorizedException('Invalid MFA code.')
    }
    const safeUser = await this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: SAFE_USER_SELECT })
    return this.createSession(safeUser, request, false, true)
  }

  private async recordFailedLogin(user: User | null, email: string, ipAddress: string | undefined, request: Request) {
    await this.db.$transaction(async (tx) => {
      await tx.loginAttempt.create({
        data: { userId: user?.id, email, ipAddress, succeeded: false },
      })
      if (!user) return
      const updated = await tx.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: { increment: 1 },
        },
        select: { failedLoginAttempts: true },
      })
      if (updated.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        await tx.user.update({
          where: { id: user.id },
          data: { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) },
        })
      }
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'LOGIN_FAILED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
    })
  }

  private async createSession(
    user: SafeUser,
    request: Request,
    rememberMe: boolean,
    mfaVerified: boolean,
  ): Promise<AuthSessionResult> {
    const sessionId = randomUUID()
    const refreshToken = randomToken()
    const refreshExpiresAt = new Date(Date.now() + this.refreshDays(rememberMe) * 24 * 60 * 60 * 1000)
    await this.db.$transaction(async (tx) => {
      await tx.session.create({
        data: {
          digest: sessionId,
          userId: user.id,
          expiresAt: refreshExpiresAt,
          userAgent: this.userAgent(request),
          ipAddress: this.ipAddress(request),
          mfaVerified,
          rememberMe,
        },
      })
      await tx.refreshToken.create({
        data: { digest: digest(refreshToken), userId: user.id, sessionId, expiresAt: refreshExpiresAt },
      })
      if (!mfaVerified && localDevelopmentMfaOptional(user)) {
        await this.writeAudit(tx, {
          companyId: user.companyId,
          actorId: user.id,
          action: 'MFA_SKIPPED_LOCAL_DEVELOPMENT',
          module: 'auth',
          entityType: 'Session',
          entityId: sessionId,
          request,
        })
      }
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'LOGIN_SUCCEEDED',
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        request,
      })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: user.id,
        action: 'SESSION_CREATED',
        module: 'auth',
        entityType: 'Session',
        entityId: sessionId,
        request,
      })
    })
    return this.sessionResponse(user, sessionId, refreshToken, refreshExpiresAt, mfaVerified)
  }

  private sessionResponse(
    user: SafeUser,
    sessionId: string,
    refreshToken: string,
    refreshExpiresAt: Date,
    mfaVerified: boolean,
  ): AuthSessionResult {
    return {
      session: { digest: sessionId, userId: user.id },
      refreshToken,
      refreshExpiresAt,
      response: {
        accessToken: this.tokens.sign({
          typ: 'access',
          sub: user.id,
          companyId: user.companyId,
          sid: sessionId,
          role: user.role,
          mfaVerified,
        }, ACCESS_TOKEN_SECONDS),
        tokenType: 'Bearer',
        expiresIn: ACCESS_TOKEN_SECONDS,
        user,
      },
    }
  }

  private challenge(user: User, typ: 'mfa' | 'mfa_setup') {
    return this.tokens.sign({
      typ,
      sub: user.id,
      companyId: user.companyId,
      role: user.role,
    }, MFA_CHALLENGE_SECONDS)
  }

  private challengeUser(token: string | undefined, expectedType: 'mfa' | 'mfa_setup') {
    if (!token) throw new UnauthorizedException('MFA challenge is required.')
    const claims = this.tokens.verify(token)
    if (claims.typ !== expectedType) throw new UnauthorizedException('Invalid MFA challenge.')
    return this.db.user.findFirst({
      where: { id: claims.sub, companyId: claims.companyId, active: true, deactivatedAt: null },
    }).then((user) => {
      if (!user || user.role !== claims.role) throw new UnauthorizedException('MFA challenge is no longer valid.')
      return user
    })
  }

  private async assertMfaCode(userId: string, code: string, request: Request) {
    const user = await this.db.user.findUnique({ where: { id: userId } })
    const config = await this.db.mfaConfiguration.findUnique({ where: { userId } })
    if (!user || !config) return false
    const recentFailures = await this.db.loginAttempt.count({
      where: {
        email: user.email,
        succeeded: false,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    })
    if (recentFailures >= 20) throw new HttpException('Too many MFA attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS)

    const secret = this.decrypt(config.secretEncrypted)
    const currentStep = Math.floor(Date.now() / 30_000)
    let acceptedStep: number | null = null
    for (const step of [currentStep, currentStep - 1]) {
      let result: Awaited<ReturnType<typeof verify>>
      try {
        result = await verify({ secret, token: code, epoch: step * 30, epochTolerance: 0 })
      } catch {
        throw new UnauthorizedException('Authenticator configuration is invalid. Restart MFA setup or contact an administrator.')
      }
      if (result.valid) {
        acceptedStep = step
        break
      }
    }
    if (
      acceptedStep === null ||
      (config.lastVerifiedStep !== null && BigInt(acceptedStep) <= config.lastVerifiedStep)
    ) {
      await this.recordMfaFailure(userId, request)
      return false
    }
    const recorded = await this.db.$transaction(async (tx) => {
      const updated = await tx.mfaConfiguration.updateMany({
        where: { id: config.id, lastVerifiedStep: config.lastVerifiedStep },
        data: { lastVerifiedStep: BigInt(acceptedStep as number) },
      })
      if (updated.count !== 1) return false
      await tx.loginAttempt.create({
        data: { userId, email: user.email, ipAddress: this.ipAddress(request), succeeded: true },
      })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: userId,
        action: 'MFA_VERIFIED',
        module: 'auth',
        entityType: 'User',
        entityId: userId,
        request,
      })
      return true
    })
    if (!recorded) await this.recordMfaFailure(userId, request)
    return recorded
  }

  private async recordMfaFailure(userId: string, request: Request) {
    const user = await this.db.user.findUnique({ where: { id: userId } })
    if (!user) return
    await this.db.$transaction(async (tx) => {
      await tx.loginAttempt.create({
        data: { userId, email: user.email, ipAddress: this.ipAddress(request), succeeded: false },
      })
      const updated = await tx.user.update({
        where: { id: userId },
        data: { failedLoginAttempts: { increment: 1 } },
        select: { failedLoginAttempts: true },
      })
      if (updated.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        await tx.user.update({
          where: { id: userId },
          data: { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) },
        })
      }
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: userId,
        action: 'MFA_FAILED',
        module: 'auth',
        entityType: 'User',
        entityId: userId,
        request,
      })
    })
  }

  private encrypt(value: string) {
    const key = createHash('sha256').update(requireSecret('MFA_ENCRYPTION_KEY')).digest()
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
    return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${encrypted.toString('base64url')}`
  }

  private decrypt(value: string) {
    const [ivValue, tagValue, encryptedValue] = value.split('.')
    if (!ivValue || !tagValue || !encryptedValue) throw new UnauthorizedException('MFA configuration is invalid.')
    const key = createHash('sha256').update(requireSecret('MFA_ENCRYPTION_KEY')).digest()
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivValue, 'base64url'))
    decipher.setAuthTag(Buffer.from(tagValue, 'base64url'))
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, 'base64url')),
      decipher.final(),
    ]).toString('utf8')
  }

  private async revokeEverySession(userId: string, request: Request, action: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } })
    if (!user) return
    const now = new Date()
    await this.db.$transaction(async (tx) => {
      await tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } })
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } })
      await this.writeAudit(tx, {
        companyId: user.companyId,
        actorId: userId,
        action,
        module: 'auth',
        entityType: 'User',
        entityId: userId,
        request,
      })
    })
  }

  private async writeAudit(
    tx: Prisma.TransactionClient,
    input: {
      companyId: string
      actorId?: string
      action: string
      module: string
      entityType?: string
      entityId?: string
      oldValues?: Record<string, unknown>
      newValues?: Record<string, unknown>
      request: Request
    },
  ) {
    await tx.$executeRaw`SELECT set_config('app.company_id', ${input.companyId}, true)`
    const requestId = (input.request as Request & { requestId?: string }).requestId ?? randomUUID()
    await tx.auditLog.create({
      data: {
        companyId: input.companyId,
        actorId: input.actorId,
        action: input.action,
        module: input.module,
        entityType: input.entityType,
        entityId: input.entityId,
        oldValues: input.oldValues as object | undefined,
        newValues: input.newValues as object | undefined,
        requestId,
        ipAddress: this.ipAddress(input.request),
        userAgent: this.userAgent(input.request),
      },
    })
  }

  private refreshDays(rememberMe: boolean) {
    const standard = Number(process.env.REFRESH_TOKEN_DAYS ?? 7)
    const remembered = Number(process.env.REMEMBER_ME_REFRESH_DAYS ?? 30)
    if (!Number.isInteger(standard) || standard < 1 || standard > 90 ||
        !Number.isInteger(remembered) || remembered < standard || remembered > 180) {
      throw new Error('Refresh token lifetime configuration is invalid.')
    }
    return rememberMe ? remembered : standard
  }

  private assertStrongPassword(password: string) {
    if (password.length < 12 ||
        !/[a-z]/.test(password) ||
        !/[A-Z]/.test(password) ||
        !/\d/.test(password) ||
        !/[^A-Za-z0-9]/.test(password)) {
      throw new BadRequestException('Password must be at least 12 characters and include upper-case, lower-case, numeric and symbol characters.')
    }
  }

  private ipAddress(request: Request) {
    return request.ip?.slice(0, 64) || undefined
  }

  private userAgent(request: Request) {
    return request.headers['user-agent']?.slice(0, 512)
  }
}
