'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Attendance"
      category="PEOPLE"
      summary="Daily attendance tracking across field sales, factory plant, and head office."
      preservedRequirements={[
  "Support field check-in logs, biometric/manual registers, and monthly attendance summaries."
]}
    />
  );
}
