'use client';

import { Ban, ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ModuleListView } from '@/components/erp/module-engine/module-list-view';
import { MODULE_REGISTRY } from '@/data/module-registry';
import { usePrototypeToast } from '@/components/erp/prototype-toast';

export default function CaPortalModulePage() {
  const { notify } = usePrototypeToast();

  return (
    <ModuleListView
      definition={MODULE_REGISTRY['ca-portal']}
      topSlot={
        <Card className="border-forest-100 bg-forest-50/70">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div className="flex items-start gap-2.5 text-forest-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              <div>
                <p className="font-semibold">Restricted CA Portal Isolation & MFA Boundary</p>
                <p className="text-forest-800">
                  CA users can inspect approved invoices/purchases, GSTR-2B matches, and upload filing ARNs. Drafts & operational edits return <code className="font-mono">403 Forbidden</code>.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 bg-white text-red-700 hover:bg-red-50"
              onClick={() =>
                notify(
                  '403 Forbidden (Simulated Security Check)',
                  'CA role cannot mutate sales orders, inventory, or HR records.',
                  'warning'
                )
              }
            >
              <Ban className="h-3.5 w-3.5" />
              Test Blocked Mutation
            </Button>
          </CardContent>
        </Card>
      }
    />
  );
}
