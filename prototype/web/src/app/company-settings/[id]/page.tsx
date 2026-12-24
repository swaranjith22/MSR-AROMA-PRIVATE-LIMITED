'use client';

import { useParams } from 'next/navigation';
import { ModuleDetailView } from '@/components/erp/module-engine/module-detail-view';
import { MODULE_REGISTRY } from '@/data/module-registry';

export default function ModuleDetailPage() {
  const params = useParams<{ id: string }>();
  return <ModuleDetailView definition={MODULE_REGISTRY['company-settings']} recordId={params.id} />;
}
