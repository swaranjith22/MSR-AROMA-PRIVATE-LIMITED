'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Settings"
      category="SYSTEM"
      summary="Company profile, branches, GSTINs, voucher numbering, approval policies, and backup SLA settings."
      preservedRequirements={[
  "Configurable Indian FY settings and CA-confirmed statutory rules."
]}
    />
  );
}
