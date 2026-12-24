'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="CA Portal"
      category="TAXATION"
      summary="MFA-protected restricted Chartered Accountant workspace for approved financial & GST artifacts."
      preservedRequirements={[
  "Strict isolation: approved/posted invoices, purchases, and statements only; operational mutations blocked (403)."
]}
    />
  );
}
