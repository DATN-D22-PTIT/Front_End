import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import LineChart from '@/components/ui/LineChart';
import { usePreferences } from '@/hooks/usePreferences';
import { simulationApi } from '@/services/simulationApi';
import { REGION_CHART_HEIGHT, SIM_CHART_COLORS } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatAxisDayTime, formatMeasure, formatNumber } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { displayDigits, displayUnit, metricLabel, metricMeta, toDisplay, unitSuffix } from '../utils/metrics';

/**
 * Biểu đồ nền và mô phỏng theo giờ của một tỉnh (GET /sessions/{id}/results/{regionCode}) cho chỉ số đang chọn; con trỏ ở
 * giờ đang xem của thanh thời gian, bấm biểu đồ để tua tới giờ đó.
 *
 * @param time      giờ đang xem (ISO) của thanh thời gian
 * @param onTime    (iso) => void
 */
export default function RegionChart({ sessionId, regionCode, regionName, metric, time, onTime }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const meta = metricMeta(metric);
  const query = useMemo(() => (regionCode ? { id: sessionId, regionCode } : null), [sessionId, regionCode]);
  const series = useAdminQuery(simulationApi.regionResults, query, { enabled: Boolean(query) });
  const hours = useMemo(() => (series.data?.regionCode === regionCode ? series.data?.hours ?? [] : []), [series.data, regionCode]);

  const chart = useMemo(() => {
    if (!hours.length) return null;
    const unit = unitSuffix(displayUnit(meta, prefs));
    const digits = displayDigits(meta, prefs);
    const fmt = (v) => formatMeasure(v, Math.max(1, digits), unit);
    return {
      labels: hours.map((h) => formatAxisDayTime(toDate(h.time))),
      series: [
        { key: 'baseline', label: t('result.baseline'), color: SIM_CHART_COLORS.BASELINE, dashed: true, values: hours.map((h) => toDisplay(meta, h.baseline?.[metric], prefs)), format: fmt },
        { key: 'predicted', label: t('result.predicted'), color: SIM_CHART_COLORS.PREDICTED, values: hours.map((h) => toDisplay(meta, h.predicted?.[metric], prefs)), format: fmt },
      ],
    };
  }, [hours, meta, metric, prefs, t]);

  const activeIndex = time ? hours.findIndex((h) => toDate(h.time)?.getTime() === toDate(time)?.getTime()) : -1;

  return (
    <div className="panel">
      <div className="panel__header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{regionName ? t('chart.title', { name: regionName }) : t('chart.titleEmpty')}</h3>
          <span className="faint text-12-5">{t('chart.subtitle', { metric: metricLabel(meta), unit: displayUnit(meta, prefs) })}</span>
        </div>
      </div>
      <div className="panel__body">
        {!regionCode && (
          <div className="empty">
            <i className="pi pi-map-marker" />
            {t('chart.choose')}
          </div>
        )}
        {regionCode && series.error && (
          <div className="empty">
            <i className="pi pi-exclamation-circle" />
            <div>{getErrorMessage(series.error, t('chart.failed'))}</div>
            <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={series.reload} />
          </div>
        )}
        {regionCode && !series.error && !chart && (
          <div className="empty">{series.loading ? <ProgressSpinner className="sim-spinner" strokeWidth="4" /> : t('result.noRows')}</div>
        )}
        {regionCode && !series.error && chart && (
          <LineChart
            labels={chart.labels}
            series={chart.series}
            height={REGION_CHART_HEIGHT}
            yFormat={(v) => formatNumber(v, displayDigits(meta, prefs))}
            fineScale
            activeIndex={activeIndex >= 0 ? activeIndex : null}
            onSelect={(i) => hours[i] && onTime(hours[i].time)}
            ariaLabel={t('chart.title', { name: regionName })}
          />
        )}
      </div>
    </div>
  );
}
