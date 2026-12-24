import {
  Activity,
  Award,
  BadgePercent,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  CreditCard,
  Factory,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FileWarning,
  HandCoins,
  HelpCircle,
  History,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Package,
  PieChart,
  Receipt,
  ReceiptText,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { RolePersona } from '@/types/erp';

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badgeCount?: number;
  category: string;
}

export interface SidebarNavGroup {
  id: string;
  title: string;
  items: SidebarNavItem[];
}

export const SIDEBAR_GROUPS: SidebarNavGroup[] = [
  {
    id: 'overview',
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, category: 'OVERVIEW' },
      { label: 'Approval Centre', href: '/approvals', icon: CheckSquare, badgeCount: 9, category: 'OVERVIEW' },
      { label: 'Notifications', href: '/notifications', icon: Bell, badgeCount: 4, category: 'OVERVIEW' },
    ],
  },
  {
    id: 'sales',
    title: 'SALES',
    items: [
      { label: 'Dealers & Customers', href: '/dealers', icon: Users, category: 'SALES' },
      { label: 'Sales Orders', href: '/sales-orders', icon: ShoppingCart, category: 'SALES' },
      { label: 'Sales Invoices', href: '/sales-invoices', icon: ReceiptText, category: 'SALES' },
      { label: 'Sales Returns', href: '/sales-returns', icon: RotateCcw, category: 'SALES' },
      { label: 'Schemes & Discounts', href: '/schemes', icon: BadgePercent, category: 'SALES' },
    ],
  },
  {
    id: 'finance',
    title: 'FINANCE',
    items: [
      { label: 'Receive Payments', href: '/receive-payments', icon: HandCoins, category: 'FINANCE' },
      { label: 'Outstanding Balances', href: '/outstanding', icon: CreditCard, category: 'FINANCE' },
      { label: 'Account Ledger', href: '/ledger', icon: BookOpen, category: 'FINANCE' },
      { label: 'Accounting', href: '/accounting', icon: Landmark, category: 'FINANCE' },
      { label: 'Expenses', href: '/expenses', icon: Receipt, category: 'FINANCE' },
    ],
  },
  {
    id: 'operations',
    title: 'OPERATIONS',
    items: [
      { label: 'Products & SKU', href: '/products', icon: Package, category: 'OPERATIONS' },
      { label: 'Inventory', href: '/inventory', icon: Boxes, category: 'OPERATIONS' },
      { label: 'Warehouses', href: '/warehouses', icon: Warehouse, category: 'OPERATIONS' },
      { label: 'Purchases', href: '/purchases', icon: ShoppingBag, category: 'OPERATIONS' },
      { label: 'Suppliers', href: '/suppliers', icon: Building2, category: 'OPERATIONS' },
      { label: 'Manufacturing', href: '/manufacturing', icon: Factory, category: 'OPERATIONS' },
      { label: 'Dispatch', href: '/dispatch', icon: Truck, category: 'OPERATIONS' },
    ],
  },
  {
    id: 'people',
    title: 'PEOPLE',
    items: [
      { label: 'Employees', href: '/employees', icon: Users, category: 'PEOPLE' },
      { label: 'Attendance', href: '/attendance', icon: CalendarCheck, category: 'PEOPLE' },
      { label: 'Leave Management', href: '/leave', icon: CalendarClock, category: 'PEOPLE' },
      { label: 'Payroll', href: '/payroll', icon: Wallet, category: 'PEOPLE' },
      { label: 'Performance', href: '/performance', icon: Award, category: 'PEOPLE' },
    ],
  },
  {
    id: 'taxation',
    title: 'TAXATION',
    items: [
      { label: 'GST Dashboard', href: '/gst', icon: Scale, category: 'TAXATION' },
      { label: 'GST Reconciliation', href: '/gst-reconciliation', icon: FileWarning, category: 'TAXATION' },
      { label: 'CA Portal', href: '/ca-portal', icon: ShieldCheck, category: 'TAXATION' },
      { label: 'Filing Records', href: '/filing-records', icon: FileCheck2, category: 'TAXATION' },
    ],
  },
  {
    id: 'analytics',
    title: 'ANALYTICS',
    items: [
      { label: 'Reports', href: '/reports', icon: FileSpreadsheet, category: 'ANALYTICS' },
      { label: 'Business Intelligence', href: '/bi', icon: PieChart, category: 'ANALYTICS' },
    ],
  },
  {
    id: 'communication',
    title: 'COMMUNICATION',
    items: [
      { label: 'WhatsApp', href: '/whatsapp', icon: MessageSquare, category: 'COMMUNICATION' },
      { label: 'Payment Reminders', href: '/reminders', icon: Activity, category: 'COMMUNICATION' },
    ],
  },
  {
    id: 'system',
    title: 'SYSTEM',
    items: [
      { label: 'User Management', href: '/users', icon: UserCog, category: 'SYSTEM' },
      { label: 'Approval Policies', href: '/settings/approvals', icon: ShieldCheck, category: 'SYSTEM' },
      { label: 'Settings', href: '/settings', icon: Settings, category: 'SYSTEM' },
      { label: 'Audit Logs', href: '/audit-logs', icon: History, category: 'SYSTEM' },
      { label: 'User Guide', href: '/user-guide', icon: HelpCircle, category: 'SYSTEM' },
    ],
  },
];

