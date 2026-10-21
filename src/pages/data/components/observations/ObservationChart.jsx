import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown } from 'primereact/dropdown';
import { ProgressSpinner } from 'primereact/progressspinner';
import LineChart from '@/components/ui/LineChart';
import { usePreferences } from '@/hooks/usePreferences';
import { WEATHER_METRICS } from '@/constants/data';
import { formatAxisDayTime, formatDayMonth, formatMeasure, formatNumber, formatTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { metricDigits, metricUnit, metricValue } from '../../utils/metrics';
import DataErrorState from '../common/DataErrorState';

/** Số chữ số thập phân của nhãn trục Y (trục bám sát số liệu, bước có thể lẻ như 0,25). */
const Y_TICK_DIGITS = 2;

/** Khoảng (ngày) tối đa mà nhãn trục theo giờ chỉ cần thứ + giờ (không trùng thứ trong một tuần). */
const WEEK_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Nhãn trục X (cũng là tiêu đề tooltip): theo ngày = ngày/tháng; theo giờ trong một tuần = thứ + giờ (gọn, như biểu đồ
 * Dự báo), dài hơn = ngày/tháng + giờ.
 */
function axisLabeler(granularity, points) {
  if (granularity === 'DAILY') return formatDayMonth;
  const span = points.length ? points[points.length - 1].at - points[0].at : 0;
  return span < WEEK_DAYS * DAY_MS ? formatAxisDayTime : (d) => `${formatDayMonth(d)} ${formatTime(d)}`;
}

/**
 * Biểu đồ một chỉ số của chuỗi thực đo (toàn bộ khoảng đang tra cứu, theo đơn vị người dùng chọn); lượng mưa vẽ dạng cột.
 * @param series       kết quả useAdminQuery của dataApi.observationSeries: { data: { items, total, truncated }, ... }
 * @param granularity  HOURLY | DAILY (định dạng nhãn trục)
 */
export default function ObservationChart({ series, granularity }) {
  const { t } = useTranslation('data');
  const { prefs } = usePreferences();
  const [metricKey, setMetricKey] = useState(WEATHER_METRICS[0].key);
  const metric = WEATHER_METRICS.find((m) => m.key === metricKey) ?? WEATHER_METRICS[0];
  const { data, error, loading, reload } = series;

  const metricOptions = useMemo(() => WEATHER_METRICS.map((m) => ({ value: m.key, label: t(m.labelKey) })), [t]);

  // Sắp theo thời gian tăng dần (API có thể trả mới trước).
  const points = useMemo(
    () =>
      (data?.items ?? [])
        .map((o) => ({ at: toDate(o.observedAt), raw: o[metric.key] }))
        .filter((p) => p.at)
        .sort((a, b) => a.at - b.at),
    [data, metric.key],
  );

  const chart = useMemo(() => {
    const label = axisLabeler(granularity, points);
    const labels = points.map((p) => label(p.at));
    const values = points.map((p) => metricValue(metric, p.raw, prefs));
    // Giá trị đã đổi đơn vị: tooltip định dạng theo locale kèm đơn vị.
    const format = (v) => formatMeasure(v, metricDigits(metric, prefs), metricUnit(metric, prefs));
    const name = t(metric.labelKey);
    return metric.bars
      ? { labels, bars: { label: name, color: metric.color, values, axis: true, format } }
      : { labels, series: [{ key: metric.key, label: name, color: metric.color, values, format, area: true }] };
  }, [points, metric, prefs, granularity, t]);

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('observations.chartTitle')}</h3>
        <Dropdown value={metricKey} options={metricOptions} onChange={(e) => setMetricKey(e.value)} aria-label={t('observations.metric')} />
      </div>
      <div className="panel__body">
        {error && !data && <DataErrorState error={error} onRetry={reload} />}
        {!error && loading && !data && (
          <div className="data-loading">
            <ProgressSpinner className="data-loading__spinner" strokeWidth="4" />
          </div>
        )}
        {data && !points.length && <div className="empty">{t('observations.empty')}</div>}
        {data && points.length > 0 && (
          <div className="stack gap-10" aria-busy={loading}>
            <span className="faint text-12">{t('observations.chartUnit', { unit: metricUnit(metric, prefs).trim() || '-' })}</span>
            <LineChart
              labels={chart.labels}
              series={chart.series}
              bars={chart.bars}
              yFormat={(tick) => formatNumber(tick, Y_TICK_DIGITS)}
              height={240}
              fineScale={Boolean(metric.bars)}
              ariaLabel={t(metric.labelKey)}
            />
            {data.truncated && <small className="faint">{t('observations.truncated', { count: points.length, total: data.total })}</small>}
          </div>
        )}
      </div>
    </div>
  );
}

