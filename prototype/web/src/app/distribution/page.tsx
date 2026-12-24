'use client';

import { Building2, Network, Store, User, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ModuleListView } from '@/components/erp/module-engine/module-list-view';
import { MODULE_REGISTRY } from '@/data/module-registry';

const TIER_CHAIN = [
  { label: 'Company', count: '1 HQ', icon: Building2, sub: 'MSR Aroma Pvt Ltd' },
  { label: 'Super Stockist', count: '8 Partners', icon: Network, sub: 'State / Regional Hubs' },
  { label: 'Distributor', count: '36 Partners', icon: Users, sub: 'District / City Stockists' },
  { label: 'Retailer', count: '1,248 Outlets', icon: Store, sub: 'Kirana & Supermarkets' },
  { label: 'Customer', count: 'B2C / HoReCa', icon: User, sub: 'End Spice Consumers' },
];

export default function DistributionModulePage() {
  return (
    <ModuleListView
      definition={MODULE_REGISTRY.distribution}
      topSlot={
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">5-Tier Distribution Hierarchy</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {TIER_CHAIN.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="rounded-xl border bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-primary" />
                    <Badge variant="secondary" className="text-[10px]">
                      {step.count}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs font-bold">{step.label}</p>
                  <p className="text-[11px] text-muted-foreground">{step.sub}</p>
                </div>
              );
            })}
          </CardContent>
        </Card>
      }
    />
  );
}
