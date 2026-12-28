import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { Request } from 'express'

export const IS_PUBLIC_KEY = 'isPublic'
export const AUTHENTICATED_ONLY_KEY = 'authenticatedOnly'
export const OPTIONAL_AUTH_KEY = 'optionalAuth'
export const PERMISSION_KEY = 'requiredPermission'

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)
export const AuthenticatedOnly = () => SetMetadata(AUTHENTICATED_ONLY_KEY, true)
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH_KEY, true)
export const RequirePermission = (resource: string, action: PermissionAction) =>
  SetMetadata(PERMISSION_KEY, { resource, action })

export interface AuthenticatedUser {
  id: string
  companyId: string
  role: string
  sessionId: string
  mfaVerified: boolean
  email: string
  name: string
  mustChangePassword: boolean
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser
  requestId: string
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().authUser,
)
