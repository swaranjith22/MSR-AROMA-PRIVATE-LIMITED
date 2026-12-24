'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Reports"
      category="ANALYTICS"
      summary="On-demand and scheduled PDF & Excel exports across all ERP modules."
      preservedRequirements={[
  "Sales, GST, inventory ageing, party statements, P&L, and Balance Sheet exports respecting user scopes."
]}
    />
  );
}
