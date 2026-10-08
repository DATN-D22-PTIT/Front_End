import { formatMeasure, formatNumber, tempUnitLabel, toTempUnit, toWindUnit, windDigits, windUnitLabel } from '@/utils/format';
import { windArrowAngle } from '@/utils/meteo';
import { windDirectionText } from '@/utils/weatherCode';
import { AQI_LEVELS, THUNDER_RISK_LEVELS, UV_LEVELS } from '../constants/levels';
import { HOURLY_CHART_HEIGHT } from '../constants/hourlyMetrics';
import { airAt } from './airQuality';
import { thunderLevelOf, uvLevelOf } from './levels';

/**
 * Màu đường / cột (token trong styles/theme.css, có giá trị sáng + tối). Biểu đồ nhiều đường dùng bảng phân loại
 * --viz-1..3 theo thứ tự cố định; đường "tổng" (mây) dùng màu trung tính và tô nền để khác loại nét.
 */
const COLORS = {
  temp: 'var(--brand)',
  rain: 'var(--chart-rain)',
  wind: 'var(--chart-wind, #0e7490)',
  windArrow: 'var(--text-2)',
  cloud: 'var(--chart-cloud, #64748b)',
  humidity: 'var(--chart-humidity, #0369a1)',
  pressure: 'var(--chart-pressure, #7c3aed)',
  visibility: 'var(--chart-visibility, #b45309)',
  solar: 'var(--chart-solar, #d97706)',
  et0: 'var(--chart-et0, #0f9688)',
  s1: 'var(--viz-1, #2a78d6)',
  s2: 'var(--viz-2, #eb6834)',
  s3: 'var(--viz-3, #1baf7a)',
};

const round1 = (v) => (v == null ? null : Math.round(Number(v) * 10) / 10);
const round2 = (v) => (v == null ? null : Math.round(Number(v) * 100) / 100);
const hasData = (values) => values.some((v) => v != null);
const pick = (hours, field, fn = (v) => v) => hours.map((h) => (h[field] == null ? null : fn(h[field])));

/** "Gió Tây Bắc · 299°" - hướng gió thổi từ đó tới (chữ) kèm số độ; '-' nếu thiếu. */
export function windFromText(t, hour) {
  if (!hour?.windDirection || hour.windDegrees == null) return '-';
  return t('forecast:hourly.windFrom', {
    direction: windDirectionText(hour.windDirection),
    degrees: Math.round(Number(hour.windDegrees)),
  });
}

/** Một biểu đồ trong khối "Theo giờ": props của LineChart + title (chữ phía trên, tùy chọn), chú giải mức. */
const chart = (key, props, extra = {}) => ({ key, props, ...extra });

/** Biểu đồ phụ: thấp hơn, một chuỗi số liệu, tên chuỗi làm tiêu đề thay cho chú giải. */
const secondary = (key, title, props) => chart(key, { height: HOURLY_CHART_HEIGHT.secondary, legend: false, ...props }, { title });

/** Định dạng số kèm đơn vị cho tooltip. */
const fmt = (digits, unit = '') => (v) => formatMeasure(v, digits, unit);

/** Chuỗi nhiệt độ theo đơn vị người dùng (°C / °F), 1 chữ số lẻ. */
const tempValues = (hours, field, unit) => pick(hours, field, (v) => round1(toTempUnit(v, unit)));

function windCharts(hours, prefs, t) {
  const digits = windDigits(prefs.windUnit);
  const unit = windUnitLabel(prefs.windUnit);
  const toUnit = (v) => round1(toWindUnit(v, prefs.windUnit));
  const speed = pick(hours, 'windSpeed', toUnit);
  const gusts = pick(hours, 'windGusts', toUnit);
  if (!hasData(speed) && !hasData(gusts)) return null;
  const format = (v) => `${formatNumber(v, digits)} ${unit}`;
  const series = [{ key: 'wind', label: t('forecast:hourly.series.wind', { unit }), color: COLORS.wind, values: speed, format }];
  if (hasData(gusts)) {
    series.push({ key: 'gusts', label: t('forecast:hourly.series.gusts', { unit }), color: COLORS.s2, values: gusts, dashed: true, format });
  }
  return [
    chart('wind', {
      series,
      directions: {
        label: t('forecast:hourly.series.windDirection'),
        color: COLORS.windArrow,
        values: hours.map((h) => windArrowAngle(h.windDegrees)),
        format: (i) => windFromText(t, hours[i]),
      },
      yDomain: [0, null],
    }),
  ];
}

