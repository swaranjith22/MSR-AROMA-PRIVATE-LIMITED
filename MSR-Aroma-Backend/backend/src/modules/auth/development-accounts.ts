import { isLocalDevelopmentDatabase } from '../../common/utils/config'

export const DEVELOPMENT_ACCOUNTS = [
  { role: 'SUPER_ADMIN', email: 'super_admin@msr.test' },
  { role: 'ADMIN', email: 'admin@msr.test' },
  { role: 'GENERAL_MANAGER', email: 'general_manager@msr.test' },
  { role: 'SALES_MANAGER', email: 'sales_manager@msr.test' },
  { role: 'SALES_EMPLOYEE', email: 'sales1@msr.test' },
  { role: 'ACCOUNTANT', email: 'accountant@msr.test' },
  { role: 'PURCHASE_MANAGER', email: 'purchase_manager@msr.test' },
  { role: 'STOCK_MANAGER', email: 'stock_manager@msr.test' },
  { role: 'PRODUCTION_MANAGER', email: 'production_manager@msr.test' },
  { role: 'CA', email: 'ca@msr.test' },
  { role: 'SUPER_STOCKIST', email: 'super_stockist@msr.test' },
  { role: 'DISTRIBUTOR', email: 'distributor@msr.test' },
  { role: 'RETAILER', email: 'retailer@msr.test' },
] as const

function isLocalSyntheticAccount(user: { companyId: string; email: string; role: string }) {
  return isLocalDevelopmentDatabase() &&
    (!process.env.APP_ENV || process.env.APP_ENV === 'development') &&
    user.companyId === 'demo' &&
    DEVELOPMENT_ACCOUNTS.some((account) => account.email === user.email && account.role === user.role)
}

export function localDevelopmentMfaOptional(user: { companyId: string; email: string; role: string }) {
  return process.env.ALLOW_LOCAL_DEV_MFA_OPTIONAL === 'true' && isLocalSyntheticAccount(user)
}

export function localDevelopmentShortPasswordsAllowed(user: { companyId: string; email: string; role: string }) {
  return process.env.ALLOW_LOCAL_DEV_SHORT_PASSWORDS === 'true' && isLocalSyntheticAccount(user)
}
