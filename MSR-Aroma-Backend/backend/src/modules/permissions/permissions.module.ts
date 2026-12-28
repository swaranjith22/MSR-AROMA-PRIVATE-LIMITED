import { Module } from '@nestjs/common'
import { UsersModule } from '../users/users.module'
import { PermissionsController } from './permissions.controller'

@Module({ imports: [UsersModule], controllers: [PermissionsController] })
export class PermissionsModule {}
