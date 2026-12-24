'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Sales Invoices"
      category="SALES"
      summary="GST tax invoice billing with two-stage discount approval and immutable ledger posting."
      preservedRequirements={[
  "Dealer selection, Date (DD/MM/YYYY), multiple product rows (Qty, Unit, Rate, Discount %, GST %), automatic calculation.",
  "Discount type, mandatory discount reason, supporting document upload, remarks, Save draft, and Submit for approval.",
  "Discounted employee invoices must pass Discount Approval before Final Billing Approval."
]}
    />
  );
}
