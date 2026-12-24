'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DEMO_ACCOUNTS } from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const router = useRouter();
  const currentUser = useErpStore((s) => s.currentUser);
  const notifications = useErpStore((s) => s.notifications);
  const markAllNotificationsRead = useErpStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useErpStore((s) => s.markNotificationRead);

  const activeUser = currentUser ?? DEMO_ACCOUNTS[0];
  const isEmployee = activeUser.role === 'SALES_EMPLOYEE';

  const visibleNotifications = React.useMemo(
    () =>
      notifications.filter((n) =>
        isEmployee ? n.audience === activeUser.id : n.audience === 'admin'
      ),
    [activeUser.id, isEmployee, notifications]
  );

  const unreadCount = visibleNotifications.filter((n) => n.unread).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline">IN-APP ALERTS</Badge>
            <Badge variant={unreadCount > 0 ? 'warning' : 'success'}>
              {unreadCount} Unread
            </Badge>
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEmployee
              ? `Real-time approval decisions, rejections & quota alerts for ${activeUser.name}.`
              : 'Real-time approval queue requests, cheque clearances, resubmissions & stock alerts.'}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={() => markAllNotificationsRead()}
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark All Read
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            Activity Feed ({visibleNotifications.length})
          </CardTitle>
          <CardDescription>
            Click any notification to mark it read and open the linked transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y p-0">
          {visibleNotifications.map((n) => {
            const targetHref =
              n.requestId && !isEmployee
                ? `/approvals?requestId=${n.requestId}`
                : n.requestId && isEmployee
                ? `/employee/submissions?requestId=${n.requestId}`
                : n.href;

            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  router.push(targetHref);
                }}
                className={cn(
                  'flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-secondary/50',
                  n.unread && 'bg-accent/20'
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={cn(
                      'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full',
                      n.unread ? 'bg-primary' : 'bg-muted-foreground/30'
                    )}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                    <p className="text-[11px] text-muted-foreground">{n.timeLabel}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary shrink-0">
                  Open <ExternalLink className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
