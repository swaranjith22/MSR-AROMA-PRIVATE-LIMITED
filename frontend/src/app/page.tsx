'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { getDefaultRouteForRole } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { MsrMonogram } from '@/components/shared/msr-monogram';

export default function HomePage() {
  const router = useRouter();
  const hydrated = useErpStore((s) => s.hydrated);
  const isAuthenticated = useErpStore((s) => s.isAuthenticated);
  const currentUser = useErpStore((s) => s.currentUser);

  React.useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || !currentUser) {
      router.replace('/login');
      return;
    }
    router.replace(currentUser.mustChangePassword ? '/change-password' : getDefaultRouteForRole(currentUser.role));
  }, [currentUser, hydrated, isAuthenticated, router]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
      <MsrMonogram className="h-10 w-10" />
      <p className="text-xs text-muted-foreground">Redirecting to MSR Aroma ERP...</p>
    </div>
  );
}
