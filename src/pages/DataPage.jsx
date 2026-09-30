import { useState } from 'react';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import PageHeader from '@/components/common/PageHeader';
import PageLoader from '@/components/common/PageLoader';
import UnderlineTabs from '@/components/common/UnderlineTabs';
import IngestionTab from '@/components/data/IngestionTab';
import ModelsTab from '@/components/data/ModelsTab';
import SourcesTab from '@/components/data/SourcesTab';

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
