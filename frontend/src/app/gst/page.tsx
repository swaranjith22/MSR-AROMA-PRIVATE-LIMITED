'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="GST Dashboard"
      category="TAXATION"
      summary="Output GST, Input Tax Credit (ITC), RCM summary, and monthly GSTR-1 / GSTR-3B readiness."
      preservedRequirements={[
  "Zero hardcoded GST rates; CA-verified HSN/SAC rate tables."
]}
    />
  );
}
