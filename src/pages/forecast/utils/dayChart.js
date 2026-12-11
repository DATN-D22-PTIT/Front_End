import { formatMeasure, formatNumber, tempUnitLabel, toTempUnit } from '@/utils/format';
import { CHART_ALT_COLOR, CHART_METRICS, DAY_CHART_HEIGHT, DAY_CHART_VIEWS } from '../constants/layout';
import { buildHourlyCharts } from './hourlyChart';

const colorOf = (id) => CHART_METRICS.find((m) => m.id === id).color;
const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const hasData = (values) => values.some((v) => v != null);

/** Nhiệt độ và cảm giác như theo đơn vị người dùng. */
export function dayTempChart(hours, prefs, t) {
  const unit = tempUnitLabel(prefs.tempUnit);
  const values = (field) => hours.map((h) => (h[field] == null ? null : round1(toTempUnit(h[field], prefs.tempUnit))));
  const format = (v) => formatMeasure(v, 1, unit);
  return {
    title: t('daily.charts.temp', { unit }),
    props: {
      series: [
        { key: 'temp', label: t('weather:metrics.temperature'), color: colorOf('temp'), values: values('temp'), area: true, format },
        { key: 'feels', label: t('weather:metrics.feelsLike'), color: CHART_ALT_COLOR, values: values('feelsLike'), dashed: true, format },
      ],
      yUnit: '°',
    },
  };
}

/** Lượng mưa từng giờ; tooltip kèm khả năng mưa. dry: cả ngày không có giờ nào mưa. */
export function dayRainChart(hours, t) {
  const values = hours.map((h) => round1(h.precipitation));
  const max = Math.max(0, ...values.map((v) => v ?? 0));
  return {
    title: t('daily.charts.rain'),
    dry: max === 0,
    props: {
      bars: {
        axis: true,
        label: t('weather:metrics.rain'),
        color: colorOf('rain'),
        values,
        format: (v, i) => {
          const amount = formatMeasure(v, 1, ' mm');
          return hours[i].rainChance == null ? amount : t('daily.charts.rainTip', { amount, chance: hours[i].rainChance });
        },
      },
      yDomain: rainDomain(max),
      yFormat: (v) => formatNumber(v, 2),
      fineScale: true,
      legend: false,
    },
  };
}

/** Dưới 1 mm/giờ thì giữ trục tới 1 mm để mưa rất nhỏ không trông như mưa lớn. */
const rainDomain = (max) => [0, max < 1 ? 1 : null];

/** UV dự báo so với UV khi trời quang. */
function dayUvClearChart(hours, t) {
  const actual = hours.map((h) => round1(h.uvIndex));
  const clear = hours.map((h) => round1(h.uvIndexClearSky));
  if (!hasData(clear)) return null;
  const format = (v) => formatNumber(v, 1);
  return {
    title: t('hourly.series.uv'),
    props: {
      series: [
        { key: 'clear', label: t('detail.items.uvClearSky'), color: CHART_ALT_COLOR, values: clear, dashed: true, format },
        { key: 'uv', label: t('hourly.series.uv'), color: colorOf('uv'), values: actual, area: true, format },
      ],
      yDomain: [0, null],
    },
  };
}

/**
 * Biểu đồ theo giờ của một chỉ số được bấm trong chi tiết ngày.
 * @param view khóa của DAY_CHART_VIEWS, 'temp' hoặc 'uvClear'
 * @returns { title, props, dry?, levels? } hoặc null nếu không có số liệu
 */
export function buildDayChart(view, { hours, prefs, t }) {
  if (view === 'temp') return dayTempChart(hours, prefs, t);
  if (view === 'uvClear') return dayUvClearChart(hours, t);
  const { metric, chart } = DAY_CHART_VIEWS[view];
  const found = buildHourlyCharts(metric, { hours, prefs, t })?.find((c) => c.key === chart);
  if (!found) return null;
  const { series = [], bars, directions } = found.props;
  const props = { ...found.props, height: DAY_CHART_HEIGHT, legend: series.length > 1 || Boolean(bars?.stack || directions) };
  const title = found.title || (view === 'dewPoint' ? series.find((s) => s.key === 'dew') : series[0])?.label || bars?.label;
  if (view !== 'rainAmount') return { title, props, levels: found.levels };
  const max = Math.max(0, ...hours.map((h) => round1(h.precipitation) ?? 0));
  return { title: t('daily.charts.rain'), dry: max === 0, props: { ...props, yDomain: rainDomain(max) } };
}
