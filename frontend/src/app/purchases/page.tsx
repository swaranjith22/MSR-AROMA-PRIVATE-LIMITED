'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Purchases"
      category="OPERATIONS"
      summary="Purchase Orders, Goods Receipt Notes (GRNs + QC), and 3-way matched Purchase Invoices."
      preservedRequirements={[
  "Batch & expiry capture on inbound raw whole spices and packaging materials.",
  "Input CGST/SGST/IGST capture linked to GSTR-2B reconciliation."
]}
    />
  );
}
