'use client';

import { PlannedModulePage } from '@/components/shared/planned-module-page';

export default function ModulePlaceholderPage() {
  return (
    <PlannedModulePage
      title="User Management"
      category="SYSTEM"
      summary="ERP user accounts, RBAC role assignments, MFA enforcement, and territory/party/warehouse scopes."
      preservedRequirements={[
  "Super Admin privilege control and active refresh-session revocation."
]}
    />
  );
}
