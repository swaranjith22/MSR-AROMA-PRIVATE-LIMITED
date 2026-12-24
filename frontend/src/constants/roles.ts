import {
  BookOpen,
  CreditCard,
  FileSpreadsheet,
  HandCoins,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  Package,
  ReceiptText,
  RotateCcw,
  Send,
  TrendingUp,
  User,
  Users,
  Bell,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { CanonicalRole, DemoAccount } from '@/types/auth';

export interface RoleDefinition {
  role: CanonicalRole;
  label: string;
  dashboardImplemented: boolean;
  defaultRoute: string;
  description: string;
}

export const ALL_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: 'SUPER_ADMIN',
    label: 'Founder / Super Admin',
    dashboardImplemented: true,
    defaultRoute: '/dashboard',
    description: 'Unrestricted access across all enterprise modules, financials, approvals, and settings.',
  },
  {
    role: 'ADMIN',
    label: 'Operations Admin',
    dashboardImplemented: true,
    defaultRoute: '/dashboard',
    description: 'Company-wide operations, sales, inventory, and commercial approvals.',
  },
  {
    role: 'GENERAL_MANAGER',
    label: 'General Manager',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Cross-functional business oversight (prepared for future module build).',
  },
  {
    role: 'SALES_MANAGER',
    label: 'Sales Manager',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Regional team management and discount approvals (prepared for future build).',
  },
  {
    role: 'SALES_EMPLOYEE',
    label: 'Sales Employee',
    dashboardImplemented: true,
    defaultRoute: '/employee/dashboard',
    description: 'Personal territory sales, submissions, assigned dealers, and target tracking.',
  },
  {
    role: 'ACCOUNTANT',
    label: 'Accountant',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Ledgers, collection clearances, and GST preparation (prepared for future build).',
  },
  {
    role: 'PURCHASE_MANAGER',
    label: 'Purchase Manager',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Supplier procurement and raw spice purchase orders (prepared for future build).',
  },
  {
    role: 'STOCK_MANAGER',
    label: 'Stock Manager',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Warehouses, batch expiry, and dispatch management (prepared for future build).',
  },
  {
    role: 'PRODUCTION_MANAGER',
    label: 'Production Manager',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'BOM blending, grinding batches, and quality control (prepared for future build).',
  },
  {
    role: 'CA',
    label: 'Chartered Accountant (CA)',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Restricted portal for approved GST registers and returns (prepared for future build).',
  },
  {
    role: 'SUPER_STOCKIST',
    label: 'Super Stockist',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Channel partner primary billing and ledger portal (prepared for future build).',
  },
  {
    role: 'DISTRIBUTOR',
    label: 'Distributor',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Distributor secondary orders and statements (prepared for future build).',
  },
  {
    role: 'RETAILER',
    label: 'Retailer',
    dashboardImplemented: false,
    defaultRoute: '/dashboard',
    description: 'Retailer order tracking and schemes (prepared for future build).',
  },
];

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'acc-founder',
    employeeId: 'MSR-SA-001',
    email: 'founder@msraroma.in',
    name: 'Arjun Singh',
    initials: 'AS',
    role: 'SUPER_ADMIN',
    roleLabel: 'Founder / Super Admin',
    designation: 'Managing Director & Founder',
    territory: 'All India Operations',
    reportingManager: 'Board of Directors',
    phone: '+91 98490 11001',
    joiningDate: '2019-04-01',
    branch: 'Hyderabad Corporate HQ',
    dashboardImplemented: true,
    defaultRoute: '/dashboard',
    scopeSummary: 'Full enterprise visibility across all modules, financials, and territories.',
  },
  {
    id: 'acc-admin',
    employeeId: 'MSR-ADM-002',
    email: 'admin@msraroma.in',
    name: 'Meenakshi Verma',
    initials: 'MV',
    role: 'ADMIN',
    roleLabel: 'Operations Admin',
    designation: 'Head of Enterprise Operations',
    territory: 'Telangana, AP & Karnataka',
    reportingManager: 'Arjun Singh (Managing Director)',
    phone: '+91 98490 11002',
    joiningDate: '2021-07-12',
    branch: 'Hyderabad Corporate HQ',
    dashboardImplemented: true,
    defaultRoute: '/dashboard',
    scopeSummary: 'Authorized operational management, approvals, and branch monitoring.',
  },
  {
    id: 'acc-emp-a',
    employeeId: 'MSR-EMP-104',
    email: 'ramesh.k@msraroma.in',
    name: 'Ramesh Kumar',
    initials: 'RK',
    role: 'SALES_EMPLOYEE',
    roleLabel: 'Sales Employee A',
    designation: 'Senior Territory Sales Executive',
    territory: 'Hyderabad West & Ranga Reddy · Telangana',
    reportingManager: 'Ananya Nair (Regional Sales Manager)',
    phone: '+91 98662 44104',
    joiningDate: '2023-03-15',
    branch: 'Hyderabad Central Depot',
    monthlyTarget: 50000,
    dashboardImplemented: true,
    defaultRoute: '/employee/dashboard',
    scopeSummary: 'Assigned Hyderabad West dealers, personal invoices, collections & targets.',
  },
  {
    id: 'acc-emp-b',
    employeeId: 'MSR-EMP-108',
    email: 'priya.k@msraroma.in',
    name: 'Priya K.',
    initials: 'PK',
    role: 'SALES_EMPLOYEE',
    roleLabel: 'Sales Employee B',
    designation: 'Territory Sales Executive',
    territory: 'Warangal & Karimnagar · Telangana',
    reportingManager: 'Ananya Nair (Regional Sales Manager)',
    phone: '+91 97014 88108',
    joiningDate: '2024-01-08',
    branch: 'Warangal Regional Depot',
    monthlyTarget: 60000,
    dashboardImplemented: true,
    defaultRoute: '/employee/dashboard',
    scopeSummary: 'Assigned Warangal & Karimnagar dealers, personal sales & collections.',
  },
];

