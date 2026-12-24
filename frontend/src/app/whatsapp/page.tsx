'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="WhatsApp"
      category="COMMUNICATION"
      summary="Dealer communication templates for invoices, account statements, and dispatch updates (simulation)."
      preservedRequirements={[
  "No real external WhatsApp messages sent in prototype; requires client-approved BSP integration in production."
]}
    />
  );
}
