'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Ban, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/erp/states';
import { usePrototypeSession } from '@/lib/prototype-session';
import { getSalesCapabilities, useSalesModule } from '../../sales-store';
import { SalesOrderForm } from '../../_components/sales-form';

export default function EditDraftSalesOrderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { persona } = usePrototypeSession();
  const { orders } = useSalesModule();

  const caps = getSalesCapabilities(persona.role);
  const record = orders.find((o) => o.id === params.id);

  if (!record) {
    return (
      <EmptyState
        title="Sales Order Not Found"
        description="Cannot locate draft record in local prototype state."
        actionLabel="Back to Sales Orders"
        onAction={() => router.push('/sales')}
      />
    );
  }

  if (!caps.canEditDraft) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <Ban className="mx-auto h-8 w-8 text-red-700" />
        <h1 className="text-lg font-bold">403 Restricted — Cannot Edit Draft</h1>
        <p className="text-xs text-muted-foreground">
          Role <strong>{persona.title}</strong> does not have draft editing permission.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/sales/${record.id}`}>Back to Order Details</Link>
        </Button>
      </Card>
    );
  }

  if (record.status !== 'draft') {
    return (
      <Card className="border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-3">
        <Lock className="mx-auto h-8 w-8 text-primary" />
        <h1 className="text-lg font-bold">Record Is Not Editable ({record.status.toUpperCase()})</h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Only records in <strong>Draft</strong> status can be edited.{' '}
          {record.orderNo} is currently <strong>{record.status}</strong> and protected against direct
          mutation.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/sales/${record.id}`}>View Read-Only Details</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="-ml-2 h-7 text-xs">
            <Link href={`/sales/${record.id}`}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {record.orderNo}
            </Link>
          </Button>
          <Badge variant="secondary">Editing Draft</Badge>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          Edit Draft Sales Order — {record.orderNo}
        </h1>
        <p className="text-sm text-muted-foreground">
          Modify party, dates, spice SKU quantities, discounts, or attachments before submitting.
        </p>
      </div>

      <SalesOrderForm mode="edit" existingRecord={record} />
    </div>
  );
}
