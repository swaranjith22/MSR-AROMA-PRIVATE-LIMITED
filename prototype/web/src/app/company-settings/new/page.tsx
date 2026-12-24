'use client';

import { ModuleFormView } from '@/components/erp/module-engine/module-form-view';
import { MODULE_REGISTRY } from '@/data/module-registry';

export default function ModuleNewPage() {
  return <ModuleFormView definition={MODULE_REGISTRY['company-settings']} mode="create" />;
}
