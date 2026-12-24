'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronRight,
  Command,
  FlaskConical,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { ALL_NAV_ITEMS, NAV_GROUPS } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ModalDialog } from '@/components/erp/dialogs';
import { usePrototypeSession } from '@/lib/prototype-session';
import {
  DEMO_PERSONAS,
  DISTRIBUTION_NODES,
  PRODUCTS_SKUS_DATA,
  SALES_ORDERS_DATA,
} from '@/data/mock-erp-data';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { formatINR } from '@/lib/formatters';

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  href: string;
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: '7 Approvals Pending Decision',
    detail: 'INV-2648 credit override & CL-809 cheque verification awaiting review',
    time: '12 mins ago',
    href: '/approvals',
    unread: true,
  },
  {
    id: 'n-2',
    title: 'Low Stock Alert · 2 SKUs',
    detail: 'Kashmiri Mirch 500g & BOPP 100g pouches below reorder threshold',
    time: '42 mins ago',
    href: '/inventory',
    unread: true,
  },
  {
    id: 'n-3',
    title: 'GSTR-2B · 2 Reconciliation Exceptions',
    detail: 'Nagarjuna Logistics & Sree Lakshmi Cardamom variance flagged for CA',
    time: '2 hours ago',
    href: '/accounting',
    unread: true,
  },
  {
    id: 'n-4',
    title: 'Production Batch PB-225 Ready for QC',
    detail: '1,174 kg Kashmiri Mirch Powder awaiting quality sign-off',
    time: 'Today, 09:30 AM',
    href: '/production',
    unread: false,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { persona, setRole, signOut } = usePrototypeSession();
  const { notify } = usePrototypeToast();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [notifications, setNotifications] = React.useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const isLoginRoute = pathname === '/login';

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  const currentNav =
    ALL_NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? ALL_NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => n.unread).length;

  const q = searchQuery.trim().toLowerCase();
  const matchedNav = ALL_NAV_ITEMS.filter(
    (item) =>
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
  ).slice(0, 5);

  const matchedInvoices = q
    ? SALES_ORDERS_DATA.filter(
        (s) =>
          s.invoiceNo.toLowerCase().includes(q) ||
          s.orderNo.toLowerCase().includes(q) ||
          s.customer.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];

  const matchedSkus = q
    ? PRODUCTS_SKUS_DATA.filter(
        (p) =>
          p.skuCode.toLowerCase().includes(q) ||
          p.productName.toLowerCase().includes(q) ||
          p.hsnCode.includes(q)
      ).slice(0, 4)
    : [];

  const matchedParties = q
    ? DISTRIBUTION_NODES.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.territory.toLowerCase().includes(q)
      ).slice(0, 3)
    : [];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b px-3.5">
        <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm font-bold tracking-tight">
            M
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-foreground">MSR AROMA</span>
                <span className="h-1.5 w-1.5 rounded-full bg-spice-500" aria-hidden="true" />
              </div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Enterprise ERP
              </p>
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex h-8 w-8 text-muted-foreground"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-8 w-8"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Nav links */}
      <nav aria-label="ERP Modules" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'group flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-slate-700 hover:bg-forest-50/80 hover:text-primary'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-white' : 'text-slate-500 group-hover:text-primary'
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!collapsed && item.badge && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                          active
                            ? 'bg-white/20 text-white'
                            : item.badgeTone === 'spice'
                            ? 'bg-spice-100 text-spice-700'
                            : 'bg-forest-100 text-forest-800'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom persona summary */}
      <div className="border-t p-2.5">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl bg-slate-50 p-2 border',
            collapsed && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-spice-500 text-xs font-bold text-white">
            {persona.initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{persona.name}</p>
              <p className="truncate text-[10px] text-muted-foreground">{persona.title}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Persistent Client Approval Prototype Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-forest-950 px-4 py-1.5 text-[11px] text-forest-50">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-3.5 w-3.5 text-spice-500 shrink-0" />
          <span>
            <strong className="font-semibold text-white">CLIENT APPROVAL PROTOTYPE</strong> ·
            Demonstration data only · No live backend, database, or real GST/financial processing
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/design-system"
            className="underline decoration-spice-500 underline-offset-2 hover:text-white"
          >
            Design Checklist
          </Link>
          <Link
            href="/login"
            className="underline decoration-white/40 underline-offset-2 hover:text-white"
          >
            View Login Screen
          </Link>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'hidden lg:block shrink-0 transition-all duration-200',
            collapsed ? 'w-[70px]' : 'w-[260px]'
          )}
        >
          <div className="sticky top-0 h-[calc(100vh-30px)]">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-[270px] max-w-[85vw] h-full">{sidebarContent}</div>
          </div>
        )}

        {/* Main workspace column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation & Breadcrumbs */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/80 lg:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden h-9 w-9 shrink-0"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
                  MSR Aroma ERP
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="truncate font-semibold text-foreground">{currentNav.label}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              {/* Global Search Trigger */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchOpen(true)}
                className="h-9 gap-2 text-muted-foreground hover:text-foreground"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden md:inline text-xs">Global search...</span>
                <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </Button>

              {/* Notifications Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="relative h-9 w-9"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-spice-500 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="flex items-center justify-between border-b px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold">Notifications</p>
                      <p className="text-[11px] text-muted-foreground">
                        {unreadCount} unread prototype alerts
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-[11px] text-primary"
                      onClick={() => {
                        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                        notify('Notifications cleared', 'All demo alerts marked as read.', 'info');
                      }}
                    >
                      Mark all read
                    </Button>
                  </div>
                  <div className="divide-y max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifications((prev) =>
                            prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))
                          );
                          router.push(n.href);
                        }}
                        className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                      >
                        <span
                          className={cn(
                            'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                            n.unread ? 'bg-spice-500' : 'bg-slate-300'
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{n.detail}</p>
                          <p className="mt-1 text-[10px] text-muted-foreground">{n.time}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Role Switcher & Profile Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-2 pl-2 pr-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-white">
                      {persona.initials}
                    </span>
                    <div className="hidden sm:block text-left leading-none">
                      <p className="text-xs font-semibold">{persona.name}</p>
                      <p className="text-[10px] text-muted-foreground">{persona.title}</p>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
                  <DropdownMenuLabel className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">{persona.name}</span>
                      {persona.mfaRequired && (
                        <Badge variant="success" className="text-[10px] px-1.5 py-0">
                          <ShieldCheck className="h-2.5 w-2.5" /> MFA
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] font-normal text-muted-foreground">
                      Scope: {persona.scopeLabel}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Switch Demo Role Persona</DropdownMenuLabel>
                  {DEMO_PERSONAS.map((p) => (
                    <DropdownMenuItem
                      key={p.role}
                      onClick={() => {
                        setRole(p.role);
                        notify(
                          `Switched to ${p.title}`,
                          `Scope preview: ${p.scopeLabel}`,
                          'info'
                        );
                        router.push(p.landingRoute);
                      }}
                      className={cn(p.role === persona.role && 'bg-forest-50 font-semibold text-primary')}
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs">{p.title}</p>
                        <p className="truncate text-[10px] text-muted-foreground">{p.scopeLabel}</p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      signOut();
                      router.push('/login');
                    }}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Exit to Login Screen</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main page content */}
          <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
        </div>
      </div>

      {/* Global Search Dialog */}
      <ModalDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Global ERP Search (Demo)"
        description="Jump to any module, invoice, spice SKU, or distribution partner."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type e.g. 'INV-2651', 'Garam Masala', 'Kohinoor', 'GSTR', 'CA Portal'..."
              className="pl-9"
            />
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Modules & Workspaces
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {matchedNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(item.href);
                      }}
                      className="flex items-start gap-2.5 rounded-lg border p-2.5 text-left hover:border-primary/40 hover:bg-forest-50/50"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">{item.label}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{item.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {matchedInvoices.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sales Orders & Invoices
                </p>
                <div className="space-y-1">
                  {matchedInvoices.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/sales');
                      }}
                      className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span>
                        <strong>{inv.invoiceNo !== '—' ? inv.invoiceNo : inv.orderNo}</strong> ·{' '}
                        {inv.customer}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatINR(inv.grandTotal)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matchedSkus.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Products & SKUs
                </p>
                <div className="space-y-1">
                  {matchedSkus.map((sku) => (
                    <button
                      key={sku.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/products');
                      }}
                      className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span>
                        <strong className="font-mono">{sku.skuCode}</strong> · {sku.productName}
                      </span>
                      <span className="text-muted-foreground">HSN {sku.hsnCode}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matchedParties.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Distribution Partners
                </p>
                <div className="space-y-1">
                  {matchedParties.map((party) => (
                    <button
                      key={party.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/distribution');
                      }}
                      className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span>
                        <strong>{party.name}</strong> ({party.tier})
                      </span>
                      <span className="text-muted-foreground">{party.territory}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
