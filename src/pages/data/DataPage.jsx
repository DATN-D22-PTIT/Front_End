import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import IngestionTab from './components/IngestionTab';
import ModelsTab from './components/ModelsTab';
import SourcesTab from './components/SourcesTab';
import './DataPage.css';

const TAB_KEYS = ['ingestion', 'models', 'sources'];

/** Quản lý dữ liệu và AI (Module 5). */
export default function DataPage() {
  const { t } = useTranslation('data');
  const { provinces, loading } = useProvinceBoundaries();
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('ingestion');
  const isAdmin = user?.roles.includes('ADMIN');

  if (loading) return <PageLoader />;

  const tabs = TAB_KEYS.map((key) => ({ key, label: t(`tabs.${key}`) }));

  return (
    <div className="page">
      <PageHeader title={t('page.title')} subtitle={t('page.subtitle')} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'ingestion' && <IngestionTab provinces={provinces} toast={toast} />}
      {tab === 'models' && <ModelsTab isAdmin={isAdmin} toast={toast} />}
      {tab === 'sources' && <SourcesTab isAdmin={isAdmin} toast={toast} />}
    </div>
  );
}
