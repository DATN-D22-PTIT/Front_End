import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import LineChart from '@/components/ui/LineChart';
import { CONDITIONS } from '@/mocks/weatherData';
import { formatTemp, toTempUnit } from '@/utils/format';

/** Dự báo theo giờ trong ngày (UC2.3). */
export default function HourlyTab({ weather, prefs }) {
  const { t } = useTranslation('forecast');
  const hours = weather.hourly;
  const now = t('common:time.now');
  const toUnit = (v) => (prefs.tempUnit === 'F' ? Math.round(toTempUnit(v, 'F')) : v);

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('hourly.title')}</h3>
        <span className="faint text-12-5">{t('hourly.next24h')}</span>
      </div>
      <div className="panel__body">
        <div className="hour-strip">
          {hours.map((h, i) => (
            <div key={h.label + i} className={`hour-cell ${i === 0 ? 'hour-cell--now' : ''}`} title={t(CONDITIONS[h.condition].labelKey)}>
              <span className="hour-cell__time">{i === 0 ? now : h.label}</span>
              <WeatherIcon condition={h.condition} size={30} />
              <b className="tabular">{formatTemp(h.temp, prefs.tempUnit, false)}</b>
              <span className="hour-cell__rain">
                <i className="pi pi-cloud" /> {h.rainChance}%
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <LineChart
            labels={hours.map((h, i) => (i === 0 ? now : h.label))}
            series={[{ key: 'temp', label: t('hourly.tempSeries', { unit: prefs.tempUnit }), color: 'var(--brand)', unit: `°${prefs.tempUnit}`, values: hours.map((h) => toUnit(h.temp)) }]}
            bars={{ label: t('weather:metrics.rainChance'), color: 'var(--chart-rain)', unit: '%', max: 100, values: hours.map((h) => h.rainChance) }}
            yUnit="°"
          />
        </div>
      </div>
    </div>
  );
}