function rainCharts(hours, t) {
  const mm = fmt(1, ' mm');
  const rain = pick(hours, 'rain', round1);
  const showers = pick(hours, 'showers', round1);
  const total = pick(hours, 'precipitation', round1);
  const chance = pick(hours, 'rainChance');
  const charts = [];
  const amountProps = { yDomain: [0, null], fineScale: true, yFormat: (v) => formatNumber(v, 2) };
  if (hasData(rain) || hasData(showers)) {
    charts.push(
      chart('rainAmount', {
        bars: {
          label: t('forecast:hourly.series.precipitationTotal'),
          // Tổng lượng mưa của API (gồm cả tuyết) làm chiều cao cột; thiếu thì cộng các phần.
          values: hasData(total) ? total : undefined,
          format: mm,
          stack: [
            { key: 'rain', label: t('forecast:hourly.series.rainLarge'), color: COLORS.s1, values: rain, format: mm },
            { key: 'showers', label: t('forecast:hourly.series.showers'), color: COLORS.s2, values: showers, format: mm },
          ],
        },
        ...amountProps,
      }),
    );
  } else if (hasData(total)) {
    // Backend chưa tách mưa dầm / mưa rào: chỉ vẽ tổng lượng mưa.
    charts.push(
      chart('rainAmount', {
        bars: { axis: true, label: t('forecast:hourly.series.precipitation'), color: COLORS.rain, values: total, format: mm },
        legend: false,
        ...amountProps,
      }, { title: t('forecast:hourly.series.precipitation') }),
    );
  }
  if (hasData(chance)) {
    charts.push(
      secondary('rainChance', t('forecast:hourly.series.rainChance'), {
        series: [{ key: 'rainChance', label: t('forecast:hourly.series.rainChance'), color: COLORS.rain, values: chance, unit: '%', area: true }],
        yDomain: [0, 100],
        yUnit: '%',
      }),
    );
  }
  return charts.length ? charts : null;
}

function dewPointCharts(hours, prefs, t) {
  const unit = tempUnitLabel(prefs.tempUnit);
  const format = fmt(1, unit);
  const temp = tempValues(hours, 'temp', prefs.tempUnit);
  const feels = tempValues(hours, 'feelsLike', prefs.tempUnit);
  const dew = tempValues(hours, 'dewPoint', prefs.tempUnit);
  if (!hasData(temp) && !hasData(dew)) return null;
  return [
    chart('dewPoint', {
      series: [
        { key: 'temp', label: t('forecast:hourly.series.temperature', { unit }), color: COLORS.s2, values: temp, format },
        { key: 'feels', label: t('forecast:hourly.series.feelsLike', { unit }), color: COLORS.s3, values: feels, dashed: true, format },
        { key: 'dew', label: t('forecast:hourly.series.dewPoint', { unit }), color: COLORS.s1, values: dew, format },
      ],
      yUnit: '°',
    }),
  ];
}

function cloudCharts(hours, t) {
  const total = pick(hours, 'cloudCover');
  const layers = [
    { key: 'cloudLow', color: COLORS.s1 },
    { key: 'cloudMid', color: COLORS.s2 },
    { key: 'cloudHigh', color: COLORS.s3 },
  ].map((l) => ({ ...l, values: pick(hours, l.key) }));
  if (!hasData(total) && !layers.some((l) => hasData(l.values))) return null;
  const series = [{ key: 'cloud', label: t('forecast:hourly.series.cloud'), color: COLORS.cloud, values: total, unit: '%', area: true }];
  layers
    .filter((l) => hasData(l.values))
    .forEach((l) => series.push({ key: l.key, label: t(`forecast:hourly.series.${l.key}`), color: l.color, values: l.values, unit: '%' }));
  return [chart('cloud', { series, yDomain: [0, 100], yUnit: '%' })];
}

function thunderCharts(hours, t) {
  const cape = pick(hours, 'cape', Math.round);
  if (!hasData(cape)) return null;
  const levels = hours.map((h) => thunderLevelOf(h.thunderRisk));
  const li = pick(hours, 'liftedIndex', round1);
  const charts = [
    chart(
      'cape',
      {
        bars: {
          axis: true,
          label: t('forecast:hourly.series.capeShort'),
          color: THUNDER_RISK_LEVELS[2].color,
          values: cape,
          colors: levels.map((l) => l?.color ?? THUNDER_RISK_LEVELS[0].color),
          format: (v, i) => {
            const value = formatMeasure(v, 0, ' J/kg');
            return levels[i] ? `${value} · ${t(levels[i].labelKey)}` : value;
          },
        },
        yDomain: [0, null],
        legend: false,
      },
      { title: t('forecast:hourly.series.cape'), levels: THUNDER_RISK_LEVELS, levelsTitle: t('forecast:thunder.risk'), showRange: false },
    ),
  ];
  if (hasData(li)) {
    charts.push(
      secondary('liftedIndex', t('forecast:hourly.series.liftedIndex'), {
        series: [{ key: 'li', label: t('forecast:hourly.series.liftedIndexShort'), color: COLORS.s1, values: li, format: fmt(1) }],
        fineScale: true,
        yFormat: (v) => formatNumber(v, 1),
      }),
    );
  }
  return charts;
}

