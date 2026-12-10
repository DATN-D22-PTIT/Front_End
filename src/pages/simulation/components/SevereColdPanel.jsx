import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { usePreferences } from '@/hooks/usePreferences';
import { simulationApi } from '@/services/simulationApi';
import { getErrorMessage } from '@/utils/apiError';
import { formatDate } from '@/utils/format';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { formatMetric, metricMeta } from '../utils/metrics';

const TEMP = metricMeta('temp');

/** 'yyyy-MM-dd' (ngày giờ Việt Nam do backend tính) -> Date nửa đêm giờ máy, để định dạng đúng ngày. */
const localDay = (iso) => new Date(`${iso}T00:00:00`);

/**
 * Số tỉnh rét hại theo ngày (GET /sessions/{id}/severe-cold): thực tế so với kịch bản, kèm nhiệt độ trung bình ngày của từng
 * tỉnh. Chỉ dùng cho phiên theo đợt thời tiết có thật.
 *
 * @param context  ngữ cảnh i18n của phiên (resultContext)
 */
export default function SevereColdPanel({ sessionId, context }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const query = useAdminQuery(simulationApi.severeCold, sessionId);
  const days = query.data?.days ?? [];
  const temp = (v) => formatMetric(TEMP, v, prefs);

  return (
    <div className="panel">
      <div className="panel__header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{t('severeCold.title')}</h3>
          {query.data && <span className="faint text-12-5">{t('severeCold.subtitle', { threshold: temp(query.data.thresholdCelsius) })}</span>}
        </div>
      </div>
      <div className="panel__body stack gap-16">
        {query.error && (
          <div className="empty">
            <i className="pi pi-exclamation-circle" />
            <div>{getErrorMessage(query.error, t('severeCold.failed'))}</div>
            <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={query.reload} />
          </div>
        )}
        {!query.error && !days.length && <div className="empty">{query.loading ? t('common:state.loading') : t('severeCold.empty')}</div>}
        <div className="sim-cold-days">
          {days.map((d) => (
            <div key={d.date} className="sim-cold-day">
              <b>{formatDate(localDay(d.date))}</b>
              <div className="sim-cold-day__counts">
                <span className="sim-stat">
                  <span className="faint">{t('result.baseline', { context })}</span>
                  <b>{t('severeCold.count', { count: d.baselineCount })}</b>
                </span>
                <span className="sim-stat">
                  <span className="faint">{t('result.predicted', { context })}</span>
                  <b>{t('severeCold.count', { count: d.predictedCount })}</b>
                </span>
              </div>
              {d.regions.length > 0 && (
                <ul className="sim-cold-day__list">
                  {d.regions.map((r) => (
                    <li key={r.regionCode}>
                      <span>{r.regionName || r.regionCode}</span>
                      <span className="tabular">
                        <span className={r.baselineSevere ? 'tone-text-info' : 'faint'}>{temp(r.baselineMean)}</span>
                        {' → '}
                        <b className={r.predictedSevere ? 'tone-text-info' : ''}>{temp(r.predictedMean)}</b>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
