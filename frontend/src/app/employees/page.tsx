'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Employees"
      category="PEOPLE"
      summary="Employee directory, reporting manager hierarchy, and territory/beat assignments."
      preservedRequirements={[
  "Role-scoped Employee Dashboard tracking personal approved sales, pending bills, submitted/approved collections, assigned dealer outstanding, and SKU-wise sales."
]}
    />
  );
}
