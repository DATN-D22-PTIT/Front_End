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
import { windArrowAngle } from '@/utils/meteo';
import { toDate, windDirectionLabel } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { displayDigits, displayUnit, formatMetric, formatMetricDelta, metricLabel, metricMeta, toDisplay, unitSuffix } from '../utils/metrics';

/**
 * Biểu đồ nền và mô phỏng theo giờ của một tỉnh (GET /sessions/{id}/results/{regionCode}) cho chỉ số đang chọn; con trỏ ở
 * giờ đang xem của thanh thời gian, bấm biểu đồ để tua tới giờ đó. Khi chọn gió (windSpeed) hiển thị thêm hàng mũi tên
 * hướng gió bên dưới trục X và tóm tắt nhanh chênh lệch ở đầu khung.
 *
 * @param time      giờ đang xem (ISO) của thanh thời gian
 * @param onTime    (iso) => void
 * @param context   ngữ cảnh i18n của phiên (resultContext)
 */
export default function RegionChart({ sessionId, regionCode, regionName, metric, time, onTime, context }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const meta = metricMeta(metric);
  const isWind = metric === 'windSpeed';
  const query = useMemo(() => (regionCode ? { id: sessionId, regionCode } : null), [sessionId, regionCode]);
  const series = useAdminQuery(simulationApi.regionResults, query, { enabled: Boolean(query) });
  const hours = useMemo(() => (series.data?.regionCode === regionCode ? series.data?.hours ?? [] : []), [series.data, regionCode]);

  const chart = useMemo(() => {
    if (!hours.length) return null;
    const unit = unitSuffix(displayUnit(meta, prefs));
    const digits = displayDigits(meta, prefs);
    const fmt = (v) => formatMeasure(v, Math.max(1, digits), unit);
    const hasDir = isWind && hours.some((h) => h.predicted?.windDirection != null || h.baseline?.windDirection != null);
    return {
      labels: hours.map((h) => formatAxisDayTime(toDate(h.time))),
      series: [
        { key: 'baseline', label: t('result.baseline', { context }), color: SIM_CHART_COLORS.BASELINE, dashed: true, values: hours.map((h) => toDisplay(meta, h.baseline?.[metric], prefs)), format: fmt },
        { key: 'predicted', label: t('result.predicted', { context }), color: SIM_CHART_COLORS.PREDICTED, area: true, values: hours.map((h) => toDisplay(meta, h.predicted?.[metric], prefs)), format: fmt },
      ],
      directions: hasDir
        ? {
            label: t('chart.windDir'),
            color: SIM_CHART_COLORS.PREDICTED,
            values: hours.map((h) => windArrowAngle(h.predicted?.windDirection ?? h.baseline?.windDirection)),
            format: (i) => {
              const pDeg = hours[i]?.predicted?.windDirection;
              const bDeg = hours[i]?.baseline?.windDirection;
              if (pDeg == null && bDeg == null) return '-';
              const pTxt = pDeg != null ? `${windDirectionLabel(pDeg)} (${Math.round(pDeg)}°)` : '-';
              if (bDeg == null || pDeg == null || Math.round(bDeg) === Math.round(pDeg)) return pTxt;
              return `${windDirectionLabel(bDeg)} (${Math.round(bDeg)}°) → ${pTxt}`;
            },
          }
        : undefined,
    };
  }, [hours, isWind, meta, metric, prefs, t, context]);

  const activeIndex = time ? hours.findIndex((h) => toDate(h.time)?.getTime() === toDate(time)?.getTime()) : -1;

  const summary = useMemo(() => {
    if (!hours.length) return null;
    const idx = activeIndex >= 0 ? activeIndex : 0;
    const cur = hours[idx];
    const b = cur?.baseline?.[metric];
    const p = cur?.predicted?.[metric];
    const d = p != null && b != null ? p - b : null;
    let peak = null;
    for (const h of hours) {
      const hb = h.baseline?.[metric];
      const hp = h.predicted?.[metric];
      if (hb == null || hp == null) continue;
      const hd = hp - hb;
      if (!peak || Math.abs(hd) > Math.abs(peak.delta)) peak = { delta: hd, time: h.time };
    }
    return {
      baseline: formatMetric(meta, b, prefs),
      predicted: formatMetric(meta, p, prefs),
      delta: d == null ? '-' : formatMetricDelta(meta, d, prefs),
      deltaTone: d > 0 ? 'tone-text-danger' : d < 0 ? 'tone-text-info' : 'faint',
      bDir: isWind && cur?.baseline?.windDirection != null ? windDirectionLabel(cur.baseline.windDirection) : null,
      pDir: isWind && cur?.predicted?.windDirection != null ? windDirectionLabel(cur.predicted.windDirection) : null,
      peak: peak ? formatMetricDelta(meta, peak.delta, prefs) : null,
      peakTone: peak && peak.delta > 0 ? 'tone-text-danger' : peak && peak.delta < 0 ? 'tone-text-info' : 'faint',
      peakTime: peak ? formatAxisDayTime(toDate(peak.time)) : null,
    };
  }, [activeIndex, hours, isWind, meta, metric, prefs]);

  return (
    <div className="panel">
      <div className="panel__header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{regionName ? t('chart.title', { context, name: regionName }) : t('chart.titleEmpty', { context })}</h3>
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
          <>
            {summary && (
              <div className="sim-chart-stats">
                <div className="sim-stat">
                  <span className="faint">{t('result.baseline', { context })}</span>
                  <b>{summary.baseline}{summary.bDir ? ` · ${summary.bDir}` : ''}</b>
                </div>
                <div className="sim-stat">
                  <span className="faint">{t('result.predicted', { context })}</span>
                  <b>{summary.predicted}{summary.pDir ? ` · ${summary.pDir}` : ''}</b>
                </div>
                <div className="sim-stat">
                  <span className="faint">{t('result.delta')}</span>
                  <b className={summary.deltaTone}>{summary.delta}</b>
                </div>
                <div className="sim-stat">
                  <span className="faint">{t('chart.peakDelta')}</span>
                  <b className={summary.peakTone}>{summary.peak || '-'}</b>
                  {summary.peakTime && <span className="faint">{t('chart.atTime', { time: summary.peakTime })}</span>}
                </div>
              </div>
            )}
            <LineChart
              labels={chart.labels}
              series={chart.series}
              directions={chart.directions}
              height={REGION_CHART_HEIGHT}
              yFormat={(v) => formatNumber(v, displayDigits(meta, prefs))}
              fineScale
              activeIndex={activeIndex >= 0 ? activeIndex : null}
              onSelect={(i) => hours[i] && onTime(hours[i].time)}
              ariaLabel={t('chart.title', { context, name: regionName })}
            />
          </>
        )}
      </div>
    </div>
  );
}
