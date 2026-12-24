'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="User Guide"
      category="SYSTEM"
      summary="Role-specific ERP SOPs, keyboard shortcuts (Ctrl+K), and pre-development documentation links."
      preservedRequirements={[
  "Step-by-step onboarding guides for Founder, Sales, Warehouse, Accountant, and CA users."
]}
    />
  );
}
