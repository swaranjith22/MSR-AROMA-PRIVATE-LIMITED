'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="Dealers & Customers"
      category="SALES"
      summary="5-tier distribution hierarchy (Company → Super Stockist → Distributor → Retailer → Customer) and dealer profiles."
      preservedRequirements={[
  "Dealer profile displaying Opening balance, Total billed, Total paid, Total returns, Outstanding balance, and Last payment.",
  "Quick actions: Add invoice, Receive payment, Add sales return, Account statement PDF, WhatsApp statement/reminder, Call dealer, Edit details.",
  "Account ledger, SKU-wise sales, and Transactions tabs with DD/MM/YYYY date filters and Excel export."
]}
    />
  );
}
