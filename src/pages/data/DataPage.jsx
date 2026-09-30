import { useState } from 'react';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import IngestionTab from '@/pages/data/components/IngestionTab';
import ModelsTab from '@/pages/data/components/ModelsTab';
import SourcesTab from '@/pages/data/components/SourcesTab';

const TABS = [
  { key: 'ingestion', label: 'Tra cứu dữ liệu' },
  { key: 'models', label: 'Model AI' },
  { key: 'sources', label: 'Nguồn dữ liệu' },
];

/** Quản lý dữ liệu và AI (Module 5). */
export default function DataPage() {
  const { provinces, loading } = useProvinceBoundaries();
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('ingestion');
  const isAdmin = user?.roles.includes('ADMIN');

  if (loading) return <PageLoader />;

  return (
    <div className="page">
      <PageHeader title="Tra cứu dữ liệu khí tượng" subtitle="Theo dõi dữ liệu đầu vào, phiên bản model AI và nguồn dữ liệu." />
      <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'ingestion' && <IngestionTab provinces={provinces} toast={toast} />}
      {tab === 'models' && <ModelsTab isAdmin={isAdmin} toast={toast} />}
      {tab === 'sources' && <SourcesTab isAdmin={isAdmin} toast={toast} />}
    </div>
  );
}
