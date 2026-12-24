'use client';

import { useParams } from 'next/navigation';
import { ModuleFormView } from '@/components/erp/module-engine/module-form-view';
import { MODULE_REGISTRY } from '@/data/module-registry';

export default function ModuleEditPage() {
  const params = useParams<{ id: string }>();
  return <ModuleFormView definition={MODULE_REGISTRY['company-settings']} mode="edit" recordId={params.id} />;
}
