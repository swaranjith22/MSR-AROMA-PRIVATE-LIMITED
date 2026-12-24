'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Payment Reminders"
      category="COMMUNICATION"
      summary="Automated & manual overdue payment reminder logs linked to dealer outstanding balances."
      preservedRequirements={[
  "Track reminder history and scheduled follow-ups without altering ledger balances."
]}
    />
  );
}