export const FUTURE_DEMO_ROLES: DemoAccount[] = ALL_ROLE_DEFINITIONS.filter(
  (r) => !r.dashboardImplemented
).map((r, index) => ({
  id: `acc-future-${r.role.toLowerCase()}`,
  employeeId: `MSR-PRV-${201 + index}`,
  email: `${r.role.toLowerCase()}@msraroma.in`,
  name: `${r.label} (Preview)`,
  initials: r.role
    .split('_')
    .slice(0, 2)
    .map((w) => w[0])
    .join(''),
  role: r.role,
  roleLabel: r.label,
  designation: `${r.label} · Future Role Preview`,
  territory: 'Role Preview Scope',
  reportingManager: 'Arjun Singh',
  phone: '+91 90000 00000',
  joiningDate: '2025-04-01',
  branch: 'Hyderabad Corporate HQ',
  dashboardImplemented: false,
  defaultRoute: '/dashboard',
  scopeSummary: r.description,
}));

export function findDemoAccountByIdentifier(identifier: string): DemoAccount | undefined {
  const q = identifier.trim().toLowerCase();
  if (!q) return undefined;
  return [...DEMO_ACCOUNTS, ...FUTURE_DEMO_ROLES].find(
    (a) => a.email.toLowerCase() === q || a.employeeId.toLowerCase() === q
  );
}

export function getDemoAccountById(id: string): DemoAccount {
  return (
    [...DEMO_ACCOUNTS, ...FUTURE_DEMO_ROLES].find((a) => a.id === id) ?? DEMO_ACCOUNTS[0]
  );
}

export interface EmployeeNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  isLogout?: boolean;
  badgeKey?: 'notifications' | 'pending_submissions';
}

// Strict 16-item Employee Sidebar from Part 9 specification
export const EMPLOYEE_SIDEBAR_ITEMS: EmployeeNavItem[] = [
  { label: 'Dashboard', href: '/employee/dashboard', icon: LayoutDashboard },
  {
    label: 'My Submissions',
    href: '/employee/submissions',
    icon: Send,
    badgeKey: 'pending_submissions',
  },
  { label: 'My Dealers', href: '/dealers', icon: Users },
  { label: 'Sales & Invoices', href: '/sales-invoices', icon: ReceiptText },
  { label: 'Submit Payment', href: '/receive-payments', icon: HandCoins },
  { label: 'Outstanding Balances', href: '/outstanding', icon: CreditCard },
  { label: 'Account Ledger', href: '/ledger', icon: BookOpen },
  { label: 'Sales Returns', href: '/sales-returns', icon: RotateCcw },
  { label: 'Products & SKU', href: '/products', icon: Package },
  { label: 'My Performance', href: '/performance', icon: TrendingUp },
  { label: 'My Reports', href: '/reports', icon: FileSpreadsheet },
  { label: 'WhatsApp', href: '/whatsapp', icon: MessageSquare },
  { label: 'Notifications', href: '/notifications', icon: Bell, badgeKey: 'notifications' },
  { label: 'User Guide', href: '/user-guide', icon: HelpCircle },
  { label: 'My Profile', href: '/employee/profile', icon: User },
  { label: 'Logout', href: '#logout', icon: LogOut, isLogout: true },
];

export const EMPLOYEE_ALLOWED_ROUTES = new Set<string>([
  '/employee/dashboard',
  '/employee/submissions',
  '/employee/profile',
  '/dealers',
  '/sales-invoices',
  '/receive-payments',
  '/outstanding',
  '/ledger',
  '/sales-returns',
  '/sales/orders',
  '/sales/invoices',
  '/sales/returns',
  '/sales/schemes',
  '/sales/credit-notes',
  '/payments',
  '/dispatch',
  '/attendance',
  '/performance',
  '/products',
  '/performance',
  '/reports',
  '/whatsapp',
  '/notifications',
  '/user-guide',
]);

