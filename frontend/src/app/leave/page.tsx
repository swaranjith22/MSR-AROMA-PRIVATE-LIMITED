'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Leave Management"
      category="PEOPLE"
      summary="Leave types, annual quota balances, and manager approval workflows."
      preservedRequirements={[
  "Leave request submission, balance validation, and approval delegation."
]}
    />
  );
}
