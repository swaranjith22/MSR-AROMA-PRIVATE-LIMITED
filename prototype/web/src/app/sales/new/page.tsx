'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { usePrototypeSession } from '@/lib/prototype-session';
import { getSalesCapabilities } from '../sales-store';
import { SalesOrderForm } from '../_components/sales-form';

export default function NewSalesOrderPage() {
  const { persona } = usePrototypeSession();
  const caps = getSalesCapabilities(persona.role);

  if (!caps.canCreate) {
    return (
      <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
          <Ban className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold">403 Restricted — Cannot Create Sales Order</h1>
        <p className="mx-auto max-w-md text-xs text-muted-foreground">
          Role <strong>{persona.title}</strong> is read-only / approval-only for Sales Orders.
          Switch to Founder, Admin, Sales Manager, Sales Employee, or Distributor to create an order.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/sales">
              <ArrowLeft className="h-4 w-4" />
              Back to Sales Register
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="-ml-2 h-7 text-xs">
              <Link href="/sales">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sales Orders
              </Link>
            </Button>
            <Badge variant="outline">New Sales Order</Badge>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Create Sales Order & GST Invoice
          </h1>
          <p className="text-sm text-muted-foreground">
            Creating as <strong>{persona.name}</strong> ({persona.title})
          </p>
        </div>
      </div>

      <SalesOrderForm mode="create" />
    </div>
  );
}
