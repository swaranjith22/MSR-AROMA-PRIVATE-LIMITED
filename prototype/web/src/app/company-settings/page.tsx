'use client';

import { ModuleListView } from '@/components/erp/module-engine/module-list-view';
import { MODULE_REGISTRY } from '@/data/module-registry';

export default function ModulePage() {
  return <ModuleListView definition={MODULE_REGISTRY['company-settings']} />;
}
