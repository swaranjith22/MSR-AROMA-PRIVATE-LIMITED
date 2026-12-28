import { Controller, Get } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedOnly, AuthenticatedUser, CurrentUser } from '../../common/decorators/access.decorator'
import { AuthService } from './auth.service'

@ApiTags('Authentication')
@Controller()
export class MeController {
  constructor(private readonly auth: AuthService) {}

  @AuthenticatedOnly()
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.publicUser(user.id, user.companyId)
  }
}
