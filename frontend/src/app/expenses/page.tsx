'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Expenses"
      category="FINANCE"
      summary="Transport, fuel, marketing BTL, and vendor expense claims with bill uploads and approvals."
      preservedRequirements={[
  "Mandatory supporting bill preview and configurable approval routing before GL posting."
]}
    />
  );
}
