import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PermissionAction } from '@prisma/client'
import {
  AuthenticatedRequest,
  AUTHENTICATED_ONLY_KEY,
  IS_PUBLIC_KEY,
  OPTIONAL_AUTH_KEY,
  PERMISSION_KEY,
} from '../decorators/access.decorator'
import { AuthService } from '../../modules/auth/auth.service'

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const authorization = request.headers.authorization
    const optionalAuth = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (optionalAuth && !authorization) return true
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException()
    request.authUser = await this.auth.authenticateAccessToken(authorization.slice(7))
    if (
      request.authUser.mustChangePassword &&
      !['/api/v1/auth/change-password', '/api/v1/auth/password-policy', '/api/v1/auth/me', '/api/v1/me', '/api/v1/auth/logout', '/api/v1/auth/logout-all'].includes(request.path)
    ) {
      throw new ForbiddenException('Change your initial password before using other ERP services.')
    }
    return true
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true
    const required = this.reflector.getAllAndOverride<{resource: string; action: PermissionAction}>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    )
    const authenticatedOnly = this.reflector.getAllAndOverride<boolean>(AUTHENTICATED_ONLY_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    const optionalAuth = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!required && !authenticatedOnly && !optionalAuth) throw new ForbiddenException('No access policy is defined for this endpoint.')
    if (!required) return true
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().authUser
    if (!user || !(await this.auth.hasPermission(user, required.resource, required.action))) {
      throw new ForbiddenException('You do not have permission to perform this action.')
    }
    return true
  }
}
