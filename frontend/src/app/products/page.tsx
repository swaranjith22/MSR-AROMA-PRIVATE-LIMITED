'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Products & SKU"
      category="OPERATIONS"
      summary="Spice catalog (Chilli, Haldi, Coriander, Jeera, Chicken/Mutton/Garam Masala), HSN codes, UOMs & price lists."
      preservedRequirements={[
  "Raw material, packaging material, and finished goods SKUs with pack sizes and reorder thresholds.",
  "Effective-dated channel price lists and historical price preservation on invoices."
]}
    />
  );
}
