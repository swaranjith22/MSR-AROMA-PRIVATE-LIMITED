'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ALL_SIDEBAR_ITEMS, QUICK_CREATE_ACTIONS } from '@/constants/navigation';
import { DEMO_ACCOUNTS, EMPLOYEE_SIDEBAR_ITEMS } from '@/constants/roles';
import {
  BASE_PRODUCT_SALES,
  BASE_RECENT_TRANSACTIONS,
} from '@/data/mock-dashboard-data';
import { getAuthorizedDealersForUser } from '@/services/dealer.service';
import { useErpStore } from '@/store/use-erp-store';
import { formatINR } from '@/lib/formatters';
import { QuickCreateKind } from '@/components/forms/quick-create-dialog';

export function CommandPalette({
  onSelectQuickCreate,
}: {
  onSelectQuickCreate: (kind: QuickCreateKind) => void;
}) {
  const router = useRouter();
  const open = useErpStore((s) => s.commandOpen);
  const setOpen = useErpStore((s) => s.setCommandOpen);
  const currentUser = useErpStore((s) => s.currentUser);
  const dealersList = useErpStore((s) => s.dealers);
  const approvalRequests = useErpStore((s) => s.approvalRequests);
  const employeeDraftsByAccount = useErpStore((s) => s.employeeDraftsByAccount);
  const [query, setQuery] = React.useState('');

  const activeUser = currentUser ?? DEMO_ACCOUNTS[0];
  const isEmployee = activeUser.role === 'SALES_EMPLOYEE';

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
    if (!open) setQuery('');
  }, [open]);

  const q = query.trim().toLowerCase();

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
      if (activeUser.role === 'ADMIN' && item.href === '/users') return false;
      if (
        activeUser.role !== 'SUPER_ADMIN' &&
        activeUser.role !== 'ADMIN' &&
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
  }, [activeUser.role, isEmployee, q]);

  const quickActions = QUICK_CREATE_ACTIONS.filter((a) => {
    if (isEmployee && a.id !== 'new_invoice' && a.id !== 'receive_payment') return false;
    return !q || a.label.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
  }).slice(0, 4);

  const dealers = React.useMemo(() => {
    if (!q) return [];
    const authorized = getAuthorizedDealersForUser(dealersList, currentUser);
    return authorized
      .filter(
        (d) =>
          d.businessName.toLowerCase().includes(q) ||
          d.dealerCode.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [currentUser, dealersList, q]);

  const transactions = React.useMemo(() => {
    if (!q) return [];
    if (isEmployee) {
      const empReqs = approvalRequests.filter((r) => r.submittedByAccountId === activeUser.id);
      const empDrafts = employeeDraftsByAccount[activeUser.id] ?? [];
      const combined = [
        ...empReqs.map((r) => ({
          id: r.id,
          txnId: r.requestId,
          dealer: r.dealerOrSupplierName,
          type: r.requestTypeLabel,
          amount: r.amountPaise / 100,
          href: `/employee/submissions?requestId=${r.requestId}`,
        })),
        ...empDrafts.map((d) => ({
          id: d.id,
          txnId: d.txnId,
          dealer: d.dealerName,
          type: d.type,
          amount: d.amount,
          href: '/employee/submissions',
        })),
      ];
      return combined
        .filter(
          (t) =>
            t.txnId.toLowerCase().includes(q) ||
            t.dealer.toLowerCase().includes(q) ||
            t.type.toLowerCase().includes(q)
        )
        .slice(0, 4);
    }

    return [
      ...approvalRequests
        .filter(
          (r) =>
            r.requestId.toLowerCase().includes(q) ||
            r.dealerOrSupplierName.toLowerCase().includes(q) ||
            r.submittedByName.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .map((r) => ({
          id: r.id,
          txnId: r.requestId,
          dealer: r.dealerOrSupplierName,
          type: `${r.requestTypeLabel} (${r.status})`,
          amount: r.amountPaise / 100,
          href: `/approvals?requestId=${r.requestId}`,
        })),
      ...BASE_RECENT_TRANSACTIONS.filter(
        (t) =>
          t.txnId.toLowerCase().includes(q) ||
          t.dealer.toLowerCase().includes(q) ||
          t.product.toLowerCase().includes(q)
      )
        .slice(0, 3)
        .map((t) => ({
          id: t.id,
          txnId: t.txnId,
          dealer: t.dealer,
          type: t.type,
          amount: t.amount,
          href: '/sales-invoices',
        })),
    ].slice(0, 5);
  }, [activeUser.id, approvalRequests, employeeDraftsByAccount, isEmployee, q]);

  const products = q
    ? BASE_PRODUCT_SALES.filter(
        (p) => p.product.toLowerCase().includes(q) || p.skuCode.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];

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
                ? 'Search your assigned dealers, submissions (INV-2659), spice SKUs, or actions...'
                : 'Search modules, dealers, invoices (INV-2658), spices (Chilli Powder), or actions...'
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
                        if (isEmployee) {
                          router.push(`/employee/dashboard?quick=${act.id}`);
                        } else {
                          onSelectQuickCreate(act.id);
                        }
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

          {transactions.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isEmployee ? 'My Recent Entries' : 'Recent Transactions'}
              </p>
              <div className="space-y-0.5">
                {transactions.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigate(t.href)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-secondary"
                  >
                    <span>
                      <strong className="font-mono">{t.txnId}</strong> · {t.dealer} ({t.type})
                    </span>
                    <span className="font-semibold tabular-nums">{formatINR(t.amount)}</span>
                  </button>
                ))}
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
                      <span className="text-[10px] text-muted-foreground">({d.city})</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {products.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Spice Products
              </p>
              <div className="space-y-0.5">
                {products.map((p) => (
                  <button
                    key={p.skuCode}
                    type="button"
                    onClick={() => navigate('/products')}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-secondary"
                  >
                    <span>
                      <strong className="font-mono">{p.skuCode}</strong> · {p.product}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{formatINR(p.revenue)}</span>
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