/** Cột UV tô theo mức WHO (dùng cho chỉ số "UV" và biểu đồ phụ của "Bức xạ"). */
function uvChart(hours, t, key, { props, meta } = {}) {
  const values = pick(hours, 'uvIndex', round1);
  if (!hasData(values)) return null;
  return chart(
    key,
    {
      bars: {
        axis: true,
        label: t('forecast:hourly.series.uv'),
        color: UV_LEVELS[1].color,
        values,
        colors: values.map((v) => uvLevelOf(v)?.color),
        format: (v) => `${formatNumber(v, 1)} · ${t(uvLevelOf(v).labelKey)}`,
      },
      yDomain: [0, null],
      legend: false,
      ...props,
    },
    meta ?? { levels: UV_LEVELS },
  );
}

function solarCharts(hours, t) {
  const wm2 = fmt(0, ' W/m²');
  const radiation = [
    { key: 'shortwave', color: COLORS.solar, area: true },
    { key: 'direct', color: COLORS.s1 },
    { key: 'diffuse', color: COLORS.s3, dashed: true },
  ]
    .map((s) => ({ ...s, label: t(`forecast:hourly.series.${s.key}`), values: pick(hours, s.key, Math.round), format: wm2 }))
    .filter((s) => hasData(s.values));
  const sunshine = pick(hours, 'sunshine', Math.round);
  const charts = [];
  if (radiation.length) charts.push(chart('radiation', { series: radiation, yDomain: [0, null] }, { title: t('forecast:hourly.series.radiationTitle') }));
  if (hasData(sunshine)) {
    charts.push(
      secondary('sunshine', t('forecast:hourly.series.sunshine'), {
        bars: {
          axis: true,
          label: t('forecast:hourly.series.sunshineShort'),
          color: COLORS.solar,
          values: sunshine,
          format: (v) => t('forecast:units.minutes', { value: formatNumber(v, 0) }),
        },
        yDomain: [0, 60],
      }),
    );
  }
  const uv = uvChart(hours, t, 'solarUv', {
    props: { height: HOURLY_CHART_HEIGHT.secondary },
    meta: { title: t('forecast:hourly.series.uv') },
  });
  if (uv) charts.push(uv);
  return charts.length ? charts : null;
}

function agriCharts(hours, prefs, t) {
  const charts = [];
  const et0 = pick(hours, 'et0', round2);
  const vpd = pick(hours, 'vpd', round2);
  const moisture = pick(hours, 'soilMoisture', round1);
  const moistureDeep = pick(hours, 'soilMoistureDeep', round1);
  const unit = tempUnitLabel(prefs.tempUnit);
  const soilTemp = tempValues(hours, 'soilTemp', prefs.tempUnit);
  const airTemp = tempValues(hours, 'temp', prefs.tempUnit);
  const height = HOURLY_CHART_HEIGHT.secondary + 30;
  if (hasData(et0)) {
    charts.push(
      secondary('et0', t('forecast:hourly.series.et0'), {
        bars: { axis: true, label: t('forecast:hourly.series.et0Short'), color: COLORS.et0, values: et0, format: fmt(2, ' mm') },
        yDomain: [0, null],
        fineScale: true,
        yFormat: (v) => formatNumber(v, 2),
        height,
      }),
    );
  }
  if (hasData(vpd)) {
    charts.push(
      secondary('vpd', t('forecast:hourly.series.vpd'), {
        series: [{ key: 'vpd', label: t('forecast:hourly.series.vpdShort'), color: COLORS.s1, values: vpd, format: fmt(2, ' kPa'), area: true }],
        yDomain: [0, null],
        fineScale: true,
        yFormat: (v) => formatNumber(v, 1),
      }),
    );
  }
  const moistureSeries = [
    { key: 'top', label: t('forecast:hourly.series.soilMoisture'), color: COLORS.s1, values: moisture, format: fmt(1, '%') },
    { key: 'deep', label: t('forecast:hourly.series.soilMoistureDeep'), color: COLORS.s3, values: moistureDeep, dashed: true, format: fmt(1, '%') },
  ].filter((s) => hasData(s.values));
  if (moistureSeries.length) {
    charts.push(chart('soilMoisture', { series: moistureSeries, yUnit: '%', height }, { title: t('forecast:hourly.series.soilMoistureTitle') }));
  }
  if (hasData(soilTemp)) {
    charts.push(
      chart(
        'soilTemp',
        {
          series: [
            { key: 'soil', label: t('forecast:hourly.series.soilTemp', { unit }), color: COLORS.s2, values: soilTemp, format: fmt(1, unit) },
            { key: 'air', label: t('forecast:hourly.series.temperature', { unit }), color: COLORS.s1, values: airTemp, dashed: true, format: fmt(1, unit) },
          ],
          yUnit: '°',
          height,
        },
        { title: t('forecast:hourly.series.soilTempTitle') },
      ),
    );
  }
  return charts.length ? charts : null;
}

