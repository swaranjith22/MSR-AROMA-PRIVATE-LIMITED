import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../database/database.module'
import { CommunicationsController } from './communications.controller'
import { CommunicationsService } from './communications.service'

@Module({
  imports: [DatabaseModule],
  controllers: [CommunicationsController],
  providers: [CommunicationsService],
})
export class CommunicationsModule {}
