'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Suppliers"
      category="OPERATIONS"
      summary="Raw spice mandis, packaging vendors, payment terms, GSTINs, and SKU rate agreements."
      preservedRequirements={[
  "Supplier payable ageing, TDS classification, and agreed SKU lead times."
]}
    />
  );
}
