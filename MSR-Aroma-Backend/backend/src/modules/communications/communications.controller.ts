import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common'
import { PermissionAction } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { AuthenticatedUser, CurrentUser, RequirePermission } from '../../common/decorators/access.decorator'
import {
  CreateCommunicationTemplateDto,
  LogCommunicationDto,
  UpdateCommunicationTemplateDto,
} from './communications.dto'
import { CommunicationsService } from './communications.service'

@ApiTags('Communications')
@Controller('communications')
export class CommunicationsController {
  constructor(private readonly comms: CommunicationsService) {}

  @RequirePermission('communications', PermissionAction.VIEW)
  @Get('templates')
  templates(@CurrentUser() actor: AuthenticatedUser) {
    return this.comms.templates(actor)
  }

  @RequirePermission('communications', PermissionAction.UPDATE)
  @Post('templates')
  createTemplate(@CurrentUser() actor: AuthenticatedUser, @Body() body: CreateCommunicationTemplateDto) {
    return this.comms.createTemplate(actor, body)
  }

  @RequirePermission('communications', PermissionAction.UPDATE)
  @Patch('templates/:id')
  updateTemplate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateCommunicationTemplateDto,
  ) {
    return this.comms.updateTemplate(actor, id, body)
  }

  @RequirePermission('communications', PermissionAction.VIEW)
  @Get('logs')
  logs(@CurrentUser() actor: AuthenticatedUser, @Query('dealerId') dealerId?: string) {
    return this.comms.logs(actor, dealerId)
  }

  @RequirePermission('communications', PermissionAction.CREATE)
  @Post('logs')
  createLog(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() body: LogCommunicationDto,
    @Req() request: Request,
  ) {
    return this.comms.createLog(actor, body, request)
  }
}
