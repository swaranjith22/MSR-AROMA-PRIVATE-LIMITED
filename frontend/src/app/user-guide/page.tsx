'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface GuideModule {
  num: number;
  title: string;
  route: string;
  summary: string;
  steps: string[];
  roles: string;
}

const ACTIVE_MODULES: GuideModule[] = [
  {
    num: 1,
    title: 'Authentication & Sessions',
    route: '/login',
    summary: 'Sign in with Email, Mobile, or Employee ID using Argon2id password verification + HttpOnly refresh token rotation.',
    steps: [
      'Sign in at /login with your email or employee ID and password to reach your authorized dashboard directly.',
      'First-time users change their temporary initial password at /change-password.',
      'Manage or revoke active sessions at /sessions.',
    ],
    roles: 'All roles',
  },
  {
    num: 2,
    title: 'Dashboard',
    route: '/dashboard',
    summary: 'Live PostgreSQL-aggregated metrics showing Daily/Monthly/FY sales, collections, ledger outstanding, overdue balances, returns, discounts, stock alerts, and target achievement.',
    steps: [
      'Filter by Date Range, State, District, Employee, Dealer, Product, or Warehouse.',
      'Inspect Sales vs Collections trends and Top Product / State / Employee tables.',
      'Sales Employees see personal scoped metrics on /employee/dashboard.',
    ],
    roles: 'Company-wide for Founder/Admin/GM/Accountant/CA; team/self scoped for Sales Manager & Sales Employee',
  },
  {
    num: 3,
    title: 'Dealers & Customers',
    route: '/dealers',
    summary: 'PostgreSQL Party Master supporting Super Stockists, Distributors, Retailers, and Direct Customers with hierarchy cycle protection, credit limits, and opening balances.',
    steps: [
      'Click Add Dealer to register a party with GSTIN, addresses, pricing channel, credit limit, payment terms, and immutable opening balance.',
      'Switch between Table, Card, and Distribution Hierarchy views.',
      'Open any dealer profile (/dealers/[id]) to inspect live ledger, invoices, payments, returns, credit utilization, or download A4 Account Statement PDF.',
    ],
    roles: 'Super Admin / Admin full access; Sales Manager team dealers; Sales Employee assigned dealers only',
  },
  {
    num: 4,
    title: 'Sales Orders & Conversion',
    route: '/sales-orders',
    summary: 'Persistent multi-line sales orders with server-resolved channel pricing, CA-verified GST calculation, partial/complete conversion into invoices, and duplicate conversion blocking.',
    steps: [
      'Create an order at /sales-orders/new and save Draft or Submit.',
      'Confirm the order via /sales-orders or /sales-orders/[id].',
      'Enter full or partial line quantities to convert into an Invoice without over-fulfillment.',
    ],
    roles: 'Super Admin, Admin, General Manager, Sales Manager, Sales Employee, Accountant, Stock Manager',
  },
  {
    num: 5,
    title: 'Sales & GST Invoices',
    route: '/sales-invoices',
    summary: 'Server-priced, tax-calculated sales invoices gated by Discount Approval and Bill Approval before posting stock deduction and customer ledger debits.',
    steps: [
      'Create an invoice at /sales-invoices/new.',
      'If line discount exceeds max auto-discount threshold, it enters PENDING_DISCOUNT_APPROVAL.',
      'Approvers (non-creator) approve discount then bill; rejected invoices never affect stock or ledger.',
      'Authorized roles can reverse approved invoices (VOIDED) with compensating stock & ledger reversals, or download A4 Tax Invoice PDF.',
    ],
    roles: 'Sales Team create/view assigned; Admin/GM/Accountant approve; CA approved view',
  },
  {
    num: 6,
    title: 'Payment Collections',
    route: '/receive-payments',
    summary: 'Record Cash, UPI, Bank Transfer, and Cheque collections. Pending, rejected, bounced, and reversed receipts never reduce official customer outstanding.',
    steps: [
      'Log a payment at /payments/new.',
      'Cash/UPI/Bank receipts reduce outstanding on approval; Cheques move to AWAITING_CLEARANCE until cleared.',
      'Mark bounced cheques (/bounce) or reverse approved receipts (/reverse) with mandatory reason and compensating ledger debit; download Payment Receipt PDF.',
    ],
    roles: 'Sales Team collect; Accountant/GM/Admin approve/clear/reject/reverse',
  },
  {
    num: 7,
    title: 'Outstanding Balances & Aging',
    route: '/outstanding',
    summary: 'Real-time dealer balances derived from immutable ledger entries alongside invoice due-date aging buckets (Current, 1-30d, 31-60d, 61-90d, 90+d, Overdue).',
    steps: [
      'Inspect total receivable, overdue total, and advance credit balances.',
      'Click Ledger on any dealer row to drill directly into chronological entries.',
    ],
    roles: 'Authorized internal roles (dealer-scoped)',
  },
  {
    num: 8,
    title: 'Account Ledger',
    route: '/ledger',
    summary: 'Append-only chronological customer subledger calculating server-side running balance across Opening Balance, Invoices, Payments, Sales Returns, and Reversals.',
    steps: [
      'Select an authorized dealer to view every immutable ledger entry.',
      'Use dealer profile (/dealers/[id]) for date-filtered ledger views and Account Statement PDF download.',
    ],
    roles: 'Authorized internal roles (dealer-scoped)',
  },
  {
    num: 9,
    title: 'Sales Returns & Credit Notes',
    route: '/sales-returns',
    summary: 'Multi-line returns against approved invoices with paginated invoice selection, optional batch restocking, rejection workflow, formal 1:1 Credit Notes, and single ledger credit.',
    steps: [
      'Click New Return, search/paginate approved invoices, select one or more SKU quantities, and submit.',
      'Approvers approve (issuing Credit Note PDF & single ledger credit) or reject with reason.',
    ],
    roles: 'Sales Team submit; Accountant/GM/Admin approve/reject; CA view/export',
  },
  {
    num: 10,
    title: 'Products, SKUs, Tax & Price History',
    route: '/products',
    summary: 'Manage Finished Goods / Raw Materials / Packaging, SKU variants, Master Categories/Brands/Units/Packaging, CA-verified HSN/GST configs, effective-dated prices & audit history.',
    steps: [
      'Create products, SKUs, and masters under Products & SKUs / Master Configuration tabs.',
      'Update effective-dated channel prices under Price List & History and export Price List Excel.',
      'Configure HSN/GST under Tax Configurations; second user / CA verifies configurations before invoicing.',
    ],
    roles: 'Admin/Super Admin manage; CA verifies taxes; other roles view active catalog',
  },
  {
    num: 11,
    title: 'Inventory & Warehouses',
    route: '/inventory',
    summary: 'Transactional warehouse & batch inventory supporting Opening Stock, Stock Inward (mfg/expiry/reorder threshold), Adjustments, Quarantine/Damaged/Expired moves, Transfers, and Low-Stock/Expiry alerts.',
    steps: [
      'Create, edit, or deactivate depots at /warehouses.',
      'Use Stock Operations tabs at /inventory for inward receipts, audit adjustments, state transfers, and inter-warehouse transfers.',
      'Review low-stock and near-expiry alerts and export Inventory Balances Excel.',
    ],
    roles: 'Stock Manager / Admin mutate stock; Sales roles read balances',
  },
  {
    num: 12,
    title: 'Employees & Targets',
    route: '/employees',
    summary: 'Manage staff accounts linked to EmployeeProfile, monthly sales targets, dealer assignments, activation/deactivation, and server-enforced team/self access.',
    steps: [
      'Register employees at /employees to create User + EmployeeProfile + monthly target + initial one-time password.',
      'Open /employees/[id] to update monthly targets, assign dealers, or view sales/collection metrics.',
      'Employees use /employee/dashboard for personal scoped performance.',
    ],
    roles: 'Founder/Admin/GM company; Sales Manager team; Sales Employee self; Partner roles denied',
  },
  {
    num: 13,
    title: 'Reports Centre',
    route: '/reports',
    summary: '14 real PostgreSQL reports (Sales, Payments, Outstanding, Aging, Ledger, Product/SKU Sales, Dealer/Employee Performance, Returns, Inventory, Stock Movements, Discounts, GST Sales).',
    steps: [
      'Pick any of the 14 report tabs, set Date/Dealer/Warehouse/Search filters, and paginate results.',
      'Click Download PDF or Export Excel for full authorized datasets formatted in INR.',
    ],
    roles: 'Company-scoped for Admin/GM/Accountant/CA/Stock Manager; Sales roles dealer-scoped; Partner denied',
  },
  {
    num: 14,
    title: 'WhatsApp, Settings, Users & Audit Logs',
    route: '/settings',
    summary: 'User-initiated WhatsApp message preparation with persistent history (/whatsapp), Company/Tax/Bank/Numbering/Policy settings (/settings & /settings/approvals), RBAC (/users, /roles), and immutable audit logs (/audit-logs).',
    steps: [
      'Configure company branding, GSTIN, bank info, prefixes, payment terms, and approval policies in /settings and /settings/approvals.',
      'Prepare payment reminders, invoice/receipt/statement shares at /whatsapp and click Prepare & Open WhatsApp.',
      'Review immutable system actions in /audit-logs.',
    ],
    roles: 'Admins manage Settings, Users & Roles; Sales Team prepare dealer WhatsApp messages',
  },
];

export default function UserGuidePage() {
  const [search, setSearch] = React.useState('');
  const filtered = ACTIVE_MODULES.filter((m) =>
    `${m.title} ${m.summary} ${m.steps.join(' ')} ${m.roles}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">HELP CENTRE · 14 ACTIVE MODULES</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">MSR Aroma ERP User Guide</h1>
          <p className="text-sm text-muted-foreground">Accurate instructions covering the 14 production-backed ERP workflows.</p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search guide topics..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((mod) => (
          <Card key={mod.num}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{mod.num}. {mod.title}</CardTitle>
                <Button size="sm" variant="outline" asChild><Link href={mod.route}>Open</Link></Button>
              </div>
              <p className="text-xs text-muted-foreground">{mod.summary}</p>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <ul className="list-disc pl-4 space-y-1">
                {mod.steps.map((s) => <li key={s}>{s}</li>)}
              </ul>
              <p className="pt-1 text-muted-foreground"><strong>Access:</strong> {mod.roles}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
