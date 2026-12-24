'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Sales Orders"
      category="SALES"
      summary="Order intake with territory price lists, credit-limit checks, and stock reservation."
      preservedRequirements={[
  "Multi-line spice SKU entry with server-authoritative pricing and GST preview.",
  "Automatic routing to Approval Centre when credit limit or discount cap is exceeded."
]}
    />
  );
}
