'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Palette, ShieldCheck } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/erp/status-badge';
import { FormField } from '@/components/erp/form-field';
import { FileUploadPreview } from '@/components/erp/file-upload-preview';
import { EmptyState, ErrorState, LoadingState } from '@/components/erp/states';
import { ConfirmDialog } from '@/components/erp/dialogs';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { DESIGN_CHECKLIST_ITEMS } from '@/data/mock-erp-data';

export default function DesignSystemPage() {
  const { notify } = usePrototypeToast();
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const completedCount = DESIGN_CHECKLIST_ITEMS.filter((i) => i.status === 'Completed').length;
  const pendingInputCount = DESIGN_CHECKLIST_ITEMS.filter(
    (i) => i.status === 'Pending Client Input'
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">Client Review · UI/UX Design System & Tracker</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Design System & Screen Checklist</h1>
          <p className="text-sm text-muted-foreground">
            Reusable component library, MSR Aroma color tokens (Deep Green + Spice Orange), and screen sign-off tracker.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success">{completedCount} Screens Ready</Badge>
          <Badge variant="spice">{pendingInputCount} Pending Client Input</Badge>
        </div>
      </div>

      <Tabs defaultValue="checklist">
        <TabsList>
          <TabsTrigger value="checklist">Screen Design Checklist ({DESIGN_CHECKLIST_ITEMS.length})</TabsTrigger>
          <TabsTrigger value="tokens">Colors & Typography</TabsTrigger>
          <TabsTrigger value="components">Reusable Components & States</TabsTrigger>
        </TabsList>

        {/* Screen Checklist */}
        <TabsContent value="checklist">
          <Card>
            <CardHeader>
              <CardTitle>Module-Wise Screen Coverage Checklist</CardTitle>
              <CardDescription>
                Click any screen link to inspect it interactively. Items marked Pending Client Input require answers in docs/07-client-clarification-questions.md before final production UI lock.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-y bg-slate-50 text-[11px] uppercase text-muted-foreground">
                      <th className="px-4 py-2.5">Module Group</th>
                      <th className="px-4 py-2.5">Screen Name</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Design / Scope Notes</th>
                      <th className="px-4 py-2.5 text-right">Preview</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {DESIGN_CHECKLIST_ITEMS.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-muted-foreground">{item.moduleGroup}</td>
                        <td className="px-4 py-3 font-semibold text-foreground">{item.screen}</td>
                        <td className="px-4 py-3">
                          <Badge variant={item.status === 'Completed' ? 'success' : 'spice'}>
                            {item.status === 'Completed' && <CheckCircle2 className="h-3 w-3" />}
                            {item.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{item.notes}</td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                            <Link href={item.route}>Open</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tokens */}
        <TabsContent value="tokens" className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                MSR Aroma Color Tokens
              </CardTitle>
              <CardDescription>Clean white/light grey surfaces paired with deep botanical green & subtle spice orange</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border p-3 space-y-2">
                <div className="h-10 rounded-lg bg-primary" />
                <p className="font-semibold">Deep Green Primary (#14532D)</p>
                <p className="text-muted-foreground">Primary CTAs, active nav, financial emphasis</p>
              </div>
              <div className="rounded-xl border p-3 space-y-2">
                <div className="h-10 rounded-lg bg-spice-500" />
                <p className="font-semibold">Spice Orange Accent (#EA580C)</p>
                <p className="text-muted-foreground">Approval badges, alerts, secondary chart series</p>
              </div>
              <div className="rounded-xl border p-3 space-y-2">
                <div className="h-10 rounded-lg bg-background border" />
                <p className="font-semibold">Surface Canvas (#F6F8F6)</p>
                <p className="text-muted-foreground">Low-glare enterprise workspace background</p>
              </div>
              <div className="rounded-xl border p-3 space-y-2">
                <div className="h-10 rounded-lg bg-white border" />
                <p className="font-semibold">Card Surface (#FFFFFF)</p>
                <p className="text-muted-foreground">Crisp tables, KPIs, and modal dialogs</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Formatting & Accessibility Standards
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-lg border bg-slate-50 p-3">
                <p className="font-semibold">Indian Currency (en-IN)</p>
                <p className="font-mono text-sm text-primary mt-1">₹ 38,46,000.00 · ₹ 38.46 L</p>
              </div>
              <div className="rounded-lg border bg-slate-50 p-3">
                <p className="font-semibold">Indian Date Standard (DD/MM/YYYY)</p>
                <p className="font-mono text-sm mt-1">24/12/2026</p>
              </div>
              <div className="rounded-lg border bg-slate-50 p-3">
                <p className="font-semibold">Typography</p>
                <p className="text-muted-foreground mt-1">
                  Plus Jakarta Sans (UI) + JetBrains Mono (SKUs, GSTINs, Invoice Nos, Tabular Numbers)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Components & States */}
        <TabsContent value="components" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Status Badges, Buttons & Form Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status="draft" />
                <StatusBadge status="submitted" />
                <StatusBadge status="approved" />
                <StatusBadge status="posted" />
                <StatusBadge status="rejected" />
                <StatusBadge status="paid" />
                <StatusBadge status="overdue" />
                <StatusBadge status="low_stock" />
                <StatusBadge status="in_transit" />
                <StatusBadge status="pod_pending" />
                <StatusBadge status="reconciled" />
                <StatusBadge status="mismatch" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
                <FormField id="ds-demo" label="Accessible Form Field with Validation Hint" required hint="All amounts validated server-side.">
                  <Input id="ds-demo" defaultValue="MSR-GM-100G" />
                </FormField>
                <div className="flex items-end gap-2">
                  <Button onClick={() => setConfirmOpen(true)}>Test Confirm Dialog</Button>
                  <Button variant="spice" onClick={() => notify('Spice Accent Action', 'Toast simulation triggered.', 'info')}>
                    Test Toast Feedback
                  </Button>
                </div>
              </div>

              <div className="border-t pt-4">
                <FileUploadPreview label="Reusable File Upload & Preview Component" />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <EmptyState
              title="Reusable Empty State"
              description="Shown when search or filters return zero records."
              actionLabel="Reset Filters (Demo)"
              onAction={() => notify('Filters Reset', 'Triggered EmptyState callback.', 'info')}
            />
            <ErrorState
              title="Reusable Error State"
              message="Shown when an API call or permission check fails. Simulated 503/403 recovery panel for client sign-off."
              onRetry={() => notify('Retrying Request', 'Triggered ErrorState retry callback.', 'info')}
            />
          </div>

          <LoadingState label="Reusable Loading Skeleton State" />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Reusable Confirmation Dialog"
        description="Used before irreversible approvals, invoice postings, or send-back actions."
        onConfirm={() => notify('Confirmed', 'Confirmation dialog callback executed.', 'success')}
      />
    </div>
  );
}
