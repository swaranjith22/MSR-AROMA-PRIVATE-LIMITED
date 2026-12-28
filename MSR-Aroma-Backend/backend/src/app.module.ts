import { Module } from '@nestjs/common'
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { AuthenticationGuard, PermissionGuard } from './common/guards/authorization.guard'
import { DatabaseModule } from './database/database.module'
import { TenantContextInterceptor } from './database/tenant-context.interceptor'
import { AuditModule } from './modules/audit/audit.module'
import { AuthModule } from './modules/auth/auth.module'
import { CommunicationsModule } from './modules/communications/communications.module'
import { DashboardModule } from './modules/dashboard/dashboard.module'
import { EmployeesModule } from './modules/employees/employees.module'
import { HealthModule } from './modules/health/health.module'
import { PartiesModule } from './modules/parties/parties.module'
import { PermissionsModule } from './modules/permissions/permissions.module'
import { ReportsModule } from './modules/reports/reports.module'
import { RolesModule } from './modules/roles/roles.module'
import { UsersModule } from './modules/users/users.module'
import { ProductsModule } from './modules/products/products.module'
import { CommerceModule } from './modules/commerce/commerce.module'

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    UsersModule,
    EmployeesModule,
    DashboardModule,
    ReportsModule,
    CommunicationsModule,
    ProductsModule,
    CommerceModule,
    RolesModule,
    PermissionsModule,
    PartiesModule,
    AuditModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_INTERCEPTOR, useClass: TenantContextInterceptor },
  ],
})
export class AppModule {}
