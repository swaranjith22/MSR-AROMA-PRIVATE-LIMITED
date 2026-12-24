'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Account Ledger"
      category="FINANCE"
      summary="Party and general ledger running balances with A4 Account Statement PDF generation."
      preservedRequirements={[
  "Account Statement A4 PDF with MSR Aroma branding, dealer details, statement period, Opening balance, Debit, Credit, Running balance, and Closing outstanding.",
  "Date-range filtering and Excel export."
]}
    />
  );
}
