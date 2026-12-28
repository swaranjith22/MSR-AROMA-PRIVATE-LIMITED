import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { Request } from 'express'
import { ApiTags } from '@nestjs/swagger'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import { CreatePartyDto, PartySearchDto, UpdatePartyDto } from './parties.dto'
import { PartiesService } from './parties.service'

@ApiTags('Parties')
@Controller('parties')
export class PartiesController {
  constructor(private readonly parties: PartiesService) {}

  @RequirePermission('parties', PermissionAction.VIEW)
  @Get('search')
  search(@CurrentUser() user: AuthenticatedUser, @Query() query: PartySearchDto) {
    return this.parties.search(user, query)
  }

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

  @RequirePermission('parties', PermissionAction.CREATE)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreatePartyDto, @Req() request: Request) {
    return this.parties.create(user, input, request)
  }

  @RequirePermission('parties', PermissionAction.UPDATE)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdatePartyDto,
    @Req() request: Request,
  ) {
    return this.parties.update(user, id, input, request)
  }
}
