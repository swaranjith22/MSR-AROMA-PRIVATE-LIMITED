export type CanonicalRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'GENERAL_MANAGER'
  | 'SALES_MANAGER'
  | 'SALES_EMPLOYEE'
  | 'ACCOUNTANT'
  | 'PURCHASE_MANAGER'
  | 'STOCK_MANAGER'
  | 'PRODUCTION_MANAGER'
  | 'CA'
  | 'SUPER_STOCKIST'
  | 'DISTRIBUTOR'
  | 'RETAILER';

export interface DemoAccount {
  id: string;
  employeeId: string;
  email: string;
  name: string;
  initials: string;
  role: CanonicalRole;
  roleLabel: string;
  designation: string;
  territory: string;
  reportingManager: string;
  phone: string;
  joiningDate: string;
  branch: string;
  monthlyTarget?: number;
  dashboardImplemented: boolean;
  defaultRoute: string;
  scopeSummary: string;
}

export interface MockAuthSession {
  accountId: string;
  role: CanonicalRole;
  loggedInAt: string;
  rememberMe: boolean;
}
