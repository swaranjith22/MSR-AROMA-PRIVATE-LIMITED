'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="GST Reconciliation"
      category="TAXATION"
      summary="GSTR-2B portal JSON import and automated matching against Purchase Register."
      preservedRequirements={[
  "Flag exact matches, value mismatches, missing in 2B, and missing in books."
]}
    />
  );
}