export const ALL_SIDEBAR_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

export const QUICK_CREATE_ACTIONS = [
  { id: 'new_invoice', label: 'New Invoice', href: '/sales-invoices', icon: ReceiptText, description: 'Draft GST sales invoice with line discounts' },
  { id: 'receive_payment', label: 'Receive Payment', href: '/receive-payments', icon: HandCoins, description: 'Log cash, UPI, NEFT, or cheque collection' },
  { id: 'add_dealer', label: 'Add Dealer', href: '/dealers', icon: Users, description: 'Onboard Super Stockist, Distributor, or Retailer' },
  { id: 'add_product', label: 'Add Product', href: '/products', icon: Package, description: 'Create spice SKU with HSN and pack UOM' },
  { id: 'purchase_order', label: 'Purchase Order', href: '/purchases', icon: ShoppingBag, description: 'Order raw whole spices or packaging rolls' },
  { id: 'add_expense', label: 'Add Expense', href: '/expenses', icon: Receipt, description: 'Submit freight, fuel, or display claim' },
] as const;

export const QUICK_ACTION_LINKS = [
  { label: 'Create invoice', href: '/sales-invoices', icon: ReceiptText },
  { label: 'Receive payment', href: '/receive-payments', icon: HandCoins },
  { label: 'Add dealer', href: '/dealers', icon: Users },
  { label: 'View ledger', href: '/ledger', icon: BookOpen },
  { label: 'Create purchase', href: '/purchases', icon: ShoppingBag },
  { label: 'View reports', href: '/reports', icon: BarChart3 },
] as const;

export const ROLE_PERSONAS: RolePersona[] = [
  {
    key: 'founder_admin',
    canonicalRole: 'SUPER_ADMIN',
    label: 'Founder / Super Admin',
    userName: 'Arjun Singh',
    initials: 'AS',
    title: 'Managing Director · Super Admin',
    scopeSummary: 'Full enterprise visibility across Telangana, AP, Karnataka & Other States',
  },
  {
    key: 'general_manager',
    canonicalRole: 'GENERAL_MANAGER',
    label: 'General Manager',
    userName: 'Siddharth Rao',
    initials: 'SR',
    title: 'General Manager · Operations',
    scopeSummary: 'Cross-functional revenue, plant output & commercial approvals',
  },
  {
    key: 'sales_manager',
    canonicalRole: 'SALES_MANAGER',
    label: 'Sales Manager',
    userName: 'Ananya Nair',
    initials: 'AN',
    title: 'Regional Sales Manager',
    scopeSummary: 'Telangana & AP dealer network, sales team targets & discount approvals',
  },
  {
    key: 'employee',
    canonicalRole: 'SALES_EMPLOYEE',
    label: 'Sales Employee',
    userName: 'Ramesh Kumar',
    initials: 'RK',
    title: 'Territory Sales Executive',
    scopeSummary: 'Hyderabad West beat · Personal sales, collections & assigned dealers',
  },
  {
    key: 'accountant',
    canonicalRole: 'ACCOUNTANT',
    label: 'Accountant',
    userName: 'Suresh Iyer',
    initials: 'SI',
    title: 'Senior Accountant',
    scopeSummary: 'Payment approvals, ledgers, expenses & GSTR reconciliation',
  },
  {
    key: 'stock_manager',
    canonicalRole: 'STOCK_MANAGER',
    label: 'Stock Manager',
    userName: 'Vikram Reddy',
    initials: 'VR',
    title: 'Warehouse & Dispatch Manager',
    scopeSummary: 'Raw material, finished goods, low-stock & near-expiry batches',
  },
  {
    key: 'production_manager',
    canonicalRole: 'PRODUCTION_MANAGER',
    label: 'Production Manager',
    userName: 'Kavitha Sharma',
    initials: 'KS',
    title: 'Plant & QC Head',
    scopeSummary: 'Spice grinding/blending batches, raw material readiness & QC',
  },
  {
    key: 'chartered_accountant',
    canonicalRole: 'CA',
    label: 'CA Portal',
    userName: 'CA Rajeshwari & Co.',
    initials: 'CA',
    title: 'Chartered Accountant (Restricted)',
    scopeSummary: 'Approved financial statements, GST registers & filing records only',
  },
  {
    key: 'dealer',
    canonicalRole: 'DISTRIBUTOR',
    label: 'Dealer',
    userName: 'Agarwal Distributors',
    initials: 'AD',
    title: 'Authorized Distributor',
    scopeSummary: 'Own invoices, payment ledger & credit balance',
  },
];

export const FINANCIAL_YEARS = ['FY 2026–27', 'FY 2025–26'] as const;

export const PLANNED_ICON_MAP = {
  FileText,
};
