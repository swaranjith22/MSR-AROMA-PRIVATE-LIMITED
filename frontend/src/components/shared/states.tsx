import * as React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function DashboardLoadingSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5 space-y-3">
            <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            <div className="h-7 w-36 animate-pulse rounded bg-muted" />
            <div className="h-8 w-full animate-pulse rounded bg-muted/60" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8 h-[320px] animate-pulse bg-muted/40" />
        <Card className="lg:col-span-4 h-[320px] animate-pulse bg-muted/40" />
      </div>
    </div>
  );
}

export function EmptyStatePanel({
  title = 'No matching records found',
  description = 'Try clearing one or more active dashboard filters.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Inbox className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorStatePanel({
  title = 'Unable to load dashboard view',
  message = 'Simulated error state for prototype verification.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center justify-center border-red-200 bg-red-50/40 dark:border-red-900 dark:bg-red-950/20 p-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </Card>
  );
}
