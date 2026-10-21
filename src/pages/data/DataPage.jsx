import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useAuth } from '@/hooks/useAuth';
import { canAccess } from '@/constants/navigation';
import { QUERY_PARAMS } from '@/constants/routes';
import { DATA_TABS, DATA_WRITE_ROLES } from '@/constants/data';
import Pill from '@/components/ui/Pill';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import IngestionTab from './components/ingestion/IngestionTab';
import ObservationsTab from './components/observations/ObservationsTab';
import ExportsTab from './components/exports/ExportsTab';
import ModelsTab from './components/models/ModelsTab';
import SourcesTab from './components/sources/SourcesTab';
import './DataPage.css';

/**
 * Dữ liệu & AI (Module 5), Nhà nghiên cứu + Quản trị viên (RequireAccess): dữ liệu đầu vào (UC5.1), tra cứu dữ liệu thực đo
 * (UC5.2), xuất Excel (UC5.3), phiên bản model AI (UC5.4), nguồn dữ liệu (UC5.5). Nhà nghiên cứu chỉ xem (ẩn nút thêm /
 * sửa / xóa), Quản trị viên đầy đủ. Thẻ đang mở nằm trên URL (?tab=).
 */
export default function DataPage() {
  const { t } = useTranslation('data');
  const { provinces, loading } = useProvinceBoundaries();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get(QUERY_PARAMS.TAB);
  const tab = DATA_TABS.includes(tabParam) ? tabParam : DATA_TABS[0];
  const isAdmin = canAccess({ roles: DATA_WRITE_ROLES }, user);

  const setTab = (key) => setSearchParams(key === DATA_TABS[0] ? {} : { [QUERY_PARAMS.TAB]: key }, { replace: true });
  const showExports = () => setTab('exports');

  if (loading) return <PageLoader />;

  const tabs = DATA_TABS.map((key) => ({ key, label: t(`tabs.${key}`) }));
  const badge = !isAdmin && (
    <Pill tone="info" plain icon="pi pi-eye">
      {t('page.readOnly')}
    </Pill>
  );

  return (
    <div className="page">
      <ConfirmDialog />
      <PageHeader title={t('page.title')} subtitle={t('page.subtitle')} badge={badge} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'ingestion' && <IngestionTab provinces={provinces} onExportCreated={showExports} />}
      {tab === 'observations' && <ObservationsTab provinces={provinces} onExportCreated={showExports} />}
      {tab === 'exports' && <ExportsTab provinces={provinces} isAdmin={isAdmin} />}
      {tab === 'models' && <ModelsTab isAdmin={isAdmin} />}
      {tab === 'sources' && <SourcesTab isAdmin={isAdmin} />}
    </div>
  );
}
