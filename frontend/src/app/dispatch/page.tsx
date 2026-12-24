'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Dispatch"
      category="OPERATIONS"
      summary="Pick lists, Delivery Challans (DC-*), e-Way Bill readiness, and Proof of Delivery (POD)."
      preservedRequirements={[
  "FEFO batch picking and POD photo/OTP capture synced from Android."
]}
    />
  );
}
