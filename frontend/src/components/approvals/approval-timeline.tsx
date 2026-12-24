'use client';

import * as React from 'react';
import { CheckCircle2, Clock, History, RotateCcw, XCircle } from 'lucide-react';
import { formatPaiseINR } from '@/lib/money';
import { ApprovalTimelineEventRecord, RequestVersionSnapshot } from '@/types/approvals';
import { cn } from '@/lib/utils';

export function ApprovalTimeline({
  events,
  versionHistory,
}: {
  events: ApprovalTimelineEventRecord[];
  versionHistory: RequestVersionSnapshot[];
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {events.map((ev, idx) => {
          const isLast = idx === events.length - 1;
          const isNegative = ev.outcome === 'negative' || ev.action === 'Rejected';
          const isPositive = ev.outcome === 'positive' || ev.action === 'Approved';
          const isResubmit = ev.action === 'Resubmitted';

          return (
            <div key={ev.id} className="relative flex items-start gap-3">
              {!isLast && (
                <span
                  className="absolute left-[11px] top-6 bottom-[-12px] w-px bg-border"
                  aria-hidden="true"
                />
              )}

              <span
                className={cn(
                  'relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                  isPositive && 'border-primary bg-primary text-white',
                  isNegative &&
                    'border-red-600 bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
                  isResubmit &&
                    'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
                  !isPositive &&
                    !isNegative &&
                    !isResubmit &&
                    'border-border bg-secondary text-muted-foreground'
                )}
              >
                {isPositive ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : isNegative ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : isResubmit ? (
                  <RotateCcw className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
              </span>

              <div className="min-w-0 flex-1 rounded-md border bg-secondary/25 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{ev.action}</span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {ev.date} · {ev.time}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {ev.user} · <span className="font-medium text-foreground/80">{ev.role}</span>
                </p>
                {ev.remarks && (
                  <p className="mt-1 text-[11px] text-foreground leading-snug">{ev.remarks}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {versionHistory.length > 0 && (
        <div className="rounded-md border border-dashed bg-secondary/20 p-3 space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <History className="h-3.5 w-3.5" />
            Preserved Prior Versions ({versionHistory.length})
          </p>
          <div className="space-y-1.5">
            {versionHistory.map((v) => (
              <div
                key={v.version}
                className="rounded border bg-card px-2.5 py-2 text-[11px] space-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Version {v.version}</span>
                  <span className="tabular-nums text-muted-foreground">{v.revisedAt}</span>
                </div>
                <p>
                  Previous Amount: <strong className="tabular-nums">{formatPaiseINR(v.amountPaise)}</strong>
                </p>
                {v.rejectionReason && (
                  <p className="text-red-600 dark:text-red-400">
                    Prior Rejection: {v.rejectionReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
