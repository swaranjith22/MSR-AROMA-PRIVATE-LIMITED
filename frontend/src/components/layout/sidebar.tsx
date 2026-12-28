'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SIDEBAR_GROUPS } from '@/constants/navigation';
import { canAccessRoute, EMPLOYEE_SIDEBAR_ITEMS } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';
import { MsrMonogram } from '@/components/shared/msr-monogram';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const collapsed = useErpStore((s) => s.sidebarCollapsed);
  const mobileOpen = useErpStore((s) => s.mobileMenuOpen);
  const setMobileOpen = useErpStore((s) => s.setMobileMenuOpen);
  const currentUser = useErpStore((s) => s.currentUser);
  const logout = useErpStore((s) => s.logout);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const notifications = useErpStore((s) => s.notifications);
  const employeeDraftsByAccount = useErpStore((s) => s.employeeDraftsByAccount);

  const isEmployee = currentUser?.role === 'SALES_EMPLOYEE';

  const pendingApprovalsCount = approvalRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Resubmitted'
  ).length;
  const unreadNotificationsCount = notifications.filter((n) => {
    if (!n.unread) return false;
    return isEmployee ? n.audience === currentUser?.id : n.audience === 'admin';
  }).length;

  const employeePendingSubmissions =
    approvalRequests.filter(
      (r) =>
        r.submittedByAccountId === currentUser?.id &&
        (r.status === 'Pending' || r.status === 'Rejected' || r.status === 'Resubmitted')
    ).length + (employeeDraftsByAccount[currentUser?.id ?? '']?.length ?? 0);

  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const g of SIDEBAR_GROUPS) initial[g.id] = true;
    return initial;
  });

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setMobileOpen(false);
      router.replace('/login');
    }
  };

  const visibleAdminGroups = React.useMemo(() => {
    return SIDEBAR_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!currentUser || !canAccessRoute(currentUser.role, item.href, currentUser.permissions ?? [])) return false;
        if (item.href === '/users' && !currentUser?.permissions?.includes('users:VIEW')) return false;
        if (
          item.href === '/audit-logs' &&
          !currentUser?.permissions?.includes('audit_logs:VIEW')
        ) return false;
        if (item.href === '/roles' && !currentUser?.permissions?.includes('roles:VIEW')) return false;
        if (
          currentUser?.role !== 'SUPER_ADMIN' &&
          currentUser?.role !== 'ADMIN' &&
          item.href === '/settings/approvals'
        ) {
          return false;
        }
        return true;
      }),
    })).filter((g) => g.items.length > 0);
  }, [currentUser]);

  if (!currentUser) return null;
  const activeUser = currentUser;

  const renderSidebarBody = (isMobileDrawer = false) => {
    const isCompact = collapsed && !isMobileDrawer;
    const brandHref = isEmployee ? '/employee/dashboard' : '/dashboard';

    return (
      <div className="flex h-full flex-col bg-sidebar text-slate-200 border-r border-sidebar-border select-none">
        {/* Sidebar Brand Header */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-sidebar-border px-4',
            isCompact ? 'justify-center px-2' : 'justify-between'
          )}
        >
          <Link href={brandHref} className="flex items-center gap-3 min-w-0">
            <MsrMonogram className="h-9 w-9 shrink-0" />
            {!isCompact && (
              <div className="min-w-0 leading-tight">
                <p className="font-heading text-sm font-bold tracking-wide text-white truncate">
                  MSR AROMA
                </p>
                <p className="text-[11px] font-medium text-emerald-300/80 truncate">
                  {isEmployee ? 'Field Sales Portal' : 'Enterprise ERP'}
                </p>
              </div>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation drawer"
              className="rounded-md p-1.5 text-slate-400 hover:bg-sidebar-hover hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scrollable Navigation with slim dark scrollbar */}
        <nav
          aria-label="Primary Sidebar Navigation"
          className="sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 space-y-3"
        >
          {isEmployee ? (
            <div className="space-y-1">
              {!isCompact && (
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  SALES EXECUTIVE MENU
                </p>
              )}
              <div className="space-y-0.5">
                {EMPLOYEE_SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  const badgeCount =
                    item.badgeKey === 'notifications'
                      ? unreadNotificationsCount
                      : item.badgeKey === 'pending_submissions'
                      ? employeePendingSubmissions
                      : 0;

                  const itemNode = item.isLogout ? (
                    <button
                      key="employee-logout"
                      type="button"
                      onClick={handleLogout}
                      className={cn(
                        'group relative flex w-full items-center rounded-md text-xs font-medium text-red-300/90 transition-colors hover:bg-red-950/50 hover:text-red-200 mt-2',
                        isCompact ? 'justify-center h-9 w-11 mx-auto' : 'justify-between px-2.5 py-2'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>
                    </button>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'group relative flex items-center rounded-md text-xs font-medium transition-colors',
                        isCompact ? 'justify-center h-9 w-11 mx-auto' : 'justify-between px-2.5 py-2',
                        active
                          ? 'bg-sidebar-active text-white'
                          : 'text-slate-300 hover:bg-sidebar-hover hover:text-white'
                      )}
                    >
                      {active && (
                        <span
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-gold"
                          aria-hidden="true"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            active
                              ? 'text-emeraldBrand-500'
                              : 'text-slate-400 group-hover:text-emeraldBrand-500'
                          )}
                        />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>
                      {!isCompact && badgeCount > 0 && (
                        <span
                          className={cn(
                            'ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                            active ? 'bg-white/15 text-white' : 'bg-gold/20 text-gold'
                          )}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </Link>
                  );

                  if (isCompact) {
                    return (
                      <Tooltip key={item.label} delayDuration={120}>
                        <TooltipTrigger asChild>{itemNode}</TooltipTrigger>
                        <TooltipContent side="right" className="flex items-center gap-2">
                          <span>{item.label}</span>
                          {badgeCount > 0 && (
                            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                              {badgeCount}
                            </span>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return itemNode;
                })}
              </div>
            </div>
          ) : (
            visibleAdminGroups.map((group) => {
              const isOpen = isCompact ? true : openGroups[group.id] ?? true;

              return (
                <div key={group.id} className="space-y-1">
                  {!group.title ? null : !isCompact ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className="flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200"
                    >
                      <span>{group.title}</span>
                      {isOpen ? (
                        <ChevronDown className="h-3 w-3 opacity-70" />
                      ) : (
                        <ChevronRight className="h-3 w-3 opacity-70" />
                      )}
                    </button>
                  ) : (
                    <div className="mx-2 my-1.5 h-px bg-sidebar-border" />
                  )}

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="overflow-hidden space-y-0.5"
                      >
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active =
                            pathname === item.href ||
                            (item.href === '/dashboard' && pathname === '/') ||
                            pathname.startsWith(`${item.href}/`);

                          const dynamicBadge =
                            item.href === '/approvals'
                              ? pendingApprovalsCount
                              : item.href === '/notifications'
                              ? unreadNotificationsCount
                              : item.badgeCount;

                          const linkNode = (
                            <Link
                              key={item.href}
                              href={item.href}
                              className={cn(
                                'group relative flex items-center rounded-md text-xs font-medium transition-colors',
                                isCompact ? 'justify-center h-9 w-11 mx-auto' : 'justify-between px-2.5 py-2',
                                active
                                  ? 'bg-sidebar-active text-white'
                                  : 'text-slate-300 hover:bg-sidebar-hover hover:text-white'
                              )}
                            >
                              {active && (
                                <span
                                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-gold"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Icon
                                  className={cn(
                                    'h-4 w-4 shrink-0',
                                    active
                                      ? 'text-emeraldBrand-500'
                                      : 'text-slate-400 group-hover:text-emeraldBrand-500'
                                  )}
                                />
                                {!isCompact && <span className="truncate">{item.label}</span>}
                              </span>

                              {!isCompact && dynamicBadge !== undefined && dynamicBadge > 0 && (
                                <span
                                  className={cn(
                                    'ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                                    active
                                      ? 'bg-white/15 text-white'
                                      : 'bg-gold/20 text-gold'
                                  )}
                                >
                                  {dynamicBadge}
                                </span>
                              )}
                            </Link>
                          );

                          if (isCompact) {
                            return (
                              <Tooltip key={item.href} delayDuration={120}>
                                <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                                <TooltipContent side="right" className="flex items-center gap-2">
                                  <span>{item.label}</span>
                                  {dynamicBadge !== undefined && dynamicBadge > 0 && (
                                    <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                      {dynamicBadge}
                                    </span>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            );
                          }

                          return linkNode;
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </nav>

        {/* Bottom User Profile Section */}
        <div className="shrink-0 border-t border-sidebar-border p-3">
          <Link
            href={isEmployee ? '/employee/profile' : '/dashboard'}
            className={cn(
              'flex items-center gap-2.5 rounded-md bg-sidebar-hover/80 p-2 hover:bg-sidebar-hover transition-colors',
              isCompact && 'justify-center p-1.5'
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-white ring-1 ring-gold/40">
              {activeUser.initials}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-xs font-semibold text-white">
                  {activeUser.name}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {activeUser.roleLabel} · {activeUser.employeeId}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 260 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="hidden lg:block shrink-0"
      >
        <div className="fixed inset-y-0" style={{ width: 'inherit' }}>{renderSidebarBody(false)}</div>
      </motion.aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 h-full w-[260px] max-w-[85vw]"
            >
              {renderSidebarBody(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
