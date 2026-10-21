import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import LineChart from '@/components/ui/LineChart';
import Pill from '@/components/ui/Pill';
import { usePreferences } from '@/hooks/usePreferences';
import { simulationApi } from '@/services/simulationApi';
import { BASELINE_PREVIEW, BASELINE_SOURCES, DEFAULT_SIM_METRIC, SIM_CHART_COLORS, SIM_METRICS } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatAxisDayTime, formatMeasure, formatNumber } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { useDebouncedValue } from '@/pages/admin/hooks/useDebouncedValue';
import { displayDigits, displayUnit, metricMeta, toDisplay, unitSuffix } from '../utils/metrics';
import MetricSwitch from './MetricSwitch';

const MISSING = 'MISSING';
const isNum = (v) => v != null && Number.isFinite(Number(v));
const hasValues = (h) => SIM_METRICS.some((m) => isNum(h[m.key]));

/**
 * Xem trước số liệu nền (GET /simulation/baseline) của vùng và thời gian đang chọn: biểu đồ một chỉ số (từng tỉnh khi ít
 * tỉnh, trung bình khi nhiều) và số giờ theo nguồn (dự báo / lưu trữ dự báo / thực đo / thiếu).
 *
 * @param regionCodes  mã tỉnh của vùng áp dụng (ước tính phía client)
 * @param start        Date bắt đầu; hours: số giờ
 */
export default function BaselinePreview({ regionCodes, start, hours }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const [metric, setMetric] = useState(DEFAULT_SIM_METRIC);

  // Khóa chuỗi (ổn định giữa các lần render) của truy vấn; chỉ gọi API khi người dùng ngừng chỉnh một lúc.
  const queryKey =
    regionCodes.length && start && hours > 0
      ? JSON.stringify({ regionCodes: [...regionCodes].sort(), start: start.toISOString(), hours })
      : null;
  const debouncedKey = useDebouncedValue(queryKey, BASELINE_PREVIEW.DEBOUNCE_MS);
  const debounced = useMemo(() => (debouncedKey ? JSON.parse(debouncedKey) : null), [debouncedKey]);
  const baseline = useAdminQuery(simulationApi.baseline, debounced, { enabled: Boolean(debounced) });

  const meta = metricMeta(metric);
  const regions = useMemo(() => (debounced && Array.isArray(baseline.data) ? baseline.data : []), [baseline.data, debounced]);

  const chart = useMemo(() => {
    const times = regions[0]?.hours?.map((h) => h.time) ?? [];
    if (!times.length) return null;
    const labels = times.map((iso) => formatAxisDayTime(toDate(iso)));
    const valuesOf = (r) => times.map((iso) => toDisplay(meta, r.hours?.find((h) => h.time === iso)?.[metric], prefs));
    const unit = unitSuffix(displayUnit(meta, prefs));
    const fmt = (v) => formatMeasure(v, displayDigits(meta, prefs), unit);
    if (regions.length <= BASELINE_PREVIEW.MAX_SERIES) {
      return {
        labels,
        series: regions.map((r, i) => ({
          key: r.regionCode,
          label: r.regionName || r.regionCode,
          color: SIM_CHART_COLORS.REGIONS[i % SIM_CHART_COLORS.REGIONS.length],
          values: valuesOf(r),
          format: fmt,
        })),
      };
    }
    const all = regions.map(valuesOf);
    const mean = times.map((_, i) => {
      const xs = all.map((v) => v[i]).filter(isNum);
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
    });
    return {
      labels,
      series: [{ key: 'mean', label: t('baseline.mean', { count: regions.length }), color: SIM_CHART_COLORS.BASELINE, values: mean, format: fmt }],
    };
  }, [regions, meta, metric, prefs, t]);

  const sources = useMemo(() => {
    const counts = {};
    regions.forEach((r) =>
      (r.hours || []).forEach((h) => {
        const key = h.source && hasValues(h) ? h.source : MISSING;
        counts[key] = (counts[key] || 0) + 1;
      }),
    );
    return counts;
  }, [regions]);

  const pending = Boolean(queryKey) && (baseline.loading || queryKey !== debouncedKey);

  return (
    <div className="panel mt-4">
      <div className="panel__header sim-panel-header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{t('baseline.title')}</h3>
          <span className="faint text-12-5">{t('baseline.subtitle')}</span>
        </div>
        <MetricSwitch value={metric} onChange={setMetric} />
      </div>
      <div className="panel__body">
        {!queryKey && (
          <div className="empty">
            <i className="pi pi-map" />
            {t('baseline.chooseArea')}
          </div>
        )}
        {queryKey && baseline.error && !pending && (
          <div className="empty">
            <i className="pi pi-exclamation-circle" />
            <div>{getErrorMessage(baseline.error, t('baseline.failed'))}</div>
            <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={baseline.reload} />
          </div>
        )}
        {queryKey && !baseline.error && !chart && (
          <div className="empty">
            {pending ? <ProgressSpinner className="sim-spinner" strokeWidth="4" /> : <i className="pi pi-inbox" />}
            {!pending && t('baseline.empty')}
          </div>
        )}
        {queryKey && !baseline.error && chart && (
          <div className={pending ? 'sim-dim' : ''}>
            <div className="row gap-6px flex-wrap mb-3">
              <span className="faint text-12-5">{t('baseline.sources')}</span>
              {Object.keys(BASELINE_SOURCES)
                .filter((k) => sources[k])
                .map((k) => (
                  <Pill key={k} tone={BASELINE_SOURCES[k].tone}>
                    {t(`baseline.source.${k}`)}: <span className="tabular">{sources[k]}</span>
                  </Pill>
                ))}
              <span className="faint text-12-5 ml-auto">{t('baseline.unit', { metric: t(meta.labelKey), unit: displayUnit(meta, prefs) })}</span>
            </div>
            <LineChart
              labels={chart.labels}
              series={chart.series}
              height={BASELINE_PREVIEW.CHART_HEIGHT}
              yFormat={(v) => formatNumber(v, displayDigits(meta, prefs))}
              fineScale
              ariaLabel={t('baseline.chartLabel', { metric: t(meta.labelKey) })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
