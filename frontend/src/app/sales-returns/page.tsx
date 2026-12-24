'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Sales Returns"
      category="SALES"
      summary="Customer return intake, warehouse QC disposition (saleable vs. scrap), and Credit Note linkage."
      preservedRequirements={[
  "Reference original tax invoice & batch; route physical returns through QC inspection.",
  "Approved returns trigger governed Credit Notes and stock ledger adjustments."
]}
    />
  );
}
