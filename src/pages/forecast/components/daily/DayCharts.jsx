import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import LineChart from '@/components/ui/LineChart';
import { formatMeasure, formatNumber, tempUnitLabel, toTempUnit } from '@/utils/format';
import { useDayHours } from '../../hooks/useDayHours';
import { CHART_ALT_COLOR, CHART_METRICS, DAY_CHART_HEIGHT } from '../../constants/layout';

const colorOf = (id) => CHART_METRICS.find((m) => m.id === id).color;
const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

/** Hai biểu đồ theo giờ của một ngày: nhiệt độ (kèm cảm giác như) và lượng mưa (rê chuột thấy khả năng mưa). */
export default function DayCharts({ locationId, date, prefs }) {
  const { t } = useTranslation('forecast');
  const { status, hours } = useDayHours(locationId, date);

  const chart = useMemo(() => {
    const unit = tempUnitLabel(prefs.tempUnit);
    const temps = (field) => hours.map((h) => (h[field] == null ? null : round1(toTempUnit(h[field], prefs.tempUnit))));
    const format = (v) => formatMeasure(v, 1, unit);
    return {
      labels: hours.map((h) => h.label),
      temp: [
        { key: 'temp', label: t('weather:metrics.temperature'), color: colorOf('temp'), values: temps('temp'), area: true, format },
        { key: 'feels', label: t('weather:metrics.feelsLike'), color: CHART_ALT_COLOR, values: temps('feelsLike'), dashed: true, format },
      ],
      rain: {
        axis: true,
        label: t('weather:metrics.rain'),
        color: colorOf('rain'),
        values: hours.map((h) => round1(h.precipitation)),
        format: (v, i) => {
          const amount = formatMeasure(v, 1, ' mm');
          return hours[i].rainChance == null ? amount : t('daily.charts.rainTip', { amount, chance: hours[i].rainChance });
        },
      },
      // Dưới 1 mm/giờ thì giữ trục tới 1 mm để mưa rất nhỏ không trông như mưa lớn.
      rainMax: Math.max(0, ...hours.map((h) => round1(h.precipitation) ?? 0)),
    };
  }, [hours, prefs.tempUnit, t]);

  if (status === 'none' || (status === 'ready' && hours.length < 2)) return null;
  if (status !== 'ready') {
    return (
      <div className="day-charts__state faint">
        {status === 'loading' ? <i className="pi pi-spin pi-spinner" /> : t('daily.charts.loadFailed')}
      </div>
    );
  }

  return (
    <div className="day-charts">
      <section className="day-charts__item">
        <h4>{t('daily.charts.temp', { unit: tempUnitLabel(prefs.tempUnit) })}</h4>
        <LineChart labels={chart.labels} series={chart.temp} height={DAY_CHART_HEIGHT} yUnit="°" ariaLabel={t('daily.charts.temp', { unit: tempUnitLabel(prefs.tempUnit) })} />
      </section>
      <section className="day-charts__item">
        <h4>{t('daily.charts.rain')}</h4>
        {chart.rainMax > 0 ? (
          <LineChart
            labels={chart.labels}
            bars={chart.rain}
            height={DAY_CHART_HEIGHT}
            yDomain={[0, chart.rainMax < 1 ? 1 : null]}
            yFormat={(v) => formatNumber(v, 2)}
            fineScale
            legend={false}
            ariaLabel={t('daily.charts.rain')}
          />
        ) : (
          <p className="day-charts__dry faint">{t('daily.charts.dry')}</p>
        )}
      </section>
    </div>
  );
}
