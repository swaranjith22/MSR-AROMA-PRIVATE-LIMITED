'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Receive Payments"
      category="FINANCE"
      summary="Cash, UPI, bank transfer, and cheque collections with proof attachments and approval gates."
      preservedRequirements={[
  "Pending/submitted collections do not reduce official customer outstanding until approved by Accounts.",
  "Invoice-wise payment allocation and cheque bounce reversal tracking."
]}
    />
  );
}
