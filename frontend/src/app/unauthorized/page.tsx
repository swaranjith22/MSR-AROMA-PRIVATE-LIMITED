'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MsrMonogram } from '@/components/shared/msr-monogram';
import { getDefaultRouteForRole } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';

export default function UnauthorizedPage() {
  const router = useRouter();
  const currentUser = useErpStore((s) => s.currentUser);
  const logout = useErpStore((s) => s.logout);
  const [fromPath, setFromPath] = React.useState<string>('');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const f = new URLSearchParams(window.location.search).get('from') ?? '';
    setFromPath(f);
  }, []);

  const homeHref = currentUser ? getDefaultRouteForRole(currentUser.role) : '/login';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg p-6 sm:p-8 space-y-5 shadow-elevated">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MsrMonogram className="h-9 w-9" />
            <div>
              <p className="font-heading text-sm font-bold text-foreground">MSR AROMA ERP</p>
              <p className="text-[11px] text-muted-foreground">Prototype Access Boundary</p>
            </div>
          </div>
          <Badge variant="danger">403 · Restricted</Badge>
        </div>

        <div className="rounded-lg border border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/30 p-4 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-red-800 dark:text-red-200">
              Module Not Permitted for Active Role
            </p>
            <p className="text-red-700/90 dark:text-red-300/90 leading-relaxed">
              {currentUser ? (
                <>
                  You are signed in as <strong>{currentUser.name}</strong> ({currentUser.roleLabel} ·{' '}
                  <span className="font-mono">{currentUser.role}</span>). Access to{' '}
                  <code className="font-mono font-semibold">{fromPath || 'this route'}</code> is
                  hidden for this role.
                </>
              ) : (
                'Please sign in to access an authorized MSR Aroma ERP workspace.'
              )}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Prototype Note: Frontend route restrictions demonstrate planned role visibility only. Production authorization and PostgreSQL Row-Level Security will be enforced server-side in NestJS.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button asChild className="flex-1 sm:flex-initial">
            <Link href={homeHref}>
              <ArrowLeft className="h-4 w-4" />
              Go to My Dashboard
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              logout();
              router.push('/login');
            }}
          >
            <LogOut className="h-4 w-4" />
            Switch Demo Account
          </Button>
        </div>
      </Card>
    </div>
  );
}
