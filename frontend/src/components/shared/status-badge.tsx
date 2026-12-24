import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { TransactionStatus } from '@/types/erp';

const STATUS_STYLE: Record<
  TransactionStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'secondary' | 'outline' }
> = {
  posted: { label: 'Posted', variant: 'success' },
  approved: { label: 'Approved', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  overdue: { label: 'Overdue', variant: 'danger' },
  rejected: { label: 'Rejected', variant: 'danger' },
  draft: { label: 'Draft', variant: 'secondary' },
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const cfg = STATUS_STYLE[status] ?? { label: status, variant: 'outline' as const };
  return (
    <Badge variant={cfg.variant} className="whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {cfg.label}
    </Badge>
  );
}
