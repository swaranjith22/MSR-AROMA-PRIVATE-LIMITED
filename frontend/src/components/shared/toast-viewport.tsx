'use client';

import * as React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';

export function ToastViewport() {
  const toasts = useErpStore((s) => s.toasts);
  const dismissToast = useErpStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[70] flex w-[350px] max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-2.5 rounded-lg border bg-card p-3.5 shadow-elevated',
            t.tone === 'success' && 'border-emerald-200 dark:border-emerald-900',
            t.tone === 'warning' && 'border-amber-200 dark:border-amber-900'
          )}
        >
          {t.tone === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />}
          {t.tone === 'warning' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />}
          {t.tone === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss message"
            className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