// Routes restricted exclusively to SUPER_ADMIN / company-wide admins when ADMIN is signed in
const SUPER_ADMIN_ONLY_ROUTES = new Set<string>(['/users']);

export function canAccessRoute(role: CanonicalRole, pathname: string): boolean {
  if (pathname === '/login' || pathname === '/unauthorized' || pathname === '/') {
    return true;
  }

  if (role === 'SUPER_ADMIN') {
    return true;
  }

  if (role === 'SALES_EMPLOYEE') {
    return (
      EMPLOYEE_ALLOWED_ROUTES.has(pathname) ||
      pathname.startsWith('/dealers/') ||
      pathname.startsWith('/sales/orders') ||
      pathname.startsWith('/sales/invoices') ||
      pathname.startsWith('/sales/returns') ||
      pathname.startsWith('/sales/credit-notes') ||
      pathname.startsWith('/payments/') ||
      pathname === '/products' ||
      pathname.startsWith('/products/')
    );
  }

  if (role === 'ADMIN') {
    // Admin cannot access Super-Admin exclusive User Management security root or Employee-only views
    if (SUPER_ADMIN_ONLY_ROUTES.has(pathname)) return false;
    if (pathname.startsWith('/employee/')) return false;
    return true;
  }

  if (role === 'CA') {
    return (
      pathname === '/dashboard' ||
      pathname === '/ca-portal' ||
      pathname === '/ca/dashboard' ||
      pathname.startsWith('/gst') ||
      pathname === '/filing-records' ||
      pathname === '/gst-reconciliation' ||
      pathname === '/documents' ||
      pathname === '/reports' ||
      pathname === '/accounting' ||
      pathname.startsWith('/accounting/') ||
      pathname === '/approvals' ||
      pathname === '/dealers' ||
      pathname.startsWith('/dealers/') ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  if (role === 'GENERAL_MANAGER') {
    return (
      pathname === '/dashboard' ||
      pathname === '/approvals' ||
      pathname === '/dealers' ||
      pathname.startsWith('/dealers/') ||
      pathname === '/performance' ||
      pathname === '/reports' ||
      pathname === '/bi' ||
      pathname === '/analytics' ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  if (role === 'SALES_MANAGER') {
    return (
      pathname === '/dashboard' ||
      pathname === '/approvals' ||
      pathname === '/dealers' ||
      pathname.startsWith('/dealers/') ||
      pathname === '/performance' ||
      pathname === '/reports' ||
      pathname === '/products' ||
      pathname.startsWith('/products/') ||
      pathname.startsWith('/sales/orders') ||
      pathname.startsWith('/sales/invoices') ||
      pathname === '/receive-payments' ||
      pathname === '/outstanding' ||
      pathname === '/ledger' ||
      pathname.startsWith('/dispatch') ||
      pathname.startsWith('/sales/') ||
      pathname.startsWith('/sales-orders') ||
      pathname.startsWith('/sales-invoices') ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  if (role === 'DISTRIBUTOR' || role === 'SUPER_STOCKIST' || role === 'RETAILER') {
    return (
      pathname === '/dashboard' ||
      pathname === '/dealers' ||
      pathname.startsWith('/dealers/') ||
      pathname === '/products' ||
      pathname.startsWith('/products/') ||
      pathname === '/user-guide'
    );
  }

  if (role === 'PURCHASE_MANAGER') {
    return (
      pathname === '/dashboard' ||
      pathname.startsWith('/suppliers') ||
      pathname.startsWith('/purchases') ||
      pathname === '/supplier-payments' ||
      pathname === '/inventory' ||
      pathname.startsWith('/inventory/') ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  if (role === 'PRODUCTION_MANAGER') {
    return (
      pathname === '/dashboard' ||
      pathname.startsWith('/manufacturing') ||
      pathname.startsWith('/inventory') ||
      pathname.startsWith('/warehouses') ||
      pathname.startsWith('/dispatch') ||
      pathname === '/products' ||
      pathname.startsWith('/products/') ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  if (role === 'STOCK_MANAGER') {
    return (
      pathname === '/dashboard' ||
      pathname.startsWith('/inventory') ||
      pathname.startsWith('/warehouses') ||
      pathname.startsWith('/manufacturing') ||
      pathname.startsWith('/dispatch') ||
      pathname === '/products' ||
      pathname.startsWith('/products/') ||
      pathname === '/notifications' ||
      pathname === '/user-guide'
    );
  }

  // Future role previews can view /dashboard and /user-guide while dedicated modules are built
  return pathname === '/dashboard' || pathname === '/user-guide';
}

export function getDefaultRouteForRole(role: CanonicalRole): string {
  const def = ALL_ROLE_DEFINITIONS.find((d) => d.role === role);
  return def?.defaultRoute ?? '/dashboard';
}
