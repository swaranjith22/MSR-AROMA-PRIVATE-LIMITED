'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ALL_SIDEBAR_ITEMS, VISIBLE_QUICK_CREATE_ACTIONS } from '@/constants/navigation';
import { canAccessRoute, EMPLOYEE_SIDEBAR_ITEMS } from '@/constants/roles';
import { ApiParty, partiesApi } from '@/services/parties-api';
import { useErpStore } from '@/store/use-erp-store';
import { QuickCreateKind } from '@/components/forms/quick-create-dialog';

const QUICK_CREATE_ROUTES: Record<string, string> = {
  new_invoice: '/sales-invoices/new',
  receive_payment: '/payments/new',
  add_dealer: '/dealers',
  add_product: '/products',
};

export function CommandPalette({
  onSelectQuickCreate,
}: {
  onSelectQuickCreate: (kind: QuickCreateKind) => void;
}) {
  const router = useRouter();
  const open = useErpStore((s) => s.commandOpen);
  const setOpen = useErpStore((s) => s.setCommandOpen);
  const currentUser = useErpStore((s) => s.currentUser);
  const [query, setQuery] = React.useState('');
  const [dealers, setDealers] = React.useState<ApiParty[]>([]);

  const isEmployee = currentUser?.role === 'SALES_EMPLOYEE';

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  React.useEffect(() => {
    if (!open) {
      setQuery('');
      setDealers([]);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  React.useEffect(() => {
    if (!open || q.length < 2) {
      setDealers([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      partiesApi.search({ search: q, limit: 5 })
        .then((res) => { if (active) setDealers(res.data); })
        .catch(() => { if (active) setDealers([]); });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, q]);

  const modules = React.useMemo(() => {
    if (isEmployee) {
      return EMPLOYEE_SIDEBAR_ITEMS.filter((i) => !i.isLogout)
        .map((i) => ({ label: i.label, href: i.href, icon: i.icon, category: 'SALES PORTAL' }))
        .filter(
          (item) =>
            !q ||
            item.label.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
        )
        .slice(0, 7);
    }

    return ALL_SIDEBAR_ITEMS.filter((item) => {
      if (!currentUser || !canAccessRoute(currentUser.role, item.href, currentUser.permissions ?? [])) return false;
      if (item.href === '/users' && !currentUser?.permissions?.includes('users:VIEW')) return false;
      if (item.href === '/roles' && !currentUser?.permissions?.includes('roles:VIEW')) return false;
      if (item.href === '/audit-logs' && !currentUser?.permissions?.includes('audit_logs:VIEW')) return false;
      if (
        currentUser?.role !== 'SUPER_ADMIN' &&
        currentUser?.role !== 'ADMIN' &&
        item.href === '/settings/approvals'
      ) {
        return false;
      }
      return (
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [currentUser, isEmployee, q]);

  const quickActions = VISIBLE_QUICK_CREATE_ACTIONS.filter((a) => {
    if (isEmployee && a.id !== 'new_invoice' && a.id !== 'receive_payment') return false;
    return !q || a.label.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
  }).slice(0, 4);

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>

        <div className="flex items-center border-b px-3.5 py-2.5">
          <Search className="mr-2.5 h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEmployee
                ? 'Search your assigned dealers or navigation modules...'
                : 'Search modules, dealers, or quick actions...'
            }
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-8 text-sm"
          />
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3 space-y-4 text-xs">
          {quickActions.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Quick Actions
              </p>
              <div className="grid gap-1 sm:grid-cols-2">
                {quickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        const route = QUICK_CREATE_ROUTES[act.id];
                        if (route) router.push(route);
                        else onSelectQuickCreate(act.id);
                      }}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-secondary"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary">
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-medium text-foreground">
                        {isEmployee && act.id === 'receive_payment' ? 'Submit Payment' : act.label}
                      </span>
                      <Icon className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {modules.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isEmployee ? 'My Navigation' : 'Navigation Modules'}
              </p>
              <div className="space-y-0.5">
                {modules.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => navigate(item.href)}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-secondary"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="font-medium text-foreground">{item.label}</span>
                        <span className="text-[10px] text-muted-foreground">{item.category}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {dealers.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isEmployee ? 'My Assigned Dealers' : 'Dealers & Distributors'}
              </p>
              <div className="space-y-0.5">
                {dealers.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => navigate(`/dealers/${d.id}`)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-secondary"
                  >
                    <span>
                      <strong className="font-mono text-primary">{d.dealerCode}</strong> · {d.businessName}{' '}
                      <span className="text-[10px] text-muted-foreground">({d.city ?? d.state ?? '—'})</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-secondary/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>
            MSR Aroma ERP · {isEmployee ? 'Scoped Sales Executive Search' : 'Global Enterprise Search'}
          </span>
          <span>Esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
