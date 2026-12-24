'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Performance"
      category="PEOPLE"
      summary="Monthly/quarterly sales & collection targets, achievement %, and incentive accruals."
      preservedRequirements={[
  "Real-time target attainment computed strictly from approved/posted sales and collections."
]}
    />
  );
}
