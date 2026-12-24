'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Payroll"
      category="PEOPLE"
      summary="Salary structures, monthly payroll runs, and incentive payouts (pending Q22 scope confirmation)."
      preservedRequirements={[
  "Configurable Indian statutory components (PF, ESIC, PT, TDS) and summary GL posting."
]}
    />
  );
}
