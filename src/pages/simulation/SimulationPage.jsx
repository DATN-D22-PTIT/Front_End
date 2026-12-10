import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Button } from 'primereact/button';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { DEFAULT_LOCATION } from '@/constants/location';
import { QUERY_PARAMS } from '@/constants/routes';
import { SIM_ADMIN_ROLE, SIM_QUERY, SIM_TAB_KEYS, SIM_TABS } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import PageHeader from '@/components/ui/PageHeader';
import PageLoader from '@/components/ui/PageLoader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import { useSimulationMeta } from './hooks/useSimulationMeta';
import EventRunner from './components/EventRunner';
import SavedTab from './components/SavedTab';
import ScenarioEditor from './components/ScenarioEditor';
import SessionDetail from './components/SessionDetail';
import './SimulationPage.css';

/**
 * Mô phỏng giả định "what-if" (Module 3, Nhà nghiên cứu / Quản trị viên; simulation-service). Ba thẻ: "Đợt thời tiết có thật"
 * (mặc định; đổi độ mạnh khối không khí lạnh của một đợt đã xảy ra), "Tự đặt thông số" (tạo / sửa kịch bản, chạy bằng model AI
 * đã triển khai) và "Phiên đã lưu" (phiên, kịch bản; mở chi tiết phiên với bản đồ kết quả, so sánh thực tế, xuất Excel). Trạng
 * thái trên URL: ?tab=events|new|saved, ?session=<id>, ?scenario=<id>, ?region=<mã tỉnh>.
 */
export default function SimulationPage() {
  const { t } = useTranslation('simulation');
  const { user } = useAuth();
  const { prefs } = usePreferences();
  const [searchParams, setSearchParams] = useSearchParams();
  const { geojson, provinces, loading, error: boundariesError, reload: reloadBoundaries } = useProvinceBoundaries();
  const meta = useSimulationMeta();

  const sessionId = searchParams.get(SIM_QUERY.SESSION);
  const scenarioId = searchParams.get(SIM_QUERY.SCENARIO);
  const tabParam = searchParams.get(QUERY_PARAMS.TAB);
  // Mở sửa kịch bản (?scenario) hoặc từ trang khác kèm tỉnh (?region): thẻ tự đặt thông số.
  const defaultTab = scenarioId || searchParams.get(QUERY_PARAMS.REGION) ? SIM_TABS.NEW : SIM_TABS.EVENTS;
  const tab = sessionId ? SIM_TABS.SAVED : SIM_TAB_KEYS.includes(tabParam) ? tabParam : defaultTab;
  const isAdmin = Boolean(user?.roles?.includes(SIM_ADMIN_ROLE));
  const initialRegion = searchParams.get(QUERY_PARAMS.REGION) || prefs.defaultRegion?.code || DEFAULT_LOCATION.code;

  const go = (params) => setSearchParams(params, { replace: false });
  const setTab = (key) => go(key === SIM_TABS.EVENTS ? {} : { [QUERY_PARAMS.TAB]: key });
  const openSession = (id) => go({ [QUERY_PARAMS.TAB]: SIM_TABS.SAVED, [SIM_QUERY.SESSION]: id });
  const editScenario = (id) => go({ [SIM_QUERY.SCENARIO]: id });
  const newScenario = () => go({ [QUERY_PARAMS.TAB]: SIM_TABS.NEW });
  const savedScenario = (id) => setSearchParams({ [SIM_QUERY.SCENARIO]: id }, { replace: true });
  const backToSaved = () => go({ [QUERY_PARAMS.TAB]: SIM_TABS.SAVED });

  const tabs = [
    { key: SIM_TABS.EVENTS, label: t('tabs.events'), icon: 'pi pi-calendar' },
    { key: SIM_TABS.NEW, label: scenarioId ? t('tabs.edit') : t('tabs.new'), icon: 'pi pi-sliders-h' },
    { key: SIM_TABS.SAVED, label: t('tabs.saved'), icon: 'pi pi-history' },
  ];

  const catalogError = meta.params.error || meta.limits.error;
  const catalogLoading = (meta.params.loading && !meta.params.data) || (meta.limits.loading && !meta.limits.data);

  let content;
  if (tab === SIM_TABS.EVENTS) {
    content = <EventRunner onOpenSession={openSession} />;
  } else if (loading || (tab === SIM_TABS.NEW && catalogLoading)) {
    content = <PageLoader message={t('page.loading')} />;
  } else if (boundariesError && !geojson) {
    content = (
      <div className="panel empty" role="alert">
        <i className="pi pi-exclamation-circle" />
        <div>{getErrorMessage(boundariesError, t('page.boundariesFailed'))}</div>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={reloadBoundaries} />
      </div>
    );
  } else if (sessionId) {
    content = (
      <SessionDetail key={sessionId} sessionId={sessionId} meta={meta} geojson={geojson} provinces={provinces} onBack={backToSaved} onEditScenario={editScenario} />
    );
  } else if (tab === SIM_TABS.SAVED) {
    content = <SavedTab isAdmin={isAdmin} meta={meta} provinces={provinces} onOpenSession={openSession} onEditScenario={editScenario} />;
  } else if (catalogError) {
    content = (
      <div className="panel empty" role="alert">
        <i className="pi pi-exclamation-circle" />
        <div>{getErrorMessage(catalogError, t('page.catalogFailed'))}</div>
        <Button
          label={t('common:actions.retry')}
          icon="pi pi-refresh"
          size="small"
          text
          onClick={() => {
            meta.params.reload();
            meta.limits.reload();
          }}
        />
      </div>
    );
  } else {
    content = (
      <ScenarioEditor
        meta={meta}
        geojson={geojson}
        provinces={provinces}
        editId={scenarioId}
        initialRegion={initialRegion}
        onSaved={savedScenario}
        onNew={newScenario}
        onOpenSession={openSession}
      />
    );
  }

  return (
    <div className="page">
      <ConfirmDialog />
      <PageHeader title={t('page.title')} subtitle={t('page.subtitle')} />
      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      {content}
    </div>
  );
}
