'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Layers } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useErpStore } from '@/store/use-erp-store';

export function PlannedModulePage({
  title,
  category,
  summary,
  preservedRequirements,
}: {
  title: string;
  category: string;
  summary: string;
  preservedRequirements: string[];
}) {
  const currentUser = useErpStore((s) => s.currentUser);
  const isEmployee = currentUser?.role === 'SALES_EMPLOYEE';
  const backHref = isEmployee ? '/employee/dashboard' : '/dashboard';
  const backLabel = isEmployee ? 'Back to My Dashboard' : 'Back to Business Overview';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{isEmployee ? 'SALES PORTAL' : category}</Badge>
            <Badge variant="gold">Scheduled for Subsequent Module Implementation</Badge>
          </div>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{summary}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            Preserved Requirements & Architecture Scope
          </CardTitle>
          <CardDescription>
            {isEmployee
              ? `Scoped for ${currentUser?.name} (${currentUser?.employeeId}) · Full interactive builder will be completed in the next module phase.`
              : 'This route is wired into the application shell while complete module workflows are built in subsequent iterations.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {preservedRequirements.map((req) => (
            <div key={req} className="flex items-start gap-2 rounded-md border bg-secondary/35 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className="text-foreground">{req}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
