import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common'
import { from, lastValueFrom, Observable } from 'rxjs'
import { AuthenticatedRequest } from '../common/decorators/access.decorator'
import { PrismaService } from './prisma.service'

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  constructor(private readonly db: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const user = request.authUser
    if (!user) return next.handle()
    return from(
      this.db.withTenantContext(user.companyId, user.id, () => lastValueFrom(next.handle())),
    )
  }
}
