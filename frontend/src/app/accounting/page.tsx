'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Accounting"
      category="FINANCE"
      summary="Double-entry Chart of Accounts, balanced journals, Trial Balance, P&L, Balance Sheet, and Bank Reconciliation."
      preservedRequirements={[
  "Enforce SUM(debit) = SUM(credit) and immutable posted journals corrected only via reversals.",
  "Period locks blocking backdated entries into closed GST/financial months."
]}
    />
  );
}
