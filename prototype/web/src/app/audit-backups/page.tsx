'use client';

import * as React from 'react';
import { DatabaseBackup, Play } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ModuleListView } from '@/components/erp/module-engine/module-list-view';
import { MODULE_REGISTRY } from '@/data/module-registry';
import { usePrototypeToast } from '@/components/erp/prototype-toast';

export default function AuditBackupsModulePage() {
  const { notify } = usePrototypeToast();
  const [drillTime, setDrillTime] = React.useState('24/12/2026, 04:00 AM (Verified)');

  return (
    <ModuleListView
      definition={MODULE_REGISTRY['audit-backups']}
      topSlot={
        <Card className="border-forest-100 bg-forest-50/50">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <DatabaseBackup className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              <div>
                <p className="font-semibold">Automated PostgreSQL 16 WAL & S3 Snapshot Backups</p>
                <p className="text-muted-foreground">
                  Latest Verified Restore Drill: <strong>{drillTime}</strong> · Target RPO 15m / RTO 2h (SLA TBD).
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setDrillTime('24/12/2026, Just Now (Passed)');
                notify(
                  'Restore Drill Simulated',
                  'Encrypted PostgreSQL snapshot & WAL checksum verified cleanly.',
                  'success'
                );
              }}
            >
              <Play className="h-3.5 w-3.5" />
              Simulate Restore Drill
            </Button>
          </CardContent>
        </Card>
      }
    />
  );
}
