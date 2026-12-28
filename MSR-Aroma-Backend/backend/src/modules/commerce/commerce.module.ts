import { Module } from '@nestjs/common'
import { CommerceController } from './commerce.controller'
import { CommerceExtendedService } from './commerce-extended.service'
import { CommerceService } from './commerce.service'

@Module({
  controllers: [CommerceController],
  providers: [CommerceService, CommerceExtendedService],
})
export class CommerceModule {}