/**
 * Các biểu đồ của chỉ số `metric` trong khối "Theo giờ": một biểu đồ chính và có thể thêm biểu đồ phụ xếp dưới (cùng
 * trục thời gian, mỗi biểu đồ một đơn vị - không dùng hai trục Y).
 * Đơn vị theo tùy chọn người dùng (nhiệt độ, gió); áp suất hPa (mực biển); tầm nhìn km; bức xạ W/m².
 *
 * @returns [{ key, props, title?, levels?, levelsTitle?, showRange? }] - props truyền thẳng cho LineChart, levels: thang
 *          màu để vẽ chú giải; null nếu chỉ số không có số liệu
 */
export function buildHourlyCharts(metric, { hours, airQuality, prefs, t }) {
  switch (metric) {
    case 'wind':
      return windCharts(hours, prefs, t);

    case 'rain':
      return rainCharts(hours, t);

    case 'dewPoint':
      return dewPointCharts(hours, prefs, t);

    case 'cloud':
      return cloudCharts(hours, t);

    case 'humidity': {
      const values = pick(hours, 'humidity');
      if (!hasData(values)) return null;
      return [
        chart('humidity', {
          series: [{ key: 'humidity', label: t('forecast:hourly.series.humidity'), color: COLORS.humidity, values, unit: '%', area: true }],
          yDomain: [0, 100],
          yUnit: '%',
        }),
      ];
    }

    case 'pressure': {
      const values = pick(hours, 'pressure', round1);
      if (!hasData(values)) return null;
      return [
        chart('pressure', {
          series: [{ key: 'pressure', label: t('forecast:hourly.series.pressureMsl'), color: COLORS.pressure, values, format: fmt(1, ' hPa') }],
        }),
      ];
    }

    case 'visibility': {
      const values = pick(hours, 'visibility');
      if (!hasData(values)) return null;
      return [
        chart('visibility', {
          series: [
            { key: 'visibility', label: t('forecast:hourly.series.visibility'), color: COLORS.visibility, values, area: true, format: fmt(1, ' km') },
          ],
          yDomain: [0, null],
        }),
      ];
    }

    case 'thunder':
      return thunderCharts(hours, t);

    case 'solar':
      return solarCharts(hours, t);

    case 'uv': {
      const uv = uvChart(hours, t, 'uv');
      return uv ? [uv] : null;
    }

    case 'agri':
      return agriCharts(hours, prefs, t);

    case 'aqi': {
      if (!airQuality) return null;
      const items = hours.map((h) => airAt(airQuality, h.time));
      const values = items.map((a) => a?.aqi ?? null);
      if (!hasData(values)) return null;
      return [
        chart(
          'aqi',
          {
            bars: {
              axis: true,
              label: t('forecast:hourly.series.aqi'),
              color: AQI_LEVELS[1].color,
              values,
              colors: items.map((a) => a?.level?.color),
              format: (v, i) => (items[i]?.level ? `${formatNumber(v, 0)} · ${t(items[i].level.labelKey)}` : formatNumber(v, 0)),
            },
            yDomain: [0, null],
            legend: false,
          },
          { levels: AQI_LEVELS },
        ),
      ];
    }

    default: {
      // Nhiệt độ + khả năng mưa (biểu đồ mặc định, giữ như trước).
      const toUnit = (v) => (v == null ? null : prefs.tempUnit === 'F' ? Math.round(toTempUnit(v, 'F')) : v);
      return [
        chart('temp', {
          series: [
            {
              key: 'temp',
              label: t('forecast:hourly.tempSeries', { unit: prefs.tempUnit }),
              color: COLORS.temp,
              unit: `°${prefs.tempUnit}`,
              values: hours.map((h) => toUnit(h.temp)),
            },
          ],
          bars: { label: t('weather:metrics.rainChance'), color: COLORS.rain, unit: '%', max: 100, values: hours.map((h) => h.rainChance) },
          yUnit: '°',
        }),
      ];
    }
  }
}
