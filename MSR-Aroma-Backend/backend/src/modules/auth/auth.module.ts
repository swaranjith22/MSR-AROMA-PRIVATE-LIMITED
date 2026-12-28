import { Module } from '@nestjs/common'
import { AuthController } from './auth.controller'
import { MeController } from './me.controller'
import { AuthService } from './auth.service'
import { TokenService } from './token.service'

@Module({
  controllers: [AuthController, MeController],
  providers: [AuthService, TokenService],
  exports: [AuthService],
})
export class AuthModule {}
