import * as React from 'react';
import { Badge } from '@/components/ui/badge';

export type ErpStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'posted'
  | 'rejected'
  | 'cancelled'
  | 'paid'
  | 'partial'
  | 'overdue'
  | 'healthy'
  | 'low_stock'
  | 'near_expiry'
  | 'qc_pass'
  | 'qc_pending'
  | 'qc_hold'
  | 'in_transit'
  | 'delivered'
  | 'pod_pending'
  | 'reconciled'
  | 'mismatch'
  | 'active'
  | 'inactive';

const STATUS_MAP: Record<
  ErpStatus,
  { label: string; variant: 'success' | 'warning' | 'spice' | 'destructive' | 'info' | 'secondary' | 'outline' }
> = {
  draft: { label: 'Draft', variant: 'secondary' },
  submitted: { label: 'Awaiting Approval', variant: 'spice' },
  approved: { label: 'Approved', variant: 'success' },
  posted: { label: 'Posted (Locked)', variant: 'success' },
  rejected: { label: 'Sent Back', variant: 'destructive' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
  paid: { label: 'Paid', variant: 'success' },
  partial: { label: 'Part Paid', variant: 'info' },
  overdue: { label: 'Overdue', variant: 'destructive' },
  healthy: { label: 'Healthy', variant: 'success' },
  low_stock: { label: 'Low Stock', variant: 'spice' },
  near_expiry: { label: 'Near Expiry', variant: 'warning' },
  qc_pass: { label: 'QC Passed', variant: 'success' },
  qc_pending: { label: 'QC Pending', variant: 'warning' },
  qc_hold: { label: 'QC Hold', variant: 'destructive' },
  in_transit: { label: 'In Transit', variant: 'info' },
  delivered: { label: 'Delivered', variant: 'success' },
  pod_pending: { label: 'POD Pending', variant: 'spice' },
  reconciled: { label: 'Reconciled', variant: 'success' },
  mismatch: { label: 'Mismatch', variant: 'destructive' },
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
};

export function StatusBadge({
  status,
  customLabel,
}: {
  status: ErpStatus;
  customLabel?: string;
}) {
  const cfg = STATUS_MAP[status] ?? { label: status, variant: 'outline' as const };
  return (
    <Badge variant={cfg.variant} className="whitespace-nowrap">
      <span
        className="h-1.5 w-1.5 rounded-full bg-current opacity-80"
        aria-hidden="true"
      />
      {customLabel ?? cfg.label}
    </Badge>
  );
}
