import {
  LayoutDashboard,
  ReceiptText,
  FileCheck2,
  Network,
  Package,
  ShoppingBag,
  Boxes,
  Factory,
  Wallet,
  Landmark,
  ShieldAlert,
  Receipt,
  Users,
  Percent,
  RotateCcw,
  Truck,
  CheckSquare,
  FileSpreadsheet,
  Smartphone,
  History,
  UserCog,
  Building2,
  Palette,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  badgeTone?: 'spice' | 'green';
  description: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Command Centre',
        href: '/dashboard',
        icon: LayoutDashboard,
        description: 'Founder, Admin & 10-role executive dashboards',
      },
      {
        label: 'Approval Management',
        href: '/approvals',
        icon: CheckSquare,
        badge: '7',
        badgeTone: 'spice',
        description: 'Configurable approval workflows & policy rules',
      },
    ],
  },
  {
    title: 'Commercial & Network',
    items: [
      {
        label: 'Sales Orders',
        href: '/sales',
        icon: ReceiptText,
        description: 'Order intake, credit checks & approval workflow',
      },
      {
        label: 'GST Invoices',
        href: '/invoices',
        icon: FileCheck2,
        description: 'B2B/B2C GST tax invoices, IRN & immutable ledger lock',
      },
      {
        label: 'Customer & Distribution',
        href: '/distribution',
        icon: Network,
        description: 'Company → Super Stockist → Distributor → Retailer → Customer',
      },
      {
        label: 'Product & SKU Master',
        href: '/products',
        icon: Package,
        description: 'Spice catalog, HSN codes, channel price lists & MOQ',
      },
      {
        label: 'Discounts & Schemes',
        href: '/schemes',
        icon: Percent,
        description: 'Bonus quantity slabs, turnover rebates & discount caps',
      },
      {
        label: 'Returns & Credit Notes',
        href: '/returns',
        icon: RotateCcw,
        description: 'Sales/purchase returns, QC disposition & GST Credit Notes',
      },
    ],
  },
  {
    title: 'Supply Chain & Plant',
    items: [
      {
        label: 'Purchase & Suppliers',
        href: '/purchases',
        icon: ShoppingBag,
        description: 'POs, Goods Receipt Notes (GRN), QC & supplier bills',
      },
      {
        label: 'Inventory & Warehouses',
        href: '/inventory',
        icon: Boxes,
        badge: '3',
        badgeTone: 'spice',
        description: 'Multi-warehouse batches, FEFO expiry & stock ledger',
      },
      {
        label: 'Manufacturing & BOM',
        href: '/production',
        icon: Factory,
        description: 'BOMs, batch blending/packing, wastage & quality checks',
      },
      {
        label: 'Dispatch & Delivery',
        href: '/dispatch',
        icon: Truck,
        description: 'Pick lists, Delivery Challans, transfers & POD',
      },
    ],
  },
  {
    title: 'Finance & Compliance',
    items: [
      {
        label: 'Payment Collections',
        href: '/payments',
        icon: Wallet,
        description: 'Cash, UPI, bank & cheque collections with approval gate',
      },
      {
        label: 'Accounting',
        href: '/accounting',
        icon: Landmark,
        description: 'Double-entry GL, bank reco, Trial Balance & P&L',
      },
      {
        label: 'GST & CA Portal',
        href: '/ca-portal',
        icon: ShieldAlert,
        badge: 'CA',
        badgeTone: 'green',
        description: 'MFA-protected GSTR-1/2B/3B & restricted CA workspace',
      },
      {
        label: 'Expense Management',
        href: '/expenses',
        icon: Receipt,
        description: 'Transport, fuel, marketing claims & bill proofs',
      },
    ],
  },
  {
    title: 'People, System & Audit',
    items: [
      {
        label: 'HR & Employees',
        href: '/hr',
        icon: Users,
        description: 'Staff directory, territory scopes, attendance & targets',
      },
      {
        label: 'Reports',
        href: '/reports',
        icon: FileSpreadsheet,
        description: 'PDF/Excel reports & scheduled deliveries',
      },
      {
        label: 'User Management',
        href: '/users',
        icon: UserCog,
        description: 'RBAC roles, MFA policies & user data scopes',
      },
      {
        label: 'Company Settings',
        href: '/company-settings',
        icon: Building2,
        description: 'GSTIN profile, Indian FY numbering & tax policies',
      },
      {
        label: 'Audit Logs',
        href: '/audit-backups',
        icon: History,
        description: 'Append-only audit trail & automated DB/S3 backups',
      },
      {
        label: 'Android App Preview',
        href: '/mobile-preview',
        icon: Smartphone,
        description: 'Flutter field sales, collections & POD offline queue',
      },
      {
        label: 'Design System & Checklist',
        href: '/design-system',
        icon: Palette,
        description: 'UI components, tokens & screen completion tracker',
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
