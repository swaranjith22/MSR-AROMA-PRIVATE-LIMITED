'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Outstanding Balances"
      category="FINANCE"
      summary="Dealer receivables ageing (0-30, 31-60, 61-90, 90+ days) and overdue follow-up."
      preservedRequirements={[
  "Derived strictly from posted invoices minus credit notes and approved/cleared payments.",
  "Quick triggers for payment reminders and A4 Account Statement PDF."
]}
    />
  );
}
