import { Controller, Get, Headers, Param } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { PartiesService } from './parties.service'

@ApiTags('Parties')
@Controller('parties')
export class PartiesController {
  constructor(private readonly parties: PartiesService) {}

  @RequirePermission('parties', PermissionAction.VIEW)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.parties.list(user)
  }

  @RequirePermission('parties', PermissionAction.VIEW)
  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.parties.get(user, id)
  }
}
