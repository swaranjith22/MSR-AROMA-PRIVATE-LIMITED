'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Calendar,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import {
  ALL_SIDEBAR_ITEMS,
  FINANCIAL_YEARS,
  QUICK_CREATE_ACTIONS,
} from '@/constants/navigation';
import {
  DEMO_ACCOUNTS,
  EMPLOYEE_SIDEBAR_ITEMS,
  FUTURE_DEMO_ROLES,
} from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { QuickCreateKind } from '@/components/forms/quick-create-dialog';

export function Topbar({
  onOpenQuickCreate,
}: {
  onOpenQuickCreate: (kind: QuickCreateKind) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const toggleSidebar = useErpStore((s) => s.toggleSidebar);
  const setMobileMenuOpen = useErpStore((s) => s.setMobileMenuOpen);
  const setCommandOpen = useErpStore((s) => s.setCommandOpen);
  const theme = useErpStore((s) => s.theme);
  const toggleTheme = useErpStore((s) => s.toggleTheme);
  const financialYear = useErpStore((s) => s.financialYear);
  const setFinancialYear = useErpStore((s) => s.setFinancialYear);
  const currentUser = useErpStore((s) => s.currentUser);
  const switchDemoAccount = useErpStore((s) => s.switchDemoAccount);
  const logout = useErpStore((s) => s.logout);
  const notifications = useErpStore((s) => s.notifications);
  const markAllNotificationsRead = useErpStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useErpStore((s) => s.markNotificationRead);
  const pushToast = useErpStore((s) => s.pushToast);

  const [isMac, setIsMac] = React.useState(false);

  React.useEffect(() => {
    if (typeof navigator !== 'undefined') {
      const platform = `${navigator.platform ?? ''} ${navigator.userAgent ?? ''}`.toLowerCase();
      setIsMac(platform.includes('mac'));
    }
  }, []);

  const activeUser = currentUser ?? DEMO_ACCOUNTS[0];
  const isEmployee = activeUser.role === 'SALES_EMPLOYEE';

  const breadcrumbMeta = React.useMemo(() => {
    if (pathname === '/employee/dashboard') {
      return { category: 'SALES PORTAL', label: 'Employee Dashboard', home: '/employee/dashboard' };
    }
    if (pathname === '/employee/submissions') {
      return { category: 'SALES PORTAL', label: 'My Submissions', home: '/employee/dashboard' };
    }
    if (pathname === '/employee/profile') {
      return { category: 'SALES PORTAL', label: 'My Profile', home: '/employee/dashboard' };
    }
    if (pathname === '/settings/approvals') {
      return { category: 'SYSTEM', label: 'Approval Policies', home: '/dashboard' };
    }
    if (isEmployee) {
      const empItem = EMPLOYEE_SIDEBAR_ITEMS.find((i) => i.href === pathname);
      if (empItem) {
        return { category: 'SALES PORTAL', label: empItem.label, home: '/employee/dashboard' };
      }
    }
    const adminItem =
      ALL_SIDEBAR_ITEMS.find((item) => item.href === pathname) ?? ALL_SIDEBAR_ITEMS[0];
    return { category: adminItem.category, label: adminItem.label, home: '/dashboard' };
  }, [isEmployee, pathname]);

  const scopedNotifications = React.useMemo(() => {
    return notifications.filter((n) =>
      isEmployee ? n.audience === activeUser.id : n.audience === 'admin'
    );
  }, [activeUser.id, isEmployee, notifications]);

  const unreadCount = scopedNotifications.filter((n) => n.unread).length;

  const allowedQuickCreate = React.useMemo(() => {
    if (!isEmployee) return QUICK_CREATE_ACTIONS;
    return QUICK_CREATE_ACTIONS.filter(
      (a) => a.id === 'new_invoice' || a.id === 'receive_payment'
    );
  }, [isEmployee]);

  const handleQuickCreateSelect = (id: QuickCreateKind) => {
    if (isEmployee && (id === 'new_invoice' || id === 'receive_payment')) {
      router.push(`/employee/dashboard?quick=${id}`);
      return;
    }
    onOpenQuickCreate(id);
  };

  const handleSwitchDemoAccount = (accountId: string) => {
    const nextRoute = switchDemoAccount(accountId);
    const nextAcc =
      [...DEMO_ACCOUNTS, ...FUTURE_DEMO_ROLES].find((a) => a.id === accountId) ??
      DEMO_ACCOUNTS[0];
    pushToast(`Switched to ${nextAcc.name}`, `${nextAcc.roleLabel} · ${nextAcc.territory}`, 'info');
    router.push(nextRoute);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:px-6">
      {/* Left: Sidebar Toggle + Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 lg:hidden shrink-0"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open mobile navigation"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex h-8 w-8 shrink-0 text-muted-foreground"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar width"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
          <Link
            href={breadcrumbMeta.home}
            className="hidden sm:inline text-muted-foreground hover:text-foreground"
          >
            MSR Aroma
          </Link>
          <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="hidden md:inline text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {breadcrumbMeta.category}
          </span>
          <ChevronRight className="hidden md:inline h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="truncate font-semibold text-foreground">{breadcrumbMeta.label}</span>
        </nav>
      </div>

      {/* Right: Global Search, FY, Quick Create, Bell, Theme, Profile/Demo Switcher */}
      <div className="flex items-center gap-2">
        {/* Global Search + OS-specific Shortcut */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCommandOpen(true)}
          className="h-8 gap-2 text-muted-foreground hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline text-xs">Search ERP...</span>
          <kbd className="hidden sm:inline-flex items-center rounded border bg-secondary px-1.5 py-0.5 text-[10px] font-medium font-sans">
            {isMac ? 'Command + K' : 'Ctrl + K'}
          </kbd>
        </Button>

        {/* Financial Year Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="hidden sm:inline-flex h-8 gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span>{financialYear}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Financial Year</DropdownMenuLabel>
            {FINANCIAL_YEARS.map((fy) => (
              <DropdownMenuItem
                key={fy}
                onClick={() => {
                  setFinancialYear(fy);
                  pushToast('Financial Year Switched', `Metrics updated for ${fy}.`, 'info');
                }}
                className={cn(fy === financialYear && 'bg-secondary font-semibold text-primary')}
              >
                {fy}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Quick Create Menu (Role-Scoped) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              {isEmployee ? 'Field Executive Actions' : 'Quick Create (Prototype)'}
            </DropdownMenuLabel>
            {allowedQuickCreate.map((act) => {
              const Icon = act.icon;
              return (
                <DropdownMenuItem
                  key={act.id}
                  onClick={() => handleQuickCreateSelect(act.id)}
                >
                  <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {isEmployee && act.id === 'receive_payment' ? 'Submit Payment' : act.label}
                  </span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Notification Bell (Role-Scoped) */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="relative h-8 w-8"
              aria-label="Open notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-status-danger text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0">
            <div className="flex items-center justify-between border-b px-4 py-2.5">
              <div>
                <p className="text-xs font-semibold">Notifications</p>
                <p className="text-[11px] text-muted-foreground">{unreadCount} unread alerts</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[11px] text-primary"
                onClick={() => markAllNotificationsRead()}
              >
                Mark all read
              </Button>
            </div>
            <div className="divide-y max-h-72 overflow-y-auto">
              {scopedNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    router.push(n.href);
                  }}
                  className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-secondary/60"
                >
                  <span
                    className={cn(
                      'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                      n.unread ? 'bg-primary' : 'bg-muted-foreground/30'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{n.timeLabel}</p>
                  </div>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Light / Dark Theme Toggle */}
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>

        {/* Profile & Change Demo Account Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-2 pl-1.5 pr-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[11px] font-bold text-white">
                {activeUser.initials}
              </span>
              <div className="hidden md:block text-left leading-none">
                <p className="text-xs font-semibold">{activeUser.name}</p>
                <p className="text-[10px] text-muted-foreground">{activeUser.roleLabel}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 max-h-[82vh] overflow-y-auto">
            <DropdownMenuLabel className="space-y-1 normal-case tracking-normal">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">{activeUser.name}</span>
                <Badge variant="gold">Demo Mode</Badge>
              </div>
              <p className="text-[11px] font-normal text-muted-foreground">
                {activeUser.employeeId} · {activeUser.territory}
              </p>
            </DropdownMenuLabel>

            {isEmployee && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/employee/profile')}>
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span>My Profile & Assigned Dealers</span>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuLabel>Change Demo Account</DropdownMenuLabel>
            {DEMO_ACCOUNTS.map((acc) => (
              <DropdownMenuItem
                key={acc.id}
                onClick={() => handleSwitchDemoAccount(acc.id)}
                className={cn(acc.id === activeUser.id && 'bg-secondary font-semibold text-primary')}
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs">
                    {acc.roleLabel} — {acc.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {acc.employeeId} · {acc.territory}
                  </p>
                </div>
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator />
            <DropdownMenuLabel>Prepared Future Roles (Preview)</DropdownMenuLabel>
            {FUTURE_DEMO_ROLES.slice(0, 6).map((acc) => (
              <DropdownMenuItem
                key={acc.id}
                onClick={() => handleSwitchDemoAccount(acc.id)}
                className={cn(acc.id === activeUser.id && 'bg-secondary font-semibold text-primary')}
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0 opacity-70" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs">{acc.roleLabel}</p>
                  <p className="truncate text-[10px] text-muted-foreground">Role preview</p>
                </div>
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-red-600 focus:text-red-600 dark:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Logout to /login</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
