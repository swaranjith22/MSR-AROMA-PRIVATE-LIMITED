'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Business Intelligence"
      category="ANALYTICS"
      summary="Deep-dive regional, SKU margin, distributor lift, and working-capital analytics."
      preservedRequirements={[
  "Cross-period trend comparisons and custom slice-and-dice filters."
]}
    />
  );
}
