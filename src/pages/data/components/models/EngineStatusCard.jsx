import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import Pill from '@/components/ui/Pill';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import DataErrorState from '../common/DataErrorState';

/**
 * Trạng thái ai-engine (GET /data/models/engine): kết nối được hay không, phiên bản, các model đang nạp, thời điểm kiểm tra.
 * @param engine  kết quả useAdminQuery của dataApi.engine
 */
export default function EngineStatusCard({ engine }) {
  const { t } = useTranslation('data');
  const { data, error, loading, reload } = engine;
  const loaded = data?.loadedModels ?? [];

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title row gap-10">
          <i className="pi pi-microchip-ai" />
          {t('engine.title')}
        </h3>
        <Button
          icon="pi pi-refresh"
          rounded
          text
          aria-label={t('actions.refresh')}
          tooltip={t('actions.refresh')}
          tooltipOptions={{ position: 'left' }}
          onClick={reload}
          loading={loading}
        />
      </div>
      {error && !data ? (
        <DataErrorState error={error} onRetry={reload} />
      ) : (
        <div className="panel__body data-engine">
          <div className="data-engine__facts">
            <div className="stack gap-6px align-items-start">
              <span className="field-label">{t('engine.status')}</span>
              {data ? (
                <Pill tone={data.reachable ? 'success' : 'danger'}>{t(data.reachable ? 'engine.online' : 'engine.offline')}</Pill>
              ) : (
                <Skeleton width="96px" height="24px" />
              )}
            </div>
            <div className="stack gap-6px">
              <span className="field-label">{t('engine.version')}</span>
              <span className="tabular">{data?.version || '-'}</span>
            </div>
            <div className="stack gap-6px">
              <span className="field-label">{t('engine.checkedAt')}</span>
              <span className="tabular">{formatDateTime(toDate(data?.checkedAt))}</span>
            </div>
          </div>
          <div className="stack gap-6px min-w-0">
            <span className="field-label">{t('engine.loadedModels', { count: loaded.length })}</span>
            {loaded.length ? (
              <div className="data-chips">
                {loaded.map((m) => (
                  <Pill key={m.id} tone="brand" plain icon="pi pi-bolt">
                    {`${m.name} ${m.version} · ${t(`modelPurposes.${m.purpose}`, { defaultValue: m.purpose })}`}
                  </Pill>
                ))}
              </div>
            ) : (
              <span className="faint text-12-5">{data?.reachable ? t('engine.noLoaded') : t('engine.offlineHint')}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
