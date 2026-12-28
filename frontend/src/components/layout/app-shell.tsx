'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { TooltipProvider } from '@/components/ui/tooltip';
import { canAccessRoute } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { CommandPalette } from './command-palette';
import { QuickCreateDialog, QuickCreateKind } from '@/components/forms/quick-create-dialog';
import { ToastViewport } from '@/components/shared/toast-viewport';
import { MsrMonogram } from '@/components/shared/msr-monogram';

const PUBLIC_SHELLLESS_ROUTES = new Set(['/login', '/unauthorized']);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const hydrated = useErpStore((s) => s.hydrated);
  const isAuthenticated = useErpStore((s) => s.isAuthenticated);
  const currentUser = useErpStore((s) => s.currentUser);
  const hydrateSession = useErpStore((s) => s.hydrateSession);

  const [quickCreateKind, setQuickCreateKind] = React.useState<QuickCreateKind>(null);

  React.useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const isShelllessRoute = PUBLIC_SHELLLESS_ROUTES.has(pathname);

  React.useEffect(() => {
    if (!hydrated) return;

    if (!isAuthenticated || !currentUser) {
      if (pathname !== '/login') {
        router.replace('/login');
      }
      return;
    }

    // The login page must be allowed to display newly issued MFA recovery
    // codes before it redirects a first-time user to change their password.
    if (currentUser.mustChangePassword && pathname !== '/change-password' && pathname !== '/login') {
      router.replace('/change-password');
      return;
    }

    if (!canAccessRoute(currentUser.role, pathname, currentUser.permissions ?? [])) {
      const encoded = encodeURIComponent(pathname);
      router.replace(`/unauthorized?from=${encoded}`);
    }
  }, [currentUser, hydrated, isAuthenticated, pathname, router]);

  if (isShelllessRoute) {
    return (
      <TooltipProvider>
        {children}
        <ToastViewport />
      </TooltipProvider>
    );
  }

  if (!hydrated || !isAuthenticated || !currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-3">
        <MsrMonogram className="h-10 w-10" />
        <p className="text-xs font-medium text-muted-foreground">
          Restoring secure session...
        </p>
      </div>
    );
  }

  if (
    (currentUser.mustChangePassword && pathname !== '/change-password') ||
    !canAccessRoute(currentUser.role, pathname, currentUser.permissions ?? [])
  ) {
    return null;
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen flex bg-background text-foreground">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenQuickCreate={setQuickCreateKind} />
          <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette onSelectQuickCreate={setQuickCreateKind} />
      <QuickCreateDialog
        kind={quickCreateKind}
        onOpenChange={(open) => {
          if (!open) setQuickCreateKind(null);
        }}
      />
      <ToastViewport />
    </TooltipProvider>
  );
}
