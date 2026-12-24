'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Schemes & Discounts"
      category="SALES"
      summary="Trade promotion slabs, free-goods bonus schemes, turnover rebates, and discount caps."
      preservedRequirements={[
  "Channel-specific and date-effective trade schemes with CA-verified GST valuation rules.",
  "Role-based discount thresholds routing exceptions to Sales Manager / Admin."
]}
    />
  );
}
